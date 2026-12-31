import { tplOf } from '../templates/index.js';
import { crc32 } from '../core/zip.js';
import { paint } from './paint.js';

const be = n => [n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255];
const chunk = (type, data) => { const body = new Uint8Array(4 + data.length); body.set([...type].map(c => c.charCodeAt(0))); body.set(data, 4); return [new Uint8Array(be(data.length)), body, new Uint8Array(be(crc32(body)))]; };

/** 투명 채널 없는 PNG를 직접 쓴다(브라우저가 투명 채널을 붙이는 경우). */
export async function encodePng(canvas) {
  if (typeof CompressionStream === 'undefined') return clearPng(canvas); // 오래된 브라우저에서는 투명 채널이 붙은 채로라도 준다
  const { width: w, height: h } = canvas, d = canvas.getContext('2d').getImageData(0, 0, w, h).data, raw = new Uint8Array(h * (w * 3 + 1));
  for (let y = 0, o = 0; y < h; y++) { // 줄마다 왼쪽 점과의 차이만 적는다
    raw[o++] = 1; let r = 0, g = 0, b = 0;
    for (let x = 0, i = y * w * 4; x < w; x++, i += 4) { raw[o++] = d[i] - r; raw[o++] = d[i + 1] - g; raw[o++] = d[i + 2] - b; r = d[i]; g = d[i + 1]; b = d[i + 2]; }
  }
  const packed = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
  return new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), ...chunk('IHDR', new Uint8Array([...be(w), ...be(h), 8, 2, 0, 0, 0])), ...chunk('IDAT', packed), ...chunk('IEND', new Uint8Array())], { type: 'image/png' });
}
const tooBig = () => Object.assign(new Error('그림이 너무 큽니다'), { code: 'too_big' });
/** 투명한 판이 정말 그려지는지 한 점을 칠해 본다 */
const works1 = ctx => { ctx.fillRect(0, 0, 1, 1); const ok = ctx.getImageData(0, 0, 1, 1).data[3] === 255; ctx.clearRect(0, 0, 1, 1); return ok; };
/** 배경 없이 조각만 그린 새 캔버스. crop: 판에서 남길 네모. 다 쓰면 부른 쪽이 비운다 */
export function drawClear({ doc, pageIndex = 0, works, res, scale, crop }) {
  const { w, h } = tplOf(doc), at = crop ?? { x: 0, y: 0, w, h }, canvas = document.createElement('canvas'); canvas.width = Math.round(at.w * scale); canvas.height = Math.round(at.h * scale);
  try {
    const ctx = canvas.getContext('2d'); if (!ctx || !works1(ctx)) throw tooBig();
    if (at.x < 0 || at.y < 0 || at.x + at.w > w || at.y + at.h > h) { ctx.beginPath(); ctx.rect(-at.x * scale, -at.y * scale, w * scale, h * scale); ctx.clip(); } // 판보다 넓게 저장할 때 판 밖으로 나간 조각이 보이지 않게
    paint(ctx, { doc, pageIndex, works, res, scale, dx: -at.x, dy: -at.y, clear: true });
    return canvas;
  } catch (e) { canvas.width = canvas.height = 0; throw e; }
}
/** 투명하지 않은 곳을 모두 담는 네모. 비었으면 null */
export function inkBox(canvas) {
  const { width: w, height: h } = canvas, d = canvas.getContext('2d').getImageData(0, 0, w, h).data; let l = w, t = h, r = -1, b = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 8) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; b = y; }
  return r < 0 ? null : { x: l, y: t, w: r - l + 1, h: b - t + 1 };
}
/** 투명한 곳을 지킨 PNG */
export async function clearPng(canvas) { const blob = await new Promise(r => canvas.toBlob(r, 'image/png')); if (!blob) throw tooBig(); return blob; }
async function toPng(canvas) {
  // 이 기기가 그릴 수 있는 넓이를 넘으면 오류 없이 빈 그림이 된다. 불투명한 판인데 투명하면 그려지지 않은 것이다
  if (canvas.getContext('2d').getImageData(0, 0, 1, 1).data[3] !== 255) throw tooBig();
  const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
  if (!blob) throw tooBig();
  if (new Uint8Array(await blob.slice(25, 26).arrayBuffer())[0] === 2) return blob;
  return encodePng(canvas);
}
/** 저장할 그림을 job 크기의 판에 그린다. t: 움직이는 양식의 몇 초인지 */
export function drawPart(ctx, job, { doc, works, res, t }) {
  const tpl = tplOf(doc), { w, h } = job, e = tpl.edge(doc.color, doc.pages[job.pageIndex]);
  ctx.save();
  try {
    if (job.slice === null) {
      if (job.dy > 0) { ctx.fillStyle = e.top; ctx.fillRect(0, 0, w, h / 2); ctx.fillStyle = e.bottom; ctx.fillRect(0, h / 2, w, h / 2); }
      if (job.dx > 0) { ctx.fillStyle = e.left; ctx.fillRect(0, 0, w / 2, h); ctx.fillStyle = e.right; ctx.fillRect(w / 2, 0, w / 2, h); }
      if (!tpl.wide) { ctx.beginPath(); ctx.rect(job.dx * job.scale, job.dy * job.scale, tpl.w * job.scale, tpl.h * job.scale); ctx.clip(); } // wide: 바깥까지 배경을 그리는 양식
    }
    paint(ctx, { doc, pageIndex: job.pageIndex, works, res, scale: job.scale, dx: job.dx, dy: job.dy, bleed: job.bleed, t });
  } finally { ctx.restore(); }
}
/** 저장할 그림 하나를 새 캔버스에 그린다. 다 쓰면 부른 쪽이 비운다. */
export function drawJob(job, view) {
  const canvas = document.createElement('canvas'); canvas.width = job.w; canvas.height = job.h;
  try {
    const ctx = canvas.getContext('2d', { alpha: false }); if (!ctx) throw tooBig();
    drawPart(ctx, job, view);
    return canvas;
  } catch (e) { canvas.width = canvas.height = 0; throw e; }
}
/** 그림 하나를 그려 파일로 만든다. clear: 배경 없이 */
export async function renderJob(job, view, { clear = false } = {}) {
  if (clear) { const c = drawClear({ ...view, pageIndex: job.pageIndex, scale: job.scale, crop: { x: -job.dx, y: -job.dy, w: job.w / job.scale, h: job.h / job.scale } }); try { return await clearPng(c); } finally { c.width = c.height = 0; } }
  const canvas = drawJob(job, view);
  try { return await toPng(canvas); } finally { canvas.width = canvas.height = 0; } // 휴대폰 메모리를 바로 돌려준다
}
