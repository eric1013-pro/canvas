// 자동 저장. 화면은 touch로 "고쳤다"만 알리고, 언제 어떻게 저장할지는 여기서 정한다.

/** 열쇠의 순서가 달라도 같은 값이면 같은 글이 나온다 */
const flat = v => Array.isArray(v) ? v.map(flat) : v && typeof v === 'object' ? Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => [k, flat(v[k])]) : v;
const same = (a, b) => JSON.stringify(flat({ ...a, rev: 0, edited: 0 })) === JSON.stringify(flat({ ...b, rev: 0, edited: 0 }));

/**
 * state: idle(고친 것 없음) dirty saving saved failed full conflict off(저장소 없음)
 * onRemote(doc): 여기서 고친 것이 없는데 다른 기기에서 바뀌었을 때
 */
export function createSaver({ store, doc, baseRev = null, delay = 1000, onState = () => {}, onRemote = () => {} }) {
  let id = doc.id, base = baseRev, state = baseRev ? 'saved' : 'idle';
  let want = null, tried = null, current = null, remote = null, job = null, timer, unwatch = () => {};
  let mine = new Set([base]); // 이 화면이 알고 있는 저장본들
  const set = s => { if (s !== state) { state = s; onState(s); } };
  const own = rev => { base = rev; mine.add(rev); };

  function compare() {
    if (job || !remote || state === 'conflict') return;
    const d = remote.doc, rev = d?.rev ?? null;
    if (mine.has(rev)) return;
    if (tried && d && same(d, tried)) { // 실패한 줄 알았던 저장이 실은 됐다
      own(rev);
      if (want === tried) { want = null; set('saved'); }
      tried = null;
    } else if (want) { current = d; clearTimeout(timer); set('conflict'); } else if (d) { own(rev); onRemote(d); }
  }
  function watch() {
    unwatch();
    remote = null;
    if (store.online) unwatch = store.watchDoc(id, (d, { stale, pending }) => { if (!stale && !pending) { remote = { doc: d }; compare(); } }, () => {});
  }
  async function run() {
    set('saving');
    while (want) {
      const d = want;
      try {
        own(await store.saveDoc({ ...d, edited: new Date().toISOString() }, base));
        tried = null;
        if (want === d) want = null;
      } catch (e) {
        if (e.code !== 'conflict') { tried = d; set(e.code === 'full' ? 'full' : 'failed'); return; }
        if (tried && e.current && same(e.current, tried)) { own(e.current.rev); tried = null; continue; }
        current = e.current;
        set('conflict');
        return;
      }
    }
    set('saved');
  }
  const saver = {
    get state() { return state; }, get base() { return base; },
    /** 충돌했을 때, 다른 기기가 저장한 내용. 지워졌으면 null */
    get current() { return current; },
    touch(d) {
      want = d;
      if (state === 'conflict') return;
      if (!store.online) { set('off'); return; }
      if (!job) set('dirty');
      clearTimeout(timer);
      timer = setTimeout(saver.flush, delay);
    },
    flush() {
      clearTimeout(timer);
      if (job) return job;
      if (!want || !store.online || state === 'conflict') return Promise.resolve();
      job = run().finally(() => { job = null; compare(); });
      return job;
    },
    /** 다른 기기의 내용을 받아들인다 */
    accept(d) { own(d.rev); want = tried = current = null; set('saved'); },
    /** 새 작업으로 갈라져 나간다 */
    fork(d) {
      id = d.id; base = null; mine = new Set([null]); tried = current = null; want = d;
      set('dirty');
      watch();
      saver.flush();
    },
    stop() { clearTimeout(timer); unwatch(); },
  };
  watch();
  return saver;
}
