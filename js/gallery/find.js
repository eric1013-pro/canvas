// 디자인 찾기: 구성마다 하나씩, 여러 갈래가 섞인 순서로
import { DESIGNS, FAMILIES, USES, designOf, wordsOf } from './index.js';
import { HUES } from './hues.js';
import { makeIndex, search } from '../core/search.js';

const USE = Object.fromEntries(USES), sizes = new Map();
for (const d of DESIGNS) sizes.set(d.key, [...sizes.get(d.key) ?? [], d]);
/** 같은 구성의 여러 크기 */
export const sizesOf = d => sizes.get(d.key);
export const useName = d => USE[d.use];
/** 갈래를 번갈아 놓은 순서. 비슷한 것이 나란히 있지 않게 */
export const MIXED = Array.from({ length: Math.max(...FAMILIES.map(f => f.forms.length)) }, (_, i) => FAMILIES.map(f => f.forms[i] && designOf(`${f.id}-${f.forms[i][0]}`))).flat().filter(Boolean);
/** 분위기 이름, 많은 것부터 */
export const MOODS = [...MIXED.reduce((m, d) => { for (const x of d.fam.mood) m.set(x, (m.get(x) ?? 0) + 1); return m; }, new Map())].sort((a, b) => b[1] - a[1]).map(x => x[0]);

/** 판의 모양을 부르는 다른 이름 */
const BOARD = { square: '정사각 정방형 인스타그램', tall: '세로 인스타그램', story: '스토리 세로 쇼츠 릴스 인스타그램', wide: '가로 발표 피피티 ppt', thumb: '썸네일 유튜브 가로', banner: '배너 가로 채널아트', poster: '포스터 a4 세로' };
let index;
const all = () => index ??= makeIndex(MIXED.flatMap(base => { const words = wordsOf(base); return sizesOf(base).map(d => ({ id: d.id, key: d.key, name: d.name, use: d.use, useName: USE[d.use], famName: d.fam.name, mood: d.fam.mood, tags: d.tags, size: d.size, words, board: BOARD[d.size].split(' '), start: d.start, colors: (HUES[d.key] ?? []).map(l => l.split(' ')) })); }));
/** o: { q, use, mood, color, size }. 구성마다 하나씩 { design, pal(찾는 색이 든 색 묶음, 없으면 null) } */
export function find(o = {}) {
  const seen = new Set();
  return search(all(), o).filter(r => !seen.has(r.item.key) && seen.add(r.item.key)).map(r => ({ design: designOf(r.item.id), pal: r.pal }));
}
/** 같은 갈래와 같은 쓰임에서 비슷한 것 */
export function alike(d, n = 8) {
  const others = MIXED.filter(x => x.key !== d.key), near = others.filter(x => x.fam === d.fam), same = others.filter(x => x.use === d.use && x.fam !== d.fam), k = Math.ceil(n / 2);
  const use = same.slice(0, Math.max(k, n - near.length));
  return [...near.slice(0, n - use.length), ...use].slice(0, n);
}
