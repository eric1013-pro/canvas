// THRE3RIC ID: 스튜디오의 작품이 함께 쓰는 로그인. 파일은 복사하지 않고 정해진 주소에서, 로그인하려 할 때만 받는다.
export const ID_HOME = 'https://eric1013-pro.github.io/thre3ric-id/';
/** 이 브라우저에서 연결한 적이 있다는 표시 */
export const ID_KEEP = 'canvas.id';
const FILE = ID_HOME + 'v1/t3id.js';
/** ID의 창에 나오는 안내. 작업을 ID에 저장하지 않으므로, 이어서 한다는 ID의 기본 안내를 쓰지 않는다. 말투는 ID의 창을 따른다 */
const NOTE = ['CANVAS에도 내 카드로 들어와요', '만든 작업은 지금처럼 이 브라우저에 남아요.'];
/** 못 받은 주소는 브라우저가 실패한 채로 기억할 수 있어서, 다시 받을 때는 주소를 조금 바꾼다 */
const fetchT3 = again => import(FILE + (again ? '?again=' + again : ''));

/**
 * ID 파일을 받지 않았거나 CANVAS가 연결되지 않아 me가 없을 때, 그 사람이 아직 ID에 로그인해 있는지 짐작한다. ID는 로그인해 있는 동안 작품마다 카드를 남기고, 나가면 모두 지운다.
 * ID의 내부 이름이라 바뀔 수 있다. 바뀌면 아니라고 답하고, 그러면 DKO 로그인을 숨길 뿐 내보내지는 않는다
 */
export const idKeeps = (uid, keep) => ['dko', 'canvas'].some(work => { try { return JSON.parse((keep ?? localStorage).getItem(`t3id:${work}:me`))?.uid === uid; } catch { return false; } });

/** load(몇 번째 다시): ID 파일을 준다. keep: 이 브라우저에서 연결한 적이 있는지 적어 두는 곳(보통은 localStorage). patience: 파일이나 준비가 끝나지도 끊기지도 않을 때 포기하기까지 */
export function createId({ load = fetchT3, keep, patience = 15000 } = {}) {
  let t3 = null, file = null, job = null, lost = 0, last = null; const ears = new Set(), waits = new Set();
  const box = () => keep ?? localStorage; // 읽기만 해도 막히는 브라우저가 있어서 늘 try 안에서 부른다
  const note = me => { last = me?.uid ?? null; try { me ? box().setItem(ID_KEEP, me.uid) : box().removeItem(ID_KEEP); } catch { /* 기억하지 못하면 다음에 다시 누른다 */ } };
  const kept = () => { try { return box().getItem(ID_KEEP); } catch { return null; } }, known = () => !!kept();
  const soon = job => { let t; return Promise.race([job, new Promise((_, no) => { t = setTimeout(() => no(Object.assign(new Error('ID가 응답하지 않습니다'), { code: 'slow' })), patience); })]).finally(() => clearTimeout(t)); };
  const tell = me => { const was = last ?? kept(); note(me); ears.forEach(fn => fn(me, was)); };
  const s = {
    /** { uid, nick, tag, face } 또는 null */
    get me() { return t3?.me ?? null; },
    /** 이 브라우저에서 연결한 적이 있는지 */
    get known() { return known(); },
    /** 받은 ID 파일이 누구인지 알리기 전에 할 일(파일). 끝내지 못하면 받지 못한 것으로 둔다. link.js가 정한다: 앞 사람의 못다 한 로그아웃 */
    first: async () => {},
    /** ID 파일을 받아 시작한다. 받지 못하면 까닭을 던지고, 다시 부르면 새로 받는다 */
    get() { return job ??= (async () => {
      if (!file) try { const got = await soon(load(lost)); await soon(got.init({ work: 'canvas', theme: 'light', note: NOTE })); file = got; } catch (e) { lost++; throw e; }
      const got = file; await s.first(got); t3 = got; got.onChange(tell); waits.forEach(fn => fn(got)); waits.clear(); if (got.me || known()) tell(got.me ?? null); return got;
    })().catch(e => { job = null; throw e; }); },
    /** ID 파일이 준비되면 fn(파일)을 한 번 부른다. 이것 때문에 받지는 않는다. 그만두는 함수를 돌려준다 */
    ready(fn) { if (t3) fn(t3); else waits.add(fn); return () => waits.delete(fn); },
    /** 지금 로그인한 사람이라는 새 증명. 오래 두면 받아 주지 않으므로 쓸 때마다 부른다 */
    async proof() { return soon((await s.get()).idToken()); },
    /** 이 브라우저에 로그인해 있는 ID의 번호. CANVAS에 연결하지 않았어도 안다. 아무도 없으면 null, 이 ID 파일이 알려 주지 못하면 undefined. got: 아직 알리지 않은 파일에 물을 때 */
    async uid(got) { const now = got ?? await s.get(); return now.uid ? soon(now.uid()) : undefined; },
    /** 사람이 바뀔 때마다 fn(사람 또는 null, 앞 사람의 번호 또는 null) */
    watch(fn) { ears.add(fn); return () => ears.delete(fn); },
    /** 연결했던 브라우저면 이어 받는다 */
    async resume() { try { if (known()) await s.get(); } catch { /* 로그인하지 않은 것으로 둔다 */ } },
    /** 이 기기의 모든 THRE3RIC 작품에서 나간다 */
    async signOut(got) { await soon((got ?? await s.get()).signOut()); },
  };
  return s;
}
