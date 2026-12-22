// 스튜디오 로고. 파일을 받으면 FILES에 적는다. 그전에는 글자로 대신한다.
import { FAMILY } from './fonts.js';
import { BLUE, INK, WHITE } from '../core/color.js';

/** 이름: wordmark-dark(어두운 바탕용) wordmark-light wordmark-white wordmark-black symbol-blue symbol-white symbol-black */
const FILES = [];
let mark = null;
/** 스튜디오 로고 대신 그릴 표시 {name, nick}. 크루용은 만든 사람의 닉네임이 들어간다. */
export const setMark = m => { mark = m; };
export const getMark = () => mark;
/** 로고를 임시 글자로 대신하고 있지 않은지 */
export const brandReady = () => FILES.length === 7 || !!mark;
const images = new Map();
let job;
export function loadBrand() {
  return job ??= Promise.all(FILES.map(async name => {
    const res = await fetch(new URL(`../../brand/${name}.svg`, import.meta.url));
    if (!res.ok) throw new Error(name);
    const im = new Image(); im.src = URL.createObjectURL(new Blob([await res.text()], { type: 'image/svg+xml' })); await im.decode(); images.set(name, im);
  })).catch(e => { job = null; throw Object.assign(new Error('로고를 불러오지 못했습니다'), { code: 'image_failed', keys: ['logo'], cause: e }); });
}
const file = (kind, on, mono) => kind === 'symbol' ? (mono ? (on === 'white' ? 'symbol-black' : 'symbol-white') : 'symbol-blue')
  : mono ? (on === 'white' ? 'wordmark-black' : 'wordmark-white') : on === 'white' ? 'wordmark-light' : 'wordmark-dark';

/** 폭에 대한 높이 */
export const logoRatio = (kind, on, mono) => { const im = images.get(file(kind, on, mono)); return im ? im.naturalHeight / im.naturalWidth : kind === 'symbol' ? .72 : .152; };

export function drawLogo(ctx, kind, { x, y, w, on, mono }) {
  const im = images.get(file(kind, on, mono)), h = w * logoRatio(kind, on, mono);
  if (im) { ctx.drawImage(im, x, y, w, h); return; }
  const text = on === 'white' ? INK : WHITE, blue = mono ? text : BLUE;
  const runs = kind === 'symbol' ? [['E3', blue]] : [['THR', text], ['E3', blue], ['RIC', text]];
  ctx.save(); ctx.font = `900 100px ${FAMILY.pre}`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  const total = runs.reduce((n, [s]) => n + ctx.measureText(s).width, 0); ctx.translate(x, y); ctx.scale(w / total, w / total);
  let at = 0; for (const [s, c] of runs) { ctx.fillStyle = c; ctx.fillText(s, at, h * total / w * .5 + 36); at += ctx.measureText(s).width; }
  ctx.restore();
}
