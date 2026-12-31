// 한 줄로 만들기: 적은 글을 읽은 결과와, 그것으로 채운 디자인. 글은 이 기기에서만 읽는다.
import { makeWall } from './wall.js';
import { h, choices } from './dom.js';
import { filledCard } from './design.js';
import { tabs } from './fill.js';
import { wearBar } from './brand.js';
import { KINDS, daysTo, readLine } from '../core/auto.js';
import { suggest } from '../gallery/auto.js';
import { find } from '../gallery/find.js';
import { BOARDS } from '../templates/free.js';

export const EXAMPLES = ['크리스마스 이벤트 24일 저녁 8시', '신입 크루 모집 매주 토요일 오후 2시', '겨울 외투 30% 할인 일요일까지', '업데이트 1.4 새 맵 추가, 버그 수정', '생일 파티 초대 토요일 낮 2시 우리 집'];
/** 한 줄을 적는 칸 */
export const lineBox = (value, keep) => h('input', { type: 'text', name: 'line', 'aria-label': '알릴 내용 한 줄', placeholder: EXAMPLES[0], autocomplete: 'off', spellcheck: false, enterKeyHint: 'go', maxLength: 400, value, oninput: e => keep(e.target.value), onpaste: e => {
  const box = e.target, text = e.clipboardData?.getData('text/plain').trim() ?? ''; if (!/\n/.test(text)) return; // 한 줄 칸은 줄바꿈을 버린다. 줄마다 나눠 읽게 ' / '로 바꾼다
  e.preventDefault(); box.setRangeText(text.split(/\s*\n\s*/).join(' / ').slice(0, 400 - box.value.length + box.selectionEnd - box.selectionStart), box.selectionStart, box.selectionEnd, 'end'); keep(box.value);
} });
export const exampleRow = (list, cls, pick) => h('div', { class: 'seg ' + cls }, list.map(v => h('button', { type: 'button', onclick: () => pick(v) }, v)));
/** 빈 칸으로 만들기를 눌렀을 때 */
export function needLine(app, box) { app.notice('알릴 내용을 한 줄로 적어 주세요.'); box.focus(); }

const STEP = 12, FIELDS = [['title', '제목', 80], ['when', '언제', 60], ['place', '어디서', 40], ['off', '혜택', 20], ['more', '덧붙일 말', 400], ['cta', '단추 글', 20]];

