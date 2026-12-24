// 한 줄 읽기: 적은 글에서 종류, 제목, 언제, 어디서, 혜택을 나눈다. 바깥으로 보내지 않고, 적히지 않은 것은 만들지 않는다.

/** 종류: [이름표, 이름, 단추 글을 안 적었을 때 넣을 글] */
export const KINDS = [
  ['event', '이벤트', '참여하기'], ['sale', '할인', '보러 가기'], ['recruit', '모집', '신청하기'], ['update', '업데이트', '확인하기'], ['tease', '예고와 출시', '기다리기'],
  ['notice', '공지', '자세히 보기'], ['invite', '초대', '함께하기'], ['show', '공연과 모임', '보러 가기'], ['greet', '축하와 인사', '고마워요'], ['quote', '한마디', '더 보기'],
];

/** 종류를 알려 주는 말과 그 무게. 무게가 같으면 뒤에 적힌 쪽이 이긴다('업데이트 기념 이벤트'는 이벤트) */
const SIGNS = [
  ['sale', 4.5, /할인|세일|특가|반값|쿠폰|떨이|\d\s?\+\s?\d|\d\s?%/g], ['sale', 2, /[\d,]+\s?(?:만\s?)?원(?![가-힣])|무료\s?배송/g],
  ['event', 3, /이벤트|행사|응모|추첨|경품/g],
  ['recruit', 3, /모집|구함|구합니다|구해요|구인|채용|뽑습니다|찾습니다|찾아요|모십니다/g], ['recruit', 3, /[할갈볼올탈될]\s사람(?=$|[\s,.!?~])/g], ['recruit', 1, /신청|선착순|신입/g],
  ['update', 3, /업데이트|패치|버전/g], ['update', 1.5, /추가|개선|수정/g], ['update', 2, /개발\s?일지|개발기|올라왔|업로드/g],
  ['tease', 3, /출시|공개|오픈|개봉|예고|커밍순|티저|발매|데뷔|개업|신작/g], ['tease', 1.2, /D\s?-\s?\d{1,3}(?!\d)/g],
  ['notice', 3, /공지|점검|휴무|휴업|쉽니다|쉬어요|변경|종료|취소|연기|영업시간|잃어버|분실|당첨/g], ['notice', 1.5, /안내|알립니다/g],
  ['invite', 3, /초대|결혼|청첩|집들이|파티|잔치/g], ['invite', 1.5, /생일/g],
  ['show', 3, /콘서트|공연|음악회|전시|연주회|상영|강연|강의|세미나|모임|대회|축제|워크숍|페스티벌|발표회|경기|수업|정모/g], ['show', 2, /라이브|생방송|방송/g],
  ['greet', 3, /축하|감사|고마|메리|새해 복|힘내|사랑해|수고|졸업|환영합니다/g],
];
/** 잃어버린 동물을 찾는 글은 사람을 모으는 글이 아니다 */
const LOST = /(강아지|고양이|반려|댕댕이|지갑|가방|우산|열쇠).{0,12}(찾습니다|찾아요|찾고)/;
function kindOf(s) {
  if (LOST.test(s)) return 'notice';
  const got = {}; for (const [kind, w, re] of SIGNS) for (const m of s.matchAll(re)) got[kind] = Math.max(got[kind] ?? 0, w + m.index / (s.length + 1));
  return Object.entries(got).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'quote';
}
/** 그 종류를 알려 주는 말들. firm: 무거운 것만 */
const wordsFor = (kind, firm) => [...SIGNS.filter(x => x[0] === kind && (!firm || x[1] >= 3)).map(x => new RegExp(x[2].source)), ...(kind === 'notice' ? [/찾습니다|찾아요/] : [])];

