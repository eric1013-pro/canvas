// 편집: 가운데 그림, 왼쪽 넣는 도구와 장 목록, 오른쪽 조정. 모든 변경은 commit 하나로 지나간다.
import { h, choices, icon, outside } from './dom.js';
import { cell } from './icons.js';
import { overlay } from './edit-over.js';
import { panel, KINDS } from './edit-panel.js';
import { mover } from './edit-move.js';
import { tools, nameOf } from './edit-tools.js';
import { layerPanel } from './edit-layer.js';
import { openDialog } from './dialog.js';
import { openExport } from './export.js';
import { shot, thumb } from './thumb.js';
import { calm, onCalm } from './play.js';
import { tplOf } from '../templates/index.js';
import { prepare, paint, workOf } from '../render/paint.js';
import { refit } from '../render/layers.js';
import { getMark } from '../render/brand.js';
import { createHistory } from '../core/history.js';
import { createSaver } from '../store/saver.js';
import * as D from '../core/doc.js';
import * as L from '../core/layers.js';

const STATE = { idle: '', dirty: '저장 중', saving: '저장 중', saved: '저장됨', failed: '저장 안 됨', full: '저장 안 됨: 저장소가 가득 찼습니다', conflict: '저장 안 됨', off: '보관함에 남지 않음' };
const BACK = 'M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12h-3', FORTH = 'm15 5 5 5-5 5m5-5H10a6 6 0 0 0 0 12h3';

/** arg: { doc, baseRev?, pageIndex?, dirty?, delay? } */
/** 바뀌면 글의 높이를 다시 재야 하는 값 */
const NONE = [], FITS = ['v', 'w', 'size', 'font', 'weight', 'lh', 'track', 'plate'];

