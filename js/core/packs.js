// 작품 묶음: 한 작품만의 문구와 임시 그림. 비공개 작품은 여기로 더해서, 불러오지 않은 앱에는 흔적이 없다.
const packs = new Map();
/** pack = {id, hero, cast, screens, many, paper, best, maker(만든 곳이 다른 스튜디오일 때 그 이름), copy: {양식: {장 종류: {texts, lists, opts}}}}. 그림 이름에는 'art:'를 붙이지 않는다. */
export function addPack(pack) {
  if (packs.has(pack.id)) throw new Error('이미 있는 작품: ' + pack.id);
  packs.set(pack.id, { hero: 'letter', cast: [], screens: ['blank:screen'], many: false, best: [], ...pack });
}
export const packOf = id => packs.get(id);
/** 그림에 적을 만든 곳. 내 브랜드이거나 다른 스튜디오의 작품이면 그 이름, 아니면 undefined */
export const makerOf = work => work?.maker ?? packs.get(work?.id)?.maker;