// --- 언제
const PART = '(?:오전|오후|아침|낮|저녁|밤|새벽)', END = '(?=$|[\\s,.~)!\\u0001\\u0002]|부터|까지|에(?![가-힣])|마다)', WEEK = '[월화수목금토일]';
const DATE = [
  `(?:\\d{4}년\\s?)?\\d{1,2}월\\s?\\d{1,2}일(?!\\s?(?:동안|간|차|째))`, `\\d{4}[.-]\\d{1,2}[.-]\\d{1,2}(?!\\d)`, `\\d{1,2}/\\d{1,2}(?!\\d|\\s?(?:가격|값|할인))`,
  `\\d{1,2}\\.\\d{1,2}(?=\\s?(?:\\(|${PART}|${WEEK}요일|\\d{1,2}시|~|부터|까지))`, `\\d{1,2}월\\s한 달(?:만|간|동안)?${END}`, `\\d{1,2}월${END}`, `D\\s?-\\s?(?:\\d{1,3}|day)${END}`, `\\d{1,2}일${END}(?!\\s(?:챌린지|동안|무료|코스|플랜|연속|완성|체험))`,
  `(?:오늘|내일|모레|글피)(?:${END}|(?=\\s?${PART}))`, `(?:이번|다음)\\s?(?:주말|주|달)${END}`, `(?:매주|매일|매달|매월|격주|평일)${END}`, `주말마다`,
  `\\(${WEEK}(?:요일)?\\)`, `${WEEK}(?:\\s?[,·]\\s?${WEEK}){0,6}요일(?:마다)?${END}`, `${WEEK}(?:\\s?[,·]\\s?${WEEK}){1,6}${END}`, `(?:단\\s)?하루만|하루 종일`,
];
const TIME = [`(?:${PART}\\s?)?\\d{1,2}:\\d{2}`, `(?:${PART}\\s?)?(?:\\d{1,2}|열두|열한|열|한|두|세|네|다섯|여섯|일곱|여덟|아홉)\\s?시(?:\\s?(?:\\d{1,2}분|반))?${END}`, `(?:정오|자정)${END}`];
const UNIT = `(?:${[...DATE, ...TIME].join('|')})`, TIME_ONLY = new RegExp(`^(?:${TIME.join('|')})`);
const WHEN = new RegExp(`${UNIT}(?:(?:부터|까지|에)?\\s?[~,-]?\\s?(?:${UNIT}|${PART}${END}))*(?:\\s?(?:부터|까지|마다|에|동안)(?![가-힣]))?(?:\\s(?:출시|공개|오픈|개봉|시작|마감|발매|종료|개업|데뷔)(?=\\s*(?:$|[\\u0002,.!/|])))?`, 'g');
/** 날짜로 볼 자리들: [시작, 끝] */
function whens(s) {
  const out = []; WHEN.lastIndex = 0;
  for (let m; (m = WHEN.exec(s));) {
    const before = s[m.index - 1] ?? ' ';
    if (/[0-9A-Za-z가-힣./]/.test(before) || (/^\d+일/.test(m[0]) && /(?:체험|무료|최대|총|단|코스)\s$/.test(s.slice(0, m.index)))) { WHEN.lastIndex = m.index + 1; continue; }
    out.push([m.index, m.index + m[0].length]);
  }
  return out;
}

const DAY = 864e5, midnight = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
/** 적은 날짜까지 남은 날. 셀 수 없거나 없는 날이면 null */
export function daysTo(when, now) {
  const today = midnight(now), far = (y, m, d) => { const at = new Date(y, m, d); return at.getMonth() === ((m % 12) + 12) % 12 && at.getDate() === d ? Math.round((at - today) / DAY) : null; };
  const left = /D\s?-\s?(\d{1,3})/.exec(when); if (left) return Number(left[1]);
  const near = /(오늘|내일|모레|글피)/.exec(when), full = /(?:(\d{4})(?:년\s?|[.-]))?(\d{1,2})(?:월\s?|[./-])(\d{1,2})/.exec(when), day = /(?:^|\s)(\d{1,2})일/.exec(when);
  if (full && (!near || full.index < near.index)) {
    const [, y, m, d] = full.map(Number); if (m < 1 || m > 12) return null;
    let n = far(y || today.getFullYear(), m - 1, d); if (n !== null && n < 0 && !y) n = far(today.getFullYear() + 1, m - 1, d);
    return n >= 0 ? n : null;
  }
  if (near) return ['오늘', '내일', '모레', '글피'].indexOf(near[1]);
  if (!day) return null;
  const n = far(today.getFullYear(), today.getMonth(), Number(day[1])); return n === null || n >= 0 ? n : far(today.getFullYear(), today.getMonth() + 1, Number(day[1]));
}

