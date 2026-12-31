// DKO와 맞닿는 곳은 이 파일뿐이다. DKO v46(2026-12-21)의 공개된 코드와 규칙에 맞췄다.
// DKO가 글이나 회원을 저장하는 모양을 바꾸면 여기를 고친다.
import { graphemes } from '../core/text.js';

const DATA = 'artifacts/dko-overwatch-crew/public/data/', LEFT = 'press.leftover', HELD = 'press.held', YEAR = 'public, max-age=31536000, immutable';
export const DKO_URL = 'https://eric1013-pro.github.io/DKO/';
const CHANNELS = [['free', '자유 수다'], ['clip', '하이라이트'], ['tips', '공략 · 팁'], ['meme', '짤 · 밈'], ['stock', '주식 토론방'], ['stairs', '계단 챌린지'], ['ideas', '기능 요청']];
const fail = (code, message = code, more = {}) => Object.assign(new Error(message), { code, ...more });

const clean = nick => (nick ?? '').normalize('NFC').trim().toLowerCase();
export function mailOf(nick) {
  let out = '', bits = 0, n = 0;
  for (const b of new TextEncoder().encode(clean(nick))) for (n = (n << 8 | b) & 0xffff, bits += 8; bits >= 5; bits -= 5) out += 'abcdefghijklmnopqrstuvwxyz234567'[n >>> bits - 5 & 31];
  if (bits) out += 'abcdefghijklmnopqrstuvwxyz234567'[n << 5 - bits & 31];
  return `u${out}@dko-crew.app`;
}
export const passOf = pw => `dko:${pw}:crew`;
/** 이용이 정지된 회원이면 DKO와 같은 안내 글 */
export function stopReason(me, now = Date.now()) {
  if (!me?.banned || (me.banUntil && me.banUntil <= now)) return null;
  return `이용 정지 · ${me.banUntil ? new Date(me.banUntil).toLocaleString('ko-KR') + '까지' : '영구'} · ${me.banWhy || '운영진에게 문의해 주세요.'}`;
}
/** channel은 channels 문서(없으면 undefined). 기본 채널은 문서가 없어도 쓸 수 있다. */
export const canPost = (channel, me) => !channel || !channel.deleted && (!channel.post || channel.post === 'all' || me.auth === 'admin' || channel.owner === me.id || !!channel.mods?.includes(me.id) || channel.post === 'subs' && !!me.subs?.[channel.id]);
export function listChannels(docs, me) {
  const all = new Map(CHANNELS.map(([id, name]) => [id, { id, name, can: true }]));
  for (const c of docs) if (c.deleted || c.kind) all.delete(c.id); else all.set(c.id, { id: c.id, name: c.n || all.get(c.id)?.name || '크루 채널', can: canPost(c, me) });
  return [...all.values()];
}
export const fileName = (uid, post, i) => `dko-overwatch-crew/press/${uid}/${post}-${i + 1}.jpg`;
const pathOf = url => { try { return decodeURIComponent(new URL(url).pathname.split('/o/')[1] ?? ''); } catch { return ''; } };
/** 글자 수로 자르되 이모지를 반으로 가르지 않는다 */
export function clip(text, n) { if (text.length <= n) return text; let out = ''; for (const g of graphemes(text)) { if (out.length + g.length > n) break; out += g; } return out; }

// --- THRE3RIC ID로 들어온 로그인의 표시. DKO와 함께 쓰므로 이름을 바꾸지 않는다
const BY = 'dko-t3id-in', OUT = 'dko-t3id-out', BYE = 'dko-t3id-bye';
const memo = new Map(); // 적을 수 없는 브라우저에서는 이 창을 연 동안만 기억한다
const mark = (keep, key, v) => { memo.delete(key); try { v === null ? (keep ?? localStorage).removeItem(key) : (keep ?? localStorage).setItem(key, v); } catch { if (v !== null) memo.set(key, v); } };
const peek = (keep, key) => { try { return memo.get(key) ?? (keep ?? localStorage).getItem(key); } catch { return null; } };
/** 이 브라우저의 DKO 로그인이 누구의 ID로 들어온 것인지. 예전 닉네임으로 들어왔으면 null */
export const cameBy = keep => peek(keep, BY);
/** DKO에서는 나갔지만 ID에서는 아직 못 나간 사람 */
export const owes = keep => peek(keep, BYE);
export const paid = keep => mark(keep, BYE, null);

