// 그림으로 저장: 장과 크기를 고르고, 걸리는 것을 보여 주고, 그려서 파일로 준다.
import { h, choices } from './dom.js';
import { openDialog } from './dialog.js';
import { pageThumbs } from './pages.js';
import { tplOf } from '../templates/index.js';
import { prepare } from '../render/paint.js';
import { renderJob } from '../render/png.js';
import { svgOf, canSvg } from '../render/svg.js';
import { layersOf } from '../core/layers.js';
import { sizesFor, jobsFor, fileName } from '../core/sizes.js';
import { WHITE } from '../core/color.js';
import { zipStore } from '../core/zip.js';
import { checkExport } from '../core/guard.js';

const WHY = { sample: '예시 문구', rule: '아직 정해지지 않은 규칙', art: '임시 그림' };
export const FAILS = {
  font_failed: '글꼴을 불러오지 못해 저장하지 않았습니다. 다시 시도해 주세요.',
  image_failed: '그림을 불러오지 못해 저장하지 않았습니다. 다시 시도해 주세요.',
  too_big: '이 기기에서는 이 크기로 저장할 수 없습니다. 원래 크기로 저장해 주세요.',
  busy: '한꺼번에 많이 저장해서 잠깐 막혔습니다. 잠시 뒤에 다시 눌러 주세요.',
  unavailable: '여기서는 파일을 저장할 수 없습니다. 브라우저나 PC에서 이 페이지를 열어 저장하세요.',
  other: '그림을 만들지 못했습니다. 다시 시도해 주세요.',
};

/** 장마다 한 줄: "3번째 장: 제목, 작은 글(예시 문구)" */
function noteLines(notes, many) {
  const pages = new Map();
  for (const { page, label, why } of notes) if (WHY[why]) {
    if (!pages.has(page)) pages.set(page, new Map());
    const by = pages.get(page);
    by.set(why, [...by.get(why) ?? [], label]);
  }
  const lines = [...pages].map(([page, by]) => (many ? `${page + 1}번째 장: ` : '') + [...by].map(([why, labels]) => `${labels.join(', ')}(${WHY[why]})`).join(', '));
  return lines;
}

/** 파일을 건넨다. SVG를 받지 않는 곳에서는 묶어서 준다 → { result, name } */
export async function handOver(app, name, blob) {
  const result = await app.store.saveFile(name, blob);
  if (result !== 'unavailable' || !name.endsWith('.svg')) return { result, name };
  const zip = name.replace(/svg$/, 'zip');
  return { result: await app.store.saveFile(zip, new Blob([zipStore([{ name, bytes: new Uint8Array(await blob.arrayBuffer()) }], app.now())], { type: 'application/zip' })), name: zip };
}
/** 글꼴에 없어 SVG로 옮기지 못한 글자를 알리는 말 */
export const cannotDraw = missing => `SVG로 옮길 수 없는 글자가 있습니다: ${missing.slice(0, 8).join(' ')}. 이 글자를 바꾸거나 PNG로 저장해 주세요.`;

