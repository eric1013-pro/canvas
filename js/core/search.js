// 디자인 찾기: 낱말, 비슷한 말, 첫소리, 색, 쓰는 곳, 분위기, 모양. 화면과 상관없이 돌아간다.
import { rgb } from './color.js';

const FIRST = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
/** 글을 첫소리로. 한글이 아닌 것은 작은 글자로 그대로 */
export const initials = s => [...s.toLowerCase()].map(g => { const n = g.charCodeAt(0) - 0xAC00; return n >= 0 && n < 11172 ? FIRST[n / 588 | 0] : g; }).join('');

const MIDS = 'ㅏ ㅐ ㅑ ㅒ ㅓ ㅔ ㅕ ㅖ ㅗ ㅗㅏ ㅗㅐ ㅗㅣ ㅛ ㅜ ㅜㅓ ㅜㅔ ㅜㅣ ㅠ ㅡ ㅡㅣ ㅣ'.split(' '), ENDS = ' ㄱ ㄲ ㄱㅅ ㄴ ㄴㅈ ㄴㅎ ㄷ ㄹ ㄹㄱ ㄹㅁ ㄹㅂ ㄹㅅ ㄹㅌ ㄹㅍ ㄹㅎ ㅁ ㅂ ㅂㅅ ㅅ ㅆ ㅇ ㅈ ㅊ ㅋ ㅌ ㅍ ㅎ'.split(' ');
const PAIRS = { ㅘ: 'ㅗㅏ', ㅙ: 'ㅗㅐ', ㅚ: 'ㅗㅣ', ㅝ: 'ㅜㅓ', ㅞ: 'ㅜㅔ', ㅟ: 'ㅜㅣ', ㅢ: 'ㅡㅣ', ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ' };
/** 글쇠로 누르는 차례대로 푼 낱자. '할이'는 '할인'을 적는 중이라는 것을 알아보려고 쓴다 */
export const keysOf = s => [...s.toLowerCase()].map(g => { const n = g.charCodeAt(0) - 0xAC00; return n >= 0 && n < 11172 ? FIRST[n / 588 | 0] + MIDS[(n % 588) / 28 | 0] + ENDS[n % 28] : PAIRS[g] ?? g; }).join('');

export const COLORS = [['빨강', '#E0202B'], ['주황', '#FF7A1A'], ['노랑', '#FFD21F'], ['초록', '#2C9A57'], ['하늘', '#6CC5F5'], ['파랑', '#1F5FE0'], ['보라', '#7A46E8'], ['분홍', '#FF8FB1'], ['갈색', '#7A4A2B'], ['검정', '#16151C'], ['흰색', '#FFFFFF'], ['회색', '#9A9AA2']];
/** 색을 부르는 이름 */
export function hueName(hex) {
  const [r, g, b] = rgb(hex).map(v => v / 255), hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo, l = (hi + lo) / 2;
  if (l < .13) return '검정';
  if (d < .13) return l > .84 ? '흰색' : l < .2 ? '검정' : '회색';
  const h = ((hi === r ? (g - b) / d : hi === g ? 2 + (b - r) / d : 4 + (r - g) / d) * 60 + 360) % 360;
  if (h >= 12 && h < 48 && (l < .4 || (d < .4 && l < .62))) return '갈색';
  if (h < 14 || h >= 346) return l > .72 ? '분홍' : '빨강';
  if (h < 40) return '주황';
  if (h < 66) return '노랑';
  if (h < 182) return '초록';
  if (h < 214 && l > .5) return '하늘';
  if (h < 245) return '파랑';
  if (h < 292) return '보라';
  return '분홍';
}
/** 색을 부르는 다른 말 */
const CALL = { 빨간: '빨강', 빨간색: '빨강', 빨강색: '빨강', 레드: '빨강', red: '빨강', 주황색: '주황', 오렌지: '주황', orange: '주황', 노란: '노랑', 노란색: '노랑', 노랑색: '노랑', 옐로: '노랑', yellow: '노랑', 초록색: '초록', 녹색: '초록', 연두: '초록', 연두색: '초록', 그린: '초록', green: '초록', 하늘색: '하늘', 파란: '파랑', 파란색: '파랑', 파랑색: '파랑', 남색: '파랑', 블루: '파랑', blue: '파랑', 보라색: '보라', 퍼플: '보라', purple: '보라', 분홍색: '분홍', 핑크: '분홍', 핑크색: '분홍', pink: '분홍', 브라운: '갈색', brown: '갈색', 검은: '검정', 검은색: '검정', 검정색: '검정', 까만: '검정', 까만색: '검정', 민트: '초록', 민트색: '초록', 블랙: '검정', black: '검정', 하얀: '흰색', 하얀색: '흰색', 흰: '흰색', 화이트: '흰색', white: '흰색', 그레이: '회색', gray: '회색' };
const NAMES = new Set(COLORS.map(c => c[0])), colorOf = t => CALL[t] ?? (NAMES.has(t) ? t : null);

/** 서로 통하는 말 */
const SAME = [
  '크리스마스 성탄 성탄절 xmas x-mas christmas 산타', '새해 신년 설날 구정 해피뉴이어 newyear', '추석 한가위 명절', '할로윈 핼러윈 halloween', '밸런타인 발렌타인 화이트데이 고백',
  '할인 세일 특가 행사 이벤트 쿠폰 sale', '카페 커피 음료 라떼 라테 cafe coffee', '메뉴 메뉴판 차림표 가격표', '식당 음식점 맛집 분식 요리 음식', '게임 game 플레이 인디', '업데이트 패치 새소식 버전', '출시 공개 오픈 발매 런칭 론칭',
  '예고 티저 곧공개 커밍순 teaser', '모집 구인 채용 지원 팀원 크루 길드 동아리', '초대 초대장 청첩장 invite', '결혼 웨딩 청첩장 예식 wedding', '생일 돌잔치 생일파티 birthday', '축하 기념 축하해 감사 고마워', '공지 안내 알림 notice', '휴무 휴가 쉬는날 휴업',
  '일정 스케줄 시간표 계획표 달력 캘린더 플래너', '할일 투두 체크리스트 todo 일정', '순위 랭킹 리더보드 기록 점수', '통계 그래프 차트 숫자 결산 성과', '프로필 아이콘 로고 이니셜', '배너 채널아트 현수막', '썸네일 유튜브 섬네일 thumbnail', '카드뉴스 카드 정보 꿀팁 팁', '명언 글귀 문장 한마디 인용',
  '음악 노래 콘서트 공연 연주회', '영화 시네마 상영회 드라마', '운동 스포츠 축구 농구 야구 배구 수영 달리기 헬스', '여행 관광 휴가 캠핑', '학교 공부 수업 시험 학원 교실', '어린이 아이 유아 키즈 kids', '강아지 고양이 동물 반려동물 펫', '꽃 식물 정원 플라워', '우주 행성 별 로켓 space',
  '귀여운 귀여움 깜찍 아기자기 큐트', '깔끔한 깔끔함 심플 단순 미니멀 모던', '고급 고급스러운 럭셔리 우아 금색 골드 금빛', '따뜻함 따뜻한 포근한 베이지 크림색 아이보리', '레트로 복고 옛날 빈티지 뉴트로', '감성 감성적인 잔잔 차분함 조용', '힙함 힙한 트렌디 스트릿', '전통 한국 한복 한옥 동양', '도트 픽셀 pixel 8비트', '네온 사이버 사이버펑크 neon', '만화 웹툰 코믹 팝아트', '판타지 마법 rpg 중세', '사진 포토 화보 룩북 photo', '방송 스트리밍 트위치 치지직 라이브',
].map(l => l.split(' '));

const tight = s => s.toLowerCase().replace(/\s+/g, ''), WORDS = new Set(SAME.flat());
/** 무엇을 만드는지를 이르는 말. 주제와 함께 적으면 맞지 않아도 빼지 않고, 맞으면 앞에 놓는다 */
const FORMAT = '포스터 카드 카드뉴스 배너 썸네일 스토리 전단 전단지 안내문 표지 홍보물 이미지 그림 디자인 템플릿 양식 시안 도안'.split(' '), FORMAT_KEYS = FORMAT.map(keysOf);
/** 띄어쓰기를 뺀 글(text)과 낱말이 시작하는 자리(at) */
function field(s) {
  let text = ''; const at = new Set();
  for (const w of s.toLowerCase().split(/\s+/)) for (const m of w.matchAll(/[0-9a-z가-힣ㄱ-ㅣ]+|[^0-9a-z가-힣ㄱ-ㅣ]+/g)) { at.add(text.length); text += m[0]; }
  return { text, at };
}
/** 낱말의 처음부터 맞으면 2, 한 낱말의 가운데면 1. 가운데에서 시작해 다음 낱말로 걸치면('축하와 인사'의 '와인') 0 */
function meet(f, t) {
  let best = 0;
  for (let i = f.text.indexOf(t); i >= 0; i = f.text.indexOf(t, i + 1)) { if (f.at.has(i)) return 2; let over = false; for (const p of f.at) if (p > i && p < i + t.length) over = true; if (!over) best = 1; }
  return best;
}
/** items: { id, name, use, useName, famName, mood, tags, size, words, board(판의 다른 이름), colors(색 묶음마다의 색이나 색 이름), start(처음 색 묶음) } */
export const makeIndex = items => items.map((item, order) => {
  const heads = [item.name, ...item.name.split(' '), ...item.tags, item.useName, item.famName, ...item.mood].map(tight);
  return { item, order, name: field(item.name), tags: item.tags.map(field), kind: [item.useName, item.famName, ...item.mood].map(field), text: item.words.map(field), board: item.board ?? [], heads: [...new Set(heads.map(initials))], hues: item.colors.map(l => new Set(l.map(c => c[0] === '#' ? hueName(c) : c))) };
});
const most = (list, t) => { let n = 0; for (const f of list) { n = Math.max(n, meet(f, t)); if (n === 2) break; } return n; };
function hit(e, t) {
  const name = meet(e.name, t); if (name === 2) return e.name.text.startsWith(t) ? 12 : 10;
  if (e.tags.some(x => x.text === t)) return 9;
  if (name) return 8;
  const tag = most(e.tags, t); if (tag === 2) return 7;
  if (most(e.kind, t) === 2) return 6;
  if (tag) return 5;
  const said = most(e.text, t); if (said === 2) return 3;
  if (e.board.some(x => x.startsWith(t))) return 2;
  return said && t.length > 1 ? 1.5 : 0;
}
/** 적는 중인 낱말: 낱자가 낱말의 앞부분과 맞는지 */
function half(e, keys) {
  e.keys ??= [[...[e.name, ...e.tags, ...e.kind]], e.text].map(l => l.flatMap(f => [...f.at].map(i => keysOf(f.text.slice(i, i + 12)))));
  return e.keys[0].some(k => k.startsWith(keys)) ? 5 : e.keys[1].some(k => k.startsWith(keys)) || e.board.some(x => keysOf(x).startsWith(keys)) ? 2 : 0;
}
/** 뒤에 다른 글자가 붙으면 딴말이 되는 것: 아이콘, 크루즈, 초대형 */
const BARE = new Set(['아이', '크루', '초대', '인디', '지원', '정보', '기록']);
const alikeTo = t => SAME.filter(l => l.some(w => w === t || (t.length > 1 && (w.startsWith(t) || (w.length > 1 && !BARE.has(w) && t.startsWith(w)))))).flat();
/** 통하는 말은 낱말의 처음부터 맞을 때만, 두 글자까지는 낱말 전체가 맞을 때만 친다. '별'이 '특별'과, '아이'가 '아이콘'과 맞지 않게 */
function alikeHit(e, x) {
  const ok = f => { for (const i of f.at) if (f.text.startsWith(x, i) && (x.length > 2 || i + x.length === f.text.length || f.at.has(i + x.length))) return true; return false; };
  return ok(e.name) ? 10 : e.tags.some(ok) ? 7 : e.kind.some(ok) ? 6 : e.text.some(ok) ? 3 : e.board.includes(x) ? 2 : 0;
}
/** 찾는 말을 낱말로. '쉬는 날'처럼 통하는 말에 있는 것은 한 낱말로 본다 */
const wordsIn = q => { const all = q.slice(0, 80).toLowerCase(); return (WORDS.has(tight(all)) ? [tight(all)] : all.split(/\s+/).filter(Boolean)).map(raw => { const t = /[가-힣]/.test(raw) ? raw.replace(/[ㄱ-ㅣ]+$/, '') : raw; return { raw, t, color: colorOf(t), first: /^[ㄱ-ㅎ]+$/.test(t), like: alikeTo(t), format: FORMAT.includes(t) }; }); };
/** 마지막 낱말을 아직 적는 중이라고 볼 때 */
function unfinished(w) {
  const keys = keysOf(w.raw), near = x => keysOf(x).startsWith(keys);
  return { ...w, keys, color: w.color ?? colorOf([...NAMES, ...Object.keys(CALL)].find(near) ?? ''), like: SAME.filter(l => l.some(near)).flat(), format: FORMAT_KEYS.some(k => k.startsWith(keys)) };
}
/** 서로 다른 구성의 수. 크기만 다른 것은 하나로 센다 */
const kinds = l => new Set(l.map(r => r.item.key ?? r.item.id)).size;
/** 맞는 것을 잘 맞는 순서로. pal: 찾는 색이 든 색 묶음의 번호(없으면 null) */
export function search(index, o = {}) {
  const words = wordsIn(o.q ?? ''), got = look(index, o, words);
  if (!words.length || kinds(got) >= 4) return got;
  /** 주제가 있으면 '포스터' 같은 말은 맞지 않아도 된다 */
  const loose = l => l.some(w => w.format) && l.some(w => !w.format) ? look(index, o, l.map(w => ({ ...w, extra: w.format }))) : [];
  const more = loose(words); if (kinds(more) > kinds(got)) return more;
  if (got.length) return got;
  const now = [...words.slice(0, -1), unfinished(words.at(-1))], typed = look(index, o, now);
  return typed.length ? typed : loose(now);
}
function look(index, { use, mood, color, size }, words) {
  const out = [];
  for (const e of index) {
    if ((use && e.item.use !== use) || (mood && !e.item.mood.includes(mood)) || (size && e.item.size !== size)) continue;
    const want = [color, ...words.map(w => w.color)].filter(Boolean), fit = s => want.every(c => s.has(c)), first = e.item.start ?? 0, all = !want.length ? -1 : e.hues[first] && fit(e.hues[first]) ? first : e.hues.findIndex(fit);
    const at = all < 0 && color ? e.hues.findIndex(s => s.has(color)) : all;
    if (color && at < 0) continue;
    let sum = 0;
    const fits = words.every(w => {
      let n = hit(e, w.t);
      if (w.first) n = Math.max(n, e.heads.some(h => h.startsWith(w.t)) ? 8 : 0);
      if (w.color && all >= 0) n = Math.max(n, 5);
      if (!n && w.keys) n = half(e, w.keys);
      n = Math.max(n, ...w.like.map(x => alikeHit(e, x) * .6));
      sum += n; return n > 0 || w.extra;
    });
    if (fits) out.push({ item: e.item, pal: at >= 0 ? at : null, score: sum, order: e.order });
  }
  return out.sort((a, b) => b.score - a.score || a.order - b.order);
}
