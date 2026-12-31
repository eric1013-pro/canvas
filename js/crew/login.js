// 로그인하는 일: 예전 DKO 닉네임 창, THRE3RIC ID 단추, ID로 DKO에 들어가기
import { h } from '../ui/dom.js';
import { openDialog } from '../ui/dialog.js';
import { DKO_URL } from './dko.js';
import { idSpot } from './spot.js';

export const OFFLINE = '연결이 불안정합니다. 잠시 뒤에 다시 해 주세요.', LOADING = '불러오는 중입니다', LOST = 'THRE3RIC ID를 불러오지 못했습니다. 연결을 확인하고 다시 해 주세요.', ENTER = 'THRE3RIC ID로 로그인하기';
const WHY = { empty: '닉네임과 비밀번호를 모두 적어 주세요.', wrong: '닉네임이나 비밀번호가 맞지 않습니다.', not_member: 'DKO 회원 정보를 찾지 못했습니다. DKO에서 한 번 로그인한 뒤 다시 해 주세요.', network: OFFLINE };

/** 이름이 붙은 입력칸 */
export const field = (label, input) => h('label', { class: 'fd' }, h('span', { class: 'lb' }, label), input);
/** DKO로 가는 단추. 새 탭에서 연다. soft: 옆에 더 중요한 단추가 있을 때 */
export const goDko = (text, soft = false) => h('a', { class: soft ? 'btn w' : 'btn', href: DKO_URL, target: '_blank', rel: 'noopener' }, text);
/** 연동하고 얼마 동안만 남기는 작은 글 */
export const oldWay = onclick => h('button', { type: 'button', class: 'oldway', onclick }, '예전 DKO 아이디로 로그인');

/** 예전 DKO 닉네임으로. 로그인하면 회원, 그만두면 null */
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
      try { const dko = await session.get(); if (!open) return; close(await dko.login(nick.value, pw.value, () => open)); } catch (e) { say.textContent = e.code === 'banned' ? e.message : WHY[e.code] ?? OFFLINE; } finally { busy = go.disabled = false; }
    }
    form.append(h('p', { class: 'hint' }, 'DKO 크루만 로그인합니다. 로그인하지 않아도 만들고 저장할 수 있습니다.'), field('DKO 닉네임', nick), field('비밀번호', pw), say, h('p', { class: 'hint' }, '가입은 DKO에서 할 수 있습니다.'), h('div', { class: 'end' }, h('button', { type: 'button', class: 'btn w', onclick: () => close(null) }, '취소'), go));
    return form;
  } });
  box.result.then(() => { open = false; }); // 기다리는 동안 그만두면 로그인하지 않은 것으로
  return box.result;
}

/** ID의 창을 열기 전에 못다 한 로그아웃부터 한다. 하지 못했으면 열지 않는다: 앞 사람의 카드가 나온다. still(): 누른 사람이 아직 기다리는지. 이어서 열어도 되면 true */
export async function settle(app, link, still) {
  const slow = setTimeout(() => still() && app.notice(LOADING), 400);
  try { await link.finish(); return still(); } catch { if (still()) app.notice(OFFLINE); return false; } finally { clearTimeout(slow); }
}
/** ID의 창을 연다. 우리 창은 그 위를 덮으므로 먼저 닫아 둔다. 로그인하면 사람, 아니면 null */
async function openId(app, t3, link) {
  try { const me = await t3.open(); if (me) { link.fresh(); app.notice('로그인했습니다. 작업은 이 브라우저에만 남습니다.'); } return me; } catch { app.notice(OFFLINE); return null; }
}
/** ID로 로그인하고, 그 김에 DKO에도 들어간다. DKO가 아직 열지 않았거나 이어진 회원이 없으면 ID만. shut(): ID의 창이 닫히면 */
export async function enter(app, t3, link, shut) { const me = await openId(app, t3, link); shut(); if (me && await link.go() === 'in') app.notice('DKO에도 로그인했습니다. 작업은 이 브라우저에만 남습니다.'); }

/** 창 안의 ID 단추 { slot, stop }. 창을 열 때 파일을 받고, 누르면 onPress(t3). 받는 동안 눌렀으면 다 받은 뒤에 이어 간다. 받지 못하면 까닭을 보이고, 누르면 다시 받는다 */
function idSeat(id, onPress) {
  const say = h('p', { class: 'unseen', role: 'status' }), spot = idSpot(id, { label: ENTER, onPress: () => { if (t3) { onPress(t3); return; } want = true; if (!busy) load(); } }), slot = h('div', { class: 'stack' }, spot.el, say); let t3 = null, busy = false, off = false, want = false;
  const tell = (text, bad = false) => { say.className = bad ? 'say' : 'unseen'; say.textContent = text; };
  async function load() { busy = true; spot.say(LOADING); tell(LOADING); try { t3 = await id.get(); tell(''); if (want && !off) onPress(t3); } catch { want = false; if (!off) tell(LOST, true); } finally { busy = false; spot.say(''); } }
  load();
  return { slot, stop() { off = true; spot.stop(); } };
}

