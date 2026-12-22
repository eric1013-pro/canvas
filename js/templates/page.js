import { packOf } from '../core/packs.js';
/** 예시 문구: 사실이 아니라 고쳐 쓰라고 넣은 글 */
export const S = v => ({ v, flag: 'sample' });
/** 아직 정해지지 않은 규칙 문구: 저장 전에 알린다 */
export const R = v => ({ v, flag: 'rule' });

const filled = (v, work) => v.replace(/\{(name|kind|state|line|intro|cta|url)\}/g, (_, k) => work[k] ?? '');
const toText = (t, work) => { const o = typeof t === 'string' ? { v: t } : t; return { v: filled(o.v, work), s: 1, flag: o.flag ?? null }; };

/** 작품의 값으로 채운 새 장 */
export function newPage(tpl, work, kind, works, now) {
  const from = tpl.copy[work.id]?.[kind] ?? packOf(work.id)?.copy[tpl.id]?.[kind] ?? tpl.generic(work, kind), images = tpl.images(work, kind, works), page = {
    kind, layout: tpl.startLayout(work),
    texts: Object.fromEntries(Object.entries(from.texts ?? {}).map(([k, t]) => [k, toText(t, work)])),
    images: Object.fromEntries(Object.entries(images).filter(([, src]) => src).map(([k, src]) => [k, { src, x: 0, y: 0, s: 1 }])),
    lists: structuredClone(from.lists ?? {}), opts: structuredClone(from.opts ?? {}),
  };
  for (const rows of Object.values(page.lists)) for (const r of rows) for (const k in r) if (typeof r[k] === 'string') r[k] = filled(r[k], work);
  tpl.start?.(page, work, works, now);
  return page;
}
