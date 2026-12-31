// 작업을 파일로 내보내고 불러온다. 파일은 zip이고 안에 canvas.json과 쓰인 그림이 들어 있다.
import { zipStore, zipRead } from '../core/zip.js';
import { picSize, tooBig } from '../core/picsize.js';
import { imageIds, newId, MAX_PAGES } from '../core/doc.js';
import { brandSrcs, soundBrand } from '../core/brand.js';
import { soundLayer, isColor, isSrc, MAX_LAYERS } from '../core/layers.js';
import { FONTS } from '../render/fonts.js';
import { byId, tplOf } from '../templates/index.js';
import { BOARD_MIN, BOARD_MAX } from '../templates/free.js';
import { prepare, paint } from '../render/paint.js';

const LIST = 'canvas.json', bad = () => Object.assign(new Error('CANVAS에서 내보낸 파일이 아니거나 파일이 상했습니다.'), { code: 'bad_file' });

/** { blob, missing: 찾지 못해 빼놓은 그림의 수 }. brands: 함께 넣을 내 브랜드 */
export async function packDocs(docs, store, now = new Date(), brands = []) {
  const files = [], images = {};
  let missing = 0;
  const info = new Map((await store.listImages().catch(() => [])).map(i => [i.id, i]));
  for (const id of new Set([...docs.flatMap(d => [...imageIds(d)]), ...brands.flatMap(b => [...brandSrcs(b)].filter(s => s.startsWith('asset:')).map(s => s.slice(6)))])) {
    try { const { blob } = await store.imageBlob(id), { name = '', alpha } = info.get(id) ?? {}; files.push({ name: 'images/' + id, bytes: new Uint8Array(await blob.arrayBuffer()) }); images[id] = { type: blob.type, name, alpha }; } catch { missing++; }
  }
  const text = JSON.stringify({ app: 'canvas', v: 1, at: now.toISOString(), docs: docs.map(({ rev, trashed, ...d }) => d), ...(brands.length && { brands }), images });
  return { blob: new Blob([zipStore([{ name: LIST, bytes: new TextEncoder().encode(text) }, ...files], now)], { type: 'application/zip' }), missing };
}

// --- 불러오기. 파일은 누가 고쳤을 수도 있으므로 모양을 하나하나 본다.
const box = v => v !== null && typeof v === 'object' && !Array.isArray(v), str = (v, or) => typeof v === 'string' ? v.slice(0, 200) : or, side = n => Number.isInteger(n) && n >= BOARD_MIN && n <= BOARD_MAX;
const FACES = FONTS.map(([id]) => id), num = (v, or, lo = -1e5, hi = 1e5) => Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : or, text = v => typeof v === 'string' ? v.slice(0, 5000) : null, tint = (v, or) => isColor(v) ? v : or;
const each = (o, fn) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, fn(v)])), soundText = t => ({ v: t.v.slice(0, 5000), s: num(t.s, 1, .6, 1.4), flag: text(t.flag) });
const soundImage = ({ src, x, y, s, from, fromName }) => ({ src: isSrc(src) ? src : null, x: num(x, 0), y: num(y, 0), s: num(s, 1, .5, 1.7), ...(text(from) && { from, fromName: text(fromName) ?? '비공개 작품' }) });
/** 목록과 고르기의 값. 숫자는 그릴 수 있는 크기로 */
const soundValue = v => typeof v === 'number' ? num(v, 0) : typeof v === 'string' ? v.slice(0, 5000) : Array.isArray(v) ? v.slice(0, 50).map(soundValue) : box(v) ? each(v, soundValue) : v;
/** 쓸 수 있는 작업이면 새 id를 붙여 돌려준다. 아니면 null */
function sound(raw, now, alone) {
  if (!box(raw) || raw.v !== 1 || !byId(raw.tpl) || !Array.isArray(raw.pages) || !raw.pages.length || raw.pages.length > MAX_PAGES) return null;
  const free = raw.tpl === 'free', size = free ? raw.size : undefined, at = now.toISOString(), was = Date.parse(raw.edited), snap = box(raw.workSnap) ? raw.workSnap : {};
  if (free && !(box(size) && side(size.w) && side(size.h))) return null;
  const doc = { v: 1, id: newId(), name: str(raw.name, '불러온 작업'), workId: str(raw.workId, 'none'), workSnap: { name: str(snap.name, 'CANVAS'), private: snap.private === true, dark: tint(snap.dark, '#1F75FF'), bright: tint(snap.bright, '#FFC92B'), ...(typeof snap.maker === 'string' && snap.maker.trim() && { maker: snap.maker.slice(0, 40) }) }, tpl: raw.tpl, ...(free && { size: { w: size.w, h: size.h } }), color: tint(raw.color, null), created: str(raw.created, at), edited: !alone && was < now ? new Date(was).toISOString() : at, // 여럿을 되살릴 때는 고친 차례를 지킨다
    rev: null }, board = tplOf(doc);
  doc.pages = raw.pages.map(p => {
    if (!box(p) || !board.kinds.includes(p.kind) || !['texts', 'images', 'lists', 'opts'].every(k => box(p[k]))) return null;
    if (!Object.values(p.texts).every(t => box(t) && typeof t.v === 'string') || !Object.values(p.images).every(box) || !Object.values(p.lists).every(l => Array.isArray(l) && l.every(box))) return null;
    const layers = (Array.isArray(p.layers) ? p.layers : []).slice(0, MAX_LAYERS).map(l => soundLayer(l, board, FACES)), opts = soundValue(p.opts);
    if ('bg' in opts) opts.bg = tint(opts.bg, '#FFFFFF');
    return layers.includes(null) ? null : { kind: p.kind, layout: Number.isInteger(p.layout) ? p.layout : 0, texts: each(p.texts, soundText), images: each(p.images, soundImage), lists: soundValue(p.lists), opts, ...(layers.length && { layers }) };
  });
  return doc.pages.includes(null) ? null : doc;
}
const swap = (doc, map) => { const to = src => src?.startsWith?.('asset:') ? map.get(src.slice(6)) ?? null : src; return { ...doc, pages: doc.pages.map(p => ({ ...p, images: Object.fromEntries(Object.entries(p.images).map(([k, im]) => [k, { ...im, src: to(im.src) }])), ...(p.layers && { layers: p.layers.map(l => l.type === 'image' ? { ...l, src: to(l.src) } : l) }) })) }; };
/** 작게 한 번 그려 본다. 그리다 멈추는 작업은 들이지 않는다 */
async function draws(doc, works, store) {
  const tpl = tplOf(doc), canvas = document.createElement('canvas'), scale = 60 / Math.max(tpl.w, tpl.h);
  canvas.width = canvas.height = 60;
  try { const res = await prepare(doc, works, store, true); doc.pages.forEach((p, pageIndex) => { tpl.slots(p); paint(canvas.getContext('2d'), { doc, pageIndex, works, res, scale }); }); return true; } catch (e) { if (e.code === 'font_failed') throw e; return false; }
}

