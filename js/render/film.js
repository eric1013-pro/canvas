// 움직이는 디자인을 영상으로. 장면을 하나씩 그려 브라우저의 압축기로 누르고 MP4로 담는다. 화면에 트는 것을 찍지 않으므로 느린 기기에서도 장면이 빠지지 않는다.
import { tplOf } from '../templates/index.js';
import { mp4 } from '../core/mp4.js';
import { drawPart } from './png.js';

export const FPS = 30;
const CODECS = ['avc1.640028', 'avc1.4d0028', 'avc1.42e028'], AHEAD = 4, fail = code => Object.assign(new Error(code), { code });
/** 이 크기를 누를 수 있다는 압축기의 설정들. 앞의 것부터 써 본다. 마지막은 그래픽 장치를 쓰지 않는 것 */
async function settings(w, h, most = 9) {
  const list = []; if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return list;
  for (const more of [...CODECS.map(codec => ({ codec })), { codec: CODECS[2], hardwareAcceleration: 'prefer-software' }]) {
    const want = { ...more, width: w, height: h, framerate: FPS, bitrate: Math.round(w * h * FPS * .14), avc: { format: 'avc' } };
    try { if ((await VideoEncoder.isConfigSupported(want)).supported) list.push(want); } catch { /* 다음 것을 물어본다 */ }
    if (list.length >= most) break;
  }
  return list;
}
export const canFilm = async (w, h) => (await settings(w, h, 1)).length > 0;
/** 시계 없이 한 번 쉰다. 다른 창을 보는 동안에도 늦어지지 않게 */
const breathe = () => new Promise(r => { const { port1, port2 } = new MessageChannel(); port1.onmessage = () => { port1.close(); r(); }; port2.postMessage(0); });
/** 일이 끝나기를 기다리되, 그만두면 바로 stopped로 끝낸다 */
export const unless = (alive, job) => new Promise((y, n) => { const look = setInterval(() => { if (!alive()) { clearInterval(look); n(fail('stopped')); } }, 50); job.then(y, n).finally(() => clearInterval(look)); });

/** 영상 하나. view: { doc, works, res }. onStep(0~1), alive()가 거짓이면 stopped로 멈춘다 */
export async function renderFilm(job, view, { onStep = () => {}, alive = () => true } = {}) {
  for (const want of await settings(job.w, job.h)) try { return await press(want, job, view, onStep, alive); } catch (e) { if (e.code !== 'encoder') throw e; } // 된다고 해 놓고 못 누르는 기기가 있다
  throw fail('no_film');
}
async function press(want, job, view, onStep, alive) {
  const { secs, still } = tplOf(view.doc).moves, count = secs * FPS, canvas = document.createElement('canvas'), frames = []; canvas.width = job.w; canvas.height = job.h;
  let told, broken = false; const check = () => { if (!alive()) throw fail('stopped'); if (broken) throw fail('encoder'); }, ours = fn => { try { return fn(); } catch { throw fail('encoder'); } };
  const encoder = new VideoEncoder({ error() { broken = true; }, output(chunk, more) { const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data); frames.push({ data, key: chunk.type === 'key', pts: Math.round(chunk.timestamp * FPS / 1e6) }); told ??= more?.decoderConfig; } });
  /** 밀린 장면이 줄기를 기다린다. 알려 주지 않는 압축기도 있어 가끔 직접 본다 */
  const room = () => new Promise(r => { const t = setTimeout(r, 40); encoder.addEventListener?.('dequeue', () => { clearTimeout(t); r(); }, { once: true }); });
  try {
    ours(() => encoder.configure(want)); const ctx = canvas.getContext('2d', { alpha: false });
    for (let i = 0; i < count; i++) {
      check(); drawPart(ctx, job, { ...view, t: still + i / FPS }); // 첫 장면과 끝 장면이 완성된 그림이게: 가장 좋은 순간에서 시작해 한 바퀴
      const frame = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
      try { check(); ours(() => encoder.encode(frame, { keyFrame: i % (FPS * 2) === 0 })); } finally { frame.close(); }
      await breathe(); while (encoder.encodeQueueSize > AHEAD && !broken && alive()) await room();
      onStep((i + 1) / count);
    }
    await unless(alive, encoder.flush().catch(() => { broken = true; })); check();
    if (frames.length !== count || !told?.description) throw fail('encoder');
    const d = told.description, avcC = d instanceof ArrayBuffer ? new Uint8Array(d) : new Uint8Array(d.buffer, d.byteOffset, d.byteLength);
    return new Blob([mp4({ w: job.w, h: job.h, fps: FPS, avcC, color: told.colorSpace, frames })], { type: 'video/mp4' });
  } finally { if (encoder.state !== 'closed') encoder.close(); canvas.width = canvas.height = 0; }
}
