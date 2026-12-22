// 내가 PRESS에서 올린 글: 보고 지운다
import { h } from '../ui/dom.js';
import { openDialog } from '../ui/dialog.js';

export const toDko = (url, cls) => h('a', { class: cls, href: url, target: '_blank', rel: 'noopener' }, 'DKO에서 보기');
const day = ms => { const d = new Date(ms); return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`; };

export function openMine(app, session) {
  openDialog(app.root, { title: '내가 올린 글', cls: 'tall', build(close) {
    const list = h('ul', { class: 'mine' }), say = h('p', { class: 'say', role: 'status' }, '불러오는 중입니다'), empty = () => { say.textContent = list.children.length ? '' : '아직 올린 글이 없습니다.'; };
    const row = post => { // 글을 지우는 동안에는 단추를 막는다
      const gone = h('button', { type: 'button', class: 'btn w', onclick: remove }, '지우기'), li = h('li', {}, h('img', { src: post.imgs[0], alt: '', loading: 'lazy' }), h('div', {}, h('b', {}, post.title), h('span', { class: 'hint' }, day(post.createdAt)), h('div', { class: 'two' }, toDko(post.url, 'btn w'), gone)));
      async function remove() {
        if (!await app.ask({ title: '글 지우기', body: '이 글을 지울까요? DKO에서 글과 그림이 사라지고 되돌릴 수 없습니다.', ok: '지우기', danger: true })) return;
        gone.disabled = true; say.textContent = '지우는 중입니다';
        try { await (await session.get()).remove(post); li.remove(); empty(); } catch { say.textContent = '지우지 못했습니다. 잠시 뒤에 다시 해 주세요.'; } finally { gone.disabled = false; }
      }
      return li;
    };
    session.get().then(d => d.mine()).then(posts => { list.append(...posts.map(row)); empty(); }, () => { say.textContent = '불러오지 못했습니다. 잠시 뒤에 다시 해 주세요.'; });
    return [list, say, h('div', { class: 'end' }, h('button', { type: 'button', class: 'btn w', onclick: () => close() }, '닫기'))];
  } });
}
