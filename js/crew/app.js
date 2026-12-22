// 크루용 앱: 함께 쓰는 앱에 DKO 계정과 올리기를 끼운다
import { startApp } from '../main.js';
import { makeStore } from '../store/claude.js';
import { setMark } from '../render/brand.js';
import { makeDownloads } from './files.js';
import { WORKS } from './works.js';
import { accountButton } from './account.js';
import { openSend } from './send.js';

export function startCrew(root, { session }) {
  const mark = me => setMark({ name: 'DKO', nick: me?.nick ?? '' });
  mark(null);
  const app = startApp(root, makeStore({ downloads: makeDownloads() }), {
    works: WORKS, offline: '지금은 작업이 남지 않습니다. 다 만들면 DKO에 올리거나 그림으로 저장하세요.',
    side: app => accountButton(app, session), share: { label: 'DKO에 올리기', open: (app, doc) => openSend(app, doc, session) },
  });
  session.watch(me => { mark(me); app.view?.update?.(); }); // 그림의 표시에 닉네임이 들어간다
  session.resume();
  addEventListener('beforeunload', e => { if (app.view?.losing) e.preventDefault(); });
  return app;
}
