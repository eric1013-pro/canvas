// 자동 만들기에 쓰는 디자인과, 그 디자인의 글마다 무엇이 들어가는지.
// '종류들 | 글의 자리(디자인에 처음 나오는 차례대로) | 주제'. 종류는 잘 어울리는 것부터, 끝의 ~는 어느 종류에나 무난하다는 뜻.
// 주제가 적힌 디자인은 그 주제가 글에 있을 때만 내놓는다(여럿이면 하나만 맞아도 된다).
// 자리: t 제목, w 언제(a 날짜, b 시각), p 어디서, o 혜택, m 덧붙일 말, c 단추, k 종류 이름, d 남은 날
//   *를 붙이면 다른 데 못 들어간 내용까지 모은다. 넣을 것이 없으면 그 글을 없앤다. ?도 없으면 없앤다. !는 없으면 이 디자인을 내놓지 않는다. <4는 네 글자 폭보다 길면 내놓지 않는다. /는 앞의 것이 없을 때 넣을 것
//   대문자(W P M)는 그 내용이 있을 때만 남는 이름표(=뒤에 다른 말을 적으면 그 말로), .은 늘 그대로 두는 장식, x는 늘 없앰, -는 예시로 남김
import { build, designOf } from './index.js';
import { sizesOf } from './find.js';

