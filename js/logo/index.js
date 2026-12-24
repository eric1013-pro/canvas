// 로고 만들기의 값과 구성. 로고도 디자인처럼 조각으로 놓이므로 편집, 저장, 보관이 모두 같은 길로 간다.
import { FORMS } from './forms.js';
import { MARKS, initials } from './marks.js';
import { graphemes } from '../core/text.js';
import { boxOf, union } from '../core/layers.js';
import { INK, WHITE, contrast, mix } from '../core/color.js';

export { MARKS, PICTURES, initials } from './marks.js';
/** 로고의 색 묶음: 이름, 주된 색, 곁들이는 색, 글자색 */
export const PALS = [['파랑과 노랑', '#1F75FF', '#FFC92B', INK], ['주황과 남색', '#FF5A1F', '#22255C', '#22255C'], ['초록과 노랑', '#12805C', '#F2B705', '#0E2B22'], ['보라와 분홍', '#6C3BFF', '#FF7AC6', '#1D1040'], ['빨강과 먹색', '#E0202B', '#2B2730', '#1A171C'], ['분홍과 파랑', '#FF4F8B', '#3B2BFF', '#1C1650'],
  ['남색과 황금', '#16255C', '#E8A33D', '#16255C'], ['청록과 산호', '#00897B', '#FF6F59', '#0C2F2C'], ['갈색과 크림', '#7A4A2B', '#E9B872', '#33200F'], ['하늘과 남색', '#1B8FD6', '#0F2B5B', '#0F2B5B'], ['금빛', '#A87B2D', '#D9BC7A', '#23201A'], ['흑백', INK, '#8A8893', INK]];
export const NIGHT = '#14131F';

/** 그릴 때 쓰는 색: 글자 ink, 주된 색 a(글자에 칠할 때는 t), 곁들이는 색 b, 작은 글 soft. dark: 어두운 바탕에 올릴 때 */
export function logoColors([n, a, b, ink], dark = false) {
  const paper = dark ? NIGHT : WHITE, seen = (c, to, least = 1.9) => { for (let t = 0; t < .8; t += .1) if (contrast(mix(c, to, t), paper) >= least) return mix(c, to, t); return to; };
  const text = dark ? WHITE : contrast(ink, paper) >= 4.5 ? ink : INK;
  return { n, dark, paper, ink: text, a: seen(a, text), t: seen(a, text, 3.4), b: contrast(b, paper) >= 1.25 ? b : mix(b, text, .3), soft: mix(text, paper, .3) };
}
export const MAX_NAME = 24, MAX_SUB = 30;
const tidy = (s, n) => graphemes(String(s ?? '').replace(/\s+/g, ' ').trim()).slice(0, n).join('').trim();
/** 화면에서 고른 값을 그릴 수 있는 값으로. 심볼은 { kind: shape, object, letter, photo, none, id, src } */
export function logoValue({ name, sub = '', mark, font = null, init = '' }) {
  const v = { name: tidy(name, MAX_NAME), sub: tidy(sub, MAX_SUB), font, mark: mark ?? { kind: 'shape', id: 'quarters' } };
  return { ...v, init: tidy(init, 3) || initials(v.name) };
}
/** 그려진 것을 판에 크게 채우고 가운데로 */
function fill(k) {
  const page = k.pages.at(-1), { w, h } = k.size, b = union(page.layers.map(boxOf)), s = Math.min(w * .9 / (b.r - b.l), h * .86 / (b.b - b.t)), fix = n => Math.round(n * 100) / 100;
  for (const l of page.layers) { l.x = fix(w / 2 + (l.x - (b.l + b.r) / 2) * s); l.y = fix(h / 2 + (l.y - (b.t + b.b) / 2) * s); for (const n of ['w', 'h', 'size', 'lw', 'r']) if (l[n]) l[n] = fix(l[n] * s); }
}
export const SIZES = { wide: { w: 1600, h: 800 }, square: { w: 1080, h: 1080 } };
/** 구성 하나를 디자인처럼. 색 묶음은 [밝은 바탕, 어두운 바탕] */
export function logoDesign(id, value, pal = PALS[0]) {
  const [key, name, size, marked, draw] = FORMS.find(f => f[0] === id);
  return { id: 'logo-' + key, key, name, marked, ...SIZES[size], size, pal: [logoColors(pal), logoColors(pal, true)], start: 0, draw: k => { k.page(k.c.paper); draw(k, value); if (k.pages.at(-1).layers.length) fill(k); } };
}
/** 고를 수 있는 구성. 심볼을 안 쓰면 글자 로고만 */
export const formsFor = v => FORMS.filter(f => !f[3] || v.mark.kind !== 'none').map(f => f[0]);
/** 이름마다 다른 심볼로 시작하게: 같은 이름이면 늘 같다 */
export function firstMark(name) { const all = Object.keys(MARKS); return all[[...name].reduce((n, g) => (n * 31 + g.codePointAt(0)) % 9973, 7) % all.length]; }
