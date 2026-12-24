// 글자를 진짜 글꼴로 잰다. 쓰는 글꼴을 먼저 불러와야 한다.
import { Painter } from '../render/painter.js';
import { weightsOf } from '../render/fonts.js';

const box = (v, w, look) => Painter.prototype.measure.call(null, v, { w, h: Infinity, min: 1, ...look });
export const measure = {
  width: (s, look) => box(s, 1e9, { ...look, size: 100 }).w / 100,
  lines: (v, w, size, look) => box(v, w, { ...look, size }).lines.length,
  /** 그 글꼴에 있는 굵기 가운데 가장 가까운 것 */
  weight: (font, w) => weightsOf(font).reduce((a, b) => Math.abs(b - w) < Math.abs(a - w) ? b : a),
};
