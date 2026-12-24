// 대화: 말풍선이 쌓이고 큰 외침이 끼어든다.
import { placeholders } from './placeholders.js';
import { S } from './page.js';
import { INK, WHITE, contrast } from '../core/color.js';
import { textSlots, imageSlots } from './kit.js';
const SIZE = 65, LH = 1.25, PX = 54, PY = 32, M = 65;
export const T = (name, shout, ...rows) => ({ cover: { texts: { name, shout }, lists: { bubbles: rows.map(([who, v, flag]) => ({ who, v, ...(flag && { flag }) })) } } });
/** 말풍선 하나. 글 길이에 맞춰 커지고, 말한 쪽의 아래 모서리만 각지다. */
export function bubble(p, i, row, { y, max = 760, bottom = false }) {
  const m = p.measure(String(row.v), { w: max - 2 * PX, h: 330, size: SIZE, font: 'jua', lh: LH, min: .5 }), w = Math.max(150, m.w + 2 * PX), h = Math.max(1, m.lines.length) * m.size * LH + 2 * PY, me = row.who === 'me', x = me ? M : 1080 - M - w, top = bottom ? y - h : y, r = Math.min(SIZE, h / 2), a = me ? r : 11, b = me ? 11 : r;
  p.path(`M${x + r} ${top}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - r - a}a${a} ${a} 0 0 1 ${-a} ${a}h${a + b - w}a${b} ${b} 0 0 1 ${-b} ${-b}v${b + r - h}a${r} ${r} 0 0 1 ${r} ${-r}Z`, { fill: me ? WHITE : INK });
  p.text(`bubbles.${i}.v`, { x: x + PX, y: top + PY, w: w - 2 * PX + 1, h: h - 2 * PY, size: SIZE, font: 'jua', lh: LH, color: me ? INK : WHITE, min: .5, over: true });
  return h;
}
export default {
  id: 'chat', name: '대화', group: 'card', w: 1080, h: 1350, slices: 1, best: ['quack', 'dko'], colorMode: 'mock', inkTouch: false, colors: ['#FFD91A', '#7FD6FF'],
  fonts: ['jua'], kinds: ['cover'], layoutsFor: () => 1, startLayout: () => 0,
  copy: { quack: T('대장 오리', '꽥!', ['you', '대장, 사방이 적이에요'], ['you', '어떻게 하죠?'], ['me', '길 열렸다. 가자']), dko: T('크루 채팅', '모여!', ['you', '다들 어디 있어요?'], ['you', '소식은 어디서 봐요?'], ['me', '여기 다 있어요']) },
  generic: () => T('{name}', S('짠!'), ['you', '첫 번째 말을 적어 주세요', 'sample'], ['you', '두 번째 말', 'sample'], ['me', '대답을 적어 주세요', 'sample']).cover,
  images: w => ({ avatar: placeholders(w).hero, hero: placeholders(w).hero }),
  slots: () => [...textSlots({ name: '상대 이름', shout: '큰 외침' }), { key: 'bubbles', type: 'list', label: '말풍선', min: 2, max: 5, fields: ['who', 'v'] }, ...imageSlots({ hero: '주인공', avatar: '동그란 그림' })],
  edge: c => ({ top: c, bottom: c, left: c, right: c }),
  draw(p, v) {
    p.rect(0, 0, 1080, 1350, { fill: v.color });
    p.circle(M + 70, M + 70, 70, { fill: WHITE }); p.image('avatar', { x: M, y: M, w: 140, h: 140, cover: true, r: 70, bg: WHITE });
    p.text('name', { x: M + 172, y: M, w: 740, h: 140, size: 58, font: 'jua', valign: 'middle', color: v.on, maxLines: 1, min: .5 });
    const rows = (v.page.lists.bubbles ?? []).slice(0, 5), last = rows.at(-1); let y = 262;
    rows.slice(0, -1).forEach((r, i) => { y += bubble(p, i, r, { y }) + 22; });
    const mine = last?.who !== 'you', hero = { x: mine ? 640 : -34, y: 832, w: 474, h: 475, anchor: 'bottom', frame: 'sticker', icon: true, bg: v.color };
    const top = Math.min(y + 44, 950), room = 1176 - top; // 돌린 글자의 오른쪽 위가 말풍선을 가리지 않게
    p.text('shout', { x: 60, y: top, w: 960, h: room, size: Math.min(670, room * 1.12), font: 'bhs', lh: .9, track: -.04, rot: -8, align: 'center', valign: 'middle', color: contrast(v.color, WHITE) < 1.15 ? v.work.bright : WHITE, stroke: INK, strokeW: Math.min(56, room * .09), maxLines: 2, min: .12, bleed: true, over: true });
    p.image('hero', hero);
    if (last) bubble(p, rows.length - 1, last, { y: 1274, max: 620, bottom: true });
  },
};
