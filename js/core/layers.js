// 조각: 판 위에 마음대로 놓는 글자, 그림, 도형, 선, 스티커, 무늬, 장면. 장의 layers에 아래에 있는 것부터 담긴다.
// x, y는 조각의 가운데, w, h는 돌리기 전 크기, rot은 도(시계 방향). 모든 함수는 새 문서를 돌려준다.
import { newId } from './doc.js';

export const MAX_LAYERS = 200, MIN_SIDE = 8;
const RAD = Math.PI / 180, fine = n => Math.round(n * 1000) / 1000;

export const layersOf = page => page.layers ?? [];
const put = (doc, i, layers) => ({ ...doc, pages: doc.pages.map((p, n) => n === i ? { ...p, layers } : p) });
const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);

/** 처음 값. u는 1080 판을 1로 본 판의 크기 */
const START = {
  text: ({ w }, u) => ({ w: w * .72, h: 90 * u, v: '글자를 적으세요', font: 'pre', weight: 700, size: 72 * u, color: '#0B0A16', align: 'center', lh: 1.25, track: 0, plate: null, shape: 'box', sw: .16, sx: .06, sy: .06, skew: 0 }),
  image: (_, u) => ({ w: 480 * u, h: 480 * u, src: null, r: 0 }),
  shape: (_, u) => ({ w: 320 * u, h: 320 * u, kind: 'rect', fill: '#1F75FF', stroke: null, lw: 8 * u, r: 0, ga: 90 }),
  line: ({ w }, u) => ({ w: w * .5, h: 40 * u, color: '#0B0A16', lw: 8 * u, dash: false, ends: 'none' }),
  sticker: (_, u) => ({ w: 260 * u, h: 260 * u, name: 'star', color: '#FFC92B' }),
  pattern: ({ w, h }, u) => ({ w, h, name: 'dots', color: '#0B0A16', back: null, cell: 40 * u, r: 0 }),
  scene: ({ w, h }) => ({ w, h, name: 'mountain', colors: null, r: 0 }),
};
export function makeLayer(type, board, values = {}) {
  const u = Math.min(board.w, board.h) / 1080, start = Object.fromEntries(Object.entries(START[type](board, u)).map(([k, v]) => [k, typeof v === 'number' ? fine(v) : v]));
  return { id: newId().slice(0, 10), type, x: board.w / 2, y: board.h / 2, rot: 0, alpha: 1, lock: false, ...start, ...values };
}

