// 조각 그리기. 편집, 저장, 올리기가 모두 paint를 거쳐 여기로 온다.
import { Painter } from './painter.js';
import { path2d } from './art.js';
import { SHAPES, STICKERS, CUTS } from './shapes.js';
import { drawPattern } from './patterns.js';
import { drawScene } from './scenes.js';
import { layersOf } from '../core/layers.js';
import { roundRect } from '../core/shape.js';
import { movePath } from '../core/path.js';
import { INK, WHITE, mix, onColor } from '../core/color.js';

/** 글 조각의 안쪽: 판이 있으면 글자 둘레에 여유를 둔다 */
const padOf = l => l.plate ? { x: l.size * .5, y: l.size * .3 } : { x: 0, y: 0 };
const styleOf = l => ({ size: l.size, font: l.font, weight: l.weight, lh: l.lh, track: l.track, min: 1 });
/** 글을 적힌 크기 그대로 상자 폭에 맞춰 나눈다 */
const linesOf = l => Painter.prototype.measure.call(null, l.v, { ...styleOf(l), w: Math.max(1, l.w - 2 * padOf(l).x) });
/** 글 조각의 높이. 글, 폭, 글꼴이 바뀌면 h를 이것으로 맞춘다(글꼴을 먼저 불러온 다음) */
export const textHeight = l => Math.round((linesOf(l).h + 2 * padOf(l).y) * 1000) / 1000;
/** 높이가 바뀌어도 위쪽 변이 제자리에 있게 한 값 */
export function refit(l) {
  const h = textHeight(l), a = l.rot * Math.PI / 180, d = (h - l.h) / 2;
  return h === l.h ? l : { ...l, h, x: l.x - d * Math.sin(a), y: l.y + d * Math.cos(a) };
}

