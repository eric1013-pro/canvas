import { h } from './dom.js';
import { prepare, paint } from '../render/paint.js';
import { byId } from '../templates/index.js';

// 작은 그림은 화면에 가까워진 것만, 한 번에 하나씩 그린다. 휴대폰이 멈추지 않게.
const waiting = new Map();
let line = Promise.resolve();
const eye = new IntersectionObserver(list => {
  for (const { target, isIntersecting } of list) if (isIntersecting) { eye.unobserve(target); waiting.get(target)?.(); waiting.delete(target); }
}, { rootMargin: '500px' });
const seen = canvas => new Promise(r => { waiting.set(canvas, r); eye.observe(canvas); });
const turn = fn => { const job = line.then(fn); line = job.catch(() => {}); return job; };

/** 작업의 한 장을 canvas의 지금 크기에 맞춰 그린다. 그사이 화면에서 사라졌으면 null */
export async function thumb(canvas, doc, pageIndex, app) {
  await seen(canvas);
  return turn(async () => {
    await new Promise(r => setTimeout(r));
    if (!canvas.isConnected) return null;
    let res;
    try { res = await prepare(doc, app.works, app.store); } catch (e) {
      if (e.code !== 'image_failed') { app.trouble(e); throw e; }
      res = { images: e.images }; // 못 받은 그림은 빈 화면으로 두고 나머지를 보여 준다
    }
    const tpl = byId(doc.tpl), scale = canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1) / tpl.w;
    if (!scale) return null;
    canvas.width = Math.round(tpl.w * scale);
    canvas.height = Math.round(tpl.h * scale);
    return paint(canvas.getContext('2d', { alpha: false }), { doc, pageIndex, works: app.works, res, scale });
  });
}

/** 비율이 정해진 빈 캔버스 */
export const shot = tpl => h('canvas', { class: 'shot', width: 1, height: 1, vars: { '--r': tpl.w / tpl.h }, 'aria-hidden': 'true' });
