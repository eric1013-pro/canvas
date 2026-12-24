import { h } from './dom.js';
import { prepare, paint } from '../render/paint.js';
import { tplOf } from '../templates/index.js';

// 작은 그림은 화면에 가까워진 것만, 한 번에 하나씩 그린다. 휴대폰이 멈추지 않게.
const waiting = new WeakMap(); // 그리기 전에 지워진 캔버스는 저절로 잊는다
let line = Promise.resolve();
const eye = new IntersectionObserver(list => {
  for (const { target, isIntersecting } of list) if (isIntersecting) { eye.unobserve(target); waiting.get(target)?.(); waiting.delete(target); }
}, { rootMargin: '500px' });
const seen = canvas => new Promise(r => { waiting.set(canvas, r); eye.observe(canvas); });
const turn = fn => { const job = line.then(fn); line = job.catch(() => {}); return job; };

/** 작업의 한 장을 canvas의 지금 크기에 맞춰 그린다. 그사이 화면에서 사라졌으면 null. small: 올린 그림을 줄여서 읽는다. doc은 그릴 때 만드는 함수여도 된다 */
export async function thumb(canvas, doc, pageIndex, app, small = false) {
  await seen(canvas);
  return turn(async () => {
    await new Promise(r => setTimeout(r));
    if (!canvas.isConnected) return null;
    if (typeof doc === 'function') { doc = await doc(); if (!canvas.isConnected) return null; }
    let res; const works = app.works ?? []; // 작품이 오기 전에도 디자인은 그린다
    try { res = await prepare(doc, works, app.store, small); } catch (e) {
      if (e.code !== 'image_failed') { app.trouble(e); throw e; }
      res = { images: e.images }; // 못 받은 그림은 빈 화면으로 두고 나머지를 보여 준다
    }
    const tpl = tplOf(doc), scale = canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1) / tpl.w;
    if (!scale) return null;
    canvas.width = Math.round(tpl.w * scale);
    canvas.height = Math.round(tpl.h * scale);
    return paint(canvas.getContext('2d', { alpha: false }), { doc, pageIndex, works, res, scale: Math.max(canvas.width / tpl.w, canvas.height / tpl.h) }); // 가장자리에 빈 줄이 남지 않게
  });
}

/** 새 그림이 다 그려질 때까지 보일 전 그림을 깔아 둔다 */
export function carry(c, old) { if (old?.width > 1) { c.width = old.width; c.height = old.height; c.getContext('2d', { alpha: false }).drawImage(old, 0, 0); } return c; }
/** 비율이 정해진 빈 캔버스 */
export const shot = tpl => h('canvas', { class: 'shot', width: 1, height: 1, vars: { '--r': tpl.w / tpl.h }, 'aria-hidden': 'true' });
