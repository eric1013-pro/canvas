// 머리띠의 계정 단추, 로그인 창, 계정 창
import { h } from '../ui/dom.js';
import { openDialog } from '../ui/dialog.js';
import { openMine } from './mine.js';

export const OFFLINE = '연결이 불안정합니다. 잠시 뒤에 다시 해 주세요.';
const WHY = { empty: '닉네임과 비밀번호를 모두 적어 주세요.', wrong: '닉네임이나 비밀번호가 맞지 않습니다.', not_member: 'DKO 회원 정보를 찾지 못했습니다. DKO에서 한 번 로그인한 뒤 다시 해 주세요.', network: OFFLINE };

/** 이름이 붙은 입력칸 */
export const field = (label, input) => h('label', { class: 'fd' }, h('span', { class: 'lb' }, label), input);

/** 로그인하면 회원, 그만두면 null */
export function openLogin(app, session) {
  let open = true;
  const box = openDialog(app.root, { title: 'DKO 로그인', cls: 'ask', build(close) {
    const nick = h('input', { type: 'text', autocomplete: 'username', autocapitalize: 'none', spellcheck: false }), pw = h('input', { type: 'password', autocomplete: 'current-password' });
    const say = h('p', { class: 'say', role: 'status' }), go = h('button', { type: 'submit', class: 'btn' }, '로그인'), form = h('form', { class: 'form', onsubmit: submit });
    let busy = false;
    async function submit(e) {
      e.preventDefault();
      if (busy) return;
      busy = go.disabled = true; say.textContent = '로그인하는 중입니다';
      try { const dko = await session.get(); if (!open) return; const me = await dko.login(nick.value, pw.value); if (open) close(me); else await dko.logout(); } catch (e) { say.textContent = e.code === 'banned' ? e.message : WHY[e.code] ?? OFFLINE; } finally { busy = go.disabled = false; }
    }
    form.append(h('p', { class: 'hint' }, 'DKO 크루만 로그인합니다. 로그인하지 않아도 만들고 저장할 수 있습니다.'), field('DKO 닉네임', nick), field('비밀번호', pw), say, h('p', { class: 'hint' }, '가입은 DKO에서 할 수 있습니다.'), h('div', { class: 'end' }, h('button', { type: 'button', class: 'btn w', onclick: () => close(null) }, '취소'), go));
    return form;
  } });
  box.result.then(() => { open = false; }); // 기다리는 동안 그만두면 로그인하지 않은 것으로
  return box.result;
}
async function openAccount(app, session) {
  const what = await openDialog(app.root, { title: session.me.nick || '크루', cls: 'ask', build: close => h('div', { class: 'stack' },
    h('button', { type: 'button', class: 'btn', onclick: () => close('mine') }, '내가 올린 글'),
    h('button', { type: 'button', class: 'btn w', onclick: () => close('out') }, '로그아웃'), h('p', { class: 'hint' }, 'DKO에서도 로그아웃됩니다'),
    h('button', { type: 'button', class: 'btn w', onclick: () => close(null) }, '닫기')) }).result;
  if (what === 'mine') openMine(app, session);
  if (what === 'out') (await session.get()).logout().catch(() => app.notice(OFFLINE));
}
export function accountButton(app, session) {
  const b = h('button', { type: 'button', class: 'btn w', onclick: () => session.me ? openAccount(app, session) : openLogin(app, session) }), show = me => { b.textContent = me ? me.nick || '크루' : 'DKO 로그인'; };
  session.watch(show); show(session.me);
  return b;
}
