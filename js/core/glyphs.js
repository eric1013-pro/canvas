// 글자 윤곽선 읽기. tools/outlines.mjs가 만든 파일에서 글자 하나하나의 모양을 꺼낸다. SVG로 저장할 때만 쓴다.
const f5 = n => Math.round(n * 1e5) / 1e5;

/** 수를 차례로 읽는다 */
class Reader {
  constructor(view, at = 0) { this.v = view; this.at = at; }
  u8() { return this.v.getUint8(this.at++); }
  u16() { this.at += 2; return this.v.getUint16(this.at - 2); }
  i16() { this.at += 2; return this.v.getInt16(this.at - 2); }
  u32() { this.at += 4; return this.v.getUint32(this.at - 4); }
  /** WOFF2의 짧은 수 */
  n255() { const c = this.u8(); return c === 253 ? this.u16() : c === 255 ? this.u8() + 253 : c === 254 ? this.u8() + 506 : c; }
}
/** 글자 → 모양 번호 */
function charMap(v) {
  const r = new Reader(v, 2), subs = Array.from({ length: r.u16() }, () => { r.u32(); return r.u32(); }), map = new Map();
  const at = subs.find(o => v.getUint16(o) === 12) ?? subs.find(o => v.getUint16(o) === 4);
  if (v.getUint16(at) === 12) { const s = new Reader(v, at + 12); for (let n = s.u32(); n--;) { const a = s.u32(), z = s.u32(), g = s.u32(); for (let c = a; c <= z; c++) map.set(c, g + c - a); } return map; }
  const n = v.getUint16(at + 6) / 2, get = (k, i) => v.getUint16(at + 14 + k * 2 * n + (k ? 2 : 0) + 2 * i);
  for (let i = 0; i < n; i++) for (let c = get(1, i), z = get(0, i); c <= z && c < 0xFFFF; c++) {
    const o = get(3, i), g = o ? v.getUint16(at + 16 + 6 * n + 2 * i + o + 2 * (c - get(1, i))) : c;
    if (g || !o) map.set(c, g + get(2, i) & 0xFFFF);
  }
  return map;
}
/** 점 하나의 움직임이 차지하는 바이트 수 */
const sizeOf = f => f < 84 ? 1 : f < 120 ? 2 : f < 124 ? 3 : 4;
const sign = (f, n) => f & 1 ? n : -n;
/** WOFF2가 짧게 적은 점의 움직임 */
function step(f, r) {
  const a = r.u8();
  if (f < 10) return [0, sign(f, ((f & 14) << 7) + a)];
  if (f < 20) return [sign(f, ((f - 10 & 14) << 7) + a), 0];
  if (f < 84) { const b = f - 20; return [sign(f, 1 + (b & 48) + (a >> 4)), sign(f >> 1, 1 + ((b & 12) << 2) + (a & 15))]; }
  const c = r.u8();
  if (f < 120) { const b = f - 84; return [sign(f, 1 + (b / 12 << 8) + a), sign(f >> 1, 1 + ((b % 12 >> 2) << 8) + c)]; }
  const d = r.u8();
  if (f < 124) return [sign(f, (a << 4) + (c >> 4)), sign(f >> 1, ((c & 15) << 8) + d)];
  return [sign(f, (a << 8) + c), sign(f >> 1, (d << 8) + r.u8())];
}

