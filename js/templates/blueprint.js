// 설계도: 도면 위에 치수와 설명. 400x500 눈금을 2.7배로 그린다.
import { placeholders } from './placeholders.js';
import { packOf } from '../core/packs.js';
import { S } from './page.js';
import { one, textSlots, imageSlots } from './kit.js';
const COD = { font: 'cod' };
export const T = (title, sheet, notes) => one({ title, sheet, by: '' }, { notes });
const N = (...list) => list.map(v => ({ v, flag: 'sample' }));
/** 설명선: [글 x, y, 정렬, 그림 안의 점(0~1)] */
const NOTES = [[24, 'left', .2, .06], [376, 'right', .8, .3], [24, 'left', .42, .56], [376, 'right', .8, .88]];
export default {
  id: 'blueprint', name: '설계도', group: 'dev', w: 1080, h: 1350, slices: 1, best: [], colorMode: 'mock', inkTouch: false, colors: ['#123E78', '#1F5F4A'],
  fonts: ['cod', 'bhs'], kinds: ['main'], layoutsFor: () => 2, startLayout: w => packOf(w.id)?.plan && !w.images?.screens?.length ? 0 : 1,
  copy: { quack: T('전투는 이렇게\n생겼습니다', '전투 화면', N('남은 체력', '몰려오는 적', '꽥! 하는 오리', '꽥! 단추')), dko: T('앱은 이렇게\n생겼습니다', '첫 화면', N('이름과 알림', '새 소식', '채팅과 커뮤니티', '아래 단추')) },
  generic: () => T(S('화면은 이렇게\n생겼습니다'), S('화면 구성'), N('첫 번째 설명', '두 번째 설명')).main,
  images: w => ({ plan: packOf(w.id)?.plan && !w.images?.screens?.length ? 'art:' + packOf(w.id).plan : placeholders(w).screens[0] }),
  slots: () => [...textSlots({ title: '제목', sheet: '도면 이름', by: '작성 (비우면 만든 곳)' }), { key: 'notes', type: 'list', label: '설명선', min: 1, max: 4, fields: ['v'] }, ...imageSlots({ plan: '도면 그림' })],
  edge: c => ({ top: c, bottom: c, left: c, right: c }),
  draw(p, v) {
    p.rect(0, 0, 1080, 1350, { fill: v.color });
    const on = v.on, thin = { stroke: on, lw: 1.2 }, notes = (v.page.lists.notes ?? []).slice(0, 4);
    p.group({ scale: 2.7 }, () => {
      let grid = ''; for (let i = 16; i < 500; i += 16) grid += `M0 ${i}H400` + (i < 400 ? `M${i} 0V500` : ''); p.path(grid, { stroke: on + '1C', lw: .5 });
      p.path('M16 16h368v468H16ZM16 434h368M250 434v50', thin);
      const small = { ...COD, h: 15, size: 12, color: on, maxLines: 1 }, bold = { ...COD, h: 19, size: 14, weight: 700, color: on, maxLines: 1, min: .45 };
      p.label('도면', { ...small, x: 28, y: 443, w: 60 }); p.text('sheet', { ...bold, x: 28, y: 460, w: 212 });
      p.label('작성', { ...small, x: 262, y: 443, w: 60 }); p.text('by', { ...bold, x: 262, y: 460, w: 114, ...(!v.page.texts.by?.v && { value: p.maker() }) });
      if (v.page.layout === 0) { // 판 도면: 그림을 크게 놓고 설명은 아래 두 줄로
        p.image('plan', { x: 18, y: 124, w: 338, h: 262, frame: 'card' });
        notes.forEach((_, i) => { const x = i % 2 ? 214 : 28, y = 392 + (i >> 1) * 20; p.path(`M${x} ${y + 9}h10`, thin); p.text(`notes.${i}.v`, { ...COD, x: x + 15, y, w: i % 2 ? 152 : 168, h: 18, size: 13, valign: 'middle', color: on, maxLines: 1, min: .5 }); });
        return;
      }
      const s = p.source(v.page.images.plan?.src), wide = s.w > s.h, k = Math.min((wide ? 300 : 150) / s.w, (wide ? 200 : 274) / s.h), w = s.w * k, h = s.h * k, x = 200 - w / 2, y = 288 - h / 2;
      p.image('plan', { x, y, w, h, cover: true, bg: v.work.dark }); p.path(`M${x} ${y}h${w}v${h}h${-w}Z`, { stroke: on, lw: 1.6 });
      p.path(`M${x} ${y - 10}h${w}m${-w} -5v10M${x + w} ${y - 15}v10M${x - 10} ${y}v${h}m-5 ${-h}h10M${x - 15} ${y + h}h10`, thin);
      notes.forEach((_, i) => { // 세로 그림은 양옆에, 가로 그림은 위아래에
        const [tx, align, u, t] = NOTES[i], left = align === 'left', px = x + w * u, py = y + h * t, tw = wide ? 160 : x - 48, bx = left ? tx : tx - tw, by = wide ? (i < 2 ? y - 42 : y + h + 14) : Math.min(py - 26, 392);
        p.text(`notes.${i}.v`, { ...COD, x: bx, y: by, w: tw, h: wide ? 18 : 34, size: 13, lh: 1.25, align, valign: 'bottom', color: on, maxLines: wide ? 1 : 2, min: .5 });
        const low = by + (wide ? 18 : 34) + 3; p.path(wide ? `M${left ? bx : bx + tw} ${i < 2 ? low : by - 3}H${left ? Math.max(bx + 8, px) : Math.min(bx + tw - 8, px)}L${px} ${py}` : `M${left ? bx : bx + tw} ${low}H${left ? bx + tw : bx}L${px} ${py}`, thin); p.circle(px, py, 3, { fill: on });
      });
    });
    p.text('title', { x: 76, y: 78, w: 928, h: 262, size: 123, font: 'bhs', lh: 1.05, color: on, maxLines: 2, min: .4 });
  },
};
