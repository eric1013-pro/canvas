// 신문 호외
import { placeholders } from './placeholders.js';
import { S } from './page.js';
const PAPER = '#EFECE4', PRINT = '#151310', M = 54;
const masthead = p => {
  p.text('paper', { x: M, y: 46, w: 972, h: 156, size: 140, font: 'mye', weight: 800, track: .14, align: 'center', valign: 'middle', lh: 1.1, color: PRINT, maxLines: 1, min: .3 });
  p.rect(M, 214, 972, 4, { fill: PRINT }); p.rect(M, 222, 972, 2, { fill: PRINT });
};
export default {
  id: 'extra', name: '신문 호외', group: 'card', w: 1080, h: 1350, slices: 1, best: ['quack'], colorMode: 'mock', inkTouch: false, colors: ['#C8161D', '#1F75FF'],
  fonts: ['mye'], kinds: ['cover'], layoutsFor: () => 1, startLayout: () => 0,
  copy: {
    quack: { cover: { texts: { paper: '꽥꽥일보', title: '오리 15종\n전원 출동', stamp: '호외', body1: '사방에서 적이 몰려오는 가운데 오리 특공대가 전원 출동했다. 오리 15종은 저마다 다른 꽥을 쓴다. 꽥 한 번이면 길이 열린다는 것이 현장의 설명이다.', body2: '밤 전투와 보스전도 준비되어 있다. 무기를 들고, 달리고, 외치면 된다. 설치는 필요 없다. 웹에서 바로 열린다. 어떤 오리를 먼저 고를지는 독자의 몫이다. 본지는 노란 오리를 추천한다.' } } },
    dko: { cover: { texts: { paper: 'DKO일보', title: '크루 소식\n한곳에 모였다', stamp: '호외', body1: '크루 채팅과 커뮤니티, 상점, 작품 공간이 앱 하나에 모였다. 흩어져 있던 이야기를 찾아다닐 필요가 없어졌다. 앱은 지금 운영 중이다.', body2: '채팅에서 이야기를 나누고, 커뮤니티에 글을 남긴다. 상점을 둘러보고, 작품 공간에서 서로의 작품을 본다. 크루에게 필요한 것은 모두 여기 있다. 여는 방법은 간단하다. 주소를 누르면 된다.' } } },
  },
  generic: w => ({ texts: { paper: '{name}일보', title: S('새 소식을\n전합니다'), stamp: '호외', body1: w.line ? '{line}' : S('첫 기사를 적어 주세요.'), body2: w.intro ? '{intro}' : S('자세한 이야기를 적어 주세요.') } }),
  images: w => ({ photo: placeholders(w).hero }),
  slots: () => [['paper', '신문 이름'], ['title', '제목'], ['stamp', '도장'], ['body1', '옆 기사'], ['body2', '아래 기사']].map(([key, label]) => ({ key, type: 'text', label })).concat({ key: 'photo', type: 'image', label: '사진' }),
  edge: () => ({ top: PAPER, bottom: PAPER, left: PAPER, right: PAPER }),
  draw(p, v) {
    p.rect(0, 0, 1080, 1350, { fill: PAPER }); masthead(p);
    p.rect(886, 270, 140, 322, { fill: v.color });
    p.text('stamp', { x: 886, y: 284, w: 140, h: 294, size: 116, font: 'mye', weight: 800, vertical: true, align: 'center', valign: 'middle', lh: 1.12, color: v.on });
    p.text('title', { x: M, y: 262, w: 812, h: 336, size: 142, font: 'mye', weight: 800, lh: 1.12, track: -.05, valign: 'middle', color: PRINT, maxLines: 3 });
    p.image('photo', { x: M, y: 622, w: 562, h: 486, cover: true, news: '#A7A192' });
    p.group({ blend: 'multiply' }, () => p.halftone({ x: M, y: 622, w: 562, h: 486 }, 12, '#8A857B', .3));
    p.text('body1', { x: 650, y: 616, w: 376, h: 496, size: 34, font: 'mye', lh: 1.62, color: PRINT });
    p.columns('body2', { x: M, y: 1138, w: 972, h: 168, n: 3, gap: 36, rule: '#15131066', size: 29, font: 'mye', lh: 1.6, color: PRINT });
  },
};
