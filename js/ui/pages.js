// 장을 고르는 작은 그림들. 저장 창과 올리기 창이 함께 쓴다.
import { h } from './dom.js';
import { shot, thumb } from './thumb.js';
import { byId } from '../templates/index.js';

/** picked: 고른 장 번호의 Set(여기서 바꾼다). onDrawn(장 번호, 그린 결과) */
export function pageThumbs(app, doc, { picked, onChange, onDrawn = () => {} }) {
  const many = doc.pages.length > 1;
  return h('div', { class: 'th' }, doc.pages.map((_, i) => {
    const c = shot(byId(doc.tpl));
    thumb(c, doc, i, app).then(r => { if (r) onDrawn(i, r); }, () => {});
    return many ? h('label', {}, c, h('span', {}, h('input', { type: 'checkbox', checked: picked.has(i), 'aria-label': `${i + 1}번째 장`, onchange: e => { e.target.checked ? picked.add(i) : picked.delete(i); onChange(); } }), String(i + 1))) : h('div', {}, c);
  }));
}
