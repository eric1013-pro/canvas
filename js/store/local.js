// 이 기기에 저장한다. 브라우저 안의 저장소(IndexedDB)를 claude.ai의 db와 같은 모양으로 쓴다.
import { newId } from '../core/doc.js';

const META = { fromCache: false, hasPendingWrites: false };
const known = e => e?.name === 'QuotaExceededError' ? Object.assign(new Error('full'), { code: 'quota_exceeded', cause: e }) : e;
const snap = (path, v) => ({ id: path.split('/').at(-1), exists: v !== undefined, data: () => structuredClone(v), metadata: META });

/** { db, assets, getBlob }. 이 브라우저에서 쓸 수 없으면(사생활 보호 창 따위) null */
export async function localDb(name = 'canvas', { wait = 4000 } = {}) {
  let ready = null, asked = false;
  const open = () => new Promise((yes, no) => {
    let late = false;
    const timer = setTimeout(() => { late = true; no(new Error('저장소가 답하지 않는다')); }, wait), req = indexedDB.open(name, 1);
    req.onupgradeneeded = () => { for (const s of ['rows', 'files']) req.result.createObjectStore(s); };
    req.onerror = () => { clearTimeout(timer); no(req.error); };
    req.onsuccess = () => {
      const c = req.result;
      clearTimeout(timer);
      if (late) { c.close(); return; }
      c.onclose = () => { ready = null; };
      c.onversionchange = () => { c.close(); ready = null; };
      yes(c);
    };
  });
  const link = () => ready ??= open().catch(e => { ready = null; throw e; });
  /** fn이 돌려준 요청(들)의 값. 다 적힌 다음에 끝난다 */
  async function run(store, mode, fn, last = false) {
    const mine = link(), c = await mine;
    try {
      return await new Promise((yes, no) => {
        const tx = c.transaction(store, mode, { durability: 'strict' }), req = fn(tx.objectStore(store));
        tx.oncomplete = () => yes(Array.isArray(req) ? req.map(r => r.result) : req.result);
        tx.onabort = () => no(tx.error ?? new DOMException('중단됨', 'AbortError')); // 요청 하나가 실패해도 여기로 온다
      });
    } catch (e) {
      if (!last && ['InvalidStateError', 'UnknownError'].includes(e?.name)) { if (ready === mine) ready = null; return run(store, mode, fn, true); } // 뒤에 두었던 탭의 연결을 휴대폰이 끊었을 때
      throw known(e);
    }
  }
  try { await link(); } catch { return null; }

  // --- 바뀐 것을 알리기: 이 창과 다른 창
  let radio = null; try { radio = new BroadcastChannel('canvas:' + name); } catch { /* 없거나 막혔으면 다른 창에 알리지 못할 뿐이다 */ }
  const ears = new Set(), tell = path => ears.forEach(f => f(path)), changed = path => { tell(path); radio?.postMessage(path); };
  if (radio) radio.onmessage = e => tell(String(e.data));
  function listen(read, mine, cb, onError) {
    let turn = 0;
    const again = async () => { const my = ++turn; try { const v = await read(); if (ears.has(ear) && my === turn) cb(v); } catch (e) { if (ears.has(ear) && my === turn) onError?.(e); } }, ear = path => { if (mine(path)) again(); };
    ears.add(ear);
    again();
    return () => { ears.delete(ear); };
  }

  const one = async path => snap(path, await run('rows', 'readonly', s => s.get(path)));
  const many = async name => {
    const range = IDBKeyRange.bound(name + '/', name + '/\uffff'), [keys, values] = await run('rows', 'readonly', s => [s.getAllKeys(range), s.getAll(range)]);
    return { docs: keys.map((k, i) => snap(k, values[i])), metadata: META };
  };
  const keep = () => { if (asked) return; asked = true; navigator.storage?.persist?.().catch(() => {}); }; // 브라우저가 함부로 비우지 않게 청한다. 거절해도 쓰는 데는 문제없다
  return {
    db: {
      doc: path => ({
        path, get: () => one(path),
        async set(v) { await run('rows', 'readwrite', s => s.put(v, path)); keep(); changed(path); },
        async delete() { await run('rows', 'readwrite', s => s.delete(path)); changed(path); },
        onSnapshot: (cb, onError) => listen(() => one(path), p => p === path, cb, onError),
      }),
      collection: name => ({ get: () => many(name), onSnapshot: (cb, onError) => listen(() => many(name), p => p.startsWith(name + '/'), cb, onError) }),
    },
    assets: { // 파일은 바이트로 적는다. 파일째로 넣으면 못 읽는 브라우저가 있다
      async upload(blob) { const id = newId(), bytes = await blob.arrayBuffer(); await run('files', 'readwrite', s => s.put({ type: blob.type, bytes }, id)); return { id }; },
      async delete(id) { await run('files', 'readwrite', s => s.delete(id)); },
    },
    async getBlob(id) { const f = await run('files', 'readonly', s => s.get(id)); if (!f) throw Object.assign(new Error('image_missing'), { code: 'image_missing' }); return new Blob([f.bytes], { type: f.type }); },
  };
}
