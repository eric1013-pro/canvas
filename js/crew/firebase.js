// DKO와 같은 Firebase에 연결한다. 라이브러리는 필요할 때만 받는다.
const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/firebase-';
/** DKO 웹 앱에 공개되어 있는 연결 정보. 비밀 값이 아니며, 누가 무엇을 할 수 있는지는 DKO의 규칙이 정한다. */
export const CONFIG = {
  apiKey: 'AIzaSyDSKD8s5zrfSWsakM01pyRmuTRHa7vmZgA', authDomain: 'overwatche3-6508d.firebaseapp.com', projectId: 'overwatche3-6508d',
  storageBucket: 'overwatche3-6508d.firebasestorage.app', messagingSenderId: '462686197585', appId: '1:462686197585:web:0a23aee3fa142f149ca570',
};

const CLOSED = { mode: 'off', until: 0 };
/** DKO가 THRE3RIC ID로 들어오는 문을 열었는지 { mode, until: 예전 아이디의 기한 }. DKO는 기한을 due에 적는다. 라이브러리를 받지 않고 문서 하나만 읽는다. 읽지 못하거나 모르는 값이면 닫힌 것으로 본다 */
export async function readSwitch({ config = CONFIG, host = 'https://firestore.googleapis.com', wait = 4000, get = (...a) => fetch(...a) } = {}) {
  let timer; const late = new Promise((_, no) => { timer = setTimeout(no, wait, new Error('늦음')); });
  try {
    const read = async () => { const r = await get(`${host}/v1/projects/${config.projectId}/databases/(default)/documents/artifacts/dko-overwatch-crew/public/data/config/t3id?key=${config.apiKey}`, { cache: 'no-store' }); if (r.status >= 500 || r.status === 429) throw new Error('늦음'); return r.ok ? (await r.json()).fields : null; };
    const f = await Promise.race([read(), late]), mode = f?.mode?.stringValue, due = f?.due ?? f?.until; return ['staff', 'link', 'all'].includes(mode) ? { mode, until: Number(due?.integerValue ?? due?.doubleValue) || 0 } : CLOSED;
  } finally { clearTimeout(timer); }
}

/** 이 브라우저에 DKO 로그인이 남아 있는지. 라이브러리를 받지 않고, 없던 저장소를 만들지도 않는다. */
export function hasDkoLogin(apiKey = CONFIG.apiKey) {
  const key = `firebase:authUser:${apiKey}:[DEFAULT]`;
  try { if (localStorage.getItem(key)) return Promise.resolve(true); } catch { return Promise.resolve(false); }
  return new Promise(done => {
    let ask; try { ask = indexedDB.open('firebaseLocalStorageDb'); } catch { done(false); return; }
    ask.onupgradeneeded = () => ask.transaction.abort(); // 저장소가 없었다는 뜻. 되돌리면 생기지 않는다
    ask.onerror = e => { e.preventDefault(); done(false); };
    ask.onsuccess = () => {
      const db = ask.result, end = v => { db.close(); done(v); };
      if (!db.objectStoreNames.contains('firebaseLocalStorage')) { end(false); return; }
      const got = db.transaction('firebaseLocalStorage').objectStore('firebaseLocalStorage').get(key); got.onsuccess = () => end(!!got.result); got.onerror = () => end(false);
    };
  });
}

/** hook은 시험에서 시험 서버로 돌릴 때만 쓴다. */
export async function connect({ config = CONFIG, hook } = {}) {
  let A, U, D, S;
  try { [A, U, D, S] = await Promise.all(['app', 'auth', 'firestore-lite', 'storage'].map(n => import(`${SDK}${n}.js`))); } catch (cause) { throw Object.assign(new Error('Firebase를 받지 못했습니다'), { code: 'network', cause }); }
  const app = A.initializeApp(config), auth = U.getAuth(app), db = D.getFirestore(app), files = S.getStorage(app);
  /** DKO의 서버 함수. 라이브러리는 처음 부를 때 받는다 */
  const call = async (name, data) => { const F = await import(`${SDK}functions.js`); return (await F.httpsCallable(F.getFunctions(app, 'asia-northeast3'), name, { timeout: 20000 })(data)).data; };
  const fb = { U, D, S, auth, db, files, call };
  hook?.(fb);
  files.maxUploadRetryTime = files.maxOperationRetryTime = 20000;
  await auth.authStateReady();
  return fb;
}
