// 장면: 네모를 가득 채우는 그림. 어떤 비율로 늘려도 찌그러지지 않게 크기를 받아 그린다. 색은 colors의 차례대로.
import { random } from '../core/shape.js';
import { mix, INK, WHITE } from '../core/color.js';

const TAU = Math.PI * 2;
const fill = (c, col, fn) => { c.fillStyle = col; c.beginPath(); fn(); c.fill(); };
const rect = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const disc = (c, col, x, y, r, r2 = r) => fill(c, col, () => c.ellipse(x, y, Math.max(0, r), Math.max(0, r2), 0, 0, TAU));
const poly = (c, col, pts) => fill(c, col, () => { pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); });
const down = (c, w, h, stops, y0 = 0) => { const g = c.createLinearGradient(0, y0, 0, h); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); c.fillStyle = g; c.fillRect(0, 0, w, h); };
/** 가운데가 밝고 밖으로 사라지는 빛 */
const glow = (c, col, x, y, r, a = 'CC') => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col + a); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); };
/** 부드러운 산등성이. y는 기준 높이, amp는 오르내림 */
function ridge(c, col, w, h, y, amp, R, n = 5) {
  const p = Array.from({ length: n + 3 }, (_, i) => [(i - 1) * w / n, y + R(-amp, amp)]);
  fill(c, col, () => { c.moveTo(p[0][0], h); c.lineTo(...p[0]); for (let i = 0; i < p.length - 1; i++) { const mx = (p[i][0] + p[i + 1][0]) / 2, my = (p[i][1] + p[i + 1][1]) / 2; c.quadraticCurveTo(...p[i], mx, my); } c.lineTo(p.at(-1)[0], h); c.closePath(); });
}
/** 뾰족한 산 */
function peaks(c, col, w, h, y, amp, R, n = 6) { const pts = [[-10, h]]; for (let i = 0; i <= n * 2; i++) pts.push([i * w / n / 2, y + (i % 2 ? -amp * R(.5, 1) : amp * R(.1, .5))]); poly(c, col, [...pts, [w + 10, h]]); }
const cloud = (c, col, x, y, s) => fill(c, col, () => { for (const [dx, dy, a, b] of [[0, 0, .5, .3], [-.42, .1, .34, .2], [.44, .09, .38, .21], [.12, -.16, .3, .26]]) { c.moveTo(x + s * (dx + a), y + s * dy); c.ellipse(x + s * dx, y + s * dy, s * a, s * b, 0, 0, TAU); } c.rect(x - s * .42, y + s * .1, s * .86, s * .2); });
const pine = (c, col, x, y, s) => { for (let i = 0; i < 3; i++) poly(c, col, [[x, y - s + i * s * .24], [x - s * (.2 + i * .09), y - s * .56 + i * s * .26], [x + s * (.2 + i * .09), y - s * .56 + i * s * .26]]); rect(c, col, x - s * .04, y - s * .1, s * .08, s * .12); };
const stars = (c, col, w, h, n, R, max = 2.4) => { for (let i = 0; i < n; i++) { const s = Math.min(w, h) / 1000 * R(.7, max); disc(c, col, R(0, w), R(0, h), s); } };

