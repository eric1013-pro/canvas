// 심볼과 색 고르기. 로고와 앱 아이콘이 함께 쓴다. o: { mark: { kind, id, src, w, h }, pal, own }
import { h, choices } from './dom.js';
import { drawOn } from './edit-tools.js';
import { FAILS } from './picker.js';
import { loadFonts } from '../render/fonts.js';
import { loadImage } from '../render/images.js';
import { prepareUpload } from '../store/upload.js';
import { OBJECTS } from '../render/objects.js';
import { Kit } from '../gallery/kit.js';
import { measure } from '../gallery/measure.js';
import { isColor } from '../core/layers.js';
import { INK } from '../core/color.js';
import { MARKS, PALS, PICTURES, firstMark, logoColors } from '../logo/index.js';
import { drawMark } from '../logo/marks.js';

export const KINDS = [['shape', '도형'], ['object', '그림'], ['letter', '첫 글자'], ['photo', '내 그림'], ['none', '없음']];
export const NO_MARK = { kind: 'shape', id: null, src: null };
const size = n => typeof n === 'number' && n >= 1 && n <= 20000;
/** 기억해 둔 심볼과 색에서 이상한 값을 처음 값으로 */
export function soundPick(o) {
  o.mark = { ...NO_MARK, ...o.mark }; if (!KINDS.some(k => k[0] === o.mark.kind)) o.mark = { ...NO_MARK };
  if (!PALS[o.pal]) o.pal = 0; if (!Array.isArray(o.own) || o.own.length < 2 || !o.own.every(isColor)) o.own = null; return o;
}
/** 고른 색 묶음 [이름, 주된 색, 곁들이는 색, 글자색] */
export const palOf = o => o.own ? ['직접 고른 색', o.own[0], o.own[1], o.own[2] ?? INK] : PALS[o.pal];
/** 그릴 심볼. 아직 고르지 않은 것은 이름에 따라 정하고, 올린 그림이 없으면 첫 글자로 */
export function markOf({ kind, id, src, w, h }, name) {
  if (kind === 'photo') return src ? { kind, src, ...(size(w) && size(h) && { w, h }) } : { kind: 'letter' };
  return kind === 'shape' ? { kind, id: MARKS[id] ? id : firstMark(name) } : kind === 'object' ? { kind, id: PICTURES.includes(id) ? id : PICTURES[0] } : { kind };
}
/** 심볼 하나의 작은 그림 */
function markPic(mark, c) {
  const pic = h('canvas', { width: 104, height: 104, 'aria-hidden': 'true' });
  loadFonts(['pre']).then(() => { const k = new Kit({ w: 100, h: 100 }, c, measure); k.page(null); drawMark(k, { mark, font: null, init: '' }, 540, 540, 900); drawOn(pic, k.pages[0].layers); }, () => {});
  return pic;
}
/** 글 하나를 적는 칸 */
export const textBox = (o, name, label, maxLength, placeholder, soon) => h('label', { class: 'pickone' }, h('span', {}, label), h('input', { type: 'text', name, maxLength, placeholder, autocomplete: 'off', spellcheck: false, value: o[name], oninput: e => { o[name] = e.target.value; soon(); } }));
export const group = (label, ...kids) => h('div', { class: 'grp', role: 'group', 'aria-label': label }, h('h3', {}, label), kids);

