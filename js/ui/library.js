// 보관함: 만든 작업의 목록. 이름 바꾸기, 복사, 지우기와 되살리기, 파일로 옮기기
import { h } from './dom.js';
import { openDialog } from './dialog.js';
import { openBlank } from './blank.js';
import { cover, openSaved, settled } from './saved.js';
import { byId, tplOf } from '../templates/index.js';
import { split, copyOf, daysLeft, KEEP_DAYS } from '../core/shelf.js';
import { fileName } from '../core/sizes.js';
import { ago } from '../core/when.js';
import { packDocs, unpackDocs } from '../store/backup.js';
import { getMark } from '../render/brand.js';

const FAILS = { conflict: '그사이 다른 창이나 기기에서 바뀌었습니다. 다시 해 주세요.', full: '저장소가 가득 찼습니다. 쓰지 않는 작업을 완전히 지워 주세요.', busy: '한꺼번에 많이 저장해서 잠깐 막혔습니다. 잠시 뒤에 다시 눌러 주세요.', unavailable: '여기서는 파일을 저장할 수 없습니다. 브라우저나 PC에서 열어 주세요.', bad_file: 'CANVAS에서 내보낸 파일이 아니거나 파일이 상했습니다. 다른 파일로 해 보세요.', font_failed: '글꼴을 불러오지 못했습니다. 연결을 확인하고 다시 해 주세요.' };
const said = e => FAILS[e?.code] ?? '하지 못했습니다. 잠시 뒤에 다시 해 주세요.';

