// 디자인으로 새 작업 만들기. 모든 글과 그림이 조각이라 끝까지 고칠 수 있다.
import { build, fontsOf } from './index.js';
import { measure } from './measure.js';
import { newBoard } from '../ui/blank.js';
import { loadFonts } from '../render/fonts.js';
import { forgetMetrics } from '../render/painter.js';
import { textHeight } from '../render/layers.js';

/** say: 바꿔 넣을 글, name: 작업 이름 */
export async function docOf(design, color, now, say = null, name = design.name) {
  await loadFonts(fontsOf(design));
  forgetMetrics();
  const doc = newBoard(design, now, name), base = doc.pages[0];
  return { ...doc, pages: build(design, color, measure, say).map(({ bg, layers }) => ({ ...structuredClone(base), opts: { bg }, layers: layers.map(l => l.type === 'text' ? { ...l, h: textHeight(l) } : l) })) };
}
