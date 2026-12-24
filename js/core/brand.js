// 내 브랜드: 이름, 색, 글꼴, 로고, 사진을 묶은 것. 디자인에 입히고, 작품 양식에서는 작품처럼 쓴다.
import { FONTS } from '../render/fonts.js';
import { newId } from './doc.js';
import { INK, WHITE, contrast, lum, mix } from './color.js';

export const MAX_BRAND = 24, MAX_LINE = 40, MAX_PHOTOS = 8;
const FACES = new Set(FONTS.map(f => f[0])), color = (v, or) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toUpperCase() : or, own = src => typeof src === 'string' && /^asset:[\w-]+$/.test(src), words = (v, n) => typeof v === 'string' ? [...v.replace(/\s+/g, ' ').trimStart()].slice(0, n).join('') : '';

export const newBrand = now => ({ v: 1, id: newId(), name: '', line: '', a: '#1F75FF', b: '#FFC92B', title: null, body: null, logo: { light: null, dark: null }, photos: [], created: now.toISOString() });
/** 저장돼 있거나 파일에서 온 값을 쓸 수 있는 브랜드로. 이름이 없으면 null */
export function soundBrand(raw) {
  if (raw === null || typeof raw !== 'object' || !words(raw.name, MAX_BRAND).trim()) return null;
  const size = n => typeof n === 'number' && n >= 1 && n <= 20000, pic = p => own(p?.src) && size(p.w) && size(p.h) ? { src: p.src, w: p.w, h: p.h } : null, day = Date.parse(raw.created);
  return { v: 1, id: typeof raw.id === 'string' && /^[0-9a-z]{4,40}$/.test(raw.id) ? raw.id : newId(), name: words(raw.name, MAX_BRAND), line: words(raw.line, MAX_LINE), a: color(raw.a, '#1F75FF'), b: color(raw.b, '#FFC92B'), title: FACES.has(raw.title) ? raw.title : null, body: FACES.has(raw.body) ? raw.body : null,
    logo: { light: pic(raw.logo?.light), dark: pic(raw.logo?.dark) }, photos: [...new Set(Array.isArray(raw.photos) ? raw.photos.filter(own) : [])].slice(0, MAX_PHOTOS), created: new Date(Number.isFinite(day) ? day : 0).toISOString() };
}
/** 아직 아무것도 고치지 않은 새 브랜드인지 */
export const untouched = b => { const { id, created, ...now } = b, { id: i, created: c, ...first } = newBrand(new Date(0)); return JSON.stringify(now) === JSON.stringify(first); };
/** 브랜드가 쓰는 그림들 */
export const brandSrcs = b => new Set([b.logo?.light?.src, b.logo?.dark?.src, ...(b.photos ?? [])].filter(Boolean));
/** 디자인에 입힐 모습(gallery/dress.js). 로고가 없으면 logo는 null */
export const lookOf = ({ a, b, title, body, logo: { light, dark } }) => ({ a, b, title, body, logo: light || dark ? { light, dark } : null });

export const workId = b => 'brand-' + b.id;
/** 작품 양식에서 쓸 작품으로. 흰 글자를 얹을 진한 색과, 먹색 글자를 얹을 밝은 색이 따로 있어야 한다 */
export function asWork(b) {
  const [deep, light] = lum(b.a) <= lum(b.b) || contrast(b.a, WHITE) >= 2.4 ? [b.a, b.b] : [b.b, b.a], toward = (c, to, against, least) => { for (let t = 0; t <= 1; t += .08) if (contrast(mix(c, to, t), against) >= least) return mix(c, to, t).toUpperCase(); return to; };
  return { id: workId(b), name: b.name.trim(), kind: '', state: '', line: b.line, intro: b.line, features: [], cta: '', url: '', dark: toward(deep, INK, WHITE, 2.4), bright: toward(light, WHITE, INK, 3), private: false, order: 1e6, maker: b.name.trim(), brand: true, logos: [b.logo.light?.src, b.logo.dark?.src].filter(Boolean), images: { hero: b.photos[0] ?? b.logo.light?.src ?? b.logo.dark?.src ?? null, cast: [], screens: b.photos } };
}
