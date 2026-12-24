// 로고 구성 24가지. 앞의 열둘은 심볼과 이름, 뒤의 열둘은 이름만으로 된 글자 로고.
// 가로형 판은 2160×1080, 정사각 판은 1080×1080으로 보고 놓는다. 저장할 때는 그림이 있는 곳만 남긴다.
import { intoRows } from '../gallery/kit.js';
import { graphemes } from '../core/text.js';
import { SLOPE } from '../core/shape.js';
import { WHITE, contrast, mix, onColor } from '../core/color.js';
import { drawMark } from './marks.js';

// --- 글자를 놓는 도구
/** 쓰는 사람이 글꼴을 골랐으면 그것, 아니면 구성에 어울리는 것 */
const face = (v, f, w = 900, tr = 0) => ({ f: v.font ?? f, w, tr: v.font ? Math.max(tr, -.02) : tr });
const wide = (k, s, o) => k.m.width(s, { font: o.f, weight: k.m.weight(o.f, o.w), track: o.tr ?? 0, lh: 1.2 });
/** w×h에 가장 크게 드는 모양. 줄은 most까지 나눈다 */
function shape(k, s, w, h, o, most = 2) {
  const words = s.split(' '), lh = o.lh ?? 1.16; let best = null;
  for (let r = 1; r <= Math.min(most, words.length); r++) {
    const rows = intoRows(words, r, x => wide(k, x, o)), tw = Math.max(...rows.map(x => wide(k, x, o)), .1), size = Math.min(w / tw, h / rows.length / lh, o.max ?? 1e4);
    if (!best || size > best.size * 1.12) best = { rows, size, tw: tw * size, th: rows.length * size * lh, lh };
  }
  return best;
}
/** 재어 둔 모양을 놓는다. x는 al에 따라 왼쪽 끝, 가운데, 오른쪽 끝 */
function put(k, b, x, y, o, more = {}) {
  const al = more.al ?? 'left', w = b.tw * 1.03 + 6, left = al === 'center' ? x - w / 2 : al === 'right' ? x - w : x;
  return k.t(b.rows.join('\n'), left, y, w, b.size, { f: o.f, w: o.w, tr: o.tr, lh: b.lh, n: true, ...more });
}
const SUB = { f: 'pre', w: 700, tr: .04, lh: 1.2 };
const small = (k, v, w, size, o = SUB) => v.sub ? shape(k, v.sub, w, size * 1.2, { ...o, max: size }, 1) : null;
/** 심볼이 놓일 자리가 비었는지 */
const bare = v => v.mark.kind === 'none';
/** 원을 따라 도는 글. mid: 가운데 각도(12시가 0), flip: 아래쪽에서 바로 서게 */
function ring(k, s, cx, cy, r, size, mid, o, flip = false) {
  const all = graphemes(s), gap = .1, each = all.map(g => (wide(k, g, { ...o, tr: 0 }) + gap) * size), sum = each.reduce((a, b) => a + b, 0), dir = flip ? -1 : 1; let at = -sum / 2;
  all.forEach((g, i) => {
    const deg = mid + dir * (at + each[i] / 2) / r * 180 / Math.PI, t = deg * Math.PI / 180, w = size * 1.6; at += each[i];
    if (g.trim()) k.t(g, cx + Math.sin(t) * r - w / 2, cy - Math.cos(t) * r - size * .6, w, size, { f: o.f, w: o.w, c: o.c, al: 'center', lh: 1.2, n: true, rot: deg + (flip ? 180 : 0) });
  });
}
/** 이름이 원의 span도 안에 드는 크기 */
const arcSize = (k, s, r, span, o, max) => Math.min(max, r * span * Math.PI / 180 / Math.max(graphemes(s).reduce((n, g) => n + wide(k, g, { ...o, tr: 0 }) + .1, 0), .1));

