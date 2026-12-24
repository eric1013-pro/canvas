// 실루엣: 누가 나올지 숨긴다. 조연 그림을 자동으로 검게 만든다.
import { placeholders } from './placeholders.js';
import { packOf } from '../core/packs.js';
import { S } from './page.js';
import { one, textSlots, imageSlots, filledKeys, numbered, range } from './kit.js';
/** 조연 수마다 [왼쪽, 폭]. 뒤에 적은 것이 앞에 선다. */
const SPOTS = { 1: [[190, 700]], 2: [[-40, 660], [470, 640]], 3: [[-40, 500], [620, 500], [270, 540]], 4: [[-54, 410], [454, 400], [194, 410], [670, 432]] };
export default {
  id: 'silhouette', name: '실루엣', group: 'tease', w: 1080, h: 1350, slices: 1, best: [], colorMode: 'mock', inkTouch: false, colors: ['#FF4A28', '#FFD91A'],
  fonts: ['bhs'], kinds: ['main'], layoutsFor: () => 1, startLayout: () => 0,
  copy: { quack: one({ title: S('다음 오리는\n누구일까'), sub: '{name}, {kind}' }), dko: one({ title: S('새 얼굴은\n누구일까'), sub: '{name}, {kind}' }) },
  generic: w => one({ title: S('누가\n나올까'), sub: w.kind ? '{name}, {kind}' : '{name}' }).main,
  images(w) {
    const known = w.images?.cast?.length || packOf(w.id) || w.id === 'quack';
    return numbered('cast', known ? placeholders(w).cast.slice(0, 4) : range(4).map(() => 'art:blank:figure'));
  },
  slots: page => [...textSlots({ title: '제목', sub: '작은 글' }), ...imageSlots(Object.fromEntries(filledKeys(page, 'cast', 4).map((k, i) => [k, `조연 ${i + 1}`])))],
  edge: c => ({ top: c, bottom: c, left: c, right: c }),
  draw(p, v) {
    p.rect(0, 0, 1080, 1350, { fill: v.color });
    p.text('title', { x: 65, y: 70, w: 950, h: 440, size: 221, font: 'bhs', lh: .98, track: -.03, color: v.on, maxLines: 3, min: .4 });
    p.text('sub', { x: 65, y: 540, w: 950, h: 62, size: 46, weight: 700, track: -.02, color: v.on, maxLines: 1, min: .5 });
    const keys = filledKeys(v.page, 'cast', 4), spots = SPOTS[keys.length] ?? [];
    keys.forEach((k, i) => { const [x, w] = spots[i]; p.image(k, { x, y: keys.length > 1 ? 610 : 672, w, h: keys.length > 1 ? 772 : 710, anchor: 'bottom', silhouette: { edge: v.color, fill: v.plate, width: 7.5 } }); });
  },
};
