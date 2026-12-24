// 도형과 스티커. 모두 100×100 칸에 직접 그린 모양이고, 놓을 때 조각의 크기에 맞춰 늘린다.
import { SLOPE, poly, random } from '../core/shape.js';
import { OBJECTS } from './objects.js';

const r1 = n => Math.round(n * 10) / 10;
/** 상자에 꽉 차는 별과 다각형. inner가 1보다 작으면 별 */
function spikes(n, inner = 1, from = -90) {
  const count = inner < 1 ? n * 2 : n, pts = Array.from({ length: count }, (_, i) => { const a = (from + 360 / count * i) * Math.PI / 180, r = inner < 1 && i % 2 ? inner : 1; return [Math.cos(a) * r, Math.sin(a) * r]; });
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
  return poly(pts.map(([x, y]) => [r1((x - x0) / w * 100), r1((y - y0) / h * 100)]));
}
const disc = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`, slope = SLOPE * 100;
const STAR = spikes(5, .45), BURST = spikes(14, .8), HEART = 'M50 98C18 74 0 54 0 29C0 11 13 1 27 1C38 1 46 8 50 17C54 8 62 1 73 1C87 1 100 11 100 29C100 54 82 74 50 98Z';

/** { 이름, 모양, 처음 비율 } — rect만은 모서리를 둥글게 할 수 있어서 따로 그린다 */
export const SHAPES = {
  rect: { name: '네모', d: 'M0 0H100V100H0Z' },
  ellipse: { name: '동그라미', d: disc(50, 50, 50) },
  slant: { name: '기운 판', d: poly([[0, r1(slope)], [100, 0], [100, r1(100 - slope)], [0, 100]]) },
  tri: { name: '세모', d: 'M50 0L100 100H0Z' },
  rtri: { name: '직각 세모', d: 'M0 0L100 100H0Z' },
  diamond: { name: '마름모', d: 'M50 0L100 50L50 100L0 50Z' },
  penta: { name: '오각형', d: spikes(5) },
  hexa: { name: '육각형', d: 'M25 0H75L100 50L75 100H25L0 50Z' },
  star: { name: '별', d: STAR },
  burst: { name: '번쩍', d: BURST },
  heart: { name: '하트', d: HEART },
  bubble: { name: '말풍선', d: 'M12 0H88A12 14 0 0 1 100 14V64A12 14 0 0 1 88 78H46L22 100V78H12A12 14 0 0 1 0 64V14A12 14 0 0 1 12 0Z' },
  oval: { name: '둥근 말풍선', d: 'M50 0C78 0 100 18 100 41C100 64 78 82 50 82C45 82 40 81 36 80L12 100L18 72C7 65 0 54 0 41C0 18 22 0 50 0Z' },
  arrow: { name: '화살표', d: 'M0 32H56V4L100 50L56 96V68H0Z' },
  half: { name: '반원', ratio: 2, d: 'M0 100A50 100 0 0 1 100 100Z' },
  plus: { name: '더하기', d: 'M34 0H66V34H100V66H66V100H34V66H0V34H34Z' },
  drop: { name: '물방울', d: 'M50 0C68 28 90 44 90 66C90 86 72 100 50 100C28 100 10 86 10 66C10 44 32 28 50 0Z' },
  cloud: { name: '구름', d: 'M24 92C10 92 0 82 0 68C0 56 8 47 19 45C18 24 32 8 51 8C67 8 79 18 83 33C94 36 100 47 100 60C100 78 88 92 72 92Z' },
  octa: { name: '팔각형', d: 'M29.3 0H70.7L100 29.3V70.7L70.7 100H29.3L0 70.7V29.3Z' },
  ring: { name: '고리', d: disc(50, 50, 50) + 'M22 50a28 28 0 1 1 56 0a28 28 0 1 1 -56 0Z' },
  quarter: { name: '사분원', d: 'M0 0A100 100 0 0 1 100 100H0Z' },
  spark: { name: '반짝임', d: 'M50 0C54 34 66 46 100 50C66 54 54 66 50 100C46 66 34 54 0 50C34 46 46 34 50 0Z' },
  flower: { name: '꽃 모양', d: 'M50 12C60 -6 88 2 84 24C104 22 106 52 88 56C102 72 80 94 64 82C60 104 32 102 32 84C12 94 -4 70 12 56C-6 48 0 20 20 24C16 4 40 -6 50 12Z' },
  blob: { name: '물방울 얼룩', d: 'M54 2C78 -4 100 16 98 42C97 58 104 78 86 90C68 104 48 92 32 96C12 100 -2 82 2 60C4 44 -2 28 14 16C28 4 38 6 54 2Z' },
  stairs: { name: '계단', d: 'M0 100V75H25V50H50V25H75V0H100V100Z' },
  chevron: { name: '꺾쇠', d: 'M0 0H60L100 50L60 100H0L40 50Z' },
  shield: { name: '방패 모양', d: 'M50 0L100 14V48C100 76 80 92 50 100C20 92 0 76 0 48V14Z' },
};
const f2 = n => Math.round(n * 100) / 100, end = (r, ...max) => Math.max(0, Math.min(r, ...max));
/** 모서리나 끝의 크기(r)를 그대로 지키는 모양. 상자를 늘려도 장식이 찌그러지지 않는다. 가운데가 원점 */
export const CUTS = {
  cut(w, h, r) { r = end(r, w / 2, h / 2); return poly([[r - w / 2, -h / 2], [w / 2 - r, -h / 2], [w / 2, r - h / 2], [w / 2, h / 2 - r], [w / 2 - r, h / 2], [r - w / 2, h / 2], [-w / 2, h / 2 - r], [-w / 2, r - h / 2]]); },
  scoop(w, h, r) { r = end(r, w / 2, h / 2); const x = w / 2, y = h / 2; return `M${r - x} ${-y}H${x - r}A${r} ${r} 0 0 0 ${x} ${r - y}V${y - r}A${r} ${r} 0 0 0 ${x - r} ${y}H${r - x}A${r} ${r} 0 0 0 ${-x} ${y - r}V${r - y}A${r} ${r} 0 0 0 ${r - x} ${-y}Z`; },
  ticket(w, h, r) { r = end(r, w / 4, h / 2); const x = w / 2, y = h / 2; return `M${-x} ${-y}H${x}V${-r}A${r} ${r} 0 0 0 ${x} ${r}V${y}H${-x}V${r}A${r} ${r} 0 0 0 ${-x} ${-r}Z`; },
  stamp(w, h, r) { r = Math.max(2, r); const nx = Math.max(2, Math.round(w / r / 3)), ny = Math.max(2, Math.round(h / r / 3)), side = (n, len, ux, uy) => { const g = len / n, k = Math.min(r, g * .36), a = g / 2 - k; return Array.from({ length: n }, () => `l${f2(ux * a)} ${f2(uy * a)}a${f2(k)} ${f2(k)} 0 0 0 ${f2(ux * 2 * k)} ${f2(uy * 2 * k)}l${f2(ux * a)} ${f2(uy * a)}`).join(''); }; return `M${-w / 2} ${-h / 2}${side(nx, w, 1, 0)}${side(ny, h, 0, 1)}${side(nx, w, -1, 0)}${side(ny, h, 0, -1)}Z`; },
  receipt(w, h, r) { r = Math.max(2, end(r, h / 4)); const n = Math.max(3, Math.round(w / r / 2)), g = w / n, pts = []; for (let i = 0; i <= n * 2; i++) pts.push([f2(-w / 2 + i * g / 2), f2(-h / 2 + (i % 2 ? 0 : r))]); for (let i = n * 2; i >= 0; i--) pts.push([f2(-w / 2 + i * g / 2), f2(h / 2 - (i % 2 ? 0 : r))]); return poly(pts); },
  arch(w, h) { const t = Math.min(w / 2, h); return `M${-w / 2} ${h / 2}V${t - h / 2}A${w / 2} ${t} 0 0 1 ${w / 2} ${t - h / 2}V${h / 2}Z`; },
  gothic(w, h) { const t = Math.min(w * .866, h * .8); return `M${-w / 2} ${h / 2}V${t - h / 2}C${-w / 2} ${t * .45 - h / 2} ${-w * .22} ${t * .14 - h / 2} 0 ${-h / 2}C${w * .22} ${t * .14 - h / 2} ${w / 2} ${t * .45 - h / 2} ${w / 2} ${t - h / 2}V${h / 2}Z`; },
  ribbon(w, h, r) { r = end(r, w / 4); return poly([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2 - r, 0], [w / 2, h / 2], [-w / 2, h / 2], [r - w / 2, 0]]); },
  arrowbox(w, h, r) { r = end(r, w / 2); return poly([[-w / 2, -h / 2], [w / 2 - r, -h / 2], [w / 2, 0], [w / 2 - r, h / 2], [-w / 2, h / 2]]); },
  torn(w, h, r) { r = Math.max(1, end(r, h / 4)); const R = random(31), n = Math.max(6, Math.round(w / r / 1.1)), top = [], low = []; for (let i = 0; i <= n; i++) { top.push([f2(-w / 2 + i * w / n), f2(-h / 2 + R(0, r))]); low.unshift([f2(-w / 2 + i * w / n), f2(h / 2 - R(0, r))]); } return poly([...top, ...low]); },
  brush(w, h, r) { r = Math.max(1, end(r, w / 6)); const R = random(17), n = 9, right = [], left = []; for (let i = 0; i <= n; i++) { const y = f2(-h / 2 + i * h / n); right.push([f2(w / 2 - R(0, r) * (i % 2 ? 1 : .4)), y]); left.unshift([f2(-w / 2 + R(0, r) * (i % 2 ? .3 : .8)), y]); } return poly([...right, ...left]); },
  wavy(w, h, r) { r = Math.max(1, end(r, h / 4)); const n = Math.max(2, Math.round(w / r / 5)), g = w / n; let d = `M${-w / 2} ${r - h / 2}`; for (let i = 0; i < n; i++) d += `q${f2(g / 4)} ${f2(-r * 2)} ${f2(g / 2)} 0t${f2(g / 2)} 0`; d += `V${h / 2 - r}`; for (let i = 0; i < n; i++) d += `q${f2(-g / 4)} ${f2(r * 2)} ${f2(-g / 2)} 0t${f2(-g / 2)} 0`; return d + 'Z'; },
};
/** 고를 때 보이는 이름과 처음 끝 크기 */
export const CUT_NAMES = { cut: '모서리 자른 판', scoop: '오목한 판', ticket: '표', stamp: '우표', receipt: '영수증', arch: '아치', gothic: '뾰족 아치', ribbon: '띠', arrowbox: '안내판', torn: '찢은 종이', brush: '붓 자국', wavy: '물결 판' };

const SMILE = [['k', disc(39, 50, 4.5) + disc(61, 50, 4.5)], ['k', 'M40 60Q50 73 60 60Q50 65 40 60Z']];
const CHECK = 'M24 52L34 42L45 53L67 30L77 40L45 73Z', CROSS = 'M30 22L50 42L70 22L78 30L58 50L78 70L70 78L50 58L30 78L22 70L42 50L22 30Z';
/** parts: [색, 모양] 또는 [색, { t: 글, size, y }]. 색은 c 고른 색, d 조금 어두운 색, o 고른 색 위에서 잘 보이는 색, l 흰색, k 먹색 */
export const STICKERS = {
  star: { name: '별', parts: [['c', STAR], ...SMILE] },
  heart: { name: '하트', parts: [['c', HEART], ['l', 'M16 30C16 21 21 16 28 16C31 16 31 21 28 22C24 23 22 26 22 31C22 35 16 35 16 30Z']] },
  bolt: { name: '번개', parts: [['c', 'M58 0L14 56H43L34 100L86 40H55L70 0Z']] },
  fire: { name: '불꽃', parts: [['c', 'M52 0C58 20 86 32 86 64C86 85 70 100 50 100C30 100 14 85 14 64C14 48 26 40 30 24C38 30 41 37 43 44C51 34 55 18 52 0Z'], ['l', 'M50 94C39 94 31 86 31 75C31 63 44 58 50 46C56 58 69 63 69 75C69 86 61 94 50 94Z']] },
  spark: { name: '반짝', parts: [['c', 'M50 0C54 34 66 46 100 50C66 54 54 66 50 100C46 66 34 54 0 50C34 46 46 34 50 0Z']] },
  crown: { name: '왕관', parts: [['c', 'M6 26L29 50L50 14L71 50L94 26L87 84H13Z'], ['c', disc(6, 22, 6) + disc(50, 10, 7) + disc(94, 22, 6)], ['d', 'M14 72H86L84 88H16Z']] },
  trophy: { name: '트로피', parts: [['d', 'M4 14H96V28C96 44 84 54 70 54H30C16 54 4 44 4 28ZM14 24V28C14 37 20 43 28 44V24ZM86 24H72V44C80 43 86 37 86 28Z'], ['c', 'M24 4H76V38C76 53 65 63 50 63C35 63 24 53 24 38Z'], ['c', 'M43 60H57V80H43Z'], ['k', 'M26 80H74V96H26Z']] },
  gift: { name: '선물', parts: [['c', 'M10 42H90V98H10Z'], ['d', 'M3 24H97V44H3Z'], ['l', 'M42 24H58V98H42Z'], ['k', 'M50 24C28 26 20 2 36 2C46 2 50 14 50 24C50 14 54 2 64 2C80 2 72 26 50 24Z']] },
  bell: { name: '종', parts: [['k', 'M36 82H64C64 92 58 99 50 99C42 99 36 92 36 82Z'], ['c', 'M50 3C68 3 80 16 80 34V58L92 78V84H8V78L20 58V34C20 16 32 3 50 3Z']] },
  horn: { name: '확성기', parts: [['k', 'M24 66H42L48 96H32Z'], ['d', 'M4 34H30V66H4Z'], ['c', 'M28 34L84 6V94L28 66Z'], ['k', 'M88 40H98V60H88Z']] },
  check: { name: '확인', parts: [['c', disc(50, 50, 49)], ['o', CHECK]] },
  cross: { name: '아니요', parts: [['c', disc(50, 50, 49)], ['o', CROSS]] },
  ask: { name: '물음표', parts: [['c', disc(50, 50, 49)], ['o', 'M30 24H70V56H57V66H43V46H57V37H43V44H30Z'], ['o', 'M43 71H57V84H43Z']] },
  alert: { name: '느낌표', parts: [['c', 'M50 3C54 3 57 5 59 9L97 84C100 91 97 97 90 97H10C3 97 0 91 3 84L41 9C43 5 46 3 50 3Z'], ['k', 'M43 32H57L55 66H45Z'], ['k', disc(50, 79, 7)]] },
  fresh: { name: '새것', parts: [['c', BURST], ['o', { t: 'NEW', size: 27 }]] },
  hot: { name: '인기', parts: [['c', 'M0 32L100 7V68L0 93Z'], ['o', { t: 'HOT', size: 36, skew: -14 }]] },
  sale: { name: '할인표', parts: [['c', 'M0 50L26 18H100V82H26Z'], ['l', disc(20, 50, 5)], ['o', { t: 'SALE', size: 25, x: 62 }]] },
  free: { name: '무료', parts: [['c', disc(50, 50, 49)], ['o', { t: '무료', size: 37 }]] },
  day: { name: '달력', parts: [['c', 'M5 12H95V97H5Z'], ['l', 'M13 36H87V89H13Z'], ['k', 'M24 3H34V22H24ZM66 3H76V22H66Z'], ['d', 'M22 46H36V58H22ZM43 46H57V58H43ZM64 46H78V58H64ZM22 67H36V79H22ZM43 67H57V79H43Z']] },
  clock: { name: '시계', parts: [['c', disc(50, 50, 49)], ['l', disc(50, 50, 37)], ['k', 'M46 22H54V47L73 60L68 67L46 53Z']] },
  pin: { name: '위치', parts: [['c', 'M50 100C32 72 13 58 13 37C13 16 29 1 50 1C71 1 87 16 87 37C87 58 68 72 50 100Z'], ['l', disc(50, 37, 15)]] },
  camera: { name: '카메라', parts: [['c', 'M4 24H30L37 11H63L70 24H96V88H4Z'], ['l', disc(50, 55, 24)], ['k', disc(50, 55, 16)]] },
  note: { name: '음표', parts: [['c', 'M34 16L88 3V72C88 80 81 86 72 86C63 86 57 81 57 74C57 67 64 61 73 61C75 61 76 61 77 62V28L45 36V84C45 92 38 98 29 98C20 98 14 93 14 86C14 79 21 73 30 73C32 73 33 73 34 74Z']] },
  pad: { name: '게임기', parts: [['c', 'M24 20H76C91 20 100 33 100 52C100 72 95 84 84 84C74 84 72 70 64 70H36C28 70 26 84 16 84C5 84 0 72 0 52C0 33 9 20 24 20Z'], ['l', 'M24 32H32V40H40V48H32V56H24V48H16V40H24Z'], ['l', disc(68, 50, 5.5) + disc(80, 38, 5.5)]] },
  coin: { name: '동전', parts: [['d', disc(50, 50, 49)], ['c', disc(50, 50, 40)], ['l', 'M50 24L58 41L76 43L63 56L66 74L50 65L34 74L37 56L24 43L42 41Z']] },
  here: { name: '여기', parts: [['c', 'M6 8C48 2 80 24 80 60H98L70 96L42 60H60C60 40 40 26 8 28Z']] },
  tape: { name: '테이프', parts: [['c', 'M0 40L4 36L0 32L100 24L96 30L100 36L96 42L100 60L0 70L4 62L0 56L4 48Z']] },
  wave: { name: '물결', parts: [['c', 'M0 56C12 34 24 34 36 50C46 64 54 64 64 50C76 34 88 34 100 56L92 66C82 50 78 50 70 60C56 78 42 78 30 60C22 50 18 50 8 66Z']] },
  ...OBJECTS,
};
