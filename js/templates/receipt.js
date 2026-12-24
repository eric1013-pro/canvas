// 영수증: 업데이트 소식을 항목으로
import { placeholders } from './placeholders.js';
import { S } from './page.js';
import { INK, WHITE, mix } from '../core/color.js';
import { textSlots, imageSlots } from './kit.js';
export const T = (title, items, sumValue, bye) => ({ cover: { texts: { title, work: '{name}', sumLabel: '합계', sumValue, bye }, lists: { items: items.map(([k, v]) => ({ k, v, flag: 'sample' })) } } });
const W = 734, H = 1296;
/** 아래가 톱니인 종이. 가운데가 원점 */
const paper = (w, h) => { const teeth = 20, s = w / teeth, d = h * .03; let out = `M${-w / 2} ${-h / 2}H${w / 2}V${h / 2 - d}`; for (let i = 1; i <= teeth; i++) out += `L${w / 2 - i * s} ${h / 2 - (i % 2 ? 0 : d)}`; return out + 'Z'; };
export default {
  id: 'receipt', name: '영수증', group: 'card', w: 1080, h: 1350, slices: 1, best: [], colorMode: 'mock', inkTouch: false, colors: ['#18794D', '#FF6B35'],
  fonts: ['cod', 'bhs'], kinds: ['cover'], layoutsFor: () => 1, startLayout: () => 0,
  copy: { quack: T('업데이트 내역', [['새 오리', '+2'], ['밤 전투', '+1'], ['보스 체력', '-10%'], ['버그', '-7']], S('더 재밌음'), '반품은 꽥으로 받습니다'), dko: T('업데이트 내역', [['새 기능', '+3'], ['채팅 속도', '+20%'], ['버그', '-12'], ['기다림', '-5초']], S('더 편해짐'), '문의는 크루 채팅으로') },
  generic: () => T('업데이트 내역', [['새 기능', '+1'], ['더 좋아진 것', '+2'], ['고친 것', '-3']], S('더 좋아짐'), S('감사합니다')).cover,
  images: w => ({ hero: placeholders(w).hero }),
  slots: () => [...textSlots({ title: '제목', work: '작품 이름', sumLabel: '합계 이름', sumValue: '합계 값', bye: '끝인사' }), { key: 'items', type: 'list', label: '항목', min: 3, max: 7, fields: ['k', 'v'] }, ...imageSlots({ hero: '주인공' })],
  edge: c => ({ top: c, bottom: c, left: c, right: c }),
  draw(p, v) {
    p.rect(0, 0, 1080, 1350, { fill: v.color });
    p.group({ x: 561, y: 626, rot: -3 }, () => p.path(paper(W, H), { fill: mix(v.color, INK, v.color === '#000000' ? 0 : .4) }));
    p.group({ x: 540, y: 605, rot: -3 }, () => {
      p.path(paper(W, H), { fill: WHITE });
      const L = -W / 2 + 62, w = W - 124, cod = { font: 'cod', color: INK, maxLines: 1, min: .4, valign: 'middle' }, rows = (v.page.lists.items ?? []).slice(0, 7), step = Math.min(78, 430 / Math.max(1, rows.length));
      let y = -H / 2 + 128; const rule = () => { p.path(`M${L} ${y + 24}h${w}`, { stroke: INK, lw: 4.3, dash: [14, 9] }); y += 50; };
      p.text('title', { x: L, y, w, h: 116, size: 104, font: 'bhs', lh: 1.1, align: 'center', valign: 'middle', color: INK, maxLines: 1, min: .4 }); y += 122;
      p.text('work', { ...cod, x: L, y, w, h: 62, size: 40, align: 'center' }); y += 62; rule();
      rows.forEach((_, i) => { const size = Math.min(43, step * .66); p.text(`items.${i}.k`, { ...cod, x: L, y, w: w * .62, h: step, size }); p.text(`items.${i}.v`, { ...cod, x: L + w * .64, y, w: w * .36, h: step, size, align: 'right' }); y += step; }); rule();
      p.text('sumLabel', { ...cod, x: L, y, w: w * .32, h: 98, size: 65, weight: 700 }); p.text('sumValue', { ...cod, x: L + w * .34, y, w: w * .66, h: 98, size: 65, weight: 700, align: 'right' }); y += 98; rule();
      p.text('bye', { ...cod, x: L, y, w, h: 62, size: 40, align: 'center' }); y += 84;
      const bar = Math.min(160, H / 2 - 70 - y); let d = ''; for (let x = 0; x < w; x += 45.4) for (const [a, b] of [[0, 7.6], [13, 3.2], [28, 12]]) if (x + a + b <= w) d += `M${L + x + a} ${y}h${b}v${bar}h${-b}Z`; p.path(d, { fill: INK });
    });
    p.image('hero', { x: 726, y: 1000, w: 396, h: 392, anchor: 'bottom', frame: 'sticker', icon: true, bg: v.color });
  },
};
