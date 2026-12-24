// 공개해도 되는 작품 묶음. 크루용과 비공개 페이지가 함께 쓴다.
import { addPack } from '../core/packs.js';
import { addArt } from '../render/art.js';
import yagun from './yagun.js';

for (const pack of yagun) { addPack(pack); addArt(pack.art); }
