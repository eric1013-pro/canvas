// 디자인을 짜는 도구. 짧은 변을 1080으로 본 자리에 조각을 놓으면, 실제 판의 크기로 바꿔 장마다 모아 준다.
import { makeLayer } from '../core/layers.js';
import { OBJECTS } from '../render/objects.js';
import { contrast } from '../core/color.js';

/** 글자 폭을 어림한다. 글꼴 없이 글과 색만 알고 싶을 때(찾기, 검사) */
export const roughly = { width: s => [...s].reduce((n, g) => n + (/[가-힣]/.test(g) ? .92 : g === ' ' ? .28 : .56), 0), lines: (v, w, size) => v.split('\n').reduce((n, l) => n + Math.max(1, Math.ceil(roughly.width(l) * size / w)), 0), weight: (_, w) => w };

/** 낱말을 r줄로 나눈다. 가장 긴 줄이 되도록 짧게 */
export function intoRows(words, r, width) {
  const n = words.length; r = Math.min(r, n);
  if (r < 2 || n > 40) return [words.join(' ')];
  const wide = (a, b) => width(words.slice(a, b).join(' ')), best = Array.from({ length: r + 1 }, () => Array(n + 1).fill(null)); best[0][0] = [0, null];
  for (let k = 1; k <= r; k++) for (let b = k; b <= n; b++) for (let a = k - 1; a < b; a++) { const p = best[k - 1][a]; if (!p) continue; const w = Math.max(p[0], wide(a, b)); if (!best[k][b] || w <= best[k][b][0]) best[k][b] = [w, a]; }
  const rows = []; for (let k = r, b = n; k; k--) { const a = best[k][b][1]; rows.unshift(words.slice(a, b).join(' ')); b = a; }
  return rows;
}

