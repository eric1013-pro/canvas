// 피규어 포장: 고리에 걸린 장난감 상자
import { placeholders } from './placeholders.js';
import { packOf } from '../core/packs.js';
import { S } from './page.js';
import { contrast, onColor, WHITE } from '../core/color.js';
import { one, textSlots, imageSlots, or } from './kit.js';
const WALL = '#D9DCD6', HOLE = '#7D827A';
const box = (brand, name, desc, sticker) => one({ brand, name, desc, sticker });
export default {
  id: 'figure', name: '피규어 포장', group: 'tease', w: 1080, h: 1440, slices: 1, best: [], colorMode: 'mock', inkTouch: false, colors: ['#2B2450', '#C8102E'],
  fonts: ['bhs'], kinds: ['main'], layoutsFor: () => 1, startLayout: () => 0,
  copy: { quack: box('{name}', '노란 오리', '{kind}\n오리 15종 중 하나', '바로\n플레이'), dko: box('크루 한 상자', '{kind}', '채팅, 커뮤니티,\n상점, 작품 공간', '운영\n중') },
  generic: w => { const letter = placeholders(w).hero === 'art:letter'; return box(letter ? S('새로 나온') : '{name}', or(letter ? w.name : w.kind, '이름'), or(w.line, '한 줄 소개를\n적어 주세요'), S('공개\n예정')).main; },
  images: w => ({ fig1: placeholders(w).hero }),
  slots: () => [...textSlots({ brand: '상표', name: '이름', desc: '설명', sticker: '스티커' }), ...imageSlots({ fig1: '피규어' })],
  edge: () => ({ top: WALL, bottom: WALL, left: WALL, right: WALL }),
  draw(p, v) {
    p.rect(0, 0, 1080, 1440, { fill: WALL }); for (let y = 48.6; y < 1440; y += 97.2) for (let x = 48.6; x < 1080; x += 97.2) p.circle(x, y, 15, { fill: HOLE });
    const X = 130, Y = 65, W = 821, H = 1310, base = Y + H - 178, pop = contrast(v.work.bright, v.color) >= 3 ? v.work.bright : v.on;
    p.rect(X + 32, Y + 32, W, H, { r: 32, fill: '#0B0A1640' }); p.rect(X, Y, W, H, { r: 32, fill: v.color });
    p.group({ clip: `M${X + 32} ${Y}h${W - 64}a32 32 0 0 1 32 32v${H - 64}a32 32 0 0 1 -32 32h${64 - W}a32 32 0 0 1 -32 -32v${64 - H}a32 32 0 0 1 32 -32Z` }, () => {
      p.rays({ cx: 540, cy: 800, r: 1200, n: 20, color: v.on === WHITE ? '#FFFFFF17' : '#0B0A160D', from: -90 });
      p.rect(X, base, W, H, { fill: pop });
    });
    p.rect(X + 313, Y + 32, 194, 58, { r: 29, fill: WALL });
    p.text('brand', { x: X + 40, y: Y + 108, w: W - 80, h: 186, size: 146, font: 'bhs', lh: 1.1, align: 'center', valign: 'middle', color: pop, maxLines: 2, min: .3 });
    const bx = X + 76, by = Y + 312, bw = W - 152, bh = base - by - 34, round = `M${bx + 97} ${by}h${bw - 194}a97 97 0 0 1 97 97v${bh - 151}a54 54 0 0 1 -54 54h${108 - bw}a54 54 0 0 1 -54 -54v${151 - bh}a97 97 0 0 1 97 -97Z`, stand = packOf(v.work.id)?.stand;
    if (stand) p.art(stand, bx + 110, by + bh - 168, bw - 220, (bw - 220) * .3); else p.path(`M${bx + 150} ${by + bh - 62}a${bw / 2 - 150} 30 0 1 0 ${bw - 300} 0a${bw / 2 - 150} 30 0 1 0 ${300 - bw} 0Z`, { fill: '#0B0A1640' });
    p.image('fig1', { x: bx + 40, y: by + 36, w: bw - 80, h: bh - (stand ? 150 : 96), anchor: 'bottom', frame: 'card' });
    p.path(round, { fill: p.linear(bx, by, bx + bw, by + 180, [[0, '#FFFFFF5C'], [.34, '#FFFFFF24'], [.6, '#FFFFFF12'], [1, '#FFFFFF40']]), stroke: '#FFFFFF9C', lw: 8.6 });
    p.rect(bx + 48, by + 60, 46, bh - 230, { r: 23, fill: '#FFFFFF85' });
    p.burst({ x: X + W - 292, y: by + 4, w: 262 }, '#FF3D7F');
    p.text('sticker', { x: X + W - 249, y: by + 60, w: 176, h: 150, size: 68, font: 'bhs', lh: 1.05, rot: 12, align: 'center', valign: 'middle', color: WHITE, maxLines: 2, min: .4 });
    p.text('name', { x: X + 50, y: base + 12, w: 400, h: 154, size: 96, font: 'bhs', lh: 1.05, valign: 'middle', color: onColor(pop), maxLines: 2, min: .4 });
    p.text('desc', { x: X + 470, y: base + 12, w: 306, h: 154, size: 38, weight: 700, lh: 1.3, track: -.02, align: 'right', valign: 'middle', color: onColor(pop), maxLines: 3, min: .5 });
  },
};
