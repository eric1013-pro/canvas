// 저장된 작업을 보여 주고 여는 일. 홈과 보관함이 함께 쓴다.
import { shot, thumb } from './thumb.js';
import { tplOf } from '../templates/index.js';

/** 작업의 첫 장을 작게 */
export function cover(app, doc) { const c = shot(tplOf(doc)); thumb(c, { ...doc, pages: doc.pages.slice(0, 1) }, 0, app, true).catch(() => {}); return c; }

/** 방금 고친 작업이면 저장이 끝나기를 기다린다. 저장하지 못했으면 거짓(되돌아갈지 묻는 창이 뜬다) */
export async function settled(app, id) {
  if (app.leaving?.id !== id) return true;
  app.notice('방금 고친 내용을 저장하고 있습니다. 끝나면 이어집니다.');
  if (!await app.leaving.done) return false;
  await new Promise(r => setTimeout(r)); // 목록에 새 내용이 온 다음
  return true;
}
/** docs(): 지금의 목록. alive(): 아직 그 화면인지 */
export async function openSaved(app, id, docs, alive) {
  if (!await settled(app, id)) return;
  const doc = docs().find(d => d.id === id);
  if (alive() && doc) app.go('edit', { doc });
}
