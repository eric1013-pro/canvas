// 수집 카드: 금빛 테를 두른 캐릭터 카드
import { placeholders } from './placeholders.js';
import { S } from './page.js';
import { INK, WHITE } from '../core/color.js';
import { one, textSlots, imageSlots, or } from './kit.js';
const TABLE = '#201D1B', GOLD = ['#FFE9A8', '#E3A53A', '#FFF6D6', '#C7812A', '#FFE08A', '#B87421', '#FFE9A8'];
const bars = (...list) => list.map(([k, v]) => ({ k, v, flag: 'sample' }));
export const T = (name, skill, desc, rows) => one({ name, no: '01', skill, desc }, { bars: bars(...rows) });
export default {
  id: 'card', name: '수집 카드', group: 'promo', w: 1080, h: 1440, slices: 1, best: ['quack'], colorMode: 'mock', inkTouch: false, colors: ['#C8102E', '#1F75FF'],
  fonts: ['bhs'], kinds: ['main'], layoutsFor: () => 1, startLayout: () => 0,
  copy: { quack: T('대장 오리', '한 번에 꽥!', '꽥! 한 번으로 길을 연다.', [['세기', 90], ['넓이', 70], ['빠르기', 45]]), dko: T('크루 앱', '모두 모여', '채팅, 커뮤니티, 상점, 작품 공간을 한곳에 모은다.', [['반가움', 90], ['수다', 80], ['조용함', 20]]) },
  generic: w => T(or(w.kind, '이름'), or(w.features?.[0]?.t, '기술 이름'), or(w.features?.[0]?.d, '어떤 기술인지 적어 주세요.'), [['세기', 80], ['넓이', 60], ['빠르기', 40]]).main,
  images: w => ({ hero: placeholders(w).hero }),
  slots: () => [...textSlots({ name: '이름', no: '번호', skill: '기술 이름', desc: '기술 설명' }), { key: 'bars', type: 'list', label: '막대', min: 2, max: 4, fields: ['k', 'v'], controls: { v: 'range' }, names: { v: '값' } }, ...imageSlots({ hero: '주인공' })],
  edge: () => ({ top: TABLE, bottom: TABLE, left: TABLE, right: TABLE }),
  draw(p, v) {
    p.rect(0, 0, 1080, 1440, { fill: TABLE }); p.rect(54, 54, 972, 1332, { r: 54, fill: p.conic(637, 587, 210, GOLD) });
    const x = 91, y = 91, w = 898, h = 1258, r = 28, inner = `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
    p.path(inner, { fill: v.color }); p.group({ clip: inner }, () => p.rays({ cx: 540, cy: 600, r: 1100, n: 30, color: v.on === WHITE ? '#FFFFFF24' : '#0B0A1614', from: -86 }));
    p.text('name', { x: 134, y: 122, w: 640, h: 116, size: 97, font: 'bhs', valign: 'middle', color: v.on, maxLines: 1, min: .4 });
    p.text('no', { x: 790, y: 122, w: 156, h: 116, size: 91, font: 'bhs', align: 'right', valign: 'middle', color: v.on === WHITE ? '#FFE08A' : INK, maxLines: 1, min: .4 });
    const rows = (v.page.lists.bars ?? []).slice(0, 4), desc = p.measure(v.page.texts.desc?.v ?? '', { w: 726, h: 124, size: 44, scale: v.page.texts.desc?.s ?? 1, weight: 600, lh: 1.4, maxLines: 2 }), dh = Math.max(1, desc.lines.length) * desc.size * 1.4, ph = 34 + 88 + dh + 22 + rows.length * 54 + 30, top = 1306 - ph;
    p.image('hero', { x: 130, y: 236, w: 820, h: top - 236 + 44, anchor: 'bottom', frame: 'photo', bg: v.color });
    p.rect(134, top, 812, ph, { r: 22, fill: '#FFF7E2' });
    p.text('skill', { x: 177, y: top + 34, w: 726, h: 80, size: 67, font: 'bhs', valign: 'middle', color: INK, maxLines: 1, min: .4 });
    p.text('desc', { x: 177, y: top + 122, w: 726, h: 124, size: 44, weight: 600, lh: 1.4, color: INK, maxLines: 2 });
    rows.forEach((row, i) => { const by = top + 122 + dh + 22 + i * 54, k = Math.max(0, Math.min(100, Number(row.v) || 0)) / 100; p.text(`bars.${i}.k`, { x: 177, y: by, w: 150, h: 54, size: 40, weight: 800, track: -.02, valign: 'middle', color: INK, maxLines: 1, min: .5 }); p.rect(340, by + 13, 563, 28, { fill: '#0B0A1626' }); p.rect(340, by + 13, 563 * k, 28, { fill: INK }); });
  },
};
