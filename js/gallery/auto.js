// 자동 만들기: 읽은 내용을 디자인의 글 자리에 넣고, 어울리는 순서로 내놓는다.
import { lay } from './index.js';
import { MIXED, sizesOf } from './find.js';
import { SLOTS, placesIn } from './slots.js';
import { roughly } from './kit.js';
import { KINDS, labelOf } from '../core/auto.js';

/** 어디에 있어도 맞는 말과, 낱말의 처음에 있어야 맞는 말('산책'은 책이 아니다) */
const topic = (free, head) => new RegExp([free, head && `(?:^|[^가-힣])(?:${head})`].filter(Boolean).join('|'), 'i');
/** 디자인에 박힌 주제를 알아보는 말 */
export const TOPICS = {
  xmas: topic('크리스마스|성탄|x-?mas|christmas', '산타(?!페|루치아|마리아)'), newyear: topic('새해|신년|설날|세배|해돋이|떡국'), chuseok: topic('추석|한가위|송편'), halloween: topic('할로윈|핼러윈', '호박(?!전|죽)|유령(?!회사)'), yearend: topic('연말|송년|올 한 해|올해도|한 해 동안|한 해를'),
  spring: topic('벚꽃|봄맞이|새봄', '봄'), summer: topic('여름|휴가|해변|물놀이|피서'), autumn: topic('가을|단풍|낙엽'),
  love: topic('사랑(?!니|방)|밸런타인|발렌타인|화이트데이|커플|연인', '고백'), birthday: topic('생일|주년'), baby: topic('돌잔치|첫돌|출산', '아기(?!자기)|아가(?!씨|미)|백일(?!장|홍|몽|해)'), wedding: topic('결혼|웨딩|청첩|예식'), grad: topic('졸업', '수료(?!증)'),
  dog: topic('강아지|반려견|댕댕|멍멍'), zoo: topic('동물(?!병원|의료)|나들이|소풍'), cafe: topic('카페(?!인)|커피|라떼|라테|디저트|베이커리', '빵'), flower: topic('벚꽃|꽃집|꽃다발|꽃꽂이|플라워|화분(?!증)|식물', '꽃(?!게|미남|길만)|정원(?!\\s?\\d|\\s?미달|\\s?초과|\\s?마감)'),
  music: topic('음악|노래|콘서트|합창|버스킹|연주|앨범|피아노|라디오', '밴드(?!왜건)|기타(?!\\s?(?:문의|사항|등|내용))|디제이'), film: topic('영화|상영|시네마|드라마|촬영'), book: topic('독서|북클럽|서점|낭독|글쓰기|책방|그림책|동화책|책 읽', '책(?!상|임|정|략|망|무|걸상|갈피)'), travel: topic('여행|캠핑|투어|등산|드라이브|나들이|소풍', '바다'),
  sport: topic('축구|풋살|농구|야구|배구|피구|달리기', '운동(?!장|회비)|체육|러닝(?!타임|\\s?머신)|헬스'), study: topic('공부|스터디|수업|강의|교실|학원|코딩|시험|강좌|과외'), kids: topic('어린이|아이들|키즈|유치원|초등|방학|만들기'),
  market: topic('시장|장터|벼룩|플리마켓|바자회|직거래|수산'), shop: topic('가게|매장|개업|상점|편의점|슈퍼마켓', '마트'), moving: topic('폐업|점포 정리|창고 정리|재고 정리|정리 세일', '이사(?!회|장|님)'), game: topic('게임|업데이트|패치|플레이|서버|캐릭터|퀘스트|이벤트 ?전|길드|크루|방송'), outdoor: topic('소풍|나들이|공원|산책|캠핑|피크닉', '봄'),
};
const name = kind => KINDS.find(k => k[0] === kind), flat = s => s.replace(/\s+/g, '');
const CLOCK = /(?:(?:오전|오후|아침|낮|저녁|밤|새벽)\s?)?(?:\d{1,2}:\d{2}|(?:\d{1,2}|열두|열한|열|한|두|세|네|다섯|여섯|일곱|여덟|아홉)\s?시|정오|자정).*$/;

