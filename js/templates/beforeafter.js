// 전과 후: 스튜디오 기본. 기운 선이 화면을 위아래로 나눈다.
import { placeholders } from './placeholders.js';
import { S } from './page.js';
import { INK, WHITE } from '../core/color.js';
import { one, textSlots, imageSlots } from './kit.js';
const GREY = '#C9CBD1', TOP = [[0, 0], [1080, 0], [1080, 394], [0, 663]], LOW = [[0, 687], [1080, 418], [1080, 1080], [0, 1080]];
export const T = (label1, label2) => one({ date1: S('12월 11일'), label1: S(label1), date2: S('12월 22일'), label2: S(label2) });
/** 오려 낸 그림은 판 위에, 네모난 화면은 판의 오른쪽을 기울기에 맞춰 채운다 */
function side(p, key, cut, area, clip) {
  if (p.source(p.view.page.images[key]?.src).cut) p.image(key, { ...cut, bg: key === 'before' ? GREY : p.view.color });
  else p.group({ clip }, () => p.image(key, { ...area, cover: true }));
}
export default {
  id: 'beforeafter', name: '전과 후', group: 'dev', w: 1080, h: 1080, slices: 1, best: [], colorMode: 'work', inkTouch: false, colors: ['#1F75FF', '#0A6E5C'],
  fonts: [], kinds: ['main'], layoutsFor: () => 1, startLayout: () => 0,
  copy: { quack: T('첫 시안', '지금 모습'), dko: T('예전 화면', '지금 화면') },
  generic: () => T('전에는', '지금은').main,
  images(w) { const a = placeholders(w).screens; return { before: a[1] ?? 'art:blank:screen', after: a[0] }; },
  slots: () => [...textSlots({ date1: '전 날짜', label1: '전 설명', date2: '후 날짜', label2: '후 설명' }), ...imageSlots({ before: '전 그림', after: '후 그림' })],
  edge: c => ({ top: GREY, bottom: c, left: WHITE, right: WHITE }),
  draw(p, v) {
    p.rect(0, 0, 1080, 1080, { fill: WHITE }); p.poly(TOP, GREY); p.poly(LOW, v.color);
    side(p, 'before', { x: 380, y: 30, w: 670, h: 410 }, { x: 420, y: 0, w: 660, h: 580 }, [[560, 0], [1080, 0], [1080, 394], [420, 558.3]]);
    side(p, 'after', { x: 330, y: 500, w: 730, h: 520 }, { x: 420, y: 418, w: 660, h: 662 }, [[584, 541.5], [1080, 418], [1080, 1080], [450, 1080]]);
    const date = { x: 54, w: 370, h: 104, size: 82, weight: 800, track: -.04, maxLines: 1, min: .4 }, label = { x: 54, w: 370, h: 52, size: 38, weight: 600, track: -.02, maxLines: 1, min: .5 };
    p.text('date1', { ...date, y: 58, color: INK }); p.text('label1', { ...label, y: 166, color: INK });
    p.text('date2', { ...date, y: 860, color: v.on }); p.text('label2', { ...label, y: 968, color: v.on });
  },
};
