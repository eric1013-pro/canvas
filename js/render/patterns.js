// 무늬: 네모를 채우는 되풀이 그림. cell은 한 칸의 크기.
import { path2d } from './art.js';
import { random, roundRect } from '../core/shape.js';

const TAU = Math.PI * 2;
/** 칸을 돌며 fn(왼쪽, 위, 가로 번호, 세로 번호). 끝에 반 칸이 남지 않게 가운데를 맞춘다. 아무리 작은 칸도 4만 개까지만 */
function cells(w, h, s, fn, ratio = 1) {
  s = Math.max(s, Math.sqrt(w * h / ratio / 4e4));
  const t = s * ratio, nx = Math.ceil(w / s) + 2, ny = Math.ceil(h / t) + 2, x0 = (w - nx * s) / 2, y0 = (h - ny * t) / 2;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) fn(x0 + i * s, y0 + j * t, i, j, s);
}
const dot = (c, x, y, r) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); };
/** 채우는 무늬는 길만 만들고, 선 무늬는 lw를 돌려준다 */
const DRAW = {
  dots: (c, w, h, s) => cells(w, h, s, (x, y, i, j, s) => dot(c, x + s / 2, y + s / 2, s * .16)),
  polka: (c, w, h, s) => cells(w, h, s, (x, y, i, j, s) => dot(c, x + s / 2 + (j % 2 ? s / 2 : 0), y + s / 2, s * .27)),
  half: (c, w, h, s) => cells(w, h, s, (x, y, i, j, s) => { const t = Math.max(0, Math.min(1, (y + s / 2) / h)); if (t > .06) dot(c, x + s / 2 + (j % 2 ? s / 2 : 0), y + s / 2, s * .68 * t); }),
  grid(c, w, h, s) { cells(w, h, s, (x, y, i, j) => { if (!j) { c.moveTo(x, 0); c.lineTo(x, h); } if (!i) { c.moveTo(0, y); c.lineTo(w, y); } }); return s * .045; },
  lines(c, w, h, s) { for (let y = s; y < h; y += s) { c.moveTo(0, y); c.lineTo(w, y); } return s * .05; },
  stripes: (c, w, h, s) => { for (let x = 0; x < w; x += s * 2) c.rect(x, 0, s, h); },
  slash: (c, w, h, s) => { for (let x = -h; x < w; x += s * 2) { c.moveTo(x, h); c.lineTo(x + s, h); c.lineTo(x + s + h, 0); c.lineTo(x + h, 0); c.closePath(); } },
  checks: (c, w, h, s) => { for (let j = 0; j * s < h; j++) for (let i = j % 2; i * s < w; i += 2) c.rect(i * s, j * s, s, s); },
  cross: (c, w, h, s) => cells(w, h, s, (x, y, i, j, s) => { const a = s * .2, b = s * .055, X = x + s / 2, Y = y + s / 2; c.rect(X - a, Y - b, 2 * a, 2 * b); c.rect(X - b, Y - a, 2 * b, 2 * a); }),
  waves(c, w, h, s) { for (let y = 0; y < h + s; y += s * .8) { c.moveTo(-s, y); for (let x = -s; x < w + s; x += s) c.bezierCurveTo(x + s * .3, y - s * .42, x + s * .7, y + s * .42, x + s, y); } return s * .13; },
  zigzag(c, w, h, s) { for (let y = 0; y < h + s; y += s * .8) { c.moveTo(-s, y); for (let x = -s, n = 0; x < w + s; x += s / 2, n++) c.lineTo(x, y + (n % 2 ? s * .32 : 0)); } return s * .13; },
  scales(c, w, h, s) { cells(w, h, s, (x, y, i, j, s) => { const X = x + (j % 2 ? s / 2 : 0); for (const r of [.5, .33, .16]) { c.moveTo(X + s * (.5 + r), y + s / 2); c.arc(X + s / 2, y + s / 2, s * r, 0, Math.PI, true); } }, .5); return s * .045; },
  bricks(c, w, h, s) { cells(w, h, s, (x, y, i, j, s) => { if (!i) { c.moveTo(0, y); c.lineTo(w, y); } const X = x + (j % 2 ? s / 2 : 0); c.moveTo(X, y); c.lineTo(X, y + s * .42); }, .42); return s * .045; },
  diamonds: (c, w, h, s) => cells(w, h, s, (x, y, i, j, s) => { const X = x + s / 2 + (j % 2 ? s / 2 : 0), Y = y + s / 2, a = s * .24; c.moveTo(X, Y - a); c.lineTo(X + a, Y); c.lineTo(X, Y + a); c.lineTo(X - a, Y); c.closePath(); }),
  hexes(c, w, h, s) { const a = s / Math.sqrt(3); cells(w, h, s, (x, y, i, j, s) => { const X = x + (j % 2 ? s / 2 : 0) + s / 2; for (let n = 0; n < 6; n++) { const t = (n * 60 - 90) * Math.PI / 180; c[n ? 'lineTo' : 'moveTo'](X + Math.cos(t) * a, y + Math.sin(t) * a); } c.closePath(); }, .866); return s * .05; },
  rays: (c, w, h, s) => { const n = Math.max(5, Math.min(60, Math.round(1200 / s))), r = Math.hypot(w, h); for (let i = 0; i < n; i++) { const a = i / n * TAU, b = a + Math.PI / n; c.moveTo(w / 2, h / 2); c.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); c.lineTo(w / 2 + Math.cos(b) * r, h / 2 + Math.sin(b) * r); c.closePath(); } },
  rings(c, w, h, s) { const r = Math.hypot(w, h) / 2; for (let i = 1; i * s < r; i++) dot(c, w / 2, h / 2, i * s); return s * .16; },
  confetti: (c, w, h, s) => { const R = random(77); cells(w, h, s, (x, y, i, j, s) => { const X = x + R(.1, .9) * s, Y = y + R(.1, .9) * s, a = R(0, TAU), k = s * R(.1, .2), kind = R(0, 3) | 0; if (kind === 0) dot(c, X, Y, k * .62); else { const dx = Math.cos(a) * k * (kind === 1 ? 1.5 : 1), dy = Math.sin(a) * k * (kind === 1 ? 1.5 : 1), nx = -Math.sin(a) * k * .42, ny = Math.cos(a) * k * .42; c.moveTo(X - dx - nx, Y - dy - ny); c.lineTo(X + dx - nx, Y + dy - ny); if (kind === 1) c.lineTo(X + dx + nx, Y + dy + ny); c.lineTo(X - dx + nx, Y - dy + ny); c.closePath(); } }); },
  stars: (c, w, h, s) => { const R = random(41); cells(w, h, s, (x, y, i, j, s) => { const X = x + R(.1, .9) * s, Y = y + R(.1, .9) * s, a = s * R(.05, .17), b = a * .2; if (R() < .55) { dot(c, X, Y, b * 1.2); return; } c.moveTo(X, Y - a); c.quadraticCurveTo(X + b * .4, Y - b * .4, X + a, Y); c.quadraticCurveTo(X + b * .4, Y + b * .4, X, Y + a); c.quadraticCurveTo(X - b * .4, Y + b * .4, X - a, Y); c.quadraticCurveTo(X - b * .4, Y - b * .4, X, Y - a); }); },
  squiggle(c, w, h, s) { const R = random(23); cells(w, h, s, (x, y, i, j, s) => { if ((i + j) % 2) return; const X = x + s / 2, Y = y + s / 2, a = R(0, TAU), k = s * .15, at = (u, v) => [X + Math.cos(a) * u * k - Math.sin(a) * v * k, Y + Math.sin(a) * u * k + Math.cos(a) * v * k]; c.moveTo(...at(-3, 0)); for (let n = -3; n < 3; n++) c.quadraticCurveTo(...at(n + .5, n % 2 ? 1.1 : -1.1), ...at(n + 1, 0)); }); return s * .09; },
  grain: (c, w, h, s) => { const R = random(9), n = Math.min(9000, w * h / (s * s) * 12), k = s * .05; for (let i = 0; i < n; i++) c.rect(R(0, w), R(0, h), k * R(.5, 1.6), k * R(.5, 1.6)); },
  plaid: (c, w, h, s) => { for (let x = 0; x < w; x += s * 2) c.rect(x, 0, s * .8, h); for (let y = 0; y < h; y += s * 2) c.rect(0, y, w, s * .8); },
};
const THIN = new Set(['grid', 'lines', 'waves', 'zigzag', 'scales', 'bricks', 'hexes', 'rings', 'squiggle']);
export const PATTERNS = { dots: '작은 점', polka: '물방울', half: '망점', grid: '모눈', lines: '가로줄', stripes: '세로 줄무늬', slash: '빗금', checks: '바둑판', cross: '더하기', waves: '물결', zigzag: '지그재그', scales: '비늘', bricks: '벽돌', diamonds: '마름모', hexes: '벌집', rays: '햇살', rings: '동심원', confetti: '색종이', stars: '별밤', squiggle: '꼬불 선', grain: '거친 결', plaid: '격자 천' };
/** 조각의 가운데가 원점일 때 */
export function drawPattern(c, { w, h, name, color, back, cell, r }) {
  c.save(); c.clip(path2d(roundRect(-w / 2, -h / 2, w, h, r))); c.translate(-w / 2, -h / 2);
  if (back) { c.fillStyle = back; c.fillRect(0, 0, w, h); }
  c.beginPath();
  const lw = (DRAW[name] ?? DRAW.dots)(c, w, h, Math.max(2, cell, Math.sqrt(w * h / 4e5))); // 불러온 파일의 터무니없는 크기에도 멈추지 않게
  if (THIN.has(name)) { c.strokeStyle = color; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.setLineDash([]); c.stroke(); } else { c.fillStyle = color; if (name === 'plaid') { c.globalAlpha *= .5; c.fill('evenodd'); c.fill(); } else c.fill(); }
  c.restore();
}
