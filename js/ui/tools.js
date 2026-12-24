// 도구 첫 화면: 로고, 아이콘, 색, 글꼴, 내 브랜드
import { h, choices, figure } from './dom.js';

/** 화면, 이름, 하는 일, 바탕색, 그림 색, 작은 그림(120칸) */
export const TOOLS = [
  ['logo', '로고 만들기', '이름을 적으면 로고 24가지가 나옵니다.', '#1F75FF', '#FFFFFF', 'M14 14H56V56A42 42 0 0 1 14 14ZM64 56A42 42 0 0 1 106 14V56ZM56 64V106H14A42 42 0 0 1 56 64ZM64 64H106A42 42 0 0 1 64 106Z'],
  ['icon', '앱 아이콘', '앱과 웹에 쓸 크기를 한 번에 만듭니다.', '#0B0A16', '#FFC92B', 'M30 8H90A22 22 0 0 1 112 30V90A22 22 0 0 1 90 112H30A22 22 0 0 1 8 90V30A22 22 0 0 1 30 8ZM60 30L51 51L30 60L51 69L60 90L69 69L90 60L69 51Z'],
  ['color', '색 조합', '색 하나나 사진에서 어울리는 색을 찾습니다.', '#FFC92B', '#0B0A16', 'M8 34L30 28.500V91.500L8 97ZM35 27.300L57 21.800V84.800L35 90.300ZM62 20.500L84 15V78L62 83.500ZM89 13.800L111 8.300V71.300L89 76.800Z'],
  ['font', '글꼴 짝', '제목과 본문에 어울리는 글꼴을 봅니다.', '#FF4A28', '#0B0A16', 'M8 24H66V40H45V100H29V40H8ZM62 58H112V68H92V100H81V68H62Z'],
  ['brand', '내 브랜드', '이름, 로고, 색을 묶어 디자인에 입힙니다.', '#18794D', '#FFFFFF', 'M14 26L60 10L106 26V62C106 88 86 104 60 114C34 104 14 88 14 62ZM60 38L53 54L36 56L49 67L45 84L60 75L75 84L71 67L84 56L67 54Z'],
];
const mine = app => TOOLS.filter(([id]) => app.has(id));
/** 도구마다 큰 단추 하나 */
export const toolCards = app => h('div', { class: 'toolbox' }, mine(app).map(([id, label, line, bg, ink, d]) => h('button', { type: 'button', onclick: () => app.go(id) }, h('span', { class: 'sq', vars: { background: bg } }, figure(120, 120, [[ink, d]])), h('span', {}, h('b', {}, label), h('small', {}, line)))));
/** 도구를 오가는 단추 */
export const toolTabs = (app, at) => { const seg = choices(mine(app).map(([id, label]) => ({ id, label })), at, id => app.go(id)); seg.classList.add('tabs', 'row'); return seg; };

export const toolsView = app => ({ el: h('div', { class: 'page' }, h('h1', {}, '무엇을 도와드릴까요?'), toolCards(app)) });
