// DKO에 올리기: 장과 채널을 고르고, 제목과 본문을 적어 커뮤니티 글로 올린다.
import { h } from '../ui/dom.js';
import { openDialog } from '../ui/dialog.js';
import { pageThumbs } from '../ui/pages.js';
import { tplOf } from '../templates/index.js';
import { checkExport } from '../core/guard.js';
import { joinDko, field, OFFLINE } from './login.js';
import { postShots, shotCount, LIMIT } from './shots.js';
import { stopReason, clip } from './dko.js';
import { toDko } from './mine.js';

const NOT_SENT = '올리지 못했습니다. DKO에는 아무것도 올라가지 않았습니다.';
const WHY = { send_failed: NOT_SENT, network: OFFLINE, channel: '이 채널에는 글을 쓸 수 없습니다.', stopped: '그만두었습니다. DKO에는 아무것도 올라가지 않았습니다.', changed: 'DKO 계정이 바뀌어 멈췄습니다. 다시 올려 주세요.', denied: 'DKO가 글을 받지 않았습니다. DKO에서 다시 로그인한 뒤 올려 주세요.', login: 'DKO에 다시 로그인해 주세요.', title: '제목을 적어 주세요.', not_member: 'DKO 회원 정보를 찾지 못했습니다. DKO에서 한 번 로그인한 뒤 다시 해 주세요.', unsure: '올라갔는지 확인하지 못했습니다.',
  font_failed: '글꼴을 불러오지 못했습니다. 다시 시도해 주세요.', image_failed: '그림을 불러오지 못했습니다. 다시 시도해 주세요.', too_big: '이 기기에서는 그림을 만들 수 없습니다.' };

