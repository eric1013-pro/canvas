import { packOf } from '../core/packs.js';
// 작품 그림이 없을 때 쓰는 임시 그림. 한 작품의 고유한 그림은 그 작품에만 나온다.
const BY_WORK = {
  quack: { hero: 'duck', cast: ['duck', 'foe'], screens: ['scr:day', 'scr:night', 'scr:boss', 'scr:snow', 'scr:pick'] },
};
const ANY = { hero: 'letter', cast: [], screens: ['blank:screen'] };
const art = name => 'art:' + name;

/** {hero, cast, screens} — 작품에 넣은 그림이 있으면 그것 */
export function placeholders(work) {
  const p = BY_WORK[work.id] ?? packOf(work.id) ?? ANY, own = work.images ?? {};
  return { hero: own.hero ?? art(p.hero), cast: own.cast?.length ? own.cast : p.cast.map(art), screens: own.screens?.length ? own.screens : p.screens.map(art) };
}
export const isPlaceholder = src => !src || src.startsWith('art:');
