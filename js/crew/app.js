// 공개 사이트의 앱: 누구나 쓰는 앱에 DKO 계정과 올리기를 끼운다
import { startApp } from '../main.js';
import { makeStore } from '../store/claude.js';
import { localDb } from '../store/local.js';
import { setMark } from '../render/brand.js';
import { makeDownloads } from './files.js';
import { WORKS } from './works.js';
import { idDesk } from './desk.js';
import { postsButton } from './mine.js';
import { openSend } from './send.js';
import { insideNote } from './inside.js';
import { createLink } from './link.js';
import { ID_HOME, ID_KEEP } from './id.js';

/** 이용 안내에서 공개 사이트에만 맞는 부분 */
const GUIDE = {
  kept: [
    ['작업이 남는 곳', ['만든 작업과 내 브랜드, 올린 사진은 지금 쓰는 브라우저에만 남습니다. THRE3RIC ID로 로그인해도 다른 기기나 다른 브라우저에서는 보이지 않습니다.', '브라우저의 사이트 데이터를 지우면 작업도 사라지고(주소가 같은 DKO나 스튜디오 홈페이지, THRE3RIC ID의 것을 지울 때도 같습니다), 아이폰은 오래 열지 않은 사이트의 작업을 스스로 지울 수 있습니다. 중요한 작업은 보관함에서 파일로 내보내 두세요. 다른 기기에서 그 파일을 불러와 이어서 할 수도 있습니다.', '카카오톡 같은 앱 안에서 열면 그림이 저장되지 않거나 작업이 따로 남을 수 있습니다. 사파리나 크롬에서 열어 주세요.']],
    ['밖으로 나가는 것', ['그림은 지금 쓰는 기기 안에서 만들어지고, 사진과 글은 어디로도 보내지 않습니다. 방문을 추적하는 도구도 없습니다.', 'DKO 크루가 로그인해서 "DKO에 올리기"를 누를 때만 고른 그림과 제목, 본문이 DKO로 갑니다.', 'THRE3RIC ID로 로그인하면 CANVAS가 ID의 이름과 캐릭터, 번호를 받아 이름과 캐릭터를 보여 주고, CANVAS를 연결했다는 것과 마지막에 쓴 때가 ID에 남습니다. 작업과 사진은 ID로 보내지 않습니다.', 'DKO가 THRE3RIC ID와 연동된 뒤에는, ID로 로그인할 때 DKO 크루인지 확인하려고 로그인했다는 증명을 DKO에 보냅니다. 크루이면 DKO에도 함께 로그인되고, 로그아웃도 함께 됩니다.', '로그인은 구글의 Firebase로 확인합니다. 로그인해 둔 브라우저에서는 페이지를 열 때도 확인하고, DKO에 로그인해 두었으면 작품으로 채우는 양식의 그림에 DKO 표시와 닉네임이 들어갑니다. 로그인해 두지 않았고 로그인, \'DKO에 올리기\', \'DKO에 올린 글\'을 누르지 않으면 Firebase에 연결하지 않습니다.', '이 사이트는 GitHub Pages에 있어서, 접속한 IP 주소가 GitHub의 기록에 남습니다.']],
  ],
  links: [['THRE3RIC ID 이용약관', ID_HOME + 'terms.html'], ['THRE3RIC ID 개인정보 처리방침', ID_HOME + 'privacy.html'], ['스튜디오 홈페이지', 'https://eric1013-pro.github.io/thre3ric-studio/'], ['사이트 코드', 'https://github.com/eric1013-pro/canvas']],
};
/** 작업은 이 기기의 브라우저에 남는다 */
const deviceStore = async () => makeStore({ downloads: makeDownloads(), device: true, ...await localDb() });

/** read(): DKO가 THRE3RIC ID로 들어오는 문을 열었는지 { mode, until } */
export function startCrew(root, { session, id, read, store = deviceStore() }) {
  const mark = me => setMark({ name: me ? 'DKO' : '', nick: me?.nick ?? '' }); // 로그인하지 않은 사람의 그림에는 아무 표시도 넣지 않는다
  const us = { session, id, link: createLink({ session, id, read }) }; mark(null); const back = us.link.resume(); let desk;
  const app = startApp(root, store, {
    works: WORKS, guide: GUIDE, top: insideNote(), offline: '이 브라우저에서는 작업이 남지 않습니다. 다 만들면 나가기 전에 그림으로 저장하세요.',
    side: app => (desk = idDesk(app, us, back)).side(), door: () => desk.door(), shelf: app => postsButton(app, us), share: { label: 'DKO에 올리기', short: 'DKO', lead: () => !!session.me, open: (app, doc) => openSend(app, doc, us) },
  });
  session.watch(me => { mark(me); app.view?.update?.(); }); // 그림의 표시에 닉네임이 들어간다
  addEventListener('storage', e => { if (e.key === ID_KEEP && e.newValue) id.resume(); if (!e.key || /^(dko-)?t3id[-:]/.test(e.key)) us.link.look(); }); addEventListener('online', () => us.link.resume()); // 다른 탭에서 로그인이 달라졌거나 끊겼던 연결이 돌아왔을 때
  addEventListener('beforeunload', e => { if (app.view?.unsaved) { e.preventDefault(); e.returnValue = ''; } }); // returnValue는 예전 브라우저에
  return app;
}
