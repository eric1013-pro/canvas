// 색 조합. 사람 눈에 고르게 느껴지는 색 공간(OKLCH: 밝기, 진하기, 색상)에서 고른다.
import { contrast, rgb } from './color.js';

const RAD = Math.PI / 180, line = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, bend = v => v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055;
const labOf = ([r, g, b]) => { [r, g, b] = [r, g, b].map(line); const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b); return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; };
const rgbOf = ([L, a, b]) => { const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map(bend); };
export const oklch = hex => { const [L, a, b] = labOf(rgb(hex)); return [L, Math.hypot(a, b), (Math.atan2(b, a) / RAD + 360) % 360]; };
/** 화면에 낼 수 없는 색이면 진하기를 줄인다 */
export function hexOf([L, C, h]) {
  const at = c => rgbOf([L, c * Math.cos(h * RAD), c * Math.sin(h * RAD)]), fits = v => v.every(x => x > -.0015 && x < 1.0015); let c = C, v = at(c);
  if (!fits(v)) { let lo = 0, hi = C; for (let i = 0; i < 18; i++) { c = (lo + hi) / 2; if (fits(at(c))) lo = c; else hi = c; } v = at(lo); }
  return '#' + v.map(x => Math.round(Math.max(0, Math.min(1, x)) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
}
/** 두 색이 얼마나 달라 보이는지. .02면 겨우, .1이면 뚜렷이 */
export const apart = (a, b) => { const [x, y] = [a, b].map(c => labOf(rgb(c))); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
/** 글자색과 바탕색: good 잘 읽힘, large 큰 글자만, bad 읽기 어려움 */
export const readable = (ink, bg) => { const c = contrast(ink, bg); return c >= 4.5 ? 'good' : c >= 3 ? 'large' : 'bad'; };
/** 아무 색이나 하나. 너무 어둡거나 탁한 색은 나오지 않는다 */
export const anyColor = (r = Math.random) => hexOf([.5 + r() * .28, .13 + r() * .1, r() * 360]);
/** 적은 색 번호. 알아볼 수 없으면 null */
export function hexIn(text) { const s = String(text).trim().replace(/^#/, ''); return /^[0-9a-f]{6}$/i.test(s) ? '#' + s.toUpperCase() : /^[0-9a-f]{3}$/i.test(s) ? '#' + [...s].map(c => c + c).join('').toUpperCase() : null; }

/** [이름표, 이름, 색상을 얼마나 돌리는지, 회색에서 시작할 때 곁들일 색상] */
export const SCHEMES = [['near', '이웃한 색', 42, 250], ['far', '마주 보는 색', 180, 45], ['split', '비스듬한 색', 150, 150], ['three', '세 갈래 색', -120, 330], ['warm', '노랑 곁들이기', null, 90], ['one', '한 가지 색', 0, 20]];
/** [이름표, 이름, 진하기 곱, 밝기를 끌어당길 곳, 당기는 힘] */
export const MOODS = [['asis', '그대로', 1, 0, 0], ['vivid', '생생하게', 1.35, .64, .35], ['soft', '부드럽게', .62, .82, .75], ['calm', '차분하게', .45, .56, .6], ['deep', '진하게', .95, .38, .8]];
/** 색 하나에서 나온 조합들. 밝은 바탕과 어두운 바탕으로 한 번씩. { id, name, dark, bg 바탕, soft 연한 바탕, a 주된 색, b 곁들이는 색, ink 글자 } */
export function schemes(base, mood = 'asis') {
  const [, , times, to, pull] = MOODS.find(m => m[0] === mood) ?? MOODS[0], [L0, C0, h] = oklch(base), gray = C0 < .03, L = L0 + (to - L0) * pull, C = gray ? C0 : Math.max(C0 * times, .03);
  const one = (id, name, spin, spare, dark) => {
    const tint = gray ? 0 : 1, bg = hexOf(dark ? [.19, .028 * tint, h] : [.985, .007 * tint, h]), soft = hexOf(dark ? [.27, .035 * tint, h] : [.94, .028 * tint, h]), ink = hexOf(dark ? [.97, .008 * tint, h] : [.21, .03 * tint, h]);
    let l = L; const far = () => contrast(hexOf([l, C, h]), bg); while (far() < (dark ? 2.2 : 1.5) && (dark ? l < .98 : l > .02)) l += dark ? .02 : -.02; // 바탕에 묻히지 않게
    const a = l === L0 && C === C0 ? base : hexOf([l, C, h]), cool = spin === null && !gray && Math.abs(h - 88) < 40, hue = gray ? spare : cool ? 245 : spin === null ? 88 : (h + spin + 360) % 360, c = gray ? .15 : id === 'one' ? C * .75 : Math.max(C, mood === 'soft' || mood === 'calm' ? .05 : .11);
    const want = id === 'warm' ? cool ? .55 : .85 : !gray && id !== 'one' && hue > 62 && hue < 122 ? .84 : id === 'one' || gray ? (l > .62 ? l - .3 : l + .3) : l > .72 ? .5 : l < .42 ? .74 : l > .56 ? l - .02 : l + .14;
    // 노랑은 어두우면 탁해지니 밝게 둔다. 주된 색과 뚜렷이 다르고 바탕에 묻히지 않는 밝기 가운데 바라는 밝기에 가장 가까운 것
    const tries = Array.from({ length: 41 }, (_, i) => .14 + i * .02).sort((x, y) => Math.abs(x - want) - Math.abs(y - want)).map(m => hexOf([m, c, hue])), b = tries.find(x => apart(a, x) >= .14 && contrast(x, bg) >= (dark ? 1.8 : 1.3)) ?? tries.reduce((x, y) => apart(a, y) > apart(a, x) ? y : x);
    return { id: id + (dark ? '-dark' : ''), name: cool ? '파랑 곁들이기' : name, dark, bg, soft, a, b, ink };
  };
  return [false, true].flatMap(dark => SCHEMES.map(([id, name, spin, spare]) => one(id, name, spin, spare, dark)));
}
/** 그림의 점들에서 눈에 띄는 색을 n개까지. 넓고 진한 색이 앞에 온다 */
export function colorsOf(data, n = 6) {
  const cells = new Map(); let all = 0;
  for (let i = 0; i < data.length; i += 4) { if (data[i + 3] < 128) continue; all++; const key = data[i] >> 4 << 8 | data[i + 1] >> 4 << 4 | data[i + 2] >> 4, c = cells.get(key) ?? cells.set(key, [0, 0, 0, 0]).get(key); c[0]++; for (const k of [0, 1, 2]) c[k + 1] += data[i + k]; }
  const list = [...cells.values()].map(([count, ...sum]) => { const hex = '#' + sum.map(v => Math.round(v / count).toString(16).padStart(2, '0')).join('').toUpperCase(); return { hex, count, C: oklch(hex)[1] }; }).filter(c => c.count > all * .004).map(c => ({ ...c, score: Math.sqrt(c.count / all) * (.25 + c.C * 5) })).sort((a, b) => b.score - a.score), out = [];
  for (const near of [.14, .08]) for (const c of list) if (out.length < n && !out.includes(c.hex) && out.every(o => apart(o, c.hex) > near)) out.push(c.hex);
  return out;
}