const TABLE = {
  'pixel-hello': 'update tease event notice | w*/k t c | game',
  'pixel-start': 'tease update event | t wpm* x',
  'pixel-talk': 'quote notice greet | x t',
  'shadow-oath': 'tease show event | t wpm*',
  'shadow-letter': 'notice update event tease | t wp* m/c',
  'shadow-gate': 'tease update event | t wpm*',
  'shadow-verse': 'quote | t x',
  'jelly-title': 'event tease update recruit | t w/c',
  'jelly-party': 'event greet | t wpm* c | birthday',
  'jelly-gang': 'recruit event invite | t wpm*! c',
  'jelly-strip': 'event recruit show update | t wpm* | game',
  'space-launch': 'tease update event | d t wpm*',
  'space-orbit': 'quote | t',
  'space-quiet': 'show event tease invite | t wpm* | music',
  'space-beam': 'show recruit tease | t wpm*',
  'cyber-drive': 'show tease event | t wpm*',
  'cyber-hud': 'tease event update | t wpm* x x',
  'cyber-glitch': 'sale | o wp*/k t c',
  'cyber-wire': 'show tease event | t wpm*',
  'sport-squad': 'recruit event | t k wpm* | sport',
  'sport-goal': 'show quote recruit | t | sport',
  'swiss-number': 'sale event | w/k x o tpm*',
  'swiss-concert': 'show invite event recruit notice ~ | t W w? P p? M=안내 m?',
  'swiss-line': 'notice event recruit show tease update sale ~ | t wpm*',
  'bauhaus-show': 'show event tease invite ~ | t x wpm*',
  'bauhaus-tile': 'invite show event recruit | t wp* m?',
  'bauhaus-circle': 'quote | t x',
  'brutal-drop': 'sale tease event | t o/k wpm*',
  'brutal-open': 'recruit event | t w! p! m! c',
  'brutal-window': 'notice update event quote ~ | . . t wpm*',
  'magazine-words': 'quote | . t x',
  'magazine-issue': 'notice recruit event update | t x wpm* c',
  'mono-still': 'quote greet | t x',
  'mono-frame': 'show quote tease | t wpm*',
  'mono-wedding': 'invite | t - - wpm* | wedding',
  'mono-away': 'notice greet quote invite ~ | t wpm*',
  'mono-note': 'quote notice show | t wpm*',
  'retro-sunset': 'show event tease | t wpm*',
  'retro-groove': 'show invite event | t wpm* | music',
  'retro-bus': 'recruit event | t wpm* | travel',
  'retro-thanks': 'greet quote | t wpm*',
  'popart-boom': 'tease update event sale quote | t wpm*',
  'popart-shout': 'notice event greet recruit | x t wpm*',
  'popart-sale': 'sale | o w/k tpm*',
  'popart-win': 'greet | t wpm*',
  'paper-hill': 'event invite show recruit | t wpm* | outdoor',
  'paper-nest': 'greet invite | t | baby',
  'paper-mail': 'invite greet event | t wpm*',
  'paper-hang': 'quote greet | t',
  'paper-cloud': 'quote show notice | t wpm*',
  'hanji-san': 'show tease quote | t^ x wpm*',
  'hanji-bow': 'greet | t wpm* | newyear',
  'hanji-brush': 'quote greet notice | t wpm*',
  'hanji-notice': 'recruit | t wpm*! x',
  'hanji-moon': 'show greet event | t wpm*',
  'hanji-family': 'invite | t m? wp* | baby',
  'note-shout': 'notice event recruit update ~ | t wpm*!',
  'note-band': 'recruit show | t wpm*',
  'chalk-class': 'recruit show notice | x t wp* m?',
  'chalk-grad': 'greet | t wpm* | grad',
  'chalk-dday': 'tease notice event | t d wpm*',
  'botanic-wreath': 'invite greet show | x t wpm*',
  'botanic-bloom': 'show event | t wpm* | spring flower',
  'botanic-soap': 'sale tease notice recruit ~ | t wpm*',
  'kids-party': 'invite greet event | t wpm* | birthday',
  'kids-class': 'recruit show event | t wpm* c | kids',
  'kids-praise': 'greet | t wpm*',
  'kids-zoo': 'event show | t wpm* | zoo',
  'kids-read': 'show recruit | t wpm* | book',
  'cafe-new': 'sale tease event | t wpm* o/k | cafe',
  'cafe-sign': 'notice tease | t wpm* | cafe',
  'cafe-stain': 'quote | t x',
  'cafe-strip': 'sale notice tease event | t wpm* | cafe',
  'market-plus': 'sale event | o t wpm*',
  'market-fish': 'event sale show | t m? wp* | market',
  'market-moving': 'sale notice event | t wpm* | moving shop',
  'ticket-show': 'show invite event | k t W=날짜 a? B=시간 b? P=장소 p?',
  'ticket-coupon': 'sale event | o t wpm* .',
  'ticket-roll': 'show event invite recruit | . t wpm*',
  'neon-open': 'tease notice event show | t wpm*',
  'neon-heart': 'greet quote | t wpm* | love',
  'neon-arrow': 'tease event sale update quote | t wpm*<14',
  'neon-song': 'recruit show | t w! p! m! c | music',
  'neon-band': 'show tease event ~ | t wpm*',
  'cinema-film': 'tease show | x t pm* w?',
  'cinema-clap': 'tease notice recruit | t wpm* | film',
  'cinema-award': 'invite event greet show | t m? wp*',
  'cinema-subtitle': 'quote | t',
  'cinema-seat': 'recruit show invite | t wpm* x | film',
  'cinema-premiere': 'show invite event | t wpm*',
  'season-xmas': 'greet event | t wpm* | xmas',
  'season-lunar': 'greet | t wpm* | newyear',
  'season-love': 'greet sale event | t wpm* | love',
  'season-spooky': 'event invite show | t wpm* | halloween',
  'season-moon': 'greet | x t | chuseok',
  'season-summer': 'notice event | t wpm* | summer',
  'season-autumn': 'show recruit event | t wpm* | autumn',
  'photo-line': 'quote greet | t',
  'photo-arch': 'show invite | t wpm*',
  'photo-trip': 'tease quote recruit | t wpm* | travel',
  'aurora-meet': 'invite recruit show event ~ | t wpm* x',
  'aurora-words': 'quote greet | t x',
  'aurora-wide': 'update tease notice event ~ | t wpm*',
  'memphis-party': 'invite show event recruit ~ | t wpm*',
  'memphis-sale': 'sale | t o wpm*',
  'memphis-hello': 'greet recruit invite event | t wpm*',
  'memphis-tape': 'show tease | t wpm* | music',
  'studio-tease': 'tease update event | t pm* w?',
  'studio-out': 'tease update event | t wpm*/c',
  'studio-strip': 'recruit update tease notice | t wpm* | game',
  'toy-city': 'tease event update | t wpm*',
  'toy-open': 'tease sale event notice | t wpm* | shop',
  'toy-strip': 'update recruit tease event | t wpm*',
  'xmas-snowman': 'greet event | t wpm* | xmas',
  'xmas-event': 'event sale greet | t wpm* | xmas',
  'xmas-sale': 'sale | t o pm* w? | xmas',
  'xmas-wreath': 'invite show greet | t wpm* x | xmas',
  'xmas-tree': 'greet show quote tease | t wpm* | xmas',
  'xmas-yearend': 'invite greet event | t wpm* | yearend xmas',
  'xmas-thanks': 'greet | t m? wp* | yearend xmas',
  'xmas-sunrise': 'greet | t pm* w? | newyear',
  'xmas-strip': 'sale notice event tease | t wpm* | xmas',
  'town-academy': 'recruit show notice | k t w? p? m? | study kids',
  'town-florist': 'sale tease notice | t m? w? p? | flower',
  'town-pet': 'notice | t m? wp* x | dog',
  'town-book': 'recruit show | x x x x x t wpm* | book',
  'town-flea': 'event sale show | t m? wp* x | market',
  'town-strip': 'sale notice tease | t wpm* | shop',
  'office-seminar': 'show recruit notice update ~ | k t m? wp*',
  'office-strip': 'notice recruit update tease ~ | t wpm*',
};

