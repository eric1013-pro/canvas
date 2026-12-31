// 머리띠와 첫 화면에서 THRE3RIC ID로 로그인하기
import { h } from '../ui/dom.js';
import { idSpot } from './spot.js';
import { enter, settle, LOADING, LOST, ENTER } from './login.js';

/** 머리띠와 첫 화면의 자리. 둘은 한 몸이라 어느 쪽을 눌러도 한 번만 연다. back: 연결했던 브라우저에서 이어 받는 일이 끝나는 때 */
export function idDesk(app, { id, link }, back) {
  const said = h('span', { class: 'unseen', role: 'status' }), spots = []; let wait = id.known ? 'check' : '', turn = 0;
  const SAY = { check: ['로그인을 확인하는 중입니다', '확인 중'], load: [LOADING, '여는 중'], '': ['', ''] }, say = now => { wait = now; spots.forEach(s => s.say(SAY[now][s.small ? 1 : 0])); said.textContent = now === 'load' ? LOADING : ''; };
  /** s: 누른 자리. 로그인하면 ID가 제 단추를 새로 그려서, 창이 닫힌 뒤 키보드의 자리를 돌려놓는다 */
  async function press(s) {
    if (wait === 'load') return; const mine = ++turn, still = () => mine === turn; say('load');
    let t3; try { t3 = await id.get(); } catch { if (still()) { say(''); app.notice(LOST); } return; }
    const clean = await settle(app, link, still); if (!still()) return; say(''); if (clean && !id.me) await enter(app, t3, link, s.focus);
  }
  /** 기다리는 동안 다른 것을 누르거나 쓰거나 다른 화면으로 가면, 늦게 온 ID의 창이 끼어들지 않게 그만둔다 */
  const quit = e => { if (wait === 'load' && !spots.some(s => e.composedPath().includes(s.el))) { turn++; say(''); } };
  app.root.addEventListener('click', quit, true); app.root.addEventListener('focusin', quit); addEventListener('hashchange', quit);
  back.then(() => { if (wait === 'check') say(''); });
  const add = (small, look, label) => { const s = Object.assign(idSpot(id, { look, label, onPress: () => press(s) }), { small }); spots.push(s); say(wait); return s.el; };
  return {
    side: () => h('div', { class: 'idseat' }, add(true, 'ink', '로그인'), said),
    door() { const hint = h('p'), show = () => { hint.textContent = id.me ? '작업은 이 브라우저에만 남습니다.' : '로그인 없이도 만들고 저장할 수 있습니다.'; }; id.watch(show); show(); return h('div', { class: 'door' }, hint, add(false, 'blue', ENTER)); },
  };
}
