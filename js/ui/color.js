// 색 조합: 색 하나나 사진에서 시작해 어울리는 다섯 색을 찾고, 글자가 읽히는지 함께 본다.
import { h, choices } from './dom.js';
import { openDialog } from './dialog.js';
import { toolTabs } from './tools.js';
import { NO_MARK, group, redraw } from './logo-pick.js';
import { putInBrand } from './brand.js';
import { MOODS, anyColor, colorsOf, hexIn, readable, schemes } from '../core/palette.js';
import { contrast, onColor } from '../core/color.js';
import { isColor } from '../core/layers.js';
import { PALS } from '../logo/index.js';

const START = { base: '#1F75FF', mood: 'asis', found: [] }, SIDE = 96;
export const PARTS = [['a', '주된 색'], ['b', '곁들이는 색'], ['ink', '글자'], ['bg', '바탕'], ['soft', '연한 바탕']];
const VERDICT = { good: '잘 읽힙니다', large: '큰 글자만', bad: '읽기 어렵습니다' };
function kept(v) { const o = { ...START, ...v }; if (!isColor(o.base)) o.base = START.base; if (!MOODS.some(m => m[0] === o.mood)) o.mood = 'asis'; o.found = Array.isArray(o.found) ? o.found.filter(isColor).slice(0, 6) : []; return o; }
/** 고른 사진의 색. 사진은 이 화면에서만 읽고 어디에도 남기지 않는다 */
async function readPhoto(file) {
  const im = await createImageBitmap(file), k = SIDE / Math.max(im.width, im.height, 1), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
  const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); im.close?.(); return colorsOf(x.getImageData(0, 0, c.width, c.height).data, 6);
}
/** 글을 복사한다. 안 되는 곳에서는 고른 글을 복사하는 옛 방법으로 */
export async function copy(app, text, what) {
  let done = false; try { await navigator.clipboard.writeText(text); done = true; } catch { /* 아래에서 다시 */ }
  if (!done) { const t = h('textarea', { value: text, readOnly: true, class: 'away' }), at = document.activeElement; (app.root.querySelector('dialog[open]') ?? app.root).append(t); t.select(); try { done = document.execCommand('copy'); } catch { /* 알려 준다 */ } t.remove(); at?.focus?.({ preventScroll: true }); }
  app.notice(done ? `${what} 복사했습니다.` : '복사하지 못했습니다. 색 번호를 길게 눌러 직접 복사해 주세요.');
}
/** 조합을 입힌 작은 본보기 */
const sample = p => h('span', { class: 'pv', 'aria-hidden': 'true', vars: { background: p.bg, color: p.ink } }, h('i', { class: 'ball', vars: { background: p.b } }), h('b', {}, '새로 열었습니다'), h('em', { vars: { background: p.soft } }, '밤에만 여는 작은 가게'), h('u', { vars: { background: p.a, color: onColor(p.a) } }, '둘러보기'));
const strip = p => h('span', { class: 'bars' }, PARTS.map(([k]) => h('i', { vars: { background: p[k] } })));

