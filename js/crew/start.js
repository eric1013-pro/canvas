// 크루용의 시작. DKO와 같은 Firebase에 연결한다.
import { startCrew } from './app.js';
import { createSession } from './session.js';
import { hasDkoLogin, connect } from './firebase.js';
import { makeDko } from './dko.js';

startCrew(document.getElementById('app'), { session: createSession({ has: hasDkoLogin, open: async () => makeDko(await connect()) }) });
