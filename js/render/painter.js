import { FAMILY, HEIGHT } from './fonts.js';
import { ART, drawArt, path2d, letterFit } from './art.js';
import { drawLogo, logoRatio, getMark } from './brand.js';
import { makerOf } from '../core/packs.js';
import { fit, graphemes } from '../core/text.js';
import { INK, WHITE, contrast, onColor } from '../core/color.js';
import { poly, roundRect } from '../core/shape.js';

const RAD = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const meter = document.createElement('canvas').getContext('2d'), metrics = new Map();
/** 기기마다 다르지 않게, 글자 폭과 높이는 늘 100px에서 잰 값을 늘려 쓴다. */
function face(font, weight) {
  const key = weight + font;
  if (!metrics.has(key)) {
    const [a, d] = HEIGHT[font], widths = new Map();
    metrics.set(key, { a, d, css: px => `${weight} ${px}px ${FAMILY[font]}`,
      width: s => { let w = widths.get(s); if (w === undefined) { meter.font = `${weight} 100px ${FAMILY[font]}`; w = meter.measureText(s).width / 100; if (widths.size > 3000) widths.clear(); widths.set(s, w); } return w; } });
  }
  return metrics.get(key);
}
/** 글꼴이 새로 들어오면 잰 값을 버린다. */
export const forgetMetrics = () => metrics.clear();