/** 읽은 내용으로 디자인의 글을 채운다. 못 쓰는 디자인이면 null. { say, left: 예시로 남은 글의 수, soft: 그 가운데 단추 글, labels: 그대로 둔 이름표와 장식 } */
export function fillOf(design, info) {
  const slot = SLOTS[design.key]; if (!slot || !info.title) return null;
  const from = slot.at.flat().map(a => a.from).join(''), old = placesIn(design), time = CLOCK.exec(info.when)?.[0] ?? '';
  const counting = /^D\s?-\s?\d+$/.test(info.when) && from.includes('d'); // 남은 날을 크게 적는 디자인에 'D-30'만 적었을 때
  /** 혜택을 크게 따로 적는 디자인에서는 제목에 같은 숫자를 또 적지 않는다 */
  const i0 = info.title.indexOf(info.off), alone = i0 >= 0 && !/→|->|=>/.test(info.title) && (info.title[i0 - 1] ?? ' ') === ' ' && (info.title[i0 + info.off.length] ?? ' ') === ' '; // '50%까지'에서 떼면 말이 깨진다
  const less = from.includes('o') && /\d|반값/.test(info.off) && alone ? info.title.replace(info.off, ' ').replace(/\s(?:OFF|off)(?=\s|$)/, ' ').replace(/\s+/g, ' ').trim() : info.title, title = less.length > 1 ? less : info.title;
  /** 자리가 따로 없는 내용 가운데 남는 자리에 이어 적을 것. 직접 적은 단추 글과, 다른 데 없는 혜택도 */
  const spare = 'wp' + (info.off && !from.includes('o') && !flat(info.title + info.more).includes(flat(info.off)) ? 'o' : '') + 'm' + (info.cta && !from.includes('c') ? 'c' : '');
  const has = { t: title, w: counting ? '' : info.when, a: info.when.replace(time, '').trim(), b: time, p: info.place, o: info.off, m: from.includes('o') ? info.more.split(', ').filter(v => v !== info.off).join(', ') : info.more, c: info.cta || { v: name(info.kind)[2], eg: true }, k: flat(title) === labelOf(info) ? '' : labelOf(info), d: info.days === null || info.days > 99 ? '' : info.days ? 'D-' + info.days : 'D-DAY' };
  const say = new Map(), used = new Set(), labels = []; let left = 0, soft = 0;
  const take = (letters, join) => { const list = [...letters].filter(c => !used.has(c) && has[c]); for (const c of list) { used.add(c); if (c === 'w') { used.add('a'); used.add('b'); } if (c === 'a' || c === 'b') used.add('w'); } return list.length === 1 && has[list[0]].eg ? has[list[0]] : list.map(c => has[c].v ?? has[c]).join(join); };
  const put = (was, alts, rest) => {
    const join = was.includes('\n') ? '\n' : ', ';
    for (const a of alts) {
      let v = take(a.from, join); if (rest && a.rest) { const more = take(spare, join); v = [v, more].filter(Boolean).join(join); }
      if (v) { if (a.most && roughly.width(String(v.v ?? v)) > a.most) return false; if (a.up) { if (flat(v).length > 8) return false; v = [...flat(v)].join('\n'); } if (v.eg) soft++; say.set(was, v); return true; }
    }
    if (alts.at(-1).must) return false;
    if (alts.at(-1).drop) { say.set(was, ''); return true; }
    if (/[tod]/.test(alts.at(-1).from)) return false; // 이것이 없으면 뜻이 없는 디자인
    left++; return true;
  };
  for (let i = 0; i < old.length; i++) if (old[i] && slot.at[i][0].from && !slot.at[i].some(a => a.rest) && !put(old[i], slot.at[i], false)) return null;
  for (let i = 0; i < old.length; i++) if (old[i] && slot.at[i].some(a => a.rest) && !put(old[i], slot.at[i], true)) return null;
  for (let i = 0; i < old.length; i++) {
    const { from, keep, fixed, gone, of, text } = slot.at[i][0]; if (from || !old[i]) continue;
    if (keep) left++; else if (gone) say.set(old[i], ''); else if (fixed) { say.set(old[i], old[i]); labels.push(old[i]); } else if (has[of] || (of === 'w' && has.w)) { say.set(old[i], text ?? old[i]); labels.push(text ?? old[i]); } else say.set(old[i], '');
  }
  return { say, left: left + soft, soft, labels };
}

