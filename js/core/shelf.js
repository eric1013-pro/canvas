// 보관함의 셈: 지운 작업은 30일 동안 되살릴 수 있다.
import { newId } from './doc.js';

export const KEEP_DAYS = 30;
const DAY = 86400000;
/** 완전히 지워지기까지 남은 날. 날짜를 읽을 수 없으면 줄이지 않는다 */
export function daysLeft(doc, now) { const past = (now - Date.parse(doc.trashed)) / DAY; return Number.isNaN(past) ? KEEP_DAYS : Math.min(KEEP_DAYS, Math.ceil(KEEP_DAYS - past)); }
export function split(docs, now) {
  const kept = docs.filter(d => !d.trashed), gone = docs.filter(d => d.trashed);
  return { kept, trashed: gone.filter(d => daysLeft(d, now) > 0), expired: gone.filter(d => daysLeft(d, now) <= 0) };
}
export function copyOf(doc, now, name = doc.name + ' 사본') { const { trashed, ...rest } = structuredClone(doc), at = now.toISOString(); return { ...rest, id: newId(), name, created: at, edited: at, rev: null }; }
