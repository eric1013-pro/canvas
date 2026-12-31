// 벽: 폭이 같은 카드를 여러 줄로 쌓는다. 앞에 있는 것부터 가장 짧은 줄에 놓아서, 순서대로 위에서 아래로 읽힌다
import { h } from './dom.js';

/**
 * ratios: 카드마다 그림의 가로/세로. width: 벽의 폭. base: 바라는 카드의 폭, gap: 줄 사이, row: 위아래 사이, foot: 그림 아래 이름까지의 높이
 * 납작한 그림만 모인 벽은 그만큼 넓게 놓는다. 그래야 배너가 띠처럼 얇아지지 않는다
 */
export function place(ratios, { width, base, gap, row, foot }) {
  if (!ratios.length) return { spots: [], height: 0 };
  const mid = [...ratios].sort((a, b) => a - b)[ratios.length >> 1], want = base * Math.max(1, mid ** .62), cols = Math.max(1, Math.round((width + gap) / (want + gap))), w = (width - gap * (cols - 1)) / cols, ends = Array(cols).fill(0);
  const spots = ratios.map(r => {
    const low = Math.min(...ends), at = ends.findIndex(e => e <= low + 6), spot = { x: at * (w + gap), y: ends[at], w, h: w / r + foot }; // 거의 같으면 왼쪽부터
    ends[at] += spot.h + row; return spot;
  });
  return { spots, height: Math.max(...ends) - row };
}

/** 카드(figure.f)를 넣기만 하면 자리를 잡는 벽. 크기는 app.css의 --base, --gap, --row, --foot이 정한다 */
export function makeWall() {
  const el = h('div', { class: 'wall' }); let was = '';
  function lay(force) {
    const width = el.clientWidth, cards = [...el.children].filter(c => c.matches('.f')); if (!width) { was = ''; return; } // 숨어 있다가 나오면 다시 놓는다
    if (cards.length !== el.children.length || !cards.length) { el.style.height = ''; was = ''; return; } // 알림 글만 있을 때
    const css = getComputedStyle(el), px = name => parseFloat(css.getPropertyValue(name)), o = { width, base: px('--base'), gap: px('--gap'), row: px('--row'), foot: px('--foot') }, now = JSON.stringify(o); if (!force && now === was) return; was = now;
    const { spots, height } = place(cards.map(c => parseFloat(c.style.getPropertyValue('--r')) || 1), o);
    cards.forEach((c, i) => { const s = spots[i]; c.style.cssText = `--r:${c.style.getPropertyValue('--r')};left:${s.x.toFixed(2)}px;top:${s.y.toFixed(2)}px;width:${s.w.toFixed(2)}px`; }); el.style.height = Math.ceil(height) + 'px';
  }
  new ResizeObserver(() => lay()).observe(el); new MutationObserver(() => lay(true)).observe(el, { childList: true });
  return el;
}