export function libraryView(app) {
  let alive = true, docs = null, stop = null, broken = false, shown = '', busy = false, pics = new Map();
  const now = () => app.now(), find = id => docs.find(d => d.id === id), body = h('div', { class: 'stack' }), page = h('div', { class: 'page' }, h('div', { class: 'shelfhead' }, h('h1', {}, '보관함'), app.shelf?.()), body);

  /** 저장소에 쓰는 일. 하는 동안 다른 일을 받지 않고, 실패하면 까닭을 알린다 */
  async function work(fn, done) {
    if (busy) return;
    busy = true;
    try { const text = await fn(); if (alive && (text ?? done)) app.notice(text ?? done); } catch (e) { if (alive) app.notice(said(e)); } finally { busy = false; }
  }
  const change = (id, value, done) => work(async () => { if (!await settled(app, id)) return ''; const d = find(id); if (!d) throw { code: 'conflict' }; await app.store.saveDoc({ ...d, ...value }, d.rev); }, done);
  async function purge(doc) {
    if (await app.ask({ title: '완전히 지울까요?', body: `"${doc.name}" 작업을 완전히 지웁니다. 되돌릴 수 없습니다.`, ok: '완전히 지우기', danger: true })) work(() => app.store.purgeDoc(doc, app.held()), '완전히 지웠습니다.');
  }
  const save = (list, name, brands = []) => work(async () => {
    const { blob, missing } = await packDocs(list, app.store, now(), brands), result = await app.store.saveFile(fileName('CANVAS', name, now(), null, 'zip'), blob);
    if (result === 'declined') return;
    if (result !== 'saved') throw { code: result };
    return missing ? `내보냈습니다. 찾지 못한 그림 ${missing}개는 빠졌습니다.` : '파일로 내보냈습니다.';
  });
  const load = file => work(async () => {
    app.notice('불러오는 중입니다.');
    try {
      const { added, skipped, brands, lost } = await unpackDocs(file, app.store, app.works ?? [], now(), app.brands);
      return `작업 ${added}개${brands ? `와 내 브랜드 ${brands}개` : ''}를 불러왔습니다.` + (skipped ? ` ${skipped}개는 읽을 수 없어 건너뛰었습니다.` : '') + (lost ? ` 그림 ${lost}개는 너무 크거나 읽을 수 없어 빠졌습니다.` : '');
    } catch (e) {
      if (!alive) return;
      await openDialog(app.root, { title: '불러오지 못했습니다', cls: 'ask', build: close => [h('p', {}, (e.added ? `작업 ${e.added}개를 불러온 다음 멈췄습니다. ` : '') + said(e)), h('div', { class: 'end' }, h('button', { type: 'button', class: 'btn', onclick: () => close() }, '확인'))] }).result;
    }
  });

  function rename(doc) {
    openDialog(app.root, { title: '이름 바꾸기', cls: 'ask', build(close) {
      const box = h('input', { type: 'text', value: doc.name, maxLength: 60, 'aria-label': '작업 이름', onkeydown: e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); done(); } } }), say = h('p', { class: 'warnline', role: 'alert', hidden: true }, '이름을 적어 주세요.');
      const done = () => { const name = box.value.trim(); if (!name) { say.hidden = false; box.focus(); return; } close(); if (name !== doc.name) change(doc.id, { name }, '이름을 바꿨습니다.'); };
      queueMicrotask(() => box.select());
      return [box, say, h('div', { class: 'end' }, h('button', { type: 'button', class: 'btn w', onclick: () => close() }, '취소'), h('button', { type: 'button', class: 'btn', onclick: done }, '바꾸기'))];
    } });
  }
  function manage(doc) {
    openDialog(app.root, { title: doc.name, cls: 'ask', build(close) {
      const item = (text, fn) => h('button', { type: 'button', class: 'btn w', onclick: () => { close(); fn(find(doc.id) ?? doc); } }, text);
      return [h('div', { class: 'acts4' }, item('이름 바꾸기', rename),
        item('복사하기', d => work(async () => { if (!await settled(app, d.id)) return ''; const cur = find(d.id); if (!cur) throw { code: 'conflict' }; await app.store.saveDoc(copyOf(cur, now()), null); }, '사본을 만들었습니다.')),
        item('파일로 내보내기', d => save([d], d.name)),
        item('지우기', d => change(d.id, { trashed: now().toISOString() }, `지운 작업으로 옮겼습니다. ${KEEP_DAYS}일 안에 되살릴 수 있습니다.`))),
      h('div', { class: 'end' }, h('button', { type: 'button', class: 'btn w', onclick: () => close() }, '닫기'))];
    } });
  }

  const file = h('input', { type: 'file', accept: '.zip,application/zip', onchange: () => { const f = file.files[0]; file.value = ''; if (f) load(f); } }), leaving = new Set(); // 고르는 사이 목록이 바뀌어도 남아 있게 하나만 둔다
  /** 바뀌지 않은 작업의 그림은 다시 그리지 않는다 */
  const pic = (d, keep) => { const k = JSON.stringify([d.id, d.rev, app.works, getMark()]); keep.set(k, pics.get(k) ?? cover(app, d)); return h('span', { class: 'pic' }, keep.get(k)); };
  const about = d => { const { w, h: t } = tplOf(d); return h('div', {}, h('b', {}, d.name), h('span', {}, `${ago(d.edited, now())}, ${w}×${t}${d.pages.length > 1 ? `, ${d.pages.length}장` : ''}`)); };
  const card = (d, keep) => h('li', { 'data-id': d.id }, h('button', { type: 'button', class: 'go1', 'aria-label': d.name + ' 이어서 하기', onclick: () => openSaved(app, d.id, () => docs, () => alive) }, pic(d, keep)), about(d), h('button', { type: 'button', class: 'more', 'aria-label': d.name + ' 관리', onclick: () => manage(d) }, '관리'));
  const gone = (d, keep) => h('li', { 'data-id': d.id }, pic(d, keep), h('div', {}, h('b', {}, d.name), h('span', {}, `${daysLeft(d, now())}일 뒤 완전히 지워집니다`)), h('div', { class: 'two' },
    h('button', { type: 'button', class: 'btn w', onclick: () => change(d.id, { trashed: undefined }, '되살렸습니다.') }, '되살리기'), h('button', { type: 'button', class: 'btn w', onclick: () => purge(find(d.id) ?? d) }, '완전히 지우기')));

  function draw() {
    const { state, store, works } = app, offline = state === 'offline' || (store && !store.online);
    if (offline) { if (shown === 'off') return; shown = 'off'; body.replaceChildren(h('div', { class: 'tell' }, h('p', {}, app.offline ?? '저장소에 연결하지 못했습니다. 작업이 저장되지 않습니다.'))); return; }
    if (broken) { shown = 'bad'; body.replaceChildren(h('div', { class: 'tell bad', role: 'alert' }, h('p', {}, '작업을 불러오지 못했습니다. 작업은 그대로 남아 있습니다.'), h('button', { type: 'button', class: 'btn w', onclick: () => { broken = false; stop?.(); stop = null; update(); } }, '다시 시도'))); return; }
    if (!docs || !works) { if (shown === 'wait') return; shown = 'wait'; body.replaceChildren(h('p', { class: 'wait hint' }, '작업을 불러오는 중입니다.')); return; }
    const { kept, trashed } = split(docs.filter(d => byId(d.tpl)), now()), key = JSON.stringify([kept.map(d => [d.id, d.rev]), trashed.map(d => [d.id, d.rev]), works.map(w => [w.id, w.name]), app.brands, getMark()]);
    if (key === shown) return;
    shown = key;
    const wasOpen = body.querySelector('details')?.open, keep = new Map(), at = document.activeElement, spot = body.contains(at) && at.closest('li')?.dataset.id;
    body.replaceChildren(...[
      store.device && h('p', { class: 'hint wide' }, '작업과 내 브랜드는 이 기기의 이 브라우저에만 남습니다. 인터넷 기록을 지우거나 오래 쓰지 않으면 사라질 수 있으니, 중요한 작업은 파일로 내보내 두세요.'),
      h('div', { class: 'two shelfbar' }, h('label', { class: 'btn w up' }, file, h('span', {}, '파일에서 불러오기')), (kept.length > 0 || app.brands.length > 0) && h('button', { type: 'button', class: 'btn w', onclick: () => save(kept, '작업 모두', app.brands) }, app.brands.length ? '작업과 브랜드 모두 내보내기' : '모두 내보내기')),
      kept.length ? h('ul', { class: 'shelf on' }, kept.map(d => card(d, keep))) : h('div', { class: 'blank' }, h('p', {}, '아직 만든 것이 없습니다.'), h('button', { type: 'button', class: 'btn', onclick: () => openBlank(app) }, '빈 판에서 시작')),
      trashed.length > 0 && h('details', { open: !!wasOpen }, h('summary', {}, `지운 작업 ${trashed.length}개`), h('ul', { class: 'shelf off' }, trashed.map(d => gone(d, keep))))].filter(Boolean));
    pics = keep;
    if (spot) (body.querySelector(`li[data-id="${CSS.escape(spot)}"] .${at.classList[0]}`) ?? body.querySelector('.shelfbar button'))?.focus({ preventScroll: true }); // 목록이 바뀌어도 키보드의 자리를 잃지 않게
  }
  function update() {
    if (!stop && app.store?.online) stop = app.store.watchDocs((list, { stale }) => {
      docs = list;
      draw();
      if (!stale) for (const d of split(list, now()).expired) if (!leaving.has(d.id)) { leaving.add(d.id); app.store.purgeDoc(d, app.held()).catch(() => {}); } // 기한이 지난 것
    }, () => { broken = !docs; draw(); });
    draw();
  }
  update();
  return { el: page, update, leave() { alive = false; stop?.(); } };
}
