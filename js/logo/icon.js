// 앱 아이콘: 심볼 하나를 스토어, 휴대폰, 웹에 쓰는 크기로 모두 그린다
import { NIGHT, logoColors } from './index.js';
import { drawMark } from './marks.js';
import { WHITE, mix } from '../core/color.js';
import { icoOf } from '../core/ico.js';
import { docOf } from '../gallery/make.js';
import { prepare } from '../render/paint.js';
import { clearPng, drawClear, encodePng } from '../render/png.js';
import { canSvg, svgOf } from '../render/svg.js';

export const PAINTS = [['fade', '이어지는 색'], ['flat', '한 가지 색'], ['light', '밝은 바탕'], ['dark', '어두운 바탕']];
export const SCALES = [['s', '작게', .44], ['m', '보통', .56], ['l', '크게', .7], ['full', '꽉 차게', 1]];
const SIDE = 1024, ROUND = .225, SAFE = .55; // SAFE: 가운데 80% 원 안에 네모가 다 들어가는 크기

/** v: { mark, init, font, paint, scale }. round: 모서리를 둥글게, safe: 휴대폰이 둥글게 잘라도 심볼이 남게 */
export function iconDesign(v, pal, { round = false, safe = false } = {}) {
  return { id: 'icon', name: '앱 아이콘', w: SIDE, h: SIDE, start: 0, pal: [logoColors(pal, v.paint === 'dark')], draw(k) {
    const { c, W } = k, paper = { light: WHITE, dark: NIGHT }[v.paint] ?? c.a, big = SCALES.find(s => s[0] === v.scale)?.[2] ?? .56, s = W * (safe ? Math.min(big, SAFE) : big);
    k.page(paper); k.r(0, 0, W, W, paper, { r: round ? W * ROUND : 0, ...(v.paint === 'fade' && { f2: mix(paper, '#000000', .24) }) });
    if (v.mark.kind === 'photo' && big === 1 && !safe) k.img(v.mark.src, 0, 0, W, W, { r: round ? W * ROUND : 0 });
    else if (v.mark.kind === 'letter' && paper !== c.a) k.big(v.init, W / 2 - s * .6, W / 2 - s * .6, s * 1.2, s * 1.2, { f: v.font ?? 'bhs', w: 900, c: c.t, al: 'center', va: 'm', lh: 1, n: true });
    else drawMark(k, v, W / 2, W / 2, s, paper === c.a ? c.a : null);
  } };
}
export const iconDoc = (v, pal, now, name, how) => docOf(iconDesign(v, pal, how), 0, now, null, name);

/** 네 배로 그린 다음 반씩 줄인다. 작은 크기에서도 가장자리가 매끈하게 */
function render(doc, res, size) {
  let c = drawClear({ doc, works: [], res, scale: Math.min(size * 4, 2048) / SIDE });
  while (c.width > size) { const n = document.createElement('canvas'); n.width = n.height = Math.max(size, c.width / 2); const x = n.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, n.width, n.height); c.width = c.height = 0; c = n; }
  return c;
}
/** [파일, 크기, 모양] */
export const FILES = [['스토어/appstore-1024.png', 1024, {}], ['스토어/googleplay-512.png', 512, {}], ['웹/icon-512.png', 512, { round: true }], ['웹/icon-192.png', 192, { round: true }], ['웹/icon-maskable-512.png', 512, { safe: true }], ['웹/apple-touch-icon.png', 180, {}], ['웹/favicon-48.png', 48, { round: true }], ['웹/favicon-32.png', 32, { round: true }], ['웹/favicon-16.png', 16, { round: true }]];
const HOW = svg => ['앱 아이콘 쓰는 법', '', '스토어 폴더', '  appstore-1024.png    앱스토어에 올릴 때', '  googleplay-512.png   구글 플레이에 올릴 때', '  모서리는 스토어가 알아서 둥글게 자릅니다.', '', '웹 폴더', '  모두 사이트의 맨 위 폴더에 넣고, 페이지의 <head> 안에 아래 줄을 적습니다.', '', '  <link rel="icon" href="/favicon.ico" sizes="48x48">', ...(svg ? ['  <link rel="icon" href="/icon.svg" type="image/svg+xml">'] : []), '  <link rel="apple-touch-icon" href="/apple-touch-icon.png">', '', '  휴대폰에 설치되는 웹 앱이면 manifest.json의 icons에 아래를 적습니다.', '', '  { "src": "/icon-192.png", "sizes": "192x192", "type": "image/png" },', '  { "src": "/icon-512.png", "sizes": "512x512", "type": "image/png" },', '  { "src": "/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }', ''].join('\r\n');

/** 묶음에 들어갈 파일들: [{ name, bytes }] */
export async function iconFiles(v, pal, store, now, title) {
  const docs = new Map(), get = async how => { const key = JSON.stringify(how); if (!docs.has(key)) { const doc = await iconDoc(v, pal, now, title, how); docs.set(key, { doc, res: await prepare(doc, [], store) }); } return docs.get(key); };
  const out = [], small = [];
  for (const [name, size, how] of FILES) {
    const { doc, res } = await get(how), c = render(doc, res, size);
    try { const bytes = new Uint8Array(await (await (how.round ? clearPng(c) : encodePng(c))).arrayBuffer()); out.push({ name, bytes }); if (size <= 48) small.unshift({ size, bytes }); } finally { c.width = c.height = 0; }
  }
  out.push({ name: '웹/favicon.ico', bytes: icoOf(small) });
  const { doc } = await get({ round: true }), layers = doc.pages[0].layers, vector = canSvg(layers) ? await svgOf({ w: SIDE, h: SIDE, layers, title }) : null, fine = vector && !vector.missing.length;
  if (fine) out.push({ name: '웹/icon.svg', bytes: new TextEncoder().encode(vector.svg) });
  out.push({ name: '쓰는 법.txt', bytes: new TextEncoder().encode(HOW(fine)) }); return out;
}
