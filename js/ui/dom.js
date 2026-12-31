/** 요소 하나를 만든다. 글은 늘 글로만 들어간다(마크업으로 읽지 않는다). */
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'vars') for (const name in v) el.style.setProperty(name, v[name]);
    else if (k.includes('-') || k === 'role' || k === 'for' || k === 'accept') el.setAttribute(k, v);
    else if (k === 'class') el.className = v;
    else el[k] = v;
  }
  el.append(...kids.flat(Infinity).filter(k => k !== null && k !== undefined && k !== false));
  return el;
}

/** 앱 밖의 것이 받은 키인지: 앱 위에 뜬 THRE3RIC ID의 창처럼. 그 창은 떠 있는 동안 앱을 잠근다(inert). 아무것도 고르지 않았을 때는 body가 받는다 */
export const outside = (root, e) => { const t = e.target; return root.inert || t?.nodeType === 1 && t !== document.body && t !== document.documentElement && !root.contains(t); };

/** 여럿 중 하나를 고르는 단추 줄 */
export function choices(items, chosen, onPick) {
  const box = h('div', { class: 'seg' });
  const mark = id => [...box.children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === String(id))));
  box.append(...items.map(({ id, label, color, small }) => h('button', { type: 'button', 'data-id': String(id), onclick: () => { mark(id); onPick(id); } },
    color && h('i', { vars: { '--k': color } }), label, small && h('small', {}, small))));
  mark(chosen);
  return box;
}

const NS = 'http://www.w3.org/2000/svg', make = (tag, attrs) => { const el = document.createElementNS(NS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); return el; };
/** 칠한 도형들로 된 그림. parts: [[색, 모양], ...] */
export function figure(w, t, parts) {
  const el = make('svg', { viewBox: `0 0 ${w} ${t}`, 'aria-hidden': 'true' });
  el.append(...parts.map(([fill, d]) => make('path', { fill, d })));
  return el;
}
/** 24칸짜리 선 아이콘 */
export const icon = d => { const el = make('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', class: 'i' }); el.append(make('path', { d })); return el; };
