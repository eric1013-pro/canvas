import { byId } from '../templates/index.js';
import { loadFonts } from './fonts.js';
import { ART } from './art.js';
import { loadImage } from './images.js';
import { loadBrand } from './brand.js';
import { Painter, forgetMetrics } from './painter.js';
import { onColor, plateFor, WHITE } from '../core/color.js';

const ready = new Set();
/** 그리는 데 필요한 글꼴, 그림, 로고를 모두 불러온다. */
export async function prepare(doc, works, store) {
  const srcs = new Set(doc.pages.flatMap(p => Object.values(p.images).map(i => i.src)));
  const fonts = new Set([...byId(doc.tpl).fonts, ...Object.values(ART).flatMap(a => a.fonts ?? [])].filter(f => !ready.has(f)));
  if (!ready.has('pre')) fonts.add('pre');
  if (fonts.size) { await loadFonts([...fonts]); forgetMetrics(); fonts.forEach(f => ready.add(f)); }
  await loadBrand();
  const images = new Map(), failed = [];
  await Promise.all([...srcs].filter(s => s?.startsWith('asset:')).map(async src => { try { images.set(src, await loadImage(src, store)); } catch { failed.push(src); } }));
  if (failed.length) throw Object.assign(new Error('그림을 불러오지 못했습니다'), { code: 'image_failed', keys: failed, images });
  return { images };
}
export const workOf = (doc, works) => works.find(w => w.id === doc.workId) ?? { id: doc.workId, name: doc.name, dark: '#333333', bright: '#FFFFFF', private: true, ...doc.workSnap, images: {} };

/** 한 장을 한 번에 그린다. 화면, 저장, 나중의 영상이 모두 이 함수를 쓴다. */
export function paint(ctx, { doc, pageIndex, works, res, scale, dx = 0, dy = 0, bleed = { top: 0, bottom: 0 }, hideKey }) {
  const tpl = byId(doc.tpl), page = doc.pages[pageIndex], color = doc.color, base = color ?? WHITE;
  const view = { page, work: workOf(doc, works), works, color, on: onColor(base), plate: plateFor(base) };
  ctx.setTransform(scale, 0, 0, scale, dx * scale, dy * scale);
  const p = new Painter(ctx, { w: tpl.w, h: tpl.h, bleed, view, res, hideKey });
  tpl.draw(p, view);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  return { hits: p.hits, usedArt: p.usedArt };
}