export function openExport(app, doc) {
  if (!app.store) { app.notice('아직 연결하는 중입니다. 잠시 뒤에 다시 눌러 주세요.'); return; }
  const tpl = tplOf(doc), many = doc.pages.length > 1, sizes = sizesFor(tpl), picked = new Set(doc.pages.keys());
  const vector = tpl.id === 'free' && doc.pages.every(p => !p.images.bg?.src && canSvg(layersOf(p)));
  let look = 'full', size = sizes[0].id, single = matchMedia('(max-width:767px)').matches, next = 0, busy = false, open = true, asked = '';

  openDialog(app.root, { title: many ? '어떤 장을 저장할까요?' : '그림으로 저장', build(close) {
    const jobs = () => jobsFor(doc, tpl, [...picked].sort((a, b) => a - b), look === 'svg' ? 'orig' : size, app.now()).map(j => look === 'svg' ? { ...j, name: j.name.replace(/png$/, 'svg') } : j);
    const check = () => checkExport({ doc, tpl, works: app.works, pages: [...picked].sort((a, b) => a - b) });
    const again = () => { next = 0; say.textContent = ''; sync(); };

    const thumbs = pageThumbs(app, doc, { picked, onChange: () => again() });
    const pickLook = tpl.id === 'free' && h('div', {}, h('h3', {}, '모습'), choices([{ id: 'full', label: '보이는 그대로' }, { id: 'clear', label: '배경 빼고', small: '투명 PNG' }, ...(vector ? [{ id: 'svg', label: 'SVG', small: '크게 늘려도 선명' }] : [])], look, id => { look = id; pickSize.hidden = id === 'svg'; again(); }));
    const pickSize = h('div', { class: 'pick-size' }, h('h3', {}, '크기'), choices(sizes.map(s => ({ id: s.id, label: s.label, small: `${s.w}x${s.h}` })), size, id => { size = id; again(); }));
    const pickWay = h('div', {}, h('h3', {}, '저장 방법'), choices([{ id: 'zip', label: '한 파일로', small: 'zip' }, { id: 'one', label: '한 장씩' }], single ? 'one' : 'zip', id => { single = id === 'one'; again(); }));
    const notes = h('div', { class: 'notes' }), what = h('b'), why = h('span'), consent = h('input', { type: 'checkbox', onchange: () => sync() });
    const warn = h('div', { class: 'warn' }, what, why, h('label', {}, consent, '공개해도 됩니다'));
    const say = h('p', { class: 'say', role: 'status' }), go = h('button', { type: 'button', class: 'btn go', onclick: save });
    const form = h('fieldset', {}, thumbs, pickLook, pickSize, pickWay, notes, warn);

    /** 지금 고른 것에 맞춰 창을 고치고, 저장해도 되는지 돌려준다 */
    function sync() {
      const { privates, notes: found, unknown } = check(), n = jobs().length, lines = noteLines(found, many), key = privates.join('|') + unknown;
      notes.hidden = !lines.length;
      notes.replaceChildren(h('b', {}, '저장하기 전에 확인하세요'), h('ul', {}, lines.map(t => h('li', {}, t))));
      if (key !== asked) { asked = key; consent.checked = false; } // 물을 것이 달라지면 다시 묻는다
      const ask = privates.length > 0 || unknown;
      warn.hidden = !ask;
      what.textContent = !ask ? '' : privates.length ? `아직 비공개인 작품입니다: ${privates.join(', ')}.` : '작품이 공개된 것인지 아직 확인하지 못했습니다.';
      why.textContent = !ask ? '' : privates.length ? '이 그림을 올리면 작품이 공개됩니다.' : '비공개 작품이면 이 그림을 올릴 때 작품이 공개됩니다.';
      pickWay.hidden = n < 2;
      form.disabled = busy;
      const fine = n > 0 && (!ask || consent.checked);
      go.disabled = busy || !fine;
      go.textContent = n < 2 ? '저장' : single ? `${next + 1}번째 그림 저장 (${next + 1} / ${n})` : `${n}장 저장`;
      return fine;
    }
    async function save() {
      if (busy || !sync()) return;
      const all = jobs(), list = single || all.length === 1 ? [all[next]] : all, works = app.works ?? [];
      busy = true;
      say.textContent = list.length > 1 ? `1 / ${list.length}장` : '그리는 중입니다';
      sync();
      let message = '';
      try {
        const res = await prepare(doc, works, app.store), files = [];
        for (const [i, job] of list.entries()) {
          if (i) say.textContent = `${i + 1} / ${list.length}장`;
          await new Promise(r => setTimeout(r)); // 진행 상황이 보이게 한 번 쉰다
          if (!open) return;
          if (look === 'svg') {
            const p = doc.pages[job.pageIndex], bg = p.opts.bg ?? WHITE, { svg, missing } = await svgOf({ w: tpl.w, h: tpl.h, layers: layersOf(p), title: doc.name, bg: bg.toUpperCase() === WHITE ? null : bg }); // 흰 배경은 비워 둔다. 어디에나 얹을 수 있게
            if (missing.length) throw Object.assign(new Error('글자 없음'), { code: 'missing', missing });
            files.push({ name: job.name, blob: new Blob([svg], { type: 'image/svg+xml' }) });
          } else files.push({ name: job.name, blob: await renderJob(job, { doc, works, res }, { clear: look === 'clear' }) });
        }
        const zip = files.length > 1, first = zip ? fileName(doc.workSnap.name, tpl.name, app.now(), null, 'zip') : files[0].name;
        const blob = zip ? new Blob([zipStore(await Promise.all(files.map(async f => ({ name: f.name, bytes: new Uint8Array(await f.blob.arrayBuffer()) }))), app.now())], { type: 'application/zip' }) : files[0].blob;
        if (!open) return;
        const { result, name } = await handOver(app, first, blob);
        if (result === 'saved') {
          if (single && next + 1 < all.length) next++;
          else { open = false; app.sent = doc; app.view?.keep?.(); close(); app.notice('저장했습니다: ' + name); return; }
        } else message = FAILS[result] ?? ''; // 거절하면 조용히 돌아온다
      } catch (e) { message = e.code === 'missing' ? cannotDraw(e.missing) : FAILS[e.code] ?? FAILS.other; } finally { busy = false; }
      say.textContent = message;
      sync();
    }
    sync();
    return [form, say, h('div', { class: 'end' }, h('button', { type: 'button', class: 'btn w', onclick: () => close() }, '취소'), go)];
  } }).result.then(() => { open = false; });
}
