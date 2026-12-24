// 디자인에 내 브랜드 입히기. 원래 색으로 그린 다음 색을 브랜드의 색으로 옮기고, 묻힌 글을 고치고, 글꼴을 바꾸고, 빈 자리에 로고를 놓는다.
// 결과도 디자인이라서 보기와 만들기와 저장이 모두 같은 길로 간다.
import { lay } from './index.js';
import { apart, hexOf, oklch } from '../core/palette.js';
import { boxOf, isColor, makeLayer } from '../core/layers.js';
import { SCENES } from '../render/scenes.js';
import { INK, WHITE, contrast, lum, mix } from '../core/color.js';

const turn = (a, b) => Math.abs((a - b + 540) % 360 - 180), COLORFUL = .04, KEYS = ['color', 'fill', 'fill2', 'stroke', 'stroke2', 'plate', 'back', 'glow', 'shadow'];
const inside = (a, b) => a.l >= b.l && a.r <= b.r && a.t >= b.t && a.b <= b.b, meets = (a, b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;

// --- 무엇 위에 놓였나
/** 조각이 점 (x, y)를 덮는 색들. 덮지 않으면 null, 덮지만 알 수 없으면(사진) [] */
function cover(l, x, y) {
  const b = boxOf(l); if (x < b.l || x > b.r || y < b.t || y > b.b) return null;
  if (l.type === 'shape') { if (!l.fill || l.kind === 'ellipse' && ((x - l.x) / l.w * 2) ** 2 + ((y - l.y) / l.h * 2) ** 2 > 1) return null; return l.fill2 ? [l.fill, l.fill2] : [l.fill]; }
  if (l.type === 'sticker') return isColor(l.color) && Math.hypot(x - l.x, y - l.y) < l.w * .4 ? [l.color] : null;
  if (l.type === 'scene') { const s = SCENES[l.name]; return !s || s.clear ? null : l.colors ?? s.colors; } // 가지나 잎만 있는 장면은 아래가 비친다
  return l.type === 'image' ? [] : l.type === 'pattern' && l.back ? [l.back] : null;
}
/** n번째 조각 아래, 점 (x, y)에 보이는 색들. 비치는 판은 섞는다 */
function below(layers, n, x, y, bg) {
  const veil = [], thread = []; let base = [bg];
  for (let k = n - 1; k >= 0; k--) { if (layers[k].type === 'pattern' && layers[k].alpha > .5 && isColor(layers[k].color)) thread.push(layers[k].color); const got = cover(layers[k], x, y); if (!got) continue; if (layers[k].alpha >= .9 || !got.length) { base = got; break; } veil.push([got[0], layers[k].alpha]); }
  return [...base.map(c => veil.reduceRight((under, [over, a]) => mix(under, over, a), c)), ...thread];
}
const ACROSS = [.05, .2, .35, .5, .65, .8, .95], DOWN = [.14, .38, .62, .86];
/** 글이 실제로 차지하는 자리. 칸보다 글이 짧으면 맞춘 쪽으로 좁힌다 */
function textBox(l, m) {
  const look = { font: l.font, weight: l.weight, track: l.track, lh: l.lh }, w = Math.min(l.w, Math.max(...l.v.split('\n').map(r => m.width(r, look)), .1) * l.size * 1.02), left = l.align === 'right' ? l.x + l.w / 2 - w : l.align === 'center' ? l.x - w / 2 : l.x - l.w / 2;
  return l.rot || w >= l.w * .98 || l.plate ? boxOf(l) : { l: left, r: left + w, t: l.y - l.h / 2, b: l.y + l.h / 2 };
}
/** 글이 놓인 색들 */
function grounds(layers, n, bg, m) {
  const l = layers[n]; if (l.plate) return [l.plate]; if (l.stroke) return [l.stroke]; const b = textBox(l, m), out = [];
  for (const p of ACROSS) for (const q of DOWN) out.push(below(layers, n, b.l + (b.r - b.l) * p, b.t + (b.b - b.t) * q, bg)); return out.flat();
}

// --- 색 옮기기
/** 색마다 넓이와, 겹쳐 놓인 도형의 색 짝 */
function survey(pages, all) {
  const area = new Map(), pairs = new Map(), add = (c, n) => { if (isColor(c)) area.set(c, (area.get(c) ?? 0) + n / all); };
  for (const { bg, layers } of pages) {
    add(bg, all);
    layers.forEach((l, n) => {
      const size = l.w * l.h, top = { shape: l.fill ?? l.stroke, sticker: l.color, line: l.color }[l.type];
      if (l.type === 'text') { add(l.plate, size); add(l.color, l.size * l.size * .3 * l.v.length); } else if (l.type === 'shape') { add(l.fill, size * .8); add(l.fill2, size * .3); add(l.stroke, l.lw * (l.w + l.h) * 2); } else if (l.type === 'sticker') add(l.color, size * .4); else if (l.type === 'pattern') { add(l.back, size); add(l.color, size * .25); } else if (l.type === 'scene') l.colors?.forEach(c => add(c, size / l.colors.length)); else if (l.type === 'line') add(l.color, l.w * l.lw);
      if (isColor(top) && l.alpha > .5) for (const c of below(layers, n, l.x, l.y, bg)) if (c !== top) pairs.set(top + c, [top, c]);
    });
  }
  return { area, pairs: [...pairs.values()] };
}
/** 색 묶음의 색들을 가장 눈에 띄는 색 무리와 나머지 무리로 가른다. 무채색은 그대로 둔다 */
function groups(pal, area) {
  const list = [...new Set(Object.values(pal).flat().filter(isColor))].map(hex => ({ hex, lch: oklch(hex), n: area.get(hex) ?? 0 })).filter(c => c.lch[1] >= COLORFUL).sort((x, y) => y.n * (.3 + y.lch[1] * 4) - x.n * (.3 + x.lch[1] * 4));
  const first = list.filter(c => c.n > 0)[0] ?? list[0]; if (!first) return [[], []]; const a = list.filter(c => turn(c.lch[2], first.lch[2]) < 48); return [a, list.filter(c => !a.includes(c))];
}
/** 한 무리를 브랜드 색 하나로 옮기는 셈. t: 대표하는 색의 밝기를 브랜드 색에 얼마나 맞출지. 1이면 브랜드 색 그대로 */
function mover(group, target, t) {
  if (!group.length) return null; const [L, C, h] = oklch(target), { hex: head, lch: [l0, c0] } = group[0], by = (L - l0) * t;
  return hex => { if (hex === head && t === 1) return target; const [l, c] = oklch(hex); return hexOf([Math.max(.06, Math.min(.985, l + by * Math.max(0, 1 - Math.abs(l - l0) / .28))), Math.min(C * 1.1, C * c / c0), h]); };
}
/** 색 → 옮긴 색. 색 묶음에서 섞어 만든 색도 같은 색 무리를 따라간다 */
function mapping([one, two], ma, mb) {
  const to = new Map(); for (const c of one) to.set(c.hex, ma(c.hex)); for (const c of two) to.set(c.hex, mb(c.hex)); const own = [...one, ...two];
  return (hex, strict) => {
    if (!isColor(hex)) return hex; const got = to.get(hex); if (got || strict) return got ?? hex; const [, c, h] = oklch(hex); let to2 = hex;
    if (c >= COLORFUL * .6) { const near = own.reduce((x, y) => !x || apart(y.hex, hex) < apart(x.hex, hex) ? y : x, null); if (near && turn(near.lch[2], h) < 16 && apart(near.hex, hex) < .2) to2 = (one.includes(near) ? ma : mb)(hex); } return to2;
  };
}
const recolor = (l, map) => ({ ...l, ...Object.fromEntries(KEYS.filter(k => isColor(l[k])).map(k => [k, map(l[k], l.type === 'sticker')])), ...(l.type === 'scene' && l.colors && { colors: l.colors.map(c => map(c)) }) });
const STEPS = [1, .75, .5, .25, 0];
/** 색을 옮긴 뒤 바탕에 묻히게 된 도형이 얼마나 되는지 */
const hurt = (pairs, map) => pairs.reduce((sum, [top, under]) => { const need = Math.min(contrast(top, under) * .8, 1.45); return sum + Math.max(0, need - contrast(map(top), map(under))) / need; }, 0);

/** 한 장의 색을 옮기고, 읽기 어려워진 글의 색을 고친다. { page, left: 고치지 못한 글의 수, fixed: 고친 글의 수 } */
function dye({ bg, layers }, map, extra, m) {
  const next = layers.map(l => recolor(l, map)), bg2 = map(bg); let left = 0, fixed = 0;
  next.forEach((l, n) => {
    if (l.type !== 'text' || l.alpha < .5) return; const old = grounds(layers, n, bg, m), now = grounds(next, n, bg2, m), was = layers[n].color;
    // 바탕의 색마다: 원래 읽히던 곳에서는 그만큼 읽혀야 한다. 1이면 충분하다
    const spots = new Map(); now.forEach((u, i) => { const c = contrast(was, old[i]); if (c >= 2) spots.set(u, Math.max(spots.get(u) ?? 0, Math.min(c, Math.max(c * .92, 3.15), 4.2))); });
    const fits = c => [...spots].reduce((x, [u, need]) => Math.min(x, contrast(c, u) / need), 2); if (fits(l.color) >= 1 && (!l.fill2 || fits(l.fill2) >= 1)) return;
    const all = [l.color, ...extra, WHITE, INK], good = all.filter(c => fits(c) >= 1), pick = good.length ? good.reduce((x, y) => apart(y, l.color) < apart(x, l.color) - .02 ? y : x) : all.reduce((x, y) => fits(y) > fits(x) ? y : x);
    if (!good.length) left++; l.color = pick; l.fill2 = null; fixed++;
  });
  return { page: { bg: bg2, layers: next }, left, fixed };
}
/** 색 묶음마다 입혀 보고 브랜드 색이 가장 잘 사는 것을 고른다 → { from: 색 묶음의 번호, map, extra: 글에 쓸 수 있는 색 } */
function choose(design, { a, b }) {
  const tries = [], goal = oklch(a)[0], all = design.w * design.h;
  design.pal.forEach((pal, i) => {
    const kit = lay(design, i), { area, pairs } = survey(kit.pages, all), two = groups(pal, area), far = two[0].length ? Math.abs(two[0][0].lch[0] - goal) : .6;
    const put = (ta, tb) => {
      const map = mapping(two, mover(two[0], a, ta), mover(two[1], b, tb)), bad = hurt(pairs, map); tries.push({ i, kit, pal, map, safe: !ta && !tb, score: bad * 3 + (1 - ta) * .7 + (1 - tb) * .2 + far * .6 + (two[0].length ? 0 : 1) + (i === design.start ? 0 : .06) }); return bad === 0 && tb === 1;
    };
    for (const ta of STEPS) for (const tb of two[1].length ? STEPS : [0]) if (put(ta, tb)) break; put(0, 0); // 밝기를 하나도 안 바꾼 것은 원래만큼 읽힌다
  });
  let best = null, seen = 0;
  for (const t of tries.sort((x, y) => x.score - y.score)) {
    if (best && best.total <= t.score) break; if (++seen > 8 && !t.safe) continue; const extra = [...new Set(Object.values(t.pal).flat().filter(isColor).map(c => t.map(c)))], done = t.kit.pages.map(p => dye(p, t.map, extra, t.kit.m)), total = t.score + done.reduce((n, d) => n + d.left * 2 + d.fixed * .03, 0);
    if (!best || total < best.total) best = { ...t, extra, total };
  }
  return { from: best.i, map: best.map, extra: best.extra };
}

// --- 로고
const SPOTS = [[1, 0], [0, 0], [1, 1], [0, 1], [.5, 1], [.5, 0], [1, .5], [0, .5]];
/** 로고가 들어갈 빈 자리. 없으면 null → { x, y(가운데), w, h, back: 바탕색(모르면 null) } */
export function roomFor({ bg, layers }, size, ratio, m) {
  const u = Math.min(size.w, size.h), all = size.w * size.h, edge = u * .045, gap = u * .018, box = layers.map(l => l.type === 'text' ? textBox(l, m) : boxOf(l));
  for (const k of [1, .8, .64]) for (const [fx, fy] of SPOTS) {
    const h = Math.min(u * (ratio > 1.4 ? .085 : .13), size.w * .3 / ratio) * k, w = h * ratio, x = edge + w / 2 + (size.w - 2 * edge - w) * fx, y = edge + h / 2 + (size.h - 2 * edge - h) * fy, me = { l: x - w / 2 - gap, r: x + w / 2 + gap, t: y - h / 2 - gap, b: y + h / 2 + gap }; let back = bg, free = true;
    for (const [i, l] of layers.entries()) {
      const b = box[i]; if (!meets(me, b) || l.type === 'shape' && l.alpha < .16) continue; const whole = inside(me, b), big = l.w * l.h > all * .25;
      if (l.type === 'pattern') { if (l.back && whole) back = l.back; if (l.alpha > .35) back = null; continue; }
      if (big && whole && (l.type === 'scene' || l.type === 'image')) { back = null; continue; }
      if (l.type === 'shape' && l.kind === 'rect' && whole && !(l.rot % 90)) { if (l.fill) back = l.fill2 || l.alpha < .9 ? null : l.fill; continue; } // 넓은 판은 바탕이 된다
      free = false; break;
    }
    if (free) return { x, y, w, h, back };
  }
  return null;
}
/** 로고 하나를 장에 놓는다. 밝은 곳에는 밝은 바탕용, 어두운 곳에는 어두운 바탕용을 쓰고, 바탕에 묻힐 것 같으면 그 로고에 맞는 판을 깐다. 놓았는지 돌려준다 */
function stamp(page, size, { logo: { light, dark }, a }, m) {
  const ratio = p => p.w / p.h, first = light ?? dark; let at = roomFor(page, size, ratio(first), m); if (!at) return false;
  const { back } = at, night = back && lum(back) < .16, pic = dark && (night || !light) ? dark : light, plain = back && (pic === dark ? night : lum(back) > .6) && contrast(back, a) >= 1.5;
  if (pic !== first) { const own = roomFor(page, size, ratio(pic), m); if (own?.back === back) at = own; }
  let w = Math.min(at.w, at.h * ratio(pic)), h = w / ratio(pic);
  if (!plain) { const pad = Math.min(w, h) * .2, s = Math.min(w / (w + 2 * pad), h / (h + 2 * pad)); page.layers.push(makeLayer('shape', size, { x: at.x, y: at.y, w, h, kind: 'rect', fill: pic === dark ? INK : WHITE, r: Math.min(w, h) * .12 })); w *= s; h *= s; }
  page.layers.push(makeLayer('image', size, { x: at.x, y: at.y, w, h, src: pic.src })); return true;
}

const done = new WeakMap();
/** brand: { a, b, title, body(글꼴, 없으면 그대로), logo: { light, dark } 저마다 { src, w, h }이거나 null } → 색 묶음이 하나뿐인 새 디자인. 같은 것을 다시 물으면 만들어 둔 것을 준다 */
export function dress(design, brand) {
  const key = JSON.stringify([brand.a, brand.b, brand.title, brand.body, brand.logo]); if (!done.has(design)) done.set(design, new Map()); const kept = done.get(design); if (kept.has(key)) return kept.get(key);
  const { from, map, extra } = choose(design, brand), swap = v => Array.isArray(v) ? v.map(swap) : map(v, true), pal = Object.fromEntries(Object.entries(design.pal[from]).map(([k, v]) => [k, k === 'n' ? '내 브랜드' : swap(v)]));
  const made = { ...design, pal: [pal], start: 0, from: design, fromPal: from, faces: brand.title || brand.body ? { title: brand.title, body: brand.body } : null,
    draw(k) { k.c = design.pal[from]; design.draw(k); k.pages = k.pages.map(p => dye(p, map, extra, k.m).page); k.stamped = brand.logo ? k.pages.filter(p => stamp(p, k.size, brand, k.m)).length : 0; } };
  if (kept.size > 8) kept.clear(); kept.set(key, made); return made;
}
