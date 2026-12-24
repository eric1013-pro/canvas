// 기념 우표
import { placeholders } from './placeholders.js';
import { packOf, makerOf } from '../core/packs.js';
import { onColor, INK } from '../core/color.js';
const PAPER = { quack: '#FFD91A', dko: '#1A1818' };
/** 우표 수마다 [x, y, 폭, 기울기] */
const SPOTS = {
  1: [[205, 130, 670, -3]],
  2: [[40, 56, 560, -5], [482, 362, 560, 4]],
  3: [[86, 48, 421, -4], [572, 36, 421, 3], [330, 548, 421, -2]],
  4: [[86, 48, 421, -4], [572, 32, 421, 3], [62, 540, 421, 2.5], [548, 540, 421, -3]],
};
/** 첫 우표의 모서리에 찍힌 도장. 안의 글은 로고가 아니라 일반 글자다. */
function postmark(p, x, y, r, ink) {
  p.group({ x, y, rot: -8, alpha: .88 }, () => {
    const o = { stroke: ink, lw: r * .055 }; p.circle(0, 0, r, o); p.circle(0, 0, r * .65, o);
    p.textArc(p.maker(), { cx: 0, cy: 0, r: r * .74, size: r * .205, weight: 900, color: ink });
    const t = { x: -r * .56, w: r * 1.12, weight: 900, align: 'center', valign: 'middle', color: ink, maxLines: 1, over: true, min: .4 };
    p.text('year', { ...t, y: -r * .4, h: r * .42, size: r * .36 }); p.text('date', { ...t, y: r * .02, h: r * .34, size: r * .27 });
  });
}
function stamp(p, v, row, i, [x, y, w, rot]) {
  const k = w / 421, h = 497 * k, work = v.works.find(o => o.id === row.workId) ?? v.work, paper = PAPER[work.id] ?? packOf(work.id)?.paper ?? work.bright, on = onColor(paper), pad = 28 * k;
  p.group({ x: x + w / 2, y: y + h / 2, rot }, () => {
    const X = -w / 2, Y = -h / 2, own = p.view.work;
    p.perforated({ x: X, y: Y, w, h, hole: 10 * k, gap: 35 * k }, '#FFFFFF');
    p.rect(X + pad, Y + pad, w - 2 * pad, h - 2 * pad, { fill: paper });
    p.view.work = work; // 이름 글자 그림이 그 작품의 이름으로 나오게
    p.group({ clip: [[X + pad, Y + pad], [X + w - pad, Y + pad], [X + w - pad, Y + h - pad], [X + pad, Y + h - pad]] }, () => p.image(row.img, { x: X + 46 * k, y: Y + 92 * k, w: w - 92 * k, h: h - 200 * k, bg: paper, frame: 'card' }));
    p.view.work = own;
    if (i === 0) postmark(p, X + w * .27, Y + h * .22, w * .2, on);
    p.text(`stamps.${i}.price`, { x: X + 180 * k, y: Y + 42 * k, w: w - 224 * k, h: 60 * k, size: 52 * k, font: 'bhs', align: 'right', color: on, maxLines: 1, min: .4 });
    p.text(`stamps.${i}.name`, { x: X + 46 * k, y: Y + h - 104 * k, w: w - 92 * k, h: 62 * k, size: 52 * k, weight: 900, track: -.04, valign: 'bottom', color: on, maxLines: 1, min: .3 });
  });
}
const row = (w, i) => ({ workId: w.id, name: placeholders(w).hero === 'art:letter' && w.kind ? w.kind : w.name, price: '330', img: 'stamp' + (i + 1) });
/** 저절로 함께 넣어도 되는 작품: 공개된 것, 그리고 만든 곳이 같은 것 */
const mate = work => w => !w.private && makerOf(w) === makerOf(work);
const none = { main: { texts: {} } };
export default {
  id: 'stamps', name: '기념 우표', group: 'promo', w: 1080, h: 1080, slices: 1, best: [], colorMode: 'mock', inkTouch: false, colors: ['#0E2A5C', '#C8102E'],
  fonts: ['bhs'], kinds: ['main'], layoutsFor: () => 1, startLayout: () => 0,
  copy: { quack: none, dko: none }, generic: () => none.main, images: () => ({}),
  /** 고른 작품과, 같은 곳에서 만든 나머지 공개 작품으로 시작한다. */
  start(page, work, works, now) {
    const list = [work, ...works.filter(w => w.id !== work.id && mate(work)(w))].slice(0, 4);
    page.lists.stamps = list.map(row); list.forEach((w, i) => { page.images['stamp' + (i + 1)] = { src: placeholders(w).hero, x: 0, y: 0, s: 1 }; });
    page.texts = { year: { v: String(now.getFullYear()), s: 1, flag: null }, date: { v: `${now.getMonth() + 1}.${now.getDate()}`, s: 1, flag: null } };
  },
  /** 줄에서 작품을 바꾸면 이름과 그림도 그 작품의 것으로 */
  rowWork: w => ({ row: { workId: w.id, name: row(w, 0).name }, src: placeholders(w).hero }),
  /** 아직 없는 공개 작품을 먼저 더한다 */
  addRow(page, work, works) {
    const rows = page.lists.stamps, w = works.find(w => mate(work)(w) && !rows.some(r => r.workId === w.id)) ?? work, i = [0, 1, 2, 3].find(i => !rows.some(r => r.img === 'stamp' + (i + 1)));
    return { row: row(w, i), src: placeholders(w).hero };
  },
  slots: page => [{ key: 'year', type: 'text', label: '도장 연도' }, { key: 'date', type: 'text', label: '도장 날짜' }, { key: 'stamps', type: 'list', label: '우표', min: 1, max: 4, fields: ['workId', 'name', 'price'] },
    ...page.lists.stamps.map((r, i) => ({ key: r.img, type: 'image', label: `우표 ${i + 1} 그림` }))],
  edge: c => ({ top: c, bottom: c, left: c, right: c }),
  draw(p, v) {
    p.rect(0, 0, 1080, 1080, { fill: v.color });
    const rows = v.page.lists.stamps; rows.forEach((r, i) => stamp(p, v, r, i, SPOTS[rows.length][i]));
  },
};