function openOne(bytes, at) {
  const top = new DataView(bytes.buffer, bytes.byteOffset + at), [cl, wl, gl] = [0, 4, 8].map(o => top.getUint32(o)), unit = top.getUint16(12), longs = top.getUint16(14);
  const part = (o, n) => new DataView(bytes.buffer, bytes.byteOffset + at + 16 + o, n), map = charMap(part(0, cl)), wide = part(cl, wl), v = part(cl + wl, gl);
  const num = v.getUint16(4), start = []; let sum = 36; for (let i = 0; i < 7; i++) { start.push(sum); sum += v.getUint32(8 + 4 * i); }
  let spots = null;
  /** 모양마다 흐름 안의 자리. 앞에서부터 차례로만 알 수 있어서 한 번에 센다 */
  function index() {
    const [con, pts, flg, gly, cmp] = start.map(s => new Reader(v, s)); spots = new Int32Array(num * 5);
    for (let i = 0; i < num; i++) {
      const n = con.i16(); spots.set([n, pts.at, flg.at, gly.at, cmp.at], i * 5);
      if (n > 0) { let p = 0; for (let k = 0; k < n; k++) p += pts.n255(); for (; p--;) gly.at += sizeOf(flg.u8() & 127); gly.n255(); }
      if (n < 0) { let f, code = false; do { f = cmp.u16(); cmp.at += 2 + (f & 1 ? 4 : 2) + (f & 8 ? 2 : f & 64 ? 4 : f & 128 ? 8 : 0); code ||= !!(f & 256); } while (f & 32); if (code) gly.n255(); }
    }
  }
  /** 점의 고리들: [[x, y, 곡선 위인지], ...] */
  function rings(g, deep = 0) {
    spots ?? index();
    if (g >= num || deep > 6) return [];
    const [n, p, f, y, c] = spots.subarray(g * 5, g * 5 + 5), out = [];
    if (n > 0) {
      const pts = new Reader(v, p), flg = new Reader(v, f), gly = new Reader(v, y), sizes = Array.from({ length: n }, () => pts.n255()); let px = 0, py = 0;
      for (const size of sizes) out.push(Array.from({ length: size }, () => { const flag = flg.u8(), [dx, dy] = step(flag & 127, gly); px += dx; py += dy; return [px, py, !(flag & 128)]; }));
    } else if (n < 0) {
      const r = new Reader(v, c), f14 = () => r.i16() / 16384; let flag;
      do {
        flag = r.u16(); const kid = r.u16(), dx = flag & 1 ? r.i16() : r.u8() << 24 >> 24, dy = flag & 1 ? r.i16() : r.u8() << 24 >> 24;
        let [a, b, k, d] = [1, 0, 0, 1]; if (flag & 8) a = d = f14(); else if (flag & 64) { a = f14(); d = f14(); } else if (flag & 128) { a = f14(); b = f14(); k = f14(); d = f14(); }
        for (const ring of rings(kid, deep + 1)) out.push(ring.map(([x, y, on]) => [a * x + k * y + (flag & 2 ? dx : 0), b * x + d * y + (flag & 2 ? dy : 0), on]));
      } while (flag & 32);
    }
    return out;
  }
  const at2 = ([x, y]) => `${f5(x / unit)} ${f5(-y / unit)}`, half = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, true];
  function draw(ring) {
    if (ring.length < 2) return '';
    const i = ring.findIndex(p => p[2]), all = i < 0 ? [half(ring.at(-1), ring[0]), ...ring] : [...ring.slice(i), ...ring.slice(0, i)]; let d = 'M' + at2(all[0]);
    for (let k = 1; k < all.length; k++) {
      if (all[k][2]) { d += 'L' + at2(all[k]); continue; }
      const next = all[k + 1] ?? all[0]; d += `Q${at2(all[k])} ${at2(next[2] ? next : half(all[k], next))}`; if (next[2] && k + 1 < all.length) k++;
    }
    return d + 'Z';
  }
  return { end: at + 16 + cl + wl + gl, glyph(cp) { const g = map.get(cp); return g ? { d: rings(g).map(draw).join(''), w: wide.getUint16(Math.min(g, longs - 1) * 2) / unit } : null; } };
}
/** 풀어 놓은 파일. glyph(글자 번호) → { d: 모양, w: 폭 }. 글자 크기가 1이고 기준선이 0이다. 없는 글자는 null */
export function openFaces(bytes) {
  const list = []; let at = 1;
  for (let n = bytes[0]; n--;) { const f = openOne(bytes, at); list.push(f); at = f.end; }
  return { glyph(cp) { for (const f of list) { const g = f.glyph(cp); if (g) return g; } return null; } };
}
