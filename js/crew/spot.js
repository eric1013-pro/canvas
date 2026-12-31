// THRE3RIC ID의 단추가 앉는 자리. 단추는 ID의 파일이 그린다: 로그인 전에는 로그인, 뒤에는 캐릭터와 이름, 누르면 내 ID. CANVAS는 자리와 크기만 정한다.
// 파일이 커서 로그인하려 할 때만 받는다. 그때까지는 똑같이 생긴 것을 세워 둔다. ID가 단추의 모양을 바꾸면 여기와 app.css의 .idb도 맞춘다.
import { h, figure } from '../ui/dom.js';

/** ID 표시: ID가 쓰는 블록 글꼴의 모양 그대로. 안쪽은 뚫려 있어 색을 바탕이 정한다 */
const TAG = 'M200 0H1174L1374 200V1180L1174 1380H200L0 1180V200ZM320 310V1010H504V310ZM564 310V1010H985L1104 891V429L985 310ZM810 500H858V820H810Z';
const tag = () => { const el = figure(1374, 1380, [['currentColor', TAG]]); el.firstChild.setAttribute('fill-rule', 'evenodd'); return el; };

/** 자리 하나 { el, say(글), focus, stop }. onPress: 로그인하기 전에 누르면. say(''): 부르는 말로 돌아간다. focus(): 키보드의 자리가 사라졌으면 단추로 */
export function idSpot(id, { look = 'blue', label, onPress }) {
  const text = h('span', {}, label), mock = h('button', { type: 'button', class: 'idb ' + look }, tag(), text), el = h('div', { class: 't3' }, mock); let drop = null, seat = null;
  const hold = () => (seat ? seat.firstChild?.shadowRoot?.querySelector('button') : mock)?.focus({ preventScroll: true });
  // 로그인 전에는 ID의 창을 열기 전에 할 일이 있어서 먼저 받는다. 로그인한 뒤에는 ID의 단추가 하는 대로 둔다
  el.addEventListener('click', e => { if (id.me) return; e.stopPropagation(); onPress(); }, true);
  const name = () => { el.title = id.me?.nick ?? ''; }, stops = [id.watch(name), id.ready(t3 => {
    const had = document.activeElement === mock; seat = h('div'); mock.replaceWith(seat); drop = t3.button(seat, { look, label, fixed: true }); name();
    if (had) hold();
  })];
  return { el, say(now) { text.textContent = now || label; }, focus() { if ((document.activeElement ?? document.body) === document.body) hold(); }, stop() { stops.forEach(f => f()); drop?.(); } };
}
