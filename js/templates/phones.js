// 휴대폰 세 대: 이번 주에 만든 화면을 비스듬히
import { placeholders } from './placeholders.js';
import { S } from './page.js';
import { one, textSlots, imageSlots, numbered, range } from './kit.js';
const SPOTS = [[554, 454], [907, 168], [1294, 0]];
export default {
  id: 'phones', name: '휴대폰 세 대', group: 'dev', w: 1680, h: 1200, slices: 1, best: [], colorMode: 'mock', inkTouch: false, colors: ['#FF9DB4', '#1F75FF'],
  fonts: [], kinds: ['main'], layoutsFor: () => 1, startLayout: () => 0,
  copy: { quack: one({ title: S('이번 주\n만든 화면'), sub: '오리 고르기,\n낮 전투, 밤 전투' }), dko: one({ title: S('이번 주\n만든 화면'), sub: '채팅, 커뮤니티,\n상점, 작품 공간' }) },
  generic: () => one({ title: S('이번 주\n만든 화면'), sub: S('어떤 화면인지\n적어 주세요') }).main,
  /** 셋보다 적으면 되풀이하지 않고 빈 화면으로 둔다 */
  images(w) { const a = placeholders(w).screens, own = w.images?.screens?.length, pick = w.id === 'quack' && !own ? [a[4], a[0], a[1]] : a; return numbered('screen', range(3).map(i => pick[i] ?? 'art:blank:screen')); },
  slots: () => [...textSlots({ title: '제목', sub: '작은 글' }), ...imageSlots({ screen1: '화면 1', screen2: '화면 2', screen3: '화면 3' })],
  edge: c => ({ top: c, bottom: c, left: c, right: c }),
  draw(p, v) {
    p.rect(0, 0, 1680, 1200, { fill: v.color });
    SPOTS.forEach(([x, y], i) => { const key = 'screen' + (i + 1), s = p.source(v.page.images[key]?.src), wide = s.w > s.h && !s.cut; // 가로 화면은 눕힌 채로 조금 작게, 서로 덜 가리게
      p.phone(key, { x: wide ? x + 40 : x, y: wide ? y + 60 - i * 10 : y, w: wide ? 300 : 386, rot: 14, upright: true, bg: v.work.dark }); });
    p.text('title', { x: 76, y: 96, w: 760, h: 336, size: 158, weight: 900, lh: 1.04, track: -.055, color: v.on, maxLines: 2, min: .4 });
    p.text('sub', { x: 76, y: 474, w: 480, h: 200, size: 45, weight: 600, lh: 1.45, track: -.02, color: v.on, maxLines: 3 });
    p.wordmark({ x: 106, y: 1062, w: 276, on: 'white', plate: true });
  },
};
