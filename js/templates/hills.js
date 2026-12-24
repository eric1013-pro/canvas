// 하늘과 언덕: 세로 포스터. 배경 그림을 넣으면 언덕 대신 나온다.
import { placeholders } from './placeholders.js';
import { packOf } from '../core/packs.js';
import { S } from './page.js';
import { INK, WHITE } from '../core/color.js';
import { one, textSlots, imageSlots } from './kit.js';
export default {
  id: 'hills', name: '하늘과 언덕', group: 'tease', w: 1080, h: 1440, slices: 1, best: [], colorMode: 'none', inkTouch: false, colors: [],
  fonts: ['gas'], kinds: ['main'], layoutsFor: () => 1, startLayout: () => 0,
  copy: { quack: one({ title: '{name}', line: '{line}' }), dko: one({ title: S('모두\n모인다'), line: '{line}' }) },
  /** 그림이 없는 작품은 이름 글자가 주인공 자리에 서므로, 제목에는 다른 말을 쓴다 */
  generic: w => one({ title: placeholders(w).hero === 'art:letter' ? S('곧 만나요') : '{name}', line: w.line || S('한 줄 소개를 적어 주세요') }).main,
  images: w => ({ backdrop: 'art:' + (packOf(w.id)?.scene ?? 'scene:hills'), hero: placeholders(w).hero }),
  slots: () => [...textSlots({ title: '큰 이름', line: '한 줄' }), ...imageSlots({ hero: '주인공', backdrop: '배경' })],
  edge: () => ({ top: INK, bottom: INK, left: INK, right: INK }),
  draw(p, v) {
    p.image('backdrop', { x: 0, y: 0, w: 1080, h: 1440, cover: true });
    if (!v.page.images.backdrop?.src?.startsWith('art:')) p.rect(0, 806, 1080, 634, { fill: p.linear(0, 806, 0, 1440, [[0, '#0B0A1600'], [.45, '#0B0A16B0'], [1, '#0B0A16E8']]) });
    p.image('hero', { x: 240, y: 470, w: 600, h: 520, anchor: 'bottom', letter: { x: 140, y: 440, w: 800, h: 500 }, tint: WHITE, frame: 'sticker' });
    p.text('title', { x: 50, y: 972, w: 980, h: 300, size: 356, font: 'gas', lh: .96, track: .01, align: 'center', valign: 'middle', color: WHITE, maxLines: 2, min: .2 });
    p.text('line', { x: 60, y: 1318, w: 960, h: 62, size: 50, weight: 600, track: -.02, align: 'center', color: WHITE, maxLines: 1, min: .5 });
  },
};
