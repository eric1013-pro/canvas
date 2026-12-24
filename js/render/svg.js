// 조각을 SVG로 옮기기. 화면에 그리는 코드를 그대로 쓰고, 캔버스 대신 받아 적는 판을 준다. 글자는 글꼴의 윤곽선이 되어 어디서 열어도 같다.
import { Painter } from './painter.js';
import { drawLayers } from './layers.js';
import { pathText } from './art.js';
import { FAMILY, loadFonts, outlineFile, weightsOf } from './fonts.js';
import { openFaces } from '../core/glyphs.js';
import { movePath, tidy } from '../core/path.js';
import { graphemes } from '../core/text.js';
import { INK } from '../core/color.js';

const VECTOR = new Set(['text', 'shape', 'line', 'sticker']);
/** 이 브라우저가 글꼴의 윤곽선을 풀 수 있는지 */
export const svgReady = () => { try { new DecompressionStream('deflate-raw'); return true; } catch { return false; } };
/** 모두 선과 색으로 된 조각인지. 사진, 무늬, 장면은 옮기지 않는다 */
export const canSvg = layers => layers.length > 0 && layers.every(l => VECTOR.has(l.type)) && svgReady();

const faces = new Map();
/** 글꼴의 윤곽선. 한 번 받은 것은 다시 쓴다 */
function outlines(font, weight) {
  const file = outlineFile(font, weight);
  if (!faces.has(file)) {
    const job = (async () => {
      const r = await fetch(new URL('../../' + file, import.meta.url)); if (!r.ok) throw new Error(file + ' ' + r.status);
      return openFaces(new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()));
    })().catch(e => { faces.delete(file); throw Object.assign(new Error('글자의 윤곽선을 불러오지 못했습니다'), { code: 'font_failed', cause: e }); });
    faces.set(file, job);
  }
  return faces.get(file);
}
const near = (font, w) => weightsOf(font).reduce((a, b) => Math.abs(b - w) < Math.abs(a - w) ? b : a);
const safe = s => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), n3 = n => Math.round(n * 1000) / 1000;
const meter = document.createElement('canvas').getContext('2d');

