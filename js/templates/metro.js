// 개발 노선도: 진행 상황을 지하철 노선처럼. 890x500 눈금으로 잡는다.
import { S } from './page.js';
import { INK, WHITE } from '../core/color.js';
import { one, textSlots } from './kit.js';
const K = 1920 / 890, COLORS = ['#1F75FF', '#FF6B35', '#19B36B'];
/** 노선마다 길 전체(d)와, 역을 놓는 구간의 꺾이는 점들. 다른 노선과 만나는 자리는 비운다. */
const ROUTES = [
  { d: 'M70 270H480L570 180H820', at: [[70, 270], [480, 270], [570, 180], [820, 180]] },
  { d: 'M230 270L320 390H640L700 330V180', at: [[322, 390], [640, 390], [692, 338]] },
  { d: 'M360 270V170L420 110H630L700 180', at: [[366, 164], [420, 110], [630, 110], [655, 135]] },
];
const along = (pts, t) => { const seg = pts.slice(1).map((b, i) => Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1])); let at = seg.reduce((a, b) => a + b, 0) * t; for (let i = 0; i < seg.length; i++) { if (at <= seg[i] + 1e-6) { const u = at / seg[i]; return [0, 1].map(k => pts[i][k] + (pts[i + 1][k] - pts[i][k]) * u); } at -= seg[i]; } return pts.at(-1); };
/** 역의 자리. 이웃한 이름이 겹칠 만큼 가까우면 위아래로 번갈아 놓는다. */
export function metroRoute(lines) {
  const used = lines.slice(0, 3), stations = [];
  used.forEach((l, line) => {
    const n = Math.max(2, Math.min(7, l.stations?.length ?? 0)), pts = ROUTES[line].at, few = line > 0 && n < 4; // 역이 적은 갈래는 곧은 구간에만
    const spots = Array.from({ length: n }, (_, i) => along(few ? (line === 1 ? [[390, 390], [650, 390]] : [[450, 110], [580, 110]]) : pts, i / (n - 1)));
    const wide = i => [...String(l.stations?.[i] ?? '')].length * 20 + 14, close = spots.some((s, i) => i && Math.abs(s[0] - spots[i - 1][0]) < (wide(i) + wide(i - 1)) / 2);
    const split = (x, y, i) => line === 0 && used.length > 1 && y === 270 && x - wide(i) / 2 < 266 && x + wide(i) / 2 > 239; // 그림선이 갈라져 내려가는 자리
    spots.forEach(([x, y], i) => stations.push({ line, i, x: x * K, y: y * K, labelUp: line === 2 ? !(close && i % 2) : close && i % 2 === 1 || split(x, y, i) }));
  });
  return { paths: used.map((_, i) => ROUTES[i].d), stations };
}
/** '지금 여기' 표의 자리. 다른 역을 가리면 옆으로 비키고, 위가 꽉 찼으면 이름 아래에 둔다. */
export function tagSpot(m, stations) {
  const spots = [166, -114].flatMap(up => [0, 30, -30, 60, -60, 84, -84, 108, -108].map(dx => ({ x: m.x - 134 + dx, y: m.y - up, down: up < 0 })));
  return spots.find(t => stations.every(s => s === m || s.x + 26 < t.x || s.x - 26 > t.x + 268 || s.y + 26 < t.y || s.y - 26 > t.y + 82)) ?? spots[0];
}
const L = (name, ...stations) => ({ name, stations, flag: 'sample' });
export const T = (lines, title = '{name}\n개발 노선도') => one({ title }, { lines }, { here: { line: 0, station: 3 } });
export default {
  id: 'metro', name: '개발 노선도', group: 'dev', w: 1920, h: 1080, slices: 1, best: [], colorMode: 'none', inkTouch: false, colors: [],
  fonts: [], kinds: ['main'], layoutsFor: () => 1, startLayout: () => 0,
  copy: { quack: T([L('본선', '기획', '오리', '전투', '보스', '시험', '공개'), L('그림선', '배경', '움직임', '화면'), L('소리선', '꽥 소리', '음악')]), dko: T([L('본선', '기획', '채팅', '커뮤니티', '상점', '작품 공간', '운영'), L('화면선', '그림', '움직임', '다듬기'), L('서버선', '저장', '알림')]) },
  generic: () => T([L('본선', '기획', '규칙', '화면', '시험', '공개'), L('그림선', '그림', '움직임'), L('소리선', '효과음', '음악')]).main,
  images: () => ({}),
  slots: page => [...textSlots({ title: '제목' }), { key: 'lines', type: 'list', label: '노선', min: 1, max: 3, fields: ['name', 'stations'] },
    { key: 'here', type: 'opt', label: '지금 여기', control: 'pick', options: [[null, '표시하지 않기'], ...page.lists.lines.flatMap((l, line) => l.stations.slice(0, 7).map((s, station) => [{ line, station }, `${l.name}: ${s}`]))] }],
  edge: () => ({ top: WHITE, bottom: WHITE, left: WHITE, right: WHITE }),
  draw(p, v) {
    p.rect(0, 0, 1920, 1080, { fill: WHITE });
    const lines = (v.page.lists.lines ?? []).slice(0, 3), { paths, stations } = metroRoute(lines), here = v.page.opts.here;
    p.group({ scale: K }, () => [...paths.keys()].reverse().forEach(i => p.path(paths[i], { stroke: COLORS[i], lw: 20, cap: 'round' })));
    let mark = null;
    for (const s of stations) {
      const on = here?.line === s.line && here.station === s.i, up = s.labelUp && !on; if (on) mark = s;
      p.circle(s.x, s.y, (on ? 15 : 11) * K, { fill: WHITE, stroke: INK, lw: (on ? 7 : 5) * K });
      p.text(`lines.${s.line}.stations.${s.i}`, { x: s.x - 130, y: s.y + (up ? -104 : 44), w: 260, h: 56, size: 43, weight: 700, track: -.03, align: 'center', valign: 'middle', color: INK, stroke: WHITE, strokeW: 14, maxLines: 1, min: .5 });
    }
    if (mark) {
      const { x: l, y: t, down } = tagSpot(mark, stations), r = l + 268, b = t + 82, a = mark.x - 26, z = mark.x + 26;
      p.poly(down ? [[mark.x, t - 16], [z, t], [r, t], [r, b], [l, b], [l, t], [a, t]] : [[mark.x, mark.y - 44], [a, b], [l, b], [l, t], [r, t], [r, b], [z, b]], INK);
      p.label('지금 여기', { x: l, y: t, w: 268, h: 82, size: 41, weight: 800, align: 'center', valign: 'middle', color: WHITE });
    }
    lines.forEach((_, i) => { const x = 77 + i * 330; p.rect(x, 1001, 73, 26, { fill: COLORS[i] }); p.text(`lines.${i}.name`, { x: x + 92, y: 984, w: 220, h: 60, size: 39, weight: 700, valign: 'middle', color: INK, maxLines: 1, min: .5 }); });
    p.text('title', { x: 77, y: 68, w: 720, h: 260, size: 108, weight: 900, lh: 1.15, track: -.045, color: INK, maxLines: 2, min: .4 });
    p.wordmark({ x: 1843, y: 992, w: 290, on: 'white', align: 'right' });
  },
};
