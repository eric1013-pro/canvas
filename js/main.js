// 앱의 틀: 위쪽 막대, 화면 이동, 저장소에서 온 작품 목록
import { h, figure, icon } from './ui/dom.js';
import { ask, toaster, closeDialogs } from './ui/dialog.js';
import { homeView } from './ui/home.js';
import { makeView } from './ui/make.js';
import { fillView } from './ui/fill.js';
import { autoView } from './ui/auto.js';
import { libraryView } from './ui/library.js';
import { TOOLS, toolsView } from './ui/tools.js';
import { logoView } from './ui/logo.js';
import { iconView } from './ui/icon.js';
import { colorView } from './ui/color.js';
import { fontView } from './ui/font.js';
import { brandView } from './ui/brand.js';
import { aboutView } from './ui/about.js';
import { editView } from './ui/edit.js';
import { openBlank } from './ui/blank.js';
import { ICON } from './ui/icons.js';
import { makeTheme } from './ui/theme.js';
import { openTheme } from './ui/skins.js';
import { LOGOS } from './render/logos.js';
import { asWork, brandSrcs, soundBrand } from './core/brand.js';
import { srcsOf } from './core/doc.js';

const VIEWS = { home: homeView, make: makeView, auto: autoView, fill: fillView, tools: toolsView, logo: logoView, icon: iconView, color: colorView, font: fontView, brand: brandView, library: libraryView, about: aboutView, edit: editView };
/** 화면, 이름, 휴대폰 아래쪽 메뉴의 아이콘 */
const MENU = [['home', '홈', ICON.home], ['make', '양식', ICON.grid], ['tools', '도구', ICON.tool], ['library', '보관함', ICON.box]];
const logo = kind => { const { w, h: t, parts } = LOGOS[kind]; return figure(w, t, parts.map(([, d]) => ['currentColor', d])); };
/** 테마 단추의 그림: 앞뒤 색이 다른 종이 */
const PAPER = [['currentColor', 'M2 4 4 2h9l9 9v9l-2 2H4l-2-2z'], ['var(--back)', 'M13 2v9h9z']];
/** 다른 메뉴에 드는 화면 */
const UNDER = { fill: 'make', auto: 'make', ...Object.fromEntries(TOOLS.map(([id]) => [id, 'tools'])) }, menuOf = id => UNDER[id] ?? id;
/** 저장소가 없을 때 쓰는 작품 하나 */
const ALONE = [{ id: 'alone', name: '새 작품', kind: '', state: '', line: '', intro: '', features: [], cta: '', url: '', dark: '#1F75FF', bright: '#FFC92B', private: false, order: 1, images: { hero: null, cast: [], screens: [] } }];
const memo = {
  read() { try { return JSON.parse(localStorage.getItem('press.last')) ?? {}; } catch { return {}; } },
  write(v) { try { localStorage.setItem('press.last', JSON.stringify(v)); } catch { /* 기억하지 못해도 쓰는 데는 문제없다 */ } },
};

/**
 * storeOrPromise: 저장소, 또는 연결 중인 저장소. hot: 새 버전으로 다시 열리기 전의 상태
 * views: 더하는 화면. 크루용이 끼우는 것 — works: 정해 둔 작품. offline: 저장소가 없을 때의 안내 글. side(app): 머리띠에 넣을 것. door(app): 첫 화면의 단추들 밑에 넣을 것. shelf(app): 보관함의 제목 옆에 넣을 것. share: { label, open(app, doc), lead() } 편집 화면의 단추. short: 좁은 화면에서 남길 label의 앞부분. lead가 거짓이면 저장이 큰 단추다. guide: 이용 안내에서 여는 곳마다 다른 부분. top: 화면 맨 위에 둘 안내. tidy: 연결하고 나서 안 쓰는 그림을 치우기까지
 */