/** fb: firebase.js의 connect()가 준 것. keep: 못 지운 그림과 결과를 모르는 글을 적어 두는 곳. wait: 답을 기다리는 시간. stall: 그림 하나가 나아가지 않을 때 포기하는 시간. guard(ID의 번호): 그 사람의 ID로 들어온 로그인을 지금 써도 되는지 */
export function makeDko(fb, { keep, wait = 20000, stall = 45000, guard = () => true } = {}) {
  const { U, D, S, auth, db, files } = fb, ears = new Set(), own = new Map();
  const ref = path => D.doc(db, DATA + path), get = async path => { const s = await D.getDoc(ref(path)); return s.exists() ? s.data() : null; };
  const soon = job => { let t; return Promise.race([job, new Promise((_, no) => { t = setTimeout(no, wait, fail('network')); })]).finally(() => clearTimeout(t)); };
  const online = async job => { try { return await soon(job); } catch (e) { throw e.code === 'permission-denied' ? fail('denied') : fail('network', 'network', { cause: e }); } };
  let raw = null, me = null, first; const ready = new Promise(r => { first = r; });

  // --- 적어 두는 것: 못 지운 그림과, 올라갔는지 모르는 글
  const list = key => { try { return JSON.parse((keep ?? localStorage).getItem(key)) ?? []; } catch { return []; } };
  const note = (key, rows) => { try { rows.length ? (keep ?? localStorage).setItem(key, JSON.stringify(rows)) : (keep ?? localStorage).removeItem(key); } catch { /* 적지 못하면 이 창을 연 동안만 기억한다 */ } };
  const without = (key, name, gone) => list(key).filter(r => !gone.includes(r[name]));
  /** 먼저 적고 지운다. 연결이 나쁘면 오래 기다리지 않고, 적어 둔 것은 다음에 로그인했을 때 지운다. */
  async function drop(paths, uid) {
    if (!paths.length) return;
    note(LEFT, [...without(LEFT, 'path', paths), ...paths.map(path => ({ uid, path }))]);
    const work = Promise.all(paths.map(path => S.deleteObject(S.ref(files, path)).then(() => true, e => e.code === 'storage/object-not-found'))).then(ok => note(LEFT, without(LEFT, 'path', paths.filter((_, i) => ok[i]))));
    await Promise.race([work, new Promise(r => setTimeout(r, 3000))]);
  }
  const sweep = uid => drop(list(LEFT).filter(r => r.uid === uid).map(r => r.path), uid);
  const hold = post => { own.set(post.id, post); note(HELD, [...without(HELD, 'id', [post.id]), post]); }, release = id => { own.delete(id); note(HELD, without(HELD, 'id', [id])); };
  const held = () => [...own.values(), ...list(HELD).filter(p => !own.has(p.id))], isMine = p => p.uid === auth.currentUser?.uid;
  /** 그림 하나를 올린다. 나아가지 않거나 그만두면 멈춘다. */
  const upload = (at, blob, signal) => new Promise((yes, no) => {
    const task = S.uploadBytesResumable(at, blob, { contentType: 'image/jpeg', cacheControl: YEAR }); let timer;
    const end = fn => v => { clearTimeout(timer); signal?.removeEventListener('abort', stop); fn(v); }, stop = () => { task.cancel(); end(no)(fail('network')); }, step = () => { clearTimeout(timer); timer = setTimeout(stop, stall); };
    signal?.addEventListener('abort', stop); step();
    task.on('state_changed', step, end(no), end(yes));
  });

  // --- 로그인. 로그인은 DKO와 함께 쓰므로 PRESS가 먼저 로그아웃시키지 않는다
  // raw: 이 브라우저에 로그인해 있는 회원. me: 그 가운데 지금 써도 되는 회원. ID로 들어온 로그인은 그 사람이 ID에서 나갔으면 남아 있어도 쓰지 않는다
  const usable = () => { const by = cameBy(keep); return !by || guard(by); }, mine = () => usable() ? auth.currentUser?.uid : null;
  const show = () => { const was = me?.id; me = raw && usable() ? raw : null; if (was !== me?.id) for (const fn of ears) fn(me); }, tell = next => { raw = next; show(); };
  const load = async uid => { const m = await get('members/' + uid); return m && { ...m, id: uid }; };
  U.onAuthStateChanged(auth, async user => {
    const m = user && await soon(load(user.uid)).catch(() => null);
    if (!user) tell(null); else if (auth.currentUser?.uid === user.uid) { if (m) { tell(m); sweep(user.uid); } else if (raw && raw.id !== user.uid) tell(null); }
    first();
  });

  let turn = Promise.resolve(), nth = 0, seat = null; // nth: 몇 번째 로그인인지. seat: 마지막으로 로그인한 회원의 번호
  /** 한 번에 하나씩 로그인한다. 그만둔 앞의 것이 늦게 끝나 뒤의 것을 덮지 않게 한다. 포기한 뒤에 들어가졌으면 바로 나온다. 그사이 같은 회원으로 다시 들어와 있으면 그대로 둔다 */
  async function sign(start) {
    const before = turn; let done, gave = false; turn = new Promise(r => { done = r; }); await before;
    try { const job = start(); job.then(() => gave && auth.currentUser?.uid !== seat && dko.logout()).catch(() => {}); await soon(job); if (!auth.currentUser) throw fail('changed'); } catch (e) { gave = true; throw e; } finally { done(); } // 그사이 나가졌으면 들어간 것이 아니다
  }
  /** DKO에서 나간다. 누구의 ID로 들어왔는지는 다 나간 뒤에 지운다: 먼저 지우면 그 사이 창이 닫혔을 때 남은 로그인이 예전 닉네임으로 들어온 것처럼 풀린다 */
  async function away() { await U.signOut(auth); if (!auth.currentUser) mark(keep, BY, null); seat = null; tell(null); } // 나가는 사이 들어온 것까지 함께 나가졌으면 그 표시도 지운다
  /** 방금 로그인한 회원. 정지되었거나 회원이 아니거나 회원 정보를 받지 못했거나 still()이 거짓이면 도로 나간다. 그사이 다른 회원이 들어와 있으면 건드리지 않는다 */
  async function arrive(still) {
    const uid = seat = auth.currentUser.uid, n = ++nth, out = async () => { if (n === nth && auth.currentUser?.uid === uid) await dko.logout(); }, m = await online(load(uid)).catch(async e => { if (still()) { await out().catch(() => {}); throw e; } }), stop = m && stopReason(m);
    if (!still() || auth.currentUser?.uid !== uid) { await out(); throw fail('changed'); }
    if (!m || stop) { await out(); throw m ? fail('banned', stop) : fail('not_member'); }
    return m;
  }

  /** 그 번호의 글이 아직 없을 때만 쓴다. 살아 있는 글이 있으면 true. 확인과 쓰기가 한 묶음이라, 늦게 도착해도 이미 있는 글을 덮지 못한다. */
  const make = (id, data) => soon(D.runTransaction(db, async t => { const s = await t.get(ref('cposts/' + id)); if (s.exists()) return !s.data().deleted; t.set(ref('cposts/' + id), data); return !data.deleted; }));
  /** 글이 정말 있는지 본다. 없으면 그 자리를 지운 글로 막아서, 늦게 도착한 글이 나중에 끼어들지 못하게 한다. */
  const landed = post => make(post.id, { ...post.data, imgs: [], deleted: true });
  const link = id => ({ id, url: `${DKO_URL}#/post/${id}` });

  const dko = {
    /** 남아 있던 로그인을 확인한 뒤에 끝난다 */
    ready,
    get me() { return me; },
    /** 누구의 THRE3RIC ID로 들어왔는지. 예전 닉네임으로 들어왔으면 null */
    get by() { return cameBy(keep); },
    /** guard의 답이 달라졌을 수 있을 때 다시 본다 */
    look: show,
    /** 올라갔는지 아직 모르는 내 글. 이것을 settle로 확인하기 전에는 새로 올리지 못한다. */
    get pending() { const p = held().find(isMine); return p ? { id: p.id, title: p.data.title } : null; },
    /** 로그인한 회원이 바뀔 때마다 fn(회원 또는 null) */
    watch(fn) { ears.add(fn); return () => ears.delete(fn); },
    /** 예전 닉네임으로. still(): 아직 로그인하려는지. 그만두었으면 들어가졌어도 나온다 */
    async login(nick, pw, still = () => true) {
      const key = clean(nick); if (!key || !pw) throw fail('empty');
      const of = (await online(get('accounts/' + encodeURIComponent(key))))?.of ?? key;
      try { await sign(() => { if (!still()) throw fail('changed'); return U.signInWithEmailAndPassword(auth, mailOf(of), passOf(pw)); }); } catch (e) { if (e.code === 'changed') throw e; throw fail(['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found', 'auth/invalid-login-credentials', 'auth/invalid-email'].includes(e.code) ? 'wrong' : 'network', 'login', { cause: e }); }
      mark(keep, BY, null); const m = await arrive(still); tell(m); return m;
    },
    /** ID의 증명으로 들어간다. uid: 그 ID의 번호. still(): 그 사람이 아직 ID에 로그인해 있는지. 이어진 회원이 없으면 new를 던지고, 있던 로그인은 그대로 둔다 */
    async enter(proof, uid, still = () => true) {
      let r; try { r = await soon(fb.call('t3idLogin', { proof })); } catch (cause) { throw fail(cause.code === 'functions/unauthenticated' ? 'proof' : 'network', 'enter', { cause }); }
      if (r?.st === 'banned') throw fail('banned', stopReason({ banned: true, banUntil: r.until, banWhy: r.why }, 0)); if (r?.st !== 'in') throw fail(r?.st === 'new' && r.late ? 'late' : r?.st === 'other-id' ? 'other' : ['new', 'off', 'admin', 'frozen', 'late'].includes(r?.st) ? r.st : 'ask'); // late: 이어진 회원이 없고 연동 기한도 지났다. frozen: 연동하지 않아 동결된 회원. other: 이 Google로 가입했던 회원이 다른 ID와 이어져 있다. 그 밖(gone, other-member)은 ask
      try { await sign(() => { if (!still()) throw fail('changed'); return U.signInWithCustomToken(auth, r.token); }); } catch (cause) { throw cause.code === 'changed' ? cause : fail('network', 'enter', { cause }); }
      for (const [key, v] of [[BY, uid], [OUT, null], [BYE, null]]) mark(keep, key, v);
      const m = await arrive(still); tell(m); return m;
    },
    logout: away,
    /** ID와 함께 나간다. 먼저 적어 두어서, ID에서 나가지 못하고 끊겨도 나중에 마저 나간다. 다 나갔으면 paid */
    async leave(uid) { mark(keep, OUT, '1'); mark(keep, BYE, uid); await away(); },
    async channels() { return listChannels((await online(D.getDocs(D.collection(db, DATA + 'channels')))).docs.map(d => ({ ...d.data(), id: d.id })), me ?? {}); },

    /** 그림을 모두 올린 다음에 글을 쓴다. 중간에 실패하면 글은 올라가지 않는다. as: 화면에 보이던 회원의 id. signal로 그만둘 수 있고, onWrite를 부른 뒤에는 그만둘 수 없다. */
    async post({ ch, title, body = '', files: blobs, as, signal, onStep = () => {}, onWrite = () => {} }) {
      const uid = mine(), t = clip((title ?? '').trim(), 80); if (!uid) throw fail('login'); if (!t) throw fail('title');
      const same = () => { if (signal?.aborted) throw fail('stopped'); if (mine() !== uid || as && as !== uid) throw fail('changed'); }; same();
      if (dko.pending) throw fail('unsure', 'unsure', { id: dko.pending.id });
      const m = await online(load(uid)), stop = m && stopReason(m); if (!m) throw fail('not_member'); if (stop) throw fail('banned', stop); // 정지된 회원은 채널을 읽을 수 없으므로 먼저 본다
      const c = await online(get('channels/' + ch)); if (!canPost(c && { ...c, id: ch }, m)) throw fail('channel');
      const id = crypto.randomUUID(), paths = [], imgs = [];
      try {
        for (const [i, blob] of blobs.entries()) {
          same(); onStep(i + 1, blobs.length); paths.push(fileName(uid, id, i));
          const at = S.ref(files, paths[i]); await upload(at, blob, signal); same(); imgs.push(await soon(S.getDownloadURL(at)));
        }
        same();
      } catch (e) { await drop(paths, uid); throw signal?.aborted ? fail('stopped') : e.code === 'changed' ? e : fail('send_failed', 'send_failed', { cause: e }); }
      const data = { ch, uid, nick: m.nick || '크루', title: t, body: clip(body.trim(), 3000), imgs, votes: {}, nc: 0, createdAt: Date.now() };
      hold({ id, uid, paths, data }); onWrite(); let up; // 여기서 창이 닫혀도 다음에 이 번호로 확인한다
      try { up = await make(id, data); } catch (e) {
        if (e.code === 'permission-denied') { release(id); await drop(paths, uid); throw fail('denied'); }
        if (!await dko.settle(id)) throw fail('send_failed', 'send_failed', { cause: e });
        return link(id);
      }
      release(id); if (up) return link(id);
      await drop(paths, uid); throw fail('send_failed');
    },
    /** 답을 못 받은 글이 정말 올라갔는지. 올라갔으면 주소, 아니면 그림을 지우고 null. 아직 모르면 unsure */
    async settle(id) {
      const post = held().find(p => p.id === id); if (!post) return null; if (!isMine(post)) throw fail('unsure', 'unsure', { id }); let up; // 다른 계정으로는 알 수 없다
      try { up = await landed(post); } catch (cause) { throw fail('unsure', 'unsure', { id, cause }); }
      release(id); if (up) return link(id);
      await drop(post.paths, post.uid); return null;
    },
    /** PRESS에서 올린 내 글. 새것부터 */
    async mine() {
      const uid = mine(); if (!uid) throw fail('login');
      const found = await online(D.getDocs(D.query(D.collection(db, DATA + 'cposts'), D.where('uid', '==', uid)))), own = `dko-overwatch-crew/press/${uid}/`;
      return found.docs.map(d => ({ ...d.data(), id: d.id })).filter(p => !p.deleted && p.imgs?.some(u => pathOf(u).startsWith(own))).sort((a, b) => b.createdAt - a.createdAt).map(({ id, title, createdAt, imgs }) => ({ ...link(id), title, createdAt, imgs }));
    },
    async remove({ id, imgs }) {
      const uid = mine(); if (!uid) throw fail('login'); const own = `dko-overwatch-crew/press/${uid}/`;
      await online(D.updateDoc(ref('cposts/' + id), { deleted: true })); await drop(imgs.map(pathOf).filter(p => p.startsWith(own)), uid);
    },
  };
  return dko;
}
