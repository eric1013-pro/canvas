// 첫 화면에 거는 디자인. 작은 그림도 이 차례로 앞쪽에 모은다
/** 첫머리에서 손에 쥔 카드 다섯 장. 왼쪽부터. 그림은 tools/pictures.mjs가 app/brand/에 크게 만든다 */
export const HELD = ['toy-city', 'retro-sunset', 'cyber-drive', 'sport-squad', 'kids-zoo'];
/** 쓰는 곳마다 하나씩 */
export const FACES = { card: 'office-deck', poster: 'magazine-cover', thumb: 'popart-boom', banner: 'memphis-tape', story: 'space-launch', game: 'pixel-hello', notice: 'neon-open', recruit: 'brutal-open', sale: 'cafe-new', invite: 'botanic-wreath', greet: 'xmas-snowman', quote: 'hanji-brush', plan: 'note-todo', menu: 'chalk-menu', rank: 'sport-score', profile: 'sport-player' };
/** 첫 화면의 벽. 차례는 화면의 폭이 달라져 줄 수가 바뀌어도 줄의 끝이 고르게 맞도록 골랐다. 바꾸면 끝이 들쭉날쭉해지지 않는지 본다 */
export const SHOWN = ['shadow-oath', 'jelly-title', 'retro-sunset', 'magazine-cover', 'xmas-wreath', 'kids-zoo', 'pixel-hello', 'toy-city', 'hanji-san', 'aurora-app', 'market-fish', 'neon-noodle', 'botanic-bloom', 'bauhaus-show', 'cyber-drive', 'mono-wedding', 'paper-nest', 'data-rise'];
export const FRONT = [...new Set([...Object.values(FACES), ...SHOWN])];
