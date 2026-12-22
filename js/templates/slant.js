// 기운 판: 스튜디오 기본. 판의 기울기는 E 심볼과 같다.
import { placeholders } from './placeholders.js';
import { packOf } from '../core/packs.js';
import { S } from './page.js';
import { plateFor, onColor, INK, WHITE } from '../core/color.js';
import { SLOPE } from '../core/shape.js';

const M = 65, RISE = 1080 * SLOPE;
/** 왼쪽 끝의 위(y0)와 아래(y1) 높이로 정하는, 오른쪽이 올라간 띠 */
const band = (y0, y1) => [[0, y0], [1080, y0 - RISE], [1080, y1 - RISE], [0, y1]];
const below = y => [[0, y], [1080, y - RISE], [1080, 1080], [0, 1080]], above = y => [[0, 0], [1080, 0], [1080, y - RISE], [0, y]];
const TITLE = { font: 'pre', weight: 900, track: -.05, lh: 1.02, maxLines: 3 }, SUB = { weight: 800, track: -.02, lh: 1.25, maxLines: 3 };

/** 오려 낸 그림은 그대로, 네모난 사진은 판과 같은 기울기의 틀에, 이름 글자는 띠를 따라 기울여 name 자리에 [가운데 x, 가운데 y, 폭] */
function hero(p, v, { x, y, w, h = w, name }, key = 'hero') {
  const s = p.source(v.page.images[key]?.src);
  if (s.name === 'letter') { const n = name[2] * (v.work.name.includes(' ') ? .48 : 1); p.group({ x: name[0], y: name[1], skewY: -13.99 }, () => p.image(key, { x: -n / 2, y: -n / 2, w: n, h: n })); return; }
  if (s.cut) { p.image(key, { x, y, w, h }); return; }
  const fw = w * .86, fh = h * .8, X = x + (w - fw) / 2, Y = y + (h - fh) / 2, rise = fw * SLOPE, e = 14, frame = (o = 0) => [[X - o, Y + rise - o], [X + fw + o, Y - o], [X + fw + o, Y + fh - rise + o], [X - o, Y + fh + o]];
  p.poly(frame(e), WHITE); p.group({ clip: frame() }, () => p.image(key, { x: X, y: Y, w: fw, h: fh, cover: true }));
}
const COVER = [
  (p, v, ink) => {
    p.poly(above(670), v.plate); p.poly(band(694, 975), v.color); hero(p, v, { x: 529, y: 306, w: 583, h: 628, name: [772, 642, 540] });
    p.text('title', { ...TITLE, x: M, y: 76, w: 950, h: 300, size: 145, color: ink });
    p.text('sub', { ...SUB, x: M, y: 700, w: 440, h: 148, size: 58, color: v.on });
    p.wordmark({ x: 1015, y: 975, w: 265, on: 'white', align: 'right' });
  },
  (p, v, ink) => {
    p.poly(above(600), v.plate); p.poly(band(624, 905), v.color); hero(p, v, { x: -56, y: 214, w: 676, name: [430, 657, 680] });
    p.text('sub', { ...SUB, x: M, y: 70, w: 600, h: 134, size: 52, color: ink });
    p.wordmark({ x: 1015, y: 80, w: 265, on: v.plate === WHITE ? 'white' : 'ink', align: 'right' });
    p.text('title', { ...TITLE, x: 400, y: 788, w: 615, h: 232, size: 110, align: 'right', valign: 'bottom', color: INK });
  },
  (p, v, ink) => {
    p.rect(0, 0, 1080, 1080, { fill: v.color }); hero(p, v, { x: 151, y: -76, w: 994, name: [540, 318, 950] }); p.poly(below(745), v.plate);
    p.text('sub', { ...SUB, x: 520, y: 622, w: 495, h: 130, size: 52, align: 'right', color: ink });
    p.text('title', { ...TITLE, x: M, y: 766, w: 665, h: 262, size: 126, color: ink });
    p.wordmark({ x: 1015, y: 975, w: 265, on: v.plate === WHITE ? 'white' : 'ink', align: 'right' });
  },
];
const cast = page => [1, 2, 3, 4, 5, 6].map(i => 'cast' + i).filter(k => page.images[k]);
/** 띠 위에 오리 15마리 */
function flock(p) {
  for (let i = 0; i < 15; i++) { const x = 130 + i % 5 * 166.4; p.art('duck', x, 497 + Math.floor(i / 5) * 166.4 - (x - 130) * SLOPE, 155.6, 155.6, { hue: i * 24 }); }
  p.hits.push({ key: 'hero', type: 'image', ...p.place(130, 330, 821, 640) });
}
const DRAW = {
  cover: (p, v, ink) => COVER[v.page.layout](p, v, ink),
  feature(p, v) {
    p.poly(band(518, 1026), v.color);
    const keys = cast(v.page), n = keys.length;
    if (n) { const cell = Math.min(330, 990 / n), from = 540 - cell * n / 2; keys.forEach((k, i) => { const cx = from + cell * (i + .5), w = Math.min(460, cell * 1.3); p.image(k, { x: cx - w / 2, y: 772 - cx * SLOPE - 218, w, h: 436, frame: 'sticker' }); }); }
    else if (v.work.id === 'quack' && v.page.images.hero?.src === 'art:duck') flock(p);
    else hero(p, v, { x: 10, y: 350, w: 690, name: [540, 637, 940] });
    p.text('title', { ...TITLE, x: M, y: 70, w: 690, h: 268, size: 131, color: INK });
    p.text('sub', { ...SUB, x: 600, y: 876, w: 415, h: 144, size: 44, align: 'right', valign: 'bottom', color: INK });
  },
  screen(p, v, ink) {
    p.rect(0, 0, 1080, 1080, { fill: v.plate }); p.poly(below(713), v.color);
    const s = p.source(v.page.images.screen1?.src), wide = s.w > s.h, w = wide ? 420 : 400, h = w * 19 / 9, cx = wide ? 560 : 783, cy = wide ? 578 : 573, fw = (wide ? h : w) + 11, fh = (wide ? w : h) + 11;
    p.rect(cx - fw / 2, cy - fh / 2, fw, fh, { r: w * .156 + 5.5, fill: WHITE }); p.phone('screen1', { x: cx - w / 2, y: cy - h / 2, w, shadow: false });
    p.text('title', { ...TITLE, x: M, y: 76, w: wide ? 950 : 490, h: wide ? 238 : 460, size: 110, color: ink });
    p.text('sub', { ...SUB, x: M, y: wide ? 840 : 800, w: wide ? 700 : 475, h: wide ? 136 : 200, size: 52, color: v.on });
  },
  word(p, v, ink) {
    p.rect(0, 0, 1080, 1080, { fill: v.color }); p.poly(below(939), v.plate);
    p.text('shout', { x: 50, y: 90, w: 980, h: 640, size: 626, font: 'bhs', track: -.04, lh: .95, skewY: -13.99, align: 'center', valign: 'middle', color: v.on, min: .12, bleed: true, over: true });
    p.text('title', { ...TITLE, x: 330, y: 900, w: 685, h: 115, size: 80, align: 'right', valign: 'bottom', color: ink });
  },
  end(p, v) {
    p.poly(above(756), v.color);
    const { h } = p.text('cta', { ...TITLE, x: M, y: 70, w: 950, h: 310, size: 186, color: v.on }); p.text('sub', { ...SUB, x: M, y: 70 + h + 26, w: 640, h: 134, size: 52, color: v.on });
    p.text('url', { ...SUB, x: M, y: 792, w: 950, h: 62, size: 44, color: INK, maxLines: 1, min: .4 });
    p.wordmark({ x: 1015, y: 930, w: 400, on: 'white', align: 'right' });
  },
};
export const T = (cover, feature, screen, word, sub) => ({ cover: { texts: { title: cover[0], sub: cover[1] } }, feature: { texts: { title: feature[0], sub: feature[1] } }, screen: { texts: { title: screen[0], sub: screen[1] } }, word: { texts: { shout: word[0], title: word[1] } }, end: { texts: { cta: '{cta}', sub, url: '{url}' } } });
const LABEL = { title: '제목', sub: '작은 글', shout: '큰 외침', cta: '행동 문구', url: '주소' };
export default {
  id: 'slant', name: '기운 판', group: 'card', w: 1080, h: 1080, slices: 1, best: [], colorMode: 'work', inkTouch: true, colors: ['#1F75FF', '#E5262B'],
  fonts: ['bhs'], kinds: ['cover', 'feature', 'screen', 'word', 'end'], layoutsFor: kind => kind === 'cover' ? 3 : 1, startLayout: () => 0,
  copy: {
    quack: T(['꽥! 한 번에\n길을 연다', '오리 15종,\n저마다 다른 꽥!'], ['고르는 재미,\n15종', '오리마다\n꽥이 다릅니다'], ['밤에도\n꽥!', '밤 전투가\n기다립니다'], ['꽥!', '외치면 길이 열린다'], '설치 없이 웹에서 열립니다'),
    dko: T(['크루의 모든 것\n한곳에', '흩어진 이야기를\n앱 하나로'], ['한 앱에\n네 가지', '채팅, 커뮤니티,\n상점, 작품 공간'], ['열면 바로\n크루', '크루 채팅과\n커뮤니티'], ['모여!', '크루가 한곳에'], '지금 운영 중입니다'),
  },
  generic(w, kind) {
    const f = w.features?.[0], or = (v, s) => v || S(s);
    return { cover: { texts: { title: '{name}', sub: or(w.line, '한 줄 소개를 적어 주세요') } }, feature: { texts: { title: or(f?.t, '첫 번째\n특징'), sub: or(f?.d, '특징을 한 줄로\n적어 주세요') } }, screen: { texts: { title: or(w.features?.[1]?.t, '화면을\n소개합니다'), sub: or(w.features?.[1]?.d, '어떤 화면인지\n적어 주세요') } },
      word: { texts: { shout: S('지금!'), title: or(w.line, '한마디를 적어 주세요') } }, end: { texts: { cta: or(w.cta, '지금 만나 보세요'), sub: or(w.state, '언제, 어디서인지 적어 주세요'), url: or(w.url, '주소를 적어 주세요') } } }[kind];
  },
  images(w, kind) {
    const a = placeholders(w), many = w.images?.cast?.length || packOf(w.id)?.many;
    if (kind === 'feature' && many) return Object.fromEntries(a.cast.slice(0, 6).map((s, i) => ['cast' + (i + 1), s]));
    return { cover: { hero: a.hero }, feature: { hero: a.hero }, screen: { screen1: a.screens[Math.min(1, a.screens.length - 1)] } }[kind] ?? {};
  },
  slots(page) {
    const text = (...k) => k.map(key => ({ key, type: 'text', label: LABEL[key] })), hero = { key: 'hero', type: 'image', label: '주인공' }, many = cast(page);
    return { cover: () => [...text('title', 'sub'), hero], feature: () => [...text('title', 'sub'), ...(many.length ? many.map((key, i) => ({ key, type: 'image', label: `조연 ${i + 1}` })) : [hero])], screen: () => [...text('title', 'sub'), { key: 'screen1', type: 'image', label: '화면' }], word: () => text('shout', 'title'), end: () => text('cta', 'sub', 'url') }[page.kind]();
  },
  edge(color, page) {
    const plate = plateFor(color), [top, bottom] = { cover: page.layout === 2 ? [color, plate] : [plate, WHITE], feature: [WHITE, WHITE], screen: [plate, color], word: [color, plate], end: [color, WHITE] }[page.kind];
    return { top, bottom, left: WHITE, right: WHITE };
  },
  draw(p, v) { p.rect(0, 0, 1080, 1080, { fill: WHITE }); DRAW[v.page.kind](p, v, onColor(v.plate)); },
};
