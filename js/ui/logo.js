// 로고 만들기: 이름과 심볼, 색을 고르면 24가지로 그려 보고, 고른 것을 투명 PNG나 SVG로 저장한다.
import { cell } from './icons.js';
import { makeWall } from './wall.js';
import { h, choices } from './dom.js';
import { openDialog } from './dialog.js';
import { carry, shot, thumb } from './thumb.js';
import { toolTabs } from './tools.js';
import { NO_MARK, colorPicker, group, markOf, palOf, redraw, soundPick, symbolPicker, textBox } from './logo-pick.js';
import { FAILS, cannotDraw, handOver } from './export.js';
import { FONTS } from '../render/fonts.js';
import { docOf } from '../gallery/make.js';
import { fileName } from '../core/sizes.js';
import { MAX_NAME, MAX_SUB, formsFor, logoDesign, logoValue } from '../logo/index.js';
import { logoBlob } from '../logo/save.js';
import { svgReady } from '../render/svg.js';
import { putInBrand } from './brand.js';

const SAMPLE = '달빛 상점';
/** 지난번에 적은 것. 이상한 값은 처음 값으로 */
function kept(v) {
  const o = soundPick({ name: '', sub: '', mark: NO_MARK, font: null, pal: 0, own: null, dark: false, ...v }); if (!FONTS.some(f => f[0] === o.font)) o.font = null;
  for (const k of ['name', 'sub']) o[k] = String(o[k] ?? ''); return o;
}
const valueOf = o => { const name = o.name.trim() || SAMPLE; return logoValue({ name, sub: o.sub, font: o.font, mark: markOf(o.mark, name) }); };
/** 로고 하나를 작업으로 */
export const logoDoc = (o, form, dark, now) => docOf(logoDesign(form, valueOf(o), palOf(o)), Number(dark), now, null, `${o.name.trim() || SAMPLE} 로고`);

export function logoView(app) {
  const o = app.logo ??= kept(app.last.logo), wall = makeWall(), hint = h('p', { class: 'hint' }), again = redraw(app, 'logo', o, draw), { now, soon } = again;
  const name = textBox(o, 'name', '이름', MAX_NAME, SAMPLE, soon);
  /** 벽을 다시 그린다. 새 그림이 나올 때까지 전 그림을 깔아 둔다 */
  function draw() {
    const old = new Map([...wall.querySelectorAll('.open')].map(b => [b.dataset.id, b.querySelector('canvas')]));
    hint.textContent = o.name.trim() ? '마음에 드는 것을 누르면 크게 보고 저장할 수 있습니다.' : '지금은 예시 이름입니다. 이름을 적으면 바로 바뀝니다.';
    wall.replaceChildren(...formsFor(valueOf(o)).map(form => {
      const d = logoDesign(form, valueOf(o), palOf(o)), c = carry(shot(d), old.get(form));
      thumb(c, () => logoDoc(o, form, o.dark, app.now()), 0, app).catch(() => {});
      return h('figure', { class: 'f', vars: { '--r': d.w / d.h } }, h('button', { type: 'button', class: 'open', 'data-id': form, 'aria-label': `${d.name} 로고 보기`, onclick: () => { if (!o.name.trim()) { app.notice('이름을 먼저 적어 주세요.'); name.querySelector('input').focus(); return; } again.flush(); openLogo(app, o, form); } }, h('span', { class: 'fc', vars: { '--r': d.w / d.h } }, c)), h('figcaption', {}, d.name));
    }));
  }
  const syms = symbolPicker(app, o, { kinds: ['shape', 'object', 'letter', 'photo', 'none'], chosen: () => valueOf(o).mark, now }), colors = colorPicker(o, { now, soon, done: syms.draw });
  const font = h('select', { name: 'font', onchange: e => { o.font = e.target.value || null; now(); } }, h('option', { value: '' }, '구성마다 어울리게'), FONTS.map(([id, label]) => h('option', { value: id }, label))); font.value = o.font ?? '';
  const paper = h('select', { name: 'dark', onchange: e => { o.dark = !!e.target.value; now(); } }, h('option', { value: '' }, '밝은 바탕'), h('option', { value: '1' }, '어두운 바탕')); paper.value = o.dark ? '1' : '';
  const el = h('div', { class: 'page auto logo' }, h('h1', {}, '로고 만들기'), toolTabs(app, 'logo'),
    h('div', { class: 'both' }, h('div', { class: 'side' }, h('div', { class: 'fs' }, name, textBox(o, 'sub', '작은 글 (없어도 됩니다)', MAX_SUB, '밤에만 여는 작은 가게', soon)), group('심볼', ...syms.nodes), group('색', colors), h('div', { class: 'fs' }, h('label', { class: 'pickone' }, h('span', {}, '글꼴'), font), h('label', { class: 'pickone' }, h('span', {}, '보기'), paper))), h('div', {}, hint, wall)));
  syms.draw(); draw();
  return { el, ready: syms.show, update: syms.update, leave() { syms.leave(); again.leave(); } };
}

