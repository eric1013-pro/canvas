// 넣는 도구: 글자, 그림, 도형, 스티커, 배경(빈 판), 조각 목록. PC는 왼쪽, 휴대폰은 아래에서 올라온다.
import { h, icon } from './dom.js';
import { drawSrc, FAILS } from './picker.js';
import { placeholders } from '../templates/placeholders.js';
import { ART } from '../render/art.js';
import { SHAPES, STICKERS, CUTS, CUT_NAMES } from '../render/shapes.js';
import { PATTERNS } from '../render/patterns.js';
import { SCENES } from '../render/scenes.js';
import { drawLayers, textHeight } from '../render/layers.js';
import { Painter } from '../render/painter.js';
import { loadFonts } from '../render/fonts.js';
import { loadImage } from '../render/images.js';
import { prepareUpload } from '../store/upload.js';
import { makeLayer, MAX_LAYERS } from '../core/layers.js';
import { PALETTE, WHITE, onColor, fillOn } from '../core/color.js';
import * as D from '../core/doc.js';

const ICONS = { text: 'M4 6V4h16v2M12 4v16M9 20h6', image: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 5M15.5 9.5h.01', shape: 'M3 3h10v10H3zM16 10a5.5 5.5 0 1 1-5.5 6', sticker: 'M12 3l2.6 5.8 6.4.7-4.8 4.2 1.4 6.3L12 16.8 6.4 20l1.4-6.3L3 9.5l6.4-.7z', bg: 'M4 4h16v16H4zM4 14 14 4M9 20 20 9', list: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5' };
/** 글자의 시작 모습. 크기는 1080 판을 기준으로 */
const TEXTS = [['제목', { v: '제목을 적으세요', size: 120, weight: 900, track: -.03, lh: 1.15 }], ['작은 제목', { v: '작은 제목을 적으세요', size: 64, weight: 700, track: -.02 }], ['본문', { v: '하고 싶은 말을 적으세요', size: 40, weight: 400, align: 'left', lh: 1.5 }], ['판 위의 글', { v: '한마디', size: 56, weight: 800, plate: '#FFC92B', shape: 'box', w: 360 }]];
const LINES = [['선', {}], ['점선', { dash: true }], ['화살표 선', { ends: 'arrow' }], ['양쪽 화살표 선', { ends: 'both' }]];

/** 조각의 이름: 글은 첫머리, 나머지는 종류 */
export function nameOf(l) {
  if (l.type === 'text') return l.v.trim().split('\n')[0].slice(0, 16) || '빈 글';
  return l.type === 'shape' ? SHAPES[l.kind]?.name ?? CUT_NAMES[l.kind] ?? '도형' : l.type === 'pattern' ? (PATTERNS[l.name] ?? '') + ' 무늬' : l.type === 'scene' ? (SCENES[l.name]?.name ?? '') + ' 장면' : l.type === 'sticker' ? STICKERS[l.name]?.name ?? '스티커' : l.type === 'line' ? '선' : '그림';
}
/** 조각 하나를 작은 그림으로 */
export function mini(type, value) {
  const c = h('canvas', { width: 104, height: 104, 'aria-hidden': 'true' });
  loadFonts(['pre']).then(() => drawOn(c, [makeLayer(type, { w: 100, h: 100 }, { w: 88, h: type === 'line' ? 20 : 88 / (SHAPES[value.kind]?.ratio ?? (CUTS[value.kind] ? 1.3 : 1)), lw: 7, ...value })]), () => {});
  return c;
}
/** 100칸 판에 놓은 조각들을 104칸 캔버스에 그린다 */
export function drawOn(c, layers) {
  const ctx = c.getContext('2d'), page = { texts: {}, images: {}, lists: {}, layers }; ctx.scale(1.04, 1.04);
  drawLayers(new Painter(ctx, { w: 100, h: 100, view: { page, work: { name: '' }, works: [], color: null }, res: { images: new Map() } }), page);
}
/** 화면에 보일 때 그리는 작은 그림. 장면은 하나하나가 무겁다 */
function lazy(make) {
  const box = h('span', { class: 'lz' }), eye = new IntersectionObserver(l => { if (l.some(e => e.isIntersecting)) { eye.disconnect(); setTimeout(() => { if (box.isConnected) box.replaceChildren(make()); }); } }, { rootMargin: '120px' });
  eye.observe(box); return box;
}
/** 작품마다 넣을 수 있는 그림. 이름 글자와 빈 화면은 뺀다 */
const picturesOf = work => { const p = placeholders(work); return [...new Set([...work.logos ?? [], p.hero, ...p.cast, ...p.screens])].filter(s => s && !/^art:(letter|blank:)/.test(s)); };
/** 그림의 원래 크기 */
async function sizeOfSrc(src, store) { if (src.startsWith('art:')) return ART[src.slice(4)]; return loadImage(src, store); }
const scaled = (v, u) => ({ ...v, ...(v.size && { size: v.size * u }), ...(v.w && { w: v.w * u }) });

