// 고른 조각의 조정 칸
import { h, choices } from './dom.js';
import { pickImage } from './picker.js';
import { nameOf } from './edit-tools.js';
import { SHAPES, CUTS, CUT_NAMES } from '../render/shapes.js';
import { PATTERNS } from '../render/patterns.js';
import { SCENES } from '../render/scenes.js';
import { FONTS, weightsOf, loadFonts } from '../render/fonts.js';
import { PALETTE } from '../core/color.js';
import * as L from '../core/layers.js';

const WEIGHT = { 300: '가늘게', 400: '보통', 600: '조금 굵게', 700: '굵게', 800: '더 굵게', 900: '가장 굵게' };
const near = (list, n) => list.reduce((a, b) => Math.abs(b - n) < Math.abs(a - n) ? b : a);

/** ed: { app, size, page, doc, layers, picked, pick(ids), change(fn, 묶음), set(id, 값, 묶음), twin(), work } */
export function layerPanel(ed) {
  const el = h('div', { class: 'pn' });
  let refill = [], shape = '', burst = 0;
  const cur = () => ed.layers.find(l => l.id === ed.picked[0]), next = () => { burst++; }, put = (value, name) => ed.set(cur().id, value, `${name}:${cur().id}#${burst}`);
  const section = (title, ...kids) => h('section', {}, h('h3', {}, title), ...kids);
  const act = (text, fn, cls = 'btn w') => h('button', { type: 'button', class: cls, onclick: () => { next(); fn(); } }, text);

  function range(name, label, [min, max, step = 1], read, write, unit = '') {
    const show = h('b'), bar = h('input', { type: 'range', name, min, max, step, 'aria-label': label, oninput: () => { show.textContent = bar.value + unit; put(write(Number(bar.value)), name); }, onchange: next });
    refill.push(() => { const v = read(cur()); if (Number(bar.value) !== v) bar.value = v; show.textContent = Math.round(v * 100) / 100 + unit; });
    return h('label', { class: 'size' }, h('span', {}, label + ' ', show), bar);
  }
  /** 색 단추 줄. none이 있으면 색을 뺄 수도 있다 */
  function colors(prefix, key, none) {
    const own = h('input', { type: 'color', 'aria-label': prefix + '직접 고르기', oninput: () => put({ [key]: own.value.toUpperCase() }, key), onchange: next });
    const set = PALETTE.map(c => h('button', { type: 'button', 'aria-label': `${prefix}색 ${c}`, vars: { background: c }, onclick: () => { next(); put({ [key]: c }, key); } }));
    const off = none && h('button', { type: 'button', class: 'no', 'aria-label': prefix + '없음', onclick: () => { next(); put({ [key]: null }, key); } });
    refill.push(() => { const c = cur()[key]; if (c) own.value = c.slice(0, 7).toLowerCase(); for (const b of set) b.setAttribute('aria-pressed', String(b.getAttribute('aria-label').endsWith(' ' + c))); off && off.setAttribute('aria-pressed', String(!c)); });
    return h('div', { class: 'sw' }, off, set, own);
  }
  function pick(items, read, write, name) {
    const box = choices(items, '', id => { next(); put(write(id), name); });
    refill.push(() => { const v = String(read(cur())); for (const b of box.children) b.setAttribute('aria-pressed', String(b.dataset.id === v)); });
    return box;
  }

  const BODY = {
    text() {
      const box = h('textarea', { 'data-field': 'layer', 'aria-label': '글', rows: 2, spellcheck: false, onfocus: next, oninput: () => put({ v: box.value, flag: null }, 'text') });
      refill.push(force => { const l = cur(); if (box.value !== l.v && (force || document.activeElement !== box)) box.value = l.v; box.rows = Math.min(7, Math.max(2, box.value.split('\n').length)); });
      const font = h('select', { name: 'l-font', 'aria-label': '글꼴', onchange: async () => {
        const id = cur().id, to = font.value;
        next();
        try { await loadFonts([to]); } catch { ed.app.notice('글꼴을 불러오지 못했습니다. 다시 골라 주세요.'); refill.forEach(f => f()); return; }
        const l = ed.layers.find(l => l.id === id);
        if (l) ed.set(id, { font: to, weight: near(weightsOf(to), l.weight) }, 'font#' + burst);
      } }, FONTS.map(([id, name]) => h('option', { value: id }, name)));
      const weight = h('select', { name: 'l-weight', 'aria-label': '굵기', onchange: () => { next(); put({ weight: Number(weight.value) }, 'weight'); } });
      refill.push(() => { const l = cur(), all = weightsOf(l.font); font.value = l.font; if (weight.dataset.font !== l.font) { weight.dataset.font = l.font; weight.replaceChildren(...all.map(w => h('option', { value: String(w) }, WEIGHT[w]))); } weight.value = String(l.weight); weight.hidden = all.length < 2; });
      const u = Math.min(ed.size.w, ed.size.h) / 1080;
      return [section('글', box), section('글꼴', h('div', { class: 'pair' }, font, weight), range('l-size', '글자 크기', [8, Math.round(400 * u) + 8], l => Math.round(l.size), v => ({ size: v })),
        pick([['left', '왼쪽 정렬'], ['center', '가운데 정렬'], ['right', '오른쪽 정렬']].map(([id, label]) => ({ id, label })), l => l.align, v => ({ align: v }), 'align')),
      section('글자 색', colors('글자 ', 'color')), section('글자 테두리', colors('글자 테두리 ', 'stroke', true), cur().stroke && range('l-sw', '굵기', [2, 50], l => Math.round((l.sw ?? .16) * 100), v => ({ sw: v / 100 }))), section('뒤 판', colors('뒤 판 ', 'plate', true), cur().plate && pick([{ id: 'box', label: '네모난 판' }, { id: 'round', label: '둥근 판' }], l => l.shape, v => ({ shape: v }), 'plateshape')),
      section('간격', range('l-lh', '줄 간격', [.9, 2.2, .05], l => l.lh, v => ({ lh: v })), range('l-track', '글자 사이', [-10, 40], l => Math.round(l.track * 100), v => ({ track: v / 100 })), range('l-skew', '기울이기', [-30, 30], l => l.skew ?? 0, v => ({ skew: v }), '도')),
      section('아래쪽 색', colors('아래쪽 ', 'fill2', true)), section('그림자', colors('그림자 ', 'shadow', true)), section('겹테두리', colors('겹테두리 ', 'stroke2', true)), section('빛', colors('빛 ', 'glow', true))];
    },
    shape: () => [section('채우기', colors('채우기 ', 'fill', true)), cur().fill && section('이어질 색', colors('이어질 ', 'fill2', true), cur().fill2 && pick([['90', '위에서 아래'], ['0', '왼쪽에서 오른쪽'], ['45', '비스듬히']].map(([id, label]) => ({ id, label })), l => l.ga ?? 90, v => ({ ga: Number(v) }), 'ga')),
      section('테두리', colors('테두리 ', 'stroke', true), cur().stroke && thick()),
      (cur().kind === 'rect' || CUTS[cur().kind]) && section(cur().kind === 'rect' ? '모서리' : '자른 끝', range('l-r', cur().kind === 'rect' ? '둥글기' : '크기', [0, Math.round(Math.min(ed.size.w, ed.size.h) / 4)], l => Math.round(l.r), v => ({ r: v }))),
      section('빛', colors('빛 ', 'glow', true)), section('모양', kinds())],
    pattern: () => [section('무늬', names('l-pattern', '무늬', PATTERNS), range('l-cell', '무늬 크기', [Math.max(2, Math.round(Math.min(ed.size.w, ed.size.h) / 100)), Math.round(Math.min(ed.size.w, ed.size.h) / 3)], l => Math.round(l.cell), v => ({ cell: v }))), section('무늬 색', colors('무늬 ', 'color')), section('무늬 바탕', colors('무늬 바탕 ', 'back', true)), corner()],
    scene: () => [section('장면', names('l-scene', '장면', Object.fromEntries(Object.entries(SCENES).map(([id, s]) => [id, s.name])), { colors: null })), section('색', palette(), act('처음 색으로', () => put({ colors: null }, 'colors'))), corner()],
    line: () => [section('색', colors('', 'color')), section('선', thick(), pick([{ id: 'false', label: '이어진 선' }, { id: 'true', label: '점선' }], l => l.dash, v => ({ dash: v === 'true' }), 'dash')), section('끝 모양', pick([['none', '없음'], ['arrow', '화살표'], ['both', '양쪽 화살표'], ['dot', '동그라미']].map(([id, label]) => ({ id, label })), l => l.ends, v => ({ ends: v }), 'ends'))],
    sticker: () => [section('색', colors('', 'color'))],
    image: () => [section('그림', h('div', { class: 'two' }, act('그림 바꾸기', async () => { const id = cur().id, src = await pickImage(ed.app, ed.work); if (src) ed.set(id, { src, from: undefined, fromName: undefined }); })), range('l-r', '모서리 둥글기', [0, Math.round(Math.min(ed.size.w, ed.size.h) / 3)], l => Math.round(l.r), v => ({ r: v })))],
  };
  const thick = () => range('l-lw', '굵기', [1, Math.max(12, Math.round(Math.min(ed.size.w, ed.size.h) / 14))], l => Math.round(l.lw), v => ({ lw: v }));
  const corner = () => section('모서리', range('l-r', '둥글기', [0, Math.round(Math.min(ed.size.w, ed.size.h) / 2)], l => Math.round(l.r), v => ({ r: v })));
  /** 이름으로 고르는 칸. more: 바꿀 때 함께 넣을 값 */
  function names(name, label, all, more = {}) {
    const s = h('select', { name, 'aria-label': label, onchange: () => { next(); put({ name: s.value, ...more }, 'name'); } }, Object.entries(all).map(([id, n]) => h('option', { value: id }, n)));
    refill.push(() => { s.value = cur().name; });
    return s;
  }
  const sceneOf = name => SCENES[name] ?? SCENES.mountain; // 모르는 이름은 산으로 그려진다
  /** 장면에 쓰인 색들 */
  function palette() {
    const now = () => cur().colors ?? sceneOf(cur().name).colors, box = h('div', { class: 'sw many' });
    refill.push(() => {
      const list = sceneOf(cur().name).colors.map((c, i) => now()[i] ?? c);
      if (box.children.length !== list.length) box.replaceChildren(...list.map((_, i) => { const e = h('input', { type: 'color', 'aria-label': `장면의 색 ${i + 1}`, oninput: () => put({ colors: sceneOf(cur().name).colors.map((c, n) => n === i ? e.value.toUpperCase() : now()[n] ?? c) }, 'colors' + i), onchange: next }); return e; }));
      list.forEach((c, i) => { box.children[i].value = c.toLowerCase(); });
    });
    return box;
  }
  function kinds() {
    const s = h('select', { name: 'l-kind', 'aria-label': '모양', onchange: () => { next(); put({ kind: s.value, ...(CUTS[s.value] && !cur().r && { r: Math.round(Math.min(cur().w, cur().h) * .12) }) }, 'kind'); } }, [...Object.entries(SHAPES).map(([id, x]) => [id, x.name]), ...Object.entries(CUT_NAMES)].map(([id, n]) => h('option', { value: id }, n)));
    refill.push(() => { s.value = cur().kind; });
    return s;
  }
  const order = how => ed.change(d => L.orderLayer(d, ed.page, cur().id, how));
  const gone = () => ed.change(d => L.removeLayers(d, ed.page, ed.layers.filter(l => ed.picked.includes(l.id) && !l.lock).map(l => l.id)));

  function single(l) {
    const title = h('h2', {}), head = h('div', { class: 'ph' }, title, h('button', { type: 'button', class: 'sm', 'aria-label': '고르기 끝내기', onclick: () => ed.pick([]) }, '×'));
    refill.push(() => { title.textContent = nameOf(cur()); });
    if (l.lock) return [head, h('p', { class: 'hint' }, '잠근 조각입니다. 풀면 다시 옮기고 고칠 수 있습니다.'), h('div', { class: 'two' }, act('잠금 풀기', () => put({ lock: false }, 'lock'), 'btn'))];
    return [head, ...BODY[l.type](),
      section('놓인 모습', l.type !== 'text' && range('l-w', l.type === 'line' ? '길이' : '크기', [L.MIN_SIDE, Math.round(Math.max(ed.size.w, ed.size.h) * 1.5)], l => Math.round(l.w), v => { const { w, h: t, type } = cur(); return { w: v, ...(type !== 'line' && { h: Math.max(L.MIN_SIDE, t * v / w) }) }; }), range('l-alpha', '진하기', [5, 100], l => Math.round(l.alpha * 100), v => ({ alpha: v / 100 }), '%'), range('l-rot', '돌리기', [0, 359], l => l.rot, v => ({ rot: v }), '도'), h('div', { class: 'two' }, act('판의 가운데로', () => put({ x: ed.size.w / 2, y: ed.size.h / 2 }, 'center')))),
      section('겹친 순서', h('div', { class: 'two' }, act('맨 앞으로', () => order('front')), act('한 칸 앞으로', () => order('up')), act('한 칸 뒤로', () => order('down')), act('맨 뒤로', () => order('back')))),
      section('이 조각', h('div', { class: 'two' }, act('복사하기', () => ed.twin()), act('잠그기', () => put({ lock: true }, 'lock')), act('이 조각 지우기', gone)))].filter(Boolean);
  }
  const several = n => [h('div', { class: 'ph' }, h('h2', {}, `조각 ${n}개`), h('button', { type: 'button', class: 'sm', 'aria-label': '고르기 끝내기', onclick: () => ed.pick([]) }, '×')),
    section('줄 맞추기', h('div', { class: 'two' }, [['left', '왼쪽'], ['center', '가운데'], ['right', '오른쪽'], ['top', '위'], ['middle', '중간'], ['bottom', '아래']].map(([how, label]) => act(label + ' 맞추기', () => ed.change(d => L.alignLayers(d, ed.page, ed.picked, how)))))),
    section('고른 조각', h('div', { class: 'two' }, act('복사하기', () => ed.twin()), act('모두 지우기', gone)))];

  return {
    el, focus() { el.querySelector('[data-field="layer"]')?.focus(); },
    sync(force = false) {
      const l = cur(), n = ed.picked.length;
      if (!n || !l) return;
      const now = JSON.stringify(n > 1 ? n : [l.id, l.lock, l.type === 'scene' && l.name, l.kind === 'rect' ? 1 : CUTS[l.kind] ? 2 : 0, !!l.plate, !!l.stroke, !!l.fill, !!l.fill2]);
      if (now !== shape) { const top = el.scrollTop; shape = now; refill = []; el.replaceChildren(...(n > 1 ? several(n) : single(l))); el.scrollTop = top; force = true; }
      refill.forEach(f => f(force));
      if (force) burst++;
    },
  };
}
