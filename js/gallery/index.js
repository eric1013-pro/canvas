// 디자인 목록. 갈래마다 색 묶음과 구성이 있고, 구성 하나가 여러 크기로 나온다.
import { Kit, roughly } from './kit.js';
import { BOARDS } from '../templates/free.js';
import play from './play.js';
import print from './print.js';
import craft from './craft.js';
import shop from './shop.js';
import day from './day.js';
import life from './life.js';

/** 쓰는 곳 */
export const USES = [['card', '카드 뉴스'], ['poster', '포스터'], ['thumb', '썸네일'], ['banner', '배너'], ['story', '스토리'], ['game', '게임 소식'], ['notice', '공지'], ['recruit', '모집'], ['sale', '할인'], ['invite', '초대장'], ['greet', '축하와 인사'], ['quote', '한마디'], ['plan', '일정표'], ['menu', '메뉴판'], ['rank', '순위와 기록'], ['profile', '프로필']];
export const FAMILIES = [...play, ...print, ...craft, ...shop, ...day, ...life];

const BOARD = Object.fromEntries(BOARDS.map(b => [b.id, b]));
/** { id, name, fam, use, size, w, h, pal(고를 수 있는 색 묶음), start(처음 색), tags, draw } */
export const DESIGNS = FAMILIES.flatMap(fam => fam.forms.flatMap(([id, name, use, sizes, tags, draw, p = 0]) => sizes.split(' ').map((size, i) => ({ id: `${fam.id}-${id}` + (i ? '-' + size : ''), key: `${fam.id}-${id}`, name, fam, use, size, w: BOARD[size].w, h: BOARD[size].h, pal: fam.pal, start: (p + i) % fam.pal.length, tags: tags.split(' '), draw }))));
const byId = new Map(DESIGNS.map(d => [d.id, d]));
export const designOf = id => byId.get(id);
export const sizeName = d => BOARD[d.size].name;

/** 디자인을 그린 도구. m을 안 주면 글자 폭을 어림한다. say: 바꿔 넣을 글 */
export function lay(design, color = design.start, m = roughly, say = null) {
  const k = new Kit({ w: design.w, h: design.h }, design.pal[color], m, say, design.faces);
  design.draw(k);
  return k;
}
/** 장마다 { bg, layers } */
export const build = (design, color, m, say) => lay(design, color, m, say).pages;
/** 디자인에 쓰인 글꼴 */
export const fontsOf = design => [...new Set(build(design).flatMap(p => p.layers).map(l => l.font).filter(Boolean))];
/** 디자인에 적힌 글 */
export const wordsOf = design => build(design).flatMap(p => p.layers).filter(l => l.type === 'text').map(l => l.v.replace(/\s+/g, ' '));
