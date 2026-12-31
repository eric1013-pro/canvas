const RATIOS = [['1:1', 1, '정사각'], ['4:5', 4 / 5, '세로'], ['9:16', 9 / 16, '스토리']];

/** 아이폰이 한 번에 그릴 수 있는 넓이 */
const MOST = 4096 * 4096;
/** 고를 수 있는 저장 크기 */
export function sizesFor(tpl) {
  if (tpl.fixed) return [{ id: 'orig', label: '원래 크기', w: tpl.w, h: tpl.h }]; // 휴대폰 배경처럼 크기가 정해진 것
  if (tpl.slices > 1) return [{ id: 'play', label: '구글 플레이용', w: 1080, h: 1920 }, { id: 'appstore', label: '앱스토어용', w: 1320, h: 2868 }];
  return [{ id: 'orig', label: '원래 크기', w: tpl.w, h: tpl.h }, ...[{ id: 'x2', label: '두 배로 크게', w: tpl.w * 2, h: tpl.h * 2 },
    ...RATIOS.filter(([, r]) => Math.abs(tpl.w / tpl.h - r) > .001).map(([id, r, name]) => ({ id, label: `${name} ${id}에 맞추기`, w: Math.round(Math.max(tpl.w, tpl.h * r)), h: Math.round(Math.max(tpl.h, tpl.w / r)) }))].filter(s => s.w * s.h <= MOST)];
}
const two = n => String(n).padStart(2, '0'), clean = s => s.replace(/[\s\\/:*?"<>|\u0000-\u001f]/g, '');
export function fileName(workName, tplName, today, n, ext = 'png') {
  const day = `${today.getFullYear()}-${two(today.getMonth() + 1)}-${two(today.getDate())}`;
  return `${clean(workName) || '작품'}_${clean(tplName)}_${day}${n ? '_' + n : ''}.${ext}`;
}
/** 저장할 그림의 목록. dx, dy, bleed는 양식 단위 */
export function jobsFor(doc, tpl, pageIndexes, sizeId, today) {
  const size = sizesFor(tpl).find(s => s.id === sizeId), jobs = [];
  for (const pageIndex of pageIndexes) for (let slice = 0; slice < tpl.slices; slice++) {
    const sw = tpl.w / tpl.slices, many = tpl.slices > 1, scale = many ? size.w / sw : sizeId === 'x2' ? 2 : 1, spareX = size.w / scale - sw, spareY = size.h / scale - tpl.h;
    jobs.push({ pageIndex, slice: many ? slice : null, w: size.w, h: size.h, scale, dx: spareX / 2 - slice * sw, dy: spareY / 2,
      bleed: many ? { top: spareY / 2, bottom: spareY / 2 } : { top: 0, bottom: 0 }, name: fileName(doc.workSnap.name, tpl.name, today, many ? pageIndex * tpl.slices + slice + 1 : pageIndex + 1) });
  }
  return jobs;
}

/** 영상 한 장에 들어가는 칸(16x16)의 수. H.264의 4.0 단계 */
const BLOCKS = 8192, even = n => n % 2 === 0;
export const filmSizes = tpl => sizesFor(tpl).filter(s => s.id !== 'x2' && even(s.w) && even(s.h) && Math.ceil(s.w / 16) * Math.ceil(s.h / 16) <= BLOCKS);
/** 저장할 영상 하나 */
export const filmJob = (doc, tpl, page, sizeId, today) => ({ ...jobsFor(doc, tpl, [page], sizeId, today)[0], name: fileName(doc.workSnap.name, tpl.name, today, null, 'mp4') });