export function autoView(app, arg) {
  const begin = text => { const info = readLine(text, app.now()); return { text, info, size: info.size, n: STEP }; };
  /** 고치던 칸이 아직 반영되지 않았으면 반영하고, 지금 내용을 준다 */
  const latest = () => { if (timer) draw(); return { ...o.info }; };
  let o = app.auto = arg?.text ? begin(arg.text) : app.auto ?? { text: '', info: null, size: null, n: STEP };
  let list = [], shown = '', timer;
  const box = lineBox(o.text, v => { o.text = v; }), count = h('p', { class: 'count', role: 'status' }), wall = makeWall(), body = h('div');
  const search = h('button', { type: 'button', class: 'btn w', hidden: true, onclick: () => { app.find = null; app.go('make', { q: o.info.title }); } });
  const more = h('button', { type: 'button', class: 'btn w', hidden: true, onclick: () => { const from = wall.children.length; o.n = from + STEP; grow(); wall.children[from]?.querySelector('.open').focus({ preventScroll: true }); } });
  const wear = wearBar(app, () => draw()), gist = h('span', { class: 'gist' }), boxes = {};
  const shape = h('select', { name: 'f-size', onchange: e => { o.size = e.target.value || null; o.picked = true; o.n = STEP; draw(); } }, h('option', { value: '' }, '모두'), BOARDS.map(b => h('option', { value: b.id }, b.name)));
  const kinds = h('div'), read = h('details', { class: 'read', open: matchMedia('(min-width: 1001px)').matches }, h('summary', {}, '이렇게 읽었어요', gist),
    h('div', { class: 'rows' }, kinds, h('div', { class: 'fs' }, FIELDS.map(([key, label, maxLength]) => h('label', { class: 'pickone k-' + key }, h('span', {}, label), boxes[key] = h('input', { type: 'text', name: key, maxLength, autocomplete: 'off', oninput: e => { o.info[key] = e.target.value.trim(); if (key === 'when') o.info.days = daysTo(o.info.when, app.now()); o.n = STEP; tell(); clearTimeout(timer); timer = setTimeout(draw, 260); } }))))));

  /** 접혀 있을 때도 무엇으로 읽었는지 보인다 */
  function tell() { gist.textContent = [o.info.title, o.info.when, o.info.place].filter(Boolean).join(', '); }
  /** 읽은 결과를 칸에 넣는다 */
  function fill() {
    for (const [key] of FIELDS) boxes[key].value = o.info[key];
    boxes.cta.placeholder = KINDS.find(k => k[0] === o.info.kind)[2]; shape.value = o.size ?? '';
    const seg = choices(KINDS.map(([id, label]) => ({ id, label })), o.info.kind, id => { o.info.kind = id; o.n = STEP; boxes.cta.placeholder = KINDS.find(k => k[0] === id)[2]; draw(); }); seg.classList.add('row'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', '종류'); kinds.replaceChildren(seg);
    tell();
  }
  /** 보여 줄 개수만큼 이어 붙인다 */
  function grow(old = new Map()) {
    for (const r of list.slice(wall.children.length, o.n)) wall.append(filledCard(app, r, { ...o.info }, latest, old.get(r.design.id)));
    const rest = list.length - wall.children.length; more.hidden = rest <= 0; more.textContent = `${Math.min(STEP, rest)}가지 더 보기`;
  }
  function draw() {
    clearTimeout(timer); timer = 0;
    const { info, size } = o, now = JSON.stringify([info, size, app.wear]);
    if (now === shown) return; // 같은 내용이면 벽을 새로 그리지 않는다
    shown = now; list = suggest(info, { size });
    count.textContent = !info.title ? '제목을 적어 주세요.' : list.length ? `어울리는 디자인 ${list.length}가지` : '이 글이 들어가는 디자인이 없습니다. 제목을 줄이거나 모양을 바꿔 보세요.';
    const word = info.kind === 'quote' && info.title.length <= 8 && !info.when && !info.place && !info.more && !!find({ q: info.title }).length; search.hidden = !word; search.textContent = word ? `‘${info.title}’ 디자인 찾기` : '';
    const old = new Map([...wall.querySelectorAll('.open')].map(b => [b.dataset.id, b.querySelector('canvas')]));
    wall.replaceChildren(); grow(old);
  }
  /** 적은 글이 있으면 결과를, 없으면 예시 문장을 */
  function start(text) {
    if (text) { const { size, picked } = o; o = app.auto = begin(text); if (picked && !o.size) Object.assign(o, { size, picked }); } // 직접 고른 모양은 글을 다시 적어도 남긴다
    box.value = o.text;
    if (!o.info) { body.replaceChildren(h('div', { class: 'blank' }, h('p', {}, '이렇게 적으면 됩니다.'), exampleRow(EXAMPLES, 'tries', start))); return; }
    body.replaceChildren(h('div', { class: 'both' }, read, h('div', {}, wear.el, h('div', { class: 'got' }, count, search, h('label', { class: 'pickone side' }, h('span', {}, '모양'), shape)), wall, h('div', { class: 'after' }, more))));
    fill(); draw();
  }
  const el = h('div', { class: 'page auto' }, h('h1', {}, '한 줄로 만들기'), tabs(app, 'auto'),
    h('form', { class: 'seek', onsubmit: e => { e.preventDefault(); const text = box.value.trim(); if (!text) { needLine(app, box); return; } start(text); if (matchMedia('(pointer: coarse)').matches) box.blur(); } }, box, h('button', { type: 'submit', class: 'btn' }, '만들기')), body);
  start();
  return { el, update() { wear.draw(); if (o.info && app.last.wear) draw(); }, leave() { clearTimeout(timer); } };
}
