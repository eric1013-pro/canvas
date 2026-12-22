// 작품 묶음: 한 작품만의 문구와 임시 그림. 비공개 작품은 여기로 더해서, 불러오지 않은 앱에는 흔적이 없다.
const packs = new Map();
/** pack = {id, hero, cast, screens, many, paper, best, copy: {양식: {장 종류: {texts, lists, opts}}}}. 그림 이름에는 'art:'를 붙이지 않는다. */
export function addPack(pack) {
  if (packs.has(pack.id)) throw new Error('이미 있는 작품: ' + pack.id);
  packs.set(pack.id, { hero: 'letter', cast: [], screens: ['blank:screen'], many: false, best: [], ...pack });
}
export const packOf = id => packs.get(id);
