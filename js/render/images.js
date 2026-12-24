import { ART } from './art.js';
const SMALL = 640, ROOM = 256e6; // 작게 볼 때의 긴 변, 기억해 둘 넓이(바이트)
const cache = new Map(); // 쓴 차례대로. 열쇠는 줄인 것이면 'small:'이 붙는다
const held = new Map(); // 내려놓았지만 아직 쓰고 있는 화면이 있을 수 있는 그림
/** 오래 쓰지 않은 그림부터 내려놓는다. 그리고 있는 화면이 쥐고 있으면 다시 읽지 않고 그것을 쓴다 */
function makeRoom() {
  let sum = 0;
  for (const [key, item] of [...cache].reverse()) { sum += item.size; if (sum > ROOM && item.size) { cache.delete(key); held.set(key, new WeakRef(item.made)); } }
  for (const [key, ref] of held) if (!ref.deref()) held.delete(key);
}
/** 'asset:<id>'를 캔버스에 그릴 수 있는 그림으로. 주소를 바로 그리지 않고 파일로 받아 연다(저장이 막히지 않게). small이면 줄인 그림(w, h는 원래 크기) */
export function loadImage(src, store, small = false) {
  const key = (small ? 'small:' : '') + src, old = cache.get(key) ?? (small ? cache.get(src) : null);
  if (old) { const at = cache.has(key) ? key : src; cache.delete(at); cache.set(at, old); return old.job; }
  const still = held.get(key)?.deref();
  if (still) return Promise.resolve(still);
  const item = { size: 0, made: null };
  item.job = (async () => {
    const { blob, alpha } = await store.imageBlob(src.slice(6));
    let bitmap = await createImageBitmap(blob);
    const { width: w, height: h } = bitmap, clear = alpha ?? hasAlpha(bitmap), k = SMALL / Math.max(w, h);
    if (small && k < 1) {
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
      const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bitmap, 0, 0, c.width, c.height);
      bitmap.close(); bitmap = c;
    }
    item.size = bitmap.width * bitmap.height * 4;
    item.made = { bitmap, w, h, alpha: clear };
    makeRoom();
    return item.made;
  })();
  cache.set(key, item);
  item.job.catch(() => cache.delete(key));
  return item.job;
}
export const forgetImage = src => { for (const key of [src, 'small:' + src]) { cache.delete(key); held.delete(key); } };
export const isArt = src => src?.startsWith('art:');
export const artOf = src => ART[src.slice(4)] ? src.slice(4) : null;

/** 투명한 곳이 0.5% 이상이면 오려 낸 그림으로 본다 */
export function hasAlpha(bitmap) {
  const k = Math.min(1, 200 / Math.max(bitmap.width, bitmap.height)), w = Math.max(1, Math.round(bitmap.width * k)), h = Math.max(1, Math.round(bitmap.height * k));
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bitmap, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 128) n++;
  return n / (w * h) >= .005;
}