/** kinds: 고를 수 있는 종류, chosen(): 지금 그려지는 심볼, now(): 바뀐 것을 바로 그린다. changed(kind): 종류가 바뀌었을 때 */
export function symbolPicker(app, o, { kinds, chosen, now, changed = () => {} }) {
  let gone = false; const list = h('div', { class: 'syms' });
  function draw() {
    const { kind } = o.mark, c = logoColors(palOf(o)); list.hidden = kind === 'letter' || kind === 'none';
    const pick = id => { o.mark = { ...o.mark, id }; for (const b of list.querySelectorAll('.it')) b.setAttribute('aria-pressed', String(b.dataset.id === id)); now(); };
    const at = chosen().id, item = (id, label, colors) => h('button', { type: 'button', class: 'it', 'data-id': id, 'aria-label': label, title: label, 'aria-pressed': String(id === at), onclick: () => pick(id) }, markPic({ kind, id }, colors));
    if (kind === 'photo') {
      const file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', onchange: async () => {
        const f = file.files[0]; file.value = ''; if (!f) return; if (!app.store) { app.notice('아직 연결하는 중입니다. 잠시 뒤에 다시 해 주세요.'); return; }
        app.notice('그림을 넣는 중입니다.'); try { const p = await prepareUpload(f), src = await app.store.putImage(p), old = o.mark.src; o.mark = { ...o.mark, src, w: p.w, h: p.h }; if (!gone) { draw(); now(); if (old && ![app.logo, app.icon, app.last.logo, app.last.icon].some(x => x?.mark?.src === old)) app.store.release([old]).catch(() => {}); } } catch (e) { app.notice(FAILS[e.code] ?? e.message); }
      } });
      list.replaceChildren(h('label', { class: 'btn w up' }, file, h('span', {}, o.mark.src ? '다른 그림 올리기' : '그림 올리기')), h('p', { class: 'hint' }, '배경이 투명한 PNG가 가장 깔끔합니다. 올린 그림은 이 앱 안에만 있습니다.'));
    } else list.replaceChildren(h('div', { class: 'its' }, kind === 'shape' ? Object.entries(MARKS).map(([id, [label]]) => item(id, label, c)) : kind === 'object' ? PICTURES.map(id => item(id, OBJECTS[id].name, { ...c, a: OBJECTS[id].color ?? c.a })) : []));
    show();
  }
  /** 고른 심볼이 보이는 자리까지 민다 */
  function show() { const b = list.querySelector('[aria-pressed=true]'); if (b) { list.scrollLeft = b.offsetLeft - list.clientWidth / 2 + 28; list.scrollTop = b.offsetTop - list.clientHeight / 2 + 28; } }
  const seg = choices(KINDS.filter(k => kinds.includes(k[0])).map(([id, label]) => ({ id, label })), o.mark.kind, id => { o.mark = { ...o.mark, kind: id, id: null }; draw(); changed(id); now(); }); seg.classList.add('row', 'kinds2');
  /** 전에 올린 그림이 지워졌으면 첫 글자로 되돌린다 */
  const check = () => { if (o.mark.kind === 'photo' && o.mark.src && app.store) loadImage(o.mark.src, app.store).catch(e => { if (gone || e.code !== 'image_missing') return; o.mark = { ...o.mark, src: null }; draw(); now(); }); };
  check(); let linked = !!app.store;
  /** 저장소가 막 연결됐으면 올린 그림으로 다시 그린다 */
  function update() { if (linked || !app.store) return; linked = true; if (o.mark.kind === 'photo' && o.mark.src) { check(); now(); } }
  return { nodes: [seg, list], draw, show, update, leave() { gone = true; } };
}
/** now(): 색 묶음을 골랐을 때, soon(): 색을 끌어 고르는 동안, done(): 다 골랐을 때 */
export function colorPicker(o, { now, soon, done }) {
  const pals = h('div', { class: 'pals row' }), own = [0, 1].map(i => h('input', { type: 'color', name: 'own' + (i + 1), 'aria-label': i ? '곁들이는 색 고르기' : '주된 색 고르기', oninput: e => { o.own = [...o.own ?? palOf(o).slice(1, 3)]; o.own[i] = e.target.value.toUpperCase(); mark(); soon(); }, onchange: done }));
  function mark() { const p = palOf(o); [...pals.children].forEach((b, i) => b.setAttribute('aria-pressed', String(!o.own && i === o.pal))); own.forEach((e, i) => { e.value = p[i + 1].toLowerCase(); }); }
  pals.append(...PALS.map(([label, ...c], i) => h('button', { type: 'button', 'aria-label': label, title: label, onclick: () => { o.pal = i; o.own = null; mark(); done(); now(); } }, c.slice(0, 2).map(x => h('i', { vars: { background: x } }))))); mark();
  return h('div', { class: 'cols' }, pals, h('div', { class: 'own2' }, own, h('span', {}, '직접 고르기')));
}
/** 적은 것을 기억하고 다시 그리기: soon은 잠깐 모았다가, now는 바로 */
export function redraw(app, key, o, draw) {
  let timer = 0; const keep = () => app.remember({ [key]: { ...o } }), now = () => { clearTimeout(timer); timer = 0; keep(); draw(); };
  return { now, soon() { clearTimeout(timer); timer = setTimeout(now, 240); }, flush() { if (timer) now(); }, leave() { if (timer) { clearTimeout(timer); timer = 0; keep(); } } };
}
