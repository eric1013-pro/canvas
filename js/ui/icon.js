// 앱 아이콘: 심볼과 색을 골라 휴대폰과 브라우저에서 어떻게 보일지 보고, 쓸 크기를 묶음으로 저장한다.
import { cell } from './icons.js';
import { h, choices } from './dom.js';
import { carry, shot, thumb } from './thumb.js';
import { toolTabs } from './tools.js';
import { NO_MARK, colorPicker, group, markOf, palOf, redraw, soundPick, symbolPicker, textBox } from './logo-pick.js';
import { FAILS } from './export.js';
import { fileName } from '../core/sizes.js';
import { zipStore } from '../core/zip.js';
import { logoValue } from '../logo/index.js';
import { FILES, PAINTS, SCALES, iconDoc, iconFiles } from '../logo/icon.js';
import { svgReady } from '../render/svg.js';

const SAMPLE = '내 앱', START = { name: '', init: '', mark: NO_MARK, font: null, pal: 0, own: null, paint: 'fade', scale: 'm' };
function kept(v) {
  const o = soundPick({ ...START, ...v }); if (o.mark.kind === 'none') o.mark = { ...NO_MARK };
  if (!PAINTS.some(p => p[0] === o.paint)) o.paint = 'fade'; if (!SCALES.some(s => s[0] === o.scale)) o.scale = 'm'; for (const k of ['name', 'init']) o[k] = String(o[k] ?? ''); return o;
}
const valueOf = o => { const name = o.name.trim() || SAMPLE; return { ...logoValue({ name, init: o.init, font: o.font, mark: markOf(o.mark, name) }), paint: o.paint, scale: o.scale === 'full' && !(o.mark.kind === 'photo' && o.mark.src) ? 'l' : o.scale }; };

export function iconView(app) {
  const o = app.icon = kept(app.icon ?? app.last.icon), again = redraw(app, 'icon', o, draw), { now, soon } = again; let busy = false, gone = false;
  const face = cls => h('span', { class: 'face ' + cls }), faces = { big: face('sq main2'), phone: face('sq'), round: face('rd'), tab: face('sq tiny'), s32: face('sq s32'), s16: face('sq s16') };
  const label = () => o.name.trim() || SAMPLE, names = [h('b'), h('b'), h('span')], say = h('p', { class: 'say', role: 'status' }), count = h('p');
  const title = h('div', { class: 'fs' }, textBox(o, 'name', '이름', 24, SAMPLE, soon)), init = textBox(o, 'init', '아이콘에 넣을 글자 (3자까지)', 3, '', soon), scale = h('div');

  function draw() {
    const v = valueOf(o); names.forEach(e => { e.textContent = label(); }); init.hidden = v.mark.kind !== 'letter'; init.querySelector('input').placeholder = v.init; say.textContent = ''; count.textContent = `앱스토어와 구글 플레이, 웹에 쓰는 파일 ${FILES.length + (v.mark.kind !== 'photo' && svgReady() ? 2 : 1)}개와 쓰는 법을 한 묶음으로 드립니다.`;
    for (const [key, box] of Object.entries(faces)) { const c = carry(shot({ w: 1, h: 1 }), box.firstChild); box.replaceChildren(c); thumb(c, () => iconDoc(v, palOf(o), app.now(), label(), key === 'round' ? { safe: true } : {}), 0, app).catch(() => {}); }
  }
  /** '꽉 차게'는 올린 그림에만 있다 */
  function drawScale() { const photo = o.mark.kind === 'photo'; if (!photo && o.scale === 'full') o.scale = 'l'; const seg = choices(SCALES.filter(s => photo || s[0] !== 'full').map(([id, text]) => ({ id, label: text })), o.scale, id => { o.scale = id; now(); }); scale.replaceChildren(seg); }
  async function save() {
    if (busy) return; if (!o.name.trim()) { app.notice('이름을 먼저 적어 주세요.'); title.querySelector('input').focus(); return; } if (!app.store) { say.textContent = '아직 연결하는 중입니다. 잠시 뒤에 다시 눌러 주세요.'; return; }
    again.flush(); busy = go.disabled = true; say.textContent = '그리는 중입니다'; let message = '';
    try {
      const files = await iconFiles(valueOf(o), palOf(o), app.store, app.now(), label()), name = fileName(label(), '앱 아이콘', app.now(), null, 'zip'); if (gone) return;
      const result = await app.store.saveFile(name, new Blob([zipStore(files, app.now())], { type: 'application/zip' })); message = result === 'saved' ? '저장했습니다: ' + name : FAILS[result] ?? '';
    } catch (e) { message = FAILS[e.code] ?? FAILS.other; } finally { busy = go.disabled = false; }
    say.textContent = message;
  }
  const go = h('button', { type: 'button', class: 'btn xl go', onclick: save }, '묶음으로 저장', cell('save')), edit = h('button', { type: 'button', class: 'btn w', onclick: async () => { again.flush(); try { const doc = await iconDoc(valueOf(o), palOf(o), app.now(), label() + ' 아이콘'); if (!gone && location.hash === '#icon') app.go('edit', { doc, dirty: true }); } catch { say.textContent = FAILS.font_failed; } } }, '더 고치기');
  const syms = symbolPicker(app, o, { kinds: ['shape', 'object', 'letter', 'photo'], chosen: () => valueOf(o).mark, now, changed: drawScale }), colors = colorPicker(o, { now, soon, done: syms.draw });
  const paints = choices(PAINTS.map(([id, text]) => ({ id, label: text })), o.paint, id => { o.paint = id; now(); });
  const app4 = () => h('span', { class: 'ap' }, h('i'), h('em')), show = (text, ...kids) => h('figure', { class: 'show' }, h('div', {}, kids), h('figcaption', {}, text));
  const el = h('div', { class: 'page auto logo icon' }, h('h1', {}, '앱 아이콘'), toolTabs(app, 'icon'),
    h('div', { class: 'both' }, h('div', { class: 'side' }, title, group('심볼', ...syms.nodes, init), group('색', colors), group('바탕', paints), group('심볼 크기', scale)),
      h('div', { class: 'shows' }, h('div', { class: 'main1' }, faces.big, h('div', {}, count, h('div', { class: 'two' }, go, edit), say)),
        h('div', { class: 'three' }, show('아이폰 홈 화면', h('div', { class: 'home1' }, app4(), app4(), h('span', { class: 'ap' }, faces.phone, names[0]), app4(), app4(), app4())), show('안드로이드 (둥글게 잘릴 때)', h('div', { class: 'home1 an' }, app4(), app4(), h('span', { class: 'ap' }, faces.round, names[1]), app4(), app4(), app4())), show('브라우저 탭과 작은 크기', h('div', { class: 'tab1' }, h('div', { class: 'tb' }, faces.tab, names[2], h('i')), h('div', { class: 'mins' }, faces.s32, faces.s16)))))));
  syms.draw(); drawScale(); draw();
  return { el, ready: syms.show, update: syms.update, leave() { gone = true; syms.leave(); again.leave(); } };
}
