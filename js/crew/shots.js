// DKO에 올릴 그림. 저장용 PNG와 달리 작은 JPEG로 만든다.
import { byId } from '../templates/index.js';
import { prepare } from '../render/paint.js';
import { drawJob } from '../render/png.js';
import { sizesFor, jobsFor } from '../core/sizes.js';

/** 긴 쪽(px), 목표와 최대 크기(바이트), 글 하나에 넣는 그림 수 */
export const LIMIT = { side: 1350, aim: 200000, max: 400000, count: 10 };
const QUALITY = [.9, .82, .74, .66, .58];

export const shotCount = (doc, pages) => pages.length * byId(doc.tpl).slices;

/** 화질을 낮춰 가며 목표에 맞춘다. 가장 낮춰도 최대를 넘으면 크기를 줄인다. */
async function shot(job, view) {
  for (let k = Math.min(1, LIMIT.side / Math.max(job.w, job.h)), from = 0; ; k *= .85, from = 2) {
    const canvas = drawJob({ ...job, w: Math.round(job.w * k), h: Math.round(job.h * k), scale: job.scale * k }, view);
    try {
      let blob;
      for (const q of QUALITY.slice(from)) {
        blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', q));
        if (!blob) throw Object.assign(new Error('그림을 만들지 못했습니다'), { code: 'too_big' });
        if (blob.size <= LIMIT.aim) return blob;
      }
      if (blob.size <= LIMIT.max) return blob;
    } finally { canvas.width = canvas.height = 0; }
  }
}
/** 고른 장을 차례대로 JPEG로. onStep(몇 번째, 모두 몇). alive()가 거짓이면 stopped로 멈춘다. */
export async function postShots(doc, pages, { works, store, onStep = () => {}, alive = () => true }) {
  const tpl = byId(doc.tpl), jobs = jobsFor(doc, tpl, pages, sizesFor(tpl)[0].id, new Date()), res = await prepare(doc, works, store), out = [];
  for (const job of jobs) {
    if (!alive()) throw Object.assign(new Error('그만둠'), { code: 'stopped' });
    onStep(out.length + 1, jobs.length);
    await new Promise(r => setTimeout(r)); // 진행 상황이 보이게 한 번 쉰다
    out.push(await shot(job, { doc, works, res }));
  }
  return out;
}
