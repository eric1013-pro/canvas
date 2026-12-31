// 조정 칸: 글자, 목록, 그림, 색, 배치, 장
import { h, choices } from './dom.js';
import { shot, thumb } from './thumb.js';
import { pickImage } from './picker.js';
import { swatches } from '../core/color.js';
import { GROUPS } from '../templates/index.js';
import { packOf } from '../core/packs.js';
import * as D from '../core/doc.js';

export const KINDS = { cover: '표지', feature: '특징', screen: '화면', word: '한마디', end: '마무리', free: '빈 판' };
const FIELD = { v: '내용', k: '이름', name: '이름', price: '금액', workId: '작품', who: '말한 사람', icon: '그림', a: '시작', b: '끝', stations: '역' };
const WHO = [['you', '상대 (오른쪽)'], ['me', '나 (왼쪽)']], ICONS = [['star', '별'], ['heart', '하트'], ['pawn', '말']];
const CONTROL = { who: 'who', icon: 'icon', stations: 'lines' }, FRESH = { range: 50, who: 'you', icon: 'star', lines: ['역 1', '역 2'] };
const rowsOf = v => Math.min(7, Math.max(1, v.split('\n').length));

/** ed: { app, tpl, doc, page, work, sel, commit(doc, 묶음), pages: {select, move, copy, remove}, hits } */
export function panel(ed) {
  const { app, tpl } = ed, el = h('div', { class: 'pn' }), refill = [];
  let shape = '', burst = 0, redraw = 0, layouts = null;
  const many = tpl.kinds[0] !== 'main'; // 장을 더할 수 있는 양식
  const page = () => ed.doc.pages[ed.page], tag = name => `${name}@${ed.page}#${burst}`, next = () => { burst++; };

  /** 글 입력칸. 밖에서 값이 바뀌면 채우지만, 여기에 쓰고 있을 때는 건드리지 않는다. */
  function field(key, label, read) {
    const box = h('textarea', { 'data-field': key, 'aria-label': label, rows: 1, spellcheck: false, onfocus: () => { next(); ed.sel.text = key; slider(); ed.redraw(); }, oninput: () => { box.rows = rowsOf(box.value); ed.commit(D.setText(ed.doc, ed.page, key, box.value), tag('text:' + key)); } });
    refill.push(force => { const v = read() ?? ''; if (box.value !== v && (force || document.activeElement !== box)) box.value = v; box.rows = rowsOf(box.value); });
    return box;
  }

  /** 고르는 칸. 고를 것이 글에 따라 바뀔 수 있어서(역 이름) 그때그때 다시 채운다. */
  function pick(key, label, options, read, write) {
    const box = h('select', { 'data-field': key, 'aria-label': label, onchange: () => { next(); write(options()[box.selectedIndex][0]); } });
    refill.push(() => { const all = options(), now = JSON.stringify(read() ?? null), text = JSON.stringify(all); if (box.dataset.all !== text) { box.dataset.all = text; box.replaceChildren(...all.map(([v, name], i) => h('option', { value: String(i) }, name))); } box.selectedIndex = Math.max(0, all.findIndex(([v]) => JSON.stringify(v ?? null) === now)); });
    return box;
  }
  const icons = () => [...ICONS, ...(packOf(ed.work.id)?.drops ? [['own', '이 작품의 것']] : [])];
  function option(slot) {
    const key = 'opt.' + slot.key, read = () => page().opts[slot.key], write = v => ed.commit(D.setOpt(ed.doc, ed.page, slot.key, v), tag(key)), fresh = () => tpl.slots(page()).find(s => s.key === slot.key)?.options ?? [];
    let box;
    if (slot.control === 'date') { box = h('input', { type: 'date', 'data-field': key, 'aria-label': slot.label, oninput: () => write(box.value), onfocus: next }); refill.push(() => { const v = read() ?? ''; if (box.value !== v) box.value = v; }); }
    else box = pick(key, slot.label, slot.control === 'icon' ? icons : fresh, read, write);
    return h('section', {}, h('h3', {}, slot.label), box, slot.hint && h('p', { class: 'hint' }, slot.hint), slot.control === 'date' && h('button', { type: 'button', class: 'btn w', onclick: () => { next(); write(''); } }, '날짜 지우기'));
  }

  // --- 글자
  const size = h('input', { type: 'range', name: 'textsize', min: 60, max: 140, 'aria-label': '고른 글자 크기', oninput: () => { number.textContent = size.value + '%'; ed.commit(D.setTextScale(ed.doc, ed.page, ed.sel.text, size.value / 100), tag('size:' + ed.sel.text)); }, onchange: next }), number = h('b'), sizeRow = h('label', { class: 'size' }, h('span', {}, '글자 크기 ', number), size);
  function slider() {
    const t = page().texts[ed.sel.text], box = el.querySelector(`[data-field="${ed.sel.text}"]`);
    for (const f of el.querySelectorAll('.fd')) f.classList.toggle('on', f.contains(box));
    if (!t || !box) { sizeRow.remove(); return; }
    if (sizeRow.previousElementSibling !== box) box.after(sizeRow);
    size.value = Math.round(t.s * 100);
    number.textContent = size.value + '%';
  }
  function texts(slots) {
    const over = h('p', { class: 'warnline', role: 'status', hidden: true });
    refill.push(() => { const names = ed.hits.filter(x => x.overflow).map(x => ed.label(x.key)); over.hidden = !names.length; over.textContent = names.length ? `글자가 칸을 넘칩니다: ${names.join(', ')}. 글을 줄여 주세요.` : ''; });
    return h('section', {}, h('h3', {}, '글자'), over, slots.map(s => h('div', { class: 'fd' }, h('span', { class: 'lb' }, s.label), field(s.key, s.label, () => page().texts[s.key]?.v))));
  }

  // --- 목록
  function list(slot) {
    const rows = page().lists[slot.key] ?? [], name = n => `${n + 1}번째 줄`;
    const act = (label, sign, off, fn) => h('button', { type: 'button', class: 'sm', 'aria-label': label, disabled: off, onclick: () => { next(); fn(); } }, sign);
    const cell = (n, f) => {
      const key = `${slot.key}.${n}.${f}`, label = `${name(n)} ${FIELD[f] ?? f}`;
      const control = slot.controls?.[f] ?? CONTROL[f], read = () => page().lists[slot.key][n]?.[f], write = v => ed.commit(D.listSet(ed.doc, ed.page, slot.key, n, { [f]: v }), tag(key));
      if (control === 'who' || control === 'icon') return pick(key, label, control === 'who' ? () => WHO : icons, read, write);
      if (control === 'range') {
        const show = h('b'), bar = h('input', { type: 'range', min: 0, max: 100, 'data-field': key, 'aria-label': label, oninput: () => write(Number(bar.value)), onchange: next });
        refill.push(() => { bar.value = Number(read()) || 0; show.textContent = bar.value; });
        return h('label', { class: 'size' }, h('span', {}, (slot.names?.[f] ?? FIELD[f] ?? f) + ' ', show), bar);
      }
      if (control === 'lines') return h('div', { class: 'fd' }, field(key, label, () => (read() ?? []).join('\n')), h('span', { class: 'hint' }, '한 줄에 역 하나, 2개에서 7개까지'));
      if (f !== 'workId') return field(key, label, read);
      const s = h('select', { 'data-field': key, 'aria-label': label, onchange: () => {
        const w = app.works.find(w => w.id === s.value), { row, src } = tpl.rowWork(w);
        next();
        ed.commit(D.setImage(D.listSet(ed.doc, ed.page, slot.key, n, row), ed.page, page().lists[slot.key][n].img, { src }), tag('row'));
      } }, (app.works ?? []).map(w => h('option', { value: w.id }, w.name + (w.private ? ' (비공개)' : ''))));
      refill.push(() => { s.value = page().lists[slot.key][n]?.workId; });
      return s;
    };
    const add = () => {
      const { row, src } = tpl.addRow?.(page(), ed.work, app.works ?? []) ?? { row: Object.fromEntries(slot.fields.map(f => [f, structuredClone(FRESH[slot.controls?.[f] ?? CONTROL[f]] ?? '')])) }, n = rows.length;
      ed.commit(D.listAdd(ed.doc, ed.page, slot, row, src), tag('row'));
      el.querySelector(`[data-field^="${slot.key}.${n}."]`)?.focus();
    };
    return h('section', {}, h('h3', {}, slot.label), h('ol', { class: 'rows' }, rows.map((_, n) => h('li', {}, h('div', { class: 'cells' }, slot.fields.map(f => cell(n, f))), h('div', { class: 'acts' },
      act(name(n) + ' 위로', '↑', n === 0, () => ed.commit(D.listMove(ed.doc, ed.page, slot.key, n, n - 1), tag('row'))),
      act(name(n) + ' 아래로', '↓', n === rows.length - 1, () => ed.commit(D.listMove(ed.doc, ed.page, slot.key, n, n + 1), tag('row'))),
      act(name(n) + ' 빼기', '×', rows.length <= slot.min, () => ed.commit(D.listRemove(ed.doc, ed.page, slot, n), tag('row'))))))),
    h('button', { type: 'button', class: 'btn w', disabled: rows.length >= slot.max, onclick: () => { next(); add(); } }, '줄 추가'));
  }

  // --- 그림
  function images(slots) {
    const scale = h('input', { type: 'range', name: 'imagesize', min: 50, max: 170, 'aria-label': '그림 크기', oninput: () => { show.textContent = scale.value + '%'; ed.commit(D.setImage(ed.doc, ed.page, ed.sel.image, { s: scale.value / 100 }), tag('scale:' + ed.sel.image)); }, onchange: next }), show = h('b');
    const which = slots.length > 1 && choices(slots.map(s => ({ id: s.key, label: s.label })), ed.sel.image, key => { ed.sel.image = key; ed.sync(); });
    refill.push(() => { if (which) for (const b of which.children) b.setAttribute('aria-pressed', String(b.dataset.id === ed.sel.image)); scale.value = Math.round((page().images[ed.sel.image]?.s ?? 1) * 100); show.textContent = scale.value + '%'; });
    return h('section', {}, h('h3', {}, '그림'), which, h('p', { class: 'hint' }, slots.length > 1 ? '고른 그림을 끌어서 옮깁니다.' : '그림은 끌어서 옮깁니다.'), h('label', { class: 'size' }, h('span', {}, '크기 ', show), scale),
      h('div', { class: 'two' }, h('button', { type: 'button', class: 'btn w', onclick: async () => {
        const at = ed.page, key = ed.sel.image, row = Object.values(page().lists).flat().find(r => r.img === key), src = await pickImage(app, app.works?.find(w => w.id === row?.workId) ?? ed.work);
        next();
        if (src) ed.commit(D.setImage(ed.doc, at, key, { src }), tag('src'));
      } }, '그림 바꾸기'), h('button', { type: 'button', class: 'btn w', onclick: () => { next(); ed.commit(D.resetImage(ed.doc, ed.page, ed.sel.image), tag('reset')); } }, '처음 위치로')));
  }

  // --- 색과 배치
  function colors() {
    const own = h('input', { type: 'color', 'aria-label': '다른 색 고르기', oninput: () => ed.commit(D.setColor(ed.doc, own.value.toUpperCase()), tag('color')), onchange: next });
    const set = [...new Set(swatches(tpl, ed.work))].map(c => h('button', { type: 'button', 'aria-label': '색 ' + c, vars: { '--k': c }, onclick: () => { next(); ed.commit(D.setColor(ed.doc, c), tag('color')); } }));
    refill.push(() => { own.value = (ed.doc.color ?? '#000000').toLowerCase(); for (const b of set) b.setAttribute('aria-pressed', String(b.getAttribute('aria-label') === '색 ' + ed.doc.color)); });
    return h('section', {}, h('h3', {}, tpl.colorMode === 'pen' ? '펜 색' : '색'), h('div', { class: 'sw' }, set, own));
  }
  function layout(n) {
    const all = Array.from({ length: n }, (_, i) => { const c = shot(tpl); return { c, i, b: h('button', { type: 'button', 'aria-label': `배치 ${i + 1}`, onclick: () => { next(); ed.commit(D.setLayout(ed.doc, ed.page, i), tag('layout')); } }, c) }; });
    layouts = () => all.forEach(({ c, i }) => thumb(c, D.setLayout(ed.doc, ed.page, i), ed.page, app).catch(() => {}));
    refill.push(() => all.forEach(({ b, i }) => b.setAttribute('aria-pressed', String(page().layout === i))));
    return h('section', {}, h('h3', {}, '배치'), h('div', { class: 'lay' }, all.map(x => x.b)));
  }
  function pageTools() {
    const n = ed.doc.pages.length, tool = (text, off, fn) => h('button', { type: 'button', class: 'btn w', disabled: off, onclick: () => { next(); fn(); } }, text);
    return h('section', {}, h('h3', {}, `${ed.page + 1}번째 장`), h('div', { class: 'two' }, tool('앞으로 옮기기', ed.page === 0, () => ed.pages.move(-1)), tool('뒤로 옮기기', ed.page === n - 1, () => ed.pages.move(1)), tool('이 장 복사', n >= D.MAX_PAGES, ed.pages.copy), tool('이 장 삭제', n === 1, ed.pages.remove)));
  }

  function build() {
    const p = page(), slots = tpl.slots(p), of = type => slots.filter(s => s.type === type), pictures = of('image'), kinds = tpl.layoutsFor(p.kind);
    refill.length = 0;
    layouts = null;
    if (!pictures.some(s => s.key === ed.sel.image)) ed.sel.image = pictures.length === 1 ? pictures[0].key : null;
    const group = GROUPS.find(g => g[0] === tpl.group)?.[1], about = tpl.moves ? `${tpl.w}×${tpl.h}. ${tpl.moves.secs}초 동안 움직입니다. 그림을 누르면 멈추고, 멈춘 그림에서 글과 사진을 바로 고칩니다.` : group ? `${ed.work.name}, ${group}${many ? ', ' + KINDS[p.kind] : ''}` : `${tpl.w}×${tpl.h}. 글자, 그림, 도형을 넣고 마음대로 옮겨 보세요.`;
    el.replaceChildren(...[h('div', {}, h('h2', {}, tpl.name), h('p', { class: 'hint' }, about)),
      of('text').length > 0 && texts(of('text')), ...of('opt').map(option), ...of('list').map(list), pictures.length > 0 && images(pictures), tpl.colorMode !== 'none' && colors(), kinds > 1 && layout(kinds), many && pageTools()].filter(Boolean));
  }
  return {
    el,
    /** force: 되돌리기처럼, 쓰고 있는 칸의 값도 바꿔야 할 때 */
    sync(force = false) {
      const p = page(), now = JSON.stringify([ed.page, ed.doc.pages.length, p.kind, Object.entries(p.lists).map(([k, r]) => [k, r.map(x => x.img ?? 0)]), tpl.slots(p).map(s => s.key), (app.works ?? []).map(w => [w.id, w.name, w.private])]);
      if (now !== shape) {
        const key = document.activeElement?.dataset?.field, at = document.activeElement?.selectionStart, inside = el.contains(document.activeElement);
        shape = now;
        build();
        force = true;
        if (inside && key) { const f = el.querySelector(`[data-field="${key}"]`); f?.focus(); if (at != null && f?.setSelectionRange) f.setSelectionRange(at, at); }
      }
      refill.forEach(f => f(force));
      slider();
      clearTimeout(redraw);
      if (layouts) redraw = setTimeout(layouts, 350);
      if (force) burst++;
    },
    drawLayouts: () => layouts?.(),
    focus(key) { const f = el.querySelector(`[data-field="${key}"]`) ?? el.querySelector(`[data-field="${key.split('.').slice(0, 3).join('.')}"]`); f?.focus(); f?.setSelectionRange?.(f.value.length, f.value.length); },
    stop() { clearTimeout(redraw); },
  };
}
