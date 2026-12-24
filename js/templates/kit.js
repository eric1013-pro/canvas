// 양식들이 함께 쓰는 작은 도구
import { S } from './page.js';
/** 값이 없으면 예시 문구 */
export const or = (v, sample) => v || S(sample);
/** 장이 하나인 양식의 내용 */
export const one = (texts, lists = {}, opts = {}) => ({ main: { texts, lists, opts } });
export const textSlots = pairs => Object.entries(pairs).map(([key, label]) => ({ key, type: 'text', label }));
export const imageSlots = pairs => Object.entries(pairs).map(([key, label]) => ({ key, type: 'image', label }));
/** 번호가 붙은 그림 칸 가운데 그림이 있는 것 */
export const filledKeys = (page, name, max) => Array.from({ length: max }, (_, i) => name + (i + 1)).filter(k => page.images[k]);
export const numbered = (name, srcs) => Object.fromEntries(srcs.map((src, i) => [name + (i + 1), src]));
export const range = n => Array.from({ length: n }, (_, i) => i);
