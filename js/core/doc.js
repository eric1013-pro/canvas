// 작업 하나의 값을 고치는 함수들. 모두 새 값을 돌려주고 받은 값은 그대로 둔다.
import { newPage } from '../templates/page.js';
import { startColor } from './color.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), swap = (list, i, v) => list.map((o, n) => n === i ? v : o);
const move = (list, from, to) => { const l = [...list], [o] = l.splice(from, 1); l.splice(clamp(to, 0, l.length), 0, o); return l; };
const page = (doc, i, change) => ({ ...doc, pages: swap(doc.pages, i, { ...doc.pages[i], ...change }) });
export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => (b % 36).toString(36)).join('');

/** 작품이 지워져도 알 수 있게 문서에 남기는 값 */
export const snap = w => ({ name: w.name, private: w.private, dark: w.dark, bright: w.bright, ...(w.maker && { maker: w.maker }) });
export function newDoc(tpl, work, works, now) {
  const at = now.toISOString();
  return { v: 1, id: newId(), name: `${work.name} ${tpl.name}`, workId: work.id, workSnap: snap(work), tpl: tpl.id, color: startColor(tpl, work),
    pages: tpl.kinds.map(kind => newPage(tpl, work, kind, works, now)), created: at, edited: at, rev: null };
}
// --- 글
export function setText(doc, i, key, v) {
  const [list, n, field, at] = key.split('.');
  if (field) { // 역처럼 줄 안에 목록이 있으면: 번호가 있으면 하나만, 없으면 한 줄에 하나씩
    const old = doc.pages[i].lists[list][n]?.[field];
    return listSet(doc, i, list, +n, { [field]: !Array.isArray(old) ? v : at === undefined ? v.split('\n') : swap(old, +at, v.replace(/\n/g, ' ')) });
  }
  const texts = doc.pages[i].texts, t = texts[key] ?? { v: '', s: 1, flag: null };
  return t.v === v ? doc : page(doc, i, { texts: { ...texts, [key]: { ...t, v, flag: null } } });
}
export function setTextScale(doc, i, key, s) { const texts = doc.pages[i].texts; return page(doc, i, { texts: { ...texts, [key]: { ...texts[key], s: clamp(s, .6, 1.4) } } }); }
// --- 그림
export function setImage(doc, i, key, change) {
  const images = doc.pages[i].images, old = images[key] ?? { src: null, x: 0, y: 0, s: 1 }, fresh = change.src !== undefined && change.src !== old.src ? { x: 0, y: 0, s: 1 } : {};
  const next = { ...old, ...fresh, ...change }; next.s = clamp(next.s, .5, 1.7);
  return page(doc, i, { images: { ...images, [key]: next } });
}
export function dropImage(doc, i, key) { const { [key]: gone, ...images } = doc.pages[i].images; return gone ? page(doc, i, { images }) : doc; }
export const resetImage = (doc, i, key) => setImage(doc, i, key, { x: 0, y: 0, s: 1 });
// --- 모양
export const setColor = (doc, color) => ({ ...doc, color });
export const setLayout = (doc, i, layout) => page(doc, i, { layout });
const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
export const setOpt = (doc, i, key, value) => same(doc.pages[i].opts[key], value) ? doc : page(doc, i, { opts: { ...doc.pages[i].opts, [key]: value } });
// --- 목록
const list = (doc, i, key, rows) => page(doc, i, { lists: { ...doc.pages[i].lists, [key]: rows } });
export function listSet(doc, i, key, n, change) {
  const rows = doc.pages[i].lists[key], row = rows[n];
  return Object.entries(change).every(([k, v]) => same(row[k], v)) ? doc : list(doc, i, key, swap(rows, n, { ...row, ...change, flag: null }));
}
/** 줄이 자기 그림 칸(row.img)을 가지면 그림도 함께 더하고 뺀다 */
export const listAdd = (doc, i, slot, row, src) => { const rows = doc.pages[i].lists[slot.key] ?? []; if (rows.length >= slot.max) return doc; const d = list(doc, i, slot.key, [...rows, row]); return row.img ? setImage(d, i, row.img, { src }) : d; };
export const listRemove = (doc, i, slot, n) => { const rows = doc.pages[i].lists[slot.key]; if (rows.length <= slot.min) return doc; const d = list(doc, i, slot.key, rows.filter((_, k) => k !== n)), { [rows[n].img]: gone, ...images } = d.pages[i].images; return gone ? page(d, i, { images }) : d; };
export const listMove = (doc, i, key, from, to) => list(doc, i, key, move(doc.pages[i].lists[key], from, to));
// --- 장: 1~10장. 장이 하나인 양식(kind가 main)은 늘리지 않는다.
export const MAX_PAGES = 10;
const canGrow = doc => doc.pages.length < MAX_PAGES && doc.pages[0].kind !== 'main';
const insert = (doc, after, p) => ({ ...doc, pages: [...doc.pages.slice(0, after + 1), p, ...doc.pages.slice(after + 1)] });
export const addPage = (doc, after, kind, tpl, work, works, now) => canGrow(doc) ? insert(doc, after, newPage(tpl, work, kind, works, now)) : doc;
export const copyPage = (doc, i) => canGrow(doc) ? insert(doc, i, structuredClone(doc.pages[i])) : doc;
export const removePage = (doc, i) => doc.pages.length > 1 ? { ...doc, pages: doc.pages.filter((_, n) => n !== i) } : doc;
export const movePage = (doc, from, to) => ({ ...doc, pages: move(doc.pages, from, to) });
// --- 저장된 값
/** 작업의 모든 장과 조각이 쓰는 그림 */
export const srcsOf = doc => doc.pages.flatMap(p => [...Object.values(p.images).map(i => i.src), ...(p.layers ?? []).map(l => l.src)]).filter(Boolean);
/** 작업이나 작품이 쓰는, 올린 그림의 id */
export function imageIds(o) {
  const srcs = o.pages ? srcsOf(o) : [o.images?.hero, ...(o.images?.cast ?? []), ...(o.images?.screens ?? [])];
  return new Set(srcs.filter(s => s?.startsWith('asset:')).map(s => s.slice(6)));
}
export function migrate(raw) { if (raw?.v !== 1) throw Object.assign(new Error('이 앱이 모르는 형식의 작업입니다'), { code: 'unknown_version' }); return raw; }
