/** 되돌리기. 같은 tag로 이어진 변경은 한 단계로 합친다(이어 친 글자, 끌어 옮긴 그림). */
export function createHistory(start, limit = 60) {
  let past = [], future = [], now = start, last = null;
  return {
    get now() { return now; }, get canUndo() { return past.length > 0; }, get canRedo() { return future.length > 0; },
    push(value, tag) {
      if (value === now) return now;
      if (tag == null || tag !== last) { past.push(now); if (past.length > limit) past.shift(); }
      now = value; future = []; last = tag ?? null; return now;
    },
    undo() { if (past.length) { future.push(now); now = past.pop(); } last = null; return now; },
    redo() { if (future.length) { past.push(now); now = future.pop(); } last = null; return now; },
  };
}