export function colorView(app) {
  const o = app.color = kept(app.color ?? app.last.color), again = redraw(app, 'color', o, draw), { now, soon } = again; let gone = false;
  const wall = h('div', { class: 'colors' }), found = h('div', { class: 'hues' }), own = h('input', { type: 'color', name: 'base', 'aria-label': '시작할 색 고르기', oninput: () => { o.base = own.value.toUpperCase(); sync(); soon(); } });
  const code = h('input', { type: 'text', name: 'code', 'aria-label': '색 번호', maxLength: 7, autocomplete: 'off', spellcheck: false, oninput: () => { const c = hexIn(code.value); code.setAttribute('aria-invalid', String(!c)); if (c) { o.base = c; sync(code); soon(); } }, onblur: () => sync() });
  const dot = (c, label) => h('button', { type: 'button', 'data-c': c, 'aria-label': `${label} ${c}에서 시작`, title: c, vars: { '--k': c }, onclick: () => { o.base = c; sync(); now(); } });
  const dots = h('div', { class: 'hues' }, PALS.map(([n, a]) => dot(a, n)));
  /** 고른 색을 칸마다 맞춘다. at: 지금 적고 있는 칸은 건드리지 않는다 */
  function sync(at) { own.value = o.base.toLowerCase(); if (at !== code) { code.value = o.base; code.setAttribute('aria-invalid', 'false'); } for (const b of el.querySelectorAll('.hues button')) b.setAttribute('aria-pressed', String(b.dataset.c === o.base)); }
  function drawFound() { found.replaceChildren(...o.found.map(c => dot(c, '사진의 색'))); found.hidden = !o.found.length; }
  const file = h('input', { type: 'file', accept: 'image/*', onchange: async () => {
    const f = file.files[0]; file.value = ''; if (!f) return;
    try { const list = await readPhoto(f); if (gone) return; if (!list.length) throw new Error('색 없음'); o.found = list; o.base = list[0]; drawFound(); sync(); now(); } catch { app.notice('이 사진에서 색을 읽지 못했습니다. 다른 사진으로 해 주세요.'); }
  } });
  function draw() {
    wall.replaceChildren(...schemes(o.base, o.mood).map(p => h('button', { type: 'button', class: 'pcard', 'data-id': p.id, 'aria-label': `${p.name}${p.dark ? ', 어두운 바탕' : ''} 조합 보기`, onclick: () => openPalette(app, p) }, sample(p), strip(p), h('span', { class: 'nm' }, p.name, h('small', {}, p.dark ? '어두운 바탕' : '밝은 바탕')))));
  }
  const el = h('div', { class: 'page auto logo color' }, h('h1', {}, '색 조합'), toolTabs(app, 'color'),
    h('div', { class: 'both' }, h('div', { class: 'side' }, group('시작할 색', h('div', { class: 'own2' }, own, code, h('button', { type: 'button', class: 'more', onclick: () => { o.base = anyColor(); sync(); now(); } }, '아무 색이나')), dots), group('사진에서 찾기', h('label', { class: 'btn w up' }, file, h('span', {}, '사진 고르기')), found, h('p', { class: 'hint' }, '사진은 색만 읽고 저장하지 않습니다.')), group('분위기', choices(MOODS.map(([id, label]) => ({ id, label })), o.mood, id => { o.mood = id; now(); }))), wall));
  drawFound(); sync(); draw();
  return { el, leave() { gone = true; again.leave(); } };
}

/** 조합 하나: 색 번호와, 함께 놓았을 때 읽히는지 */
function openPalette(app, p) {
  const pairs = [['글자를 바탕에', p.ink, p.bg], ['글자를 연한 바탕에', p.ink, p.soft], ['주된 색으로 쓴 글을 바탕에', p.a, p.bg], ['주된 색 위의 글', onColor(p.a), p.a], ['곁들이는 색 위의 글', onColor(p.b), p.b]];
  openDialog(app.root, { title: p.name, cls: 'look tall', build: close => [h('div', { class: 'lk' }, h('div', { class: 'stage pvs' }, sample(p)), h('div', { class: 'who' }, h('div', { class: 'opts' },
    h('ul', { class: 'codes' }, PARTS.map(([k, label]) => h('li', {}, h('i', { vars: { background: p[k] } }), h('span', {}, label), h('code', {}, p[k]), h('button', { type: 'button', class: 'more', 'aria-label': `${label} ${p[k]} 복사`, onclick: () => copy(app, p[k], p[k]) }, '복사')))),
    h('div', {}, h('h3', {}, '읽기 쉬운가요?'), h('ul', { class: 'reads' }, pairs.map(([label, ink, bg]) => { const v = readable(ink, bg); return h('li', { class: v }, h('span', { class: 'tx1', vars: { color: ink, background: bg } }, '가나다'), h('span', {}, label), h('b', {}, VERDICT[v]), h('small', {}, contrast(ink, bg).toFixed(1))); }))),
    h('div', { class: 'nexts' }, h('h3', {}, '이어서'), h('button', { type: 'button', class: 'btn w', onclick: () => { close(); const was = app.logo ?? app.last.logo; app.logo = null; app.remember({ logo: { name: '', mark: NO_MARK, ...was, own: [p.a, p.b, p.dark ? p.bg : p.ink], dark: p.dark } }); app.go('logo'); } }, '이 색으로 로고 만들기'), h('button', { type: 'button', class: 'btn w', onclick: () => { close(); putInBrand(app, { a: p.a, b: p.b }, '색을'); } }, '내 브랜드에 담기'))),
    h('div', { class: 'end' }, h('button', { type: 'button', class: 'btn w', onclick: () => close() }, '닫기'), h('button', { type: 'button', class: 'btn', onclick: () => copy(app, PARTS.map(([k, label]) => `${label} ${p[k]}`).join('\n'), '색 번호 다섯 개를') }, '색 번호 모두 복사'))))] });
}
