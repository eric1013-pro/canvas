// THRE3RIC ID 하나로 DKO까지. DKO의 스위치가 켜져 있을 때만 새로 들어가고, 꺼져 있으면 둘을 따로 쓴다.
// 함께 쓰는 기기에서 다음 사람이 앞 사람의 회원이 되지 않게: ID로 들어온 DKO 로그인은 그 사람이 ID에 있을 때만 쓰고, 나갈 때는 함께 나간다.
import { cameBy, owes, paid } from './dko.js';
import { idKeeps } from './id.js';

const KEEP = 'canvas.dko', CLOSED = { mode: 'off', until: 0 }, FRESH = 60000, fail = (code, cause) => Object.assign(new Error(code), { code, cause });
/** 들어가지 못한 까닭 → 화면의 상태. 여기 없는 것은 끊긴 것(lost)으로 본다 */
const AFTER = { new: 'new', late: 'late', frozen: 'frozen', other: 'other', off: 'off', banned: 'banned', proof: 'again', ask: 'ask', admin: 'ask', not_member: 'ask' };

/**
 * read(): 스위치 { mode, until }. keep: 표시와 지난번의 스위치를 적어 두는 곳(보통은 localStorage)
 * st: ''(아직 묻지 않음) going in new(이어진 회원 없음) late(이어진 회원 없고 기한이 지남) frozen(동결) other(다른 ID와 이어진 회원) banned ask(DKO에서 확인) again(ID에 다시 로그인) lost(끊김) off
 */
