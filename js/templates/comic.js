// 만화 컷. 400x500 눈금을 2.7배로 그린다.
import { placeholders } from './placeholders.js';
import { packOf } from '../core/packs.js';
import { S } from './page.js';
import { INK, WHITE } from '../core/color.js';
const TOP = 'M12 12h376v88L12 152Z', MID = 'M12 164 388 112v226L12 372Z', END = 'M12 384 388 350v138H12Z';
function focus(p, cx, cy, rx, ry, color) { // 집중선
  let d = ''; for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, w = .022 + i % 3 * .012; d += `M${cx + Math.cos(a - w) * 700} ${cy + Math.sin(a - w) * 700}L${cx + Math.cos(a + w) * 700} ${cy + Math.sin(a + w) * 700}L${cx + Math.cos(a) * (rx + i % 4 * 16)} ${cy + Math.sin(a) * (ry + i % 5 * 12)}Z`; }
  p.path(d, { fill: color });
}
function crowd(p, v) { // 첫 컷의 무리: 조연이 있으면 조연, 없으면 속도선과 원
  const own = ['cast1', 'cast2', 'cast3'].filter(k => v.page.images[k]);
  if (own.length) { own.forEach((k, i) => p.image(k, { x: 20 + i * 122, y: 26 - i * 6, w: 116, h: 96, bg: '#8FD8FF' })); return; }
  if (v.work.id === 'quack') { for (const [x, y, z, c] of [[18, 52, 74, '#2F3D7A'], [100, 34, 62, '#4A2B6B'], [172, 40, 70, '#7A2B4E'], [252, 22, 66, '#2F3D7A'], [322, 12, 74, '#4A2B6B']]) p.art('foe', x, y, z, z, { color: c }); return; }
  for (let i = 0; i < 9; i++) p.rect(-10, 20 + i * 14, 130 + i * 37 % 170, 3.4, { r: 1.7, fill: WHITE });
  for (const [x, y, r, c] of [[182, 84, 26, v.work.dark], [262, 64, 34, v.work.bright], [350, 48, 24, v.work.dark]]) p.circle(x, y, r, { fill: c, stroke: INK, lw: 4 });
}
const BALLOONS = [['M26 402h164v64h-44l24 20-56-20H26Z', 40, 406, 136, 56], ['M236 20h142v50h-90l-24 16 6-16h-34Z', 241, 23, 132, 44], ['M206 296 374 284v44l-120 12-28 18 6-16-26 2Z', 212, 295, 156, 36]];
export const T = (shout, line) => ({ main: { texts: { shout }, lists: { balloons: [line] } } });
export default {
  id: 'comic', name: '만화 컷', group: 'promo', w: 1080, h: 1350, slices: 1, best: ['quack'], colorMode: 'mock', inkTouch: false, colors: ['#FFE100', '#FF5A36'],
  fonts: ['bhs', 'jua'], kinds: ['main'], layoutsFor: () => 1, startLayout: () => 0,
  copy: { quack: T('꽥!', { v: '지나갑니다' }), dko: T('모여!', { v: '여기 다 있어요' }) },
  generic: () => T(S('짠!'), { v: '말풍선을 적어 주세요', flag: 'sample' }).main,
  images: w => ({ hero: placeholders(w).hero, ...(w.images?.cast?.length || packOf(w.id)?.many ? Object.fromEntries(placeholders(w).cast.slice(0, 3).map((s, i) => ['cast' + (i + 1), s])) : {}) }),
  slots: page => [{ key: 'shout', type: 'text', label: '외침' }, { key: 'hero', type: 'image', label: '주인공' }, ...[1, 2, 3].filter(i => page.images['cast' + i]).map(i => ({ key: 'cast' + i, type: 'image', label: `조연 ${i}` })), { key: 'balloons', type: 'list', label: '말풍선', min: 1, max: 3, fields: ['v'] }],
  edge: () => ({ top: WHITE, bottom: WHITE, left: WHITE, right: WHITE }),
  draw(p, v) {
    p.rect(0, 0, 1080, 1350, { fill: WHITE });
    p.group({ scale: 2.7 }, () => {
      p.group({ clip: TOP }, () => { p.rect(0, 0, 400, 160, { fill: '#8FD8FF' }); p.halftone({ x: 0, y: 66, w: 400, h: 90 }, 7, '#0B0A1640', .3); crowd(p, v); });
      p.group({ clip: MID }, () => focus(p, 200, 250, 118, 98, INK));
      p.group({ clip: END }, () => { p.rect(0, 340, 400, 160, { fill: '#FF6B4A' }); p.halftone({ x: 0, y: 340, w: 400, h: 160 }, 7, '#0B0A1629', .3); p.image('hero', { x: 206, y: 356, w: 182, h: 168, letter: { x: 212, y: 378, w: 168, h: 102 }, bg: '#FF6B4A', frame: 'sticker' }); });
      for (const d of [TOP, MID, END]) p.path(d, { stroke: INK, lw: 6 });
      v.page.lists.balloons.forEach((_, i) => { const [d, x, y, w, h] = BALLOONS[i]; p.path(d, { fill: WHITE, stroke: INK, lw: 5 }); p.text(`balloons.${i}.v`, { x, y, w, h, size: 27, font: 'jua', align: 'center', valign: 'middle', lh: 1.08, min: .36, rot: i === 2 ? -4 : 0, over: true }); });
    });
    p.text('shout', { x: 40, y: 372, w: 1000, h: 590, size: 724, font: 'bhs', color: v.color, stroke: INK, strokeW: 37, rot: -9, skewX: -8, track: -.06, lh: .92, align: 'center', valign: 'middle', min: .1, bleed: true, over: true });
  },
};
