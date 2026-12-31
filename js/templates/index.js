import { packOf } from '../core/packs.js';
import slant from './slant.js';
import extra from './extra.js';
import chat from './chat.js';
import receipt from './receipt.js';
import silhouette from './silhouette.js';
import hills from './hills.js';
import figure from './figure.js';
import dday from './dday.js';
import weather from './weather.js';
import phones from './phones.js';
import beforeafter from './beforeafter.js';
import blueprint from './blueprint.js';
import metro from './metro.js';
import film from './film.js';
import store from './store.js';
import card from './card.js';
import stamps from './stamps.js';
import comic from './comic.js';
import free from './free.js';

export const TEMPLATES = [slant, extra, chat, receipt, silhouette, hills, figure, dday, weather, phones, beforeafter, blueprint, metro, film, store, card, stamps, comic];
const more = [];
/** 벽에는 나오지 않고 작업의 양식으로만 알아보는 것을 더한다 */
export const addTemplates = list => { more.push(...list); };
/** 빈 판은 양식 벽에 나오지 않지만 작업의 양식으로는 알아본다 */
export const byId = id => TEMPLATES.find(t => t.id === id) ?? more.find(t => t.id === id) ?? (id === free.id ? free : undefined);
const sized = new WeakMap();
/** 작업의 양식. 작업에 크기가 적혀 있으면 그 크기로 */
export function tplOf(doc) {
  const tpl = byId(doc.tpl);
  if (!doc.size || !tpl) return tpl;
  if (!sized.has(doc.size)) sized.set(doc.size, { ...tpl, w: doc.size.w, h: doc.size.h });
  return sized.get(doc.size);
}
/** 종류에 맞는 양식. 작품에 잘 맞는 것이 앞에 온다. */
export const forGroup = (group, workId) => TEMPLATES.filter(t => t.group === group).map((t, i) => [t.best.includes(workId) || packOf(workId)?.best.includes(t.id) ? 0 : t.best.length ? 2 : 1, i, t]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
export const GROUPS = [['card', '카드 뉴스'], ['tease', '신작 예고'], ['dev', '개발 미리보기'], ['promo', '작품 홍보']];
