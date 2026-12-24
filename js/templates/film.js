// 필름: 화면을 늘어놓고 펜으로 고른다.
import { placeholders } from './placeholders.js';
import { S } from './page.js';
import { INK } from '../core/color.js';
import { one, textSlots, imageSlots, numbered, range } from './kit.js';
const TABLE = '#F6F6F4', FILM = '#121212', ORDER = [0, 3, 2, 1, 0, 4, 1, 2, 0, 3, 4, 2];
export const T = (note1, note2) => one({ note1: S(note1), note2: S(note2) }, {}, { count: 12, circle: 3, cross: 8 });
const none = [[null, '없음'], ...range(12).map(i => [i + 1, `${i + 1}번째 칸`])], count = page => Math.max(3, Math.min(12, page.opts.count ?? 12));
/** 필름 한 줄. 칸의 자리를 돌려준다. */
function strip(p, { y, h, rot, keys }) {
  const spots = [], w = 1780, pad = 60, gap = 23, fw = (w - 68 - gap * (keys.length - 1)) / keys.length, fh = h - 2 * pad;
  p.group({ x: 840, y: y + h / 2, rot }, () => {
    p.rect(-w / 2, -h / 2, w, h, { fill: FILM }); let holes = ''; for (let x = -w / 2 + 17; x < w / 2; x += 60.5) for (const t of [-h / 2 + 17, h / 2 - 46]) holes += `M${x} ${t}h28.6v28.6h-28.6Z`; p.path(holes, { fill: TABLE });
    keys.forEach((k, i) => { const x = -w / 2 + 34 + i * (fw + gap); p.image(k, { x, y: -h / 2 + pad, w: fw, h: fh, cover: true, bg: p.view.work.dark }); const q = p.quad(x, -h / 2 + pad, fw, fh); spots.push({ x: (q[0][0] + q[2][0]) / 2, y: (q[0][1] + q[2][1]) / 2, w: fw, h: fh }); });
  });
  return spots;
}
const pen = (p, d, color) => p.path(d, { stroke: color, lw: 14.4, cap: 'round' });
function ring(p, { x, y, w, h }, color) { // 손으로 두른 동그라미
  const a = w * .62, b = h * .84, P = (dx, dy) => `${(x + dx * a).toFixed(1)} ${(y + dy * b).toFixed(1)}`;
  pen(p, `M${P(.05, -.98)}C${P(.8, -1.05)} ${P(1.05, -.5)} ${P(.98, .12)}C${P(.9, .85)} ${P(.25, 1.08)} ${P(-.28, 1)}C${P(-.98, .86)} ${P(-1.1, .1)} ${P(-1, -.35)}C${P(-.86, -.86)} ${P(-.4, -1.06)} ${P(.26, -.92)}`, color);
}
export default {
  id: 'film', name: '필름', group: 'dev', w: 1680, h: 1200, slices: 1, best: [], colorMode: 'pen', inkTouch: false, colors: ['#E4171F', '#1F75FF', '#0B0A16', '#18794D'],
  fonts: ['pen'], kinds: ['main'], layoutsFor: () => 1, startLayout: () => 0,
  copy: { quack: T('보스전은 이 화면으로!', '{name}, 화면 고르는 중'), dko: T('첫 화면은 이걸로!', '{name}, 화면 고르는 중') },
  generic: () => T('이 화면으로!', '{name}, 화면 고르는 중').main,
  /** 화면이 모자라면 있는 것을 돌려 쓴다 */
  images(w) { const a = placeholders(w).screens; return numbered('screen', range(12).map(i => a[a.length === 5 ? ORDER[i] : i % a.length])); },
  slots: page => [...textSlots({ note1: '동그라미 옆 손글씨', note2: '아래 손글씨' }), ...imageSlots(Object.fromEntries(range(count(page)).map(i => ['screen' + (i + 1), `화면 ${i + 1}`]))),
    { key: 'count', type: 'opt', label: '화면 수', control: 'pick', options: range(10).map(i => [i + 3, `${i + 3}칸`]) }, { key: 'circle', type: 'opt', label: '동그라미', control: 'pick', options: none.slice(0, count(page) + 1) }, { key: 'cross', type: 'opt', label: '가위표', control: 'pick', options: none.slice(0, count(page) + 1) }],
  edge: () => ({ top: TABLE, bottom: TABLE, left: TABLE, right: TABLE }),
  draw(p, v) {
    p.rect(0, 0, 1680, 1200, { fill: TABLE });
    const n = count(v.page), keys = range(n).map(i => 'screen' + (i + 1)), half = Math.ceil(n / 2);
    const spots = [...strip(p, { y: 67, h: 370, rot: -2, keys: keys.slice(0, half) }), ...strip(p, { y: 638, h: 370, rot: 1.4, keys: keys.slice(half) })];
    const at = spots[v.page.opts.circle - 1], no = spots[v.page.opts.cross - 1];
    if (no) { const a = Math.min(no.w, 300) * .46, b = no.h * .5; pen(p, `M${no.x - a} ${no.y - b}L${no.x + a} ${no.y + b}M${no.x + a * 1.05} ${no.y - b * 1.05}L${no.x - a} ${no.y + b}`, v.color); }
    const noteX = at ? Math.max(70, Math.min(1000, at.x + 190)) : 940;
    if (at) { ring(p, at, v.color); const up = at.y > 560, y0 = at.y + (up ? -1 : 1) * at.h * .8; pen(p, `M${at.x + 60} ${y0}Q${at.x + 80} ${(y0 + 530) / 2 + (up ? -10 : 20)} ${noteX - 28} 536`, v.color); }
    p.text('note1', { x: noteX, y: 474, w: 1650 - noteX, h: 124, size: 112, font: 'pen', lh: 1, valign: 'middle', color: v.color, maxLines: 1, min: .4, over: true });
    p.text('note2', { x: 67, y: 1066, w: 1540, h: 118, size: 107, font: 'pen', lh: 1, valign: 'middle', color: INK, maxLines: 1, min: .4 });
  },
};
