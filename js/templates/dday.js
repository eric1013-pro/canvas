// 디데이: 스튜디오 기본. 숫자가 화면 밖까지 커진다.
import { placeholders } from './placeholders.js';
import { S } from './page.js';
import { one, textSlots } from './kit.js';
import { SLOPE } from '../core/shape.js';
import { WHITE } from '../core/color.js';
/** 오늘부터 그 날짜까지 며칠인지. 기기의 시간대로, 시각은 보지 않는다. 날짜가 아니면 null */
export function daysLeft(date, today) {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(date ?? ''); if (!m) return null;
  const [y, mo, d] = m.slice(1).map(Number), day = new Date(Date.UTC(y, mo - 1, d)); if (day.getUTCMonth() !== mo - 1 || day.getUTCDate() !== d) return null;
  return Math.round((day - Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / 864e5);
}
const T = title => one({ prefix: 'D-', number: S('7'), title: S(title) }, {}, { date: '' });
const SKEW = -13.99, EDGE = 1250;
export default {
  id: 'dday', name: '디데이', group: 'tease', w: 1080, h: 1920, slices: 1, best: [], colorMode: 'work', inkTouch: true, colors: ['#1F75FF', '#E5262B'],
  fonts: [], kinds: ['main'], layoutsFor: () => 1, startLayout: () => 0, title: T,
  copy: { quack: T('{name}\n다음 업데이트'), dko: T('{name}\n다음 업데이트') },
  generic: () => T('{name}\n첫 공개').main,
  images: w => ({ hero: placeholders(w).hero }),
  slots: page => [...textSlots({ prefix: '앞 글자', ...(daysLeft(page.opts.date, new Date()) === null && { number: '숫자' }), title: '제목' }), { key: 'date', type: 'opt', label: '공개 날짜', control: 'date', hint: '날짜를 넣으면 숫자를 오늘부터 셉니다. 저장하는 날의 숫자로 굳습니다.' }],
  edge: (c, page) => ({ top: c, bottom: c === '#000000' ? WHITE : '#0B0A16', left: c, right: c }),
  draw(p, v) {
    const left = daysLeft(v.page.opts.date, new Date()), number = { x: 0, y: 356, w: 1318, h: 1393, size: 1620, weight: 900, lh: .86, track: -.08, skewY: SKEW, align: 'center', valign: 'middle', color: v.on, maxLines: 1, min: .2, bleed: true, over: true };
    p.rect(0, 0, 1080, 1920, { fill: v.color });
    if (left === null) p.text('number', number); else p.label(String(Math.max(0, left)), number);
    p.text('prefix', { x: 76, y: 104, w: 700, h: 390, size: 389, weight: 900, track: -.05, lh: 1, skewY: SKEW, color: v.on, maxLines: 1, min: .4 });
    p.poly([[0, EDGE + 1080 * SLOPE], [1080, EDGE], [1080, 1920], [0, 1920]], v.plate);
    const ink = v.plate === WHITE ? '#0B0A16' : WHITE;
    p.text('title', { x: 76, y: 1512, w: 928, h: 240, size: 104, weight: 900, lh: 1.12, track: -.04, valign: 'bottom', color: ink, maxLines: 2, min: .45 });
    p.wordmark({ x: 76, y: 1794, w: 327, on: v.plate === WHITE ? 'white' : 'ink', mono: true });
  },
};
