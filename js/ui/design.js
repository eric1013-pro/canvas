// 디자인 하나: 벽에 놓는 카드와, 색과 크기를 고르는 미리 보기 창
import { h, choices } from './dom.js';
import { cell } from './icons.js';
import { openDialog } from './dialog.js';
import { carry, shot, thumb } from './thumb.js';
import { sizesOf, useName, alike } from '../gallery/find.js';
import { sizeName, build } from '../gallery/index.js';
import { docOf } from '../gallery/make.js';
import { fitOf } from '../gallery/auto.js';
import { isColor } from '../core/layers.js';
import { SHEETS } from '../gallery/sheets.js';
import { dress } from '../gallery/dress.js';
import { lookOf } from '../core/brand.js';

const PLACE = new Map(Object.entries(SHEETS).flatMap(([name, [w, h, at]]) => Object.entries(at).map(([id, r]) => [id, { name, w, h, r }])));
/** 작은 그림. 여러 디자인을 모은 한 장에서 이 디자인의 자리만 보인다 */
export function smallPic(d, onerror = e => e.target.remove()) {
  const { name, w, h: t, r: [x, y, rw, rh] } = PLACE.get(d.id), pc = v => v * 100 + '%';
  return h('span', { class: 'sp', vars: { '--r': d.w / d.h } }, h('img', { alt: '', loading: 'lazy', decoding: 'async', onerror, vars: { width: pc(w / rw), height: pc(t / rh), left: pc(-x / rw), top: pc(-y / rh) }, src: new URL(`../../sheets/${name}.webp`, import.meta.url).href }));
}
/** pal은 색 묶음의 번호이거나, 입힐 내 브랜드 */
const isBrand = pal => typeof pal === 'object' && pal !== null, docWith = (d, pal, ...rest) => isBrand(pal) ? docOf(dress(d, lookOf(pal)), 0, ...rest) : docOf(d, pal, ...rest);
const live = (app, d, pal, old) => { const c = carry(shot(d), old); thumb(c, () => docWith(d, pal, app.now()), 0, app).catch(() => {}); return c; };
/** 새 그림이 다 그려질 때까지 보일 그림을 깔아 둔다. old: 전에 그린 캔버스나, d의 작은 그림이 든 img */
function under(c, old, d) {
  if (old?.tagName === 'CANVAS') carry(c, old);
  else if (old?.tagName === 'IMG' && old.complete && old.naturalWidth) { const [x, y, w, h] = PLACE.get(d.id).r; c.width = w; c.height = h; c.getContext('2d', { alpha: false }).drawImage(old, x, y, w, h, 0, 0, w, h); }
  return c;
}
/** 디자인의 그림. 처음 색은 받아 둔 그림으로 바로 보이고, 다른 색은 화면에 보일 때 그려서 얹는다 */
export function face(app, d, pal = d.start, old) {
  const box = h('span', { class: 'fc', vars: { '--r': d.w / d.h } }); if (isBrand(pal)) { box.append(live(app, d, pal, old)); return box; }
  const pic = smallPic(d, () => { if (pal === d.start) pic.replaceWith(live(app, d, pal)); else pic.remove(); });
  box.append(pic, ...(pal === d.start ? [] : [live(app, d, pal)]));
  return box;
}
/** 벽에 놓는 카드. brand: 입힐 브랜드, old: 같은 디자인을 전에 그린 캔버스 */
export function designCard(app, d, pal = null, { brand = app.wear, old } = {}) {
  pal = brand ?? pal ?? d.start;
  const all = sizesOf(d), pages = PAGES.get(d.key) ?? (PAGES.set(d.key, build(d).length), PAGES.get(d.key));
  return h('figure', { class: 'f', vars: { '--r': d.w / d.h } },
    h('button', { type: 'button', class: 'open', 'data-id': d.id, 'aria-label': `${d.name} 디자인 보기`, onclick: () => openDesign(app, d, pal) }, face(app, d, pal, old)),
    h('figcaption', {}, d.name, h('span', {}, [useName(d), pages > 1 ? `${pages}장` : null, all.length > 1 ? `크기 ${all.length}가지` : sizeName(d)].filter(Boolean).join(', '))));
}
const PAGES = new Map(), PIECE = { when: '언제', place: '어디서', more: '덧붙일 말', off: '혜택', cta: '단추 글' };
/** 채운 디자인에 남은 예시와, 자리가 없어 빠진 내용 */
const leftovers = ({ left, lost }) => [left ? `예시 글 ${left}곳` : null, lost.length ? lost.map(k => PIECE[k]).join(', ') + ' 빠짐' : null].filter(Boolean);
/** 적은 글로 채운 카드. now(): 지금 칸에 적힌 내용. old: 같은 디자인을 전에 그린 캔버스 */
export function filledCard(app, { design: d, say, left, lost }, info, now, old) {
  const c = under(shot(d), old, d), sizes = sizesOf(d).length, pal = app.wear ?? d.start; thumb(c, () => docWith(d, pal, app.now(), say, info.title), 0, app).catch(() => {});
  return h('figure', { class: 'f', vars: { '--r': d.w / d.h } },
    h('button', { type: 'button', class: 'open', 'data-id': d.id, 'aria-label': `${d.name} 디자인 보기`, onclick: () => { const last = now(); if (fitOf(d, last)) openDesign(app, d, pal, last); else app.notice('고친 글이 이 디자인에는 들어가지 않습니다.'); } }, h('span', { class: 'fc', vars: { '--r': d.w / d.h } }, c)),
    h('figcaption', {}, d.name, h('span', {}, [sizes > 1 ? `크기 ${sizes}가지` : sizeName(d), ...leftovers({ left, lost })].join(', '))));
}

