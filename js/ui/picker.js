// 그림 바꾸기: 작품에 넣어 둔 그림에서 고르거나 새로 올린다.
import { h } from './dom.js';
import { openDialog } from './dialog.js';
import { placeholders } from '../templates/placeholders.js';
import { prepareUpload } from '../store/upload.js';
import { loadImage } from '../render/images.js';
import { Painter } from '../render/painter.js';

/** 그림 하나를 네모 안에 통째로 그린다 */
export async function drawSrc(canvas, src, work, store) {
  const images = new Map();
  if (src.startsWith('asset:')) images.set(src, await loadImage(src, store));
  const ctx = canvas.getContext('2d'), p = new Painter(ctx, { w: canvas.width, h: canvas.height, view: { work, page: { images: {}, texts: {}, lists: {} }, color: '#E9E9EE' }, res: { images } }), s = p.source(src), k = Math.min(canvas.width / s.w, canvas.height / s.h) * .92;
  ctx.fillStyle = '#E9E9EE';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.translate((canvas.width - s.w * k) / 2, (canvas.height - s.h * k) / 2);
  ctx.scale(k, k);
  s.draw(ctx, { color: '#0B0A16' });
}

/** 그림을 올리지 못한 까닭 */
export const FAILS = { full: '저장소가 가득 찼습니다. 보관함에서 쓰지 않는 작업을 완전히 지워 주세요.', upload_failed: '그림을 올리지 못했습니다. 다시 시도해 주세요.', save_failed: '그림을 올리지 못했습니다. 다시 시도해 주세요.' };
/** 고른 그림의 src, 고르지 않으면 null */
export function pickImage(app, work) {
  const own = [work.images?.hero, ...(work.images?.cast ?? []), ...(work.images?.screens ?? [])].filter(Boolean), p = placeholders({ ...work, images: {} }), temp = [...new Set([p.hero, ...p.cast, ...p.screens])];
  return openDialog(app.root, { title: '그림 바꾸기', build(close) {
    let open = true;
    const say = h('p', { class: 'warnline', role: 'alert', hidden: true });
    const tile = (src, i, what) => {
      const c = h('canvas', { width: 208, height: 208 });
      drawSrc(c, src, work, app.store).catch(() => {});
      return h('button', { type: 'button', class: 'tile', 'aria-label': `${what} ${i + 1}`, onclick: () => { open = false; close(src); } }, c);
    };
    const row = (title, list, what) => list.length > 0 && h('div', {}, h('h3', {}, title), h('div', { class: 'tiles' }, list.map((s, i) => tile(s, i, what))));
    const text = h('span', {}, '새로 올리기');
    const file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', onchange: async () => {
      const f = file.files[0];
      if (!f) return;
      say.hidden = true;
      file.disabled = true;
      text.textContent = '올리는 중입니다';
      try {
        const src = await app.store.putImage(await prepareUpload(f));
        if (open && file.isConnected) close(src);
      } catch (e) { say.textContent = FAILS[e.code] ?? e.message; say.hidden = false; } finally { file.disabled = false; file.value = ''; text.textContent = '새로 올리기'; }
    } });
    return [row('작품 그림', own, '작품 그림'), row('임시 그림', temp, '임시 그림'), say,
      h('div', { class: 'end' }, h('button', { type: 'button', class: 'btn w', onclick: () => close(null) }, '취소'), h('label', { class: 'btn up' }, file, text))].filter(Boolean);
  } }).result;
}
