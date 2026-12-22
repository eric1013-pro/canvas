// 만들기: 작품과 종류를 고르면 양식 벽이 그 작품의 내용으로 채워진다.
import { h, choices } from './dom.js';
import { shot, thumb } from './thumb.js';
import { TEMPLATES, GROUPS, forGroup } from '../templates/index.js';
import { newDoc } from '../core/doc.js';
import { getMark } from '../render/brand.js';

export function makeView(app) {
  const page = h('div', { class: 'page' }), filters = h('div', { class: 'flt' }), wall = h('div', { class: 'wall' });
  let shown = '';

  function drawWall() {
    const work = app.works.find(w => w.id === app.last.work) ?? app.works[0], group = app.last.group ?? 'all';
    const list = group === 'all' ? GROUPS.flatMap(([id]) => forGroup(id, work.id)) : forGroup(group, work.id);
    wall.replaceChildren(...list.map(tpl => {
      const canvas = shot(tpl), pages = tpl.kinds.length > 1 ? `, ${tpl.kinds.length}장` : tpl.slices > 1 ? `, ${tpl.slices}장` : '';
      thumb(canvas, newDoc(tpl, work, app.works, app.now()), 0, app).catch(() => {});
      return h('figure', { class: 'f', vars: { '--r': tpl.w / tpl.h } },
        h('button', { type: 'button', class: 'open', 'aria-label': `${work.name} ${tpl.name} 양식으로 만들기`, onclick: () => app.go('edit', { doc: newDoc(tpl, work, app.works, app.now()) }) }, canvas),
        h('figcaption', {}, tpl.name, h('span', {}, GROUPS.find(g => g[0] === tpl.group)[1] + pages)));
    }));
  }
  function draw() {
    const { works, state } = app;
    // 저장소에서 같은 값이 다시 와도 벽을 새로 그리지 않는다
    const now = JSON.stringify([works, state, getMark()]);
    if (now === shown) return;
    shown = now;
    page.replaceChildren(h('h1', {}, '어떤 양식으로 만들까요?'));
    if (state === 'offline') page.append(h('div', { class: app.offline ? 'tell' : 'tell bad', role: 'status' }, h('p', {}, app.offline ?? '저장소에 연결하지 못했습니다. 만들고 그림으로 저장할 수는 있지만 보관함에는 남지 않습니다.')));
    if (state === 'slow') page.append(h('div', { class: 'tell', role: 'status' }, h('p', {}, '연결이 늦어지고 있습니다. 연결되면 바로 이어집니다.')));
    if (!works) { page.append(h('div', { class: 'blank' }, h('p', {}, '작품을 불러오는 중입니다.'))); return; }
    if (!works.length) {
      page.append(h('div', { class: 'blank' }, h('p', {}, '작품을 먼저 추가하세요.'), app.has('works') && h('button', { type: 'button', class: 'btn', onclick: () => app.go('works') }, '작품 추가하기')));
      return;
    }
    if (!works.some(w => w.id === app.last.work)) app.remember({ work: works[0].id });
    filters.replaceChildren(
      h('fieldset', {}, h('legend', {}, '작품'), choices(works.map(w => ({ id: w.id, label: w.name, color: w.dark, small: w.private && '비공개' })), app.last.work, id => { app.remember({ work: id }); drawWall(); })),
      h('fieldset', {}, h('legend', {}, '종류'), choices([{ id: 'all', label: '전체' }, ...GROUPS.filter(([id]) => TEMPLATES.some(t => t.group === id)).map(([id, label]) => ({ id, label }))], app.last.group ?? 'all', id => { app.remember({ group: id }); drawWall(); })));
    page.append(filters, wall);
    drawWall();
  }
  draw();
  return { el: page, update: draw };
}
