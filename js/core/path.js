// 모양 글(path)을 다루는 함수
const COUNT = { M: 2, L: 2, T: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, A: 7, Z: 0 };
const NUMBER = /-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi;

/** 가로로 sx배, 세로로 sy배 늘리고 dx, dy만큼 옮긴다 */
export function movePath(d, sx, sy, dx, dy) {
  return d.replace(/([a-z])([^a-df-z]*)/gi, (_, cmd, rest) => {
    const kind = cmd.toUpperCase(), fixed = cmd === kind, n = (rest.match(NUMBER) ?? []).map(Number), size = COUNT[kind];
    if (!size) return cmd;
    return cmd + n.map((v, i) => {
      const k = i % size;
      if (kind === 'H') return v * sx + (fixed ? dx : 0);
      if (kind === 'V') return v * sy + (fixed ? dy : 0);
      if (kind === 'A') {
        if (k === 0) return v * Math.abs(sx);
        if (k === 1) return v * Math.abs(sy);
        if (k === 2) { if (v % 180 && Math.abs(sx) !== Math.abs(sy)) throw new Error('돌린 타원은 한쪽으로만 늘릴 수 없습니다'); return v; }
        if (k === 3) return v;
        if (k === 4) return sx * sy < 0 ? 1 - v : v;
        return k === 5 ? v * sx + (fixed ? dx : 0) : v * sy + (fixed ? dy : 0);
      }
      return k % 2 ? v * sy + (fixed ? dy : 0) : v * sx + (fixed ? dx : 0);
    }).join(' ');
  });
}
/** 수의 자릿수를 줄인다 */
export const tidy = (d, digits = 2) => { const k = 10 ** digits; return d.replace(NUMBER, n => String(Math.round(n * k) / k || 0)); };
