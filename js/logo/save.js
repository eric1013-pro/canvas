// 로고를 파일로: 투명 PNG, 배경 있는 PNG, SVG
import { tplOf } from '../templates/index.js';
import { prepare } from '../render/paint.js';
import { clearPng, drawClear, inkBox, renderJob } from '../render/png.js';
import { svgOf } from '../render/svg.js';

/** 저장할 때의 긴 변 */
export const LONG = 2000;
/** 그림이 있는 네모(판의 자리). 비었으면 판 전체 */
export function inkOf(doc, res) {
  const { w, h } = tplOf(doc), c = drawClear({ doc, works: [], res, scale: .5 });
  try { const b = inkBox(c); if (!b) return { x: 0, y: 0, w, h }; const x = Math.max(0, b.x * 2 - 2), y = Math.max(0, b.y * 2 - 2); return { x, y, w: Math.min(w, (b.x + b.w) * 2 + 2) - x, h: Math.min(h, (b.y + b.h) * 2 + 2) - y }; } finally { c.width = c.height = 0; }
}
/** how: clear(투명 PNG), full(배경 있는 PNG), svg. 옮길 수 없는 글자가 있으면 { code: 'missing' } */
export async function logoBlob(doc, store, how, long = LONG) {
  const res = await prepare(doc, [], store), { w, h } = tplOf(doc), page = doc.pages[0];
  if (how === 'full') { const scale = long / Math.max(w, h); return renderJob({ pageIndex: 0, slice: null, w: Math.round(w * scale), h: Math.round(h * scale), scale, dx: 0, dy: 0, bleed: { top: 0, bottom: 0 } }, { doc, works: [], res }); }
  const crop = inkOf(doc, res);
  if (how === 'svg') { const { svg, missing } = await svgOf({ w, h, layers: page.layers, crop, title: doc.name.replace(/ 로고$/, '') }); if (missing.length) throw Object.assign(new Error('글자 없음'), { code: 'missing', missing }); return new Blob([svg], { type: 'image/svg+xml' }); }
  const c = drawClear({ doc, works: [], res, scale: long / Math.max(crop.w, crop.h), crop });
  try { return await clearPng(c); } finally { c.width = c.height = 0; }
}
