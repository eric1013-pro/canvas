// 첫 화면에 거는 디자인. 작은 그림도 이 차례로 앞쪽에 모은다
/** 쓰는 곳마다 보여 줄 그림 */
export const FACES = { card: 'office-deck', poster: 'magazine-cover', thumb: 'popart-boom', banner: 'memphis-tape', story: 'space-launch', game: 'pixel-hello', notice: 'neon-open', recruit: 'brutal-open', sale: 'cafe-new', invite: 'botanic-wreath', greet: 'xmas-snowman', quote: 'hanji-brush', plan: 'note-todo', menu: 'chalk-menu', rank: 'sport-score', profile: 'sport-player' };
/** 첫 화면의 벽 */
export const SHOWN = ['shadow-oath', 'jelly-title', 'retro-sunset', 'hanji-san', 'xmas-wreath', 'kids-zoo', 'bauhaus-show', 'neon-noodle', 'paper-nest', 'mono-wedding', 'data-rise', 'toy-city', 'market-fish', 'cyber-drive', 'botanic-bloom', 'aurora-app'];
export const FRONT = [...new Set([...Object.values(FACES), ...SHOWN])];