/** 가로형: 심볼 옆에 이름. 전체가 가운데 오게 한다 */
function beside(k, v, s, o, mark) {
  const { W, H, c } = k, gap = bare(v) ? 0 : s * .2, own = bare(v) ? 0 : s, room = W * .9 - own - gap, b = shape(k, v.name, room, v.sub ? s * .74 : s * .96, o), u = small(k, v, Math.max(b.tw, room * .7), Math.max(44, Math.min(b.size * .27, 76)));
  const w = own + gap + Math.max(b.tw, u?.tw ?? 0), x = (W - w) / 2, th = b.th + (u ? u.th + 10 : 0), y = (H - th) / 2;
  if (own) mark(x + s / 2, H / 2, s);
  put(k, b, x + own + gap, y, o, { c: c.ink }); if (u) put(k, u, x + own + gap + 6, y + b.th + 10, SUB, { c: c.soft });
}

/** [이름표, 이름, 판, 심볼을 쓰는지, 그리는 법] */
export const FORMS = [
  ['side', '나란히', 'wide', true, (k, v) => beside(k, v, 440, face(v, 'pre', 900, -.045), (x, y, s) => drawMark(k, v, x, y, s))],
  ['above', '위에 심볼', 'square', true, (k, v) => {
    const { W, H, c } = k, o = face(v, 'pre', 800, -.03), s = 400, b = shape(k, v.name, W * .86, 300, { ...o, max: 210 }), u = small(k, v, W * .8, 46), h = s + 50 + b.th + (u ? u.th + 14 : 0), y = (H - h) / 2;
    drawMark(k, v, W / 2, y + s / 2, s); put(k, b, W / 2, y + s + 50, o, { c: c.ink, al: 'center' }); if (u) put(k, u, W / 2, y + s + 64 + b.th, SUB, { c: c.soft, al: 'center' });
  }],
  ['badge', '둥근 배지', 'square', true, (k, v) => {
    const { W, H, c } = k, o = face(v, 'doh', 700), on = onColor(c.a), r = 450; k.o(W / 2, H / 2, r, c.a); k.s('ellipse', W / 2 - r + 28, H / 2 - r + 28, 2 * r - 56, 2 * r - 56, null, { s: on, lw: 7 });
    const b = shape(k, v.name, 640, 210, { ...o, max: 170 }), u = small(k, v, 480, 38), top = H / 2 - (310 + b.th + (u ? 50 : 0)) / 2 - 10; drawMark(k, v, W / 2, top + 145, 290, c.a); put(k, b, W / 2, top + 315, o, { c: on, al: 'center' }); if (u) put(k, u, W / 2, top + 322 + b.th, SUB, { c: on, al: 'center' });
  }],
  ['seal', '둥근 도장', 'square', true, (k, v) => {
    const { W, H, c } = k, o = { ...face(v, 'pre', 900), c: c.ink }, x = W / 2, y = H / 2, r = 392, two = v.sub || v.name, size = arcSize(k, v.name, r, 165, o, 104), low = arcSize(k, two, r, 125, o, Math.min(size, 66));
    for (const [q, lw] of [[480, 14], [292, 7]]) k.s('ellipse', x - q, y - q, 2 * q, 2 * q, null, { s: c.ink, lw });
    ring(k, v.name, x, y, r - size * .02, size, 0, o); ring(k, two, x, y, r, low, 180, o, true); for (const a of [-1, 1]) k.s('spark', x + a * r - 26, y - 26 + 20, 52, 52, c.a); drawMark(k, v, x, y, 350);
  }],
  ['crest', '방패와 띠', 'square', true, (k, v) => {
    const { W, H, c } = k, o = face(v, 'bhs', 400), b = shape(k, v.name, 740, 200, { ...o, max: 170 }), bw = Math.max(b.tw + 130, 700), bh = b.th + 56, y = 620; k.s('shield', W / 2 - 340, 60, 680, 880, c.a); k.s('shield', W / 2 - 312, 90, 624, 816, null, { s: onColor(c.a), lw: 7 });
    drawMark(k, v, W / 2, 350, 330, c.a); const band = c.dark ? WHITE : c.ink, fold = mix(band, c.dark ? c.paper : WHITE, .35); for (const a of [-1, 1]) k.s('rect', W / 2 + a * (bw / 2 + 4) - 46, y + 36, 92, bh, fold);
    k.r(W / 2 - bw / 2, y, bw, bh, band); put(k, b, W / 2, y + 28, o, { c: onColor(band), al: 'center' }); const u = small(k, v, 860, 46); if (u) put(k, u, W / 2, 962, SUB, { c: c.soft, al: 'center' });
  }],
  ['tile', '앱 타일', 'wide', true, (k, v) => beside(k, v, 440, face(v, 'jua', 700), (x, y, s) => { k.r(x - s / 2, y - s / 2, s, s, k.c.a, { r: s * .235, f2: mix(k.c.a, '#000000', .22), ga: 90 }); drawMark(k, v, x, y, s * .6, k.c.a); })],
  ['label', '이름표', 'wide', true, (k, v) => {
    const { W, H, c } = k, o = face(v, 'doh', 700, .02), s = 400, own = bare(v) ? 0 : s, b = shape(k, v.name, W * .88 - own - 180, v.sub ? 260 : 300, { ...o, max: 300 }), u = small(k, v, Math.max(b.tw, 700), 56), in2 = Math.max(b.tw, u?.tw ?? 0), w = own + in2 + 160, x = (W - w) / 2, y = (H - s) / 2, th = b.th + (u ? u.th + 6 : 0);
    if (own) { k.r(x, y, s, s, c.ink); drawMark(k, v, x + s / 2, H / 2, s * .64, c.ink); } k.s('rect', x, y, w, s, null, { s: c.ink, lw: 16 }); put(k, b, x + own + 80, H / 2 - th / 2, o, { c: c.ink }); if (u) put(k, u, x + own + 84, H / 2 - th / 2 + b.th + 6, SUB, { c: c.soft });
  }],
  ['perch', '글자 위의 심볼', 'wide', true, (k, v) => {
    const { W, H, c } = k, o = { ...face(v, 'bag', 400), lh: 1.06 }, b = shape(k, v.name, W * .9, 420, o, 1), s = Math.min(330, b.size * 1.1), u = small(k, v, b.tw * .9, Math.max(48, b.size * .19)), h = s * .95 + b.th + (u ? u.th + 8 : 0), y = (H - h) / 2, x = (W - b.tw) / 2;
    put(k, b, x, y + s * .95, o, { c: c.ink }); drawMark(k, v, x + b.tw - s * .62, y + s / 2, s); if (u) put(k, u, x + 8, y + s * .95 + b.th + 8, SUB, { c: c.soft });
  }],
  ['divide', '가는 줄 사이', 'square', true, (k, v) => {
    const { W, H, c } = k, o = face(v, 'son', 400, .04), s = 250, b = shape(k, v.name, W * .84, 310, { ...o, max: 190 }), u = small(k, v, W * .72, 42, { ...SUB, w: 400, tr: .16 }), w = Math.max(b.tw, 560), h = s + 54 + b.th + (u ? u.th + 26 : 0), y = (H - h) / 2;
    const g = bare(v) ? 0 : s / 2 + 40; for (const a of [-1, 1]) if (w / 2 - g > 40) k.l(W / 2 + a * g, y + s / 2, W / 2 + a * w / 2, y + s / 2, c.a, 6); drawMark(k, v, W / 2, y + s / 2, s); put(k, b, W / 2, y + s + 54, o, { c: c.ink, al: 'center' }); if (u) put(k, u, W / 2, y + s + 80 + b.th, { ...SUB, w: 400, tr: .16 }, { c: c.soft, al: 'center' });
  }],
  ['pill', '알약 단추', 'wide', true, (k, v) => {
    const { W, H, c } = k, o = face(v, 'jua', 700), h = 380, own = bare(v) ? 0 : h - 50, b = shape(k, v.name, W * .9 - own - 200, 300, { ...o, max: 230 }), w = own + b.tw + (own ? 180 : 220), x = (W - w) / 2, y = (H - h) / 2 - (v.sub ? 40 : 0), on = onColor(c.a);
    k.r(x, y, w, h, c.a, { r: h / 2 }); if (own) { k.o(x + h / 2, y + h / 2, h / 2 - 25, on); drawMark(k, v, x + h / 2, y + h / 2, h * .5, on); } put(k, b, own ? x + h + 20 : x + 110, y + (h - b.th) / 2, o, { c: on }); const u = small(k, v, w * .9, 60); if (u) put(k, u, W / 2, y + h + 34, SUB, { c: c.soft, al: 'center' });
  }],
  ['corner', '모서리 심볼', 'wide', true, (k, v) => {
    const { W, H, c } = k, o = { ...face(v, 'gas', 400), lh: 1.1 }, own = bare(v) ? 0 : 230, b = shape(k, v.name, W * .9 - own, 460, { ...o, max: 380 }), u = small(k, v, b.tw, Math.max(48, Math.min(b.size * .22, 72))), w = b.tw + own + (own ? 26 : 0), x = (W - w) / 2, h = b.th + (u ? u.th + 54 : 0), y = (H - h) / 2 + 20;
    put(k, b, x, y, o, { c: c.ink }); if (own) drawMark(k, v, x + b.tw + 26 + own / 2, y + own / 2 - 26, own); if (u) { k.r(x + 6, y + b.th + 12, Math.min(140, b.tw * .16), 16, c.a); put(k, u, x + 6, y + b.th + 54, SUB, { c: c.soft }); }
  }],
  ['blocks', '두 칸', 'square', true, (k, v) => {
    const { W, H, c } = k, o = face(v, 'bhs', 400), w = 820, b = shape(k, v.name, w - 110, 250, { ...o, max: 230 }), u = small(k, v, w - 130, 42), top = 470, low = b.th + (u ? u.th + 10 : 0) + 76, x = (W - w) / 2, y = (H - top - low) / 2, ink = c.dark ? WHITE : c.ink, dark = [ink, c.b, mix(c.a, WHITE, .5)].find(q => contrast(c.a, q) >= 1.5) ?? WHITE;
    k.r(x, y, w, top, c.a); drawMark(k, v, W / 2, y + top / 2, 320, c.a); k.r(x, y + top, w, low, dark); put(k, b, W / 2, y + top + 38, o, { c: onColor(dark), al: 'center' }); if (u) put(k, u, W / 2, y + top + 46 + b.th, SUB, { c: onColor(dark), al: 'center' });
  }],

  ['slant', '기운 판', 'wide', false, (k, v) => {
    const { W, H, c } = k, o = { ...face(v, 'bhs', 400), lh: 1.05 }, b = shape(k, v.name, 1500, 340, { ...o, max: 330 }), w = Math.min(b.tw + 260, W * .92), h = (b.th + 110) / (1 - SLOPE), rise = h * SLOPE, x = (W - w) / 2, y = (H - h) / 2 - (v.sub ? 30 : 0), deg = k.tilt(w, h);
    k.s('slant', x, y, w, h, c.a); put(k, b, W / 2, y + (h - b.th) / 2, o, { c: onColor(c.a), al: 'center', rot: deg }); const u = small(k, v, w * .6, 62, { ...SUB, w: 800 }); if (u) k.tag(v.sub, x + w - 40, y + h - rise * .72, u.size, c.ink, onColor(c.ink), { al: 'right', w: 800, n: true, rot: deg, max: w * .7 });
  }],
  ['stack', '꽉 찬 글자', 'square', false, (k, v) => {
    const { W, H, c } = k, o = { ...face(v, 'bhs', 400), lh: 1.02 }, words = v.name.split(' '), all = graphemes(v.name), rows = words.length > 1 ? intoRows(words, Math.min(3, words.length), x => wide(k, x, o)) : all.length > 4 ? [all.slice(0, Math.ceil(all.length / 2)).join(''), all.slice(Math.ceil(all.length / 2)).join('')] : [v.name], w = 900;
    let sizes = rows.map(r => Math.min(w / wide(k, r, o), 470)); const u = small(k, v, w, 60), room = H * .9 - (u ? 90 : 0) - 50, sum = sizes.reduce((a, s) => a + s * o.lh, 0); if (sum > room) sizes = sizes.map(s => s * room / sum);
    const most = Math.max(...rows.map((r, i) => wide(k, r, o) * sizes[i])), h = sizes.reduce((a, s) => a + s * o.lh, 0) + 40 + (u ? u.th + 24 : 0); let y = (H - h) / 2; k.r((W - most) / 2, y, most, 22, c.a); y += 34;
    rows.forEach((r, i) => { put(k, { rows: [r], size: sizes[i], tw: wide(k, r, o) * sizes[i], lh: o.lh }, W / 2, y, o, { c: i % 2 ? c.t : c.ink, al: 'center' }); y += sizes[i] * o.lh; }); if (u) put(k, u, W / 2, y + 24, SUB, { c: c.soft, al: 'center' });
  }],
  ['dot', '색 마침표', 'wide', false, (k, v) => {
    const { W, H, c } = k, o = { ...face(v, 'pre', 900, -.05), lh: 1.08 }, b = shape(k, v.name, W * .84, 520, { ...o, max: 420 }), last = wide(k, b.rows.at(-1), o) * b.size, r = b.size * .1, x = (W - b.tw - r * 2) / 2, u = small(k, v, b.tw, Math.max(50, Math.min(b.size * .2, 76))), h = b.th + (u ? u.th + 16 : 0), y = (H - h) / 2;
    put(k, b, x, y, o, { c: c.ink }); k.o(x + last + r * 1.5, y + b.th - b.size * .31, r, c.a); if (u) put(k, u, x + 8, y + b.th + 16, SUB, { c: c.soft });
  }],
  ['toon', '통통 테두리', 'wide', false, (k, v) => {
    const { W, H, c } = k, o = { ...face(v, 'bag', 400), lh: 1.14 }, b = shape(k, v.name, W * .82, 600, { ...o, max: 400 }), u = small(k, v, 1100, 64, { ...SUB, f: 'jua' }), h = b.th + (u ? 130 : 0), y = (H - h) / 2, line = c.dark ? '#0B0A16' : c.ink, out = [c.a, c.b, WHITE].find(q => contrast(q, line) >= 1.7), fill = out !== c.b && contrast(c.b, line) >= 4.5 ? c.b : WHITE;
    put(k, b, W / 2, y, o, { c: fill, al: 'center', st: line, st2: out, sw: .15, sh: line, sx: 0, sy: .1 }); if (u) k.tag(v.sub, W / 2, y + b.th + 40, u.size, line, WHITE, { al: 'center', f: 'jua', round: true, n: true, max: W * .8 });
  }],
  ['frame', '모서리 괄호', 'wide', false, (k, v) => {
    const { W, H, c } = k, o = face(v, 'pre', 800, .1), b = shape(k, v.name, W * .74, 360, { ...o, max: 230 }), u = small(k, v, W * .7, 54, { ...SUB, tr: .2, w: 600 }), in2 = Math.max(b.tw, u?.tw ?? 0), th = b.th + (u ? u.th + 18 : 0), w = in2 + 240, h = th + 190, x = (W - w) / 2, y = (H - h) / 2, z = 110, t = 18;
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const X = i ? x + w : x, Y = j ? y + h : y; k.r(i ? X - z : X, j ? Y - t : Y, z, t, c.a); k.r(i ? X - t : X, j ? Y - z : Y, t, z, c.a); } put(k, b, W / 2, y + 95, o, { c: c.ink, al: 'center' }); if (u) put(k, u, W / 2, y + 113 + b.th, { ...SUB, tr: .2, w: 600 }, { c: c.soft, al: 'center' });
  }],
  ['cells', '한 글자 한 칸', 'wide', false, (k, v) => {
    const { W, H, c } = k, o = face(v, 'doh', 700), one = graphemes(v.name.replace(/\s/g, '')), words = v.name.split(' ').map(graphemes), n = Math.ceil(one.length / Math.ceil(one.length / 7)), rows = one.length < 8 ? [one] : words.length < 4 && words.length > 1 && words.every(w => w.length < 10) ? words : Array.from({ length: Math.ceil(one.length / n) }, (_, i) => one.slice(i * n, i * n + n)), g = 16, most = Math.max(...rows.map(r => r.length));
    const u = small(k, v, 1200, 60), room = H * .86 - (u ? 100 : 0), s = Math.min(330, (W * .92 - g * (most - 1)) / most, (room - g * (rows.length - 1)) / rows.length), h = rows.length * s + g * (rows.length - 1) + (u ? u.th + 36 : 0); let y = (H - h) / 2;
    const tone = [c.a, c.ink, c.b], tilt = [-4, 3, -2, 4, -3, 2]; rows.forEach((row, j) => { const w = row.length * s + g * (row.length - 1); row.forEach((x, i) => { const bg = tone[(i + j) % 3], X = (W - w) / 2 + i * (s + g), rot = tilt[(i + j * 2) % 6]; k.r(X, y, s, s, bg, { r: s * .1, rot }); k.big(x, X + s * .1, y + s * .1, s * .8, s * .8, { f: o.f, w: o.w, c: onColor(bg), al: 'center', va: 'm', lh: 1.05, n: true, rot }); }); y += s + g; }); if (u) put(k, u, W / 2, y + 20, SUB, { c: c.soft, al: 'center' });
  }],
  ['classic', '명조와 가는 줄', 'square', false, (k, v) => {
    const { W, H, c } = k, o = face(v, 'ham', 800, .02), b = shape(k, v.name, W * .8, 420, { ...o, max: 230 }, 3), u = small(k, v, W * .66, 44, { ...SUB, f: 'mye', w: 800, tr: .22 }), w = Math.max(b.tw + 60, 520), h = b.th + 130 + (u ? u.th + 34 : 0); let y = (H - h) / 2; const x = (W - w) / 2;
    k.l(x, y, x + w, y, c.ink, 12); k.l(x, y + 20, x + w, y + 20, c.ink, 4); y += 62; put(k, b, W / 2, y, o, { c: c.ink, al: 'center' }); y += b.th; if (u) { put(k, u, W / 2, y + 22, { ...SUB, f: 'mye', w: 800, tr: .22 }, { c: c.t, al: 'center' }); y += u.th + 34; } y += 46; k.l(x, y, x + w, y, c.ink, 4); k.l(x, y + 20, x + w, y + 20, c.ink, 12);
  }],
  ['pixel', '도트 글자', 'wide', false, (k, v) => {
    const { W, H, c } = k, o = { ...face(v, 'gal', 700), lh: 1.2 }, b = shape(k, v.name, W * .78, 480, { ...o, max: 330 }), u = small(k, v, b.tw, 60, { ...SUB, f: 'gal', w: 400, tr: 0 }), h = b.th + (u ? u.th + 30 : 0), y = (H - h) / 2, x = (W - b.tw) / 2, q = Math.max(18, b.size * .085);
    put(k, b, x + q * .8, y + q * .8, o, { c: c.a, n: true }); put(k, b, x, y, o, { c: c.ink }); for (const [i, j, col] of [[1.2, .6, c.b], [2.4, -.6, c.a], [2.4, 1.8, c.ink]]) k.r(x + b.tw + q * i, y + q * (j + .9), q, q, col); if (u) put(k, u, x + 6, y + b.th + 30, { ...SUB, f: 'gal', w: 400, tr: 0 }, { c: c.soft });
  }],
  ['echo', '겹친 메아리', 'wide', false, (k, v) => {
    const { W, H, c } = k, o = { ...face(v, 'gas', 400), lh: 1.08 }, b = shape(k, v.name, W * .8, 540, { ...o, max: 380 }), u = small(k, v, b.tw, 62), h = b.th + (u ? u.th + 56 : 0), y = (H - h) / 2, x = (W - b.tw) / 2, d = b.size * .05;
    for (const [i, col] of [[2, c.b], [1, c.a]]) put(k, b, x + d * i, y + d * i, o, { c: col }); put(k, b, x, y, o, { c: c.ink, st: c.paper, sw: .045 }); if (u) put(k, u, x + 6, y + b.th + 56, SUB, { c: c.soft });
  }],
  ['bubble', '말풍선', 'wide', false, (k, v) => {
    const { W, H, c } = k, o = face(v, 'jua', 700), b = shape(k, v.name, W * .66, 330, { ...o, max: 250 }), u = small(k, v, W * .6, 52, { ...SUB, f: 'jua' }), th = b.th + (u ? u.th + 4 : 0), w = Math.max(b.tw, u?.tw ?? 0) + 300, body = th + 150, h = body / .78, x = (W - w) / 2, y = (H - h) / 2, on = onColor(c.a);
    k.s('bubble', x, y, w, h, c.a); put(k, b, W / 2, y + (body - th) / 2, o, { c: on, al: 'center' }); if (u) put(k, u, W / 2, y + (body - th) / 2 + b.th + 4, { ...SUB, f: 'jua' }, { c: on, al: 'center' }); k.o(x + w - 20, y + 10, 46, c.b);
  }],
  ['hand', '손글씨', 'wide', false, (k, v) => {
    const { W, H, c } = k, o = { ...face(v, 'dok', 400), lh: 1.05 }, b = shape(k, v.name, W * .84, 560, { ...o, max: 520 }), u = small(k, v, 1000, 92, { ...SUB, f: 'pen', w: 400, tr: 0 }), h = b.th + 40 + (u ? u.th : 0), y = (H - h) / 2;
    k.s('ellipse', W / 2 - b.tw * .48, y + b.th * .86, b.tw * .96, 30, c.a, { rot: -1.4 }); put(k, b, W / 2, y, o, { c: c.ink, al: 'center', rot: -2 }); if (u) put(k, u, W / 2 + b.tw * .48, y + b.th * .94 + 30, { ...SUB, f: 'pen', w: 400, tr: 0 }, { c: c.soft, al: 'right' });
  }],
  ['sun', '해와 지평선', 'square', false, (k, v) => {
    const { W, H, c } = k, o = { ...face(v, 'bhs', 400), lh: 1.08 }, b = shape(k, v.name, W * .88, 300, { ...o, max: 260 }), u = small(k, v, W * .76, 48), h = 370 + 40 + b.th + (u ? u.th + 14 : 0), y = (H - h) / 2;
    k.s('half', W / 2 - 340, y, 680, 340, c.a); for (const [i, t] of [30, 20, 12].entries()) k.r(W / 2 - 340, y + 334 - 62 - i * 74, 680, t, c.paper); k.r(W / 2 - Math.max(b.tw / 2, 340), y + 356, Math.max(b.tw, 680), 14, c.ink); put(k, b, W / 2, y + 400, o, { c: c.ink, al: 'center' }); if (u) put(k, u, W / 2, y + 414 + b.th, SUB, { c: c.soft, al: 'center' });
  }],
];