// --- 도트: 작은 판에 그려서 크게 옮긴다
function pixel(c, w, h, fine, draw) {
  const k = Math.min(w, h) / fine, W = Math.max(8, Math.round(w / k)), H = Math.max(8, Math.round(h / k)), small = document.createElement('canvas');
  small.width = W; small.height = H;
  draw(small.getContext('2d'), W, H);
  c.save(); c.imageSmoothingEnabled = false; c.drawImage(small, 0, 0, w, h); c.restore();
  small.width = small.height = 0;
}
const px = (c, col, x, y, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const pdisc = (c, col, x, y, r, r2 = r) => { for (let j = -Math.round(r2); j <= r2; j++) { const s = Math.round(r * Math.sqrt(Math.max(0, 1 - j * j / (r2 * r2 + .01)))); px(c, col, x - s, y + j, s * 2 + 1, 1); } };
const pcloud = (c, a, b, x, y, s) => { for (const [col, dy] of [[b, 2], [a, 0]]) { pdisc(c, col, x, y + dy, s, s * .6); pdisc(c, col, x - s * .9, y + s * .25 + dy, s * .7, s * .42); pdisc(c, col, x + s * .95, y + s * .22 + dy, s * .75, s * .45); } px(c, b, x - s * 1.6, y + s * .62, s * 3.3, 2); };
/** 도트 마을. mode: 겨울, 봄, 비, 가을, 밤 */
function town(mode) {
  return (c, w, h, [sky, low, hill, city, ground, dirt], R) => pixel(c, w, h, 190, (c, W, H) => {
    const base = H - Math.max(22, H * .13) | 0, bands = 9, night = mode === 'night', wet = mode === 'rain';
    for (let i = 0; i < bands; i++) { const col = mix(sky, low, i / (bands - 1)), y = i * base / bands; px(c, col, 0, y, W, base / bands + 1); if (i) for (let x = (i % 2); x < W; x += 2) px(c, col, x, y - 1, 1, 1); }
    if (night) { for (let i = 0; i < W * base / 260; i++) px(c, WHITE, R(0, W), R(0, base * .7)); pdisc(c, '#FFE9A8', W * .8, base * .2, 11); pdisc(c, mix(sky, low, .15), W * .8 + 5, base * .2 - 3, 9); }
    if (mode === 'spring' || mode === 'autumn') { pdisc(c, '#FFF3B0', W * .82, base * .2, 13); pdisc(c, '#FFD84D', W * .82, base * .2, 10); }
    const ca = wet ? '#7C879F' : night ? '#4A5AA0' : WHITE, cb = wet ? '#5A6480' : night ? '#3A4786' : mix(low, WHITE, .45);
    for (const [x, y, s] of [[.14, .22, 13], [.9, .34, 11], [.52, .13, 8], [.32, .42, 7], [.7, .5, 6]]) pcloud(c, ca, cb, W * x, base * y, s * Math.max(.8, W / 260));
    for (let x = 0; x < W; x++) { const t = x / W, y = base - H * (.2 + .07 * Math.sin(t * 7 + 1) + .05 * Math.sin(t * 17)); px(c, mix(hill, low, .35), x, y, 1, base - y); }
    for (let x = 0; x < W; x++) { const t = Math.abs(x / W - .7), y = base - H * Math.max(.1, .29 - t * .55 + .012 * Math.sin(x * .5)); px(c, hill, x, y, 1, base - y); if (mode === 'winter' && y < base - H * .2) px(c, WHITE, x, y, 1, 3 + (x % 3)); }
    const tx = W * .7 | 0, ty = base - H * .29 | 0, tw = mix(city, WHITE, .4); // 산 위의 탑
    px(c, tw, tx - 1, ty - 26, 3, 28); px(c, mix(tw, INK, .15), tx - 4, ty - 17, 9, 4); px(c, tw, tx - 3, ty - 20, 7, 3); px(c, '#E8404A', tx, ty - 38, 1, 12);
    for (let layer = 0; layer < 2; layer++) for (let x = -3; x < W;) {
      const bw = R(9, 20) | 0, bh = H * R(.07, layer ? .15 : .22) | 0, col = mix(city, layer ? INK : low, layer ? .12 : .3), y = base - bh;
      px(c, col, x, y, bw, bh); if (mode === 'winter') px(c, WHITE, x, y, bw, 2); else px(c, mix(col, WHITE, .2), x, y, bw, 1);
      for (let j = y + 4; j < base - 3; j += 4) for (let i = x + 2; i < x + bw - 2; i += 4) if (R() < (night ? .7 : .45)) px(c, night || wet ? '#FFD86B' : mix(col, WHITE, .55), i, j, 2, 2);
      x += bw + (R(0, 3) | 0);
    }
    const leaf = { winter: ['#2F6B4F', '#1E4A3A'], spring: ['#FFB3CE', '#F07FAE'], rain: ['#2F5E4C', '#1F4437'], autumn: ['#F08A2C', '#C8551B'], night: ['#24507A', '#183A5E'] }[mode];
    const tree = (x, s) => { px(c, '#6B4226', x - 1, base - s * .3, 3, s * .3); if (mode === 'winter' || night) for (let i = 0; i < 4; i++) { const y = base - s + i * s * .2, r = s * (.12 + i * .075); for (let j = 0; j < s * .24; j++) { const q = r * j / (s * .24); px(c, j % 3 ? leaf[0] : leaf[1], x - q, y + j, q * 2 + 1, 1); if (mode === 'winter' && j < s * .09) px(c, WHITE, x - q, y + j, q * 2 + 1, 1); } } else { pdisc(c, leaf[1], x, base - s * .55 + 1, s * .34, s * .3); pdisc(c, leaf[0], x, base - s * .6, s * .32, s * .28); pdisc(c, leaf[0], x - s * .22, base - s * .46, s * .2, s * .16); pdisc(c, leaf[0], x + s * .22, base - s * .46, s * .2, s * .16); } };
    for (const [x, s] of [[.05, 42], [.15, 28], [.95, 46], [.86, 26], [.42, 20], [.55, 17]]) tree(W * x | 0, s * Math.max(.75, Math.min(1.2, W / 260)));
    px(c, dirt, 0, base, W, H - base);
    for (let x = 0, n = 0; x < W; x += 16, n++) { px(c, mix(dirt, INK, .3), x, base + 4, 1, H); for (let y = base + 14, r = 0; y < H; y += 10, r++) { px(c, mix(dirt, INK, .3), x, y, 16, 1); px(c, mix(dirt, WHITE, .16), x + 2 + (r % 2) * 6, y + 3, 4, 1); } const e = 4 + (n % 3); px(c, ground, x, base, 16, e + 2); px(c, mix(ground, INK, .12), x + 1, base + e + 2, 14, 2); px(c, mix(ground, WHITE, .5), x, base, 16, 2); }
    if (mode === 'rain') { for (let i = 0; i < W * H / 150; i++) { const x = R(0, W), y = R(0, base); px(c, '#B9D4FF', x, y, 1, 4); } for (let i = 0; i < W / 14; i++) px(c, '#DCEBFF', R(0, W), base - 1, 4, 1); let x = W * .3, y = base * .3; for (const [dx, dy] of [[-4, 9], [5, 1], [-6, 12], [5, 1], [-7, 13]]) { for (let i = 0; i <= dy; i++) px(c, '#FFE45C', x + dx * i / dy, y + i, 2, 1); x += dx; y += dy; } }
    else if (!night) for (let i = 0; i < W * H / 420; i++) { const s = R() < .25 ? 2 : 1; px(c, { winter: WHITE, spring: '#FFC2D8', autumn: '#FFB347' }[mode], R(0, W), R(0, base), s, s); }
  });
}

// --- 성당과 돌
function stone(c, w, h, [a, b, vein], R) {
  down(c, w, h, [mix(a, WHITE, .05), a, b]);
  for (let i = 0; i < 26; i++) glow(c, i % 2 ? b : mix(a, WHITE, .12), R(0, w), R(0, h), Math.max(w, h) * R(.12, .34), '55');
  c.lineCap = 'round';
  for (let i = 0; i < 16; i++) { let x = R(0, w), y = R(0, h), t = R(0, TAU); c.beginPath(); c.moveTo(x, y); for (let n = 0; n < 9; n++) { t += R(-.8, .8); x += Math.cos(t) * w * .07; y += Math.sin(t) * w * .05; c.lineTo(x, y); } c.strokeStyle = vein + '38'; c.lineWidth = Math.min(w, h) * R(.001, .004); c.stroke(); }
}
const gothic = (c, x, y, w, h) => { const t = Math.min(w * .9, h * .7); c.moveTo(x, y + h); c.lineTo(x, y + t); c.bezierCurveTo(x, y + t * .45, x + w * .28, y + t * .14, x + w / 2, y); c.bezierCurveTo(x + w * .72, y + t * .14, x + w, y + t * .45, x + w, y + t); c.lineTo(x + w, y + h); c.closePath(); };
function hall(c, w, h, [dark, mid, light, gold], R) {
  down(c, w, h, [dark, mid, mix(dark, INK, .3)]);
  const s = Math.min(w, h), aw = Math.min(w * .5, h * .5), ax = (w - aw) / 2, ay = h * .05, ah = h * .72;
  glow(c, light, w / 2, h * .36, s * .95, '77');
  c.save(); c.beginPath(); gothic(c, ax, ay, aw, ah); c.clip(); down(c, w, h * .8, [mix(light, WHITE, .5), light, mid]); disc(c, WHITE + 'E6', w / 2, h * .3, aw * .26); glow(c, WHITE, w / 2, h * .3, aw * .6, '88');
  for (const [x, t] of [[-.36, .42], [-.17, .55], [.2, .5], [.38, .4]]) { const X = w / 2 + aw * x, W2 = aw * .09; rect(c, mix(mid, dark, .5), X - W2 / 2, h * t, W2, h); poly(c, mix(mid, dark, .5), [[X - W2 * .62, h * t], [X, h * t - W2 * 1.7], [X + W2 * .62, h * t]]); }
  c.restore();
  const bar = mix(dark, light, .18); c.strokeStyle = bar; c.lineWidth = s * .014; for (const t of [.25, .5, .75]) { c.beginPath(); c.moveTo(ax + aw * t, ay + ah); c.lineTo(ax + aw * t, ay + (t === .5 ? 0 : aw * .2)); c.stroke(); } c.beginPath(); c.arc(w / 2, h * .3, aw * .26, 0, TAU); c.stroke();
  c.strokeStyle = gold; c.lineWidth = s * .009; c.beginPath(); gothic(c, ax, ay, aw, ah); c.stroke();
  const n = Math.max(1, Math.round((w - aw) / 2 / (aw * .62)));
  for (const side of [-1, 1]) for (let i = 0; i < n; i++) { // 양옆의 기둥과 작은 창
    const cw = (w - aw) / 2 / n, x = side < 0 ? ax - cw * (i + 1) : ax + aw + cw * i, g = c.createLinearGradient(x, 0, x + cw, 0);
    g.addColorStop(0, mix(dark, INK, .35)); g.addColorStop(.5, mix(dark, light, .2)); g.addColorStop(1, mix(dark, INK, .35)); c.fillStyle = g; c.fillRect(x, 0, cw, h);
    fill(c, mix(dark, INK, .5), () => gothic(c, x + cw * .24, h * .16, cw * .52, h * .5)); c.save(); c.beginPath(); gothic(c, x + cw * .29, h * .18, cw * .42, h * .47); c.clip(); down(c, w, h * .7, [mix(light, mid, .3), mix(mid, dark, .4)]); c.restore();
    const px0 = side < 0 ? x + cw * .86 : x, pw = cw * .14; for (let k = 0; k < 3; k++) rect(c, mix(dark, light, .12 + k * .09), px0 + pw * k / 3, 0, pw / 3 + 1, h * .82); rect(c, mix(dark, light, .34), px0 - pw * .3, h * .11, pw * 1.6, h * .016); rect(c, mix(dark, light, .3), px0 - pw * .3, h * .79, pw * 1.6, h * .03);
  }
  const fy = h * .8; down2(c, 0, fy, w, h - fy, mix(mid, dark, .3), mix(dark, INK, .5)); c.strokeStyle = light + '2E'; c.lineWidth = s * .003;
  for (let i = -9; i <= 9; i++) { c.beginPath(); c.moveTo(w / 2 + i * w * .055, fy); c.lineTo(w / 2 + i * w * .19, h); c.stroke(); } for (let i = 1; i < 6; i++) { const y = fy + (h - fy) * (i / 5.5) ** 1.7; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  for (const side of [-1, 1]) for (let i = 0; i < 7; i++) { const x = w / 2 + side * (aw * .42 + i * s * .062), y = h * (.84 + (i % 3) * .022), t = s * (.03 + (i * 7 % 4) * .009); rect(c, '#EFE0C0', x - s * .008, y - t, s * .016, t); glow(c, '#FFC56B', x, y - t - s * .012, s * .055, 'BB'); disc(c, '#FFF3C4', x, y - t - s * .012, s * .005, s * .011); }
}
const down2 = (c, x, y, w, h, a, b) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(x, y, w, h); };

function skyline(c, col, lit, w, h, base, R, tall, density = .4) {
  for (let x = -w * .01; x < w;) {
    const bw = Math.min(w, h) * R(.07, .15), bh = h * R(tall * .45, tall), y = base - bh; rect(c, col, x, y, bw + 1, h - y);
    if (R() < .25) rect(c, col, x + bw * .45, y - bh * .16, bw * .06, bh * .18);
    const k = bw / 6; if (lit) for (let j = y + k * 1.2; j < base - k; j += k * 1.7) for (let i = 1; i < 5; i++) if (R() < density) rect(c, lit, x + i * k + k * .1, j, k * .62, k * .85);
    x += bw;
  }
}
const blurDisc = (c, col, x, y, r) => glow(c, col, x, y, r, 'FF');

const DRAW = {
  pxwinter: town('winter'), pxspring: town('spring'), pxrain: town('rain'), pxautumn: town('autumn'), pxnight: town('night'),
  /** 도트 우주 */
  pxspace: (c, w, h, [a, b, planet, ring], R) => pixel(c, w, h, 150, (c, W, H) => {
    for (let i = 0; i < 8; i++) px(c, mix(a, b, i / 7), 0, i * H / 8, W, H / 8 + 1);
    for (let i = 0; i < W * H / 170; i++) { const s = R() < .12 ? 2 : 1; px(c, R() < .3 ? mix(planet, WHITE, .5) : WHITE, R(0, W), R(0, H), s, s); }
    const x = W * .72, y = H * .34, r = Math.min(W, H) * .2; pdisc(c, mix(planet, INK, .3), x, y, r); pdisc(c, planet, x - 2, y - 2, r - 3); pdisc(c, mix(planet, WHITE, .35), x - r * .35, y - r * .4, r * .3, r * .16);
    for (let i = 0; i < 70; i++) { const t = i / 70 * TAU, X = x + Math.cos(t) * r * 1.75, Y = y + Math.sin(t) * r * .42 - Math.cos(t) * r * .3; if (Math.sin(t) > -.1 || Math.abs(Math.cos(t)) > .62) px(c, ring, X, Y, 3, 2); }
    for (let x = 0; x < W; x++) { const y = H * .84 + Math.sin(x * .09) * 3 + Math.sin(x * .027) * 5; px(c, mix(b, INK, .35), x, y, 1, H); px(c, mix(b, WHITE, .25), x, y, 1, 2); } for (let i = 0; i < 9; i++) pdisc(c, mix(b, INK, .55), R(0, W), H * R(.9, .98), R(3, 8), R(1, 3));
  }),
  hall, stone,
  night(c, w, h, [sky, low, far, near, lit], R) {
    down(c, w, h, [sky, mix(sky, low, .5), low]); stars(c, WHITE, w, h * .5, 90, R); const s = Math.min(w, h);
    glow(c, lit, w * .78, h * .2, s * .28, '55'); disc(c, mix(lit, WHITE, .5), w * .78, h * .2, s * .075);
    skyline(c, far, null, w, h, h * .82, R, .42); skyline(c, near, lit, w, h, h, R, .44, .42);
  },
  mountain(c, w, h, [sky, low, sun, far, near], R) {
    down(c, w, h, [sky, low, low]); const s = Math.min(w, h); glow(c, sun, w * .68, h * .34, s * .5, '66'); disc(c, sun, w * .68, h * .34, s * .12);
    for (let i = 0; i < 5; i++) peaks(c, mix(far, near, i / 4), w, h, h * (.5 + i * .11), h * (.15 - i * .018), R, 4 + i);
    for (let i = 0; i < 26; i++) pine(c, mix(near, INK, .28), R(0, w), h * R(.98, 1.04), s * R(.08, .2));
  },
  sea(c, w, h, [sky, low, sun, sea, deep], R) {
    down(c, w, h * .56, [sky, low]); const s = Math.min(w, h), y0 = h * .54; glow(c, sun, w / 2, y0, s * .6, '99'); disc(c, sun, w / 2, y0 - s * .07, s * .17);
    for (const [x, y, k] of [[.2, .16, .2], [.78, .24, .26], [.55, .08, .13]]) cloud(c, mix(low, WHITE, .45), w * x, h * y, s * k);
    down2(c, 0, y0, w, h - y0, sea, deep); for (let i = 0; i < 26; i++) { const t = (i / 26) ** 1.5, y = y0 + (h - y0) * t, ww = s * (.05 + .3 * t) * R(.5, 1.3); fill(c, mix(sun, WHITE, .2) + (i % 2 ? '99' : 'CC'), () => c.ellipse(w / 2 + R(-1, 1) * s * .1 * (1 + t), y + 3, ww, s * (.003 + .007 * t), 0, 0, TAU)); }
    for (let k = 0; k < 3; k++) { const y = h * (.78 + k * .09), a = s * .022; fill(c, mix(sea, deep, .4 + k * .3), () => { c.moveTo(0, h); c.lineTo(0, y); for (let x = 0; x < w; x += s * .16) c.bezierCurveTo(x + s * .04, y - a * 2, x + s * .12, y + a, x + s * .16, y); c.lineTo(w, h); }); }
  },
  space(c, w, h, [a, b, p1, p2], R) {
    down(c, w, h, [a, b]); const s = Math.min(w, h); glow(c, p2, w * .2, h * .75, s * .8, '44'); glow(c, p1, w * .85, h * .2, s * .7, '3A'); stars(c, WHITE, w, h, 170, R, 3);
    const ball = (x, y, r, col) => { c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); disc(c, col, x, y, r); for (let i = 0; i < 5; i++) fill(c, mix(col, i % 2 ? WHITE : INK, .16), () => c.ellipse(x, y - r + r * .42 * i, r * 1.2, r * .11, -.18, 0, TAU)); const g = c.createRadialGradient(x - r * .4, y - r * .4, r * .3, x, y, r * 1.15); g.addColorStop(0, '#FFFFFF33'); g.addColorStop(1, '#00000099'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); };
    const x = w * .74, y = h * .3, r = s * .2; const halo = (from, to) => { c.strokeStyle = mix(p1, WHITE, .5); c.lineWidth = s * .018; c.beginPath(); c.ellipse(x, y, r * 1.75, r * .42, -.35, from, to); c.stroke(); c.strokeStyle = mix(p1, WHITE, .2) + '99'; c.lineWidth = s * .008; c.beginPath(); c.ellipse(x, y, r * 2, r * .5, -.35, from, to); c.stroke(); }; halo(Math.PI, TAU); ball(x, y, r, p1); halo(0, Math.PI); ball(w * .16, h * .76, s * .11, p2); ball(w * .34, h * .16, s * .045, mix(p2, WHITE, .4));
  },
  forest(c, w, h, [sky, far, mid, near, sun], R) {
    down(c, w, h, [sky, mix(sky, WHITE, .5)]); const s = Math.min(w, h); glow(c, sun, w * .5, h * .4, s * .6, '88');
    for (const [col, y, k, n] of [[far, .74, .42, 15], [mid, .86, .55, 11], [near, 1.04, .5, 9]]) { for (let i = 0; i <= n; i++) pine(c, col, w * (i + R(-.3, .3)) / n, h * y, s * k * R(.7, 1.1)); rect(c, col, 0, h * y - 2, w, h); }
  },
  desert(c, w, h, [sky, low, sun, sand, dark], R) {
    down(c, w, h, [sky, low, low]); const s = Math.min(w, h); disc(c, sun, w * .3, h * .34, s * .16); peaks(c, mix(low, dark, .45), w, h, h * .62, h * .09, R, 3);
    ridge(c, mix(sand, low, .3), w, h, h * .66, h * .04, R, 3); ridge(c, sand, w, h, h * .76, h * .05, R, 3); ridge(c, mix(sand, dark, .4), w, h, h * .88, h * .04, R, 4);
    const cactus = (x, y, k) => { c.strokeStyle = dark; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = k * .16; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - k); c.moveTo(x, y - k * .4); c.lineTo(x - k * .3, y - k * .4); c.lineTo(x - k * .3, y - k * .72); c.moveTo(x, y - k * .28); c.lineTo(x + k * .28, y - k * .28); c.lineTo(x + k * .28, y - k * .6); c.stroke(); }; cactus(w * .78, h * .84, s * .3); cactus(w * .14, h * .92, s * .17); cactus(w * .92, h * .8, s * .12);
  },
  /** 종이를 오려 겹친 언덕: 층마다 그림자가 있다 */
  paperhill(c, w, h, [a, b, d, e, sun], R) {
    rect(c, a, 0, 0, w, h); const s = Math.min(w, h), t = c.getTransform(), k = Math.hypot(t.a, t.b), cols = [mix(a, b, .4), b, mix(b, d, .5), d, mix(d, e, .5), e];
    c.save(); c.shadowColor = '#0B0A1666'; c.shadowBlur = s * .03 * k; c.shadowOffsetY = s * .008 * k; disc(c, sun, w * .72, h * .26, s * .13); cloud(c, WHITE, w * .25, h * .2, s * .22); cloud(c, WHITE, w * .88, h * .38, s * .15); c.shadowOffsetY = -s * .006 * k; cols.forEach((col, i) => ridge(c, col, w, h * 1.05, h * (.46 + i * .1), h * .055, R, 3 + i % 3)); c.restore();
  },
  /** 먹으로 번진 산과 붉은 해 */
  ink(c, w, h, [paper, ink, sun], R) {
    rect(c, paper, 0, 0, w, h); const s = Math.min(w, h); disc(c, sun, w * .72, h * .28, s * .11);
    for (let i = 0; i < 4; i++) { const y = h * (.5 + i * .13), p = [], n = 7; for (let j = 0; j <= n; j++) p.push([j * w / n, y - h * R(.02, .2 - i * .03)]); const g = c.createLinearGradient(0, y - h * .18, 0, y + h * .16); g.addColorStop(0, ink + ['55', '77', '99', 'CC'][i]); g.addColorStop(1, ink + '00'); fill(c, g, () => { c.moveTo(0, y + h * .16); c.lineTo(...p[0]); for (let j = 0; j < n; j++) { const [x0, y0] = p[j], [x1, y1] = p[j + 1]; c.bezierCurveTo(x0 + w / n * .5, y0 - h * .02, x1 - w / n * .4, y1 + h * .03, x1, y1); } c.lineTo(w, y + h * .16); }); }
    c.strokeStyle = ink; c.lineWidth = s * .003; c.lineCap = 'round'; for (const [x, y] of [[.3, .22], [.36, .19], [.41, .24]]) { const k = s * .022; c.beginPath(); c.moveTo(w * x - k, h * y - k * .4); c.quadraticCurveTo(w * x - k * .4, h * y - k * .7, w * x, h * y); c.quadraticCurveTo(w * x + k * .4, h * y - k * .7, w * x + k, h * y - k * .4); c.stroke(); }
  },
  /** 네온 격자 바닥과 줄무늬 해 */
  synth(c, w, h, [top, low, sun, line], R) {
    const y0 = h * .62, s = Math.min(w, h); down2(c, 0, 0, w, y0, top, low); stars(c, WHITE, w, y0 * .7, 80, R);
    const r = s * .27, g = c.createLinearGradient(0, y0 - r * 1.5, 0, y0); g.addColorStop(0, '#FFE066'); g.addColorStop(1, sun); glow(c, sun, w / 2, y0 - r * .5, r * 2, '66'); c.save(); c.beginPath(); c.rect(0, 0, w, y0); for (let i = 0; i < 6; i++) c.rect(0, y0 - r * (.06 + i * .17), w, r * (.075 - i * .009)); c.clip('evenodd'); disc(c, g, w / 2, y0 - r * .5, r); c.restore();
    peaks(c, mix(top, INK, .3), w, y0, y0 * .98, h * .1, R, 9); down2(c, 0, y0, w, h - y0, mix(top, INK, .5), mix(top, low, .2)); c.strokeStyle = line; const t = c.getTransform(), k = Math.hypot(t.a, t.b); c.save(); c.shadowColor = line; c.shadowBlur = s * .012 * k; c.lineWidth = s * .0032;
    for (let i = -16; i <= 16; i++) { c.beginPath(); c.moveTo(w / 2 + i * w * .04, y0); c.lineTo(w / 2 + i * w * .24, h); c.stroke(); } for (let i = 0; i < 11; i++) { const y = y0 + (h - y0) * (i / 10) ** 2; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.restore();
  },
  stage(c, w, h, [dark, floor, beam, beam2], R) {
    down(c, w, h, [mix(dark, INK, .3), dark]); const s = Math.min(w, h); down2(c, 0, h * .78, w, h * .22, floor, mix(floor, INK, .6));
    [[.12, .3, beam], [.32, .46, beam2], [.5, .5, beam], [.68, .54, beam2], [.88, .7, beam]].forEach(([x, t, col]) => { const g = c.createLinearGradient(w * x, 0, w * t, h * .8); g.addColorStop(0, col + 'BB'); g.addColorStop(1, col + '08'); poly(c, g, [[w * x - s * .012, 0], [w * x + s * .012, 0], [w * t + s * .19, h * .82], [w * t - s * .19, h * .82]]); fill(c, col + '40', () => c.ellipse(w * t, h * .83, s * .2, s * .035, 0, 0, TAU)); rect(c, '#05040A', w * x - s * .03, 0, s * .06, s * .035); });
    for (let i = 0; i < 60; i++) disc(c, WHITE + '66', R(0, w), R(0, h * .8), s * R(.001, .004)); for (let i = 0; i * s * .085 < w + s * .1; i++) { const x = i * s * .085 + R(-.01, .01) * s, y = h * R(.95, .985), r = s * .035; disc(c, '#05040A', x, y, r); rect(c, '#05040A', x - r * 1.35, y + r * .7, r * 2.7, h); if (R() < .4) rect(c, '#05040A', x + r * .9, y - r * 2.6, r * .5, r * 4); }
  },
  pitch(c, w, h, [a, b, line]) {
    const n = 8, wide = w > h, s = Math.min(w, h); for (let i = 0; i < n; i++) wide ? rect(c, i % 2 ? a : b, i * w / n, 0, w / n + 1, h) : rect(c, i % 2 ? a : b, 0, i * h / n, w, h / n + 1);
    c.strokeStyle = line; c.lineWidth = s * .009; const m = s * .05; c.strokeRect(m, m, w - 2 * m, h - 2 * m); c.beginPath(); if (wide) { c.moveTo(w / 2, m); c.lineTo(w / 2, h - m); } else { c.moveTo(m, h / 2); c.lineTo(w - m, h / 2); } c.stroke(); c.beginPath(); c.arc(w / 2, h / 2, s * .16, 0, TAU); c.stroke(); disc(c, line, w / 2, h / 2, s * .013);
    for (const e of [0, 1]) for (const [d, l] of [[.18, .56], [.08, .28]]) if (wide) c.strokeRect(e ? w - m - s * d : m, h / 2 - s * l / 2, s * d, s * l); else c.strokeRect(w / 2 - s * l / 2, e ? h - m - s * d : m, s * l, s * d);
  },
  village(c, w, h, [sky, low, snow, wall, lit], R) {
    down(c, w, h, [sky, low]); const s = Math.min(w, h); stars(c, WHITE, w, h * .5, 60, R); disc(c, '#FFF3C9', w * .8, h * .17, s * .07); ridge(c, mix(snow, sky, .45), w, h, h * .56, h * .05, R, 4); for (let i = 0; i < 12; i++) pine(c, mix(sky, INK, .2), w * i / 11, h * R(.62, .68), s * R(.13, .22)); ridge(c, mix(snow, sky, .2), w, h, h * .68, h * .03, R, 4);
    const n = Math.max(4, Math.round(w / s * 4.5)); for (let i = 0; i < n; i++) { const bw = s * R(.14, .19), bh = s * R(.1, .19), x = w * (i + .5) / n - bw / 2, y = h * R(.74, .8), col = [wall, mix(wall, INK, .25), mix(wall, WHITE, .3)][i % 3]; rect(c, col, x, y - bh, bw, bh + s * .05); poly(c, mix(col, INK, .4), [[x - bw * .1, y - bh], [x + bw / 2, y - bh - bw * .55], [x + bw * 1.1, y - bh]]); poly(c, WHITE, [[x - bw * .14, y - bh + s * .008], [x + bw / 2, y - bh - bw * .62], [x + bw * 1.14, y - bh + s * .008], [x + bw * .94, y - bh], [x + bw / 2, y - bh - bw * .38], [x + bw * .06, y - bh]]); for (const [u, v] of [[.18, .25], [.58, .25]]) { glow(c, lit, x + bw * (u + .12), y - bh * (1 - v) + bw * .12, bw * .4, '55'); rect(c, lit, x + bw * u, y - bh * (1 - v), bw * .24, bw * .24); } }
    ridge(c, snow, w, h, h * .85, h * .025, R, 5); for (let i = 0; i < 90; i++) disc(c, WHITE + 'DD', R(0, w), R(0, h), s * R(.002, .007));
  },
  sky(c, w, h, [a, b, b1, b2], R) {
    down(c, w, h, [a, b]); const s = Math.min(w, h); for (const [x, y, k] of [[.15, .2, .3], [.85, .12, .22], [.6, .42, .2], [.1, .66, .24], [.9, .72, .34], [.45, .92, .44], [.05, .96, .34]]) cloud(c, WHITE + (y > .6 ? 'FF' : 'E6'), w * x, h * y, s * k);
    const up = (x, y, r, c1, c2) => { c.save(); c.translate(x, y); fill(c, c1, () => { c.moveTo(-r, -r * .1); c.bezierCurveTo(-r, -r * 1.35, r, -r * 1.35, r, -r * .1); c.bezierCurveTo(r, r * .5, r * .35, r * .75, r * .24, r); c.lineTo(-r * .24, r); c.bezierCurveTo(-r * .35, r * .75, -r, r * .5, -r, -r * .1); }); c.clip(); fill(c, c2, () => { for (const t of [-.58, .58]) c.ellipse(t * r, -r * .1, r * .2, r * 1.2, 0, 0, TAU); c.ellipse(0, -r * .1, r * .19, r * 1.2, 0, 0, TAU); }); c.restore(); rect(c, '#8A5A34', x - r * .2, y + r * 1.28, r * .4, r * .3); c.strokeStyle = '#5B3A24'; c.lineWidth = r * .03; c.beginPath(); c.moveTo(x - r * .22, y + r); c.lineTo(x - r * .18, y + r * 1.28); c.moveTo(x + r * .22, y + r); c.lineTo(x + r * .18, y + r * 1.28); c.stroke(); }; up(w * .7, h * .28, s * .15, b1, b2); up(w * .24, h * .44, s * .09, b2, WHITE); up(w * .42, h * .14, s * .05, b1, WHITE);
  },
  undersea(c, w, h, [a, b, coral, fish, sand], R) {
    down(c, w, h, [mix(a, WHITE, .25), a, b]); const s = Math.min(w, h); for (let i = 0; i < 6; i++) { const x = w * (i + .3) / 6; poly(c, '#FFFFFF16', [[x, 0], [x + s * .1, 0], [x - s * .05, h], [x - s * .32, h]]); }
    const weed = (x, k, col) => { c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = k * .1; for (let j = -1; j <= 1; j++) { c.beginPath(); c.moveTo(x + j * k * .12, h); c.bezierCurveTo(x + j * k * .4 + k * .2, h - k * .4, x + j * k * .3 - k * .2, h - k * .7, x + j * k * .36, h - k * (1 - Math.abs(j) * .25)); c.stroke(); } }; for (let i = 0; i < 9; i++) weed(w * R(0, 1), s * R(.18, .4), i % 3 ? mix(b, '#2FBF8F', .5) : coral);
    ridge(c, sand, w, h, h * .93, h * .015, R, 5); const swim = (x, y, k, d, col) => { fill(c, col, () => c.ellipse(x, y, k, k * .58, 0, 0, TAU)); poly(c, mix(col, INK, .2), [[x - d * k * .8, y], [x - d * k * 1.5, y - k * .5], [x - d * k * 1.5, y + k * .5]]); fill(c, WHITE + 'AA', () => c.ellipse(x - d * k * .05, y, k * .12, k * .56, 0, 0, TAU)); disc(c, WHITE, x + d * k * .55, y - k * .12, k * .15); disc(c, INK, x + d * k * .6, y - k * .12, k * .08); };
    swim(w * .7, h * .36, s * .075, -1, fish); swim(w * .25, h * .55, s * .055, 1, coral); swim(w * .82, h * .64, s * .042, -1, '#FFD75A'); swim(w * .4, h * .24, s * .035, 1, fish); for (let i = 0; i < 24; i++) { c.strokeStyle = '#FFFFFF77'; c.lineWidth = s * .003; c.beginPath(); c.arc(R(0, w), R(0, h * .9), s * R(.004, .02), 0, TAU); c.stroke(); }
  },
  /** 색이 번져 섞이는 배경 */
  aurora(c, w, h, [a, b, d, e], R) { rect(c, a, 0, 0, w, h); const s = Math.max(w, h); for (const [col, x, y, r] of [[b, .1, .1, .62], [d, .95, .25, .6], [e, .7, .95, .62], [b, .2, .9, .42], [d, .45, .5, .35]]) blurDisc(c, col, w * x, h * y, s * r); },
  waves(c, w, h, cols) { const n = cols.length; rect(c, cols[0], 0, 0, w, h); for (let i = 1; i < n; i++) { const y = h * (.12 + i * .82 / n), a = h * .075; fill(c, cols[i], () => { c.moveTo(0, h); c.lineTo(0, y + a * Math.sin(i * 1.7)); c.bezierCurveTo(w * .3, y - a * (1.4 - i * .2), w * .55, y + a * 1.8, w, y - a * Math.cos(i * 2.1)); c.lineTo(w, h); }); } },
  road(c, w, h, [sky, low, hill, land, road], R) {
    down(c, w, h * .6, [sky, low]); const s = Math.min(w, h), y0 = h * .56; disc(c, '#FFF6D8', w * .5, y0 - s * .02, s * .15); for (const [x, y, k] of [[.18, .16, .24], [.8, .22, .3]]) cloud(c, WHITE, w * x, h * y, s * k); peaks(c, mix(hill, low, .5), w, h, y0, h * .13, R, 5); ridge(c, hill, w, h, y0 + h * .02, h * .03, R, 4); down2(c, 0, y0 + h * .05, w, h, land, mix(land, INK, .35));
    poly(c, road, [[w * .5 - s * .018, y0 + h * .04], [w * .5 + s * .018, y0 + h * .04], [w * .5 + s * .52, h], [w * .5 - s * .52, h]]); for (let i = 0; i < 7; i++) { const t0 = (i / 7) ** 1.9, t1 = ((i + .5) / 7) ** 1.9, y = t => y0 + h * .045 + (h - y0) * t; poly(c, '#FFE9A8', [[w / 2 - s * .02 * t0 - 1, y(t0)], [w / 2 + s * .02 * t0 + 1, y(t0)], [w / 2 + s * .02 * t1 + 1, y(t1)], [w / 2 - s * .02 * t1 - 1, y(t1)]]); }
  },
  /** 가장자리에서 자라는 잎. 가운데는 비어 있다 */
  leaves(c, w, h, [a, b, d, berry], R) {
    const s = Math.min(w, h), leaf = (x, y, t, k, col) => { c.save(); c.translate(x, y); c.rotate(t); fill(c, col, () => { c.moveTo(0, 0); c.bezierCurveTo(k * .3, -k * .34, k * .8, -k * .26, k, 0); c.bezierCurveTo(k * .8, k * .26, k * .3, k * .34, 0, 0); }); c.strokeStyle = mix(col, INK, .18); c.lineWidth = k * .02; c.beginPath(); c.moveTo(0, 0); c.lineTo(k * .86, 0); c.stroke(); c.restore(); };
    const branch = (x, y, t, len) => { for (let i = 0; i < 8; i++) { const u = i / 7, X = x + Math.cos(t + u * .5) * len * u, Y = y + Math.sin(t + u * .5) * len * u, k = len * (.34 - u * .16), col = [a, b, d][(i + (x > w / 2 ? 1 : 0)) % 3]; leaf(X, Y, t + u * .5 - .85, k, col); leaf(X, Y, t + u * .5 + .85, k, [b, d, a][i % 3]); if (i % 3 === 1) { disc(c, berry, X + k * .3, Y - k * .2, len * .022); disc(c, berry, X + k * .42, Y - k * .05, len * .018); } } leaf(x + Math.cos(t + .5) * len, y + Math.sin(t + .5) * len, t + .6, len * .2, a); };
    const L = s * .44; branch(-s * .02, -s * .02, .1, L); branch(-s * .02, -s * .02, .95, L * .9); branch(w + s * .02, h + s * .02, Math.PI + .1, L); branch(w + s * .02, h + s * .02, Math.PI + .95, L * .9); branch(w + s * .03, s * .02, 2.5, L * .55); branch(-s * .03, h - s * .02, 5.6, L * .55);
  },
  /** 벚꽃 가지. 바탕은 비어 있다 */
  blossom(c, w, h, [wood, petal, deep], R) {
    const s = Math.min(w, h); c.strokeStyle = wood; c.lineCap = 'round'; const flower = (x, y, k) => { for (let i = 0; i < 5; i++) { const t = i / 5 * TAU + x; disc(c, petal, x + Math.cos(t) * k * .55, y + Math.sin(t) * k * .55, k * .5); } disc(c, deep, x, y, k * .26); };
    const limb = (x, y, t, len, lw, depth) => { const x2 = x + Math.cos(t) * len, y2 = y + Math.sin(t) * len; c.lineWidth = lw; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + x2) / 2 + Math.sin(t) * len * .12, (y + y2) / 2 - Math.cos(t) * len * .12, x2, y2); c.stroke(); if (depth) for (const d of [-.5, .15, .62]) limb(x2, y2, t + d * R(.7, 1.2), len * R(.5, .72), lw * .58, depth - 1); for (let i = 0; i < (depth ? 2 : 4); i++) flower(x2 + R(-1, 1) * len * .3, y2 + R(-1, 1) * len * .3, s * R(.018, .034)); };
    limb(w + s * .02, h * .02 + s * .1, 2.75, s * .34, s * .026, 3); limb(-s * .02, h - s * .06, -.35, s * .22, s * .018, 2); for (let i = 0; i < 34; i++) { c.save(); c.translate(R(0, w), R(0, h)); c.rotate(R(0, TAU)); disc(c, petal + 'CC', 0, 0, s * .009, s * .005); c.restore(); }
  },
  /** 달빛 아래 기와지붕 */
  hanok(c, w, h, [sky, low, moon, roof, wall], R) {
    down(c, w, h, [sky, low]); const s = Math.min(w, h); stars(c, WHITE, w, h * .5, 50, R); glow(c, moon, w * .5, h * .34, s * .55, '66'); disc(c, moon, w * .5, h * .34, s * .2); disc(c, mix(moon, INK, .07), w * .46, h * .31, s * .035); disc(c, mix(moon, INK, .07), w * .54, h * .38, s * .024); ridge(c, mix(sky, low, .4), w, h, h * .64, h * .05, R, 4);
    const house = (x, y, k) => { rect(c, wall, x - k * .62, y - k * .02, k * 1.24, k * .5); for (const t of [-.6, -.2, .2, .6]) rect(c, '#7A3B22', x + t * k - k * .025, y - k * .02, k * .05, k * .5); for (const t of [-.4, 0, .4]) { rect(c, '#FFE3A3', x + t * k - k * .13, y + k * .1, k * .26, k * .38); c.strokeStyle = '#7A3B22'; c.lineWidth = k * .012; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x + t * k - k * .13 + i * k * .065, y + k * .1); c.lineTo(x + t * k - k * .13 + i * k * .065, y + k * .48); c.stroke(); } } fill(c, roof, () => { c.moveTo(x - k, y - k * .06); c.quadraticCurveTo(x - k * .62, y - k * .1, x - k * .5, y - k * .36); c.lineTo(x + k * .5, y - k * .36); c.quadraticCurveTo(x + k * .62, y - k * .1, x + k, y - k * .06); c.quadraticCurveTo(x, y + k * .12, x - k, y - k * .06); }); rect(c, mix(roof, WHITE, .22), x - k * .52, y - k * .4, k * 1.04, k * .055); c.strokeStyle = mix(roof, WHITE, .14); c.lineWidth = k * .014; for (let i = -8; i <= 8; i++) { c.beginPath(); c.moveTo(x + i * k * .056, y - k * .34); c.lineTo(x + i * k * .1, y + k * .015 - Math.abs(i) * k * .006); c.stroke(); } };
    house(w * .16, h * .78, s * .26); house(w * .84, h * .77, s * .28); house(w * .5, h * .86, s * .38); ridge(c, mix(roof, INK, .4), w, h, h * .965, h * .01, R, 5);
  },
  fireworks(c, w, h, [sky, low, a, b, d], R) {
    down(c, w, h, [sky, low]); const s = Math.min(w, h), t = c.getTransform(), k = Math.hypot(t.a, t.b); stars(c, WHITE, w, h * .6, 50, R); c.lineCap = 'round';
    for (const [x, y, r, col] of [[.27, .27, .23, a], [.72, .2, .19, b], [.56, .46, .15, d], [.12, .52, .11, b], [.9, .48, .12, a]]) { glow(c, col, w * x, h * y, s * r * 1.1, '44'); c.save(); c.shadowColor = col; c.shadowBlur = s * .015 * k; for (let ring = 0; ring < 3; ring++) { const n = 12 + ring * 6, q = s * r * (.42 + ring * .29); c.strokeStyle = ring === 1 ? mix(col, WHITE, .5) : col; c.lineWidth = s * .005; for (let i = 0; i < n; i++) { const u = i / n * TAU + ring * .2; c.beginPath(); c.moveTo(w * x + Math.cos(u) * q * .66, h * y + Math.sin(u) * q * .66); c.lineTo(w * x + Math.cos(u) * q, h * y + Math.sin(u) * q); c.stroke(); } } c.restore(); }
    skyline(c, mix(sky, INK, .6), '#FFD86B', w, h, h, R, .2, .22);
  },
  board(c, w, h, [face, wood], R) { const s = Math.min(w, h), m = s * .035; rect(c, wood, 0, 0, w, h); rect(c, mix(wood, INK, .3), m * .7, m * .7, w - m * 1.4, h - m * 1.4); rect(c, face, m, m, w - 2 * m, h - 2 * m); c.save(); c.beginPath(); c.rect(m, m, w - 2 * m, h - 2 * m); c.clip(); for (let i = 0; i < 22; i++) { c.save(); c.translate(R(0, w), R(0, h)); c.rotate(R(-.5, .5)); fill(c, '#FFFFFF07', () => c.ellipse(0, 0, s * R(.15, .5), s * R(.02, .09), 0, 0, TAU)); c.restore(); } for (let i = 0; i < 700; i++) rect(c, '#FFFFFF1C', R(0, w), R(0, h), s * .0016, s * .0016); c.restore(); },
  paper(c, w, h, [face, line, side], R) { const s = Math.min(w, h), g = s * .058; rect(c, face, 0, 0, w, h); for (let y = g * 2.2; y < h; y += g) rect(c, line, 0, y, w, s * .0022); rect(c, side, s * .11, 0, s * .003, h); for (let y = g * 1.6; y < h; y += g * 3) { disc(c, mix(face, INK, .22), s * .05, y, s * .014); disc(c, mix(face, INK, .5), s * .05, y - s * .002, s * .012); } },
  kraft(c, w, h, [face, dark], R) { rect(c, face, 0, 0, w, h); const s = Math.min(w, h); for (let i = 0; i < 1500; i++) { c.save(); c.translate(R(0, w), R(0, h)); c.rotate(R(0, 3.14)); rect(c, (R() < .6 ? dark : WHITE) + '2B', 0, 0, s * R(.003, .016), s * .0014); c.restore(); } },
  marble(c, w, h, [face, vein, gold], R) { rect(c, face, 0, 0, w, h); const s = Math.min(w, h); for (let i = 0; i < 14; i++) glow(c, vein, R(0, w), R(0, h), s * R(.2, .5), '2E'); c.lineCap = 'round'; for (let i = 0; i < 11; i++) { let x = R(-.1, .8) * w, y = R(-.1, 1) * h, t = R(.3, 1); c.beginPath(); c.moveTo(x, y); for (let n = 0; n < 12; n++) { t += R(-.55, .55); x += Math.cos(t) * s * .1; y += Math.sin(t) * s * .1; c.lineTo(x, y); } c.strokeStyle = i % 4 ? vein + '77' : gold; c.lineWidth = s * R(.001, i % 4 ? .005 : .003); c.stroke(); } },
  /** 네모난 집들을 위에서 비스듬히 */
  iso(c, w, h, [bg, a, b, d], R) {
    rect(c, bg, 0, 0, w, h); const s = Math.min(w, h), k = s * .115, X = (i, j) => w / 2 + (i - j) * k, Y = (i, j) => h * .1 + (i + j) * k * .5, n = Math.ceil(Math.max(w, h * 2) / k / 1.3), cols = [a, b, d, mix(a, WHITE, .5), mix(b, WHITE, .45)];
    for (let q = 0; q < n * 2; q++) for (let i = 0; i <= q; i++) { const j = q - i; if (i >= n || j >= n) continue; const x = X(i, j), y = Y(i, j) - h * .16, z = R(), t = z < .2 ? .06 : z < .75 ? R(.3, 1) : R(1, 2.1), col = z < .2 ? mix(bg, a, .25) : cols[R(0, 5) | 0], e = k * .43, H = t * k; if (x < -k || x > w + k || y - H > h + k) continue; poly(c, col, [[x, y - H - e], [x + e * 2, y - H], [x, y - H + e], [x - e * 2, y - H]]); poly(c, mix(col, INK, .2), [[x - e * 2, y - H], [x, y - H + e], [x, y + e], [x - e * 2, y]]); poly(c, mix(col, INK, .4), [[x + e * 2, y - H], [x, y - H + e], [x, y + e], [x + e * 2, y]]); if (t > .5) for (let v = .3; v < t - .2; v += .32) for (const m of [.25, .6]) poly(c, '#FFF1B888', [[x - e * 2 * (1 - m), y - H + e * m + v * k], [x - e * 2 * (1 - m) + e * .4, y - H + e * m + v * k + e * .2], [x - e * 2 * (1 - m) + e * .4, y - H + e * m + v * k + e * .55], [x - e * 2 * (1 - m), y - H + e * m + v * k + e * .35]]); }
  },
  /** 창가의 방 */
  room(c, w, h, [wall, floor, sky, sofa, wood], R) {
    rect(c, wall, 0, 0, w, h); const s = Math.min(w, h), fy = h * .78; rect(c, floor, 0, fy, w, h - fy); rect(c, mix(floor, INK, .15), 0, fy, w, s * .012); const ww = s * .46, wx = w * .5 - ww * .62, wy = h * .14, wh = Math.min(h * .4, s * .52);
    rect(c, WHITE, wx - s * .018, wy - s * .018, ww + s * .036, wh + s * .036); down2(c, wx, wy, ww, wh, sky, mix(sky, WHITE, .6)); c.save(); c.beginPath(); c.rect(wx, wy, ww, wh); c.clip(); cloud(c, WHITE, wx + ww * .3, wy + wh * .3, s * .12); cloud(c, WHITE, wx + ww * .8, wy + wh * .52, s * .1); c.restore(); rect(c, WHITE, wx + ww / 2 - s * .007, wy, s * .014, wh); rect(c, WHITE, wx, wy + wh * .45, ww, s * .014); poly(c, '#FFFFFF30', [[wx, fy], [wx + ww, fy], [wx + ww * 1.5, h], [wx + ww * .4, h]]);
    const sx = w * .5 - s * .1, sy = fy + s * .04, sw = s * .5; const r2 = (col, x, y, a, b, r) => fill(c, col, () => c.roundRect(x, y, a, b, r)); r2(mix(sofa, INK, .14), sx, sy - s * .25, sw, s * .22, s * .035); r2(sofa, sx + s * .03, sy - s * .13, sw - s * .06, s * .12, s * .025); r2(sofa, sx - s * .045, sy - s * .17, s * .09, s * .18, s * .035); r2(sofa, sx + sw - s * .045, sy - s * .17, s * .09, s * .18, s * .035); r2('#FFFFFFCC', sx + s * .07, sy - s * .21, s * .1, s * .1, s * .02); for (const t of [.05, .92]) rect(c, wood, sx + sw * t, sy + s * .005, s * .014, s * .04);
    const lx = w * .5 - s * .34, leaf = '#3E8E5A'; r2(wood, lx - s * .05, fy - s * .06, s * .1, s * .11, s * .012); for (let i = 0; i < 9; i++) { c.save(); c.translate(lx, fy - s * .06); c.rotate(-Math.PI / 2 + (i - 4) * .3); fill(c, i % 2 ? leaf : mix(leaf, INK, .2), () => c.ellipse(s * .13, 0, s * .12, s * .025, 0, 0, TAU)); c.restore(); }
    const px0 = w * .5 + s * .3; rect(c, mix(wall, INK, .5), px0 - s * .085, h * .2, s * .14, s * .18); rect(c, WHITE, px0 - s * .073, h * .2 + s * .012, s * .116, s * .156); disc(c, sofa, px0 - s * .015, h * .2 + s * .09, s * .035);
  },
  /** 어지러운 빛 구슬 */
  bokeh(c, w, h, [a, b, d, e], R) { down(c, w, h, [a, b]); const s = Math.min(w, h); for (let i = 0; i < 34; i++) { const x = R(0, w), y = R(0, h), r = s * R(.03, .13), col = i % 3 ? d : e; disc(c, col + '2E', x, y, r); c.strokeStyle = col + '66'; c.lineWidth = s * .003; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); } },
  /** 도형으로 짠 바닥 */
  mosaic(c, w, h, cols, R) {
    const [bg] = cols, s = Math.min(w, h), n = Math.max(3, Math.round(w / (s / 4))), m = Math.max(3, Math.round(h / (s / 4))), a = w / n, b = h / m; rect(c, bg, 0, 0, w, h);
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const x = i * a, y = j * b, p = cols[1 + (R(0, cols.length - 1) | 0)], q = cols[1 + (R(0, cols.length - 1) | 0)], z = R(0, 7) | 0; rect(c, q === p ? bg : q, x, y, a + 1, b + 1); c.save(); c.beginPath(); c.rect(x, y, a, b); c.clip(); if (z === 0) disc(c, p, x + a / 2, y + b / 2, a / 2, b / 2); if (z === 1) disc(c, p, x, y, a, b); if (z === 2) disc(c, p, x + a, y + b, a, b); if (z === 3) poly(c, p, [[x, y], [x + a, y + b], [x, y + b]]); if (z === 4) { disc(c, p, x + a / 2, y, a / 2, b / 2); disc(c, p, x + a / 2, y + b, a / 2, b / 2); } if (z === 5) { rect(c, p, x, y, a / 2, b / 2); rect(c, p, x + a / 2, y + b / 2, a, b); } if (z === 6) { disc(c, p, x + a / 2, y + b / 2, a / 2, b / 2); disc(c, bg, x + a / 2, y + b / 2, a / 4, b / 4); } c.restore(); }
  },
};
/** 이름과 처음 색. seed는 늘 같은 그림이 나오게 하는 수 */
export const SCENES = {
  pxwinter: { name: '도트 겨울 마을', colors: ['#3F6BDD', '#A9D2FF', '#6E8FE0', '#5677D6', '#FFFFFF', '#4C62D8'] }, pxspring: { name: '도트 봄 마을', colors: ['#57B7F5', '#D9F2FF', '#7CC48A', '#7FA9DB', '#7ED05E', '#A8673A'] },
  pxrain: { name: '도트 비 오는 마을', colors: ['#232C4D', '#54678F', '#36466F', '#2B3860', '#4E8F6A', '#4A3B52'] }, pxautumn: { name: '도트 가을 마을', colors: ['#F08A4B', '#FFE3A8', '#C9744A', '#B0654F', '#E8A93C', '#7A4630'] }, pxnight: { name: '도트 밤 마을', colors: ['#141A46', '#3D3F8F', '#2A2F6E', '#232760', '#3A78B8', '#27306B'] },
  pxspace: { name: '도트 우주', colors: ['#120B33', '#4B2A7B', '#FF8A5B', '#FFD75A'] },
  hall: { name: '그림자 성당', colors: ['#130B2B', '#35206E', '#8F7BFF', '#D9B26A'] }, stone: { name: '보랏빛 돌', colors: ['#1C1238', '#0D0820', '#8F7BFF'] },
  night: { name: '밤의 도시', colors: ['#0E1440', '#4A3B8F', '#2A2B66', '#121537', '#FFD45E'] }, mountain: { name: '산과 해', colors: ['#FF9A6B', '#FFD9A0', '#FFF1C9', '#C96F6B', '#3A2A52'] },
  sea: { name: '노을 바다', colors: ['#FF7E67', '#FFD29B', '#FFF1B8', '#3E7CB1', '#173B63'] }, space: { name: '우주', colors: ['#0A0A24', '#2A1B52', '#F2824F', '#4FA3F2'] }, forest: { name: '숲', colors: ['#BFE3D0', '#8CC3A5', '#4C8F6D', '#1E4D3A', '#FFF3B8'] },
  desert: { name: '사막', colors: ['#F9A65A', '#FFE0A8', '#FFF3CF', '#E8A552', '#7A3E2B'] }, paperhill: { name: '종이 언덕', colors: ['#CDEBFA', '#9FD8C4', '#4FAE8F', '#1F6F63', '#FFD166'] }, ink: { name: '먹 산수', colors: ['#F4EFE3', '#22242B', '#D2372C'] },
  synth: { name: '네온 격자', colors: ['#1B0B3F', '#C2347F', '#FF4F8B', '#38E1FF'] }, stage: { name: '무대 조명', colors: ['#140F2E', '#3B2A6B', '#FF5DA2', '#5AC8FF'] }, pitch: { name: '경기장', colors: ['#2E9E55', '#279149', '#FFFFFF'] },
  village: { name: '눈 내린 마을', colors: ['#14264F', '#3F639E', '#F4F8FF', '#C9584A', '#FFD66B'] }, sky: { name: '하늘과 열기구', colors: ['#6CC5F5', '#DDF3FF', '#FF6F61', '#FFD166'] }, undersea: { name: '바닷속', colors: ['#1F9BC9', '#0B3C6B', '#FF7F6B', '#FFA63D', '#E8CF95'] },
  aurora: { name: '번지는 색', colors: ['#EDE7FF', '#7A8BFF', '#FF9ED2', '#8CE9E0'] }, waves: { name: '흐르는 띠', colors: ['#FFF4E0', '#FFC857', '#FF8552', '#E4436D', '#5B2A86'] }, road: { name: '길', colors: ['#5BB6F0', '#D7F0FF', '#4C9A6A', '#7CC46A', '#4A4E5C'] },
  leaves: { name: '잎 장식', colors: ['#2F6B4F', '#5F9A74', '#A9C9A4', '#D9772B'], clear: true }, blossom: { name: '벚꽃 가지', colors: ['#5B3A32', '#FFC4D6', '#E8527F'], clear: true }, hanok: { name: '달밤 기와집', colors: ['#141B45', '#41508F', '#FFE9A8', '#262B45', '#E9DFC8'] },
  fireworks: { name: '불꽃놀이', colors: ['#0B0F33', '#33276B', '#FF5D73', '#FFD166', '#5AD1FF'] }, board: { name: '칠판', colors: ['#24493C', '#9A6A3E'] }, paper: { name: '공책', colors: ['#FFFDF3', '#BFD6EE', '#F29A9A'] }, kraft: { name: '갈색 종이', colors: ['#D9B98C', '#8A6236'] }, marble: { name: '대리석', colors: ['#F7F5F2', '#A7A3A8', '#C9A24B'] },
  iso: { name: '장난감 도시', colors: ['#DDF1FF', '#FF7A59', '#4D8BFF', '#FFD166'] }, room: { name: '창가의 방', colors: ['#F6DCC4', '#C98F62', '#8FD0F0', '#3F7C85', '#7A4A2B'] }, bokeh: { name: '빛 구슬', colors: ['#2B1055', '#7A2E8E', '#FFC3A0', '#8FD3FF'] }, mosaic: { name: '도형 타일', colors: ['#FFF3DC', '#E4572E', '#17418C', '#F3A712', '#2A9D8F'] },
};
const seeds = new Map(Object.keys(SCENES).map((k, i) => [k, 101 + i * 37]));
/** 원점에서 w×h로. 색이 모자라면 처음 색으로 채운다 */
export function drawScene(c, name, w, h, colors) {
  const key = SCENES[name] ? name : 'mountain', base = SCENES[key].colors;
  c.save(); c.setLineDash([]); c.lineJoin = 'round';
  try { DRAW[key](c, w, h, colors && (key === 'waves' || key === 'mosaic') && colors.length > 2 ? colors : base.map((v, i) => colors?.[i] ?? v), random(seeds.get(key))); } finally { c.restore(); }
}