const HEX = /^#[0-9A-F]{6}$/i, COLORS = new Set(['color', 'fill', 'stroke', 'plate', 'back', 'fill2', 'shadow', 'glow', 'stroke2']), KEEP = new Set(['flag', 'from', 'fromName', 'stroke', 'plate', 'fill', 'fill2', 'shadow', 'glow', 'stroke2']);
/** 값마다의 끝: 벗어나면 끝값으로 */
const RANGE = { sw: [0, 1], sx: [-1, 1], sy: [-1, 1], skew: [-45, 45], cell: [2, 2000], ga: [0, 360] };
export const isColor = v => typeof v === 'string' && HEX.test(v);
/** 올린 그림이거나 앱이 가진 그림인지 */
export const isSrc = v => typeof v === 'string' && /^(asset|art):/.test(v);
/** 밖에서 온 조각을 살펴 새 조각으로. 이상한 값은 처음 값으로 바꾸고, 알 수 없는 것은 null. fonts: 쓸 수 있는 글꼴 */
export function soundLayer(raw, board, fonts) {
  if (raw === null || typeof raw !== 'object' || !Object.hasOwn(START, raw.type)) return null;
  const out = makeLayer(raw.type, board), size = n => Number.isFinite(n) && n > 0 && n < 1e5;
  if (![raw.x, raw.y, raw.rot ?? 0].every(n => Number.isFinite(n) && Math.abs(n) < 1e6) || !size(raw.w) || !size(raw.h)) return null;
  for (const [k, v] of Object.entries(raw)) {
    const was = out[k];
    if (k === 'id' || k === 'type' || !(Object.hasOwn(out, k) || KEEP.has(k))) continue;
    if (k === 'src') { if (raw.type === 'image' && isSrc(v)) out.src = v; continue; }
    if (k === 'colors') { out.colors = Array.isArray(v) && v.length <= 8 && v.every(isColor) ? [...v] : null; continue; }
    if (RANGE[k]) { if (Number.isFinite(v)) out[k] = Math.max(RANGE[k][0], Math.min(RANGE[k][1], v)); continue; }
    if (COLORS.has(k)) { if (isColor(v) || ((k === 'shadow' || k === 'glow') && typeof v === 'string' && /^#[0-9A-F]{8}$/i.test(v)) || (v === null && k !== 'color')) out[k] = v; } else if (typeof was === 'number') { if (Number.isFinite(v) && v >= (k === 'track' || k === 'x' || k === 'y' ? -1e6 : k === 'size' || k === 'lh' || k === 'weight' ? .1 : 0)) out[k] = v; } else if (typeof was === 'boolean') out[k] = v === true; else if (typeof v === 'string') out[k] = v.slice(0, 5000);
  }
  out.alpha = Math.min(1, out.alpha);
  if (out.font && fonts && !fonts.includes(out.font)) out.font = 'pre';
  return out;
}

export const findLayer = (page, id) => layersOf(page).find(l => l.id === id);
export const addLayer = (doc, i, layer) => { const list = layersOf(doc.pages[i]); return list.length >= MAX_LAYERS ? doc : put(doc, i, [...list, layer]); };
export function setLayer(doc, i, id, change) {
  const list = layersOf(doc.pages[i]), old = list.find(l => l.id === id);
  if (!old || Object.entries(change).every(([k, v]) => same(old[k], v))) return doc;
  return put(doc, i, list.map(l => l === old ? { ...l, ...change } : l));
}
export function removeLayers(doc, i, ids) {
  const list = layersOf(doc.pages[i]), rest = list.filter(l => !ids.includes(l.id));
  return rest.length === list.length ? doc : put(doc, i, rest);
}
/** 조각들을 새 id로 더한다. 붙여넣기와 복사가 함께 쓴다. */
export function pasteLayers(doc, i, layers, by = 24) {
  const list = layersOf(doc.pages[i]), made = layers.slice(0, MAX_LAYERS - list.length).map(l => ({ ...structuredClone(l), id: newId().slice(0, 10), x: l.x + by, y: l.y + by, lock: false }));
  return { doc: made.length ? put(doc, i, [...list, ...made]) : doc, ids: made.map(l => l.id) };
}
export const copyLayers = (doc, i, ids) => pasteLayers(doc, i, layersOf(doc.pages[i]).filter(l => ids.includes(l.id)));
export function orderLayer(doc, i, id, how) {
  const list = layersOf(doc.pages[i]), at = list.findIndex(l => l.id === id), last = list.length - 1;
  const to = { front: last, up: Math.min(last, at + 1), down: Math.max(0, at - 1), back: 0 }[how];
  if (at < 0 || to === at) return doc;
  const next = [...list], [l] = next.splice(at, 1);
  next.splice(to, 0, l);
  return put(doc, i, next);
}
export function moveLayers(doc, i, ids, dx, dy) {
  const list = layersOf(doc.pages[i]), go = l => ids.includes(l.id) && !l.lock;
  return (dx || dy) && list.some(go) ? put(doc, i, list.map(l => go(l) ? { ...l, x: fine(l.x + dx), y: fine(l.y + dy) } : l)) : doc;
}

/**
 * 손잡이를 dx, dy만큼 끌었을 때의 값. [sx, sy]는 잡은 손잡이(-1, 0, 1). 반대쪽은 제자리에 있다.
 * 글은 모서리로 끌면 글자 크기가 함께 바뀌고, 옆으로 끌면 폭만 바뀐다.
 */
export function resize(l, [sx, sy], dx, dy, keep) {
  const a = l.rot * RAD, c = Math.cos(a), s = Math.sin(a), lx = dx * c + dy * s, ly = -dx * s + dy * c, corner = sx !== 0 && sy !== 0;
  let w = l.w + sx * lx, h = l.h + sy * ly, k = 1;
  if (keep || (l.type === 'text' && corner)) {
    k = corner ? (w * l.w + h * l.h) / (l.w ** 2 + l.h ** 2) : sx ? w / l.w : h / l.h;
    k = Math.max(k, MIN_SIDE / Math.min(l.w, l.h));
    w = l.w * k; h = l.h * k;
  } else { w = Math.max(MIN_SIDE, w); h = Math.max(MIN_SIDE, h); }
  const mx = sx * (w - l.w) / 2, my = sy * (h - l.h) / 2;
  return { x: fine(l.x + mx * c - my * s), y: fine(l.y + mx * s + my * c), w: fine(w), h: fine(h), ...(l.type === 'text' && k !== 1 && { size: fine(l.size * k) }) };
}
/** 0~359도. 15도마다 4도 안이면 붙는다. free면 붙지 않는다 */
export function turn(deg, free = false) {
  const d = ((deg % 360) + 360) % 360, step = Math.round(d / 15) * 15;
  return Math.round((!free && Math.abs(d - step) < 4 ? step : d) * 10) / 10 % 360;
}
/** 돌린 뒤의 바깥 네모 */
export function boxOf({ x, y, w, h, rot }) {
  const c = Math.abs(Math.cos(rot * RAD)), s = Math.abs(Math.sin(rot * RAD)), hw = (w * c + h * s) / 2, hh = (w * s + h * c) / 2;
  return { l: fine(x - hw), t: fine(y - hh), r: fine(x + hw), b: fine(y + hh) };
}
/** 고른 조각들을 그 바깥 네모에 맞춰 줄 세운다. 잠근 것은 그대로 둔다 */
export function alignLayers(doc, i, ids, how) {
  const mine = layersOf(doc.pages[i]).filter(l => ids.includes(l.id));
  if (mine.length < 2) return doc;
  const all = union(mine.map(boxOf)), across = ['left', 'center', 'right'].includes(how);
  return mine.filter(l => !l.lock).reduce((d, l) => {
    const b = boxOf(l), by = { left: all.l - b.l, center: (all.l + all.r - b.l - b.r) / 2, right: all.r - b.r, top: all.t - b.t, middle: (all.t + all.b - b.t - b.b) / 2, bottom: all.b - b.b }[how];
    return moveLayers(d, i, [l.id], across ? by : 0, across ? 0 : by);
  }, doc);
}
export const union = boxes => boxes.reduce((a, b) => ({ l: Math.min(a.l, b.l), t: Math.min(a.t, b.t), r: Math.max(a.r, b.r), b: Math.max(a.b, b.b) }));

/** 한 방향의 맞춤: 가장 가까운 자리까지의 거리와, 맞춘 뒤 겹치는 선들 */
function line(mine, targets, near) {
  let d = 0, best = near + .001;
  for (const m of mine) for (const t of targets) if (Math.abs(t - m) < best) { best = Math.abs(t - m); d = t - m; }
  return { d, at: best > near ? [] : [...new Set(targets.filter(t => mine.some(m => Math.abs(m + d - t) < .5)))].sort((a, b) => a - b) };
}
const three = (a, b) => [a, (a + b) / 2, b];
/** 옮기는 네모가 판과 다른 조각의 가운데, 가장자리에 붙는 거리와 맞춤선 */
export function guides(box, others, board, near) {
  const x = line(three(box.l, box.r), [...three(0, board.w), ...others.flatMap(o => three(o.l, o.r))], near), y = line(three(box.t, box.b), [...three(0, board.h), ...others.flatMap(o => three(o.t, o.b))], near);
  return { dx: x.d, dy: y.d, lines: [...x.at.map(x => ({ x })), ...y.at.map(y => ({ y }))] };
}
