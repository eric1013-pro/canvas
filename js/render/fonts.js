// 글꼴은 페이지와 함께 올린 파일에서만 불러온다.
const one = name => ({ 400: [`${name}-latin-400.woff2`, `${name}-korean-400.woff2`] });
const FILES = {
  pre: { 300: ['Pretendard-Light.woff2'], 400: ['Pretendard-Regular.woff2'], 600: ['Pretendard-SemiBold.woff2'],
    700: ['Pretendard-Bold.woff2'], 800: ['Pretendard-ExtraBold.woff2'], 900: ['Pretendard-Black.woff2'] },
  bhs: one('black-han-sans'), gas: one('gasoek-one'), jua: one('jua'), pen: one('nanum-pen-script'),
  mye: { ...one('nanum-myeongjo'), 800: ['nanum-myeongjo-latin-800.woff2', 'nanum-myeongjo-korean-800.woff2'] },
  cod: { ...one('nanum-gothic-coding'), 700: ['nanum-gothic-coding-latin-700.woff2', 'nanum-gothic-coding-korean-700.woff2'] },
  bag: one('bagel-fat-one'), doh: one('do-hyeon'), son: one('song-myung'), dok: one('east-sea-dokdo'), yeo: one('yeon-sung'), gug: one('gugi'), orb: one('orbit'), sin: one('single-day'),
  ham: { 800: ['hahmlet-latin-800.woff2', 'hahmlet-korean-800.woff2'] }, gal: { 400: ['galmuri11-400.woff2'], 700: ['galmuri11-700.woff2'] },
  // 영문만 있는 글꼴: 한글은 어울리는 글꼴로 나온다
  cin: { 700: ['cinzel-latin-700.woff2', 'song-myung-korean-400.woff2'] }, lil: { 400: ['lilita-one-latin-400.woff2', 'bagel-fat-one-korean-400.woff2'] },
};
/** 고를 수 있는 글꼴의 이름과, 글꼴마다 있는 굵기 */
export const FONTS = [['pre', '프리텐다드'], ['bhs', '검은고딕'], ['gas', '가석체'], ['jua', '주아체'], ['mye', '나눔명조'], ['pen', '나눔손글씨 펜'], ['cod', '나눔고딕코딩'],
  ['bag', '베이글팻'], ['doh', '도현'], ['son', '송명'], ['ham', '함렡'], ['yeo', '연성'], ['dok', '동해독도 붓글씨'], ['sin', '싱글데이'], ['gal', '갈무리 도트'], ['gug', '구기'], ['orb', '오르빗'], ['cin', '시네젤 (영문)'], ['lil', '릴리타 (영문)']];
export const weightsOf = key => Object.keys(FILES[key]).map(Number);
/** 글꼴 파일의 이름들. 앞의 것에 없는 글자는 뒤의 것에서 찾는다 */
export const filesOf = (key, weight) => FILES[key][weight];
/** 그 글꼴의 사용 허락 글 */
export const licenseFile = key => `fonts/LICENSE-${{ pre: 'pretendard', gal: 'galmuri' }[key] ?? Object.values(FILES[key])[0][0].replace(/-(latin|korean)-\d+\.woff2$/, '')}.txt`;
/** 그 글꼴의 글자 윤곽선이 든 파일 */
export const outlineFile = (key, weight) => `outlines/${key}-${weight}.bin`;
const PRE = '"PR pre", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

/** 캔버스와 CSS의 글꼴 이름 묶음. 앞 글꼴에 없는 글자는 뒤 글꼴로 나온다. */
export const FAMILY = Object.fromEntries(Object.keys(FILES).map(k => [k, k === 'pre' ? PRE : `"PR ${k} L", "PR ${k} K", ${PRE}`]));

/** 글꼴마다 [기준선 위, 기준선 아래] 높이(글자 크기 1일 때). 브라우저가 알려 주는 값은 기기마다 달라서 쓰지 않는다. */
export const HEIGHT = { pre: [.952, .241], bhs: [.79, .21], gas: [1.16, .288], jua: [.8, .2], mye: [.8, .2], cod: [.8, .2], pen: [.8, .2],
  bag: [.88, .24], doh: [.8, .2], son: [.8, .2], dok: [.8, .2], yeo: [.8, .2], gug: [.8, .2], orb: [.88, .12], sin: [.8, .2], ham: [.88, .2], gal: [.87, .2], cin: [.86, .2], lil: [.87, .22] };

const started = new Map();
function loadFile(family, weight, file) {
  const key = family + file; // 한 파일을 두 이름으로 쓰는 글꼴이 있다
  if (!started.has(key)) {
    const job = (async () => {
      const res = await fetch(new URL(`../../fonts/${file}`, import.meta.url));
      if (!res.ok) throw new Error(`${file} ${res.status}`);
      const face = new FontFace(family, await res.arrayBuffer(), { weight: String(weight) });
      document.fonts.add(await face.load());
    })();
    started.set(key, job);
    job.catch(() => started.delete(key)); // 다음에 다시 시도할 수 있게
  }
  return started.get(key);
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
