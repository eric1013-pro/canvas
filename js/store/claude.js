// claude.ai의 저장소. 같은 코드가 테스트에서는 메모리 저장소로 돈다.
import { migrate } from '../core/doc.js';

const fail = (code, more = {}) => Object.assign(new Error(code), { code, ...more });
const asSaveError = e => ['conflict', 'full', 'save_failed'].includes(e?.code) ? e : fail(e?.code === 'quota_exceeded' ? 'full' : 'save_failed', { cause: e });
const plain = v => JSON.parse(JSON.stringify(v));
const newRev = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const fromServer = path => async id => { const r = await fetch(path + id); if (!r.ok) throw fail('image_missing'); return r.blob(); };

export function makeStore({ db, assets, downloads, getBlob = fromServer('/_blob/'), wait = 10000 }) {
  const lines = new Map(), unsure = new Map(), local = new Map(); // local: 저장소가 없을 때 이 화면에서만 쓰는 그림
  /** 같은 문서에 쓰는 일은 하나씩 */
  const inLine = (path, fn) => { const job = (lines.get(path) ?? Promise.resolve()).then(fn); lines.set(path, job.catch(() => {})); return job; };
  /** 서버가 확인한 값만 준다. 사본(fromCache)이면 확인될 때까지 기다린다. */
  const confirmed = async (ref, gaveUp) => {
    const s = await ref.get(); if (!s.metadata.fromCache) return s;
    return new Promise((yes, no) => { const stop = ref.onSnapshot(v => { if (!v.metadata.fromCache) { stop(); yes(v); } }, no); gaveUp.then(() => { stop(); no(fail('save_failed')); }); });
  };
  const write = (path, fn) => { if (!db) return Promise.reject(fail('save_failed')); return inLine(path, () => fn(db.doc(path))).catch(e => { throw asSaveError(e); }); };
  const watch = (name, read, cb, onError) => {
    if (!db) { queueMicrotask(() => onError?.(fail('offline'))); return () => {}; }
    return db.collection(name).onSnapshot(s => { const [list, more] = read(s.docs.map(d => ({ ...plain(d.data()), id: d.id }))); cb(list, { stale: s.metadata.fromCache, ...more }); }, e => onError?.(e));
  };
  return {
    online: !!db, canUpload: !!assets, canDownload: !!downloads,
    watchWorks: (cb, onError) => watch('works', l => [l.sort((a, b) => (a.order ?? 0) - (b.order ?? 0))], cb, onError),
    saveWork: work => write('works/' + work.id, ref => ref.set(plain(work))),
    deleteWork: id => write('works/' + id, ref => ref.delete()),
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
    async putImage({ blob, w, h, alpha, name }) {
      if (!db) { const id = 'local' + (local.size + 1); local.set(id, blob); return 'asset:' + id; }
      if (!assets) throw fail('upload_failed');
      let up; try { up = await assets.upload(blob); } catch (e) { throw fail(e?.code === 'quota_exceeded' ? 'full' : 'upload_failed', { cause: e }); }
      try { await write('images/' + up.id, ref => ref.set({ w, h, alpha, name, bytes: blob.size, at: new Date().toISOString() })); } catch (e) { await assets.delete(up.id).catch(() => {}); throw e; }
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
