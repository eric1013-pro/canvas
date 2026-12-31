// 공개 사이트의 시작. DKO와 같은 Firebase에 연결하고, THRE3RIC ID를 쓴다.
import { startCrew } from './app.js';
import { createSession } from './session.js';
import { hasDkoLogin, connect, readSwitch } from './firebase.js';
import { makeDko } from './dko.js';
import { createId } from './id.js';

startCrew(document.getElementById('app'), { session: createSession({ has: hasDkoLogin, open: async guard => makeDko(await connect(), { guard }) }), id: createId(), read: readSwitch });
