// 빈 판 만들기: 크기를 고르거나 적는다
import { h } from './dom.js';
import { openDialog } from './dialog.js';
import free, { BOARDS, BOARD_MIN, BOARD_MAX } from '../templates/free.js';
import { newDoc } from '../core/doc.js';

/** 빈 판은 어느 작품의 것도 아니다 */
const NONE = { id: 'none', name: 'CANVAS', kind: '', state: '', line: '', intro: '', features: [], cta: '', url: '', dark: '#1F75FF', bright: '#FFC92B', private: false, images: { hero: null, cast: [], screens: [] } };
export const newBoard = ({ w, h }, now, name = '새 판') => ({ ...newDoc(free, NONE, [], now), name, size: { w, h } });

export function openBlank(app) {
  return openDialog(app.root, { title: '어떤 크기로 만들까요?', build(close) {
    const go = (size, name) => { close(); app.go('edit', { doc: newBoard(size, app.now(), name) }); };
    const box = name => h('input', { type: 'text', inputMode: 'numeric', autocomplete: 'off', 'aria-label': name, maxLength: 5 }), w = box('가로'), t = box('세로');
    const say = h('p', { class: 'warnline', role: 'alert', hidden: true }), read = e => /^\d+$/.test(e.value.trim()) ? Number(e.value) : 0, fine = n => n >= BOARD_MIN && n <= BOARD_MAX;
    const own = () => {
      const size = { w: read(w), h: read(t) };
      if (fine(size.w) && fine(size.h)) { go(size); return; }
      say.textContent = `가로와 세로를 ${BOARD_MIN}에서 ${BOARD_MAX} 사이의 숫자로 적어 주세요.`;
      say.hidden = false;
      (fine(size.w) ? t : w).focus();
    };
    const enter = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); own(); } };
    w.addEventListener('keydown', enter); t.addEventListener('keydown', enter);
    return [
      h('div', { class: 'boards' }, BOARDS.map(b => h('button', { type: 'button', onclick: () => go(b, b.name) }, h('span', { class: 'bx' }, h('i', { vars: { '--r': b.w / b.h } })), h('b', {}, b.name), h('small', {}, `${b.w}×${b.h}`), h('small', {}, b.use)))),
      h('div', {}, h('h3', {}, '직접 적기'), h('div', { class: 'own' }, w, h('span', {}, '×'), t, h('button', { type: 'button', class: 'btn w', onclick: own }, '이 크기로 만들기'))), say,
      h('div', { class: 'end' }, h('button', { type: 'button', class: 'btn w', onclick: () => close() }, '취소'))];
  } });
}
