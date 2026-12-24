// 로고의 심볼. 도형 몇 개로 된 무늬이고, 모두 편집 화면에서 따로 고칠 수 있는 조각이다.
import { OBJECTS } from '../render/objects.js';
import { graphemes } from '../core/text.js';
import { contrast, mix, onColor } from '../core/color.js';

/** 그리는 법: (k, x, y, s, a, b) — 왼쪽 위와 크기, 주된 색과 곁들이는 색 */
export const MARKS = {
  quarters: ['네 조각', (k, x, y, s, a, b) => { const h = s * .485, g = s * .515; k.s('quarter', x, y, h, h, a, { rot: 180 }); k.s('quarter', x + g, y, h, h, b, { rot: 270 }); k.s('quarter', x, y + g, h, h, b, { rot: 90 }); k.s('quarter', x + g, y + g, h, h, a); }],
  orbit: ['궤도', (k, x, y, s, a, b) => { const r = s * .43; k.s('ellipse', x, y + s - 2 * r, 2 * r, 2 * r, null, { s: a, lw: s * .15 }); k.o(x + s * .82, y + s * .18, s * .18, b); }],
  petals: ['꽃잎', (k, x, y, s, a, b) => { for (let i = 0; i < 4; i++) k.o(x + s * (.5 + (i % 2 ? .25 : -.25)), y + s * (.5 + (i > 1 ? .25 : -.25)), s * .25, i % 3 ? b : a); }],
  steps: ['오르는 막대', (k, x, y, s, a, b) => { const w = s * .27; [[0, .42], [.365, .7], [.73, 1]].forEach(([p, h], i) => k.s('slant', x + s * p, y + s * (1 - h), w, s * h, i === 2 ? b : a)); }],
  sprout: ['새싹', (k, x, y, s, a, b) => { k.s('drop', x + s * .02, y + s * .06, s * .42, s * .56, a, { rot: -48 }); k.s('drop', x + s * .56, y - s * .02, s * .42, s * .6, b, { rot: 48 }); k.r(x + s * .455, y + s * .46, s * .09, s * .54, a, { r: s * .04 }); }],
  peaks: ['산', (k, x, y, s, a, b) => { k.s('tri', x + s * .36, y + s * .3, s * .64, s * .56, b); k.s('tri', x, y + s * .1, s * .74, s * .76, a); }],
  target: ['과녁', (k, x, y, s, a, b) => { k.s('ellipse', x, y, s, s, null, { s: a, lw: s * .13 }); k.s('ellipse', x + s * .22, y + s * .22, s * .56, s * .56, null, { s: a, lw: s * .11 }); k.o(x + s / 2, y + s / 2, s * .1, b); }],
  arrows: ['앞으로', (k, x, y, s, a, b) => { k.s('chevron', x, y + s * .14, s * .58, s * .72, a); k.s('chevron', x + s * .42, y + s * .14, s * .58, s * .72, b); }],
  layers: ['겹친 판', (k, x, y, s, a, b) => { k.s('diamond', x + s * .06, y + s * .36, s * .88, s * .54, b); k.s('diamond', x + s * .06, y + s * .1, s * .88, s * .54, a); }],
  sparkle: ['반짝임', (k, x, y, s, a, b) => { k.s('spark', x, y + s * .14, s * .84, s * .86, a); k.s('spark', x + s * .64, y, s * .36, s * .36, b); }],
  pin: ['여기', (k, x, y, s, a, b) => { k.s('drop', x + s * .13, y, s * .74, s, a, { rot: 180 }); k.o(x + s / 2, y + s * .36, s * .15, b); }],
  talk: ['이야기', (k, x, y, s, a, b) => { k.s('bubble', x, y + s * .06, s, s * .9, a); for (const i of [-1, 0, 1]) k.o(x + s * (.5 + i * .24), y + s * .41, s * .075, b); }],
  play: ['재생', (k, x, y, s, a, b) => { k.r(x, y, s, s, a, { r: s * .24 }); k.s('tri', x + s * .32, y + s * .28, s * .44, s * .44, b, { rot: 90 }); }],
  cube: ['상자', (k, x, y, s, a, b) => { k.s('hexa', x + s * .02, y + s * .07, s * .96, s * .86, a, { rot: 90 }); k.s('diamond', x + s * .24, y + s * .26, s * .52, s * .48, b); }],
  guard: ['방패', (k, x, y, s, a, b) => { k.s('shield', x + s * .08, y, s * .84, s, a); k.s('star', x + s * .28, y + s * .23, s * .44, s * .42, b); }],
  sunrise: ['해돋이', (k, x, y, s, a, b) => { k.s('half', x, y + s * .14, s, s * .48, b); for (const [i, h] of [.1, .07, .04].entries()) k.r(x + s * (.02 + i * .09), y + s * (.67 + i * .125), s * (.96 - i * .18), s * h, a, { r: s * h / 2 }); }],
  love: ['마음', (k, x, y, s, a, b) => { k.s('heart', x, y + s * .06, s, s * .9, a); k.o(x + s * .28, y + s * .33, s * .1, b); }],
  bloom: ['꽃', (k, x, y, s, a, b) => { k.s('flower', x, y, s, s, a); k.o(x + s / 2, y + s / 2, s * .17, b); }],
};
/** 로고에 쓸 만한 그림. 앞에 있는 것부터 보인다 */
export const PICTURES = Object.keys(OBJECTS).filter(n => !['tape', 'here', 'seal'].includes(n));

const LATIN = /^[A-Za-z0-9]/;
/** 이름의 첫 글자. 영문 낱말이 둘 이상이면 두 글자 */
export function initials(name) {
  const words = name.trim().split(/\s+/).filter(Boolean); if (!words.length) return '';
  const one = graphemes(words[0])[0], two = words[1] && graphemes(words[1])[0];
  return LATIN.test(one) ? (one + (two && LATIN.test(two) ? two : '')).toUpperCase() : one;
}
/**
 * 심볼을 (cx, cy)에 크기 s로 그린다. v: 로고의 값. on: 색을 칠한 판 위면 그 색
 */
export function drawMark(k, v, cx, cy, s, on = null) {
  const { kind, id } = v.mark, { c } = k, x = cx - s / 2, y = cy - s / 2;
  const a = on ? onColor(on) : c.a, near = on ?? c.paper, b = contrast(c.b, near) >= 1.5 && contrast(c.b, a) >= 1.3 ? c.b : mix(a, near, .42);
  if (kind === 'shape' && MARKS[id]) MARKS[id][1](k, x, y, s, a, b);
  else if (kind === 'object' && OBJECTS[id]) k.i(id, cx, cy, s, on ? (contrast(c.b, on) >= 1.5 ? c.b : a) : c.a);
  else if (kind === 'photo' && v.mark.src) { const { src, w = 1, h = 1 } = v.mark, r = s / Math.max(w, h); k.img(src, cx - w * r / 2, cy - h * r / 2, w * r, h * r); } // 비율대로 네모 안에
  else if (kind === 'letter') {
    const f = v.font ?? 'bhs', put = (col, n) => k.big(v.init, cx - n / 2, cy - n / 2, n, n, { f, w: 900, c: col, al: 'center', va: 'm', lh: 1, n: true });
    if (on) put(a, s); else { k.s('slant', cx - s * .42, y, s * .84, s, c.a); put(onColor(c.a), s * .56); }
  }
}
