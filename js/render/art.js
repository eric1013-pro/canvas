// 임시 그림. 모두 선으로 그려서 어떤 크기에서도 또렷하다.
// owner: 어느 작품의 고유한 그림인지(null이면 어디에나). opaque: 화면처럼 네모난 그림.
import { FAMILY } from './fonts.js';
import { rgb, mix, onColor, WHITE, INK } from '../core/color.js';
import { graphemes } from '../core/text.js';
import { random } from '../core/shape.js';
import { SCENES, drawScene } from './scenes.js';

const ell = (x, y, a, b = a) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0Z`;
const box = (x, y, w, h, r = 0) => { r = Math.min(r, w / 2, h / 2); return `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}Z`; };
const paths = new Map();
const texts = new WeakMap();
export const path2d = d => { if (!paths.has(d)) { if (paths.size > 4000) paths.clear(); const p = new Path2D(d); paths.set(d, p); texts.set(p, d); } return paths.get(d); };
/** path2d로 만든 모양의 글. SVG로 옮길 때 쓴다 */
export const pathText = p => texts.get(p) ?? '';

/** CSS hue-rotate와 같은 색 돌리기 */
export function hue(hex, deg) {
  if (!deg || !/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  const [r, g, b] = rgb(hex), t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
  const m = [.213 + .787 * c - .213 * s, .715 - .715 * c - .715 * s, .072 - .072 * c + .928 * s,
    .213 - .213 * c + .143 * s, .715 + .285 * c + .14 * s, .072 - .072 * c - .283 * s,
    .213 - .213 * c - .787 * s, .715 - .715 * c + .715 * s, .072 + .928 * c + .072 * s];
  return '#' + [0, 3, 6].map(i => Math.max(0, Math.min(255, Math.round(m[i] * r + m[i + 1] * g + m[i + 2] * b))).toString(16).padStart(2, '0')).join('');
}

const C = 'color'; // 부르는 쪽이 정하는 색
const S = (d, stroke, lw) => ({ d, stroke, lw });
const DUCK = [
  ['M26 206c34 12 66 4 98-12l14 82-66 16c-26-20-46-50-46-86Z', '#F0A50C'], ['M60 276c0-64 62-96 134-96s148 34 148 108c0 64-62 94-140 94S60 342 60 276Z', '#FFC92B'],
  ['M60 276c0 66 64 106 142 106s140-30 140-94c0-9-1-17-3-25-14 46-68 72-134 72-62 0-118-22-143-74-1 5-2 10-2 15Z', '#EBA00B'], ['M106 258c42-24 100-14 118 18 4 40-36 64-76 57-32-6-50-38-42-75Z', '#FFDF6B'],
  ['M106 284c22 34 82 36 118 2 0 34-38 54-76 47-24-4-39-24-42-49Z', '#F2AE14'], [ell(230, 130, 102), '#FFD43A'],
  ['M138 174c34 46 124 58 176 14-18 28-48 44-84 44-40 0-75-23-92-58Z', '#F3B01A'], ['M168 60c22-20 60-28 90-18-30 0-58 10-76 28Z', '#FFE98F'],
  ['M286 142c34-20 82-18 108 4-26 14-66 20-104 14Z', '#FF8F24'], ['M290 158c34 6 66 2 92-10-4 44-52 66-86 44Z', '#7E1512'], ['M294 184c26 16 58 6 78-20-2 40-46 60-76 34Z', '#EF6A0C'],
  ['M130 100C172 62 278 58 326 96l2 32C276 96 178 98 130 134Z', '#E8262C'], ['M130 118c44-28 142-34 198-4v14C276 96 178 98 130 134Z', '#B9141B'],
  ['M138 98 52 40l22 50-62 6 118 38Z', '#CF1A21'], ['M130 116 74 90l-62 6 118 38Z', '#A81017'], ['m214 134 62 20-4 10-62-18Z', '#0B0A16'], [ell(248, 168, 15, 18), '#0B0A16'], [ell(254, 161, 5), '#ffffff']];
const FOE = [['M20 34 14 8l24 14h26L86 8l-6 28c10 10 14 24 10 38-6 18-22 22-40 22S14 90 10 72c-2-14 2-28 10-38Z', C],
  ['M10 72c10 12 66 14 80 2-6 18-22 22-40 22S14 90 10 72Z', '#00000044'], ['m24 44 20 8c0 10-18 10-20-8Zm52 0-20 8c0 10 18 10 20-8Z', '#ffffff']];
const K = '#17142B';
const FIGURE = [[ell(100, 78, 62), K], ['M22 302c0-92 24-158 78-158s78 66 78 158Z', K]];

const put = (ctx, name, x, y, w, h, o) => { const a = ART[name]; ctx.save(); ctx.translate(x, y); ctx.scale(w / a.w, h / a.h); drawArt(ctx, name, o); ctx.restore(); };
const fill = (ctx, d, c) => { ctx.fillStyle = c; ctx.fill(path2d(d)); };
const line = (ctx, d, c, lw) => { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.stroke(path2d(d)); };
const say = (ctx, s, x, y, size, font, color, weight = 400) => { ctx.font = `${weight} ${size}px ${FAMILY[font]}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = color; ctx.fillText(s, x, y); };

