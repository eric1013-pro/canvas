import { tplOf } from '../templates/index.js';
import { loadFonts } from './fonts.js';
import { ART } from './art.js';
import { loadImage } from './images.js';
import { Painter, forgetMetrics } from './painter.js';
import { drawLayers } from './layers.js';
import { srcsOf } from '../core/doc.js';
import { layersOf } from '../core/layers.js';
import { onColor, plateFor, WHITE } from '../core/color.js';

const ready = new Set();
/** 그리는 데 필요한 글꼴과 그림을 모두 불러온다. small: 작게 보여 줄 때는 줄인 그림으로 */
export async function prepare(doc, works, store, small = false) {
  const srcs = new Set(srcsOf(doc));
  const fonts = new Set([...tplOf(doc).fonts, ...doc.pages.flatMap(p => layersOf(p).map(l => l.font).filter(Boolean)), ...Object.values(ART).flatMap(a => a.fonts ?? [])].filter(f => !ready.has(f)));
  if (!ready.has('pre')) fonts.add('pre');
  if (fonts.size) { await loadFonts([...fonts]); forgetMetrics(); fonts.forEach(f => ready.add(f)); }
  const images = new Map(), failed = [];
  await Promise.all([...srcs].filter(s => s.startsWith('asset:')).map(async src => { try { images.set(src, await loadImage(src, store, small)); } catch { failed.push(src); } }));
  if (failed.length) throw Object.assign(new Error('그림을 불러오지 못했습니다'), { code: 'image_failed', keys: failed, images });
  return { images };
}
export const workOf = (doc, works) => works.find(w => w.id === doc.workId) ?? { id: doc.workId, name: doc.name, dark: '#333333', bright: '#FFFFFF', private: true, ...doc.workSnap, images: {} };

/** 한 장을 한 번에 그린다. 화면, 저장, 영상이 모두 이 함수를 쓴다. t: 움직이는 양식의 몇 초인지. 안 적으면 가장 좋은 순간 */
export function paint(ctx, { doc, pageIndex, works, res, scale, dx = 0, dy = 0, bleed = { top: 0, bottom: 0 }, hideKey, clear = false, t }) {
  const tpl = tplOf(doc), page = doc.pages[pageIndex], color = doc.color, base = color ?? WHITE;
  const view = { page, work: workOf(doc, works), works, color, on: onColor(base), plate: plateFor(base) };
  ctx.setTransform(scale, 0, 0, scale, dx * scale, dy * scale);
  const p = new Painter(ctx, { w: tpl.w, h: tpl.h, bleed, view, res, hideKey });
  if (!clear) tpl.draw(p, view, t ?? tpl.moves?.still); // clear: 배경 없이 조각만
  drawLayers(p, page);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  return { hits: p.hits, usedArt: p.usedArt };
}
