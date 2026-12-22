/** 스튜디오 기울기: 폭에 대한 높이 (E 심볼, 134.64 / 540) */
export const SLOPE = 134.64 / 540;
export const poly = pts => 'M' + pts.map(p => p.join(' ')).join('L') + 'Z';
export const roundRect = (x, y, w, h, r = 0) => { r = Math.min(r, w / 2, h / 2); return r > 0 ? `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z` : `M${x} ${y}h${w}v${h}h${-w}Z`; };
export const random = seed => (a = 0, b = 1) => { seed = seed * 16807 % 2147483647; return a + (b - a) * seed / 2147483647; };
