// 그림 위에 겹친 층: 글과 그림마다 투명한 단추, 그 자리에서 고치는 입력칸, 끌기.
// 점선과 표시는 여기에만 있고 저장한 그림에는 나오지 않는다.
import { h } from './dom.js';
import { FAMILY } from '../render/fonts.js';

const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
/** 화면에서 옮긴 거리를 그림이 놓인 묶음 안의 거리로 */
function inward([a, b, c, d], dx, dy) { const det = a * d - b * c; return [(d * dx - c * dy) / det, (a * dy - b * dx) / det]; }

/**
 * ed: { page(), label(key), flag(key), selected(), setText(key, v, 묶음), pickField(key), selectText(key), selectImage(key), moveImage(key, {x,y}, 묶음), image(key), redraw() }
 */
export function overlay(ed) {
  const el = h('div', { class: 'over', 'data-over': '' }), nodes = new Map();
  let hits = new Map(), texts = new Map(), k = 1, pointer = 'mouse', typing = null, burst = 0, armed = null; // armed: 눌러서 고른, 끌 수 있는 그림

  const button = hit => {
    const b = h('button', { type: 'button', class: 'hit', 'data-key': hit.key });
    nodes.set(hit.key, b);
    el.append(b);
    return b;
  };
  function place(b, hit) {
    const [q0, q1, , q3] = hit.quad, w = Math.max(1, len(q0, q1)), t = Math.max(1, len(q0, q3));
    b.style.width = w * k + 'px';
    b.style.height = t * k + 'px';
    b.style.transform = `matrix(${(q1[0] - q0[0]) / w},${(q1[1] - q0[1]) / w},${(q3[0] - q0[0]) / t},${(q3[1] - q0[1]) / t},${q0[0] * k},${q0[1] * k})`;
    const text = hit.type === 'text', sel = ed.selected();
    b.className = `hit ${hit.type}${text && ed.flag(hit.key) ? ' sample' : ''}${hit.overflow ? ' over-text' : ''}${text && !hit.lines.join('').trim() ? ' empty' : ''}${armed === hit.key ? ' armed' : ''}`;
    b.setAttribute('aria-pressed', String(text ? sel.text === hit.key : sel.image === hit.key));
    b.setAttribute('aria-label', ed.label(hit.key) + (text ? ' 고치기' : ' 고르기, 화살표로 옮기기'));
  }

  // --- 그 자리에서 고치기
  const visible = hit => hit.size * Math.hypot(hit.m[2], hit.m[3]) * k;
  function dress() { // 그린 글과 같은 자리, 글꼴, 크기로. 값은 건드리지 않는다(한글 조합이 끊기지 않게)
    const hit = hits.get(typing.key) ?? texts.get(typing.key), s = typing.box.style;
    if (!hit) return;
    // 글꼴의 높이는 줄 간격보다 클 수 있다. 위아래에 여유가 없으면 브라우저가 커서를 보이려고 글을 밀어 올린다.
    const pad = hit.size * .25, x = hit.box[0], y = hit.box[1] - pad, w = hit.box[2], [a, b, c, d, e, f] = hit.m;
    s.padding = pad + 'px 0';
    s.font = `${hit.weight} ${hit.size}px/${hit.lh} ${FAMILY[hit.font]}`;
    s.letterSpacing = hit.track * hit.size + 'px';
    s.textAlign = hit.align;
    s.color = hit.color;
    s.caretColor = hit.color;
    if (hit.stroke) { s.webkitTextStroke = `${hit.strokeW}px ${hit.stroke}`; s.paintOrder = 'stroke fill'; }
    s.width = w + hit.size * .02 + 'px';
    s.height = '0px';
    s.height = Math.max(hit.lines.length, Math.round((typing.box.scrollHeight - 2 * pad) / hit.size / hit.lh)) * hit.size * hit.lh + 2 * pad + 'px';
    s.transform = `matrix(${a * k},${b * k},${c * k},${d * k},${(a * x + c * y + e) * k},${(b * x + d * y + f) * k})`;
    s.outlineWidth = 3 / (Math.hypot(a, b) * k) + 'px';
  }
  function type(hit) {
    const key = hit.key, tag = `text:${key}#${++burst}`, box = h('textarea', { class: 'type', 'aria-label': ed.label(key), spellcheck: false, value: ed.value(key) });
    typing = { key, box };
    box.addEventListener('input', () => ed.setText(key, box.value, tag));
    box.addEventListener('blur', () => { if (typing?.box === box) { typing = null; box.remove(); ed.redraw(); } });
    box.addEventListener('keydown', e => { if (!e.isComposing && (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey)))) { e.preventDefault(); const b = el.querySelector(`.hit[data-key="${key}"]`); b ? b.focus() : box.blur(); } });
    el.append(box);
    dress();
    box.focus({ preventScroll: true });
    box.setSelectionRange(box.value.length, box.value.length);
    ed.redraw();
  }

  // --- 누르기와 끌기
  const arm = key => { if (armed === key) return; armed = key; for (const [n, b] of nodes) b.classList.toggle('armed', n === key); };
  el.addEventListener('pointerdown', e => {
    pointer = e.pointerType;
    const b = e.target.closest?.('.hit.image'), key = b?.dataset.key;
    if (!b || e.button) return;
    if (pointer !== 'mouse' && armed !== key) return; // 손가락은 먼저 골라야 끌 수 있다(화면이 밀리던 대로 밀린다)
    e.preventDefault();
    b.focus({ preventScroll: true });
    arm(key);
    ed.selectImage(key);
    const hit = hits.get(key), from = ed.image(key), tag = `drag:${key}#${++burst}`, x0 = e.clientX, y0 = e.clientY;
    let far = false;
    try { b.setPointerCapture(e.pointerId); } catch { /* 이미 뗀 손가락 */ }
    const move = m => {
      if (m.pointerId !== e.pointerId) return;
      const dx = m.clientX - x0, dy = m.clientY - y0;
      if (!far && Math.hypot(dx, dy) < 3) return;
      far = true;
      const [x, y] = inward(hit.m, dx / k, dy / k);
      ed.moveImage(key, { x: +(from.x + x).toFixed(1), y: +(from.y + y).toFixed(1) }, tag);
    };
    const end = m => { if (m.pointerId !== e.pointerId) return; for (const [n, f] of [['pointermove', move], ['pointerup', end], ['pointercancel', end]]) removeEventListener(n, f); };
    for (const [n, f] of [['pointermove', move], ['pointerup', end], ['pointercancel', end]]) addEventListener(n, f);
  });
  el.addEventListener('click', e => {
    const b = e.target.closest?.('.hit'), hit = hits.get(b?.dataset.key);
    if (!hit) return;
    arm(hit.type === 'image' ? hit.key : null);
    if (hit.type === 'image') { ed.selectImage(hit.key); return; }
    ed.selectText(hit.key);
    if (pointer === 'mouse' && !hit.vertical && !hit.columns && visible(hit) >= 16) type(hit); else ed.pickField(hit.key);
  });
  el.addEventListener('keydown', e => {
    const b = e.target.closest?.('.hit');
    if (!b) return;
    pointer = 'key';
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], hit = hits.get(b.dataset.key);
    if (!step || hit?.type !== 'image') return;
    e.preventDefault();
    arm(hit.key);
    ed.selectImage(hit.key);
    const by = ed.width * (e.shiftKey ? .05 : .01), [x, y] = inward(hit.m, step[0] * by, step[1] * by), im = ed.image(hit.key);
    ed.moveImage(hit.key, { x: +(im.x + x).toFixed(1), y: +(im.y + y).toFixed(1) }, `keys:${hit.key}`);
  });

  return {
    el,
    /** 고치는 중인 글. 캔버스는 이 글을 비워 둔다. */
    get typing() { return typing?.key; },
    get composing() { return typing; },
    sync(list, scale) {
      k = scale;
      hits = new Map(list.filter(x => x.type !== 'logo' && x.type !== 'layer').map(x => [x.key, x]));
      texts = new Map(list.filter(x => x.text).map(x => [x.key, x.text])); // 글 조각. 단추와 끌기는 edit-move가 맡는다
      for (const [key, b] of nodes) if (!hits.has(key)) { b.remove(); nodes.delete(key); }
      for (const hit of hits.values()) place(nodes.get(hit.key) ?? button(hit), hit);
      if (typing) dress();
    },
    /** 되돌리기처럼 밖에서 값이 바뀌었을 때 */
    refill() { if (typing && typing.box.value !== ed.value(typing.key)) { typing.box.value = ed.value(typing.key); dress(); } burst++; },
    /** 글 조각을 그 자리에서 고친다 */
    type(key) { const hit = texts.get(key); if (!hit || visible(hit) < 12) return false; type(hit); return true; }, // 너무 작게 보이면 조정 칸에서 고친다
    stop() { typing?.box.blur(); },
  };
}
