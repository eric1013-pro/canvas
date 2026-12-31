// 판 위에서 조각을 고르고, 옮기고, 키우고, 돌린다. 손잡이와 맞춤선은 화면에만 있고 저장한 그림에는 나오지 않는다.
import { h, outside } from './dom.js';
import * as L from '../core/layers.js';
import { refit } from '../render/layers.js';

const NEAR = 6, SIDES = { text: ['1,0', '-1,0'], line: ['1,0', '-1,0'], sticker: [], shape: ['1,0', '-1,0', '0,1', '0,-1'], image: ['1,0', '-1,0', '0,1', '0,-1'] };
SIDES.pattern = SIDES.scene = SIDES.shape;
const NAMES = { '-1,-1': '왼쪽 위', '1,-1': '오른쪽 위', '-1,1': '왼쪽 아래', '1,1': '오른쪽 아래', '1,0': '오른쪽', '-1,0': '왼쪽', '0,1': '아래', '0,-1': '위', rot: '돌리기' };
const CLIP = 'application/x-canvas'; // 복사한 조각. 다른 작업이나 다른 창에도 붙여넣을 수 있다

/**
 * ed: { over, size, page, layers, picked, pick(ids), change(fn(doc), 묶음), name(layer), type(id), field(id), typing, stopTyping(), addFile(file), addText(글) }
 * over는 그림을 덮은 층. 조각마다 투명한 단추를 거기에 놓는다.
 */