/** 이 ID로 DKO에 들어가지 못했을 때 보일 것. to: DKO로 가는 단추, again: 다시 시도, old: 예전 아이디 */
export const stand = link => ({
  new: { text: 'DKO 크루라면 DKO에서 한 번 연동해 주세요. 그러면 만든 그림을 여기서 바로 올릴 수 있습니다.', to: 'DKO에서 연동하기', old: true },
  late: { text: '연동하는 기한이 끝났습니다. 그때까지 연동하지 않은 DKO 아이디는 동결됐습니다. DKO에서 확인해 주세요.', to: 'DKO로 가기' }, frozen: { text: '기한 안에 연동하지 않아 이 DKO 계정은 동결됐습니다. DKO에서 새로 가입해 주세요.', to: 'DKO로 가기' },
  other: { text: '이 Google로 가입했던 DKO 회원은 다른 THRE3RIC ID와 연동돼 있습니다. 그 ID나 기존 아이디로 들어와 주세요.', old: true },
  banned: { text: link.why }, again: { text: 'THRE3RIC ID를 확인하지 못했습니다. 첫 화면 맨 위의 이름을 눌러 내 ID에서 로그아웃한 뒤 다시 로그인해 주세요.' }, lost: { text: OFFLINE, again: true, old: true },
})[link.st] ?? { text: '이 ID로는 DKO에 들어갈 수 없습니다. DKO에서 확인해 주세요.', to: 'DKO로 가기', old: true };
/** DKO에서 연동하고 돌아오면 달라진 것을 다시 보고, 들어가지 못하고 있었으면 조용히 다시 묻는다. 그만두는 함수를 돌려준다 */
export function onReturn(link, then = () => {}) {
  const back = () => { if (document.hidden) return; link.look(); if (link.stuck) link.go({ quiet: true }).then(then); };
  addEventListener('focus', back); document.addEventListener('visibilitychange', back);
  return () => { removeEventListener('focus', back); document.removeEventListener('visibilitychange', back); };
}

/** DKO 회원이 필요한데 로그인하지 않았을 때. what: { title, hint }. ID의 단추를 누르면 그 파일(t3), 예전 아이디면 old, 그만두면 null */
function askLogin(app, id, link, what) {
  let seat, unwatch; const { box, result } = openDialog(app.root, { title: what.title, cls: 'ask', build(close) {
    seat = idSeat(id, close); unwatch = id.watch(me => me && close('go')); // 받고 보니 이미 로그인해 있었거나 다른 탭에서 로그인했으면 그대로 이어 간다
    return h('div', { class: 'stack' }, h('p', { class: 'hint' }, what.hint), seat.slot, link.old && oldWay(() => close('old')), h('div', { class: 'end' }, h('button', { type: 'button', class: 'btn w', onclick: () => close(null) }, '취소')));
  } });
  box.querySelector('h2').tabIndex = -1; box.querySelector('h2').focus(); return result.finally(() => { seat.stop(); unwatch(); });
}
/** 로그인했지만 DKO에 들어가지 못했을 때. 다시 해 볼 것이면 go, 이미 다시 물어서 답이 달라졌으면 seen, 예전 아이디면 old, 그만두면 null */
function askStand(app, id, link, what) {
  const { text, to, again, old } = stand(link), was = link.st; let stop, unwatch;
  const { box, result } = openDialog(app.root, { title: what.title, cls: 'ask', build(close) {
    stop = onReturn(link, st => { if (st && st !== was) close('seen'); }); unwatch = id.watch(() => close('go')); // 다른 탭에서 사람이 바뀌었으면 앞 사람의 안내를 두지 않는다
    return h('div', { class: 'stack' }, h('p', { id: 'stand' }, text), to && goDko(to), old && link.old && oldWay(() => close('old')), h('div', { class: 'end' }, h('button', { type: 'button', class: 'btn w', onclick: () => close(null) }, '닫기'), again && h('button', { type: 'button', class: 'btn', onclick: () => close('go') }, '다시 시도')));
  } });
  box.setAttribute('aria-describedby', 'stand'); return result.finally(() => { stop(); unwatch(); });
}
const SEND = { title: 'DKO에 올리기', hint: 'DKO 크루만 올릴 수 있습니다. THRE3RIC ID로 로그인하면 이어서 올립니다.' };
/** DKO에서 일할 회원. what: 무엇을 하려는지. 이미 들어와 있으면 그대로이고, 아니면 들어오게 한다. 그만두면 null. here(): 누른 사람이 아직 그 화면에 있는지. 떠났으면 창을 띄우지 않고 그만둔다 */
export async function joinDko(app, { session, id, link }, here = () => true, what = SEND) {
  const dko = await session.get(); if (dko.me) return dko.me;
  /** 묻는 사이 사람이 바뀌었으면 새 사람으로 다시 묻는다 */
  const ask = async () => { let who; do { who = id.me?.uid; await link.go(); } while (id.me && id.me.uid !== who); };
  if (!id.me) await link.check(); if (id.me) await ask(); // 기다리는 사이 ID가 이어졌을 수도 있다
  while (!session.me) {
    if (!here()) return null;
    if (!link.one) return openLogin(app, session);
    const how = id.me ? await askStand(app, id, link, what) : await askLogin(app, id, link, what); if (!how) return null; if (how === 'old') return openLogin(app, session);
    if (how === 'seen') continue; if (how !== 'go' && !(await settle(app, link, here) && await openId(app, how, link))) return null;
    if (session.me) break; app.notice('DKO에 연결하는 중입니다.'); await ask();
  }
  return session.me;
}