// --- 어디서
const FIRM = /(도서관|미술관|박물관|체육관|회관|공원|식물원|동물원|극장|강당|구장|운동장|광장|[가-힣]홀|\d+층|\d호|센터|학교|교회|성당|호텔|[가-힣]{2}역|온라인|디스코드|스튜디오|캠핑장|야영장|바닷가|해변)$/;
const SOFT = /(층|홀|실|옥상|다락|거실|온실|매장|카페|식당|시장|가게|마트|서점|책방|공방|앞|출구|부두|학원|병원|정원|하우스|타워|빌딩|로비|입구|정문|후문|놀이터|서버|유튜브|라운지|우리 집|네 집|[가-힣]{2}점)$/;
const NOT = /(사실|현실|진실|시점|장점|단점|관점|지역|구역|영역|번역|모집)$/;
const spot = v => !NOT.test(v) && (FIRM.test(v) || SOFT.test(v)), bare = v => v.replace(/(에서|에)$/, '');
/** 앞쪽 네 낱말 안에서 가장 길게 이어지는 장소. 없으면 0 */
function placeHead(words, stop) { let n = 0; for (let i = 0; i < Math.min(4, words.length); i++) { if (stop(words[i])) break; if (spot(bare(words.slice(0, i + 1).join(' ')))) n = i + 1; if (/에서$/.test(words[i])) break; } return n; }

// --- 모양과 부탁하는 말
const SHAPES = [['poster', '포스터|전단지?'], ['banner', '배너|현수막|채널\\s?아트'], ['thumb', '(?:유튜브\\s?)?(?:썸네일|섬네일)'], ['story', '(?:인스타(?:그램)?\\s?)?스토리|쇼츠|릴스'], ['square', '(?:인스타(?:그램)?\\s?)?(?:게시물|피드)|카드\\s?뉴스']];
const ASK = '(?:\\s?(?:을|를|으로|로|용)?\\s?(?:좀\\s?)?(?:하나\\s?)?(?:만들어|제작해|디자인해)\\s?(?:줘|주세요|줄래|봐|달라)?)';
const RATE = /최대\s?\d{1,3}\s?%|\d{1,3}\s?%|반값|\d\s?\+\s?\d(?!\d)/, MONEY = /[\d,]*\d\s?(?:만\s?|천\s?)?원(?![가-힣])/g;
/** 크게 적을 혜택: 깎아 주는 비율이나 값. 참가비, 정가, '얼마 이상'은 혜택이 아니다 */
function offOf(s) {
  const rate = RATE.exec(s); if (rate) return rate[0].trim();
  for (const m of s.matchAll(MONEY)) {
    const after = s.slice(m.index + m[0].length);
    if (/(?:참가비|회비|정가|입장료|배송비|재료비|보증금|가입비|수강료)\s?[:：]?\s?$/.test(s.slice(0, m.index)) || /^\s?(?:이상|이하|미만|→|->|=>)/.test(after)) continue;
    return m[0].trim();
  }
  return s.includes('무료') ? '무료' : '';
}
const CTA = /^(?:지금\s|바로\s|여기서\s)*(?:신청|참여|구매|예약|예매|다운로드|내려받|지원|문의|플레이|보러|확인|가입|구경|주문|시작)(?:\s?(?:하기|하세요|해\s?주세요|가기|받기))$/;
/** '일시: …'처럼 이름표를 달아 적은 칸 */
const NAMES = { when: ['일시', '시간', '날짜', '기간', '언제'], place: ['장소', '위치', '어디서'], title: ['제목', '행사명'], call: ['문의', '연락처'], keep: ['대상', '참가비', '회비', '준비물', '혜택', '내용'] };
const LABEL = new RegExp(`(?:^|[\\s,*•\\-\u0002])(${Object.values(NAMES).flat().join('|')})\\s?[:：]\\s*`, 'g');
/** 연락처 */
const CALL = /(?:문의\s?:?\s?)?(?:0\d{1,2}-?\d{3,4}-?\d{4}|[\w.+-]{1,40}@[\w-]{1,40}\.[\w.]{2,20}|https?:\/\/\S{3,300}|www\.\S{3,300})/;
const HARD = '\u0002', CUT = '\u0001', tidy = s => s.replace(/\s+/g, ' ').replace(/^[\s,.\-/|:]+|[\s,\-/|:]+$/g, '').replace(/([^.])\.$/, '$1').trim();