/** 빠졌을 때 뒤로 미는 정도. 적지 않은 것은 6 */
const WEIGHT = { cta: 1.5, off: 4 };
/** 이 디자인이 있어야 어울리는 주제가 아니라, 그림이 조금 그쪽인 것 */
const MILD = new Set(['game', 'shop', 'moving', 'outdoor', 'study', 'kids', 'market', 'travel']);
/** 넣은 디자인이 읽을 만한지. { title: 제목이 원래에 견줘 얼마나 줄었는지, small: 가장 작은 새 글의 크기 } */
function check(design, info, f) {
  const k = lay(design, design.start, roughly, f.say), u = 1080 / Math.min(design.w, design.h), old = placesIn(design), slot = SLOTS[design.key], fresh = new Set([...f.say.values()].map(v => flat(v.v ?? v)).filter(Boolean));
  const texts = k.pages.flatMap(p => p.layers).filter(l => l.type === 'text'), all = texts.map(l => flat(l.v)).join('|'), mine = texts.filter(l => fresh.has(flat(l.v)) && !f.labels.includes(l.v));
  const i = slot.at.findIndex(a => a[0].from.includes('t')), at = old[i], title = f.say.get(at), big = title && mine.find(l => flat(l.v) === flat(title));
  if (!big) return null; // 이 크기에서는 제목 자리가 없다
  const words = v => v.split(/\s+/).every(w => all.includes(w)), whole = v => v.split(/[\n,]+/).every(s => all.includes(flat(s))), there = { when: words, place: whole, more: whole, off: whole, cta: whole };
  const eg = new Set([...f.say.values()].filter(v => v.eg).map(v => flat(v.v))), sample = texts.filter(l => l.flag === 'sample');
  return { title: k.fits.get(at) ?? 1, size: big.size * u, small: Math.min(...mine.map(l => l.size * u)), least: Math.min(...k.fits.values()), lost: Object.keys(there).filter(key => info[key] && !there[key](info[key])), left: sample.length, soft: sample.filter(l => eg.has(flat(l.v))).length };
}

/** 이 디자인에 넣어 본 결과. 덧붙일 말까지 넣으면 너무 작아지거나 넣을 데가 없으면 그 말만 뺀다. 읽기 어렵거나 못 쓰면 null. { say, left, soft, labels, lost: 들어가지 못한 내용, fit: 크기 } */
export function fitOf(design, info) {
  const good = i => { const f = fillOf(design, i), c = f && check(design, info, f); return c && c.small >= 26 && c.size >= 40 ? { ...f, lost: c.lost, left: c.left, soft: c.soft, fit: c } : null; };
  return good(info) ?? (info.more ? good({ ...info, more: '' }) : null);
}

/**
 * 어울리는 순서의 디자인. 구성마다 하나씩 { design, say, left, labels, lost: 들어가지 못한 내용 }
 * o: { size: 이 모양만 }
 */
export function suggest(info, { size = null } = {}) {
  if (!info.title) return [];
  const words = info.title + ' ' + info.more, around = words + ' ' + info.place, pool = [];
  for (const base of MIXED) {
    const slot = SLOTS[base.key], design = size ? sizesOf(base).find(d => d.size === size) : base; if (!slot || !design) continue;
    const hit = slot.topics.filter(t => TOPICS[t].test(MILD.has(t) ? around : words)); if (slot.topics.length && !hit.length) continue; // 장소 이름은 주제가 되지 못한다
    const f = fitOf(design, info); if (!f) continue;
    const c = f.fit;
    /** 남은 날을 적었고 그것을 크게 세는 디자인. 제목이 작아도 된다 */
    const counts = /^D\s?-/.test(info.when) && slot.at.flat().some(a => a.from.includes('d'));
    const at = slot.kinds.indexOf(info.kind), fit = at >= 0 ? 10 - at * .8 : slot.any ? 5 : hit.length ? 4 : 1;
    pool.push({ design, ...f, score: fit + (hit.some(t => !MILD.has(t)) ? (at >= 0 ? 7 : 5) : hit.length ? 2 : 0) + (info.off && [...f.say.values()].includes(info.off) ? 3 : 0) + (counts ? 5 : 0) - c.lost.reduce((n, k) => n + (WEIGHT[k] ?? 6), 0) - (f.left - f.soft) * 2.5 - f.soft * .5 - (1 - Math.min(1, c.title)) * 9 - (1 - Math.min(1, c.least)) * 3 - (counts ? 0 : c.size < 60 ? 5 : c.size < 80 ? 1 : 0) - (!size && design.size === 'banner' ? 1 : 0) });
  }
  const out = [];
  while (pool.length) { // 열두 개씩 볼 때 갈래와 모양이 골고루 섞이게
    const now = out.slice(out.length - out.length % 12), count = (key, v) => now.filter(r => (key === 'fam' ? r.design.fam : r.design.size) === v).length;
    let best = 0, top = -1e9; pool.forEach((r, i) => { const n = count('fam', r.design.fam), s = r.score - (n > 1 ? 100 : n * 3) - count('size', r.design.size) * (size ? 0 : 1); if (s > top) { top = s; best = i; } });
    out.push(pool.splice(best, 1)[0]);
  }
  return out;
}
