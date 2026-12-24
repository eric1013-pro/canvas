export const INK = '#0B0A16', WHITE = '#FFFFFF', BLUE = '#1F75FF';

export const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
export const lum = hex => {
  const [r, g, b] = rgb(hex).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b;
};
/** 명암 차이 1~21 */
export const contrast = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + .05) / (lo + .05); };
/** 두 색을 섞는다. t=0이면 a, 1이면 b */
export const mix = (a, b, t) => { const q = rgb(b); return '#' + rgb(a).map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('').toUpperCase(); };

/** 조각에 바로 고를 수 있는 색 */
export const PALETTE = [INK, WHITE, '#8A8893', BLUE, '#7A4DFF', '#FF9EB5', '#FF4A28', '#FFC92B', '#18794D'];
/** 색 위에 올릴 글자색. 흰 글자가 충분히 보이면(3.5:1) 흰색 */
export const onColor = bg => contrast(bg, WHITE) >= 3.5 ? WHITE : INK;
/** 판 위에 새로 놓을 도형의 색. 판에 묻히면 다른 색 */
export const fillOn = (color, bg) => [color, '#FFC92B', BLUE, WHITE].find(c => contrast(c, bg) >= 1.5);
/** 색 옆에 놓을 판의 색. 먹색이 묻히면 흰색 */
export const plateFor = color => contrast(color, INK) < 2 ? WHITE : INK;

export function startColor(tpl, work) {
  if (tpl.colorMode !== 'work') return tpl.colors[0] ?? null;
  return tpl.inkTouch && contrast(work.dark, INK) < 3 ? work.bright : work.dark;
}
export function swatches(tpl, work) {
  if (tpl.colorMode === 'none') return [];
  return tpl.colorMode === 'pen' ? tpl.colors.slice(0, 4) : [work.dark, work.bright, ...tpl.colors.slice(0, 2)];
}
