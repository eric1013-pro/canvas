// DKO에 올린 글: CANVAS에서 올린 것을 보고 지운다. DKO에 누구로 들어와 있는지, 어떻게 나가는지도 여기서 보인다
import { h } from '../ui/dom.js';
import { openDialog } from '../ui/dialog.js';
import { joinDko, goDko, onReturn, OFFLINE } from './login.js';

export const toDko = (url, cls, more = {}) => h('a', { class: cls, href: url, target: '_blank', rel: 'noopener', ...more }, 'DKO에서 보기');
const TITLE = 'DKO에 올린 글', HALF = 'DKO에서는 로그아웃했습니다. THRE3RIC ID에서는 연결되는 대로 마저 로그아웃합니다.', day = ms => { const d = new Date(ms); return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`; };

let opening = false;
/** 보관함의 단추. 로그인하지 않았으면 로그인부터 한다 */
export function postsButton(app, us) {
  async function press() {
    const view = app.view, here = () => app.view === view; if (opening) return; opening = true;
    try { if (!us.session.me) app.notice('DKO에 연결하는 중입니다.'); if (await joinDko(app, us, here, { title: TITLE, hint: 'DKO 크루가 CANVAS에서 올린 글입니다. THRE3RIC ID로 로그인하면 이어서 보여 드립니다.' }) && here()) openPosts(app, us); } catch { app.notice(OFFLINE); } finally { opening = false; }
  }
  return h('button', { type: 'button', class: 'btn w', onclick: press }, TITLE);
}
function openPosts(app, { session, id, link }) {
  const stops = [], { result } = openDialog(app.root, { title: TITLE, cls: 'tall', build(close) {
    const list = h('ul', { class: 'mine' }), say = h('p', { class: 'say', role: 'status' }), who = h('div', { class: 'acct' }), empty = () => { say.textContent = list.children.length ? '' : '아직 올린 글이 없습니다.'; }; let of = null, nth = 0, drawn = '';
    const shut = h('button', { type: 'button', class: 'btn w', onclick: () => close() }, '닫기');
    const row = post => { // 글을 지우는 동안에는 단추를 막는다
      const by = of, gone = h('button', { type: 'button', class: 'btn w', 'aria-label': post.title + ' 지우기', onclick: remove }, '지우기'), li = h('li', {}, h('img', { src: post.imgs[0], alt: '', loading: 'lazy' }), h('div', {}, h('b', {}, post.title), h('span', { class: 'hint' }, day(post.createdAt)), h('div', { class: 'two' }, toDko(post.url, 'btn w', { 'aria-label': post.title + ' DKO에서 보기' }), gone)));
      async function remove() {
        if (!await app.ask({ title: '글 지우기', body: '이 글을 지울까요? DKO에서 글과 그림이 사라지고 되돌릴 수 없습니다.', ok: '지우기', danger: true }) || session.me?.id !== by) return; // 묻는 사이 사람이 바뀌었으면 그만둔다
        gone.disabled = true; say.textContent = '지우는 중입니다';
        try { await (await session.get()).remove(post); const next = li.nextElementSibling ?? li.previousElementSibling, at = document.activeElement; li.remove(); empty(); if (!at || at === document.body || li.contains(at)) (next?.querySelector('button') ?? shut).focus(); } catch { say.textContent = '지우지 못했습니다. 잠시 뒤에 다시 해 주세요.'; } finally { gone.disabled = false; }
      }
      return li;
    };
    /** 회원이 바뀌면 그 사람의 글로 다시 읽는다 */
    function load(uid) {
      of = uid; const n = ++nth; list.replaceChildren(); say.textContent = '불러오는 중입니다';
      session.get().then(d => d.mine()).then(posts => { if (n !== nth) return; list.append(...posts.map(row)); empty(); }, () => { if (n === nth) say.textContent = '불러오지 못했습니다. 잠시 뒤에 다시 해 주세요.'; });
    }
    const out = job => { close(); job().then(() => app.notice('로그아웃했습니다.'), e => app.notice(e.code === 'half' ? HALF : OFFLINE)); };
    function draw() {
      const me = session.me; if (!me) { close(); return; } if (of !== me.id) load(me.id);
      const { one, linked, old } = link, here = linked && !!id.me, key = JSON.stringify([me.id, me.nick, one, linked, here, old]); if (key === drawn) return; drawn = key; const had = who.contains(document.activeElement);
      who.replaceChildren(...[h('p', { class: 'acct-who' }, h('b', {}, me.nick || '크루'), h('span', {}, linked ? 'THRE3RIC ID로 로그인함' : one ? '예전 DKO 아이디로 로그인함' : 'DKO에 로그인함')),
        !here && h('div', { class: 'two' }, h('button', { type: 'button', class: 'btn w', onclick: () => out(linked ? link.leave : async () => (await session.get()).logout()) }, linked ? '로그아웃' : 'DKO 로그아웃'), one && !linked && old && goDko('DKO에서 연동하기', true)),
        h('p', { class: 'hint' }, here ? '로그아웃은 내 ID에서 합니다. DKO에서도 함께 나갑니다.' : linked ? '로그아웃하면 이 브라우저의 DKO와 다른 THRE3RIC 작품에서도 로그아웃됩니다.' : one && old ? 'DKO에서 연동하면 THRE3RIC ID 하나로 로그인합니다.' : '로그아웃하면 DKO에서도 로그아웃됩니다.')].filter(Boolean));
      if (had) { const head = who.closest('dialog').querySelector('h2'); head.tabIndex = -1; head.focus(); } // 누른 것이 없어져도 키보드의 자리가 창 안에 남게
    }
    queueMicrotask(draw); stops.push(session.watch(draw), link.watch(draw), id.watch(draw), onReturn(link)); link.check(); // 창이 열린 동안 DKO에서 연동하거나 나갈 수 있다
    return [who, list, say, h('div', { class: 'end' }, shut)];
  } });
  result.then(() => stops.forEach(f => f()));
}
