// 이어지는 스토어 화면: 세 장이 한 그림. 장 사이 틈은 결과물에 넣지 않는다.
import { placeholders } from './placeholders.js';
import { packOf } from '../core/packs.js';
import { S } from './page.js';
import { mix, INK } from '../core/color.js';
import { one, textSlots, imageSlots, filledKeys, numbered, or } from './kit.js';
import { random } from '../core/shape.js';
export const T = (t1, t2, t3) => one({ t1, t2, t3 });
const CX = 1620, CY = 1256, RINGS = [[655, 419, 85, ''], [1015, 575, 65, '99'], [1407, 730, 46, '4D']];
/** 둘레의 무리: 조연이 있으면 조연, 꽥꽥 특공대는 적 떼, 없으면 원 */
function crowd(p, v) {
  const rnd = random(17), own = filledKeys(v.page, 'cast', 6);
  if (own.length) { const at = [[250, 1330], [2990, 1330], [560, 1690], [2680, 1690], [430, 900], [2810, 900]]; own.forEach((k, i) => { p.circle(at[i][0], at[i][1] + 20, 222, { fill: v.work.bright, stroke: v.on, lw: 14 }); p.image(k, { x: at[i][0] - 230, y: at[i][1] - 230, w: 460, h: 460, frame: 'sticker', bg: v.work.bright }); }); return; }
  for (let i = 0; i < 17; i++) {
    const a = i / 17 * 6.283, d = rnd(330, 430), x = (495 + Math.cos(a) * d * 1.15) * 3.273, y = (390 + Math.sin(a) * d * .62) * 3.273 - 22, z = rnd(56, 104) * 3.273; if (y < 680 || Math.abs(x - CX) < 660) continue;
    if (v.work.id === 'quack') p.art('foe', x - z / 2, y - z / 2, z, z, { color: ['#0B3D28', '#5A1C4A', '#1D2F66'][i % 3] });
    else p.circle(x, y, z * .3, { fill: i % 2 ? v.work.bright : mix(v.color, INK, .45), stroke: v.on, lw: 14 });
  }
}
export default {
  id: 'store', name: '이어지는 스토어 화면', group: 'promo', w: 3240, h: 1920, slices: 3, best: [], colorMode: 'work', inkTouch: false, colors: ['#1F75FF', '#E5262B'],
  fonts: [], kinds: ['main'], layoutsFor: () => 1, startLayout: () => 0,
  copy: { quack: T('사방이\n적일 때', '답은\n꽥!', '설치 없이\n바로 플레이'), dko: T('흩어진\n이야기를', '한곳에\n모았습니다', '지금\n열어 보세요') },
  generic: w => T(or(w.features?.[0]?.t, '첫 번째\n자랑'), or(w.line, '한 줄 소개'), or(w.cta, '지금\n만나 보세요')).main,
  images(w) { const a = placeholders(w), many = w.images?.cast?.length || packOf(w.id)?.many; return { hero: a.hero, ...(many && numbered('cast', a.cast.filter(s => s !== a.hero).slice(0, 6))) }; },
  slots: page => [...textSlots({ t1: '첫째 장 제목', t2: '둘째 장 제목', t3: '셋째 장 제목' }), ...imageSlots({ hero: '주인공', ...Object.fromEntries(filledKeys(page, 'cast', 6).map((k, i) => [k, `조연 ${i + 1}`])) })],
  edge: c => ({ top: c, bottom: c, left: c, right: c }),
  draw(p, v) {
    p.rect(0, -p.bleed.top, 3240, 1920 + p.bleed.top + p.bleed.bottom, { fill: v.color });
    for (const [rx, ry, lw, a] of RINGS) p.path(`M${CX - rx} ${CY}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`, { stroke: v.on + a, lw });
    crowd(p, v);
    p.image('hero', { x: CX - 660, y: 600, w: 1320, h: 1320, letter: { x: CX - 905, y: 652, w: 1810, h: 1208 }, bg: v.color, frame: 'card' });
    ['t1', 't2', 't3'].forEach((k, i) => p.text(k, { x: 1080 * i + 76, y: 132, w: 928, h: 400, size: 168, weight: 900, lh: 1.08, track: -.05, align: 'center', color: v.on, maxLines: 3, min: .4 }));
  },
};
