// 움직이는 디자인을 캔버스에 튼다. 화면에 보이는 것만, 모두 한 박자로 그린다. 화면에서 사라진 캔버스는 저절로 멈춘다.
import { prepare, paint } from '../render/paint.js';
import { tplOf } from '../templates/index.js';

const quiet = () => matchMedia('(prefers-reduced-motion:reduce)');
export const calm = () => quiet().matches;
/** 화면을 연 채 움직임 줄이기를 켜면 fn을 부른다 → 그만 듣는 함수 */
export function onCalm(fn) { const q = quiet(), hear = e => { if (e.matches) fn(); }; q.addEventListener('change', hear); return () => q.removeEventListener('change', hear); }
const all = new Set(); let frame = 0;
const eye = new IntersectionObserver(list => { for (const e of list) for (const p of all) if (p.canvas === e.target) p.near = e.isIntersecting; wake(); }, { rootMargin: '80px' });
const wake = () => { frame ||= requestAnimationFrame(beat); };
const drop = p => { all.delete(p); eye.unobserve(p.canvas); };

const going = p => p.near && p.moving && !!tplOf(p.doc).moves;
function beat(now) {
  frame = 0; let far = 1; // 아직 안 보이는 것도 멈춘 그림 한 장은 미리 그려 둔다. 한 박자에 하나씩
  for (const p of all) {
    if (!p.canvas.isConnected) { if (p.shown) drop(p); continue; }
    p.shown = true; const css = p.canvas.clientWidth; if (!p.res || !css || !p.near && (p.drawn || far-- <= 0)) continue;
    const tpl = tplOf(p.doc), on = going(p), w = Math.min(tpl.w, Math.round(css * Math.min(2, devicePixelRatio || 1))), sized = p.canvas.width === w;
    if (!on && sized && p.fresh) continue; // fresh: 멈춘 그림이 그려져 있다
    if (!sized) { p.canvas.width = w; p.canvas.height = Math.round(w * tpl.h / tpl.w); }
    if (on) p.began ??= now; p.fresh = !on; p.drawn = true;
    paint(p.canvas.getContext('2d', { alpha: false }), { doc: p.doc, pageIndex: 0, works: p.app.works ?? [], res: p.res, scale: Math.max(w / tpl.w, p.canvas.height / tpl.h), t: on ? tpl.moves.still + p.shift + (now - p.began) / 1000 : undefined });
  }
  if ([...all].some(p => !p.shown || p.res && (!p.drawn || going(p) || p.near && !p.fresh))) wake(); // 그릴 것이 남았을 때만 이어서 돈다
}
addEventListener('resize', wake); onCalm(() => { for (const p of all) p.moving = p.fresh = false; wake(); });
/** shift: 여럿을 한꺼번에 틀 때 서로 다른 순간에서 시작하게. moving(켜기)로 멈추고 다시 튼다 */
export function play(canvas, doc, app, { shift = 0, moving = !calm() } = {}) {
  const p = { canvas, doc, app, shift, moving, near: false, res: null, fresh: false, shown: false, drawn: false }; all.add(p); eye.observe(canvas);
  prepare(doc, app.works ?? [], app.store, true).then(res => { p.res = res; wake(); }, e => { if (e.code === 'image_failed') { p.res = { images: e.images }; wake(); } else if (canvas.isConnected) app.trouble(e); });
  wake();
  return { moving(on) { p.moving = on; p.began = undefined; p.fresh = false; wake(); }, stop: () => drop(p) };
}