/** ed: { app, free, size, page, doc, layers, picked, pick(ids), commit(doc, 묶음), add(조각), narrow } */
export function tools(ed) {
  const { app } = ed, sheet = h('div', { class: 'sheet', hidden: true }), bar = h('div', { class: 'tl', role: 'group', 'aria-label': '넣는 도구' });
  const LIST = [['text', '글자'], ['image', '그림'], ['shape', '도형'], ['sticker', '스티커'], ed.free && ['bg', '배경'], ['list', '목록']].filter(Boolean);
  let shown = null, redo = null;

  const unit = () => Math.min(ed.size.w, ed.size.h) / 1080;
  function insert(type, value) {
    if (ed.layers.length >= MAX_LAYERS) { app.notice(`한 장에는 ${MAX_LAYERS}개까지 놓을 수 있습니다.`); return; }
    const l = makeLayer(type, ed.size, value), page = ed.doc.pages[ed.page];
    if (ed.free && !page.images.bg?.src) { // 빈 판에서는 판의 색에 묻히지 않게
      const bg = page.opts.bg ?? WHITE;
      if (type === 'shape') l.fill = fillOn(l.fill, bg); else if (type === 'sticker' || type === 'pattern') l.color = fillOn(l.color, bg); else if (type !== 'image' && type !== 'scene' && !l.plate) l.color = onColor(bg);
    }
    if (type === 'text') l.h = textHeight(l);
    ed.add(l);
    if (ed.narrow()) close(); // 휴대폰에서는 넣은 것이 바로 보이게
  }
  const addText = (v, more = {}) => insert('text', { ...scaled(TEXTS[2][1], unit()), v, ...more });
  async function addImage(src, more = {}) {
    const s = await sizeOfSrc(src, app.store), k = Math.min(ed.size.w * .6 / s.w, ed.size.h * .6 / s.h);
    if (ed.alive()) insert('image', { src, w: s.w * k, h: s.h * k, ...more });
  }
  /** 파일을 올려 src를 돌려준다. 못 하면 알리고 null */
  async function upload(file) {
    if (!app.store) { app.notice('아직 연결하는 중입니다. 잠시 뒤에 다시 해 주세요.'); return null; }
    app.notice('그림을 넣는 중입니다.');
    try { return await app.store.putImage(await prepareUpload(file)); } catch (e) { app.notice(FAILS[e.code] ?? e.message); return null; }
  }
  const addFile = async file => { const src = await upload(file); if (src) await addImage(src); };

  const item = (label, pic, onclick) => h('button', { type: 'button', class: 'it', 'aria-label': label, title: label, onclick }, pic);
  const group = (title, ...kids) => h('section', {}, h('h3', {}, title), ...kids);
  function pictures(onPick) {
    return (app.works ?? []).map(w => [w, picturesOf(w)]).filter(([, l]) => l.length).map(([w, list]) => group(w.name + (w.private ? ' (비공개)' : ''), h('div', { class: 'its' }, list.map((src, i) => {
      const c = h('canvas', { width: 104, height: 104, 'aria-hidden': 'true' });
      drawSrc(c, src, w, app.store).catch(() => {});
      return item(`${w.name} 그림 ${i + 1}`, c, () => onPick(src, w.private ? { from: w.id, fromName: w.name } : {}));
    }))));
  }
  function fileButton(text, onFile) {
    const file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', onchange: async () => { const f = file.files[0]; file.value = ''; if (f) await onFile(f); } });
    return h('label', { class: 'btn up' }, file, h('span', {}, text));
  }
  const BODY = {
    text: () => [h('div', { class: 'tx' }, TEXTS.map(([name, v]) => h('button', { type: 'button', onclick: () => insert('text', { ...scaled(v, unit()), flag: 'sample' }) }, h('span', { vars: { 'font-weight': v.weight, 'font-size': Math.min(30, v.size / 4 + 8) + 'px', ...(v.plate && { background: v.plate, padding: '2px 10px' }) } }, name))))],
    image: () => [fileButton('내 그림 올리기', addFile), h('p', { class: 'hint' }, '올린 그림은 이 앱 안에만 있습니다. 파일을 판 위에 끌어다 놓거나 붙여넣어도 됩니다.'), ...pictures((src, more) => addImage(src, more)),
      group('장면', h('div', { class: 'its' }, Object.entries(SCENES).map(([name, s]) => item(s.name + ' 장면', lazy(() => mini('scene', { name })), () => insert('scene', { name, w: ed.size.w * .7, h: ed.size.h * .7 })))))],
    shape: () => [group('도형', h('div', { class: 'its' }, Object.entries(SHAPES).map(([kind, s]) => item(s.name, mini('shape', { kind, fill: '#0B0A16' }), () => insert('shape', { kind, ...(s.ratio && { h: 320 * unit() / s.ratio }) }))))),
      group('자른 판', h('div', { class: 'its' }, Object.entries(CUT_NAMES).map(([kind, name]) => item(name, mini('shape', { kind, fill: '#0B0A16', r: 9 }), () => insert('shape', { kind, w: 480 * unit(), h: 320 * unit(), r: Math.round(38 * unit()) }))))),
      group('무늬', h('div', { class: 'its' }, Object.entries(PATTERNS).map(([name, label]) => item(label + ' 무늬', mini('pattern', { name, color: '#0B0A16', cell: 18, h: 88 }), () => insert('pattern', { name, w: ed.size.w * .6, h: ed.size.h * .6, cell: Math.round(60 * unit()) }))))),
      group('선', h('div', { class: 'its' }, LINES.map(([name, v]) => item(name, mini('line', v), () => insert('line', v)))))],
    sticker: () => [h('div', { class: 'its' }, Object.entries(STICKERS).map(([name, s], i) => { const color = s.color ?? ['#FFC92B', '#FF4A28', '#1F75FF', '#18794D', '#7A4DFF'][[0, 1, 0, 1, 0, 0, 0, 2, 0, 1, 3, 1, 2, 0, 0, 1, 1, 3, 2, 1, 1, 4, 4, 2, 0, 1, 0, 2][i % 28]]; return item(s.name, mini('sticker', { name, color }), () => insert('sticker', { name, color })); }))],
    bg: () => {
      const own = h('input', { type: 'color', 'aria-label': '다른 배경 색 고르기', oninput: () => paint(own.value.toUpperCase()) }), now = () => ed.doc.pages[ed.page];
      const paint = c => ed.commit(D.setOpt(ed.doc, ed.page, 'bg', c), 'bg'), put = (src, more) => ed.commit(D.setImage(ed.doc, ed.page, 'bg', { src, from: undefined, fromName: undefined, ...more }), 'bgsrc');
      const set = PALETTE.map(c => h('button', { type: 'button', 'aria-label': '색 ' + c, vars: { background: c }, onclick: () => paint(c) })), out = h('button', { type: 'button', class: 'btn w', onclick: () => ed.commit(D.dropImage(ed.doc, ed.page, 'bg')) }, '배경 그림 빼기');
      redo = () => { const c = now().opts.bg ?? '#FFFFFF'; own.value = c.toLowerCase(); for (const b of set) b.setAttribute('aria-pressed', String(b.getAttribute('aria-label') === '색 ' + c)); out.hidden = !now().images.bg; };
      return [group('색', h('div', { class: 'sw' }, set, own)), group('그림', h('div', { class: 'two' }, fileButton('배경 그림 올리기', async f => { const src = await upload(f); if (src && ed.alive()) put(src); }), out)), ...pictures(put)];
    },
    list: () => {
      const box = h('ol', { class: 'ly' });
      redo = () => {
        const all = [...ed.layers].reverse(), now = JSON.stringify(all.map(l => [l.id, nameOf(l), l.lock]));
        if (box.dataset.now !== now) { box.dataset.now = now; box.replaceChildren(...all.map(l => h('li', {}, h('button', { type: 'button', 'data-id': l.id, onclick: () => { ed.pick([l.id]); if (ed.narrow()) close(); } }, nameOf(l), l.lock && h('small', {}, '잠김'))))); }
        for (const b of box.querySelectorAll('button')) b.setAttribute('aria-pressed', String(ed.picked.includes(b.dataset.id)));
        empty.hidden = all.length > 0;
      };
      const empty = h('p', { class: 'hint' }, '아직 놓은 것이 없습니다. 글자나 도형을 넣어 보세요.');
      return [empty, box, h('p', { class: 'hint' }, '위에 있는 것부터 보입니다.')];
    },
  };

  function close() { if (!shown) return; const b = bar.querySelector(`[data-id="${shown}"]`); shown = redo = null; sheet.hidden = true; sheet.replaceChildren(); mark(); if (sheet.contains(document.activeElement)) b?.focus(); ed.resized(); }
  function open(id) {
    if (shown === id) { close(); return; }
    shown = id; redo = null;
    const title = LIST.find(x => x[0] === id)[1];
    sheet.setAttribute('aria-label', title);
    sheet.replaceChildren(h('div', { class: 'sh' }, h('h2', {}, title), h('button', { type: 'button', class: 'sm', 'aria-label': '닫기', onclick: close }, '×')), ...BODY[id]());
    sheet.hidden = false; sheet.scrollTop = 0;
    mark(); redo?.(); ed.resized();
  }
  const mark = () => { for (const b of bar.children) b.setAttribute('aria-expanded', String(b.dataset.id === shown)); };
  bar.append(...LIST.map(([id, label]) => h('button', { type: 'button', 'data-id': id, onclick: () => open(id) }, icon(ICONS[id]), label)));
  mark();
  return { bar, sheet, open, close, addFile, addText, get shown() { return shown; }, sync() { redo?.(); } };
}
