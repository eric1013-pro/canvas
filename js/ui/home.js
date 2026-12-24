// 홈: 무엇을 만들지 고르는 첫 화면
import { h, figure } from './dom.js';
import { cover, openSaved } from './saved.js';
import { notices, openForm } from './fill.js';
import { designCard, smallPic } from './design.js';
import { POPULAR } from './make.js';
import { EXAMPLES, exampleRow, lineBox, needLine } from './auto.js';
import { USES, designOf } from '../gallery/index.js';
import { MIXED, find as search } from '../gallery/find.js';
import { FACES, SHOWN } from '../gallery/front.js';
import { openBlank } from './blank.js';
import { toolCards } from './tools.js';
import { foot } from './about.js';
import { GROUPS, TEMPLATES, byId } from '../templates/index.js';
import { ago } from '../core/when.js';
import { split } from '../core/shelf.js';
import { getMark } from '../render/brand.js';

const PICS = ['stamps', 'slant', 'comic', 'weather'], RECENT = 4;
/** 종류마다 색과 작은 그림(120칸). 스튜디오 기울기를 따른다 */
const LOOK = {
  card: ['#1F75FF', '#FFFFFF', 'M2 58.5L36 50L36 84L2 92.5ZM43 48.2L77 39.8L77 73.8L43 82.2ZM84 38L118 29.5L118 63.5L84 72Z'],
  tease: ['#FF4A28', '#0B0A16', 'M30 21.5L90 6.5L90 54.5L70 59.5L70 73.5L50 78.5L50 48.5L70 43.5L70 31.5L50 36.5L50 42.5L30 47.5ZM50 88.5L70 83.5L70 103.5L50 108.5Z'],
  dev: ['#18794D', '#FFFFFF', 'M8 33L112 7L112 87L8 113ZM20 98L100 78L100 22L20 42ZM48 45L80 55L48 81Z'],
  promo: ['#FFC92B', '#0B0A16', 'M6 52L26 47V79L6 84ZM34 45L96 14V108L34 77ZM40 86L58 95V114L40 105ZM104 46H116V74H104Z'],
};