/** 그림의 제목을 글 제목으로: 한 줄, 80자 */
export function postTitle(doc) {
  const t = doc.pages[0].texts, one = v => (v ?? '').replace(/\s+/g, ' ').trim();
  return clip(one(t.title?.v) || one(t.shout?.v) || one(doc.workSnap.name), 80).trim();
}
/** 짧은 안내. more가 있으면 단추를 더한다 */
const tellBox = (app, title, text, more = () => []) => openDialog(app.root, { title, cls: 'ask', build: close => [h('p', {}, text), h('div', { class: 'end' }, h('button', { type: 'button', class: 'btn w', onclick: () => close(null) }, '닫기'), ...more(close))] }).result;
/** 지난번에 결과를 모른 채 끝난 글이 있으면 그것부터 확인한다. 새로 올려도 되면 true */
async function cleared(app, dko) {
  const was = dko.pending; if (!was) return true;
  let up; app.notice('지난번에 올리던 글을 확인하는 중입니다.');
  try { up = await dko.settle(was.id); } catch { await tellBox(app, '아직 올릴 수 없습니다', '지난번에 올리던 글이 올라갔는지 아직 확인하지 못했습니다. 연결을 확인하고 다시 해 주세요.'); return false; }
  return !up || await tellBox(app, '이미 올라가 있습니다', `지난번에 올리던 글이 DKO에 올라가 있습니다: ${was.title}`, close => [toDko(up.url, 'btn w'), h('button', { type: 'button', class: 'btn', onclick: () => close(true) }, '새로 올리기')]) === true;
}
let opening = false;
export async function openSend(app, doc, us) {
  const { session } = us, view = app.view, here = () => app.view === view; if (opening) return; opening = true; // 기다리는 동안 다른 화면으로 갔으면 창을 띄우지 않는다
  try {
    if (!session.me) app.notice('DKO에 연결하는 중입니다.');
    const dko = await session.get(), me = await joinDko(app, us, here); if (!me || !here()) return;
    const stop = stopReason(me); if (stop) { await tellBox(app, '지금은 올릴 수 없습니다', stop); return; }
    if (!await cleared(app, dko) || !here()) return;
    const channels = (await dko.channels()).filter(c => c.can); if (!here()) return; if (!channels.length) { app.notice(WHY.channel); return; }
    form(app, doc, dko, channels, session);
  } catch { app.notice(OFFLINE); } finally { opening = false; }
}
function form(app, doc, dko, channels, session) {
  const tpl = tplOf(doc), many = doc.pages.length > 1, picked = new Set(doc.pages.keys());
  let busy = false, open = true, unsure = null, tried = false, shots = null, stop = null, unwatch = () => {}; // stop: 올리는 동안 그만둘 수 있게 하는 것
  openDialog(app.root, { title: 'DKO에 올리기', cls: 'tall', hold: () => busy, build(close) {
    const pages = () => [...picked].sort((a, b) => a - b), body = h('textarea', { rows: 4, maxLength: 3000 }), title = h('input', { type: 'text', value: postTitle(doc), maxLength: 80, oninput: () => sync() });
    const to = h('select', { autofocus: !many }, channels.map(c => h('option', { value: c.id }, c.name))); if (channels.some(c => c.id === 'free')) to.value = 'free'; // 한 장이면 맨 앞이 로그아웃이라, 열자마자 Enter를 눌러도 나가지지 않게 채널에서 시작한다
    const agree = h('input', { type: 'checkbox', onchange: () => sync() }), what = h('b'), warn = h('div', { class: 'warn' }, what, h('label', {}, agree, '이대로 올리겠습니다')), note = h('div', { class: 'notes' }), over = h('p', { class: 'warnline' }, `한 번에 ${LIMIT.count}장까지 올릴 수 있습니다.`);
    const draw = () => pageThumbs(app, doc, { picked, onChange: () => { shots = null; sync(); } }), who = h('p', { class: 'hint' }), change = h('button', { type: 'button', class: 'oldway', onclick: async () => { try { await dko.logout(); } catch { say.textContent = OFFLINE; return; } close(); app.notice('로그아웃했습니다. DKO에 올리기를 다시 눌러 로그인해 주세요.'); } }, '다른 사람이면 로그아웃'), name = () => { change.hidden = !dko.me || !!dko.by; // 예전 닉네임으로 들어온 사람의 이름은 머리띠에 없어서, 함께 쓰는 기기에서 앞 사람인 줄 모를 수 있다
      who.textContent = dko.me ? `올리는 사람: ${dko.me.nick || '크루'}` : '로그인되어 있지 않습니다'; };
    let thumbs = draw(); name();
    const say = h('p', { class: 'say', role: 'status' }), go = h('button', { type: 'button', class: 'btn', onclick: () => unsure ? again() : send() }), no = h('button', { type: 'button', class: 'btn w', onclick: () => stop ? quit() : close() }, '취소');
    const all = h('fieldset', {}, h('div', {}, many && h('h3', {}, '어떤 장을 올릴까요?'), thumbs), over, h('div', { class: 'whoami' }, who, change), field('채널', to), field('제목', title), field('본문', body), note, warn);

    function sync() {
      const { notes } = checkExport({ doc, tpl, works: app.works, pages: pages(), brand: true }), names = why => notes.filter(n => n.why === why).map(n => many ? `${n.page + 1}번째 장 ${n.label}` : n.label).join(', '), sample = names('sample'), art = names('art');
      const key = sample; if (key !== what.dataset.key) { what.dataset.key = key; agree.checked = false; } // 남은 문구가 달라지면 다시 묻는다
      warn.hidden = !sample; what.textContent = sample && `예시 문구가 남아 있습니다: ${sample}`; note.hidden = !art; note.textContent = art && `임시 그림이 들어 있습니다: ${art}`;
      const n = shotCount(doc, pages()); over.hidden = n <= LIMIT.count; all.disabled = busy || !!unsure; no.disabled = busy && !stop; no.textContent = busy && !unsure ? '그만두기' : '취소';
      const fine = n > 0 && n <= LIMIT.count && !!title.value.trim() && (!sample || agree.checked);
      go.disabled = busy || !unsure && !fine; go.textContent = unsure ? '다시 확인' : tried ? '다시 올리기' : '올리기'; return fine;
    }
    /** 끝날 때까지 창을 막고, 결과를 말한다 */
    async function work(fn) {
      if (busy) return; busy = true; sync(); let message = '';
      try { const r = await fn(); if (r) { done(r); return; } message = NOT_SENT; } catch (e) { unsure = e.code === 'unsure' ? e.id : null; message = e.code === 'banned' ? e.message : WHY[e.code] ?? NOT_SENT; } finally { busy = false; stop = null; }
      tried = true; say.textContent = message; sync();
    }
    const quit = () => { no.disabled = true; say.textContent = '그만두는 중입니다'; stop.abort(); };
    const send = () => !busy && sync() && work(async () => {
      const { signal } = stop = new AbortController(), as = dko.me?.id; sync();
      shots ??= await postShots(doc, pages(), { works: app.works, store: app.store, alive: () => open && !signal.aborted, onStep: (n, total) => { say.textContent = `${n} / ${total}장 그리는 중`; } });
      return dko.post({ ch: to.value, title: title.value, body: body.value, files: shots, as, signal, onWrite: () => { stop = null; sync(); }, onStep: (n, total) => { say.textContent = `${n} / ${total}장 올리는 중`; } });
    });
    const again = () => work(async () => { say.textContent = '확인하는 중입니다'; const r = await dko.settle(unsure); unsure = null; return r; });
    function done({ url }) {
      app.sent = doc; app.view?.keep?.(); all.replaceWith(h('p', { class: 'big' }, 'DKO에 올렸습니다')); say.textContent = ''; go.replaceWith(toDko(url, 'btn')); no.disabled = false; no.textContent = '닫기';
    }
    unwatch = session.watch(me => { // 그림에는 닉네임이 들어 있으므로 다시 만든다
      shots = null; name(); const next = draw(); thumbs.replaceWith(next); thumbs = next;
      if (!busy && all.isConnected) say.textContent = me ? `DKO 계정이 바뀌었습니다: ${me.nick || '크루'}` : WHY.login;
    });
    sync();
    return [all, say, h('div', { class: 'end' }, no, go)];
  } }).result.then(() => { open = false; unwatch(); });
}