/** 길면 빈칸에서 둘로 나눈다. 버리지 않는다 */
function clip(v, n) {
  if (v.length <= n) return [v, ''];
  let at = v.lastIndexOf(' ', n); if (at < n / 3) at = n; if (/[\ud800-\udbff]/.test(v[at - 1])) at--; // 그림 글자를 반으로 자르지 않는다
  return [v.slice(0, at).trim(), v.slice(at).trim()];
}
/** 이름표를 단 칸들을 떼어 낸다. { rest: 나머지 글, title, place, call } */
function labelled(s) {
  const out = { rest: s, title: '', place: '', call: '' }, marks = [...s.matchAll(LABEL)]; if (!marks.length) return out;
  out.rest = s.slice(0, marks[0].index);
  marks.forEach((m, i) => {
    const body = s.slice(m.index + m[0].length, marks[i + 1]?.index ?? s.length), end = body.indexOf(HARD), v = end < 0 ? body : body.slice(0, end), is = Object.keys(NAMES).find(k => NAMES[k].includes(m[1]));
    if (tidy(v)) {
      if (is === 'place' && !out.place) { const [first, ...more] = v.split(/,(?!\d{3})\s*/); out.place = tidy(first); out.rest += HARD + more.join(', '); }
      else if (is === 'title' && !out.title) out.title = tidy(v);
      else if (is === 'call' && !out.call) out.call = '문의 ' + tidy(v);
      else out.rest += HARD + (is === 'keep' ? m[1] + ' ' : '') + v;
    }
    if (end >= 0) out.rest += body.slice(end);
  });
  return out;
}

/** 디자인의 작은 이름표에 넣을 종류. 되도록 적은 말 그대로 */
export function labelOf({ kind, title, when = '', more = '' }) {
  const said = re => re.exec([title, when, more].join(' '))?.[0] ?? '';
  if (kind === 'tease') return said(/출시|공개|오픈|개봉|발매|데뷔|개업/) || '예고';
  if (kind === 'show') return said(/콘서트|공연|음악회|전시회|전시|연주회|상영회|강연|강의|세미나|대회|축제|워크숍|발표회|모임/) || '모임';
  if (kind === 'notice') return said(/안내/) || '공지';
  if (kind === 'greet') return said(/축하/);
  return kind === 'quote' ? '' : KINDS.find(k => k[0] === kind)[1];
}