export function editView(app, arg) {
  const tpl = tplOf(arg.doc), many = tpl.kinds[0] !== 'main', board = { w: tpl.w, h: tpl.h }, meta = { id: arg.doc.id, name: arg.doc.name };
  let hist = createHistory(arg.doc), page = Math.min(arg.pageIndex ?? 0, arg.doc.pages.length - 1), hits = [], alive = true, frame = 0, res = null, loaded = null, saver, grip, thumbs = 0, picked = [];
  const film = tpl.moves; let moving = !!film && !calm(), began = 0, seen = [], deaf = null; // 움직이는 디자인. seen: 누를 자리를 잰 때의 값
  const sel = { text: null, image: null }, full = () => ({ ...hist.now, ...meta, trashed: undefined }), narrow = () => matchMedia('(max-width:940px)').matches;
  const layers = () => L.layersOf(hist.now.pages[page]), layerOf = key => key.startsWith('layer.') ? layers().find(l => l.id === key.slice(6)) : null;

  // --- 위쪽 막대
  const state = h('span', { class: 'state', role: 'status' }), retry = h('button', { type: 'button', class: 'btn w', hidden: true, onclick: () => saver.flush() }, '다시 시도');
  const undo = h('button', { type: 'button', class: 'btn w ic', 'aria-label': '되돌리기', onclick: () => step('undo') }, icon(BACK), h('span', {}, '되돌리기')), redo = h('button', { type: 'button', class: 'btn w ic', 'aria-label': '다시 하기', onclick: () => step('redo') }, icon(FORTH), h('span', {}, '다시 하기'));
  const save = h('button', { type: 'button', 'aria-label': film ? '저장' : '그림으로 저장', onclick: () => openExport(app, full()) }, !film && (app.share ? h('span', { class: 'long' }, '그림으로 ') : '그림으로 '), '저장', cell('save'));
  const share = app.share && h('button', { type: 'button', 'aria-label': app.share.label, onclick: () => app.share.open(app, full()) }, app.share.short ?? app.share.label, app.share.short && h('span', { class: 'long' }, app.share.label.slice(app.share.short.length)), cell('send'));
  /** 둘 가운데 먼저 권할 것을 큰 단추로 */
  const rank = () => { const first = !!share && app.share.lead?.() !== false; save.className = first ? 'btn w' : 'btn go'; if (share) share.className = first ? 'btn go' : 'btn w'; };
  rank();
  const out = h('div', { class: 'out' }, save, share), wide = matchMedia('(min-width:940.02px)');
  /** 저장소가 없어서, 지금 나가면 사라지는 작업인지 */
  const losing = () => saver?.state === 'off' && !app.store?.online && !(app.sent?.pages === hist.now.pages && app.sent.color === hist.now.color);

  // --- 가운데 그림
  const canvas = h('canvas', { width: 1, height: 1, 'aria-hidden': 'true' }), stage = h('div', { class: 'art', vars: { '--r': tpl.w / tpl.h } }, canvas), rail = h('div', { class: 'rail', role: 'group', 'aria-label': '장 목록', hidden: !many }), note = h('div', { class: 'note' });
  const label = key => { const l = layerOf(key); if (l) return nameOf(l); const [list, n, f, at] = key.split('.'), slot = tpl.slots(hist.now.pages[page]).find(s => s.key === list); return (slot?.label ?? list) + (f ? ` ${+n + 1}` : '') + (at === undefined ? '' : `, ${+at + 1}번째`); };
  const value = key => { if (key.startsWith('layer.')) return layerOf(key)?.v ?? ''; const p = hist.now.pages[page], [list, n, f, at] = key.split('.'), v = f ? p.lists[list]?.[n]?.[f] : p.texts[key]?.v; return String((at === undefined ? v : v?.[at]) ?? ''); };
  const over = overlay({
    width: tpl.w, label, value, selected: () => sel, redraw: draw,
    flag: key => { const p = hist.now.pages[page], [list, n, f] = key.split('.'); return f ? p.lists[list]?.[n]?.flag : p.texts[key]?.flag; },
    setText: (key, v, tag) => key.startsWith('layer.') ? setLayer(key.slice(6), { v, flag: null }, tag) : commit(D.setText(hist.now, page, key, v), tag),
    pickField: key => side.focus(key), selectText: key => { sel.text = key; sync(); }, selectImage: key => { if (sel.image !== key) { sel.image = key; sync(); } },
    image: key => hist.now.pages[page].images[key] ?? { x: 0, y: 0, s: 1 }, moveImage: (key, at, tag) => commit(D.setImage(hist.now, page, key, at), tag),
  });
  stage.append(over.el);
  const side = panel({ app, tpl, sel, label, commit, sync, redraw: draw, get doc() { return hist.now; }, get page() { return page; }, get hits() { return hits; }, get work() { return workOf(hist.now, app.works ?? []); },
    pages: { move: by => { page += by; commit(D.movePage(hist.now, page - by, page)); }, copy: () => { page++; commit(D.copyPage(hist.now, page - 1)); }, remove: () => { const at = page; page = Math.max(0, Math.min(page, hist.now.pages.length - 2)); commit(D.removePage(hist.now, at)); } } });
  // --- 움직임: 트는 동안에는 그림 위에서 고치지 않는다
  const watch = film && choices([{ id: 'move', label: '움직임' }, { id: 'still', label: '멈춘 그림' }], moving ? 'move' : 'still', id => run(id === 'move'));
  if (film) { watch.classList.add('watch'); watch.setAttribute('role', 'group'); watch.setAttribute('aria-label', '보는 방법'); over.el.hidden = moving; stage.addEventListener('click', () => run(false)); }
  function run(on) {
    if (!film || on === moving) return;
    moving = on; began = 0; over.el.hidden = on;
    for (const b of watch.children) b.setAttribute('aria-pressed', String((b.dataset.id === 'move') === on));
    if (on) { over.stop(); pick([]); }
    draw();
  }
  // --- 조각: 고르기, 옮기기, 넣기
  const change = (fn, tag) => commit(fn(hist.now), tag);
  function setLayer(id, value, tag) {
    const l = L.findLayer(hist.now.pages[page], id);
    if (!l) return;
    const next = { ...l, ...value };
    commit(L.setLayer(hist.now, page, id, l.type === 'text' && FITS.some(k => k in value) ? refit(next) : next), tag);
  }
  function pick(ids) {
    if (ids.length) run(false);
    if (ids.join() === picked.join()) return;
    picked = ids;
    if (ids.length) sel.text = null;
    sync();
    move.place();
  }
  const common = { app, size: board, pick, change, get page() { return page; }, get doc() { return hist.now; }, get layers() { return layers(); }, get picked() { return picked; } };
  const with_ = more => Object.defineProperties(more, Object.getOwnPropertyDescriptors(common));
  const move = mover(with_({ over: over.el, name: nameOf, get typing() { return over.typing; }, stopTyping: () => over.stop(),
    type: id => { if (!over.type('layer.' + id)) choice.focus(); }, field: () => choice.focus(), addFile: f => put.addFile(f), addText: t => put.addText(t) }));
  const put = tools(with_({ free: tpl.id === 'free', commit, narrow, alive: () => alive, add: l => { commit(L.addLayer(hist.now, page, l)); pick([l.id]); }, resized: () => { el.classList.toggle('picking', !!put.shown); draw(); } }));
  const choice = layerPanel(with_({ set: setLayer, twin: () => move.twin(), get work() { return workOf(hist.now, app.works ?? []); } }));
  over.el.append(...move.parts);
  let pressed = null; // 판 안에서 끌기 시작해 바깥에서 놓으면 click이 cv로 온다. 그때는 고른 것을 풀지 않는다
  const cv = h('div', { class: film ? 'cv film' : 'cv', onpointerdown: e => { pressed = e.target; }, onclick: e => { if (e.target === cv && pressed === cv) pick([]); }, ondragover: e => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); }, ondrop: e => { const f = [...e.dataTransfer?.files ?? []].find(f => f.type.startsWith('image/')); if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); if (f) put.addFile(f); } }, stage);
  const col = h('div', { class: 'col' }, side.el), el = h('div', { class: 'ed' }, put.bar, put.sheet, rail, cv, col);
  const said = h('div', { class: 'hold1' }, state, retry);
  /** 저장과 올리기, 저장 상태의 자리. 머리띠에는 폭이 달라지는 글을 두지 않는다 */
  const seat = () => { if (wide.matches) { col.append(out); out.prepend(said); if (film) cv.append(watch); } else { cv.prepend(said); undo.parentNode?.append(out); if (film) said.append(watch); } }; seat();
  /** 조각을 골랐으면 조각의 조정 칸, 아니면 양식의 조정 칸 */
  function panes(force) {
    const now = picked.length ? choice : side, old = picked.length ? side.el : choice.el, swap = old.isConnected || old.parentNode === col;
    if (swap) old.replaceWith(now.el);
    now.sync(force || swap);
    if (!swap || !narrow()) return;
    const hid = cv.getBoundingClientRect().bottom - now.el.getBoundingClientRect().top; // 휴대폰에서 조정 칸의 머리가 그림 뒤에 가려지지 않게
    if (hid > 0) scrollBy(0, -hid);
  }

  // --- 바꾸기, 되돌리기
  function commit(next, tag) {
    if (next === hist.now) return;
    hist.push(next, tag);
    changed();
  }
  function step(what) {
    if (what === 'undo' ? !hist.canUndo : !hist.canRedo) return;
    hist[what]();
    changed(true);
  }
  function changed(force = false) {
    grip?.add(D.srcsOf(hist.now));
    saver.touch(full());
    sync(force);
    clearTimeout(thumbs);
    thumbs = setTimeout(drawRail, 350);
  }
  function sync(force = false) {
    page = Math.min(page, hist.now.pages.length - 1);
    if (picked.length) { const now = layers(), left = picked.filter(id => now.some(l => l.id === id)); if (left.length !== picked.length) picked = left; }
    if (over.typing?.startsWith('layer.') && !layerOf(over.typing)) over.stop(); // 고치던 글이 되돌리기로 사라졌다
    undo.disabled = !hist.canUndo;
    redo.disabled = !hist.canRedo;
    panes(force);
    put.sync();
    if (force) over.refill();
    if (many) syncRail();
    draw();
  }
  function select(i) {
    if (i === page) return;
    over.stop();
    page = i;
    sel.text = sel.image = null;
    picked = [];
    sync(true);
  }

  // --- 그리기
  function draw() { if (alive && !frame) frame = requestAnimationFrame(render); }
  function render(now) {
    frame = 0;
    if (!alive) return;
    if (moving) { draw(); if (app.root.querySelector('dialog[open]')) return; } // 창이 떠 있는 동안에는 쉰다
    const doc = hist.now, works = app.works ?? NONE, need = [...new Set([...D.srcsOf(doc), ...doc.pages.flatMap(p => L.layersOf(p).map(l => l.font ?? ''))])].join();
    if (need !== loaded) {
      loaded = need;
      prepare(doc, works, app.store).then(r => { if (loaded === need) res = r; }, e => { if (!alive || loaded !== need) return; if (e.code === 'image_failed') { res = { images: e.images }; app.notice('그림을 불러오지 못했습니다. 연결을 확인하고 다시 열어 주세요.'); } else app.trouble(e); }).then(draw);
    }
    const css = canvas.clientWidth;
    if (!res || !css) return;
    const scale = css * Math.min(2, window.devicePixelRatio || 1) / tpl.w, w = Math.round(tpl.w * scale), t = Math.round(tpl.h * scale);
    if (canvas.width !== w || canvas.height !== t) { canvas.width = w; canvas.height = t; }
    const put1 = more => paint(canvas.getContext('2d', { alpha: false }), { doc, pageIndex: page, works, res, scale: Math.max(w / tpl.w, t / tpl.h), ...more }).hits, before = hits.filter(x => x.overflow).map(x => x.key).join(), what = [doc, res, works, w];
    const play = () => { began ||= now; put1({ t: film.still + (now - began) / 1000 }); };
    if (moving && what.every((v, i) => v === seen[i])) { play(); return; } // 누를 자리와 넘치는 글은 고쳤을 때만 멈춘 그림으로 잰다
    seen = what;
    hits = put1({ hideKey: over.typing });
    if (moving) play();
    over.sync(hits, css / tpl.w);
    move.sync(hits, css / tpl.w);
    if (hits.filter(x => x.overflow).map(x => x.key).join() !== before) panes();
  }

  // --- 장 목록
  const tiles = [];
  const plus = h('button', { type: 'button', class: 'plus', onclick: addPage }, '장 추가');
  function syncRail() {
    const pages = hist.now.pages;
    while (tiles.length < pages.length) { const i = tiles.length, c = shot(tpl), b = h('button', { type: 'button', onclick: () => select(i) }, c, h('span', {}, String(i + 1))); tiles.push({ c, b, drawn: null }); }
    tiles.length = pages.length;
    tiles.forEach(({ b }, i) => { b.setAttribute('aria-current', String(i === page)); b.setAttribute('aria-label', `${i + 1}번째 장, ${KINDS[pages[i].kind]}`); });
    plus.disabled = pages.length >= D.MAX_PAGES;
    if (rail.children.length !== tiles.length + 1) { rail.replaceChildren(...tiles.map(t => t.b), plus); drawRail(); }
  }
  function drawRail() {
    if (!alive || !many) return;
    tiles.forEach((t, i) => { const p = hist.now.pages[i], now = [p, hist.now.color, app.works, getMark()]; if (!t.drawn || now.some((v, n) => v !== t.drawn[n])) { t.drawn = now; thumb(t.c, hist.now, i, app).catch(() => { t.drawn = null; }); } });
  }
  async function addPage() {
    const kind = tpl.kinds.length === 1 ? tpl.kinds[0] : await openDialog(app.root, { title: '어떤 장을 더할까요?', cls: 'ask', build: close => h('div', { class: 'seg' }, tpl.kinds.map(k => h('button', { type: 'button', onclick: () => close(k) }, KINDS[k]))) }).result;
    if (!kind || !alive) return;
    const { opts, images } = hist.now.pages[page];
    let next = D.addPage(hist.now, page, kind, tpl, workOf(hist.now, app.works ?? []), app.works ?? [], app.now());
    if (next === hist.now) return;
    if (tpl.id === 'free') next = { ...next, pages: next.pages.map((p, i) => i === page + 1 ? { ...p, opts: structuredClone(opts), images: structuredClone(images) } : p) }; // 빈 판은 보던 장의 배경을 이어 쓴다
    page++; sel.text = sel.image = null; picked = [];
    commit(next);
  }

  // --- 저장
  const elsewhere = () => app.store?.device ? '다른 창' : '다른 기기';
  function showState(s) {
    state.textContent = s === 'off' && app.offline ? '작업이 남지 않음' : STATE[s];
    state.classList.toggle('bad', ['failed', 'full', 'conflict'].includes(s));
    retry.hidden = s !== 'failed' && s !== 'full';
    if (s === 'full') { note.replaceChildren(h('div', { class: 'tell bad', role: 'alert' }, h('p', {}, '저장 공간이 가득 찼습니다. 이 창은 그대로 두고, 보관함에서 쓰지 않는 작업을 완전히 지운 다음 "다시 시도"를 누르세요.'), app.store?.device && h('a', { class: 'btn w', href: '#library', target: '_blank', rel: 'noopener' }, '새 창에서 보관함 열기'))); return; }
    if (s !== 'conflict') { note.replaceChildren(); return; }
    const gone = !saver.current, act = (text, fn) => h('button', { type: 'button', class: 'btn w', onclick: fn }, text);
    note.replaceChildren(h('div', { class: 'tell bad', role: 'alert' }, h('p', {}, gone ? `${elsewhere()}에서 지운 작업입니다. 지금 화면의 내용은 사본으로 남길 수 있습니다.` : `${elsewhere()}에서 고친 내용이 있습니다`),
      !gone && act('그 내용 불러오기', () => { const d = saver.current; saver.accept(d); take(d); }),
      act('사본으로 저장', () => { Object.assign(meta, { id: D.newId(), name: meta.name + ' 사본' }); saver.fork(full()); })));
  }
  function take(d) { // 저장소의 내용으로 화면을 바꾼다
    over.stop();
    meta.name = d.name;
    hist = createHistory(d);
    grip?.add(D.srcsOf(d));
    sync(true);
    drawRail();
  }
  const keys = e => {
    if (outside(app.root, e)) return;
    if (!e.defaultPrevented && move.key(e)) return;
    if (!(e.ctrlKey || e.metaKey) || e.altKey || app.root.querySelector('dialog[open]')) return;
    const k = e.key.toLowerCase(), what = k === 'z' ? (e.shiftKey ? 'redo' : 'undo') : k === 'y' ? 'redo' : null;
    if (!what) return;
    if (e.isComposing) return; // 한글을 조합하는 중에는 끊지 않는다
    e.preventDefault();
    step(what);
  };
  const hide = () => { if (document.visibilityState === 'hidden') saver.flush(); }, online = () => { if (saver.state === 'failed') saver.flush(); };
  const size = new ResizeObserver(draw);

  return {
    el: h('div', { class: 'edit' }, note, el), bar: [undo, redo, ...(wide.matches ? [] : [out])], full: true,
    /** 고치지 않은 작업도 그림이나 글로 내보냈으면 남긴다 */
    keep() { if (alive && saver?.state === 'idle') saver.touch(full()); },
    get doc() { return full(); }, get page() { return page; }, get hits() { return hits; }, get losing() { return alive && losing(); },
    /** 지금 창을 닫으면 잃는 것이 있는지 */
    get unsaved() { return alive && (losing() || ['dirty', 'saving', 'failed', 'full', 'conflict'].includes(saver?.state)); }, size: board, get picked() { return picked; },
    ready() {
      grip = app.store?.hold?.(); // 되돌리기로 돌아올 그림까지, 이 화면에 나왔던 것은 다른 창이 치우지 못하게
      grip?.add(D.srcsOf(arg.doc));
      saver = createSaver({ store: app.store ?? { online: false }, doc: arg.doc, baseRev: arg.baseRev ?? arg.doc.rev ?? null, delay: arg.delay, onState: showState, onRemote: d => { if (!alive) return; take(d); app.notice(d.trashed ? `${elsewhere()}에서 지운 작업입니다. 여기서 고치면 되살아납니다.` : `${elsewhere()}에서 고친 내용을 불러왔습니다.`); } });
      showState(saver.state);
      size.observe(canvas);
      wide.addEventListener('change', seat); if (film) deaf = onCalm(() => run(false));
      addEventListener('keydown', keys);
      move.start();
      addEventListener('online', online);
      document.addEventListener('visibilitychange', hide);
      sync(true);
      side.drawLayouts();
      if (arg.dirty) saver.touch(full());
    },
    /** 작품 목록이 바뀌었을 때 */
    update() { rank(); sync(); drawRail(); },
    snapshot: () => ({ doc: full(), baseRev: saver.base, pageIndex: page, dirty: !['idle', 'saved'].includes(saver.state) }),
    leave() {
      if (!alive) return;
      alive = false;
      cancelAnimationFrame(frame);
      clearTimeout(thumbs);
      side.stop();
      size.disconnect();
      wide.removeEventListener('change', seat); deaf?.();
      move.stop();
      removeEventListener('keydown', keys);
      removeEventListener('online', online);
      document.removeEventListener('visibilitychange', hide);
      if (losing()) { grip?.free(); saver.stop(); app.rescue({ doc: full(), baseRev: saver.base, pageIndex: page, dirty: true, lost: true }); return; }
      const done = saver.flush().then(() => { const bad = ['failed', 'full', 'conflict'].includes(saver.state); saver.stop(); if (app.leaving === leaving) app.leaving = null; if (bad) app.rescue({ doc: full(), baseRev: saver.base, pageIndex: page, dirty: true }).finally(() => setTimeout(() => grip?.free(), 2000)); else grip?.free(); return !bad; }); // 돌아가면 새 편집 화면이 쥔 다음에 놓는다
      const leaving = app.leaving = { id: meta.id, done };
    },
  };
}
