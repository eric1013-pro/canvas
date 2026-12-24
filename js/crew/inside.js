// 카카오톡 같은 앱 안의 브라우저로 열었을 때의 안내. 거기서는 파일이 저장되지 않거나 작업이 따로 남는 일이 많다.
import { h } from '../ui/dom.js';

const APPS = [['카카오톡', /KAKAOTALK/i], ['네이버 앱', /NAVER\(inapp/i], ['인스타그램', /Instagram/i], ['페이스북', /FBAN|FBAV/], ['라인', /\bLine\//i], ['앱', /; wv\)/]];
/** 어느 앱 안에서 열렸는지. 보통 브라우저면 null */
export const insideOf = ua => APPS.find(([, mark]) => mark.test(ua))?.[0] ?? null;

/** 화면 맨 위에 둘 안내. 보통 브라우저면 null */
export function insideNote({ ua = navigator.userAgent, copy = t => navigator.clipboard.writeText(t), leave = url => { location.href = url; } } = {}) {
  const app = insideOf(ua); if (!app) return null;
  const say = h('p', {}, `${app} 안에서 열렸습니다. 여기서는 그림이 저장되지 않거나 만든 작업이 사라질 수 있으니, 사파리나 크롬에서 열어 주세요.`), address = () => location.href.split('#')[0];
  const button = (text, fn) => h('button', { type: 'button', class: 'btn w', onclick: fn }, text);
  const box = h('div', { class: 'tell inside', role: 'note' }, say,
    app === '카카오톡' && button('다른 브라우저로 열기', () => leave('kakaotalk://web/openExternal?url=' + encodeURIComponent(address()))),
    button('주소 복사', async e => { const b = e.currentTarget; try { await copy(address()); b.textContent = '복사했습니다'; } catch { say.textContent = `이 주소를 사파리나 크롬에서 열어 주세요: ${address()}`; } }),
    button('닫기', () => box.remove()));
  return box;
}