/** 적은 글을 읽는다. { kind, title, when, place, off, more, cta, days, size } */
export function readLine(text, now = new Date()) {
  let s = String(text ?? '').slice(0, 400).replace(/\r\n?/g, '\n').replace(/[ \t\u00a0]+/g, ' ').trim(), size = null;
  for (const [id, names] of SHAPES) {
    const end = new RegExp(`(?:^|\\s)(?:${names})(?:${ASK})?[.!~\\s]*$`), m = end.exec(s);
    if (m && s.slice(0, m.index).trim().length > 1) { size = id; s = s.slice(0, m.index).trim(); break; }
  }
  { const m = new RegExp(`${ASK}[.!~\\s]*$`).exec(s); if (m && s.slice(0, m.index).trim().length > 1) s = s.slice(0, m.index).trim(); }
  const whole = s; let kind = kindOf(s);
  /** 칸을 나누는 기호. 숫자 사이의 쉼표와 빗금은 그대로 둔다 */
  s = s.replace(/\n+/g, HARD).replace(/\s[/|·]\s|\|/g, HARD).replace(/([.!?])\s+/g, (_, c) => (c === '.' ? '' : c) + HARD);

  let when = ''; const own = labelled(s); let { call } = own; s = own.rest;
  if (!call) s = s.replace(CALL, v => { call = tidy(v); return ' '; }); s = s.trim();
  const found = kind === 'quote' && (/[요다까자네아어야지해!?]$/.test(whole) || !/\d|요일|주말|정오|자정/.test(whole)) ? [] : whens(s); // 날짜가 든 한마디는 문장 그대로 둔다
  if (found.length) {
    const [a, b] = found[0], cut = [[a, b]]; when = s.slice(a, b);
    if (!TIME_ONLY.test(when) && found[1] && !/\d시|:\d/.test(when) && TIME_ONLY.test(s.slice(...found[1]))) { cut.push(found[1]); when += ' ' + s.slice(...found[1]); }
    for (const [x, y] of cut.reverse()) s = s.slice(0, x) + CUT + s.slice(y);
    when = tidy(when).replace(/([^가-힣]|[일시반말주달밤낮])에$/, '$1');
  }
  if (kind === 'quote' && when && tidy(s.replaceAll(CUT, ' '))) kind = 'notice'; // 날짜가 붙은 짧은 말은 알리는 글이다
  const days = daysTo(when, now);
  /** v: 글, cut: 날짜를 떼어 낸 바로 뒤, soft: 쉼표로만 나뉜 것 */
  let parts = [], list = s.replace(/,(?!\d{3})\s*/g, HARD + ',').split(HARD);
  for (const p of list) { const soft = p[0] === ','; p.replace(/^,/, '').split(CUT).forEach((v, i) => { const t = tidy(v); if (t) parts.push({ v: t, cut: i > 0, soft: soft && !i }); else if (i > 0) return; }); }

  let cta = ''; const at = parts.findIndex((p, i) => (i || parts.length > 1) && CTA.test(p.v)); if (at >= 0) cta = parts.splice(at, 1)[0].v;
  const signs = wordsFor(kind), firm = wordsFor(kind, true).map(re => new RegExp(`(?:${re.source})[!?.~]*$`)), kindly = w => signs.some(re => re.test(w));

  let place = own.place;
  for (let i = 0; i < parts.length && !place; i++) {
    const p = parts[i], words = p.v.split(' '), n = placeHead(words, kindly), rest = words.slice(n).join(' '), others = parts.length > 1 || rest;
    if (n && others) {
      const v = bare(words.slice(0, n).join(' ')), said = /에서$/.test(words[n - 1]); if (said && /^(?:여는|열리는|하는|만나는|즐기는|펼쳐지는|함께하는)$/.test(words[n] ?? '')) continue; // '도서관에서 여는 음악회'
      if (said || (!rest && i > 0) || (p.cut && (i > 0 || n > 1 || FIRM.test(v)) && !(n === 1 && i === 0 && kindly(words[1] ?? '')))) { place = v; if (rest) p.v = rest; else parts.splice(i, 1); break; }
    }
    const k = words.findIndex((w, j) => j > 0 && /에서$/.test(w) && !/^(?:여는|열리는|하는|만나는|즐기는|펼쳐지는|함께하는)$/.test(words[j + 1] ?? '') && spot(bare(w)) && FIRM.test(bare(w)));
    if (k > 0 && words.length > 1) { place = bare(words[k]); words.splice(k, 1); p.v = words.join(' '); }
  }

  /** 제목: 종류를 알려 주는 말이 든 것, 없으면 처음 것 */
  const strong = wordsFor(kind, true); let t = parts.findIndex(p => strong.some(re => re.test(p.v))); if (t < 0) t = 0;
  let title = '', more = [];
  if (own.title) { title = own.title; more = parts; } else if (parts.length) {
    let from = t; const len = i => parts.slice(i, t + 1).map(p => p.v).join(', ').length;
    while (from > 0 && parts[from].soft && len(from - 1) <= 30) from--; // '떡볶이, 순대, 튀김 할인'은 통째로 제목이다
    if (from === t && t > 0 && !parts[t].soft && parts[t].cut && !parts[t].v.includes(' ')) from = t - 1; // '크리스마스 [24일] 이벤트'
    title = parts.slice(from, t + 1).reduce((s, p) => s + (s ? (p.soft ? ', ' : ' ') : '') + p.v, '');
    more = [...parts.slice(0, from), ...parts.slice(t + 1)];
    const words = title.split(' '); let k = -1; words.forEach((w, i) => { if (firm.some(re => re.test(w))) k = i; });
    while (k >= 0 && /^v?\d+(\.\d+)*$/.test(words[k + 1] ?? '')) k++; // '업데이트 1.4'
    const rest = words.slice(k + 1); if (k > 0 && from === t && rest.length > 1 && rest.join('').length > 3) { title = words.slice(0, k + 1).join(' '); more.unshift({ v: rest.join(' ') }); }
  }
  if (!place && more[0] && !more[0].cut) { const w = more[0].v.split(' '), n = placeHead(w, kindly); if (n === w.length) place = bare(more.shift().v); } // '크루 정모 홍대입구역 3번 출구'
  if (!title && when) { title = when; when = ''; } else if (!title && place) { title = place; place = ''; } else if (!title && call) { title = call; call = ''; }
  if (call) more.push({ v: call });
  if (!title) { title = whole.replace(/\s+/g, ' '); if (tidy(title) === when || title === when) when = ''; }
  let over; [place, over] = clip(place, 40); if (over) more.unshift({ v: over });
  [when, over] = clip(when, 60); if (over) more.unshift({ v: over });
  [title, over] = clip(title, 60); if (over) more.unshift({ v: over });
  const off = offOf(whole);
  return { kind, title, when, place, off, more: more.map(p => p.v).join(', '), cta, days, size };
}
