// 결과물에 들어가는 로고. 모양은 logos.js에 있고 여기서는 색과 자리만 정한다.
import { LOGOS } from './logos.js';
import { BLUE, INK, WHITE } from '../core/color.js';

let mark = null;
/** 스튜디오 로고 대신 그릴 표시 {name, nick}. 크루용은 만든 사람의 닉네임이 들어간다. name이 비어 있으면 자리를 비워 둔다. */
export const setMark = m => { mark = m; };
export const getMark = () => mark;

const paths = new Map(), partsOf = kind => { if (!paths.has(kind)) paths.set(kind, LOGOS[kind].parts.map(([role, d]) => [role, new Path2D(d)])); return paths.get(kind); };
/** 폭에 대한 높이 */
export const logoRatio = kind => LOGOS[kind].h / LOGOS[kind].w;
/** on: 로고가 놓이는 바탕(white, ink, black). mono면 한 가지 색으로 */
export function drawLogo(ctx, kind, { x, y, w, on, mono }) {
  const text = on === 'white' ? INK : WHITE, k = w / LOGOS[kind].w;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  for (const [role, path] of partsOf(kind)) { ctx.fillStyle = role === 'text' || mono ? text : BLUE; ctx.fill(path); }
  ctx.restore();
}