/** 캔버스인 척하며 받아 적는 판. 여기서 쓰는 만큼만 흉내 낸다 */
class Pen {
  /** glyph: 글자의 윤곽선을 찾는 함수, w, h: 판의 크기 */
  constructor(glyph, w, h) {
    this.glyph = glyph; this.size = [w, h]; this.out = []; this.defs = []; this.stack = []; this.missing = new Set();
    this.now = { m: new DOMMatrix(), fillStyle: '#000000', strokeStyle: '#000000', lineWidth: 1, lineJoin: 'miter', lineCap: 'butt', dash: [], globalAlpha: 1, shadowBlur: 0, shadowColor: null, font: '' };
    for (const k of Object.keys(this.now)) if (k !== 'm' && k !== 'dash') Object.defineProperty(this, k, { get: () => this.now[k], set: v => { this.now[k] = v; } });
  }
  save() { this.stack.push({ ...this.now }); }
  restore() { if (this.stack.length) this.now = this.stack.pop(); }
  getTransform() { return DOMMatrix.fromMatrix(this.now.m); }
  #by(m) { this.now.m = this.now.m.multiply(m); }
  translate(x, y) { this.#by(new DOMMatrix([1, 0, 0, 1, x, y])); }
  scale(x, y) { this.#by(new DOMMatrix([x, 0, 0, y, 0, 0])); }
  rotate(a) { this.#by(new DOMMatrix([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0])); }
  transform(...v) { this.#by(new DOMMatrix(v)); }
  setLineDash(l) { this.now.dash = l; }
  createLinearGradient(...at) { const stops = []; return { at, stops, addColorStop: (o, c) => stops.push([o, c]) }; }
  /** 색 하나, 또는 이어지는 색을 가리키는 이름 */
  #paint(c) {
    if (typeof c === 'string') return c;
    const id = 'g' + (this.defs.length + 1), [x1, y1, x2, y2] = c.at.map(n3);
    this.defs.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${c.stops.map(([o, s]) => `<stop offset="${n3(o)}" stop-color="${s}"/>`).join('')}</linearGradient>`);
    return `url(#${id})`;
  }
  #put(d, how) {
    if (!d) return;
    const { m, lineWidth, lineJoin, lineCap, dash, globalAlpha: a, shadowBlur, shadowColor } = this.now, t = [m.a, m.b, m.c, m.d].map(v => Math.round(v * 1e6) / 1e6).concat([m.e, m.f].map(n3)), plain = t.join() === '1,0,0,1,0,0';
    const attrs = how === 'fill' ? `fill="${this.#paint(this.now.fillStyle)}"` : `fill="none" stroke="${this.#paint(this.now.strokeStyle)}" stroke-width="${n3(lineWidth)}"${lineJoin === 'miter' ? ' stroke-miterlimit="10"' : ` stroke-linejoin="${lineJoin}"`}${lineCap === 'butt' ? '' : ` stroke-linecap="${lineCap}"`}${dash.length ? ` stroke-dasharray="${dash.map(n3).join(' ')}"` : ''}`;
    const rest = `${a < 1 ? ` opacity="${n3(a)}"` : ''}${plain ? '' : ` transform="matrix(${t.join(' ')})"`}`, shape = `d="${tidy(d)}"`;
    if (shadowBlur && shadowColor) { // 번지는 빛: 흐린 것을 먼저 깔고 그 위에 그린다
      const s = shadowBlur / 2 / Math.hypot(m.a, m.b), id = 'b' + (this.defs.length + 1); this.defs.push(`<filter id="${id}" ${this.#room(s)}><feGaussianBlur stdDeviation="${n3(s)}"/></filter>`);
      const c = shadowColor.slice(0, 7), o = shadowColor.length > 7 ? parseInt(shadowColor.slice(7), 16) / 255 : 1;
      this.out.push(`<path ${how === 'fill' ? `fill="${c}"` : attrs.replace(/stroke="[^"]*"/, `stroke="${c}"`)}${o < 1 ? ` opacity="${n3(o)}"` : ''}${rest} filter="url(#${id})" ${shape}/>`);
    }
    this.out.push(`<path ${attrs}${rest} ${shape}/>`);
  }
  /** 번지는 빛이 잘리지 않을 네모: 지금의 자리에서 본 판 전체 */
  #room(s) {
    const [w, h] = this.size, back = this.now.m.inverse(), at = [[0, 0], [w, 0], [0, h], [w, h]].map(([x, y]) => new DOMPoint(x, y).matrixTransform(back)), xs = at.map(p => p.x), ys = at.map(p => p.y), x = Math.min(...xs) - 3 * s, y = Math.min(...ys) - 3 * s;
    return Number.isFinite(x + y) ? `filterUnits="userSpaceOnUse" x="${n3(x)}" y="${n3(y)}" width="${n3(Math.max(...xs) + 3 * s - x)}" height="${n3(Math.max(...ys) + 3 * s - y)}"` : 'x="-100%" y="-100%" width="300%" height="300%"';
  }
  fill(p) { this.#put(pathText(p), 'fill'); }
  stroke(p) { this.#put(pathText(p), 'stroke'); }
  /** 한 줄의 글자들을 윤곽선 하나로. 자리는 화면과 똑같이 재서 정한다 */
  #letters(s, x, y) {
    const [, weight, px, key] = /^(\d+) ([\d.e-]+)px "PR (\w+)/.exec(this.now.font), size = Number(px), all = graphemes(s); meter.font = `${weight} 100px ${FAMILY[key]}`; meter.textRendering = 'geometricPrecision';
    const wide = t => meter.measureText(t).width / 100;
    return all.map((g, i) => {
      const cps = [...g.normalize('NFC')].map(c => c.codePointAt(0)).filter(c => c !== 0xFE0E && c !== 0xFE0F), got = cps.length === 1 ? this.glyph(key, Number(weight), cps[0]) : null;
      if (!got) { if (g.trim()) this.missing.add(g); return ''; }
      return got.d && movePath(got.d, size, size, x + (wide(all.slice(0, i + 1).join('')) - wide(g)) * size, y);
    }).join('');
  }
  fillText(s, x, y) { this.#put(this.#letters(s, x, y), 'fill'); }
  strokeText(s, x, y) { this.#put(this.#letters(s, x, y), 'stroke'); }
  /** 겹친 부분이 비쳐 보이지 않게 묶어서 흐리게 */
  faint(alpha, draw) { const kept = this.out; this.out = []; draw(); const mine = this.out; this.out = kept; if (mine.length) this.out.push(`<g opacity="${n3(alpha)}">${mine.join('')}</g>`); }
}

/**
 * 판 하나를 SVG 글로. bg: 배경색(null이면 배경 없음), crop: 남길 네모.
 * → { svg, missing: 글꼴에 없어 빠진 글자들 }
 */
export async function svgOf({ w, h, layers, bg = null, crop = { x: 0, y: 0, w, h }, title = '' }) {
  const need = new Map([['pre400', ['pre', 400]]]);
  for (const l of layers) {
    const list = l.type === 'text' ? [[l.font, near(l.font, l.weight)], ['pre', near('pre', l.weight)]] : l.type === 'sticker' ? [['pre', 900]] : [];
    for (const [f, n] of list) need.set(f + n, [f, n]);
  }
  await loadFonts([...need.values()].map(n => n[0]));
  const open = new Map(await Promise.all([...need].map(async ([k, [f, n]]) => [k, await outlines(f, n)])));
  const pen = new Pen((font, weight, cp) => open.get(font + near(font, weight))?.glyph(cp) ?? open.get('pre' + near('pre', weight))?.glyph(cp) ?? open.get('pre400').glyph(cp), w, h);
  const page = { texts: {}, images: {}, lists: {}, layers };
  drawLayers(new Painter(pen, { w, h, view: { page, work: { name: '', dark: INK, bright: INK }, works: [], color: null }, res: { images: new Map() } }), page);
  const [x, y, cw, ch] = [crop.x, crop.y, crop.w, crop.h].map(n3);
  return { missing: [...pen.missing], svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${cw}" height="${ch}" viewBox="${x} ${y} ${cw} ${ch}">${title ? `<title>${safe(title)}</title>` : ''}${pen.defs.length ? `<defs>${pen.defs.join('')}</defs>` : ''}${bg ? `<path fill="${bg}" d="M${x} ${y}h${cw}v${ch}h${-cw}Z"/>` : ''}${pen.out.join('')}</svg>` };
}
