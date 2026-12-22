// 글꼴은 페이지와 함께 올린 파일에서만 불러온다.
const one = name => ({ 400: [`${name}-latin-400.woff2`, `${name}-korean-400.woff2`] });
const FILES = {
  pre: { 300: ['Pretendard-Light.woff2'], 400: ['Pretendard-Regular.woff2'], 600: ['Pretendard-SemiBold.woff2'],
    700: ['Pretendard-Bold.woff2'], 800: ['Pretendard-ExtraBold.woff2'], 900: ['Pretendard-Black.woff2'] },
  bhs: one('black-han-sans'), gas: one('gasoek-one'), jua: one('jua'), pen: one('nanum-pen-script'),
  mye: { ...one('nanum-myeongjo'), 800: ['nanum-myeongjo-latin-800.woff2', 'nanum-myeongjo-korean-800.woff2'] },
  cod: { ...one('nanum-gothic-coding'), 700: ['nanum-gothic-coding-latin-700.woff2', 'nanum-gothic-coding-korean-700.woff2'] },
};
const PRE = '"PR pre", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

/** 캔버스와 CSS의 글꼴 이름 묶음. 앞 글꼴에 없는 글자는 뒤 글꼴로 나온다. */
export const FAMILY = Object.fromEntries(Object.keys(FILES).map(k => [k, k === 'pre' ? PRE : `"PR ${k} L", "PR ${k} K", ${PRE}`]));

/** 글꼴마다 [기준선 위, 기준선 아래] 높이(글자 크기 1일 때). 브라우저가 알려 주는 값은 기기마다 달라서 쓰지 않는다. */
export const HEIGHT = { pre: [.952, .241], bhs: [.79, .21], gas: [1.16, .288], jua: [.8, .2], mye: [.8, .2], cod: [.8, .2], pen: [.8, .2] };

const started = new Map();
function loadFile(family, weight, file) {
  if (!started.has(file)) {
    const job = (async () => {
      const res = await fetch(new URL(`../../fonts/${file}`, import.meta.url));
      if (!res.ok) throw new Error(`${file} ${res.status}`);
      const face = new FontFace(family, await res.arrayBuffer(), { weight: String(weight) });
      document.fonts.add(await face.load());
    })();
    started.set(file, job);
    job.catch(() => started.delete(file)); // 다음에 다시 시도할 수 있게
  }
  return started.get(file);
}

/** 필요한 글꼴을 모두 불러온다. 하나라도 안 되면 {code:'font_failed', fonts} */
export async function loadFonts(keys) {
  const failed = [];
  await Promise.all([...new Set([...keys, 'pre'])].map(async key => {
    try {
      if (!FILES[key]) throw new Error('모르는 글꼴');
      await Promise.all(Object.entries(FILES[key]).flatMap(([weight, files]) =>
        files.map((file, i) => loadFile(key === 'pre' ? 'PR pre' : `PR ${key} ${i ? 'K' : 'L'}`, weight, file))));
    } catch { failed.push(key); }
  }));
  if (failed.length) throw Object.assign(new Error('글꼴을 불러오지 못했습니다: ' + failed.join(', ')), { code: 'font_failed', fonts: failed });
}
