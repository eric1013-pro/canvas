/** 고친 때를 사람 말로. now는 Date */
export function ago(iso, now) {
  if (!iso) return '';
  const then = new Date(iso), min = Math.floor((now - then) / 60000), day = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()), days = Math.round((day(now) - day(then)) / 864e5);
  if (min < 1) return '방금 전';
  if (min < 60) return `${min}분 전`;
  if (days < 1) return `${Math.floor(min / 60)}시간 전`;
  if (days === 1) return '어제';
  return `${then.getFullYear() === now.getFullYear() ? '' : then.getFullYear() + '년 '}${then.getMonth() + 1}월 ${then.getDate()}일`;
}
