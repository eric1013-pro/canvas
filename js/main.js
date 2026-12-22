// 앱의 틀: 위쪽 막대, 화면 이동, 저장소에서 온 작품 목록
import { h } from './ui/dom.js';
import { ask, toaster } from './ui/dialog.js';
import { makeView } from './ui/make.js';
import { editView } from './ui/edit.js';

const VIEWS = { make: makeView, edit: editView };
const MENU = [['make', '만들기'], ['library', '보관함'], ['works', '작품']];
/** 저장소가 없을 때 쓰는 작품 하나 */
const ALONE = [{ id: 'alone', name: '새 작품', kind: '', state: '', line: '', intro: '', features: [], cta: '', url: '', dark: '#1F75FF', bright: '#FFC92B', private: false, order: 1, images: { hero: null, cast: [], screens: [] } }];
const memo = {
  read() { try { return JSON.parse(localStorage.getItem('press.last')) ?? {}; } catch { return {}; } },
  write(v) { try { localStorage.setItem('press.last', JSON.stringify(v)); } catch { /* 기억하지 못해도 쓰는 데는 문제없다 */ } },
};

/**
 * storeOrPromise: 저장소, 또는 연결 중인 저장소. hot: 새 버전으로 다시 열리기 전의 상태
 * 크루용이 끼우는 것 — works, offline: 저장소가 없을 때의 작품과 안내 글. side(app): 머리띠에 넣을 것. share: { label, open(app, doc) } 편집 화면의 큰 단추
 */
export function startApp(root, storeOrPromise, { slow = 10000, now = () => new Date(), hot, works: own = ALONE, offline, side, share } = {}) {
  const nav = h('nav', { 'aria-label': '화면' }), bar = h('div', { class: 'bar' }), main = h('main', { tabIndex: -1 }), stops = [];
  let view = null, name = null, arg = null, alive = true;
  root.replaceChildren(h('header', { class: 'head' }, h('span', { class: 'wm', role: 'img', 'aria-label': 'THRE3RIC' }, 'THR', h('b', {}, 'E3'), 'RIC'), h('span', { class: 'nm' }, 'DESIGN'), nav, side && h('div', { class: 'side' }), bar), main);
  nav.append(...MENU.filter(([id]) => VIEWS[id]).map(([id, label]) => h('button', { type: 'button', 'data-id': id, onclick: () => app.go(id) }, label)));

  const app = {
    store: null, works: null, state: 'loading', last: memo.read(), now, notice: toaster(root),
    has: id => !!VIEWS[id],
    ask: o => ask(root, o), root, offline, share,
    /** 마지막으로 파일이나 글로 내보낸 작업. 이것은 버리고 나가도 묻지 않는다. */
    sent: null,
    remember(change) { app.last = { ...app.last, ...change }; memo.write(app.last); },
    /** 글꼴이나 로고를 못 불러와 화면을 그리지 못할 때 */
    trouble() {
      if (root.querySelector('.tell.font')) return;
      const box = h('div', { class: 'tell bad font', role: 'alert' }, h('p', {}, '글꼴을 불러오지 못해 그림을 그리지 못했습니다.'), h('button', { type: 'button', class: 'btn w', onclick: () => { box.remove(); show(name, arg); } }, '다시 시도'));
      main.prepend(box);
    },
    go(id, value = null) {
      arg = value;
      if (location.hash === '#' + id) show(id, arg); else location.hash = id;
    },
    stop() { alive = false; view?.leave?.(); stops.forEach(f => f()); removeEventListener('hashchange', follow); root.replaceChildren(); },
    get view() { return view; },
    /** 새 버전으로 다시 열릴 때 넘겨줄 지금의 상태 */
    snapshot: () => ({ ...view?.snapshot?.(), view: name }),
    /** 저장하지 못한 채 편집을 나왔을 때 */
    async rescue(state) {
      const lost = state.lost ? { title: '작업이 남지 않습니다', body: '방금 고친 작업은 저장되지 않아 나가면 사라집니다. 돌아가면 이어서 고칠 수 있습니다.' } : {};
      if (alive && await app.ask({ title: '저장하지 못했습니다', body: '방금 고친 작업이 저장되지 않았습니다. 돌아가면 이어서 고치고 다시 저장할 수 있습니다.', ok: '이어서 고치기', cancel: '버리고 나가기', ...lost })) app.go('edit', state);
    },
  };
  if (side) root.querySelector('.side').append(side(app));
  function show(id, value) {
    view?.leave?.();
    name = id;
    view = VIEWS[id](app, value);
    bar.replaceChildren(...(view.bar ?? []));
    main.replaceChildren(view.el);
    view.ready?.();
    for (const b of nav.children) b.setAttribute('aria-current', b.dataset.id === id || (id === 'edit' && b.dataset.id === 'make') ? 'page' : 'false');
    scrollTo(0, 0);
  }
  function follow() {
    const id = location.hash.slice(1), value = arg;
    arg = null;
    if (id === 'edit' && !value) { if (name !== 'edit') app.go('make'); return; } // 고치던 작업 없이 편집 주소만 열었을 때
    show(VIEWS[id] ? id : 'make', value);
  }
  addEventListener('hashchange', follow);
  if (hot?.view === 'edit' && hot.doc) app.go('edit', hot); else if (VIEWS[location.hash.slice(1)] && location.hash !== '#edit' && location.hash !== '#make') follow(); else app.go('make');

  const changed = state => { app.state = state; view?.update?.(); };
  const alone = () => { app.works ??= own; changed('offline'); };
  const late = setTimeout(() => { if (app.state === 'loading') changed('slow'); }, slow);
  stops.push(() => clearTimeout(late));
  Promise.resolve(storeOrPromise).then(store => {
    if (!alive) return;
    app.store = store;
    if (name === 'edit') { const keep = view.snapshot(); show('edit', keep); } // 저장소가 연결되기 전에 되살린 편집 화면
    if (!store.online) { alone(); return; }
    stops.push(store.watchWorks((works, { stale }) => { if (stale && !works.length) return; app.works = works; changed('ready'); }, alone));
  });
  return app;
}
