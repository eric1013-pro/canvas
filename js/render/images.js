import { ART } from './art.js';
const cache = new Map();
/** 'asset:<id>'를 캔버스에 그릴 수 있는 그림으로. 주소를 바로 그리지 않고 파일로 받아 연다(저장이 막히지 않게). */
export function loadImage(src, store) {
  if (!cache.has(src)) {
    const job = (async () => {
      const { blob, alpha } = await store.imageBlob(src.slice(6));
      const bitmap = await createImageBitmap(blob);
      return { bitmap, w: bitmap.width, h: bitmap.height, alpha: alpha ?? hasAlpha(bitmap) };
    })();
    cache.set(src, job); job.catch(() => cache.delete(src));
  }
  return cache.get(src);
}
export const forgetImage = src => cache.delete(src);
export const isArt = src => src?.startsWith('art:');
export const artOf = src => ART[src.slice(4)] ? src.slice(4) : null;

/** 투명한 곳이 0.5% 이상이면 오려 낸 그림으로 본다 */
export function hasAlpha(bitmap) {
  const k = Math.min(1, 200 / Math.max(bitmap.width, bitmap.height)), w = Math.max(1, Math.round(bitmap.width * k)), h = Math.max(1, Math.round(bitmap.height * k));
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bitmap, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 128) n++;
  return n / (w * h) >= .005;
}
