// 글꼴 짝: 내 글을 적어 제목과 본문에 어울리는 글꼴 짝을 견주어 본다.
import { cell } from './icons.js';
import { h } from './dom.js';
import { openDialog } from './dialog.js';
import { toolTabs } from './tools.js';
import { NO_MARK, redraw } from './logo-pick.js';
import { newBoard } from './blank.js';
import { putInBrand } from './brand.js';
import { FAMILY, FONTS, loadFonts } from '../render/fonts.js';
import { textHeight } from '../render/layers.js';
import { makeLayer } from '../core/layers.js';
import { PAIRS } from '../logo/pairs.js';

const TITLE = '달빛 상점이 문을 엽니다', BODY = '골목 끝 작은 가게가 매일 저녁 7시에 불을 켭니다. 따뜻한 차 한 잔과 오래된 책이 기다립니다.', NAMES = Object.fromEntries(FONTS);
const kept = v => ({ title: String(v?.title ?? ''), body: String(v?.body ?? '') });
const say = o => ({ title: o.title.trim() || TITLE, body: o.body.trim() || BODY });
/** 글꼴을 입힌 글. 글꼴이 오기 전에는 자리만 잡아 둔다 */
function words(pair, o) {
  const t = say(o), style = (f, more) => ({ 'font-family': FAMILY[f.font], 'font-weight': f.weight, 'line-height': f.lh, 'letter-spacing': (f.track ?? 0) + 'em', ...more });
  const box = h('span', { class: 'pw wait' }, h('b', { vars: style(pair.title) }, t.title), h('span', { vars: style(pair.body) }, t.body));
  loadFonts([pair.title.font, pair.body.font]).then(() => box.classList.remove('wait'), () => { box.classList.remove('wait'); box.classList.add('off'); }); return box;
}
const twoNames = p => NAMES[p.title.font] === NAMES[p.body.font] ? NAMES[p.title.font] : `${NAMES[p.title.font]}, ${NAMES[p.body.font]}`;
/** 이 짝으로 시작하는 판 */
function boardOf(pair, o, now) {
  const size = { w: 1080, h: 1080 }, t = say(o), doc = newBoard(size, now, t.title.slice(0, 60)), put = (f, v, px, w) => { const l = makeLayer('text', size, { v, font: f.font, weight: f.weight, size: px, w, align: 'left', lh: f.lh, track: f.track ?? 0 }); l.h = textHeight(l); return l; };
  let big = 132, title = put(pair.title, t.title, big, 900); while (title.h > 460 && big > 48) title = put(pair.title, t.title, big *= .92, 900);
  let mid = 40, body = put(pair.body, t.body, mid, 900); while (title.h + body.h > 860 && mid > 20) body = put(pair.body, t.body, mid *= .94, 900);
  const top = (1080 - title.h - 44 - body.h) / 2; title.y = top + title.h / 2; body.y = top + title.h + 44 + body.h / 2; return { ...doc, pages: doc.pages.map(p => ({ ...p, layers: [title, body] })) };
}

export function fontView(app) {
  const o = app.font = kept(app.font ?? app.last.font), again = redraw(app, 'font', o, draw), wall = h('div', { class: 'pairs' });
  const field = (tag, name, label, maxLength, placeholder, more) => h('label', { class: 'pickone' }, h('span', {}, label), h(tag, { name, maxLength, placeholder, autocomplete: 'off', spellcheck: false, value: o[name], oninput: e => { o[name] = e.target.value; again.soon(); }, ...more }));
  function draw() {
    if (wall.firstChild) { const t = say(o); for (const b of wall.querySelectorAll('.pw')) { b.children[0].textContent = t.title; b.children[1].textContent = t.body; } return; }
    wall.append(...PAIRS.map(p => { const box = h('button', { type: 'button', class: 'pfont', 'data-id': p.id, 'aria-label': `${p.name} 짝 보기`, onclick: () => { again.flush(); openPair(app, p, o); } }, h('span', { class: 'pw wait' }, h('b', {}, say(o).title), h('span', {}, say(o).body)), h('span', { class: 'nm' }, p.name, h('small', {}, twoNames(p)))); eye.observe(box); return box; }));
  }
  /** 화면에 가까워진 짝의 글꼴만 받는다 */
  const eye = new IntersectionObserver(list => { for (const { target, isIntersecting } of list) if (isIntersecting) { eye.unobserve(target); target.firstChild.replaceWith(words(PAIRS.find(p => p.id === target.dataset.id), o)); } }, { rootMargin: '300px' });
  const el = h('div', { class: 'page auto logo font' }, h('h1', {}, '글꼴 짝'), toolTabs(app, 'font'), h('div', { class: 'both' }, h('div', { class: 'side' }, h('div', { class: 'fs one' }, field('input', 'title', '제목', 40, TITLE, { type: 'text' }), field('textarea', 'body', '본문', 200, BODY, { rows: 4 })), h('p', { class: 'hint' }, '모두 상업용으로도 쓸 수 있는 무료 글꼴입니다.')), wall));
  draw();
  return { el, leave() { eye.disconnect(); again.leave(); } };
}

function openPair(app, pair, o) {
  const dl = openDialog(app.root, { title: pair.name, cls: 'look tall', build: close => {
    const make = h('button', { type: 'button', class: 'btn xl go', autofocus: true, onclick: async () => { make.disabled = true; try { await loadFonts([pair.title.font, pair.body.font]); if (!dl.box.isConnected) return; close(); app.go('edit', { doc: boardOf(pair, o, app.now()) }); } catch { app.notice('글꼴을 불러오지 못했습니다. 잠시 뒤에 다시 눌러 주세요.'); make.disabled = false; } } }, '이 짝으로 만들기', cell('go'));
    return [h('div', { class: 'lk' }, h('div', { class: 'stage pws' }, words(pair, o)), h('div', { class: 'who' }, h('div', { class: 'opts' },
      h('dl', { class: 'uses1' }, h('dt', {}, '제목'), h('dd', {}, NAMES[pair.title.font]), h('dt', {}, '본문'), h('dd', {}, NAMES[pair.body.font]), h('dt', {}, '어울리는 곳'), h('dd', {}, pair.fit)),
      h('div', { class: 'nexts' }, h('h3', {}, '이어서'), h('button', { type: 'button', class: 'btn w', onclick: () => { close(); const was = app.logo ?? app.last.logo; app.logo = null; app.remember({ logo: { name: '', mark: NO_MARK, ...was, font: pair.title.font } }); app.go('logo'); } }, '제목 글꼴로 로고 만들기'), h('button', { type: 'button', class: 'btn w', onclick: () => { close(); putInBrand(app, { title: pair.title.font, body: pair.body.font }, '글꼴을'); } }, '내 브랜드에 담기'))),
      h('div', { class: 'end' }, h('button', { type: 'button', class: 'btn w', onclick: () => close() }, '닫기'), make)))];
  } });
}