export function mover(ed) {
  const { over } = ed, nodes = new Map(), pick = h('div', { class: 'pick', 'data-over': '', hidden: true }), marks = h('div', { class: 'marks', 'data-over': '' }), lasso = h('div', { class: 'lasso', hidden: true });
  const handles = Object.fromEntries(Object.keys(NAMES).map(k => [k, h('span', { class: 'hd' + (k === 'rot' ? ' rot' : k.includes('0') ? ' side' : ''), 'data-h': k, title: NAMES[k] })]));
  pick.append(...Object.values(handles));
  let finger = matchMedia('(pointer:coarse)').matches, k = 1, act = null, tapped = null, burst = 0;
  const pointers = new Map(), one = () => ed.picked.length === 1 ? ed.layers.find(l => l.id === ed.picked[0]) : null;
  const point = e => { const r = over.getBoundingClientRect(); return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; };
  const set = (id, value, tag) => ed.change(d => L.setLayer(d, ed.page, id, value), tag);

  // --- 동작마다 { move(e), end() }
  function moving(at) {
    const tag = 'move#' + ++burst, ids = ed.picked, mine = ed.layers.filter(l => ids.includes(l.id) && !l.lock), rest = ed.layers.filter(l => !ids.includes(l.id)).map(L.boxOf), done = [0, 0];
    if (!mine.length) return null;
    const box = L.union(mine.map(L.boxOf));
    return { tag, move(p, e) {
      let dx = p[0] - at[0], dy = p[1] - at[1];
      const g = e.altKey ? { dx: 0, dy: 0, lines: [] } : L.guides({ l: box.l + dx, r: box.r + dx, t: box.t + dy, b: box.b + dy }, rest, ed.size, NEAR / k);
      dx += g.dx; dy += g.dy;
      marks.replaceChildren(...g.lines.map(m => h('i', { class: m.x === undefined ? 'y' : 'x', vars: m.x === undefined ? { top: m.y * k + 'px' } : { left: m.x * k + 'px' } })));
      ed.change(d => L.moveLayers(d, ed.page, ids, dx - done[0], dy - done[1]), tag);
      done[0] = dx; done[1] = dy;
    } };
  }
  function sizing(at, key) {
    const l = one(), tag = 'size#' + ++burst, hand = key.split(',').map(Number), corner = !key.includes('0');
    return { move(p, e) {
      const next = { ...l, ...L.resize(l, hand, p[0] - at[0], p[1] - at[1], corner && (l.type === 'image' || l.type === 'sticker' || e.shiftKey)) };
      set(l.id, l.type === 'text' ? refit(next) : next, tag);
    } };
  }
  function turning(at) {
    const l = one(), tag = 'turn#' + ++burst, angle = p => Math.atan2(p[1] - l.y, p[0] - l.x) * 180 / Math.PI, from = angle(at);
    return { move(p, e) { set(l.id, { rot: L.turn(l.rot + angle(p) - from, e.altKey) }, tag); } };
  }
  function pinching() {
    const l = one(), tag = act?.tag ?? 'pinch#' + ++burst, now = () => { const [a, b] = [...pointers.values()]; return { d: Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, a: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; }, from = now();
    return { pinch: true, tag, move() {
      const n = now(), s = Math.max(n.d / from.d, L.MIN_SIDE / Math.min(l.w, l.h)), next = { ...l, w: l.w * s, h: l.h * s, x: l.x + n.x - from.x, y: l.y + n.y - from.y, rot: L.turn(l.rot + n.a - from.a), ...(l.type === 'text' && { size: l.size * s }) };
      set(l.id, l.type === 'text' ? refit(next) : next, tag);
    } };
  }
  function roping(at) {
    const before = ed.picked;
    return { move(p, e) {
      const b = { l: Math.min(at[0], p[0]), r: Math.max(at[0], p[0]), t: Math.min(at[1], p[1]), b: Math.max(at[1], p[1]) };
      lasso.hidden = false;
      Object.assign(lasso.style, { left: b.l * k + 'px', top: b.t * k + 'px', width: (b.r - b.l) * k + 'px', height: (b.b - b.t) * k + 'px' });
      const inside = ed.layers.filter(l => { const o = L.boxOf(l); return !l.lock && o.l < b.r && o.r > b.l && o.t < b.b && o.b > b.t; }).map(l => l.id);
      ed.pick(e.shiftKey ? [...new Set([...before, ...inside])] : inside);
    } };
  }

  // --- 누르기
  function start(e, made) {
    act = made;
    if (!act) return;
    const x0 = e.clientX, y0 = e.clientY;
    act.far = false;
    act.id = e.pointerId;
    act.moves = m => act.far ||= Math.hypot(m.clientX - x0, m.clientY - y0) >= 3;
  }
  function down(e) {
    if (e.isPrimary && pointers.size) { pointers.clear(); act = null; } // 알림 창이 내려오면 뗐다는 소식이 오지 않는다
    if (e.button || pointers.size >= 2 || e.target.closest?.('.type')) return;
    ed.stopTyping();
    const touch = finger = e.pointerType !== 'mouse', hand = e.target.closest?.('.hd'), b = e.target.closest?.('.hit.layer'), id = b?.dataset.id, was = ed.picked.includes(id), at = point(e);
    if (pointers.size === 1 && touch && one() && !one().lock) { pointers.set(e.pointerId, at); e.preventDefault(); marks.replaceChildren(); act = pinching(); return; } // 둘째 손가락
    pointers.clear();
    pointers.set(e.pointerId, at);
    tapped = { id, was, touch, shift: e.shiftKey, empty: e.target === over };
    if (hand) { e.preventDefault(); e.stopPropagation(); start(e, hand.dataset.h === 'rot' ? turning(at) : sizing(at, hand.dataset.h)); return; }
    if (!b) {
      if (e.target !== over) { ed.pick([]); return; } // 양식의 글이나 그림을 눌렀다
      if (!touch) { e.preventDefault(); if (!e.shiftKey) ed.pick([]); start(e, roping(at)); }
      return;
    }
    if (touch) { if (was) { e.preventDefault(); start(e, moving(at)); } return; } // 손가락은 먼저 골라야 끌 수 있다
    e.preventDefault();
    b.focus({ preventScroll: true });
    if (e.shiftKey) ed.pick(was ? ed.picked.filter(x => x !== id) : [...ed.picked, id]); else if (!was) ed.pick([id]);
    if (ed.picked.includes(id)) start(e, moving(at));
  }
  function move(e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, point(e));
    if (!act || (!act.pinch && e.pointerId !== act.id) || (!act.pinch && !act.moves(e))) return;
    act.move(point(e), e);
  }
  function up(e) {
    if (!pointers.delete(e.pointerId)) return;
    if (act && !act.pinch && e.pointerId !== act.id) return;
    if (act && tapped) tapped.moved = act.pinch || act.far;
    act = null; // 두 손가락 가운데 하나를 떼면 남은 손가락은 아무것도 하지 않는다
    marks.replaceChildren();
    lasso.hidden = true;
  }
  function click(e) {
    const b = e.target.closest?.('.hit.layer'), t = tapped, id = b?.dataset.id;
    tapped = null;
    if (t?.moved) return;
    if (!b) { if (e.target === over && t?.touch) ed.pick([]); return; }
    if (t && !t.touch && (t.shift || !t.was)) return; // 마우스는 누를 때 이미 골랐다
    const again = (t ? t.was : ed.picked.includes(id)) && ed.picked.length === 1;
    ed.pick([id]);
    if (!again || one()?.type !== 'text') return; // 고른 글을 한 번 더 누르면 고친다
    if (t?.touch) ed.field(id); else ed.type(id);
  }
  over.addEventListener('pointerdown', down);
  pick.addEventListener('pointerdown', down);
  over.addEventListener('click', click);
  const LISTEN = [['pointermove', move], ['pointerup', up], ['pointercancel', up]];

  // --- 단축키와 붙여넣기
  const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || !!document.querySelector('dialog[open]') || outside(ed.app.root, e);
  /** 처리했으면 참 */
  function key(e) {
    if (typing(e) || e.isComposing) return false;
    const ctrl = e.ctrlKey || e.metaKey, ids = ed.picked, free = () => ids.filter(id => !ed.layers.find(l => l.id === id)?.lock), step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], letter = e.key.toLowerCase();
    if (ctrl && letter === 'a' && ed.layers.length) ed.pick(ed.layers.filter(l => !l.lock).map(l => l.id));
    else if (!ids.length || e.altKey) return false;
    else if (step && !ctrl) ed.change(d => L.moveLayers(d, ed.page, ids, step[0] * (e.shiftKey ? 10 : 1), step[1] * (e.shiftKey ? 10 : 1)), 'nudge' + ids.join());
    else if (!ctrl && (e.key === 'Delete' || e.key === 'Backspace')) ed.change(d => L.removeLayers(d, ed.page, free()));
    else if (e.key === 'Escape') ed.pick([]);
    else if (ctrl && letter === 'd') twin();
    else if (ctrl && (e.key === ']' || e.key === '[') && ids.length === 1) ed.change(d => L.orderLayer(d, ed.page, ids[0], e.key === ']' ? 'up' : 'down'));
    else return false;
    e.preventDefault();
    return true;
  }
  function twin() { let made; ed.change(d => { const r = L.copyLayers(d, ed.page, ed.picked); made = r.ids; return r.doc; }); if (made?.length) ed.pick(made); }
  function copy(e) {
    if (typing(e) || !ed.picked.length || String(getSelection()).trim()) return;
    const layers = ed.layers.filter(l => ed.picked.includes(l.id)), text = layers.map(l => l.v).filter(Boolean).join('\n');
    e.clipboardData?.setData(CLIP, JSON.stringify(layers));
    if (text) e.clipboardData?.setData('text/plain', text);
    e.preventDefault();
    if (e.type === 'cut') ed.change(d => L.removeLayers(d, ed.page, layers.filter(l => !l.lock).map(l => l.id)));
  }
  function paste(e) {
    if (typing(e)) return;
    const kept = e.clipboardData?.getData(CLIP), file = [...e.clipboardData?.files ?? []].find(f => f.type.startsWith('image/')), text = e.clipboardData?.getData('text/plain').replace(/\r/g, '') ?? '';
    if (kept) {
      e.preventDefault();
      let list, made;
      try { list = JSON.parse(kept); } catch { return; }
      const layers = (Array.isArray(list) ? list : []).map(l => L.soundLayer(l, ed.size)).filter(Boolean); // 다른 페이지가 넣은 것일 수도 있다
      // 더 큰 판에서 와서 밖에 놓이면 가운데로 옮긴다
      const box = layers.length ? L.union(layers.map(L.boxOf)) : null, x = box && (box.l + box.r) / 2, y = box && (box.t + box.b) / 2, off = box && (x < 0 || y < 0 || x > ed.size.w || y > ed.size.h);
      if (box) ed.change(d => { const r = L.pasteLayers(d, ed.page, off ? layers.map(l => ({ ...l, x: l.x - x + ed.size.w / 2, y: l.y - y + ed.size.h / 2 })) : layers, off ? 0 : undefined); made = r.ids; return r.doc; });
      if (made?.length) ed.pick(made);
    } else if (file) { e.preventDefault(); ed.addFile(file); } else if (text) { e.preventDefault(); ed.addText(text.slice(0, 2000)); }
  }

  // --- 그리기에 맞추기
  function place() {
    const l = one(), show = l && !ed.typing;
    pick.hidden = !show;
    pick.classList.toggle('finger', finger);
    over.classList.toggle('picked', ed.picked.length > 0);
    if (!show) return;
    const w = l.w * k, t = l.h * k, sides = SIDES[l.type], small = Math.min(w, t) < (finger ? 100 : 44), wide = l.type === 'text' || l.type === 'line';
    Object.assign(pick.style, { width: w + 'px', height: t + 'px', transform: `translate(${l.x * k - w / 2}px,${l.y * k - t / 2}px) rotate(${l.rot}deg)` });
    pick.classList.toggle('lock', l.lock);
    for (const [n, el] of Object.entries(handles)) if (n !== 'rot') el.hidden = n.includes('0') ? !sides.includes(n) || (small && !wide) : l.type === 'line' || (small && n !== '1,1'); // 작게 보이면 손잡이가 조각을 가리지 않게
    // 돌리는 손잡이는 판 안에 보이는 쪽에 둔다
    const a = l.rot * Math.PI / 180, far = t / 2 + 34, spot = s => [l.x * k - s * far * Math.sin(a), l.y * k + s * far * Math.cos(a)], inside = ([x, y]) => x > -10 && y > -10 && x < ed.size.w * k + 10 && y < ed.size.h * k + 10;
    pick.dataset.rot = inside(spot(1)) ? 'under' : inside(spot(-1)) ? 'over' : 'in';
  }
  return {
    parts: [marks, lasso, pick], key, twin, copy, paste,
    sync(hits, scale) {
      k = scale;
      const list = hits.filter(x => x.type === 'layer'), keep = new Set(list.map(x => x.key));
      for (const [n, b] of nodes) if (!keep.has(n)) { b.remove(); nodes.delete(n); }
      let last = null;
      for (const { key, layer: l } of list) {
        let b = nodes.get(key);
        if (!b) { b = h('button', { type: 'button', 'data-key': key, 'data-id': l.id }); nodes.set(key, b); }
        if (last ? last.nextSibling !== b : !b.isConnected) last ? last.after(b) : over.append(b); // 겹치면 위의 조각이 눌린다
        last = b;
        const on = ed.picked.includes(l.id);
        b.className = `hit layer${on ? ' on' : ''}${l.lock ? ' locked' : ''}`;
        b.setAttribute('aria-pressed', String(on));
        b.setAttribute('aria-label', ed.name(l) + ' 고르기');
        Object.assign(b.style, { width: l.w * k + 'px', height: l.h * k + 'px', transform: `translate(${(l.x - l.w / 2) * k}px,${(l.y - l.h / 2) * k}px) rotate(${l.rot}deg)` });
      }
      place();
    },
    place,
    start() { for (const [n, f] of LISTEN) addEventListener(n, f); for (const [n, f] of [['copy', copy], ['cut', copy], ['paste', paste]]) document.addEventListener(n, f); },
    stop() { for (const [n, f] of LISTEN) removeEventListener(n, f); for (const [n, f] of [['copy', copy], ['cut', copy], ['paste', paste]]) document.removeEventListener(n, f); },
  };
}