export function homeView(app) {
  let wish = null, alive = true; // wish: 작품이 오기 전에 누른 양식
  const to = group => { app.remember({ group }); app.go('fill'); }, find = (o = {}) => { app.find = null; app.go('make', o); }, auto = text => { app.draft = ''; app.go('auto', { text }); };
  const pics = PICS.map((id, i) => h('button', { type: 'button', class: 'p' + (i + 1), 'aria-label': byId(id).name + ' 양식으로 만들기', onclick: () => { if (app.works?.length) openForm(app, byId(id)); else if (app.works) app.go('fill'); else { wish = id; app.notice('작품을 불러오면 바로 열립니다.'); } } },
    h('img', { onerror: e => e.target.replaceWith(h('span', {}, byId(id).name)), src: new URL(`../../brand/hero-${id}.webp`, import.meta.url).href, alt: '' })));
  const say = h('div', { class: 'says' }), go = h('section', { hidden: true }), wait = h('div');
  const wall = h('div', { class: 'wall' }); let wore;
  /** 디자인 몇 가지. 입힌 브랜드가 늦게 오거나 바뀌면 다시 그린다 */
  function drawWall() { const now = JSON.stringify(app.wear); if (now === wore) return; wore = now; wall.replaceChildren(...SHOWN.map(id => designCard(app, designOf(id)))); }
  drawWall();
  const q = lineBox(app.draft, v => { app.draft = v; });
  const el = h('div', { class: 'front' },
    h('div', { class: 'hero' }, h('div', { class: 'lead' }, h('h1', {}, '무엇을', h('br'), '만들까요?'), h('p', {}, '알릴 내용을 한 줄로 적으면 어울리는 디자인에 채워 드립니다.'),
      h('form', { class: 'seek', onsubmit: e => { e.preventDefault(); const text = q.value.trim(); if (text) auto(text); else needLine(app, q); } }, q, h('button', { type: 'submit', class: 'btn' }, '만들기')),
      exampleRow(EXAMPLES.slice(0, 4), 'row words', auto),
      h('div', { class: 'two' }, h('button', { type: 'button', class: 'btn w xl', onclick: () => { const v = q.value.trim(); find(v && search({ q: v }).length ? { q: v } : {}); } }, '디자인 찾기'), h('button', { type: 'button', class: 'btn w xl', onclick: () => openBlank(app) }, '빈 판에서 시작'))),
      h('div', { class: 'stairs' }, h('i', { class: 'slab' }), pics)),
    say,
    go,
    h('section', {}, h('h2', {}, '쓰는 곳으로 찾기'), h('div', { class: 'seg row finds' }, POPULAR.map(w => h('button', { type: 'button', onclick: () => find({ q: w }) }, w))), h('div', { class: 'uses' }, USES.map(([id, label]) => h('button', { type: 'button', onclick: () => find({ use: id }) }, h('span', { class: 'cut' }, smallPic(designOf(FACES[id]))), h('b', {}, label), h('small', {}, `${MIXED.filter(d => d.use === id).length}가지`))))),
    h('section', { class: 'forms' }, h('h2', {}, '디자인'), wall, h('button', { type: 'button', class: 'btn w', onclick: () => find() }, '디자인 모두 보기')),
    h('section', {}, h('h2', {}, '도구'), toolCards(app)),
    h('section', {}, h('h2', {}, '작품으로 채우는 양식'), h('div', { class: 'kinds' }, GROUPS.map(([id, label]) => { const [bg, ink, d] = LOOK[id]; return h('button', { type: 'button', vars: { background: bg, color: ink === '#FFFFFF' ? '#FFFFFF' : '#0B0A16' }, onclick: () => to(id) }, figure(120, 120, [[ink, d]]), h('b', {}, label), h('small', {}, `${TEMPLATES.filter(t => t.group === id).length}가지`)); })), wait), foot(app));

  let shown = '', cards = '', docs = null, stop = null;
  /** 지난번에 작업이 있었으면 목록이 오기 전에 자리를 잡아 둔다. 늦게 와도 아래가 밀리지 않게 */
  if (app.last.had) { go.hidden = false; go.append(h('h2', { 'aria-hidden': 'true' }, '이어서 하기'), h('div', { class: 'go', 'aria-hidden': 'true' }, Array.from({ length: Math.min(RECENT, app.last.had) }, () => h('span', { class: 'hold' }))), h('span', { class: 'hold end1' })); }
  function drawRecent() {
    if (!app.works || (!docs && app.state !== 'offline')) return; // 아직 오는 중
    const list = split((docs ?? []).filter(d => byId(d.tpl)), app.now()).kept.slice(0, RECENT), now = JSON.stringify([list.map(d => [d.id, d.rev, d.name]), app.works, getMark()]);
    if (now === cards) return; // 보이는 것이 그대로면 옆으로 민 자리와 초점을 지킨다
    cards = now;
    if (docs && (app.last.had ?? 0) !== list.length) app.remember({ had: list.length });
    go.hidden = !list.length;
    if (go.hidden) { go.replaceChildren(); return; }
    go.replaceChildren(h('h2', {}, '이어서 하기'), h('div', { class: 'go' }, list.map(doc => h('button', { type: 'button', onclick: () => openSaved(app, doc.id, () => docs, () => alive) }, cover(app, doc), h('div', {}, h('b', {}, doc.name), h('span', {}, ago(doc.edited, app.now())))))), h('button', { type: 'button', class: 'btn w', onclick: () => app.go('library') }, '보관함 모두 보기'));
  }
  function update() {
    drawWall();
    if (!stop && app.store?.online) stop = app.store.watchDocs(list => { docs = list; drawRecent(); }, () => { if (!docs) { go.hidden = true; go.replaceChildren(); } });
    const { works, state } = app, now = JSON.stringify([works, state, getMark()]);
    if (now === shown) return;
    shown = now;
    if (wish && works) { const id = wish; wish = null; queueMicrotask(() => { if (!alive || app.root.querySelector('dialog[open]')) return; if (works.length) openForm(app, byId(id)); else app.go('fill'); }); }
    const list = notices(app), blank = list.filter(e => e.matches('.blank')); // 작품을 기다리는 동안 위쪽이 밀리지 않게 작품 양식 자리에서 알린다
    say.replaceChildren(...list.filter(e => !blank.includes(e)));
    drawRecent();
    wait.replaceChildren(...blank);
  }
  update();
  return { el, update, leave() { alive = false; stop?.(); stop = null; } };
}