/** mine: 이미 있는 내 브랜드. 같은 것이 파일에도 있으면 있는 것을 그대로 둔다. { added: 들인 작업의 수, skipped: 읽지 못해 건너뛴 수, brands: 들인 브랜드의 수, lost: 너무 크거나 읽을 수 없어 뺀 그림의 수(있을 때만) }. 도중에 못 쓰게 되면 e.added에 그때까지 들인 수를 담아 던진다 */
export async function unpackDocs(file, store, works = [], now = new Date(), mine = []) {
  let parts, list, root; // root: 풀었다가 다시 묶으면 폴더 안에 들어 있다
  try { parts = await zipRead(new Uint8Array(await file.arrayBuffer())); const at = [...parts.keys()].filter(n => n === LIST || (n.endsWith('/' + LIST) && !n.startsWith('__MACOSX'))).sort((a, b) => a.length - b.length)[0]; root = at.slice(0, -LIST.length); list = JSON.parse(new TextDecoder().decode(parts.get(at))); } catch { throw bad(); }
  if (list?.app !== 'canvas' || list.v !== 1 || !Array.isArray(list.docs)) throw bad();
  const known = new Map(), sizes = new Map(), lost = new Set(); // 여러 작업이 함께 쓰는 그림은 한 번만 넣는다. sizes: 그림의 진짜 크기
  let added = 0, skipped = 0, brands = 0;
  /** 파일 안의 그림 하나를 저장소에 넣는다. 그림이 아니거나 펼치지 못할 만큼 큰 것은 빈 자리로 둔다 */
  async function bring(id, fresh) {
    const bytes = parts.get(root + 'images/' + id), about = list.images?.[id];
    if (known.has(id) || lost.has(id) || !bytes) return;
    const size = picSize(bytes);
    if (!size || tooBig(size)) { lost.add(id); return; }
    const blob = new Blob([bytes], { type: ['image/png', 'image/jpeg', 'image/webp'].includes(about?.type) ? about.type : 'image/png' }), bmp = await createImageBitmap(blob).catch(() => null);
    if (!bmp) { lost.add(id); return; }
    const { width: w, height: h } = bmp;
    bmp.close();
    known.set(id, await store.putImage({ blob, w, h, alpha: about?.alpha === true, name: str(about?.name, '') }));
    sizes.set(known.get(id), { w, h });
    fresh.push(id);
  }
  const drop = fresh => Promise.all(fresh.map(id => { const src = known.get(id); known.delete(id); return store.deleteImage(src.slice(6)).catch(() => {}); }));
  for (const raw of list.docs) {
    const doc = sound(raw, now, list.docs.length === 1), fresh = [];
    if (!doc) { skipped++; continue; }
    try {
      for (const id of imageIds(doc)) await bring(id, fresh);
      const ready = swap(doc, known);
      if (!await draws(ready, works, store)) { await drop(fresh); skipped++; continue; }
      await store.saveDoc(ready, null);
      added++;
    } catch (e) { await drop(fresh); throw Object.assign(e, { added }); }
  }
  const have = new Set(mine.map(b => b.id));
  for (const raw of Array.isArray(list.brands) ? list.brands.slice(0, 50) : []) {
    const b = soundBrand(raw), fresh = []; if (!b || have.has(b.id)) continue; have.add(b.id);
    try {
      for (const src of brandSrcs(b)) await bring(src.slice(6), fresh);
      const to = src => known.get(src.slice(6)) ?? null, pic = p => p && to(p.src) ? { src: to(p.src), ...sizes.get(to(p.src)) } : null;
      const put = await store.addBrand({ ...b, logo: { light: pic(b.logo.light), dark: pic(b.logo.dark) }, photos: b.photos.map(to).filter(Boolean) }); if (put) brands++; else await drop(fresh);
    } catch (e) { await drop(fresh); throw Object.assign(e, { added }); }
  }
  return { added, skipped, ...(brands && { brands }), ...(lost.size && { lost: lost.size }) };
}
