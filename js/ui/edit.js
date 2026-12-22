// 편집: 가운데 그림, 왼쪽 장 목록, 오른쪽 조정. 모든 변경은 commit 하나로 지나간다.
import { h } from './dom.js';
import { overlay } from './edit-over.js';
import { panel, KINDS } from './edit-panel.js';
import { openDialog } from './dialog.js';
import { openExport } from './export.js';
import { shot, thumb } from './thumb.js';
import { byId } from '../templates/index.js';
import { prepare, paint, workOf } from '../render/paint.js';
import { getMark } from '../render/brand.js';
import { createHistory } from '../core/history.js';
import { createSaver } from '../store/saver.js';
import * as D from '../core/doc.js';

const STATE = { idle: '', dirty: '저장 중', saving: '저장 중', saved: '저장됨', failed: '저장 안 됨', full: '저장 안 됨: 저장소가 가득 찼습니다', conflict: '저장 안 됨', off: '보관함에 남지 않음' };
const icon = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); s.append(p); return s; };
const BACK = 'M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12h-3', FORTH = 'm15 5 5 5-5 5m5-5H10a6 6 0 0 0 0 12h3';

/** arg: { doc, baseRev?, pageIndex?, dirty?, delay? } */
export function editView(app, arg) {
  const tpl = byId(arg.doc.tpl), many = tpl.kinds.length > 1, meta = { id: arg.doc.id, name: arg.doc.name };
  let hist = createHistory(arg.doc), page = Math.min(arg.pageIndex ?? 0, arg.doc.pages.length - 1), hits = [], alive = true, frame = 0, res = null, loaded = '', saver, thumbs = 0;
  const sel = { text: null, image: null }, full = () => ({ ...hist.now, ...meta });

  // --- 위쪽 막대
  const state = h('span', { class: 'state', role: 'status' }), retry = h('button', { type: 'button', class: 'btn d', hidden: true, onclick: () => saver.flush() }, '다시 시도');
  const undo = h('button', { type: 'button', class: 'btn d ic', 'aria-label': '되돌리기', onclick: () => step('undo') }, icon(BACK), h('span', {}, '되돌리기')), redo = h('button', { type: 'button', class: 'btn d ic', 'aria-label': '다시 하기', onclick: () => step('redo') }, icon(FORTH), h('span', {}, '다시 하기'));
  const save = h('button', { type: 'button', class: app.share ? 'btn w' : 'btn', onclick: () => openExport(app, full()) }, '그림으로 저장');
  const share = app.share && h('button', { type: 'button', class: 'btn', onclick: () => app.share.open(app, full()) }, app.share.label);
  /** 저장소가 없어서, 지금 나가면 사라지는 작업인지 */
  const losing = () => saver?.state === 'off' && !app.store?.online && !(app.sent?.pages === hist.now.pages && app.sent.color === hist.now.color);

  // --- 가운데 그림
  const canvas = h('canvas', { width: 1, height: 1, 'aria-hidden': 'true' }), stage = h('div', { class: 'art', vars: { '--r': tpl.w / tpl.h } }, canvas), rail = h('div', { class: 'rail', role: 'group', 'aria-label': '장 목록', hidden: !many }), note = h('div', { class: 'note' });
  const label = key => { const [list, n, f] = key.split('.'), slot = tpl.slots(hist.now.pages[page]).find(s => s.key === list); return (slot?.label ?? list) + (f ? ` ${+n + 1}` : ''); };
  const value = key => { const p = hist.now.pages[page], [list, n, f] = key.split('.'); return f ? p.lists[list]?.[n]?.[f] ?? '' : p.texts[key]?.v ?? ''; };
  const over = overlay({
    width: tpl.w, label, value, selected: () => sel, redraw: draw,
    flag: key => { const p = hist.now.pages[page], [list, n, f] = key.split('.'); return f ? p.lists[list]?.[n]?.flag : p.texts[key]?.flag; },
    setText: (key, v, tag) => commit(D.setText(hist.now, page, key, v), tag),
    pickField: key => side.focus(key), selectText: key => { sel.text = key; sync(); }, selectImage: key => { if (sel.image !== key) { sel.image = key; sync(); } },
    image: key => hist.now.pages[page].images[key] ?? { x: 0, y: 0, s: 1 }, moveImage: (key, at, tag) => commit(D.setImage(hist.now, page, key, at), tag),
  });
  stage.append(over.el);
  const side = panel({ app, tpl, sel, label, commit, sync, redraw: draw, get doc() { return hist.now; }, get page() { return page; }, get hits() { return hits; }, get work() { return workOf(hist.now, app.works ?? []); },
    pages: { move: by => { page += by; commit(D.movePage(hist.now, page - by, page)); }, copy: () => { page++; commit(D.copyPage(hist.now, page - 1)); }, remove: () => { const at = page; page = Math.max(0, Math.min(page, hist.now.pages.length - 2)); commit(D.removePage(hist.now, at)); } } });
  const el = h('div', { class: 'ed' }, rail, h('div', { class: 'cv' }, stage), side.el);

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
    saver.touch(full());
    sync(force);
    clearTimeout(thumbs);
    thumbs = setTimeout(drawRail, 350);
  }
  function sync(force = false) {
    page = Math.min(page, hist.now.pages.length - 1);
    undo.disabled = !hist.canUndo;
    redo.disabled = !hist.canRedo;
    side.sync(force);
    if (force) over.refill();
    if (many) syncRail();
    draw();
  }
  function select(i) {
    if (i === page) return;
    over.stop();
    page = i;
    sel.text = sel.image = null;
    sync(true);
  }

  // --- 그리기
  function draw() { if (alive && !frame) frame = requestAnimationFrame(render); }
  function render() {
    frame = 0;
    if (!alive) return;
    const doc = hist.now, works = app.works ?? [], need = [...new Set(doc.pages.flatMap(p => Object.values(p.images).map(i => i.src)))].join();
    if (need !== loaded) {
      loaded = need;
      prepare(doc, works, app.store).then(r => { res = r; }, e => { if (e.code === 'image_failed') { res = { images: e.images }; app.notice('그림을 불러오지 못했습니다. 연결을 확인하고 다시 열어 주세요.'); } else app.trouble(e); }).then(draw);
    }
    const css = canvas.clientWidth;
    if (!res || !css) return;
    const scale = css * Math.min(2, window.devicePixelRatio || 1) / tpl.w, w = Math.round(tpl.w * scale), t = Math.round(tpl.h * scale);
    if (canvas.width !== w || canvas.height !== t) { canvas.width = w; canvas.height = t; }
    const before = hits.filter(x => x.overflow).map(x => x.key).join();
    hits = paint(canvas.getContext('2d', { alpha: false }), { doc, pageIndex: page, works, res, scale, hideKey: over.typing }).hits;
    over.sync(hits, css / tpl.w);
    if (hits.filter(x => x.overflow).map(x => x.key).join() !== before) side.sync();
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
    const kind = await openDialog(app.root, { title: '어떤 장을 더할까요?', cls: 'ask', build: close => h('div', { class: 'seg' }, tpl.kinds.map(k => h('button', { type: 'button', onclick: () => close(k) }, KINDS[k]))) }).result;
    if (!kind || !alive) return;
    const next = D.addPage(hist.now, page, kind, tpl, workOf(hist.now, app.works ?? []), app.works ?? [], app.now());
    if (next !== hist.now) { page++; sel.text = sel.image = null; commit(next); }
  }

  // --- 저장
  function showState(s) {
    state.textContent = s === 'off' && app.offline ? '작업이 남지 않음' : STATE[s];
    state.classList.toggle('bad', ['failed', 'full', 'conflict'].includes(s));
    retry.hidden = s !== 'failed' && s !== 'full';
    if (s !== 'conflict') { note.replaceChildren(); return; }
    const gone = !saver.current, act = (text, fn) => h('button', { type: 'button', class: 'btn w', onclick: fn }, text);
    note.replaceChildren(h('div', { class: 'tell bad', role: 'alert' }, h('p', {}, gone ? '다른 기기에서 지운 작업입니다. 지금 화면의 내용은 사본으로 남길 수 있습니다.' : '다른 기기에서 고친 내용이 있습니다'),
      !gone && act('그 내용 불러오기', () => { const d = saver.current; saver.accept(d); take(d); }),
      act('사본으로 저장', () => { Object.assign(meta, { id: D.newId(), name: meta.name + ' 사본' }); saver.fork(full()); })));
  }
  function take(d) { // 저장소의 내용으로 화면을 바꾼다
    over.stop();
    meta.name = d.name;
    hist = createHistory(d);
    sync(true);
    drawRail();
  }
  const keys = e => {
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
    el: h('div', { class: 'edit' }, note, el), bar: [state, retry, undo, redo, save, share].filter(Boolean),
    get doc() { return full(); }, get page() { return page; }, get hits() { return hits; }, get losing() { return alive && losing(); },
    ready() {
      saver = createSaver({ store: app.store ?? { online: false }, doc: arg.doc, baseRev: arg.baseRev ?? arg.doc.rev ?? null, delay: arg.delay, onState: showState, onRemote: d => { take(d); app.notice('다른 기기에서 고친 내용을 불러왔습니다.'); } });
      showState(saver.state);
      size.observe(canvas);
      addEventListener('keydown', keys);
      addEventListener('online', online);
      document.addEventListener('visibilitychange', hide);
      sync(true);
      side.drawLayouts();
      if (arg.dirty) saver.touch(full());
    },
    /** 작품 목록이 바뀌었을 때 */
    update() { sync(); drawRail(); },
    snapshot: () => ({ doc: full(), baseRev: saver.base, pageIndex: page, dirty: !['idle', 'saved'].includes(saver.state) }),
    leave() {
      if (!alive) return;
      alive = false;
      cancelAnimationFrame(frame);
      clearTimeout(thumbs);
      side.stop();
      size.disconnect();
      removeEventListener('keydown', keys);
      removeEventListener('online', online);
      document.removeEventListener('visibilitychange', hide);
      if (losing()) { saver.stop(); app.rescue({ doc: full(), baseRev: saver.base, pageIndex: page, dirty: true, lost: true }); return; }
      saver.flush().then(() => { saver.stop(); if (['failed', 'full', 'conflict'].includes(saver.state)) app.rescue({ doc: full(), baseRev: saver.base, dirty: true }); });
    },
  };
}
