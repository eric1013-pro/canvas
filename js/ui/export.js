// 저장: 장과 크기를 고르고, 걸리는 것을 보여 주고, 그려서 파일로 준다. 움직이는 디자인은 영상으로도 만든다.
import { cell } from './icons.js';
import { h, choices } from './dom.js';
import { openDialog } from './dialog.js';
import { pageThumbs } from './pages.js';
import { tplOf } from '../templates/index.js';
import { prepare } from '../render/paint.js';
import { renderJob } from '../render/png.js';
import { canFilm, renderFilm, unless } from '../render/film.js';
import { shot } from './thumb.js';
import { calm, play } from './play.js';
import { svgOf, canSvg } from '../render/svg.js';
import { layersOf } from '../core/layers.js';
import { sizesFor, jobsFor, fileName, filmSizes, filmJob } from '../core/sizes.js';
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
  no_film: '이 크기의 영상은 이 기기에서 만들 수 없습니다. 다른 크기를 고르거나 멈춘 그림으로 저장해 주세요.',
  film: '영상을 만들지 못했습니다. 다시 시도해 주세요.',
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
  const tpl = tplOf(doc), many = doc.pages.length > 1, moves = tpl.moves, picked = new Set(doc.pages.keys());
  const vector = tpl.id === 'free' && doc.pages.every(p => !p.images.bg?.src && canSvg(layersOf(p)));
  const sizesOf = kind => kind === 'film' ? filmSizes(tpl) : sizesFor(tpl);
  let show = null, kind = moves ? 'film' : 'still', made = null, halt = false, look = 'full', size = sizesOf(kind)[0].id, single = matchMedia('(max-width:767px)').matches, next = 0, busy = false, open = true, asked = '';

  openDialog(app.root, { title: many ? '어떤 장을 저장할까요?' : moves ? '저장' : '그림으로 저장', build(close) {
    const jobs = () => jobsFor(doc, tpl, [...picked].sort((a, b) => a - b), look === 'svg' ? 'orig' : size, app.now()).map(j => look === 'svg' ? { ...j, name: j.name.replace(/png$/, 'svg') } : j);
    const check = () => checkExport({ doc, tpl, works: app.works, pages: [...picked].sort((a, b) => a - b) });
    const again = () => { next = 0; say.textContent = ''; sync(); };

    const view = moves && shot(tpl), thumbs = moves ? h('div', { class: 'th film' }, view) : pageThumbs(app, doc, { picked, onChange: () => again() });
    if (moves) show = play(view, doc, app);
    // 움직이는 디자인: 영상과 그림 가운데 고른다. 압축기가 없는 브라우저에서는 그림만
    const cannot = h('p', { class: 'warnline', hidden: true }, '이 브라우저는 영상을 만들지 못합니다. 크롬, 엣지, 사파리의 최신 버전에서 열면 만들 수 있습니다.');
    const kinds = moves && choices([{ id: 'film', label: '영상', small: `${moves.secs}초 MP4` }, { id: 'still', label: '멈춘 그림', small: 'PNG' }], kind, id => pickKind(id)), pickFilm = moves && h('div', {}, h('h3', {}, '모습'), kinds, cannot);
    function pickKind(id) { kind = id; if (!sizesOf(id).some(s => s.id === size)) size = sizesOf(id)[0].id; pickSize.lastChild.replaceWith(sizeRow()); show.moving(id === 'film' && !calm()); again(); }
    if (moves) { const [first] = filmSizes(tpl); canFilm(first.w, first.h).then(can => { if (can || !open) return; const [film, still] = kinds.children; film.disabled = true; cannot.hidden = false; if (kind === 'film') still.click(); }); }
    const pickLook = tpl.id === 'free' && h('div', {}, h('h3', {}, '모습'), choices([{ id: 'full', label: '보이는 그대로' }, { id: 'clear', label: '배경 빼고', small: '투명 PNG' }, ...(vector ? [{ id: 'svg', label: 'SVG', small: '크게 늘려도 선명' }] : [])], look, id => { look = id; pickSize.hidden = id === 'svg'; again(); }));
    const sizeRow = () => choices(sizesOf(kind).map(s => ({ id: s.id, label: s.label, small: `${s.w}x${s.h}` })), size, id => { size = id; again(); }), pickSize = h('div', { class: 'pick-size' }, h('h3', {}, '크기'), sizeRow());
    const pickWay = h('div', {}, h('h3', {}, '저장 방법'), choices([{ id: 'zip', label: '한 파일로', small: 'zip' }, { id: 'one', label: '한 장씩' }], single ? 'one' : 'zip', id => { single = id === 'one'; again(); }));
    const notes = h('div', { class: 'notes' }), what = h('b'), why = h('span'), consent = h('input', { type: 'checkbox', onchange: () => sync() });
    const warn = h('div', { class: 'warn' }, what, why, h('label', {}, consent, '공개해도 됩니다'));
    const say = h('p', { class: 'say', role: 'status' }), go = h('button', { type: 'button', class: 'btn go', onclick: () => kind === 'film' && made?.size !== size ? film() : save() });
    const stop = h('button', { type: 'button', class: 'btn w', onclick: () => { if (busy === 'film') halt = true; else close(); } }), gauge = h('div', { class: 'gauge', role: 'progressbar', 'aria-label': '영상 만들기', 'aria-valuemin': 0, 'aria-valuemax': 100, hidden: true }, h('i'), h('b'));
    const form = h('fieldset', {}, thumbs, pickFilm, pickLook, pickSize, pickWay, notes, warn);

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
      stop.textContent = busy === 'film' ? '그만두기' : '취소'; gauge.hidden = busy !== 'film';
      go.replaceChildren(kind === 'film' ? made?.size === size ? '저장' : '영상 만들기' : n < 2 ? '저장' : single ? `${next + 1}번째 그림 저장 (${next + 1} / ${n})` : `${n}장 저장`, cell('save'));
      return fine;
    }
    /** 영상을 만들어 둔다. 저장은 다 된 다음 한 번 더 누른다: 아이폰의 공유 창은 방금 누른 단추에서만 열린다 */
    async function film() {
      if (busy || !sync()) return;
      const works = app.works ?? [], mine = size, job = filmJob(doc, tpl, 0, mine, app.now()), step = k => { const n = Math.floor(k * 100); gauge.setAttribute('aria-valuenow', n); gauge.firstChild.style.width = n + '%'; gauge.lastChild.textContent = n + '%'; };
      busy = 'film'; halt = false; step(0); say.textContent = '만드는 중입니다'; sync(); stop.focus(); show.moving(false); // 만드는 데 힘을 모은다
      const alive = () => open && !halt; let message = '';
      try {
        const blob = await renderFilm(job, { doc, works, res: await unless(alive, prepare(doc, works, app.store)) }, { alive, onStep: step });
        made = { size: mine, name: job.name, blob }; message = `다 됐습니다. 저장을 누르세요. (${(blob.size / 1e6).toFixed(1)}MB)`;
      } catch (e) { message = e.code === 'stopped' ? '' : FAILS[e.code] ?? FAILS.film; } finally { busy = false; }
      if (!open) return;
      show.moving(!calm()); say.textContent = message; sync(); go.focus();
    }
    async function save() {
      if (busy || !sync()) return;
      const all = jobs(), list = single || all.length === 1 ? [all[next]] : all, works = app.works ?? [];
      busy = true;
      say.textContent = kind === 'film' ? '저장하는 중입니다' : list.length > 1 ? `1 / ${list.length}장` : '그리는 중입니다';
      sync();
      let message = '';
      try {
        const still = kind === 'still', res = still && await prepare(doc, works, app.store), files = still ? [] : [made];
        if (still) for (const [i, job] of list.entries()) {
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
    return [form, ...(moves ? [h('div', { class: 'prog' }, say, gauge)] : [say]), h('div', { class: moves ? 'end even' : 'end' }, stop, go)];
  } }).result.then(() => { open = false; show?.stop(); });
}
