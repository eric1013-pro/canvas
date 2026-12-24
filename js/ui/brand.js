// 내 브랜드: 이름, 색, 글꼴, 로고, 사진을 묶어 두는 화면. 적는 대로 저장되고, 옆에서 디자인에 입힌 모습이 바뀐다.
import { h, choices } from './dom.js';
import { openDialog } from './dialog.js';
import { designCard } from './design.js';
import { drawSrc, FAILS } from './picker.js';
import { toolTabs } from './tools.js';
import { colorPicker, group, textBox } from './logo-pick.js';
import { prepareUpload } from '../store/upload.js';
import { loadImage } from '../render/images.js';
import { FONTS } from '../render/fonts.js';
import { MAX_BRAND, MAX_LINE, MAX_PHOTOS, asWork, brandSrcs, newBrand, untouched } from '../core/brand.js';
import { INK } from '../core/color.js';
import { PALS } from '../logo/index.js';
import { designOf } from '../gallery/index.js';

/** 입힌 모습을 보여 줄 디자인 */
export const SHOWN = ['swiss-tips', 'jelly-title', 'paper-hill', 'cafe-new', 'brutal-window', 'studio-tease', 'space-orbit', 'market-plus', 'mono-away'];
const TYPES = 'image/jpeg,image/png,image/webp', named = b => !!b.name.trim();

/** 이름을 적지 않은 채 둔 새 브랜드. 없으면 null */
const draftOf = app => app.brand && !named(app.brand) && !app.brands.some(x => x.id === app.brand.id) ? app.brand : app.half;
/** 도구에서 찾은 것을 브랜드에 담는다. change: 바꿀 값, what: 담는 것의 이름(조사까지), start: 새 브랜드일 때만 함께 넣을 값, cancel(): 담지 않기로 했을 때 */
export function putInBrand(app, change, what, start = {}, cancel = () => {}) {
  const lost = b => app.notice(`‘${b.name.trim()}’에 담았지만 저장하지 못했습니다. 이 창을 닫으면 사라집니다.`);
  /** 새 브랜드로. 이름을 적지 않고 두었던 것이 있으면 거기에 잇는다 */
  const fresh = () => {
    const first = newBrand(app.now()), b = draftOf(app) ?? first, more = Object.fromEntries(Object.entries(start).filter(([k]) => b[k] === first[k])); // 이미 고른 것은 그대로
    app.half = null; app.brand = { ...b, ...more, ...change, logo: { ...b.logo, ...change.logo } }; const mine = app.brand; app.go('brand'); if (named(mine)) app.keepBrand(mine).catch(() => lost(mine));
  };
  const put = async b => {
    const next = { ...b, ...change, logo: { ...b.logo, ...change.logo } }, now = brandSrcs(next); if (app.brand?.id === b.id) app.brand = null;
    try { await app.keepBrand(next); } catch { lost(b); return; } app.notice(`‘${b.name.trim()}’에 ${what} 담았습니다.`); app.store.release([...brandSrcs(b)].filter(s => !now.has(s))).catch(() => {});
  };
  if (!app.brands.length) { fresh(); return; }
  openDialog(app.root, { title: '어느 브랜드에 담을까요?', cls: 'ask', build: close => [h('div', { class: 'acts4' }, app.brands.map(b => h('button', { type: 'button', class: 'btn w', onclick: () => { close(true); put(b); } }, b.name.trim())), h('button', { type: 'button', class: 'btn w', onclick: () => { close(true); fresh(); } }, '새 브랜드로')), h('div', { class: 'end' }, h('button', { type: 'button', class: 'btn w', onclick: () => close() }, '취소'))] }).result.then(put => { if (!put) cancel(); });
}
/** 디자인 벽 위에서 입힐 브랜드를 고르는 줄 */
export function wearBar(app, changed) {
  const box = h('div', { class: 'wear' }); let shown = '';
  function draw() {
    const now = JSON.stringify([app.wear?.id, app.brands.map(b => [b.id, b.name, b.a, b.b])]); if (now === shown) return; shown = now;
    if (!app.brands.length) { box.replaceChildren(h('button', { type: 'button', class: 'more', onclick: () => app.go('brand') }, '내 브랜드 입히기'), h('span', { class: 'hint' }, '이름과 색, 로고를 넣어 두면 디자인에 한 번에 입힐 수 있습니다.')); return; }
    const seg = choices([{ id: '', label: '입히지 않기' }, ...app.brands.map(b => ({ id: b.id, label: b.name.trim(), color: b.a }))], app.wear?.id ?? '', id => { app.remember({ wear: id || null }); shown = ''; draw(); changed(); }); seg.classList.add('row');
    box.replaceChildren(h('fieldset', {}, h('legend', {}, '내 브랜드 입히기'), seg));
  }
  draw(); return { el: box, draw };
}

