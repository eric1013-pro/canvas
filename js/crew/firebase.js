// DKO와 같은 Firebase에 연결한다. 라이브러리는 필요할 때만 받는다.
const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/firebase-';
/** DKO 웹 앱에 공개되어 있는 연결 정보. 비밀 값이 아니며, 누가 무엇을 할 수 있는지는 DKO의 규칙이 정한다. */
export const CONFIG = {
  apiKey: 'AIzaSyDSKD8s5zrfSWsakM01pyRmuTRHa7vmZgA', authDomain: 'overwatche3-6508d.firebaseapp.com', projectId: 'overwatche3-6508d',
  storageBucket: 'overwatche3-6508d.firebasestorage.app', messagingSenderId: '462686197585', appId: '1:462686197585:web:0a23aee3fa142f149ca570',
};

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
  const app = A.initializeApp(config), auth = U.getAuth(app), db = D.getFirestore(app), files = S.getStorage(app), fb = { U, D, S, auth, db, files };
  hook?.(fb);
  files.maxUploadRetryTime = files.maxOperationRetryTime = 20000;
  await auth.authStateReady();
  return fb;
}
