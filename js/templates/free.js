// 빈 판: 정해진 그림 없이 배경만 있고, 나머지는 조각으로 채운다. 크기는 문서의 size에 적힌다.
import { WHITE } from '../core/color.js';

export default {
  id: 'free', name: '빈 판', group: 'free', w: 1080, h: 1080, slices: 1, best: [], colorMode: 'none', inkTouch: false, colors: [], fonts: [],
  kinds: ['free'], layoutsFor: () => 1, startLayout: () => 0, copy: {}, generic: () => ({ texts: {}, opts: { bg: WHITE } }), images: () => ({}), slots: () => [],
  edge(_, page) { const c = page.opts.bg ?? WHITE; return { top: c, bottom: c, left: c, right: c }; },
  draw(p, v) {
    p.rect(0, 0, p.w, p.h, { fill: v.page.opts.bg ?? WHITE });
    const src = v.page.images.bg?.src;
    if (!src) return;
    const s = p.source(src), k = Math.max(p.w / s.w, p.h / s.h), c = p.ctx;
    c.save(); c.translate((p.w - s.w * k) / 2, (p.h - s.h * k) / 2); c.scale(k, k); s.draw(c, {}); c.restore();
  },
};

/** 고를 수 있는 판의 크기 */
export const BOARDS = [
  { id: 'square', name: '정사각', use: '인스타그램 글', w: 1080, h: 1080 }, { id: 'tall', name: '세로', use: '인스타그램 글, 카드 뉴스', w: 1080, h: 1350 },
  { id: 'story', name: '스토리', use: '스토리, 쇼츠 표지', w: 1080, h: 1920 }, { id: 'wide', name: '가로', use: '발표, 화면 그림', w: 1920, h: 1080 },
  { id: 'thumb', name: '썸네일', use: '유튜브 썸네일', w: 1280, h: 720 }, { id: 'banner', name: '넓은 배너', use: '프로필 위 배너', w: 1500, h: 500 },
  { id: 'poster', name: '포스터', use: 'A4 비율', w: 1240, h: 1754 },
];
export const BOARD_MIN = 200, BOARD_MAX = 4000;