function screen(mode) {
  const [bg, spot] = { day: ['#62BE66', '#4FA955'], night: ['#1C2C58', '#16234A'], boss: ['#E08A45', '#CC7431'], snow: ['#CFE6F2', '#B7D4E4'], pick: ['#FFF3CF', '#FFE59A'] }[mode];
  return ctx => {
    const rnd = random({ day: 11, night: 23, boss: 31, snow: 57, pick: 5 }[mode]);
    fill(ctx, box(0, 0, 180, 380), bg);
    if (mode === 'pick') {
      say(ctx, '오리 15종', 90, 46, 22, 'jua', INK);
      for (let i = 0; i < 15; i++) { const x = 14 + i % 3 * 52, y = 64 + (i / 3 | 0) * 56; fill(ctx, box(x, y, 48, 50, 9), '#ffffff'); put(ctx, 'duck', x + 4, y + 4, 41, 41, { hue: i * 24 }); }
      return;
    }
    for (let i = 0; i < 34; i++) { const x = rnd(0, 180), y = rnd(0, 380), r = rnd(5, 17); fill(ctx, ell(x, y, r, r * .45), spot); }
    if (mode === 'night') { fill(ctx, ell(90, 205, 82), '#3B5796'); fill(ctx, ell(90, 205, 58), '#5877BD'); }
    if (mode === 'boss') {
      put(ctx, 'foe', 22, 58, 136, 136, { color: '#7A1330' }); put(ctx, 'duck', 50, 240, 84, 84);
      fill(ctx, box(22, 40, 136, 9, 4), '#00000033'); fill(ctx, box(22, 40, 88, 9, 4), '#FF3B4E');
    } else {
      for (const [r, o] of [[84, '59'], [62, '99'], [40, 'E6']]) line(ctx, ell(90, 205, r), '#ffffff' + o, 6);
      for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + .3, d = rnd(96, 134), z = rnd(24, 36); put(ctx, 'foe', 90 + Math.cos(a) * d * .72 - z / 2, 205 + Math.sin(a) * d - z / 2, z, z, { color: ['#4A2B6B', '#2F3D7A', '#7A2B4E'][i % 3] }); }
      put(ctx, 'duck', 57, 170, 68, 68);
    }
    fill(ctx, box(12, 14, 60, 16, 8), '#0B0A1699'); for (let i = 0; i < 4; i++) fill(ctx, ell(22 + i * 12, 22, 4), i < 3 ? '#FF5263' : '#ffffff55');
    fill(ctx, ell(140, 338, 25), '#ffffff'); fill(ctx, ell(140, 338, 20), '#FFC92B'); say(ctx, '꽥', 140, 346, 20, 'bhs', INK);
    fill(ctx, ell(42, 338, 22), '#0B0A1633'); fill(ctx, ell(48, 332, 10), '#ffffff');
  };
}
function hills(ctx, { work }) {
  const sky = work.dark, sun = work.bright;
  const g = ctx.createLinearGradient(0, 0, 0, 420); g.addColorStop(0, mix(sky, INK, .25)); g.addColorStop(1, mix(sky, sun, .55));
  ctx.fillStyle = g; ctx.fillRect(0, 0, 400, 600); fill(ctx, ell(200, 236, 118), sun);
  fill(ctx, 'M-10 330c60-60 120-66 176-28 60-70 150-74 244 6v300H-10Z', mix(sky, sun, .3)); fill(ctx, 'M-10 392c90-54 170-30 220-6 60-40 130-36 200 0v220H-10Z', mix(sky, INK, .1)); fill(ctx, 'M-10 452c100-40 300-44 420 6v150H-10Z', mix(sky, INK, .55));
}
/** 이름 글자의 줄과 크기, 400 칸 안에서 글자가 실제로 차지하는 네모 */
export function letterFit(ctx, name) {
  const lines = name.split(' ').filter(Boolean); ctx.save(); ctx.font = `400 100px ${FAMILY.gas}`; const m = lines.map(l => ctx.measureText(l)), wide = Math.max(...m.map(l => l.width), 1); ctx.restore();
  const size = Math.min(38000 / wide, 340 / lines.length); const k = size / 100, base = i => 200 + (i - (lines.length - 1) / 2) * size * 1.02 + size * .36, y = Math.min(...m.map((l, i) => base(i) - l.actualBoundingBoxAscent * k)), b = Math.max(...m.map((l, i) => base(i) + l.actualBoundingBoxDescent * k));
  return { lines, size, x: 200 - wide * k / 2, y, w: wide * k, h: b - y };
}
/** 상자에 맞춘 작품 이름 글자 */
function letter(ctx, { work, color = INK }) {
  const { lines, size } = letterFit(ctx, work.name);
  lines.forEach((l, i) => say(ctx, l, 200, 200 + (i - (lines.length - 1) / 2) * size * 1.02 + size * .36, size, 'gas', color));
}
function blankScreen(ctx, { work }) {
  const bg = mix(work.dark, WHITE, .1), card = mix(work.dark, WHITE, .22); fill(ctx, box(0, 0, 180, 380), bg);
  fill(ctx, box(14, 16, 60, 10, 5), card); fill(ctx, ell(158, 21, 8), work.bright); fill(ctx, box(14, 44, 152, 132, 12), work.bright);
  const name = graphemes(work.name), size = Math.min(34, 136 / Math.max(3, name.length) * 1.25); say(ctx, work.name, 90, 110 + size * .36, size, 'bhs', onColor(work.bright) === WHITE ? WHITE : INK);
  for (let i = 0; i < 3; i++) { fill(ctx, box(14, 190 + i * 46, 152, 38, 9), card); fill(ctx, box(24, 198 + i * 46, 22, 22, 6), mix(work.dark, WHITE, .4)); fill(ctx, box(56, 202 + i * 46, 78 - i * 14, 8, 4), mix(work.dark, WHITE, .55)); }
  fill(ctx, box(56, 344, 68, 22, 11), mix(work.dark, WHITE, .4));
}

