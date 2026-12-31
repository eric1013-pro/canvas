// 작품으로 채우는 양식: 작품과 종류를 고르면 양식 벽이 그 작품의 내용으로 채워진다.
import { h, choices } from './dom.js';
import { shot, thumb } from './thumb.js';
import { TEMPLATES, GROUPS, forGroup } from '../templates/index.js';
import { newDoc } from '../core/doc.js';
import { getMark } from '../render/brand.js';
import { MIXED } from '../gallery/find.js';
import { makeWall } from './wall.js';

export const workNow = app => app.works.find(w => w.id === app.last.work) ?? app.works[0];
export const openForm = (app, tpl, work = workNow(app)) => app.go('edit', { doc: newDoc(tpl, work, app.works, app.now()) });
/** 양식 하나: 그 작품의 내용으로 그린 그림과 이름 */
export function formCard(app, tpl, work) {
  const canvas = shot(tpl), pages = tpl.kinds.length > 1 ? `, ${tpl.kinds.length}장` : tpl.slices > 1 ? `, ${tpl.slices}장` : '';
  thumb(canvas, newDoc(tpl, work, app.works, app.now()), 0, app).catch(() => {});
  return h('figure', { class: 'f', vars: { '--r': tpl.w / tpl.h } },
    h('button', { type: 'button', class: 'open', 'aria-label': `${work.name} ${tpl.name} 양식으로 만들기`, onclick: () => openForm(app, tpl, work) }, h('span', { class: 'fc', vars: { '--r': tpl.w / tpl.h } }, canvas)),
    h('figcaption', {}, tpl.name, h('span', {}, GROUPS.find(g => g[0] === tpl.group)[1] + pages)));
}
/** 연결 상태와 작품 목록에 대해 알릴 것 */
export function notices(app) {
  const { state, works } = app, list = [];
  if (state === 'offline') list.push(h('div', { class: app.offline ? 'tell' : 'tell bad', role: 'status' }, h('p', {}, app.offline ?? '저장소에 연결하지 못했습니다. 만들고 그림으로 저장할 수는 있지만 보관함에는 남지 않습니다.')));
  if (state === 'slow') list.push(h('div', { class: 'tell', role: 'status' }, h('p', {}, '연결이 늦어지고 있습니다. 연결되면 바로 이어집니다.')));
  if (!works) list.push(h('div', { class: 'blank' }, h('p', {}, '작품을 불러오는 중입니다.')));
  else if (!works.length) list.push(h('div', { class: 'blank' }, h('p', {}, '작품을 먼저 추가하세요.'), app.has('works') && h('button', { type: 'button', class: 'btn', onclick: () => app.go('works') }, '작품 추가하기')));
  return list;
}

/** 디자인, 한 줄로 만들기, 작품 양식을 오가는 단추 */
export const tabs = (app, at) => { const seg = choices([{ id: 'make', label: '디자인', small: String(MIXED.length) }, { id: 'auto', label: '한 줄로 만들기' }, { id: 'fill', label: '작품 양식', small: String(TEMPLATES.length) }], at, id => app.go(id)); seg.classList.add('tabs'); return seg; };

export function fillView(app) {
  const page = h('div', { class: 'page' }), filters = h('div', { class: 'flt' }), wall = makeWall();
  let shown = '';

  function drawWall() {
    const work = workNow(app), group = app.last.group ?? 'all';
    const list = group === 'all' ? GROUPS.flatMap(([id]) => forGroup(id, work.id)) : forGroup(group, work.id);
    wall.replaceChildren(...list.map(tpl => formCard(app, tpl, work)));
  }
  function draw() {
    const { works, state } = app;
    // 저장소에서 같은 값이 다시 와도 벽을 새로 그리지 않는다
    const now = JSON.stringify([works, state, getMark()]);
    if (now === shown) return;
    shown = now;
    page.replaceChildren(h('h1', {}, '어떤 양식으로 만들까요?'), tabs(app, 'fill'), ...notices(app));
    if (!works?.length) return;
    filters.replaceChildren(
      h('fieldset', {}, h('legend', {}, '작품과 내 브랜드'), choices(works.map(w => ({ id: w.id, label: w.name, color: w.dark, small: w.private && '비공개' })), workNow(app).id, id => { app.remember({ work: id }); drawWall(); }), !app.brands.length && app.has('brand') && h('button', { type: 'button', class: 'more', onclick: () => app.go('brand') }, '내 브랜드 만들기')),
      h('fieldset', {}, h('legend', {}, '종류'), choices([{ id: 'all', label: '전체' }, ...GROUPS.filter(([id]) => TEMPLATES.some(t => t.group === id)).map(([id, label]) => ({ id, label }))], app.last.group ?? 'all', id => { app.remember({ group: id }); drawWall(); })));
    page.append(filters, wall);
    drawWall();
  }
  draw();
  return { el: page, update: draw };
}
