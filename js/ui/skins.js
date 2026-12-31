// 테마 고르기: 두 종이의 작은 모습을 보고 누르면 화면이 넘어가며 바뀐다
import { h } from './dom.js';
import { openDialog } from './dialog.js';
import { THEMES } from './theme.js';

let last = null, aim = null; // 마지막에 시작한 넘기기와, 거기서 바뀔 테마
/** 종이가 넘어가듯 오른쪽 아래부터 바꾼다. 그럴 수 없는 브라우저이거나 움직임을 줄였으면 바로 바꾼다 */
export function turn(theme, id, doc = document) {
  if (id === (aim ?? theme.now)) return;
  if (!doc.startViewTransition || matchMedia('(prefers-reduced-motion:reduce)').matches) { theme.set(id); return; }
  aim = id; const root = doc.documentElement, move = last = doc.startViewTransition(() => { theme.set(id); if (last === move) aim = null; }); root.classList.add('turning');
  move.ready.catch(() => {}); move.finished.catch(() => {}).then(() => { if (last === move) root.classList.remove('turning'); });
}
/** 다음 테마로 */
export const turnNext = theme => turn(theme, THEMES[(THEMES.findIndex(t => t.id === (aim ?? theme.now)) + 1) % THEMES.length].id);

export function openTheme(app) {
  return openDialog(app.root, { title: '테마', cls: 'ask', build: close => {
    const keys = THEMES.map(({ id, name }) => h('button', { type: 'button', class: 'skin', 'data-theme': id, 'aria-pressed': String(id === app.theme.now), onclick: () => turn(app.theme, id) },
      h('span', { class: 'mini', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), h('b', {}, name)));
    app.theme.watch(() => { for (const k of keys) k.setAttribute('aria-pressed', String(k.dataset.theme === app.theme.now)); return keys[0].isConnected; });
    return [h('div', { class: 'skins' }, keys), h('p', { class: 'hint' }, '만드는 그림의 색은 바뀌지 않습니다.'), h('div', { class: 'end' }, h('button', { type: 'button', class: 'btn w', onclick: () => close() }, '닫기'))];
  } });
}
