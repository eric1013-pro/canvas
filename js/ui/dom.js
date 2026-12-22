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

/** 여럿 중 하나를 고르는 단추 줄 */
export function choices(items, chosen, onPick) {
  const box = h('div', { class: 'seg' });
  const mark = id => [...box.children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === String(id))));
  box.append(...items.map(({ id, label, color, small }) => h('button', { type: 'button', 'data-id': String(id), onclick: () => { mark(id); onPick(id); } },
    color && h('i', { vars: { '--k': color } }), label, small && h('small', {}, small))));
  mark(chosen);
  return box;
}
