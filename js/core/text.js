const seg = new Intl.Segmenter('ko', { granularity: 'grapheme' });
/** 눈에 보이는 글자 단위로 나눈다(이모지와 조합 문자를 쪼개지 않는다). */
export const graphemes = s => Array.from(seg.segment(s), x => x.segment);

/** 띄어쓰기에서 줄을 나누고, 한 낱말이 폭보다 길 때만 낱말 안에서 나눈다. */
export function wrap(text, width, measure) {
  const lines = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const joined = line === '' ? word : line + ' ' + word;
      if (measure(joined) <= width) { line = joined; continue; }
      if (line !== '') lines.push(line);
      line = '';
      for (const g of graphemes(word)) {
        if (line !== '' && measure(line + g) > width) { lines.push(line); line = ''; }
        line += g;
      }
    }
    lines.push(line);
  }
  return lines;
}

/** 넘친 글은 칸에 들어가는 줄까지만 남기고 줄임표를 붙인다. */
function clip(lines, count, w, measure) {
  if (lines.length <= count) return lines;
  const last = graphemes(lines[count - 1]); while (last.length && measure(last.join('') + '…') > w) last.pop();
  return [...lines.slice(0, count - 1), last.join('') + '…'];
}
const STEP = .98;

/** 상자에 들어갈 때까지 줄인다. min(보통 60%)에서 멈추고, 그래도 넘치면 overflow. */
export function fit({ text, w, h, size, scale = 1, lh, maxLines = Infinity, min = .6, measureAt }) {
  const start = size * scale > 0 ? size * scale : 1, floor = start * min, words = text.split(/[ \n]/);
  for (let px = start; ; px = Math.max(px * STEP, floor)) {
    const measure = measureAt(px), lines = wrap(text, w, measure);
    const fits = lines.length <= maxLines && lines.length * px * lh <= h + .5;
    const whole = words.every(word => measure(word) <= w);
    if (fits && (whole || px === floor)) return { size: px, lines, overflow: false };
    if (px === floor) return { size: px, lines: clip(lines, Math.min(maxLines, Math.max(1, Math.floor((h + .5) / (px * lh)))), w, measure), overflow: true };
  }
}
