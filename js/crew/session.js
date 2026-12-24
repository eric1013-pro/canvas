// DKO 연결 하나를 앱 전체가 함께 쓴다. 로그인이 남아 있거나 사용자가 로그인하려 할 때만 연결한다.
export function createSession({ has, open }) {
  let dko = null, job = null;
  const ears = new Set(), tell = () => ears.forEach(fn => fn(dko?.me ?? null));
  const s = {
    get me() { return dko?.me ?? null; },
    get() {
      return job ??= (async () => { const d = await open(); await d.ready; dko = d; d.watch(tell); if (d.me) tell(); return d; })().catch(e => { job = null; throw e; });
    },
    /** 회원이 바뀔 때마다 fn(회원 또는 null) */
    watch(fn) { ears.add(fn); return () => ears.delete(fn); },
    /** 이 브라우저에 남아 있는 DKO 로그인을 이어 받는다 */
    async resume() { try { if (await has()) await s.get(); } catch { /* 로그인하지 않은 것으로 둔다 */ } },
  };
  return s;
}