export class Kit {
  /** size: 판, c: 색 묶음, m: 글자를 재는 것(roughly나 measure.js), say: 바꿔 넣을 글(원래 글 → 새 글, 또는 예시로 둘 { v, eg: true }. 빈 글이면 그 글을 놓지 않는다), faces: { title, body } 제목과 본문을 이 글꼴로 */
  constructor(size, c, m = roughly, say = null, faces = null) {
    this.say = say; this.faces = faces;
    /** 바꿔 넣은 글마다 원래 크기에 견준 크기 */
    this.fits = new Map();
    this.u = Math.min(size.w, size.h) / 1080;
    Object.assign(this, { size, c, m, W: size.w / this.u, H: size.h / this.u, pages: [] });
    /** 넓은 판, 긴 판, 띠 모양 판 */
    this.wide = this.W > this.H * 1.2; this.tall = this.H > this.W * 1.5; this.strip = this.W > this.H * 2.4;
  }
  /** 새 장. bg: 바탕색 */
  page(bg) { this.pages.push({ bg, layers: [] }); return this; }
  #put(type, x, y, w, h, v, { rot = 0, a = 1, lock = false } = {}) {
    const u = this.u, fix = n => Math.round(n * u * 100) / 100, size = {}; for (const k of ['size', 'lw', 'r', 'cell']) if (v[k] !== undefined) size[k] = fix(v[k]);
    const l = makeLayer(type, this.size, { ...v, ...size, x: fix(x + w / 2), y: fix(y + h / 2), w: Math.max(2, fix(w)), h: Math.max(2, fix(h)), rot: ((rot % 360) + 360) % 360, alpha: a, lock });
    this.pages.at(-1).layers.push(l);
    return { x, y, w, h, b: y + h, r: x + w, cx: x + w / 2, cy: y + h / 2, l };
  }
  /** 장면. 자리를 안 적으면 판 전체를 채우고 잠근다 */
  sc(name, colors = null, x, y, w, h, o = {}) { const all = x === undefined; return this.#put('scene', all ? 0 : x, all ? 0 : y, all ? this.W : w, all ? this.H : h, { name, colors, r: o.r ?? 0 }, { lock: all, ...o }); }
  /** 무늬 */
  pt(name, color, { x = 0, y = 0, w = this.W, h = this.H, back = null, cell = 60, r = 0, ...o } = {}) { return this.#put('pattern', x, y, w, h, { name, color, back, cell, r }, { lock: w === this.W && h === this.H, ...o }); }
  /** 도형. f2: 이어질 둘째 색, ga: 그 방향, s: 테두리 색 */
  s(kind, x, y, w, h, fill, { s = null, lw = 6, r = 0, f2, ga = 90, glow, ...o } = {}) { return this.#put('shape', x, y, w, h, { kind, fill, stroke: s, lw, r, ga, ...(f2 && { fill2: f2 }), ...(glow && { glow }) }, o); }
  r(x, y, w, h, fill, o) { return this.s('rect', x, y, w, h, fill, o); }
  /** 동그라미: 가운데와 반지름 */
  o(cx, cy, r, fill, { ry = r, ...o } = {}) { return this.s('ellipse', cx - r, cy - ry, 2 * r, 2 * ry, fill, o); }
  /** 스티커: 가운데와 크기 */
  i(name, cx, cy, size, color = OBJECTS[name]?.color, o) { return this.#put('sticker', cx - size / 2, cy - size / 2, size, size, { name, ...(color && { color }) }, o); }
  /** 두 점을 잇는 선 */
  l(x1, y1, x2, y2, color, lw = 4, { dash = false, ends = 'none', ...o } = {}) { const len = Math.hypot(x2 - x1, y2 - y1), h = Math.max(lw * 3, 24); return this.#put('line', (x1 + x2) / 2 - len / 2, (y1 + y2) / 2 - h / 2, len, h, { color, lw, dash, ends }, { rot: Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI, ...o }); }
  /** 사진 자리. 처음에는 장면 그림이 들어 있고 누구나 자기 사진으로 바꾼다 */
  p(scene, x, y, w, h, { r = 0, ...o } = {}) { return this.#put('image', x, y, w, h, { src: 'art:scene:' + scene, r }, o); }

  /** 올린 그림이나 앱의 그림 */
  img(src, x, y, w, h, { r = 0, ...o } = {}) { return this.#put('image', x, y, w, h, { src, r }, o); }

  /** 원래 글 자리에 들어갈 글 */
  word(v) { const got = this.say?.get(String(v)); return got === undefined ? String(v) : got.v ?? got; }
  /** 바꿔 넣는 글이면 { v }. 다른 글 앞뒤의 모양은 그대로 둔다 */
  #swap(v) { const got = this.say?.get(v); return got === undefined ? null : { v: got.v ?? got, eg: !!got.eg }; }
  #none(x, y, w, size) { return { x, y, w, h: 0, b: y, r: x + w, cx: x + w / 2, cy: y, size, n: 0, tw: 0 }; }
  /** 새 글이 폭 w, 높이 room 안에 드는 크기 */
  #fit(v, w, size, look, room) {
    const word = Math.max(...v.split(/\s+/).map(x => this.m.width(x, look)), .1), least = size * .3; let s = Math.min(size, w / word * .985);
    while (s > least && this.m.lines(v, w, s, look) * s * look.lh > room * 1.01) s *= .96;
    return s;
  }

  /** 바꿔 끼울 글꼴이 있으면 그것. 큰 글과 멋 부린 글꼴의 글은 제목으로 본다 */
  #face(f = 'pre', size) { const to = this.faces?.[size >= 60 || (f !== 'pre' && size >= 40) ? 'title' : 'body']; return to && to !== f ? to : null; }

  #look({ f = 'pre', w = 800, c = this.c.ink, al = 'left', lh = 1.25, tr = 0, st, st2, sw, sh, sx, sy, f2, glow, skew, n }) {
    return { font: f, weight: this.m.weight(f, w), color: c, align: al, lh, track: tr, ...(st && { stroke: st }), ...(st2 && { stroke2: st2 }), ...(sw && { sw }), ...(sh && { shadow: sh }), ...(sx !== undefined && { sx }), ...(sy !== undefined && { sy }), ...(f2 && { fill2: f2 }), ...(glow && { glow }), ...(skew && { skew }), ...(!n && { flag: 'sample' }) };
  }
  /**
   * 글. (x, y)는 왼쪽 위. o: f 글꼴, w 굵기, c 색, al 정렬, lh 줄 간격, tr 글자 사이, h 이 높이 안에 들어가게 줄이기, va 세로 자리(t m b),
   * nw 바꿔 넣은 글이 쓸 폭(그림에 닿지 않게 좁힐 때), st 테두리, st2 겹테두리, sh 그림자, f2 아래쪽 색, glow 빛, skew 기울이기, n이면 고치지 않아도 되는 글
   */
  t(v, x, y, w, size, { h, va = 't', nw = w, ...o } = {}) {
    const own = this.#look(o), face = this.#face(o.f, size), look = face ? this.#look({ ...o, f: face, tr: Math.max(o.tr ?? 0, -.02) }) : own, was = String(v), put = this.#swap(was); v = was;
    if (face && !(put && put.v)) size = this.#fit(v, w, size, look, h ?? this.m.lines(v, w, size, own) * size * own.lh); // 바꾼 글꼴이 더 넓어도 원래 자리 안에
    if (put) {
      if (!put.v) return this.#none(x, y, w, size);
      if (!put.eg) delete look.flag;
      const room = h ?? this.m.lines(was, w, size, own) * size * own.lh; w = nw;
      const s = this.#fit(put.v, w, size, look, room); this.fits.set(was, s / size); size = s;
      const rows = this.m.lines(put.v, w, s, look); v = put.v.includes('\n') || rows < 2 || rows > 4 ? put.v : intoRows(put.v.split(' '), rows, r => this.m.width(r, look)).join('\n');
      if (this.m.lines(v, w, s, look) > rows) v = put.v; // 고르게 나눈 것이 도리어 넘치면 저절로 나뉘게 둔다
    }
    let n = this.m.lines(v, w, size, look); while (h && n * size * look.lh > h && size > 12) { size *= .97; n = this.m.lines(v, w, size, look); }
    const t = n * size * look.lh, top = va === 'm' ? y + ((h ?? t) - t) / 2 : va === 'b' ? y + (h ?? 0) - t : y;
    return { ...this.#put('text', x, top, w, t, { v, size, ...look }, o), size, n };
  }
  /** 칸에 꽉 차는 큰 글. 적힌 대로만 줄을 나눈다. max: 가장 큰 크기 */
  big(v, x, y, w, h, { max = 1e4, va = 't', nw = w, ...o } = {}) {
    const face = this.#face(o.f, 999), look = this.#look({ lh: 1.08, w: 900, ...o, ...(face && { f: face, tr: Math.max(o.tr ?? 0, -.02) }) }), was = String(v), put = this.#swap(was), sized = rows => Math.min(max, w / Math.max(...rows.map(r => this.m.width(r, look)), .1) * .985, h / rows.length / look.lh);
    let rows = was.split('\n'); v = was;
    if (put) {
      if (!put.v) return this.#none(x, y, w, 0);
      if (!put.eg) delete look.flag;
      const first = sized(rows); w = nw;
      const words = put.v.split(/\s+/), all = [1, 2, 3, 4].map(r => intoRows(words, r, s => this.m.width(s, look))); rows = all.reduce((a, b) => sized(b) > sized(a) * 1.04 ? b : a); v = rows.join('\n'); this.fits.set(was, sized(rows) / first);
    }
    const size = sized(rows), wide = Math.max(...rows.map(r => this.m.width(r, look)), .1), t = rows.length * size * look.lh;
    const top = va === 'm' ? y + (h - t) / 2 : va === 'b' ? y + h - t : y;
    return { ...this.#put('text', x, top, w, t, { v, size, ...look }, o), size, tw: wide * size };
  }
  /** 글 크기에 꼭 맞는 판 위의 글. x는 al에 따라 왼쪽 끝, 가운데, 오른쪽 끝. max: 이보다 넓으면 글을 줄인다 */
  tag(v, x, y, size, bg, c, { al = 'left', round = false, max = this.W * .94, ...o } = {}) {
    const face = this.#face(o.f, size), look = this.#look({ w: 800, lh: 1.2, ...o, c, al: 'center', ...(face && { f: face }) }), was = String(v), put = this.#swap(was), span = s => this.m.width(s, look) * size * 1.02 + size * 1.02; v = was;
    if (put) {
      if (!put.v) return this.#none(x, y, 0, size);
      if (!put.eg) delete look.flag;
      const edge = this.W * .03, room = al === 'center' ? 2 * Math.min(x, this.W - x) - 2 * edge : al === 'right' ? x - edge : this.W - x - edge; v = put.v; max = Math.min(max, room, Math.max(span(was) * 1.6, this.W * .42)); this.fits.set(was, Math.min(1, max / span(v)));
    }
    let w = span(v);
    if (w > max) { size *= max / w; w = max; }
    const h = size * (look.lh + .6), left = al === 'center' ? x - w / 2 : al === 'right' ? x - w : x;
    return { ...this.#put('text', left, y, w, h, { v, size, ...look, plate: bg, shape: round ? 'round' : 'box' }, o), size };
  }
  /** bg 위에서 읽히는 첫 색. 다 묻히면 가장 잘 보이는 색 */
  on(bg, ...want) { return want.find(c => contrast(bg, c) >= 3.2) ?? [...want, '#FFFFFF', '#0B0A16'].reduce((a, b) => contrast(bg, b) > contrast(bg, a) ? b : a); }
  /** 'slant' 모양의 위아래 변과 나란한 각도 */
  tilt(w, h) { return -Math.atan(.24934 * h / w) * 180 / Math.PI; }
  /** 세로로 나눈 줄마다 fn(값, 위, 높이, 번호) */
  rows(list, y, h, gap, fn) { const t = (h - gap * (list.length - 1)) / list.length; list.forEach((v, i) => fn(v, y + i * (t + gap), t, i)); }
  /** 가로로 나눈 칸마다 fn(값, 왼쪽, 폭, 번호) */
  cols(list, x, w, gap, fn) { const t = (w - gap * (list.length - 1)) / list.length; list.forEach((v, i) => fn(v, x + i * (t + gap), t, i)); }
  /** 바둑판 칸마다 fn(값, x, y, 폭, 높이, 번호) */
  grid(list, n, x, y, w, h, gap, fn) { const m = Math.ceil(list.length / n), a = (w - gap * (n - 1)) / n, b = (h - gap * (m - 1)) / m; list.forEach((v, i) => fn(v, x + i % n * (a + gap), y + (i / n | 0) * (b + gap), a, b, i)); }
}
