import { hasAlpha } from '../render/images.js';

export const MAX_SIDE = 2560;
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const fail = (code, message) => Object.assign(new Error(message), { code });
async function known(file) {
  if (TYPES.includes(file.type)) return true; if (file.type) return false; // 형식 표시가 비어 있으면 앞부분을 본다
  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer()), s = String.fromCharCode(...b);
  return s.startsWith('\xFF\xD8\xFF') || s.startsWith('\x89PNG') || (s.startsWith('RIFF') && s.endsWith('WEBP'));
}
/** 올리기 전에 바로 세우고, 줄이고, 다시 적는다(찍은 곳 같은 사진 정보도 함께 지워진다). */
export async function prepareUpload(file) {
  if (!await known(file)) throw fail('bad_type', 'JPG, PNG, WebP 그림만 넣을 수 있습니다. 아이폰 사진(HEIC)은 JPG로 바꿔 주세요.');
  const unreadable = () => fail('unreadable', '그림을 열 수 없습니다. 다른 파일로 해 보세요.');
  let bmp; try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { throw unreadable(); }
  const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height)), w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k)), alpha = hasAlpha(bmp);
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  try {
    const g = canvas.getContext('2d'); g.imageSmoothingQuality = 'high'; if (!alpha) { g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w, h); } g.drawImage(bmp, 0, 0, w, h);
    const blob = await new Promise(r => canvas.toBlob(r, alpha ? 'image/png' : 'image/jpeg', .92)); if (!blob) throw unreadable();
    return { blob, w, h, alpha, name: file.name };
  } finally { bmp.close(); canvas.width = canvas.height = 0; }
}
