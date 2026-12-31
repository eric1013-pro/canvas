// 양식: 디자인을 찾아 고르는 화면. 낱말, 쓰는 곳, 색, 분위기, 모양으로 거른다.
import { h, choices } from './dom.js';
import { designCard } from './design.js';
import { formCard, notices, workNow, tabs } from './fill.js';
import { wearBar } from './brand.js';
import { find, MOODS } from '../gallery/find.js';
import { USES } from '../gallery/index.js';
import { COLORS, makeIndex, search } from '../core/search.js';
import { BOARDS } from '../templates/free.js';
import { TEMPLATES, GROUPS } from '../templates/index.js';
import { makeWall } from './wall.js';

/** 자주 찾는 말 */
export const POPULAR = ['크리스마스', '카페', '모집', '업데이트', '할인', '생일', '여행', '파란 포스터'];
/** 작품으로 채우는 양식을 찾는 말 */
const FORM_WORDS = { slant: '업데이트 새소식 기울기', extra: '신문 호외 속보 뉴스', chat: '메신저 대화 채팅', receipt: '영수증 가격 목록', silhouette: '실루엣 티저 예고 그림자', hills: '언덕 풍경 예고', figure: '피규어 장난감 상자', dday: '디데이 카운트다운 날짜', weather: '날씨 예보', phones: '휴대폰 화면 앱', beforeafter: '비교 전후', blueprint: '설계도 도면', metro: '지하철 노선도', film: '필름 사진 장면', store: '스토어 앱 소개', card: '트레이딩 카드 캐릭터', stamps: '우표 기념', comic: '만화 컷 웹툰' };
let forms0;
const formsFor = q => { if (!q.trim()) return []; forms0 ??= makeIndex(TEMPLATES.map(t => ({ id: t.id, name: t.name, useName: GROUPS.find(g => g[0] === t.group)[1], famName: '', mood: [], tags: (FORM_WORDS[t.id] ?? '').split(' ').filter(Boolean), words: [], colors: [] }))); const ids = new Set(search(forms0, { q }).map(r => r.item.id)); return TEMPLATES.filter(t => ids.has(t.id)); };

export function makeView(app, arg) {
  const o = app.find = { q: '', use: null, color: null, mood: null, size: null, ...(arg ?? app.find) };
  const say = h('div', { class: 'says0' }), count = h('p', { class: 'count', role: 'status' }), wall = makeWall(), formWall = makeWall(), forms = h('section', { class: 'more-forms', hidden: true });
  const box = h('input', { type: 'search', name: 'q', 'aria-label': '디자인 찾기', placeholder: '크리스마스, 카페, 파란 포스터', autocomplete: 'off', spellcheck: false, enterKeyHint: 'search', maxLength: 80, value: o.q });
  const wear = wearBar(app, () => draw()); let timer; const later = () => { clearTimeout(timer); timer = setTimeout(draw, 140); };
  box.addEventListener('input', () => { o.q = box.value; later(); });
  const set = (key, v) => { o[key] = v; draw(); };
  const drop = (label, key, list) => h('label', { class: 'pickone' }, h('span', {}, label), h('select', { name: 'f-' + key, onchange: e => set(key, e.target.value || null) }, h('option', { value: '' }, '모두'), list.map(([v, n]) => h('option', { value: v, selected: v === o[key] }, n))));
  const hues = h('div', { class: 'hues' }, COLORS.map(([name, hex]) => h('button', { type: 'button', 'aria-label': name, title: name, vars: { '--k': hex }, onclick: () => set('color', o.color === name ? null : name) })));
  const reset = h('button', { type: 'button', class: 'btn w', onclick: () => { Object.assign(o, { q: '', use: null, color: null, mood: null, size: null }); fill(); draw(); box.focus(); } }, '모두 지우기');
  const uses = h('div');
  function fill() {
    box.value = o.q;
    const seg = choices([{ id: '', label: '전체' }, ...USES.map(([id, label]) => ({ id, label }))], o.use ?? '', id => set('use', id || null)); seg.classList.add('row'); uses.replaceChildren(seg);
    const a = filters.querySelector('[name="f-mood"]'), b = filters.querySelector('[name="f-size"]'); a.value = o.mood ?? ''; b.value = o.size ?? '';
  }
  const filters = h('div', { class: 'flt find' }, h('fieldset', { class: 'full' }, h('legend', {}, '쓰는 곳'), uses), h('fieldset', {}, h('legend', {}, '색'), hues), drop('분위기', 'mood', [...MOODS].sort((x, y) => x.localeCompare(y, 'ko')).map(m => [m, m])), drop('모양', 'size', BOARDS.map(b => [b.id, b.name])));
  const el = h('div', { class: 'page' }, h('h1', {}, '어떤 디자인으로 만들까요?'), tabs(app, 'make'), say,
    h('form', { class: 'seek', role: 'search', onsubmit: e => { e.preventDefault(); clearTimeout(timer); draw(); if (matchMedia('(pointer: coarse)').matches) box.blur(); } }, box, h('button', { type: 'submit', class: 'btn' }, '찾기')), h('div', { class: 'seg row finds', role: 'group', 'aria-label': '자주 찾는 말' }, POPULAR.map(w => h('button', { type: 'button', onclick: () => only(w) }, w))), filters, wear.el, h('div', { class: 'got' }, count, reset), wall, forms);
  /** 이 말로만 찾는다 */
  function only(w) { clearTimeout(timer); Object.assign(o, { q: w, use: null, color: null, mood: null, size: null }); fill(); draw(); }
  let shown = '';
  function draw() {
    const list = find(o), used = !!(o.q.trim() || o.use || o.color || o.mood || o.size), more = o.use || o.color || o.mood || o.size ? [] : formsFor(o.q);
    for (const b of hues.children) b.setAttribute('aria-pressed', String(b.title === o.color));
    reset.hidden = !used;
    count.textContent = list.length ? `${list.length}가지` + (more.length ? `, 작품으로 채우는 양식 ${more.length}가지` : '') : more.length ? `작품으로 채우는 양식 ${more.length}가지` : '맞는 디자인이 없습니다.';
    const now = JSON.stringify([!more.length, app.wear, list.map(r => [r.design.id, r.pal])]); // 같은 결과면 벽을 새로 그리지 않는다
    if (now !== shown) { shown = now; wall.replaceChildren(...(list.length ? list.map(r => designCard(app, r.design, r.pal)) : more.length ? [] : [h('div', { class: 'blank' }, h('p', {}, '다른 말로 찾아보세요.'), h('div', { class: 'seg' }, POPULAR.map(w => h('button', { type: 'button', onclick: () => only(w) }, w))))])); }
    const work = app.works?.length ? workNow(app) : null; forms.hidden = !more.length;
    forms.replaceChildren(...(forms.hidden ? [] : [h('h2', {}, '작품으로 채우는 양식'), ...(work ? [formWall] : notices(app).filter(e => e.matches('.blank')))])); // 작품이 아직 없으면 그 까닭을 적는다
    formWall.replaceChildren(...(work ? more.map(t => formCard(app, t, work)) : []));
  }
  let told = '';
  function update() {
    const { works, state } = app, now = JSON.stringify([state, works?.map(w => w.id), app.brands]);
    if (now === told) return; wear.draw(); if (told && app.last.wear) draw();
    told = now; say.replaceChildren(...notices(app).filter(e => e.matches('.tell')));
    if (o.q) draw();
  }
  fill(); draw(); update();
  return { el, update, leave() { clearTimeout(timer); } };
}