/** 고른 로고를 크게 보고 저장한다 */
export function openLogo(app, o, form) {
  const v = valueOf(o), d = logoDesign(form, v, palOf(o)), photo = v.mark.kind === 'photo'; let dark = o.dark, how = 'clear', job, busy = false, turn = 0;
  const stage = h('div', { class: 'stage', role: 'group', 'aria-label': '미리 보기' }), say = h('p', { class: 'say', role: 'status' });
  const dl = openDialog(app.root, { title: d.name, cls: 'look tall', build: close => {
    const go = h('button', { type: 'button', class: 'btn xl go', autofocus: true, onclick: save }, '저장', cell('save')), edit = h('button', { type: 'button', class: 'btn w', onclick: async () => { try { const doc = await job; if (!dl.box.isConnected) return; close(); app.go('edit', { doc, dirty: true }); } catch { say.textContent = FAILS.font_failed; } } }, '더 고치기');
    async function save() {
      if (busy) return; if (!app.store) { say.textContent = '아직 연결하는 중입니다. 잠시 뒤에 다시 눌러 주세요.'; return; }
      busy = go.disabled = true; say.textContent = '그리는 중입니다'; let message = '';
      try {
        const doc = await job, blob = await logoBlob(doc, app.store, how); if (!dl.box.isConnected) return; // 기다리다 닫았으면 그만둔다
        const { result, name } = await handOver(app, fileName(v.name, '로고 ' + d.name, app.now(), null, how === 'svg' ? 'svg' : 'png'), blob);
        message = result === 'saved' ? '저장했습니다: ' + name : FAILS[result] ?? '';
      } catch (e) { message = e.code === 'missing' ? cannotDraw(e.missing) : FAILS[e.code] ?? FAILS.other; } finally { busy = go.disabled = false; }
      say.textContent = message;
    }
    /** 밝은 바탕용과 어두운 바탕용을 투명한 그림으로 만들어 브랜드에 담는다. 디자인 구석에 작게 놓이므로 작은 글은 뺀다 */
    const mine = h('button', { type: 'button', class: 'btn w', onclick: async () => {
      if (busy) return; if (!app.store) { say.textContent = '아직 연결하는 중입니다. 잠시 뒤에 다시 눌러 주세요.'; return; }
      busy = mine.disabled = true; say.textContent = '담는 중입니다'; const logo = {}, undo = () => app.store.release(Object.values(logo).map(p => p.src)).catch(() => {});
      try {
        for (const [key, night] of [['light', false], ['dark', true]]) { const blob = await logoBlob(await logoDoc({ ...o, sub: '' }, form, night, app.now()), app.store, 'clear', 1200), im = await createImageBitmap(blob), { width: w, height: t } = im; im.close(); logo[key] = { src: await app.store.putImage({ blob, w, h: t, alpha: true, name: v.name + ' 로고' }), w, h: t }; }
        if (!dl.box.isConnected) { undo(); return; } const [, a, b] = palOf(o); close(); putInBrand(app, { logo }, '로고를', { name: v.name, line: v.sub, a, b }, undo); if (v.sub && app.brand) app.notice('작게 놓여도 잘 보이게 로고의 작은 글은 빼고 담았습니다.');
      } catch (e) { undo(); say.textContent = FAILS[e.code] ?? '담지 못했습니다. 잠시 뒤에 다시 해 주세요.'; } finally { busy = mine.disabled = false; }
    } }, '내 브랜드에 담기');
    const icon = v.mark.kind !== 'none' && h('button', { type: 'button', class: 'btn w', onclick: () => { close(); app.icon = { name: o.name.trim(), init: '', mark: { ...NO_MARK, ...v.mark }, font: o.font, pal: o.pal, own: o.own, paint: 'fade', scale: 'm' }; app.go('icon'); } }, '이 심볼로 앱 아이콘 만들기');
    return [h('div', { class: 'lk' }, stage, h('div', { class: 'who' }, h('div', { class: 'opts' },
      h('div', {}, h('h3', {}, '어디에 놓을 로고인가요?'), choices([{ id: false, label: '밝은 바탕' }, { id: true, label: '어두운 바탕' }], dark, id => { dark = id; draw(); })),
      h('div', {}, h('h3', {}, '파일'), choices([{ id: 'clear', label: '투명 PNG' }, { id: 'full', label: '배경 있는 PNG' }, ...(photo || !svgReady() ? [] : [{ id: 'svg', label: 'SVG', small: '크게 늘려도 선명' }])], how, id => { how = id; say.textContent = ''; })),
      h('div', { class: 'nexts' }, h('h3', {}, '이어서'), icon, mine), say),
      h('div', { class: 'end' }, h('button', { type: 'button', class: 'btn w', onclick: () => close() }, '닫기'), edit, go)))];
  } });
  function draw() {
    const now = ++turn; say.textContent = ''; job = logoDoc(o, form, dark, app.now());
    job.then(doc => { if (now !== turn || !dl.box.isConnected) return; const c = carry(shot(d), stage.firstChild); c.classList.add('pg'); stage.replaceChildren(c); thumb(c, doc, 0, app).catch(() => {}); }, () => { if (now === turn) say.textContent = FAILS.font_failed; });
  }
  draw(); return dl;
}
