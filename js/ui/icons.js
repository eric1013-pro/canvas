// 단추에 붙는 선 아이콘(24칸)
import { h, icon } from './dom.js';

export const ICON = {
  home: 'M4 11 12 4l8 7v9h-6v-6h-4v6H4z', grid: 'M4 4h6v8H4zM14 4h6v5h-6zM14 13h6v7h-6zM4 16h6v4H4z', tool: 'M5 19 14 10M12 4l8 8M15 4l5 5M4 20l2-5 3 3z', box: 'M4 8h16v12H4zM3 4h18v4H3zM9.500 12.500h5',
  find: 'M10.500 4a6.500 6.500 0 1 0 0 13a6.500 6.500 0 1 0 0-13zM15.500 15.500l5 5', plus: 'M12 4v16M4 12h16', go: 'M5 12h14M13 6l6 6-6 6', save: 'M12 4v11M7 10.500l5 5 5-5M4 20h16', send: 'M4 11.500 20 4l-5.500 16L11 13.500z', filter: 'M4 7h16M7 12h10M10 17h4',
};
/** 큰 단추의 끝에 붙는 비스듬한 칸 */
export const cell = name => h('i', { class: 'cell' }, icon(ICON[name]));
