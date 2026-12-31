// 테마: 색종이의 앞뒤 색. 모양과 크기는 테마와 상관없이 같고 색만 바뀐다. 색은 css/theme.css에 있다
/** paper: 휴대폰의 위쪽 막대에 쓸 색 */
export const THEMES = [{ id: 'green', name: '초록', paper: '#0DA172' }, { id: 'pink', name: '분홍', paper: '#F0397A' }];
const KEY = 'canvas.theme', known = v => THEMES.some(t => t.id === v), sound = v => known(v) ? v : THEMES[0].id;

/** keep(): 고른 것을 적어 두는 곳. 쓸 수 없는 브라우저가 있어서 부를 때마다 확인한다 */
export function makeTheme({ doc = document, keep = () => localStorage } = {}) {
  let now; const ears = new Set(), paint = v => { now = sound(v); doc.documentElement.dataset.theme = now; const meta = doc.querySelector('meta[name=theme-color]'); if (meta) meta.content = THEMES.find(t => t.id === now).paper; for (const f of ears) if (f() === false) ears.delete(f); };
  try { paint(keep().getItem(KEY)); } catch { paint(null); }
  return {
    get now() { return now; },
    set(id) { if (!known(id)) return; paint(id); try { keep().setItem(KEY, id); } catch { /* 이 창에서만 바뀐다 */ } },
    /** 바뀔 때마다 부른다. false를 돌려주면 그만 부른다 */
    watch(f) { ears.add(f); },
    /** 다른 탭에서 바뀌었을 때의 storage 사건 */
    follow(e) { if (e.key === KEY || e.key === null) paint(e.newValue); },
  };
}