/** 색과 크기를 골라 보고, 그대로 새 작업을 만든다. info: 한 줄에서 읽은 내용. 있으면 그것으로 채우고, 그 글이 들어가는 크기만 내놓는다 */
export function openDesign(app, d, pal = d.start, info = null) {
  let job, turn = 0, busy = false;
  const stage = h('div', { class: 'stage', role: 'group', 'aria-label': '미리 보기' }), side = h('div', { class: 'opts' }), noRoom = h('p', { class: 'note', hidden: true }, '빈 자리가 없어 로고는 넣지 않았습니다. 만든 다음 그림에서 넣을 수 있습니다.'), like = h('div', { class: 'its like' });
  const dl = openDialog(app.root, { title: d.name, cls: 'look tall', build: close => {
    const make = h('button', { type: 'button', class: 'btn xl go', autofocus: true, onclick: async () => {
      if (busy) return;
      busy = true; make.disabled = true;
      try {
        let doc, mine; do { mine = job; doc = await mine; } while (mine !== job); // 기다리는 동안 색이나 크기를 바꿨으면 바꾼 것으로
        if (dl.box.isConnected) { close(); app.go('edit', { doc, dirty: !!info }); } // 적은 글이 들었으면 더 고치지 않아도 남긴다
      } catch { if (dl.box.isConnected) { app.notice('글꼴을 불러오지 못했습니다. 잠시 뒤에 다시 눌러 주세요.'); draw(); } } finally { busy = false; make.disabled = false; }
    } }, '이 디자인으로 만들기', cell('go'));
    return [h('div', { class: 'lk' }, stage, h('div', { class: 'who' }, side, h('div', { class: 'end' }, h('button', { type: 'button', class: 'btn w', onclick: () => close() }, '닫기'), make))), info ? null : h('section', {}, h('h3', {}, '비슷한 디자인'), like)].filter(Boolean);
  } });
  /** 고른 색과 크기로 다시 그린다. 그리는 동안에는 전 그림이 남아 있다 */
  function draw() {
    const now = ++turn, mine = job = info ? docWith(d, pal, app.now(), fitOf(d, info).say, info.title.slice(0, 60)) : docWith(d, pal, app.now()), logo = isBrand(pal) && lookOf(pal).logo;
    mine.then(doc => {
      if (now !== turn || !dl.box.isConnected) return; noRoom.hidden = !logo || doc.pages.some(p => p.layers.some(l => l.src && (l.src === logo.light?.src || l.src === logo.dark?.src)));
      const old = stage.querySelectorAll('canvas'), small = stage.querySelector('img');
      const pics = doc.pages.map((_, i) => { const c = under(shot(d), old[i] ?? (i ? null : small), d); c.classList.add('pg'); thumb(c, doc, i, app).catch(() => {}); return c; });
      stage.replaceChildren(...pics); stage.scrollLeft = 0; stage.classList.toggle('many', pics.length > 1); stage.tabIndex = pics.length > 1 ? 0 : -1;
    }, () => { if (now === turn && dl.box.isConnected) app.notice('글꼴을 불러오지 못해 미리 보기를 그리지 못했습니다.'); });
  }
  function fill() {
    dl.box.setAttribute('aria-label', d.name); dl.box.querySelector('h2').textContent = d.name;
    stage.replaceChildren(info || isBrand(pal) ? h('span', { class: 'fc', vars: { '--r': d.w / d.h } }) : face(app, d)); stage.classList.remove('many'); stage.tabIndex = -1;
    const all = sizesOf(d).filter(x => !info || fitOf(x, info)), notes = info ? leftovers(fitOf(d, info)) : [], pages = build(d).length, size = h('p', { class: 'hint' }, `${useName(d)}, ${d.fam.name}. 크기 ${d.w}×${d.h}${pages > 1 ? `, ${pages}장` : ''}. 글과 그림, 색은 만든 다음에도 모두 바꿀 수 있습니다.`);
    const swatch = (label, value, on, colors, text) => h('button', { type: 'button', class: text ? 'mine' : '', 'aria-label': label, 'aria-pressed': String(on), onclick: e => { pal = value; for (const b of swatches.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); draw(); } }, colors.map(c => h('i', { vars: { background: c } })), text), brands = isBrand(pal) && !app.brands.some(b => b.id === pal.id) ? [pal, ...app.brands] : app.brands;
    const swatches = h('div', { class: 'pals' }, brands.map(b => swatch(`${b.name.trim() || '내 브랜드'} 입히기`, b, isBrand(pal) && b.id === pal.id, [b.a, b.b], b.name.trim() || '내 브랜드')), d.pal.map((p, i) => swatch(`${p.n} 색`, i, i === pal, [...new Set(Object.values(p).filter(isColor))].slice(0, 5))));
    side.replaceChildren(size, ...(notes.length ? [h('p', { class: 'note' }, notes.join(', ') + '. 만든 다음 고치거나 더할 수 있습니다.')] : []), h('div', {}, h('h3', {}, '색'), swatches), noRoom, ...(all.length > 1 ? [h('div', {}, h('h3', {}, '크기'), choices(all.map(x => ({ id: x.id, label: sizeName(x) })), d.id, id => { d = all.find(x => x.id === id); fill(); side.querySelector(`[data-id="${id}"]`).focus(); }))] : []));
    if (!info) like.replaceChildren(...alike(d).map(x => h('button', { type: 'button', class: 'it', 'aria-label': `${x.name} 디자인 보기`, title: x.name, onclick: () => { d = x; if (!isBrand(pal)) pal = x.start; fill(); dl.box.scrollTop = 0; const t = dl.box.querySelector('h2'); t.tabIndex = -1; t.focus({ preventScroll: true }); } }, h('span', { class: 'cut' }, smallPic(x, e => e.target.closest('button').replaceChildren(x.name))))));
    draw();
  }
  fill();
  return dl;
}
