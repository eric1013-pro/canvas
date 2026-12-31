// claude.ai의 저장소. 같은 코드가 테스트에서는 메모리 저장소로 돈다.
import { migrate, imageIds } from '../core/doc.js';
import { brandSrcs, soundBrand } from '../core/brand.js';

const fail = (code, more = {}) => Object.assign(new Error(code), { code, ...more });
const asSaveError = e => ['conflict', 'full', 'save_failed'].includes(e?.code) ? e : fail(e?.code === 'quota_exceeded' ? 'full' : 'save_failed', { cause: e });
const plain = v => JSON.parse(JSON.stringify(v));
const DAY = 864e5, REST = 7 * DAY, newRev = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const fromServer = path => async id => { const r = await fetch(path + id); if (!r.ok) throw fail('image_missing'); return r.blob(); };

export function makeStore({ db, assets, downloads, getBlob = fromServer('/_blob/'), wait = 10000, device = false }) {
  const locks = device ? globalThis.navigator?.locks : null, lines = new Map(), unsure = new Map(), local = new Map(); // local: 저장소가 없을 때 이 화면에서만 쓰는 그림
  /** 같은 문서에 쓰는 일은 하나씩 */
  const inLine = (path, fn) => { const job = (lines.get(path) ?? Promise.resolve()).then(fn); lines.set(path, job.catch(() => {})); return job; };
  /** 이 기기의 저장소는 창마다 따로 열리므로, 읽고 견주고 쓰는 동안 다른 창을 기다리게 한다 */
  const alone = (path, fn) => locks ? locks.request('canvas:' + path, fn) : fn();
  /** 편집 화면이 이 그림을 쥐고 있지 않을 때만 한다 */
  const unheld = async (id, fn) => locks ? locks.request('canvas:pic:' + id, { ifAvailable: true }, lock => lock && fn()) : fn();
  /** 서버가 확인한 값만 준다. 사본(fromCache)이면 확인될 때까지 기다린다. */
  const confirmed = async (ref, gaveUp) => {
    const s = await ref.get(); if (!s.metadata.fromCache) return s;
    return new Promise((yes, no) => { const stop = ref.onSnapshot(v => { if (!v.metadata.fromCache) { stop(); yes(v); } }, no); gaveUp.then(() => { stop(); no(fail('save_failed')); }); });
  };
  const write = (path, fn) => { if (!db) return Promise.reject(fail('save_failed')); return inLine(path, () => alone(path, () => fn(db.doc(path)))).catch(e => { throw asSaveError(e); }); };
  /** 그림의 놓아 둔 표시를 바꾼다. 그사이 다른 창이 지웠으면 그대로 둔다 */
  const mark = (id, freed) => write('images/' + id, async ref => { const s = await ref.get(); if (!s.exists || s.metadata.fromCache) return; const { freed: was, ...row } = plain(s.data()); await ref.set(freed ? { ...row, freed } : row); }).catch(() => {});
  /** 답이 너무 늦으면 실패로 알린다. 쓰는 일은 뒤에서 이어진다 */
  const inTime = job => { let timer; job.catch(() => {}); return Promise.race([job, new Promise((_, no) => { timer = setTimeout(() => no(fail('save_failed')), wait); })]).finally(() => clearTimeout(timer)); };
  /** 작업, 작품, 브랜드를 모두 적은 글. 그림을 쓰는지 여기서 찾는다(모르는 형식의 작업도 알아본다). 확실하지 않으면 null이고, 그때는 아무것도 지우지 않는다 */
  const inUse = async () => { const all = await Promise.all(['docs', 'works', 'brands'].map(n => db.collection(n).get())); return all.some(s => s.metadata.fromCache) ? null : JSON.stringify(all.flatMap(s => s.docs).map(d => d.data())); };
  const watch = (name, read, cb, onError) => {
    if (!db) { queueMicrotask(() => onError?.(fail('offline'))); return () => {}; }
    return db.collection(name).onSnapshot(s => { const [list, more] = read(s.docs.map(d => ({ ...plain(d.data()), id: d.id }))); cb(list, { stale: s.metadata.fromCache, ...more }); }, e => onError?.(e));
  };
  return {
    /** 이 기기에만 남는 저장소인지 */
    device, online: !!db, canUpload: !!assets, canDownload: !!downloads,
    watchWorks: (cb, onError) => watch('works', l => [l.sort((a, b) => (a.order ?? 0) - (b.order ?? 0))], cb, onError),
    saveWork: work => write('works/' + work.id, ref => ref.set(plain(work))),
    deleteWork: id => write('works/' + id, ref => ref.delete()),
    /** 내 브랜드. 먼저 만든 것부터 */
    watchBrands: (cb, onError) => watch('brands', l => [l.map(soundBrand).filter(Boolean).sort((a, b) => a.created < b.created ? -1 : a.created > b.created ? 1 : a.id < b.id ? -1 : 1)], cb, onError),
    saveBrand: brand => inTime(write('brands/' + brand.id, ref => ref.set(plain(brand)))),
    /** 아직 없는 브랜드일 때만 넣는다. 넣었는지 돌려준다 */
    addBrand: brand => { let timer; const gaveUp = new Promise(r => { timer = setTimeout(r, wait); }); return write('brands/' + brand.id, async ref => { const s = await confirmed(ref, gaveUp); if (s.exists) return false; await ref.set(plain(brand)); return true; }).finally(() => clearTimeout(timer)); },
    async purgeBrand(brand) { const srcs = brandSrcs(brand); await inTime(write('brands/' + brand.id, async ref => { const s = await ref.get(); if (s.exists) for (const src of brandSrcs(s.data())) srcs.add(src); await ref.delete(); })); await this.release([...srcs]).catch(() => {}); },
    /** 더는 안 쓰는 그림에 놓아 둔 표시를 한다. 다른 창에서 되돌리거나 아직 저장하지 않은 작업이 쓰고 있을 수 있어 바로 지우지 않고, 치우는 일은 tidy가 한다 */
    async release(srcs, now = Date.now()) {
      srcs = srcs.filter(s => s.startsWith('asset:')); if (!srcs.length || !db || !assets) return;
      const used = await inUse(); for (const src of srcs) if (!used?.includes(src)) await mark(src.slice(6), now);
    },
    /** 다른 그림으로 바꾸거나 빼서 어디에서도 안 쓰게 된 그림에 표시하고, 표시한 지 일주일이 지난 것을 지운다. 그사이 다시 쓰면 표시를 없앤다. held: 저장되지 않은 것이 쓰고 있어 남길 그림. 로고 도구에 올린 그림은 다른 기기가 기억하고 있을 수 있어 스스로 표시하지 않고, 어디서 넣었는지 모르는 예전 것도 둔다 */
    async tidy(held = new Set(), now = Date.now()) {
      if (!db || !assets) return;
      const all = await db.collection('images').get(); if (all.metadata.fromCache) return;
      const due = all.docs.map(d => ({ ...d.data(), id: d.id })).filter(i => i.freed || i.from === 'work' && now - Date.parse(i.at) >= DAY), used = due.length ? await inUse() : null; if (!used) return;
      for (const { id, freed } of due) {
        if (held.has('asset:' + id) || used.includes('asset:' + id)) { if (freed) await mark(id, null); } else if (!freed) await mark(id, now);
        else if (now - freed >= REST) await unheld(id, async () => { // 앞의 것을 치우는 사이에 바뀌었을 수 있어 지우기 바로 전에 다시 본다
          const s = await db.doc('images/' + id).get(), still = await inUse(); if (still && !still.includes('asset:' + id) && s.exists && !s.metadata.fromCache && s.data().freed === freed) await this.deleteImage(id);
        }).catch(() => {});
      }
    },
    /** 편집하는 동안 그림을 쥐어 다른 창이 지우지 못하게 한다. 되돌리기로 돌아올 그림도 넣는다. 놓지 않아도 창이 닫히면 풀린다 */
    hold() {
      const has = new Set(); let free; const until = new Promise(r => { free = r; });
      return { free, add(srcs) { if (!locks) return; for (const src of srcs) if (src.startsWith('asset:') && !has.has(src)) { has.add(src); locks.request('canvas:pic:' + src.slice(6), { mode: 'shared' }, () => until).catch(() => {}); } } };
    },
    watchDocs: (cb, onError) => watch('docs', l => { const ok = l.filter(d => { try { return migrate(d); } catch { return false; } }); return [ok.sort((a, b) => a.edited < b.edited ? 1 : -1), { unknown: l.length - ok.length }]; }, cb, onError),
    watchDoc(id, cb, onError) {
      if (!db) { queueMicrotask(() => onError?.(fail('offline'))); return () => {}; }
      return db.doc('docs/' + id).onSnapshot(s => { try { cb(s.exists ? migrate(plain(s.data())) : null, { stale: s.metadata.fromCache, pending: s.metadata.hasPendingWrites }); } catch (e) { onError?.(e); } }, e => onError?.(e));
    },
    /** 저장된 rev가 baseRev와 같을 때만 쓴다. 답이 늦으면 save_failed로 알리되, 뒤의 저장은 앞의 것이 끝난 다음에 쓴다. */
    saveDoc(doc, baseRev) {
      if (!db) return Promise.reject(fail('save_failed'));
      let late = false, timer; const gaveUp = new Promise(r => { timer = setTimeout(() => { late = true; r(); }, wait); }), stopIfLate = () => { if (late) throw fail('save_failed'); };
      const job = write('docs/' + doc.id, async ref => {
        stopIfLate(); const s = await confirmed(ref, gaveUp), now = s.exists ? s.data().rev : null, mine = unsure.get(doc.id); stopIfLate();
        if (now !== baseRev && !mine?.has(now)) throw fail('conflict', { current: s.exists ? plain(s.data()) : null });
        const rev = newRev(); unsure.set(doc.id, (mine ?? new Set()).add(rev)); // 답을 못 받으면 이 rev는 "저장됐을 수도 있는 내 것"으로 남는다
        await ref.set({ ...plain(doc), rev }); if (!late) unsure.delete(doc.id); return rev;
      });
      job.catch(() => {});
      return Promise.race([job, gaveUp.then(() => { throw fail('save_failed'); })]).finally(() => clearTimeout(timer));
    },
    deleteDoc: id => write('docs/' + id, ref => ref.delete()),
    /** 작업을 완전히 지우고, 다른 데서 쓰지 않는 그림도 함께 지운다. held: 저장되지 않은 브랜드가 쓰고 있어 남길 그림. 그사이 되살리거나 고쳤으면 conflict */
    async purgeDoc(doc, held = new Set()) {
      let timer; const gaveUp = new Promise(r => { timer = setTimeout(r, wait); });
      await write('docs/' + doc.id, async ref => { const s = await confirmed(ref, gaveUp); if (s.exists && s.data().rev !== doc.rev) throw fail('conflict', { current: plain(s.data()) }); await ref.delete(); }).finally(() => clearTimeout(timer));
      await this.dropUnused([...imageIds(doc)].map(id => 'asset:' + id).filter(src => !held.has(src)));
    },
    /** 이 그림들 가운데 작업, 작품, 브랜드 어디에서도 쓰지 않는 것을 지운다. 여러 기기가 함께 쓰는 저장소에서는 다른 기기의 로고 도구가 기억할 수 있는 것을 남긴다 */
    async dropUnused(srcs) {
      srcs = srcs.filter(s => s.startsWith('asset:')); if (!srcs.length || !assets || !db) return; const used = await inUse(); if (!used) return;
      for (const src of srcs) { const id = src.slice(6); if (!used.includes(src) && (device || (await db.doc('images/' + id).get()).data()?.from === 'work')) await unheld(id, () => this.deleteImage(id)).catch(() => {}); }
    },
    /** from: 넣은 곳. work는 작업과 브랜드, logo는 로고와 아이콘 도구 */
    async putImage({ blob, w, h, alpha, name, from = 'work' }) {
      if (!db) { const id = 'local' + (local.size + 1); local.set(id, blob); return 'asset:' + id; }
      if (!assets) throw fail('upload_failed');
      let up; try { up = await assets.upload(blob); } catch (e) { throw fail(e?.code === 'quota_exceeded' ? 'full' : 'upload_failed', { cause: e }); }
      try { await write('images/' + up.id, ref => ref.set({ w, h, alpha, name, from, bytes: blob.size, at: new Date().toISOString() })); } catch (e) { await assets.delete(up.id).catch(() => {}); throw e; }
      return 'asset:' + up.id;
    },
    imageBlob: async id => ({ blob: local.get(id) ?? await getBlob(id) }),
    listImages: async () => db ? (await db.collection('images').get()).docs.map(d => ({ ...plain(d.data()), id: d.id })) : [],
    async deleteImage(id) { await assets.delete(id); await write('images/' + id, ref => ref.delete()); },
    async saveFile(filename, data) {
      if (!downloads) return 'unavailable';
      try { await downloads.save({ filename, data }); return 'saved'; } catch (e) { return { declined: 'declined', rate_limited: 'busy' }[e?.code] ?? 'unavailable'; }
    },
  };
}
export async function createClaudeStore() {
  const use = name => window.claude?.use ? window.claude.use(name).catch(() => null) : null;
  const [db, assets, downloads] = await Promise.all(['db', 'assets', 'downloads'].map(use));
  return makeStore({ db, assets, downloads });
}