const LETTER = /^([twabpomckd]+)(\^?)(\*?)([?!]?)(?:<(\d+))?$/, LABEL = /^([WPMB])(?:=(\S+))?$/;
/** 자리 하나를 읽는다: { from, up(세로쓰기), rest(남은 것까지), drop(없으면 없앰), must(없으면 안 됨), most(가장 긴 폭) } 또는 { from: '', keep | fixed | gone } 또는 { from: '', of, text } */
function parse(word) {
  if (word === '-') return [{ from: '', keep: true }]; if (word === '.') return [{ from: '', fixed: true }]; if (word === 'x') return [{ from: '', gone: true }];
  const name = LABEL.exec(word); if (name) return [{ from: '', of: name[1].toLowerCase(), text: name[2] }];
  return word.split('/').map(w => { const m = LETTER.exec(w); if (!m) throw new Error('모르는 자리: ' + word); return { from: m[1], up: !!m[2], rest: !!m[3], drop: (!!m[3] && m[4] !== '!') || m[4] === '?', must: m[4] === '!', most: Number(m[5] ?? 0) }; });
}
/** 디자인마다 { kinds, any, at, topics } */
export const SLOTS = Object.fromEntries(Object.entries(TABLE).map(([key, line]) => { const [kinds, at, topics = ''] = line.split('|').map(s => s.trim().split(' ').filter(Boolean)); return [key, { kinds: kinds.filter(k => k !== '~'), any: kinds.includes('~'), at: at.map(parse), topics: topics || [] }]; }));

const flat = s => s.replace(/\s+/g, ''), mine = new Map(), every = new Map();
/** 이 크기의 디자인에 나오는 글: 빈칸과 줄바꿈을 뺀 글 → 적힌 그대로. 크기에 따라 줄만 다르게 나눈 글은 같은 글이다 */
export function textsIn(design) {
  if (!mine.has(design.id)) mine.set(design.id, new Map(build(design).flatMap(p => p.layers).filter(l => l.type === 'text').map(l => [flat(l.v), l.v])));
  return mine.get(design.id);
}
/** 처음 크기에 나오는 차례대로, 그다음 다른 크기에만 있는 것까지, 서로 다른 글 */
export function textsOf(design) {
  if (!every.has(design.key)) { const all = new Map(); for (const d of [designOf(design.key), ...sizesOf(design)]) for (const [k, v] of textsIn(d)) if (!all.has(k)) all.set(k, v); every.set(design.key, [...all.values()]); }
  return every.get(design.key);
}
/** 자리표의 차례대로, 이 크기에 적힌 그대로의 글. 이 크기에 없으면 undefined */
export const placesIn = design => textsOf(design).map(v => textsIn(design).get(flat(v)));
