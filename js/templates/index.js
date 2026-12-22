import { packOf } from '../core/packs.js';
import slant from './slant.js';
import extra from './extra.js';
import stamps from './stamps.js';
import comic from './comic.js';

export const TEMPLATES = [slant, extra, stamps, comic];
export const byId = id => TEMPLATES.find(t => t.id === id);
/** 종류에 맞는 양식. 작품에 잘 맞는 것이 앞에 온다. */
export const forGroup = (group, workId) => TEMPLATES.filter(t => t.group === group).map((t, i) => [t.best.includes(workId) || packOf(workId)?.best.includes(t.id) ? 0 : t.best.length ? 2 : 1, i, t]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
export const GROUPS = [['card', '카드 뉴스'], ['tease', '신작 예고'], ['dev', '개발 미리보기'], ['promo', '작품 홍보']];
