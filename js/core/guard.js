import { isPlaceholder } from '../templates/placeholders.js';

/**
 * 저장하기 전에 알릴 것. pages는 저장할 장 번호.
 * works가 null이면 작품 목록을 아직 못 읽은 것이다(unknown).
 */
export function checkExport({ doc, tpl, works, pages }) {
  const privates = new Set(), notes = [], find = id => works?.find(w => w.id === id);
  const mine = find(doc.workId) ?? { name: doc.workSnap?.name ?? doc.name, private: doc.workSnap?.private ?? true };
  if (mine.private) privates.add(mine.name);
  for (const page of pages) {
    const p = doc.pages[page], note = (label, why) => notes.push({ page, label, why });
    for (const row of Object.values(p.lists).flat()) if (row.workId) { // 지워진 작품은 공개로 치지 않는다
      const w = row.workId === doc.workId ? mine : find(row.workId) ?? { name: row.name, private: true }; if (w.private) privates.add(w.name);
    }
    for (const { key, type, label } of tpl.slots(p)) {
      if (type === 'text' && p.texts[key]?.flag && p.texts[key].v) note(label, p.texts[key].flag);
      if (type === 'image' && isPlaceholder(p.images[key]?.src)) note(label, 'art');
      if (type === 'list') for (const why of new Set((p.lists[key] ?? []).map(r => r.flag).filter(Boolean))) note(label, why);
    }
  }
  for (const page of pages) for (const l of [...Object.values(doc.pages[page].images), ...(doc.pages[page].layers ?? [])]) {
    if (l.type === 'text' && l.flag && l.v) notes.push({ page, label: '글자', why: l.flag });
    if (l.from) { const w = find(l.from) ?? { name: l.fromName ?? '비공개 작품', private: true }; if (w.private) privates.add(w.name); }
  }
  return { privates: [...privates], notes, unknown: works === null };
}
