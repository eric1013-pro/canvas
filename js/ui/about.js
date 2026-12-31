// 이용 안내: 작업이 남는 곳, 만든 것 쓰기, 글꼴의 사용 허락, 만든 곳
import { h } from './dom.js';
import { openDialog } from './dialog.js';
import { openTheme } from './skins.js';
import { FONTS, licenseFile } from '../render/fonts.js';

const USE = ['여기서 만든 그림과 로고는 홍보와 판매를 포함해 자유롭게 쓸 수 있습니다. 출처를 적지 않아도 됩니다.',
  '예시로 담긴 꽥꽥 특공대, DKO, YAGUN STUDIO의 게임은 이름과 그림이 각각 만든 곳의 것입니다. 그 작품을 알리는 데에만 써 주세요.',
  '사진과 글은 쓸 권리가 있는 것만 넣어 주세요.',
  '로고는 정해진 구성에서 나오므로 다른 사람의 로고와 비슷할 수 있습니다. 상표로 쓰려면 같은 로고가 있는지 먼저 확인하세요.'];

/** 글꼴 하나의 사용 허락 글 */
function openLicense(app, [key, name]) {
  openDialog(app.root, { title: name, build(close) {
    const text = h('pre', { tabIndex: 0, 'aria-label': name + ' 사용 허락 글' }, '불러오는 중입니다.');
    fetch(new URL(`../../${licenseFile(key)}`, import.meta.url)).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.text(); }).then(t => { text.textContent = t; }, () => { text.textContent = '사용 허락 글을 불러오지 못했습니다. 연결을 확인하고 다시 눌러 주세요.'; });
    return [text, h('div', { class: 'end' }, h('button', { type: 'button', class: 'btn', onclick: () => close() }, '닫기'))];
  } });
}

/** app.guide: 여는 곳마다 다른 부분. kept: [[제목, [글, ...]], ...], links: [[이름, 주소], ...]. arg.at: 바로 보여 줄 자리(fonts) */
export function aboutView(app, arg) {
  const { kept = [], links = [] } = app.guide ?? {}, part = (title, lines, ...more) => h('section', {}, h('h2', {}, title), lines.map(t => h('p', {}, t)), more);
  const fonts = part('글꼴', [`담긴 글꼴 ${FONTS.length}종은 모두 SIL Open Font License 1.1을 따릅니다. 그림과 로고에 넣어 상업적으로도 쓸 수 있고, 글꼴 파일만 따로 파는 것은 안 됩니다. 이름을 누르면 사용 허락 글이 나옵니다.`],
    h('div', { class: 'seg fonts' }, FONTS.map(f => h('button', { type: 'button', onclick: () => openLicense(app, f) }, f[1])))); fonts.dataset.at = 'fonts';
  const made = part('만든 곳', ['CANVAS는 THRE3RIC STUDIO가 만들었습니다. "한국 날씨에서 살아남기"와 "SHADOWS"는 YAGUN STUDIO의 게임이고, 허락을 받아 담았습니다.'],
    !!links.length && h('div', { class: 'seg' }, links.map(([name, href]) => h('a', { class: 'btn w', href, target: '_blank', rel: 'noopener' }, name))));
  return {
    label: '이용 안내', el: h('div', { class: 'page about' }, h('h1', {}, '이용 안내'), kept.map(([title, lines]) => part(title, lines)), part('만든 그림과 로고 쓰기', USE), part('테마', ['화면의 색을 초록과 분홍 가운데 고를 수 있습니다. 고른 색은 이 브라우저에 남습니다.'], h('div', { class: 'seg' }, h('button', { type: 'button', class: 'btn w', onclick: () => openTheme(app) }, '테마 바꾸기'))), fonts, made),
    ready() { if (arg?.at === 'fonts') requestAnimationFrame(() => fonts.scrollIntoView({ block: 'start' })); },
  };
}
/** 홈 맨 아래의 길 */
export const foot = app => h('footer', { class: 'foot' }, h('span', {}, 'THRE3RIC STUDIO'), h('button', { type: 'button', onclick: () => openTheme(app) }, '테마 바꾸기'), h('button', { type: 'button', onclick: () => app.go('about') }, '이용 안내'), h('button', { type: 'button', onclick: () => app.go('about', { at: 'fonts' }) }, '글꼴과 저작권'));
