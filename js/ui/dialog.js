import { h } from './dom.js';

/** 페이지 안 창. close(값)으로 닫으면 result가 그 값으로 끝난다. 밖을 누르거나 Esc를 누르면 fallback. hold()가 참인 동안에는 그렇게 닫히지 않는다. */
export function openDialog(root, { title, cls = '', fallback = null, hold = () => false, build }) {
  let done;
  const result = new Promise(r => { done = r; }), before = document.activeElement;
  const box = h('dialog', { class: cls, 'aria-label': title }, h('div', { class: 'dl' }));
  const close = value => { if (!box.isConnected) return; box.close(); box.remove(); if (before?.isConnected) before.focus({ preventScroll: true }); done(value); };
  box.firstChild.append(h('h2', {}, title), ...[build(close)].flat());
  box.addEventListener('cancel', e => { e.preventDefault(); if (!hold()) close(fallback); });
  box.addEventListener('click', e => { if (e.target === box && !hold()) close(fallback); });
  box.addEventListener('close', () => { if (!box.isConnected) return; if (hold()) box.showModal(); else close(fallback); }); // Esc나 뒤로 가기를 거듭하면 브라우저가 묻지 않고 닫는다
  root.append(box);
  box.showModal();
  return { box, close, result };
}

/** 예, 아니요를 묻는다 */
export function ask(root, { title, body, ok = '확인', cancel = '취소', danger = false }) {
  return openDialog(root, { title, cls: 'ask', fallback: false, build: close => [
    body && h('p', {}, body),
    h('div', { class: 'end' }, h('button', { type: 'button', class: 'btn w', onclick: () => close(false) }, cancel), h('button', { type: 'button', class: danger ? 'btn r' : 'btn', onclick: () => close(true) }, ok)),
  ].filter(Boolean) }).result;
}

/** 잠깐 떴다 사라지는 알림 */
export function toaster(root) {
  const el = h('div', { class: 'toast', role: 'status', hidden: true });
  let timer;
  root.append(el);
  return text => {
    el.textContent = text;
    el.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => { el.hidden = true; }, 3600);
  };
}