const parts = (owner, w, h, list, extra) => ({ owner, w, h, parts: list, ...extra });
const scr = mode => ({ owner: 'quack', w: 180, h: 380, opaque: true, fonts: ['jua', 'bhs'], draw: screen(mode) });
export const ART = {
  duck: parts('quack', 400, 400, DUCK), foe: parts('quack', 100, 100, FOE),
  'scr:day': scr('day'), 'scr:night': scr('night'), 'scr:boss': scr('boss'), 'scr:snow': scr('snow'), 'scr:pick': scr('pick'),
  star: parts(null, 100, 100, [['M50 4 63 36l34 3-26 22 8 34-29-18-29 18 8-34L3 39l34-3Z', C]]), heart: parts(null, 100, 100, [['M50 92C14 66 4 46 8 28 14 6 42 6 50 28 58 6 86 6 92 28c4 18-6 38-42 64Z', C]]),
  pawn: parts(null, 100, 100, [[ell(50, 24, 19), C], ['M36 44h28c0 18 14 26 18 46 0 8-64 8-64 0 4-20 18-28 18-46Z', C]]),
  'scene:hills': { owner: null, w: 400, h: 600, opaque: true, draw: hills },
  'blank:screen': { owner: null, w: 180, h: 380, opaque: true, fonts: ['bhs'], draw: blankScreen },
  'blank:figure': { owner: null, w: 200, h: 304, parts: FIGURE, fonts: ['bhs'], draw: (ctx, o) => { if (!o.flat) say(ctx, '?', 100, 262, 130, 'bhs', '#ffffff'); } },
  letter: { owner: null, w: 400, h: 400, fonts: ['gas'], draw: letter },
};

for (const [name, s] of Object.entries(SCENES)) if (!s.clear) ART['scene:' + name] = { owner: null, w: 900, h: 900, opaque: true, draw: ctx => drawScene(ctx, name, 900, 900) }; // 사진 자리에 넣어 두는 그림
/** 작품 묶음이 자기 그림을 더한다 */
export function addArt(list) { for (const name in list) { if (ART[name]) throw new Error('이미 있는 그림: ' + name); ART[name] = list[name]; } }
/** 작품 묶음이 그림을 그릴 때 쓰는 도구 */
export const tools = { C, ell, box, stroke: S, put, fill, line, say, parts };

/** 원점에서 그림의 원래 크기로 그린다. o = {color, hue, work, flat} */
export function drawArt(ctx, name, o = {}) {
  const a = ART[name];
  for (const p of a.parts ?? []) {
    const [d, f] = Array.isArray(p) ? p : [p.d];
    if (f) fill(ctx, d, f === C ? o.color ?? '#4A2B6B' : hue(f, o.hue)); else { ctx.lineCap = 'round'; line(ctx, d, hue(p.stroke, o.hue), p.lw); }
  }
  a.draw?.(ctx, o);
}