const LOST = '저장하지 못했습니다. 지금은 쓸 수 있지만 이 창을 닫으면 사라집니다.';
export function brandView(app) {
  let gone = false, timer = 0, busy = 0, bad = false; const page = h('div', { class: 'page auto logo brand' }), say = h('p', { class: 'say', role: 'status' }), wall = h('div', { class: 'wall' });
  /** 지금 고치는 브랜드. 이름을 적기 전에는 저장하지 않는다 */
  let b = app.brand ?? app.brands.find(x => x.id === app.last.brand) ?? app.brands[0] ?? newBrand(app.now()); app.brand = b;
  /** 브랜드마다 한 번이라도 쓴 그림들. 저장하고 나면 뺀 것을 놓아 준다 */
  const seen = new Map(), note = x => { const s = seen.get(x.id) ?? new Set(); for (const src of brandSrcs(x)) s.add(src); seen.set(x.id, s); }; note(b);

  async function keep() {
    clearTimeout(timer); timer = 0; const mine = b, here = () => !gone && b.id === mine.id; app.remember({ brand: mine.id });
    if (!named(mine)) { if (!gone) say.textContent = '이름을 적으면 저장됩니다.'; return; }
    busy++;
    try {
      await app.keepBrand(mine); if (here() && b === mine) { bad = false; say.textContent = '저장했습니다.'; }
      const now = brandSrcs(b.id === mine.id ? b : app.brands.find(x => x.id === mine.id) ?? mine), drop = [...seen.get(mine.id) ?? []].filter(s => !now.has(s)); seen.set(mine.id, now); if (drop.length) app.store.release(drop).catch(() => {});
    } catch (e) { const text = e.code === 'full' ? '저장소가 가득 차서 저장하지 못했습니다. 쓰지 않는 작업을 완전히 지워 주세요.' : LOST; if (here()) { bad = true; say.textContent = text; } else app.notice(`‘${mine.name.trim()}’ 브랜드: ${text}`); } finally { busy--; }
  }
  /** 값을 바꾼다. 적는 동안에는 잠깐 모았다가 저장한다 */
  function set(change, wait = 0) { b = app.brand = { ...b, ...change }; note(b); clearTimeout(timer); timer = setTimeout(() => { keep(); drawWall(); }, wait); if (!wait) { clearTimeout(timer); timer = 0; keep(); drawWall(); } }
  const open = x => { if (timer) keep(); b = app.brand = x; note(x); bad = false; say.textContent = ''; draw(); };

  /** 고른 파일을 앱에 넣는다. 도중에 다른 브랜드로 옮겼으면 버린다 */
  async function upload(files, done) {
    if (!app.store) { app.notice('아직 연결하는 중입니다. 잠시 뒤에 다시 해 주세요.'); return; } const at = b.id; say.textContent = '그림을 넣는 중입니다.';
    for (const f of files) try { const p = await prepareUpload(f), src = await app.store.putImage(p); if (gone || b.id !== at) { app.store.release([src]).catch(() => {}); return; } done({ src, w: p.w, h: p.h }); } catch (e) { if (!gone) { say.textContent = ''; app.notice(FAILS[e.code] ?? e.message); } return; }
  }
  const pic = (src, w = 208, t = 208) => { const c = h('canvas', { width: w, height: t, 'aria-hidden': 'true' }); drawSrc(c, src, asWork(b), app.store).catch(() => {}); return c; };
  const pick = (text, multiple, done) => { const file = h('input', { type: 'file', accept: TYPES, multiple, onchange: () => { const list = [...file.files].slice(0, multiple ? MAX_PHOTOS - b.photos.length : 1); if (list.length < file.files.length) app.notice(`사진은 ${MAX_PHOTOS}장까지 넣을 수 있어 앞의 ${list.length}장만 넣습니다.`); file.value = ''; if (list.length) upload(list, done); } }); return h('label', { class: 'btn w up' }, file, h('span', {}, text)); };

  const logos = h('div', { class: 'lgs' }), photos = h('div', { class: 'phs' });
  function drawLogos() {
    logos.replaceChildren(...[['light', '밝은 바탕에 쓸 로고', '#FFFFFF'], ['dark', '어두운 바탕에 쓸 로고', '#14131F']].map(([key, label, bg]) => {
      const p = b.logo[key], c = p && h('canvas', { width: 300, height: 150, 'aria-hidden': 'true' }); if (p) drawLogo(c, p, bg);
      return h('div', { class: 'lg' }, h('span', {}, label), h('div', { class: 'paper', vars: { background: bg } }, c), h('div', { class: 'two' }, pick(p ? '바꾸기' : '올리기', false, got => { set({ logo: { ...b.logo, [key]: got } }); drawLogos(); }), p && h('button', { type: 'button', class: 'btn w', 'aria-label': label + ' 빼기', onclick: () => { set({ logo: { ...b.logo, [key]: null } }); drawLogos(); } }, '빼기')));
    }));
  }
  async function drawLogo(c, p, bg) { try { const im = await loadImage(p.src, app.store, true), x = c.getContext('2d'), k = Math.min(270 / im.w, 120 / im.h); x.fillStyle = bg; x.fillRect(0, 0, 300, 150); x.imageSmoothingQuality = 'high'; x.drawImage(im.bitmap, 150 - im.w * k / 2, 75 - im.h * k / 2, im.w * k, im.h * k); } catch { /* 지워진 그림은 빈 판으로 */ } }
  function drawPhotos() {
    const n = b.photos.length;
    photos.replaceChildren(...[n > 0 && h('div', { class: 'tiles' }, b.photos.map((src, i) => h('button', { type: 'button', class: 'tile', 'aria-label': `사진 ${i + 1} 빼기`, title: '누르면 뺍니다', onclick: () => { set({ photos: b.photos.filter(s => s !== src) }); drawPhotos(); } }, pic(src), h('i', { 'aria-hidden': 'true' }, '×')))),
      n < MAX_PHOTOS && pick(n ? '사진 더 넣기' : '사진 넣기', true, got => { if (b.photos.length >= MAX_PHOTOS) { app.store.release([got.src]).catch(() => {}); say.textContent = ''; return; } set({ photos: [...b.photos, got.src] }); drawPhotos(); })].filter(Boolean));
  }
  function drawWall() { const old = new Map([...wall.querySelectorAll('.open')].map(e => [e.dataset.id, e.querySelector('canvas')])); wall.replaceChildren(...SHOWN.map(id => designCard(app, designOf(id), null, { brand: b, old: old.get(id) }))); }

  const kinds = h('div', { class: 'whose' }), del = h('button', { type: 'button', class: 'more', onclick: remove }, '이 브랜드 지우기');
  function drawKinds() {
    const list = app.brands; del.hidden = !list.some(x => x.id === b.id); kinds.hidden = !list.length; if (!list.length) return;
    const seg = choices([...list.map(x => ({ id: x.id, label: x.id === b.id ? b.name.trim() || '이름 없음' : x.name.trim(), color: x.id === b.id ? b.a : x.a })), { id: '', label: '새 브랜드' }], list.some(x => x.id === b.id) ? b.id : '', id => { chose = true; const kept = draftOf(app); app.half = kept && !untouched(kept) ? kept : null; let to = app.brands.find(x => x.id === id); if (!to) { to = app.half ?? newBrand(app.now()); app.half = null; } open(to); }); seg.classList.add('row'); kinds.replaceChildren(seg);
  }
  async function remove() {
    if (!await app.ask({ title: '이 브랜드를 지울까요?', body: `"${b.name.trim()}" 브랜드를 지웁니다. 되돌릴 수 없습니다. 이 브랜드로 만든 작업은 그대로 남습니다.`, ok: '지우기', danger: true })) return;
    clearTimeout(timer); timer = 0; const old = b; del.disabled = true; try { await app.leaving?.done; await app.dropBrand(old); app.notice('브랜드를 지웠습니다.'); } catch { app.notice('지우지 못했습니다. 잠시 뒤에 다시 해 주세요.'); return; } finally { del.disabled = false; }
    if (!gone) open(app.brands[0] ?? newBrand(app.now()));
  }
  function draw() {
    const o = { name: b.name, line: b.line }, hue = { pal: PALS.findIndex(p => p[1] === b.a && p[2] === b.b), own: [b.a, b.b, INK] }; if (hue.pal >= 0) hue.own = null; else hue.pal = 0;
    const colors = wait => () => { const [a, c] = hue.own ?? PALS[hue.pal].slice(1, 3); set({ a, b: c }, wait); drawKinds(); }, face = (key, label) => { const s = h('select', { name: key, onchange: e => set({ [key]: e.target.value || null }) }, h('option', { value: '' }, '디자인 그대로'), FONTS.map(([id, n]) => h('option', { value: id }, n))); s.value = b[key] ?? ''; return h('label', { class: 'pickone' }, h('span', {}, label), s); };
    drawKinds(); drawLogos(); drawPhotos(); drawWall();
    page.replaceChildren(h('h1', {}, '내 브랜드'), toolTabs(app, 'brand'), kinds, h('div', { class: 'both' }, h('div', { class: 'side' },
      h('div', { class: 'fs one' }, textBox(o, 'name', '이름', MAX_BRAND, '달빛 상점', () => { set({ name: o.name }, 400); drawKinds(); }), textBox(o, 'line', '한 줄 소개 (없어도 됩니다)', MAX_LINE, '밤에만 여는 작은 가게', () => set({ line: o.line }, 400))),
      group('색', colorPicker(hue, { now: colors(0), soon: colors(240), done: () => {} }), h('button', { type: 'button', class: 'more', onclick: () => app.go('color') }, '색 조합에서 찾기')),
      group('글꼴', h('div', { class: 'fs' }, face('title', '제목'), face('body', '본문')), h('button', { type: 'button', class: 'more', onclick: () => app.go('font') }, '글꼴 짝에서 찾기')),
      group('로고', logos, h('button', { type: 'button', class: 'more', onclick: () => app.go('logo') }, '로고 만들기')),
      group('사진', photos, h('p', { class: 'hint' }, `작품 양식의 그림 자리에 들어갑니다. ${MAX_PHOTOS}장까지 넣을 수 있습니다.`)), say,
      del),
    h('div', {}, h('div', { class: 'got' }, h('p', { class: 'count' }, '이렇게 입혀집니다'), h('button', { type: 'button', class: 'btn', onclick: () => { if (!named(b)) { app.notice('이름을 먼저 적어 주세요.'); page.querySelector('[name=name]').focus(); return; } if (timer) keep(); app.remember({ wear: b.id }); app.go('make'); } }, '모든 디자인에 입혀 보기')), wall)));
    if (!named(b)) say.textContent = '이름을 적으면 저장됩니다.'; else if (app.lost(b.id)) { bad = true; say.textContent = LOST; }
  }
  let told = '', chose = false; // chose: '새 브랜드'를 직접 눌렀는지
  /** 다른 창에서 바뀌었거나 저장소가 막 연결됐을 때. 고치는 중인 것은 건드리지 않는다 */
  function update() {
    if (bad && !busy && !app.lost(b.id)) { bad = false; say.textContent = '저장했습니다.'; } // 다시 연결돼 저장됐을 때
    const now = JSON.stringify(app.brands); if (now === told) return; told = now; const mine = app.brands.find(x => x.id === b.id), typing = page.contains(document.activeElement) && document.activeElement.matches('input,select');
    if (timer || busy || app.lost(b.id) || typing) { drawKinds(); return; } if (!mine && untouched(b) && app.brands.length && !chose) { open(app.brands.find(x => x.id === app.last.brand) ?? app.brands[0]); return; }
    if (mine && JSON.stringify(mine) !== JSON.stringify(b)) open(mine); else drawKinds();
  }
  draw(); told = JSON.stringify(app.brands); app.store?.sweep().catch(() => {});
  return { el: page, update, get unsaved() { return !!timer || busy > 0 || app.lost(b.id) || !named(b) && !untouched(b); }, snapshot() { if (timer) keep(); return {}; }, leave() { if (timer) keep(); gone = true; if (!named(b)) return; app.brand = null; } };
}