export function startApp(root, storeOrPromise, { slow = 10000, now = () => new Date(), hot, works: given, offline, views = {}, side, door, shelf, share, guide, top, tidy = 5000, theme = makeTheme() } = {}) {
  const VIEW = { ...VIEWS, ...views };
  const nav = h('nav', { 'aria-label': '화면' }), bar = h('div', { class: 'bar' }), main = h('main', { tabIndex: -1 }), stops = [];
  const back = h('button', { type: 'button', class: 'back', onclick: () => app.go(from) }, icon('M15 5l-7 7 7 7'), '나가기'), home = h('button', { type: 'button', class: 'home', 'aria-label': 'CANVAS 홈', onclick: () => app.go('home') }, logo('studio'), h('span', { class: 'plate' }, logo('work')));
  const fresh = h('button', { type: 'button', class: 'btn new', 'aria-label': '빈 판 만들기', onclick: () => openBlank(app) }, icon(ICON.plus), h('span', {}, '빈 판', h('span', { class: 'long' }, ' 만들기')));
  const tint = h('button', { type: 'button', class: 'tint', 'aria-label': '테마 바꾸기', title: '테마 바꾸기', onclick: () => openTheme(app) }, figure(24, 24, PAPER));
  let from = VIEW[hot?.from] ? hot.from : 'home'; // 편집하기 전에 보던 화면
  let view = null, name = null, arg = null, alive = true, plain = null, saved = []; const loose = new Map(), stuck = new Set(); // plain: 작품만. saved: 저장된 브랜드. loose: 아직 저장되지 않은 브랜드, stuck: 그중 저장하지 못한 것
  for (const raw of hot?.loose ?? []) { const b = soundBrand(raw); if (b) { loose.set(b.id, b); stuck.add(b.id); } }
  root.replaceChildren(h('header', { class: 'head' }, home, back, nav, bar, tint, side && h('div', { class: 'side' })), ...[top].filter(Boolean), main);
  nav.append(...MENU.map(([id, label, d]) => h('button', { type: 'button', 'data-id': id, onclick: () => app.go(id) }, icon(d), label)));

  const app = {
    store: null, works: null, state: 'loading', last: memo.read(), now, notice: toaster(root),
    has: id => !!VIEW[id], theme,
    ask: o => ask(root, o), root, offline, share, guide,
    /** 마지막으로 파일이나 글로 내보낸 작업. 이것은 버리고 나가도 묻지 않는다. */
    sent: null,
    /** 막 나온 편집 화면의 저장: { id, done: 끝나면 저장됐는지 }. 다 끝나면 null */
    leaving: null,
    /** 내 브랜드 목록. works에는 작품 뒤에 작품처럼 바꾼 것이 이어진다 */
    brands: [],
    /** 디자인에 입히고 있는 브랜드. 없으면 null */
    get wear() { return app.brands.find(b => b.id === app.last.wear) ?? null; },
    /** 브랜드를 저장한다. 저장하지 못해도 이 창에서는 쓸 수 있고, 까닭을 던진다 */
    async keepBrand(b) {
      loose.set(b.id, b); gather();
      try { if (!app.store?.online) throw Object.assign(new Error('offline'), { code: 'offline' }); await app.store.saveBrand(b); } catch (e) { if (loose.has(b.id)) stuck.add(b.id); throw e; }
      if (loose.get(b.id) === b) { loose.delete(b.id); stuck.delete(b.id); saved = [...saved.filter(x => x.id !== b.id), b].sort((x, y) => x.created < y.created ? -1 : 1); gather(); }
    },
    /** 저장하지 못해 이 창에만 있는 브랜드인지 */
    lost: id => stuck.has(id),
    /** 고치고 있는 브랜드와, 이름을 적지 않은 채 두고 온 새 브랜드 */
    brand: hot?.brand ?? null, half: hot?.half ?? null,
    /** 이 창에만 있는 브랜드와 적다 만 브랜드, 로고와 아이콘 도구, 편집하고 있는 작업이 쓰는 그림. 지우면 안 된다 */
    held() { const last = memo.read(); return new Set([...[...app.brands, app.brand, app.half].filter(Boolean).flatMap(b => [...brandSrcs(b)]), ...[app.logo, app.icon, app.last.logo, app.last.icon, last.logo, last.icon].map(o => o?.mark?.src).filter(Boolean), ...(name === 'edit' && view?.doc ? srcsOf(view.doc) : [])]); },
    async dropBrand(b) { if (saved.some(x => x.id === b.id)) await app.store.purgeBrand(b); loose.delete(b.id); stuck.delete(b.id); saved = saved.filter(x => x.id !== b.id); gather(); },
    /** 한 줄로 만들기에서 적은 글과 고친 칸 */
    auto: hot?.auto ?? null,
    /** 홈의 칸에 적다 만 글 */
    draft: hot?.draft ?? '',
    remember(change) { app.last = { ...app.last, ...change }; memo.write(app.last); },
    /** 글꼴을 못 불러와 화면을 그리지 못할 때 */
    trouble() {
      if (root.querySelector('.tell.font')) return;
      const box = h('div', { class: 'tell bad font', role: 'alert' }, h('p', {}, '글꼴을 불러오지 못해 그림을 그리지 못했습니다.'), h('button', { type: 'button', class: 'btn w', onclick: () => { box.remove(); show(name, name === 'edit' ? view.snapshot() : arg); } }, '다시 시도'));
      main.prepend(box);
    },
    go(id, value = null) {
      if (location.hash === '#' + id) { arg = null; show(id, value); } else { arg = value; location.hash = id; }
    },
    stop() { alive = false; view?.leave?.(); stops.forEach(f => f()); removeEventListener('hashchange', follow); root.replaceChildren(); },
    get view() { return view; },
    /** 새 버전으로 다시 열릴 때 넘겨줄 지금의 상태 */
    snapshot: () => ({ ...view?.snapshot?.(), view: name, from, auto: app.auto, draft: app.draft, brand: app.brand, half: app.half, loose: [...loose.values()] }),
    /** 저장하지 못한 채 편집을 나왔을 때 */
    async rescue(state) {
      const lost = state.lost ? { title: '작업이 남지 않습니다', body: '방금 고친 작업은 저장되지 않아 나가면 사라집니다. 돌아가면 이어서 고칠 수 있습니다.' } : {};
      if (alive && await app.ask({ title: '저장하지 못했습니다', body: '방금 고친 작업이 저장되지 않았습니다. 돌아가면 이어서 고치고 다시 저장할 수 있습니다.', ok: '이어서 고치기', cancel: '버리고 나가기', stay: true, ...lost })) app.go('edit', state);
    },
  };
  if (side) root.querySelector('.side').append(side(app));
  app.shelf = shelf && (() => shelf(app));
  app.door = door?.(app); // 첫 화면을 다시 열 때마다 같은 것을 옮겨 붙인다
  function show(id, value) {
    const moved = name && name !== id;
    if (moved) closeDialogs(); // 창을 연 채 뒤로 갔을 때
    view?.leave?.();
    name = id;
    if (id !== 'edit') from = id;
    view = VIEW[id](app, value);
    bar.replaceChildren(...(view.bar ?? [fresh]));
    main.replaceChildren(view.el);
    root.toggleAttribute('data-full', !!view.full); // 휴대폰에서는 아래쪽 메뉴를 숨긴다
    view.ready?.();
    const tab = main.querySelector('.tabs [aria-pressed=true]'), row = tab?.parentNode; if (tab) row.scrollLeft += tab.getBoundingClientRect().right - row.getBoundingClientRect().right + 16 > 0 ? tab.getBoundingClientRect().left - row.getBoundingClientRect().left - 60 : 0; // 줄이 길면 지금 탭이 보이게
    for (const b of nav.children) b.setAttribute('aria-current', b.dataset.id === (id === 'edit' && view.doc.tpl !== 'free' ? 'make' : menuOf(id)) ? 'page' : 'false');
    for (const b of root.querySelectorAll('.side [data-id]')) b.setAttribute('aria-current', b.dataset.id === id ? 'page' : 'false');
    main.setAttribute('aria-label', view.label ?? MENU.find(m => m[0] === menuOf(id))?.[1] ?? '편집');
    if (moved) main.focus({ preventScroll: true }); // 누른 단추가 사라져도 키보드와 화면 낭독기가 새 화면에서 이어지게
    scrollTo(0, 0);
  }
  function follow() {
    const id = location.hash.slice(1), value = arg;
    arg = null;
    if (id === 'edit' && !value) { if (name !== 'edit') location.replace('#' + from); return; } // 뒤로 가기로 편집 주소에 왔을 때. 새로 쌓지 않고 바꿔야 뒤로 가기가 맴돌지 않는다
    show(VIEW[id] ? id : 'home', value);
  }
  addEventListener('hashchange', follow);
  addEventListener('storage', theme.follow); stops.push(() => removeEventListener('storage', theme.follow)); // 다른 탭에서 테마를 바꿨을 때
  if (hot?.view === 'edit' && hot.doc) app.go('edit', hot); else app.go([location.hash.slice(1), hot?.view].find(at => VIEW[at] && at !== 'edit') ?? 'home');

  const changed = state => { app.state = state; view?.update?.(); };
  function gather() { app.brands = [...saved.map(b => loose.get(b.id) ?? b), ...[...loose.values()].filter(b => !saved.some(s => s.id === b.id))]; if (plain) app.works = [...plain, ...app.brands.map(asWork)]; changed(app.state); }
  const setWorks = (list, state) => { plain = list; app.state = state; gather(); }, alone = () => setWorks(plain ?? given ?? ALONE, 'offline');
  /** 저장하지 못했던 브랜드를 다시 저장한다. 저장소나 인터넷이 돌아왔을 때 */
  const again = () => { for (const id of stuck) if (loose.has(id)) app.keepBrand(loose.get(id)).catch(() => {}); };
  addEventListener('online', again); stops.push(() => removeEventListener('online', again));
  const late = setTimeout(() => { if (app.state === 'loading') changed('slow'); }, slow);
  stops.push(() => clearTimeout(late));
  Promise.resolve(storeOrPromise).then(store => {
    if (!alive) return;
    app.store = store;
    if (!store.online) { alone(); return; }
    if (name === 'edit') { const keep = view.snapshot(); show('edit', keep); } // 저장소가 연결되기 전에 연 편집 화면
    const later = setTimeout(() => { store.tidy(app.held()).catch(() => {}); }, tidy); stops.push(() => clearTimeout(later)); // 첫 화면이 뜬 다음에
    stops.push(store.watchBrands(list => { saved = list; gather(); }, () => {})); again();
    if (given) { setWorks(given, 'ready'); return; }
    stops.push(store.watchWorks((works, { stale }) => { if (stale && !works.length) return; setWorks(works, 'ready'); }, alone));
  }, () => alive && alone());
  return app;
}
