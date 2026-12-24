// 날씨 예보: 날씨 앱처럼. 떨어지는 것은 고를 수 있다.
import { packOf } from '../core/packs.js';
import { S } from './page.js';
import { WHITE } from '../core/color.js';
import { random } from '../core/shape.js';
import { one, textSlots, or, range } from './kit.js';
const TOP = '#123F4C', MID = '#2F6A68', LOW = '#D98A4E', PANEL = '#0B2C3AB8', WARM = '#FFC27A';
const DROPS = { star: ['star'], pawn: ['pawn'], heart: ['heart'] };
/** 떨어지는 것과 시간 칸의 그림: 'own'은 그 작품만의 것 */
const dropsOf = (page, work) => page.opts.drop === 'own' && packOf(work.id)?.drops || DROPS[page.opts.drop] || DROPS.star;
const AT = ['지금', '3시', '4시', '5시', '6시'], DAYS = [['오늘', 20, 95, '많음'], ['내일', 35, 80, '보통'], ['모레', 10, 60, '보통'], ['주말', 45, 100, '아주 많음']];
export const T = (place, line, alertTitle, alertBody, drop = 'star', icons = [drop]) => one({ place, big: '100%', line, alertTitle, alertBody },
  { hours: AT.map((k, i) => ({ k, icon: icons[i % icons.length] })), days: DAYS.map(([k, a, b, v]) => ({ k, a, b, v })) }, { drop });
export default {
  id: 'weather', name: '날씨 예보', group: 'tease', w: 1080, h: 1920, slices: 1, best: [], colorMode: 'none', inkTouch: false, colors: [],
  fonts: [], kinds: ['main'], layoutsFor: () => 1, startLayout: () => 0,
  copy: { quack: T('{name}', '하루 종일 꽥! 소리가 들립니다', '외출할 때 오리를 챙기세요', '{name}, {state}'), dko: T('{name}', S('크루 소식이 쏟아지겠습니다'), '외출 전에 크루 채팅을 확인하세요', '{name}, {state}', 'heart') },
  generic: w => T('{name}', S('새 소식이 쏟아지겠습니다'), S('외출할 때 챙길 것을 적어 주세요'), w.state ? '{name}, {state}' : '{name}').main,
  images: () => ({}),
  slots: () => [...textSlots({ place: '곳 이름', big: '큰 숫자', line: '한 줄', alertTitle: '알림 제목', alertBody: '알림 글' }),
    { key: 'hours', type: 'list', label: '시간', min: 5, max: 5, fields: ['k', 'icon'] }, { key: 'days', type: 'list', label: '요일', min: 3, max: 5, fields: ['k', 'a', 'b', 'v'], controls: { a: 'range', b: 'range' } },
    { key: 'drop', type: 'opt', label: '떨어지는 것', control: 'icon' }],
  edge: () => ({ top: TOP, bottom: LOW, left: MID, right: MID }),
  draw(p, v) {
    p.rect(0, 0, 1080, 1920, { fill: p.linear(0, 0, 0, 1920, [[0, TOP], [.45, MID], [1, LOW]]) });
    const drops = dropsOf(v.page, v.work), rnd = random(41);
    for (let i = 0; i < 22; i++) { const z = rnd(38, 104), x = rnd(0, 1080), y = rnd(0, 1920), rot = rnd(0, 90), alpha = rnd(.12, .34); p.art(drops[i % drops.length], x - z / 2, y - z / 2, z, z, { color: WHITE, rot, alpha }); }
    const mid = { x: 76, w: 928, align: 'center', color: WHITE, maxLines: 1, min: .3 };
    p.text('place', { ...mid, y: 128, h: 106, size: 86, weight: 600 });
    p.text('big', { ...mid, y: 236, h: 424, size: 443, weight: 300, lh: .95, track: -.06 });
    p.text('line', { ...mid, y: 682, h: 74, size: 58, weight: 600, track: -.02 });
    const panel = (y, h) => p.rect(76, y, 928, h, { r: 54, fill: PANEL }), body = { size: 47, color: WHITE, maxLines: 1, min: .4, valign: 'middle' };
    panel(806, 290);
    (v.page.lists.hours ?? []).slice(0, 5).forEach((r, i) => { const x = 110 + i * 172; p.text(`hours.${i}.k`, { ...body, x: x + 6, y: 840, w: 160, h: 66, size: 43, align: 'center' }); p.art(dropArt(r.icon, v.work, i), x + 32, 930, 108, 108, { color: WARM }); });
    panel(1124, 424);
    const days = (v.page.lists.days ?? []).slice(0, 5), step = 344 / Math.max(1, days.length);
    days.forEach((r, i) => {
      const y = 1164 + i * step, cy = y + step / 2, a = Math.min(r.a, r.b) / 100, b = Math.max(r.a, r.b) / 100;
      p.text(`days.${i}.k`, { ...body, x: 130, y, w: 150, h: step }); p.text(`days.${i}.v`, { ...body, x: 770, y, w: 180, h: step, align: 'right' });
      p.rect(300, cy - 12, 450, 24, { r: 12, fill: '#FFFFFF33' }); p.rect(300 + 450 * a, cy - 12, Math.max(24, 450 * (b - a)), 24, { r: 12, fill: WARM });
    });
    panel(1576, 230); p.art(packOf(v.work.id)?.sign ?? drops[0], 124, 1626, 128, 130, { color: WARM });
    p.text('alertTitle', { x: 296, y: 1612, w: 660, h: 76, size: 50, weight: 800, track: -.03, valign: 'bottom', color: WHITE, maxLines: 1, min: .5 });
    p.text('alertBody', { x: 296, y: 1696, w: 660, h: 66, size: 46, color: WHITE, maxLines: 1, min: .5 });
  },
};
/** 시간 칸 하나의 그림. 'own'이면 그 작품의 것을 차례로 */
function dropArt(icon, work, i) { const own = icon === 'own' && packOf(work.id)?.drops; return own ? own[i % own.length] : DROPS[icon]?.[0] ?? 'star'; }