export function createLink({ id, session, read, keep }) {
  const box = () => keep ?? localStorage, ears = new Set(), tell = () => ears.forEach(fn => fn());
  const was = () => { try { return JSON.parse(box().getItem(KEEP)) ?? CLOSED; } catch { return CLOSED; } }, isOpen = () => sw.mode === 'link' || sw.mode === 'all';
  let sw = was(), asked = null, at = 0, st = '', why = '', job = null, who = null, leaving = Promise.resolve(), clearing = null, quitting = false;
  const say = (next, more = '') => { st = next; why = more; tell(); return next; }, here = uid => id.me ? id.me.uid === uid : idKeeps(uid, keep);
  function flip(next) {
    try { next.mode === 'off' ? box().removeItem(KEEP) : box().setItem(KEEP, JSON.stringify(next)); } catch { /* 기억하지 못하면 다음에도 꺼진 모습으로 시작한다 */ }
    const changed = next.mode !== sw.mode || next.until !== sw.until; sw = next; if (changed) tell();
  }
  /** 이 파일(got)의 ID에 앞 사람이 남아 있으면 내보낸다. 이미 나갔거나 다른 사람이면 적어 둔 것만 지운다. DKO가 누구인지 모르고 적었으면 *이고, 그러면 누구든 나간다 */
  async function clear(got) {
    const owed = owes(keep); if (!owed) return; const now = await id.uid(got); if (owes(keep) !== owed) return; // 묻는 사이 스스로 다시 로그인했다
    if (owed === '*' ? now !== null : now === undefined ? (got.me ? got.me.uid === owed : idKeeps(owed, keep)) : now === owed) await id.signOut(got); paid(keep);
  }
  async function enter(uid, quiet) {
    const still = () => id.me?.uid === uid;
    try {
      await leaving; await s.finish(); if (!still()) return ''; await s.check(); if (!still()) return ''; if (sw.mode === 'off') return say('off');
      const dko = await session.get(); if (!still()) return ''; if (dko.me && dko.by === uid) return say('in');
      if (!quiet) say('going');
      const proof = await id.proof().catch(e => { throw fail(/expired|disabled|not-found/.test(e?.code) ? 'proof' : 'network', e); }); if (!still()) return ''; if (!proof) throw fail('proof');
      await dko.enter(proof, uid, still); return say('in');
    } catch (e) {
      if (!still()) return '';
      if (e.code === 'off' && isOpen()) flip(CLOSED);
      return say(AFTER[e.code] ?? 'lost', e.code === 'banned' ? e.message : '');
    }
  }
  const s = {
    get st() { return st; },
    /** 이용 정지 안내 */
    get why() { return why; },
    /** DKO에서 무엇을 해야 풀리는 상태인지. 그러면 돌아왔을 때 다시 묻는다 */
    get stuck() { return ['new', 'late', 'frozen', 'other', 'ask'].includes(st); },
    /** 지금의 DKO 로그인이 ID로 들어온 것인지. 그러면 나갈 때도 함께 나간다 */
    get linked() { return !!session.me && !!session.by; },
    /** 로그인이 하나로 합쳐진 모습으로 보일지 */
    get one() { return isOpen() || s.linked; },
    /** 예전 DKO 아이디로도 들어올 수 있는지 */
    get old() { return !sw.until || Date.now() < sw.until; },
    watch(fn) { ears.add(fn); return () => ears.delete(fn); },
    /** 스위치를 읽는다. 방금 읽었으면 다시 읽지 않는다. 끊겨서 못 읽었으면 알던 대로 두고 다음에 바로 다시 읽는다 */
    check() { if (!asked || Date.now() - at > FRESH) { at = Date.now(); const mine = asked = read().then(flip, () => { if (asked === mine) asked = null; }); } return asked; },
    /** 로그인한 ID로 DKO에 들어간다. 끝난 상태를 돌려준다. quiet: 묻는 동안 화면을 바꾸지 않는다 */
    go({ quiet = false } = {}) { const me = id.me; if (!me) return Promise.resolve(''); if (!job || who !== me.uid) { who = me.uid; const mine = job = enter(who, quiet).finally(() => { if (job === mine) job = null; }); } return job; },
    /** 페이지를 열었거나 끊겼던 연결이 돌아왔을 때 남은 로그인을 이어 받는다. 못다 한 로그아웃이 있으면 그것도 마저 한다. ID 쪽이 끝나는 때를 돌려준다 */
    resume() { const back = id.resume(); Promise.all([back, session.resume()]).then(() => s.finish()).catch(() => {}).then(() => { if (id.me || session.me) s.check(); }); return back; },
    /** 다른 탭이나 DKO에서 로그인이 달라졌을 수 있을 때 다시 본다 */
    look() { session.look(); tell(); },
    /** 함께 나간다: DKO 먼저, ID 나중. DKO에서만 나갔으면 half를 던지고, 적어 둔 것으로 나중에 마저 나간다. DKO에 연결하지 못했으면 ID에서만 나간다. 그래도 그 회원은 다시 쓰이지 않는다 */
    async leave() {
      const uid = cameBy(keep), dko = uid && await session.get().catch(() => null); if (dko) await dko.leave(uid);
      quitting = true; try { await id.get(); if (quitting !== 'done') await id.signOut(); } catch (cause) { throw dko ? fail('half', cause) : cause; } finally { quitting = false; }
      paid(keep);
    },
    /** 못다 한 로그아웃을 마저 한다. 끝내지 못하면 던진다. 여러 곳에서 함께 불러도 한 번만 나간다 */
    async finish() { if (!owes(keep)) return; const got = await id.get(); await (clearing ??= clear(got).finally(() => { clearing = null; })); },
    /** 스스로 다시 로그인했으니 못다 한 로그아웃은 없던 일로 한다 */
    fresh() { paid(keep); },
  };
  session.guard = here; id.first = async got => { if (!quitting) { await clear(got); return; } await id.signOut(got); quitting = 'done'; }; // ID 파일을 처음 받았을 때는 앞 사람의 이름이 보이기 전에. 나가느라 받았으면 여기서 나간다: 못 나가면 받지 못한 것으로 두어 이름을 알리지 않는다
  id.watch((me, old) => {
    if (me?.uid !== who) { who = null; if (st) say(''); }
    session.look(); const by = cameBy(keep);
    if (by && (me ? me.uid !== by : old === by)) leaving = leaving.then(() => session.get()).then(d => d.by === by && d.logout()).catch(() => {}); // 못 나가도 here가 거짓이라 쓰이지 않는다
  });
  session.watch(tell);
  return s;
}
