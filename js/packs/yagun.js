// YAGUN STUDIO의 두 게임을 작품으로. 만든 사람에게 이름과 게임을 써도 된다는 허락을 받았다(2026-12-24).
// 그림은 모두 새로 그린 것이고, 게임의 그림이나 문장은 쓰지 않는다.
import { tools } from '../render/art.js';
import { STICKERS } from '../render/shapes.js';
import { mix, onColor } from '../core/color.js';
import { T as five } from '../templates/slant.js';
import { T as shout } from '../templates/comic.js';
import { T as forecast } from '../templates/weather.js';
import { T as card } from '../templates/card.js';
import { T as film } from '../templates/film.js';
import { S } from '../templates/page.js';
import { one } from '../templates/kit.js';

const none = { main: { texts: {} } };
/** 스티커를 작품의 그림으로 */
const own = (owner, name, color) => { const tone = { c: color, d: mix(color, '#0B0A16', .28), o: onColor(color), l: '#FFFFFF', k: '#0B0A16' }; return tools.parts(owner, 100, 100, STICKERS[name].parts.map(([t, d]) => [d, tone[t] ?? t])); };
const images = { hero: null, cast: [], screens: [] };

/** 크루용은 이 값을 그대로 쓰고, 비공개 페이지는 저장소에 처음 넣을 때 썼다 */
export const WORKS = [
  { id: 'yweather', name: '한국 날씨에서 살아남기', kind: '날씨 생존 게임', state: '플레이 가능', private: false, dark: '#1B3A7A', bright: '#FFD23F', order: 5, line: '오늘 서울 날씨가 곧 난이도', intro: 'YAGUN STUDIO가 만든 웹 게임입니다. 진짜 서울 날씨가 게임에 들어오고, 우비를 입은 아이가 그 속에서 버팁니다.',
    features: [{ t: '진짜 날씨', d: '지금 서울의 날씨가 들어옵니다' }, { t: '함께 겨루기', d: '1대1과 2대2로 겨룹니다' }, { t: '주간 랭킹', d: '한 주의 기록을 견줍니다' }], cta: '바로 플레이', url: 'gunhe7.github.io/korean-weather-survival', images },
  { id: 'yshadows', name: 'SHADOWS', kind: '추리 대전 게임', state: '플레이 가능', private: false, dark: '#2B1650', bright: '#E9B949', order: 6, line: '열둘 가운데 진짜는 둘뿐', intro: 'YAGUN STUDIO가 만든 웹 게임입니다. 열두 그림자 가운데 숨은 둘을 상대보다 먼저 짚어 내면 이깁니다.',
    features: [{ t: '열두 그림자', d: '숨은 둘을 먼저 짚어 냅니다' }, { t: '단계 모드', d: '혼자서 열 단계를 오릅니다' }, { t: '친구와 대전', d: '친구를 불러 겨룹니다' }], cta: '바로 플레이', url: 'gunhe7.github.io/seven-shadows', images },
];

export default [
  { id: 'yweather', maker: 'YAGUN STUDIO', hero: 'yw:coat', cast: ['yw:coat'], paper: '#A9D8FF', best: ['weather', 'hills'], drops: ['yw:snow', 'yw:umbrella', 'yw:sun'], sign: 'yw:umbrella',
    art: { 'yw:coat': own('yweather', 'coat', '#FFC92B'), 'yw:snow': own('yweather', 'snow', '#BFE2FF'), 'yw:umbrella': own('yweather', 'umbrella', '#FF5A4E'), 'yw:sun': own('yweather', 'sun', '#FFC92B') },
    copy: {
      slant: five(['오늘 날씨에서\n살아남기', '비 오는 날엔\n비가 옵니다'], ['진짜 서울\n날씨', '지금 창밖의 날씨가\n게임에 들어옵니다'], ['우비 하나로\n버티기', '눈과 비와 바람을\n피하세요'], ['버텨!', '오늘은 몇 점일까'], '주소만 열면 시작됩니다'),
      comic: shout('버텨!', S('우산은 두고 왔는데')), stamps: none,
      weather: forecast('우리 동네', '눈과 비가 함께 쏟아집니다', '우비를 꼭 챙기세요', '날씨 게임, {state}', 'own'),
      card: card('우비 입은 아이', '방수', '비를 맞아도 끄떡없다.', [['우산', 20], ['장화', 80], ['버티기', 95]]),
      film: film('여기까지 버텼다!', '{name}, 장면 고르는 중'),
    } },
  { id: 'yshadows', maker: 'YAGUN STUDIO', hero: 'ys:hood', cast: ['ys:hood', 'ys:red'], paper: '#C9B6F2', best: ['silhouette', 'card'], scene: 'scene:hall', drops: ['ys:orb', 'ys:gold', 'ys:candle'], sign: 'ys:orb',
    art: { 'ys:hood': own('yshadows', 'hood', '#2D4DC4'), 'ys:red': own('yshadows', 'hood', '#C22B33'), 'ys:orb': own('yshadows', 'orb', '#7A4DFF'), 'ys:gold': own('yshadows', 'orb', '#E9A93B'), 'ys:candle': own('yshadows', 'candle', '#F4E3C0') },
    copy: {
      slant: five(['둘만\n진짜다', '열두 그림자가\n숨은 방'], ['먼저 짚는\n쪽이 이긴다', '숨은 둘을\n상대보다 먼저'], ['혼자서도\n열 단계', '차근차근\n익히세요'], ['거기!', '진짜를 찾았다'], '친구를 불러 겨뤄 보세요'),
      comic: shout('거기!', S('틀렸어, 옆이야')), stamps: none,
      silhouette: one({ title: '누가\n진짜일까', sub: '열두 그림자 가운데 둘' }),
      weather: forecast('그림자의 방', '구슬이 하나씩 켜집니다', '아무도 믿지 마세요', '{name}, {state}', 'own'),
      card: card('파란 두건', '숨기', '숨은 쪽이 먼저 웃는다.', [['발소리', 5], ['눈치', 90], ['촛불', 60]]),
      film: film('들킨 장면은 여기!', '{name}, 장면 고르는 중'),
    } },
];
