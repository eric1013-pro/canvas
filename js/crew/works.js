// 크루용에 처음부터 있는 작품. 공개된 것만 둔다.
import '../packs/index.js';
import { WORKS as YAGUN } from '../packs/yagun.js';

export const WORKS = [
  { id: 'quack', name: '꽥꽥 특공대', kind: '웹 액션 게임', state: '플레이 가능', private: false, dark: '#18794D', bright: '#FFC92B', order: 1, line: '꽥! 한 번에 길을 여는 게임', intro: '사방에서 몰려오는 적 사이로 꽥! 한 번에 길을 여는 게임입니다. 오리 15종이 저마다 다른 꽥!을 씁니다.', features: [{ t: '오리 15종', d: '저마다 다른 꽥!을 씁니다' }, { t: '보스전', d: '커다란 보스와 맞붙습니다' }, { t: '밤 전투', d: '낮과 다른 밤의 싸움입니다' }, { t: '설치 없음', d: '웹에서 바로 열립니다' }], cta: '바로 플레이', url: 'eric1013-pro.github.io/quack-commando', images: { hero: null, cast: [], screens: [] } },
  { id: 'dko', name: 'DKO', kind: '크루 앱', state: '운영 중', private: false, dark: '#1A1818', bright: '#FF7A1A', order: 2, line: '크루의 모든 것을 한곳에', intro: '크루 채팅과 커뮤니티, 상점, 작품 공간을 한곳에 모은 앱입니다.', features: [{ t: '크루 채팅', d: '크루끼리 이야기를 나눕니다' }, { t: '커뮤니티', d: '소식과 글을 남깁니다' }, { t: '상점', d: '앱 안에서 둘러봅니다' }, { t: '작품 공간', d: '서로의 작품을 봅니다' }], cta: '앱 열기', url: 'eric1013-pro.github.io/DKO', images: { hero: null, cast: [], screens: [] } },
  ...YAGUN,
];
