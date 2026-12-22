import { byId } from '../templates/index.js';
import { crc32 } from '../core/zip.js';
import { paint } from './paint.js';

const be = n => [n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255];
const chunk = (type, data) => { const body = new Uint8Array(4 + data.length); body.set([...type].map(c => c.charCodeAt(0))); body.set(data, 4); return [new Uint8Array(be(data.length)), body, new Uint8Array(be(crc32(body)))]; };

/** 투명 채널 없는 PNG를 직접 쓴다(브라우저가 투명 채널을 붙이는 경우). */
export async function encodePng(canvas) {
  const { width: w, height: h } = canvas, d = canvas.getContext('2d').getImageData(0, 0, w, h).data, raw = new Uint8Array(h * (w * 3 + 1));
  for (let y = 0, o = 0; y < h; y++) { // 줄마다 왼쪽 점과의 차이만 적는다
    raw[o++] = 1; let r = 0, g = 0, b = 0;
    for (let x = 0, i = y * w * 4; x < w; x++, i += 4) { raw[o++] = d[i] - r; raw[o++] = d[i + 1] - g; raw[o++] = d[i + 2] - b; r = d[i]; g = d[i + 1]; b = d[i + 2]; }
  }
  const packed = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
  return new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), ...chunk('IHDR', new Uint8Array([...be(w), ...be(h), 8, 2, 0, 0, 0])), ...chunk('IDAT', packed), ...chunk('IEND', new Uint8Array())], { type: 'image/png' });
}
async function toPng(canvas) {
  const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
  if (blob && new Uint8Array(await blob.slice(25, 26).arrayBuffer())[0] === 2) return blob;
  return encodePng(canvas);
}
/** 저장할 그림 하나를 새 캔버스에 그린다. 다 쓰면 부른 쪽이 비운다. */
export function drawJob(job, { doc, works, res }) {
  const tpl = byId(doc.tpl), canvas = document.createElement('canvas'), { w, h } = job; canvas.width = w; canvas.height = h;
  try {
    const ctx = canvas.getContext('2d', { alpha: false }); if (!ctx) throw Object.assign(new Error('그림이 너무 큽니다'), { code: 'too_big' });
    const e = tpl.edge(doc.color, doc.pages[job.pageIndex]);
    if (job.slice === null) {
      if (job.dy > 0) { ctx.fillStyle = e.top; ctx.fillRect(0, 0, w, h / 2); ctx.fillStyle = e.bottom; ctx.fillRect(0, h / 2, w, h / 2); }
      if (job.dx > 0) { ctx.fillStyle = e.left; ctx.fillRect(0, 0, w / 2, h); ctx.fillStyle = e.right; ctx.fillRect(w / 2, 0, w / 2, h); }
      ctx.beginPath(); ctx.rect(job.dx * job.scale, job.dy * job.scale, tpl.w * job.scale, tpl.h * job.scale); ctx.clip();
    }
    paint(ctx, { doc, pageIndex: job.pageIndex, works, res, scale: job.scale, dx: job.dx, dy: job.dy, bleed: job.bleed });
    return canvas;
  } catch (e) { canvas.width = canvas.height = 0; throw e; }
}
/** 그림 하나를 그려 파일로 만든다. */
export async function renderJob(job, view) {
  const canvas = drawJob(job, view);
  try { return await toPng(canvas); } finally { canvas.width = canvas.height = 0; } // 휴대폰 메모리를 바로 돌려준다
}