export class Painter {
  constructor(ctx, { w, h, bleed = { top: 0, bottom: 0 }, view, res, hideKey }) {
    Object.assign(this, { ctx, w, h, bleed, view, res, hideKey, hits: [], usedArt: new Set() });
    this.base = ctx.getTransform().inverse(); ctx.lineJoin = 'round'; ctx.textRendering = 'geometricPrecision'; // 작은 화면에서도 글자 사이가 저장본과 같게
  }
  // --- 모양
  path(d, { fill, stroke, lw = 1, dash, cap = 'butt', join = 'round' } = {}) {
    const c = this.ctx, p = path2d(d);
    if (fill) { c.fillStyle = fill; c.fill(p); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineCap = cap; c.lineJoin = join; c.setLineDash(dash ?? []); c.stroke(p); c.setLineDash([]); }
  }
  poly(points, fill) { this.path(poly(points), { fill }); }
  rect(x, y, w, h, { r = 0, ...o }) { this.path(roundRect(x, y, w, h, r), o); }
  circle(x, y, r, o) { this.path(`M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`, o); }
  linear(x0, y0, x1, y1, stops) { const g = this.ctx.createLinearGradient(x0, y0, x1, y1); for (const [t, c] of stops) g.addColorStop(t, c); return g; }
  /** 한 점을 돌며 바뀌는 색. from은 12시 방향부터의 각도 */
  conic(cx, cy, from, colors) { const g = this.ctx.createConicGradient((from - 90) * RAD, cx, cy); colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c)); return g; }
  group({ x = 0, y = 0, rot = 0, skewX = 0, skewY = 0, scale = 1, clip, alpha = 1, blend }, fn) {
    const c = this.ctx; c.save(); c.translate(x, y); if (rot) c.rotate(rot * RAD);
    if (skewX || skewY) c.transform(1, Math.tan(skewY * RAD), Math.tan(skewX * RAD), 1, 0, 0);
    if (scale !== 1) c.scale(scale, scale);
    if (clip) c.clip(path2d(Array.isArray(clip) ? poly(clip) : clip));
    c.globalAlpha *= alpha; if (blend) c.globalCompositeOperation = blend;
    try { fn(); } finally { c.restore(); }
  }
  /** 편집 화면이 같은 자리에 입력칸을 놓을 수 있게: 네 꼭짓점, 그 자리의 변환(m), 변환 전의 네모(box) */
  place(x, y, w, h) { const m = this.base.multiply(this.ctx.getTransform()); return { quad: this.quad(x, y, w, h), m: [m.a, m.b, m.c, m.d, m.e, m.f].map(v => +v.toFixed(3)), box: [x, y, w, h].map(v => +v.toFixed(2)) }; }
  quad(x, y, w, h) { const m = this.base.multiply(this.ctx.getTransform()); return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([a, b]) => { const p = m.transformPoint({ x: a, y: b }); return [+p.x.toFixed(2), +p.y.toFixed(2)]; }); }

  // --- 글
  /** 글 상자를 계산만 한다: {size, lines, overflow, w, h} */
  measure(string, { w, h = Infinity, size, scale = 1, font = 'pre', weight = 400, lh = 1.15, track = 0, maxLines, min }) {
    const f = face(font, weight), width = px => s => { const n = track ? graphemes(s).length : 0; return (f.width(s) + Math.max(0, n - 1) * track) * px; };
    const r = fit({ text: string, w, h, size, scale, lh, maxLines, min, measureAt: width });
    return { ...r, w: Math.max(0, ...r.lines.map(width(r.size))), h: r.lines.length * r.size * lh };
  }
  label(string, o) { return this.#write(string, 1, o, null); }
  text(key, o) {
    const list = key.includes('.'), t = list ? { v: key.split('.').reduce((v, k) => v?.[k], this.view.page.lists) ?? '', s: 1 } : this.view.page.texts[key] ?? { v: '', s: 1 };
    return this.#write(String(o.value ?? t.v), t.s ?? 1, o, key); // value: 날짜처럼 계산해서 보여 주는 글
  }
  #write(string, scale, o, key) {
    const { x, y, w, h, font = 'pre', weight = 400, color = INK, align = 'left', valign = 'top', lh = 1.15, track = 0, rot = 0, skewX = 0, skewY = 0, stroke, strokeW, stroke2, fill2, shadow, deep, under, sx: shx = .06, sy: shy = .06, glow, vertical, bleed, over, upper } = o;
    const c = this.ctx, f = face(font, weight);
    if (upper) string = string.toUpperCase();
    let m;
    if (vertical) {
      const g = graphemes(string.replace(/\s/g, '')), want = o.size * scale, size = Math.max(want * .6, Math.min(want, h / Math.max(1, g.length) / lh, w * .98));
      const room = Math.max(1, Math.floor((h + .5) / size / lh)), overflow = g.length > room; if (overflow) g.splice(room - 1, Infinity, '⋮');
      m = { size, lines: g, w: size, h: g.length * size * lh, overflow };
    } else m = this.measure(string, { ...o, scale, font, weight, lh, track });
    const top = y + (valign === 'middle' ? (h - m.h) / 2 : valign === 'bottom' ? h - m.h : 0), left = align === 'center' ? x + (w - m.w) / 2 : align === 'right' ? x + w - m.w : x;
    c.save();
    if (rot || skewX || skewY) { const cx = x + w / 2, cy = y + (h === undefined ? m.h : h) / 2; c.translate(cx, cy); c.rotate(rot * RAD); c.transform(1, Math.tan(skewY * RAD), Math.tan(skewX * RAD), 1, 0, 0); c.translate(-cx, -cy); }
    if (key) {
      const pad = string.trim() ? 0 : m.size * .5; // 빈 글도 눌러서 다시 쓸 수 있게
      this.hits.push({ key, type: 'text', ...this.place(x, top, w, m.h), quad: this.quad(align === 'center' ? left - pad : align === 'right' ? left - 2 * pad : left, top, m.w + 2 * pad, m.h), lines: m.lines, overflow: m.overflow, size: +m.size.toFixed(3), font, weight, lh, track, align, color, ...(vertical && { vertical }), ...(stroke && { stroke, strokeW }), ...(bleed && { bleed }), ...(over && { over }) });
    }
    if (!key || key !== this.hideKey) {
      c.font = f.css(m.size); c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.fillStyle = color; c.lineJoin = 'round';
      const rows = m.lines.map((line, i) => {
        const step = m.size * lh, base = top + i * step + (step - (f.a + f.d) * m.size) / 2 + f.a * m.size, lw = (f.width(line) + (track ? Math.max(0, graphemes(line).length - 1) * track : 0)) * m.size;
        const at = align === 'center' ? x + (w - lw) / 2 : align === 'right' ? x + w - lw : x;
        const spots = track ? graphemes(line).map((g, n, all) => [g, at + (f.width(all.slice(0, n).join('')) + n * track) * m.size]) : [[line, at]];
        return [spots, base];
      });
      // 효과는 줄마다가 아니라 겹마다 그린다. 아랫줄의 테두리가 윗줄 글자를 덮지 않게
      const each = (fn, dx = 0, dy = 0) => { for (const [spots, base] of rows) for (const [s, sx] of spots) c[fn](s, sx + dx, base + dy); }, wide = stroke2 ? (strokeW ?? m.size * .16) * 2 : stroke ? strokeW : 0;
      if (glow) { const t = c.getTransform(), k = Math.hypot(t.a, t.b); c.save(); c.shadowColor = glow; c.fillStyle = glow; for (const r of [.5, .18]) { c.shadowBlur = m.size * r * k; each('fillText'); } c.restore(); }
      if (shadow) { const dx = shx * m.size, dy = shy * m.size; c.fillStyle = shadow; if (wide) { c.strokeStyle = shadow; c.lineWidth = wide; each('strokeText', dx, dy); } each('fillText', dx, dy); }
      if (deep) { c.fillStyle = under; for (let d = deep, step = Math.max(1.5, m.size / 90); d > 0; d -= step) each('fillText', 0, d); } // 아래로 두께
      if (stroke2) { c.strokeStyle = stroke2; c.lineWidth = wide; each('strokeText'); }
      if (stroke) { c.strokeStyle = stroke; c.lineWidth = strokeW; each('strokeText'); }
      if (!fill2) { c.fillStyle = color; each('fillText'); } else for (const row of rows) { const g = c.createLinearGradient(0, row[1] - f.a * m.size * .92, 0, row[1] + f.d * m.size * .3); g.addColorStop(0, color); g.addColorStop(1, fill2); c.fillStyle = g; for (const [s, sx] of row[0]) c.fillText(s, sx, row[1]); }
    }
    c.restore();
    return m;
  }
  /** 여러 단으로 흐르는 글 */
  columns(key, { x, y, w, h, n, gap, rule, ...o }) {
    const t = this.view.page.texts[key] ?? { v: '', s: 1 }, cw = (w - gap * (n - 1)) / n; let m, scale = t.s;
    for (const floor = t.s * .6; ; scale = Math.max(scale * .97, floor)) { m = this.measure(t.v, { ...o, w: cw, scale, min: 1 }); m.rows = Math.max(1, Math.floor((h + .5) / (m.size * o.lh))); if (m.lines.length <= m.rows * n || scale === floor) break; }
    const per = Math.min(m.rows, Math.ceil(m.lines.length / n)), used = Math.max(per * m.size * o.lh, m.size), overflow = m.lines.length > m.rows * n;
    this.hits.push({ key, type: 'text', ...this.place(x, y, w, used), lines: m.lines, overflow, size: +m.size.toFixed(3), font: o.font ?? 'pre', weight: o.weight ?? 400, lh: o.lh, track: 0, align: 'left', color: o.color ?? INK, columns: n });
    if (key !== this.hideKey) for (let i = 0; i < n; i++) this.label(m.lines.slice(i * per, (i + 1) * per).join('\n'), { ...o, x: x + i * (cw + gap), y, w: cw * 1.05, size: m.size, min: 1 });
    if (rule) for (let i = 1; i < n; i++) this.rect(x + i * (cw + gap) - gap / 2 - 1, y, 2, used, { fill: rule });
  }
  textArc(string, { cx, cy, r, size, weight = 700, font = 'pre', color = INK, track = .08 }) {
    const c = this.ctx, f = face(font, weight), g = graphemes(string), w = g.map(s => (f.width(s) + track) * size), total = w.reduce((a, b) => a + b, 0);
    c.save(); c.translate(cx, cy); c.rotate(-total / r / 2); c.font = f.css(size); c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    g.forEach((s, i) => { c.rotate(w[i] / 2 / r); c.fillText(s, 0, -r); c.rotate(w[i] / 2 / r); }); c.restore();
  }

  // --- 그림
  /** 그림 하나의 원래 크기와 그리는 법 */
  source(src) {
    if (src?.startsWith('asset:')) { const im = this.res.images.get(src); if (im) return { w: im.w, h: im.h, cut: im.alpha, draw: ctx => ctx.drawImage(im.bitmap, 0, 0, im.w, im.h) }; src = 'art:blank:screen'; }
    const name = src?.slice(4), a = ART[name];
    if (!a) return this.source('art:blank:screen');
    return { name, ink: a.ink, w: a.w, h: a.h, cut: !a.opaque, draw: (ctx, o = {}) => { this.usedArt.add(name); drawArt(ctx, name, { work: this.view.work, ...o }); } };
  }
  /** 같은 배율의 따로 된 판에 그린 뒤 use로 옮기고, 판은 바로 비운다 */
  layer(w, h, fn, use) {
    const m = this.ctx.getTransform(), k = Math.hypot(m.a, m.b), c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w * k)); c.height = Math.max(1, Math.ceil(h * k));
    const x = c.getContext('2d', { willReadFrequently: true }); x.scale(k, k); fn(x, k); use(c); c.width = c.height = 0;
  }
  image(key, { x, y, w, h, anchor = 'center', cover = false, frame = 'photo', silhouette, news, bg, hue, tint, icon, letter, r = 0 }) {
    const im = this.view.page.images[key] ?? { src: null, x: 0, y: 0, s: 1 }, c = this.ctx;
    let s = this.source(im.src);
    if (silhouette && !s.cut) s = this.source('art:blank:figure');
    const ink = s.name === 'letter' && letterFit(c, this.view.work.name);
    if (ink && letter) { const n = Math.min(letter.w / ink.w, letter.h / ink.h); x = letter.x + letter.w / 2 - (ink.x + ink.w / 2) * n; y = letter.y + letter.h / 2 - (ink.y + ink.h / 2) * n; w = h = 400 * n; anchor = 'center'; } // 이름 글자가 주어진 자리에 꼭 맞게
    const back = bg ?? this.view.color ?? WHITE, bright = this.view.work.bright;
    const paint = (ctx, o) => s.draw(ctx, { hue, color: s.name === 'letter' ? tint ?? (news ? '#1A1815' : contrast(bright, back) >= 2 ? bright : onColor(back)) : s.ink ? onColor(back) : undefined, ...o });
    const hit = (...box) => this.hits.push({ key, type: 'image', ...this.place(...box) });

    if (icon && s.name === 'letter') { // 그림이 없는 작품: 앱 아이콘처럼
      const { dark } = this.view.work, z = Math.min(w, h) * .7, e = z * .04, lift = anchor === 'bottom' ? h - z * 1.12 : (h - z) / 2;
      this.group({ x: x + w / 2 + im.x, y: y + lift + z / 2 + im.y, rot: -7, scale: im.s }, () => {
        this.rect(-z / 2 - e, -z / 2 - e, z + 2 * e, z + 2 * e, { r: z * .24 + e, fill: WHITE }); this.rect(-z / 2, -z / 2, z, z, { r: z * .24, fill: dark });
        c.save(); c.translate(-z * .41, -z * .41); c.scale(z * .82 / s.w, z * .82 / s.h); s.draw(c, { color: contrast(bright, dark) >= 2 ? bright : onColor(dark) }); c.restore(); hit(-z / 2, -z / 2, z, z);
      });
      return;
    }
    if (cover || !s.cut) {
      let b = { x, y, w, h }, rot = 0;
      if (!cover) { // 네모난 그림: 어울리는 틀에 넣는다
        const k = Math.min(w / s.w, h / s.h) * .86; b = { w: s.w * k, h: s.h * k }; b.x = x + (w - b.w) / 2; b.y = anchor === 'bottom' ? y + h - b.h - h * .04 : y + (h - b.h) / 2; rot = frame === 'card' ? 0 : -3;
        r = frame === 'photo' ? 0 : Math.min(b.w, b.h) * .06;
      }
      this.group({ x: b.x + b.w / 2, y: b.y + b.h / 2, rot }, () => {
        const X = -b.w / 2, Y = -b.h / 2;
        if (!cover && frame !== 'card') { const e = Math.min(b.w, b.h) * (frame === 'photo' ? .035 : .045); this.rect(X - e, Y - e, b.w + 2 * e, b.h + 2 * e, { r: r ? r + e : 0, fill: WHITE }); }
        const full = Math.max(b.w / s.w, b.h / s.h), near = Math.min(b.w / s.w, b.h / s.h);
        // 오려 낸 그림은 머리가 잘리지 않게 위를 맞추고, 네모난 그림은 빈틈없이 채운다
        const k = s.cut ? Math.min(full, near * (s.name === 'letter' ? 1 : 1.25)) * im.s : full * Math.max(1, im.s), iw = s.w * k, ih = s.h * k, tall = Math.max(0, ih - b.h);
        const dx = s.cut ? im.x : clamp(im.x, -(iw - b.w) / 2, (iw - b.w) / 2), dy = s.cut ? im.y + (tall ? tall / 2 + b.h * .05 : 0) : clamp(im.y + (s.name === 'blank:screen' ? tall * .46 : 0), -tall / 2, tall / 2); // 빈 화면은 이름이 있는 위쪽을 보여 준다
        const place = ctx => { ctx.translate(b.w / 2 - iw / 2 + dx, b.h / 2 - ih / 2 + dy); ctx.scale(k, k); };
        c.save(); c.translate(X, Y); c.clip(path2d(roundRect(0, 0, b.w, b.h, r)));
        if (news) this.layer(b.w, b.h, ctx => { ctx.fillStyle = news; ctx.fillRect(0, 0, b.w, b.h); place(ctx); paint(ctx); grey(ctx); }, made => c.drawImage(made, 0, 0, b.w, b.h));
        else { if (s.cut) { c.fillStyle = back; c.fillRect(0, 0, b.w, b.h); } place(c); paint(c); }
        c.restore(); hit(X, Y, b.w, b.h);
      });
      return;
    }
    const k = Math.min(w / s.w, h / s.h) * im.s, iw = s.w * k, ih = s.h * k, ix = x + w / 2 - iw / 2 + im.x, iy = (anchor === 'bottom' ? y + h - ih : y + h / 2 - ih / 2) + im.y;
    if (silhouette) {
      const e = silhouette.width ?? w * .02, one = (tint, use) => this.layer(iw, ih, ctx => { ctx.save(); ctx.scale(k, k); paint(ctx, { flat: true }); ctx.restore(); ctx.globalCompositeOperation = 'source-in'; ctx.fillStyle = tint; ctx.fillRect(0, 0, iw, ih); }, use);
      one(silhouette.edge, edge => { for (const [dx, dy] of [[e, 0], [-e, 0], [0, -e], [e * .7, -e * .7], [-e * .7, -e * .7]]) c.drawImage(edge, ix + dx, iy + dy, iw, ih); });
      one(silhouette.fill ?? INK, body => c.drawImage(body, ix, iy, iw, ih));
      if (s.name === 'blank:figure') this.label('?', { x: ix, y: iy + ih * .48, w: iw, h: ih * .44, size: ih * .42, font: 'bhs', align: 'center', valign: 'middle', color: silhouette.edge });
    } else { c.save(); c.translate(ix, iy); c.scale(k, k); paint(c); c.restore(); }
    if (ink) hit(ix + ink.x * k, iy + ink.y * k, ink.w * k, ink.h * k); else hit(ix, iy, iw, ih);
  }
  /** upright: 오려 낸 가로 그림이 들어와도 휴대폰을 눕히지 않는다 */
  phone(key, { x, y, w, rot = 0, shadow = true, body = INK, upright, bg }) {
    const im = this.view.page.images[key], s = this.source(im?.src), h = w * 19 / 9, wide = s.w > s.h && !(upright && s.cut), fw = wide ? h : w, fh = wide ? w : h, pad = w * .043, r = w * .156;
    this.group({ x: x + w / 2, y: y + h / 2, rot }, () => {
      if (shadow) this.rect(-fw / 2 - w * .052, -fh / 2 + w * .061, fw, fh, { r, fill: '#0B0A1638' });
      this.rect(-fw / 2, -fh / 2, fw, fh, { r, fill: body });
      this.image(key, { x: -fw / 2 + pad, y: -fh / 2 + pad, w: fw - 2 * pad, h: fh - 2 * pad, cover: true, r: r - pad, bg });
    });
  }
  art(name, x, y, w, h = w, { color, hue, rot = 0, alpha = 1 } = {}) {
    const a = ART[name]; this.usedArt.add(name);
    this.group({ x: x + w / 2, y: y + h / 2, rot, alpha }, () => { this.ctx.scale(w / a.w, h / a.h); this.ctx.translate(-a.w / 2, -a.h / 2); drawArt(this.ctx, name, { color, hue, work: this.view.work }); });
  }
  /** 로고 대신 넣을 표시. 다른 스튜디오의 작품이면 그 이름 */
  #sign() { const maker = makerOf(this.view.work); return maker ? { name: maker, nick: '', maker } : getMark(); }
  /** 로고. 바탕은 흰색, 검정, 먹색만. plate면 그 바탕 판을 함께 깐다. */
  wordmark({ x, y, w, on, align = 'left', plate = false, mono = false }) {
    if (this.#sign()) return this.#mark({ x, y, w, bg: { white: WHITE, ink: INK, black: '#000000' }[on], align, plate });
    const kind = w < 120 ? 'symbol' : 'wordmark', bg = { white: WHITE, ink: INK, black: '#000000' }[on]; if (kind === 'symbol') w *= .4;
    const h = w * logoRatio(kind), X = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x, pad = h * .7;
    if (plate) this.rect(X - pad, y - pad, w + 2 * pad, h + 2 * pad, { fill: bg });
    drawLogo(this.ctx, kind, { x: X, y, w, on, mono }); this.hits.push({ key: kind, type: 'logo', quad: this.quad(X, y, w, h), bg });
    return { x: X, y, w, h };
  }

  /** 로고 자리에 들어가는 이름과 닉네임. 자리보다 길면 줄이고, 그래도 길면 닉네임 뒤를 자른다. */
  #mark({ x, y, w, bg, align, plate }) {
    const { name, nick } = this.#sign(), h = w * .152;
    if (!name) return { x, y, w: 0, h }; // 표시를 넣지 않는 사람
    const c = this.ctx, bold = face('pre', 900), thin = face('pre', 700), g = graphemes(nick), gap = .3;
    let tail = nick, size = h; const wide = () => bold.width(name) + (tail ? gap + thin.width(tail) : 0);
    size = Math.max(h * .62, Math.min(h, w / wide())); for (let n = g.length; tail && wide() * size > w; n--) tail = n > 1 ? g.slice(0, n - 1).join('') + '…' : '';
    const W = wide() * size, X = align === 'right' ? x - W : align === 'center' ? x - W / 2 : x, pad = h * .7, base = y + h / 2 + size * .36;
    if (plate) this.rect(X - pad, y - pad, W + 2 * pad, h + 2 * pad, { fill: bg });
    c.save(); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = bg === WHITE ? INK : WHITE; c.font = bold.css(size); c.fillText(name, X, base); if (tail) { c.font = thin.css(size); c.fillText(tail, X + (bold.width(name) + gap) * size, base); } c.restore();
    this.hits.push({ key: 'mark', type: 'logo', quad: this.quad(X, y, W, h), bg });
    return { x: X, y, w: W, h };
  }
  /** 도장처럼 글로 적는 만든 곳 */
  maker() {
    const m = this.#sign(), g = graphemes(m?.nick ?? ''); if (m?.maker) return m.name;
    return !m ? 'THRE3RIC STUDIO' : !m.name ? 'CANVAS' : !g.length ? m.name + ' CREW' : `${m.name} · ${g.length > 8 ? g.slice(0, 8).join('') + '…' : m.nick}`;
  }

  // --- 무늬
  halftone({ x, y, w, h }, cell, color, size = .28) {
    const p = new Path2D(), r = cell * size; for (let j = 0; j * cell < h; j++) for (let i = 0; i * cell < w; i++) { const a = x + (i + .5) * cell, b = y + (j + .5) * cell; p.moveTo(a + r, b); p.arc(a, b, r, 0, 7); }
    this.group({ clip: roundRect(x, y, w, h, 0) }, () => { this.ctx.fillStyle = color; this.ctx.fill(p); });
  }
  rays({ cx, cy, r, n, color, from = 0 }) {
    const p = new Path2D(), a = Math.PI / n; for (let i = 0; i < n; i++) { const t = from * RAD + i * 2 * a; p.moveTo(cx, cy); p.lineTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r); p.lineTo(cx + Math.cos(t + a) * r, cy + Math.sin(t + a) * r); p.closePath(); }
    this.ctx.fillStyle = color; this.ctx.fill(p);
  }
  /** 우표처럼 가장자리에 구멍이 있는 종이 */
  perforated({ x, y, w, h, hole, gap }, fill) {
    const nx = Math.max(2, Math.round(w / gap)), ny = Math.max(2, Math.round(h / gap)), gx = w / nx, gy = h / ny; let d = `M${x} ${y}`;
    const side = (n, sx, sy) => { for (let i = 0; i < n; i++) { const a = Math.hypot(sx, sy) / 2 - hole, ux = Math.sign(sx), uy = Math.sign(sy); d += `l${ux * a} ${uy * a}a${hole} ${hole} 0 0 0 ${ux * 2 * hole} ${uy * 2 * hole}l${ux * a} ${uy * a}`; } };
    side(nx, gx, 0); side(ny, 0, gy); side(nx, -gx, 0); side(ny, 0, -gy); this.path(d + 'Z', { fill });
  }
  burst({ x, y, w }, color, points = 12) {
    const pts = []; for (let i = 0; i < points * 2; i++) { const a = i / points * Math.PI - Math.PI / 2, r = w / 2 * (i % 2 ? .78 : 1); pts.push([x + w / 2 + Math.cos(a) * r, y + w / 2 + Math.sin(a) * r]); }
    this.poly(pts, color);
  }
}
/** 신문 사진처럼 흑백으로, 또렷하게 */
function grey(ctx) {
  const c = ctx.canvas, im = ctx.getImageData(0, 0, c.width, c.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const v = clamp((d[i] * .2126 + d[i + 1] * .7152 + d[i + 2] * .0722 - 128) * 1.45 + 134, 0, 255); d[i] = d[i + 1] = d[i + 2] = v; }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.putImageData(im, 0, 0); ctx.restore();
}