/** 글이 놓이는 네모와 모양 */
function textBox(l) { const m = linesOf(l), pad = padOf(l); return { x: -l.w / 2 + pad.x, y: -m.h / 2, w: l.w - 2 * pad.x, h: m.h, lines: m.lines, o: { ...styleOf(l), align: l.align, color: l.color, ...(l.stroke && { stroke: l.stroke, strokeW: l.size * (l.sw ?? .16) }), ...(l.stroke2 && { stroke2: l.stroke2, strokeW: l.size * (l.sw ?? .16) }), ...(l.fill2 && { fill2: l.fill2 }), ...(l.shadow && { shadow: l.shadow, sx: l.sx, sy: l.sy }), ...(l.glow && { glow: l.glow }), ...(l.skew && { skewX: -l.skew }) } }; }
/** 두 색이면 각도 방향으로 이어지는 색. 각도는 90이 위에서 아래 */
function inkOf(c, w, h, a, b, deg = 90) {
  if (!b) return a;
  const t = deg * Math.PI / 180, r = (Math.abs(Math.cos(t)) * w + Math.abs(Math.sin(t)) * h) / 2, g = c.createLinearGradient(-Math.cos(t) * r, -Math.sin(t) * r, Math.cos(t) * r, Math.sin(t) * r);
  g.addColorStop(0, a); g.addColorStop(1, b);
  return g;
}
const DRAW = {
  shape(p, { w, h, kind, fill, fill2, ga, glow, stroke, lw, r }) {
    const e = stroke ? Math.min(lw, w, h) : 0, iw = Math.max(1, w - e), ih = Math.max(1, h - e);
    const path = path2d(kind === 'rect' ? roundRect(-iw / 2, -ih / 2, iw, ih, r) : CUTS[kind] ? CUTS[kind](iw, ih, r) : movePath((SHAPES[kind] ?? SHAPES.rect).d, iw / 100, ih / 100, -iw / 2, -ih / 2));
    const c = p.ctx;
    const lit = fn => { if (glow) { const t = c.getTransform(), k = Math.hypot(t.a, t.b); c.save(); c.shadowColor = glow; for (const b of [.1, .03]) { c.shadowBlur = Math.max(lw * 2, Math.min(w, h) * b) * k; fn(); } c.restore(); } else fn(); };
    if (fill) { c.fillStyle = inkOf(c, iw, ih, fill, fill2, ga); lit(() => c.fill(path)); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = e; c.lineJoin = 'miter'; lit(() => c.stroke(path)); }
  },
  line(p, { w, color, lw, dash, ends }) {
    const x = w / 2, head = Math.min(lw * 4, w / 2), left = ends === 'both', right = ends === 'arrow' || left, dots = ends === 'dot';
    p.path(`M${-x + (left ? head * .8 : dots ? lw * 1.4 : 0)} 0H${x - (right ? head * .8 : dots ? lw * 1.4 : 0)}`, { stroke: color, lw, dash: dash ? [lw * 2.4, lw * 1.8] : null });
    if (right) p.path(`M${x} 0L${x - head} ${-head * .55}V${head * .55}Z`, { fill: color });
    if (left) p.path(`M${-x} 0L${-x + head} ${-head * .55}V${head * .55}Z`, { fill: color });
    if (dots) for (const s of [-1, 1]) p.circle(s * (x - lw * 1.4), 0, lw * 1.4, { fill: color });
  },
  sticker(p, { w, h, name, color }) {
    const tone = { c: color, d: mix(color, INK, .28), o: onColor(color), l: WHITE, k: INK }, c = p.ctx;
    c.save(); c.translate(-w / 2, -h / 2); c.scale(w / 100, h / 100);
    for (const [t, d] of (STICKERS[name] ?? STICKERS.star).parts) {
      if (typeof d === 'string') p.path(d, { fill: tone[t] ?? t });
      else p.label(d.t, { x: (d.x ?? 50) - 50, y: 50 - d.size * .6, w: 100, size: d.size, lh: 1.2, weight: 900, track: -.02, align: 'center', color: tone[t] ?? t, skewY: d.skew ?? 0, min: 1 });
    }
    c.restore();
  },
  pattern: (p, l) => drawPattern(p.ctx, l),
  scene(p, { w, h, name, colors, r }) {
    const c = p.ctx;
    c.save(); c.clip(path2d(roundRect(-w / 2, -h / 2, w, h, r))); c.translate(-w / 2, -h / 2); drawScene(c, name, w, h, colors); c.restore();
  },
  image(p, { w, h, src, r, color }) {
    const s = p.source(src), k = Math.max(w / s.w, h / s.h), c = p.ctx;
    c.save(); c.clip(path2d(roundRect(-w / 2, -h / 2, w, h, r))); c.translate(-s.w * k / 2, -s.h * k / 2); c.scale(k, k); s.draw(c, { color: s.ink ? color ?? INK : undefined }); c.restore();
  },
  text(p, l, key) {
    const { x, y, w, o } = textBox(l);
    if (l.plate) p.rect(-l.w / 2, -l.h / 2, l.w, l.h, { fill: l.plate, r: l.shape === 'round' ? l.h / 2 : 0 });
    if (key !== p.hideKey) p.label(l.v, { ...o, x, y, w });
  },
};
/** 겹친 부분이 비쳐 보이지 않게, 따로 다 그린 다음 한 번에 흐리게 얹는다. 너무 크면 바로 그린다 */
function faded(p, l, draw) {
  const main = p.ctx, m = main.getTransform(), k = Math.hypot(m.a, m.b), size = l.size ?? 0, out = Math.abs(Math.tan((l.skew ?? 0) * Math.PI / 180)) * l.h / 2 + (l.stroke || l.stroke2 ? (l.sw ?? .16) * size : 0) + (l.shadow ? Math.max(Math.abs(l.sx ?? 0), Math.abs(l.sy ?? 0)) * size : 0);
  const pad = Math.max(2 / k, (l.lw ?? 0) * 3, size * (l.glow ? .9 : .4), l.glow ? Math.min(l.w, l.h) * .2 : 0) + out, w = l.w + 2 * pad, h = l.h + 2 * pad;
  if (l.alpha < 1 && main.faint) { main.faint(l.alpha, draw); return; } // SVG로 옮길 때
  if (l.alpha >= 1 || w * h * k * k > 4096 * 4096) { p.group({ alpha: l.alpha }, draw); return; }
  p.layer(w, h, x => { x.translate(w / 2, h / 2); p.ctx = x; try { draw(); } finally { p.ctx = main; } }, c => p.group({ alpha: l.alpha }, () => main.drawImage(c, -w / 2, -h / 2, c.width / k, c.height / k)));
}
export function drawLayers(p, page) {
  for (const l of layersOf(page)) {
    const key = 'layer.' + l.id;
    p.group({ x: l.x, y: l.y, rot: l.rot }, () => {
      if (DRAW[l.type]) faded(p, l, () => DRAW[l.type](p, l, key));
      const hit = { key, type: 'layer', layer: l, ...p.place(-l.w / 2, -l.h / 2, l.w, l.h) };
      if (l.type === 'text') { const { x, y, w, h, lines, o } = textBox(l); hit.text = { key, type: 'text', ...p.place(x, y, w, h), lines, ...o }; }
      p.hits.push(hit);
    });
  }
}
