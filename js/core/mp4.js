// 압축된 장면들을 MP4 파일 하나로 담는다. 소리는 없다. 찾기 표(moov)를 앞에 두어 다 받기 전에도 재생이 시작된다.
const enc = new TextEncoder(), STEP = 512; // 장면 하나의 길이. 1초는 fps * STEP
const u8 = (...n) => Uint8Array.from(n), u16 = (...n) => u8(...n.flatMap(v => [v >>> 8 & 255, v & 255])), u32 = (...n) => u8(...n.flatMap(v => [v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255]));
function join(parts) { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; }
const box = (type, ...parts) => { const body = join(parts); return join([u32(body.length + 8), enc.encode(type), body]); };
/** 판 번호와 표시가 붙는 상자 */
const full = (type, version, flags, ...parts) => box(type, u32(version << 24 | flags), ...parts);
const zeros = n => new Uint8Array(n), MATRIX = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);
/** 같은 값이 이어지면 [개수, 값]으로 */
const runs = list => { const out = []; for (const v of list) { const last = out.at(-1); if (last?.[1] === v) last[0]++; else out.push([1, v]); } return out; };

const PRIMARIES = { bt709: 1, bt470bg: 5, smpte170m: 6, bt2020: 9, smpte432: 12 }, TRANSFER = { bt709: 1, smpte170m: 6, linear: 8, 'iec61966-2-1': 13 }, MATRICES = { bt709: 1, bt470bg: 5, smpte170m: 6, 'bt2020-ncl': 9 };
function colr(c) {
  const p = PRIMARIES[c?.primaries], t = TRANSFER[c?.transfer], m = MATRICES[c?.matrix];
  return p === undefined || t === undefined || m === undefined ? [] : [box('colr', enc.encode('nclx'), u16(p, t, m), u8(c.fullRange ? 128 : 0))];
}

/**
 * w, h: 크기, fps: 1초의 장면 수, avcC: 압축기가 준 설명, color: 색 규격(VideoColorSpace의 값),
 * frames: 나온 차례대로 { data, key(여기서부터 볼 수 있는 장면), pts(몇 번째로 보일 장면) }
 */
export function mp4({ w, h, fps, avcC, color, frames }) {
  if (!frames.length || !avcC?.length) throw new Error('담을 장면이 없습니다');
  const n = frames.length, scale = fps * STEP, length = n * STEP, sizes = frames.map(f => f.data.length), keys = frames.flatMap((f, i) => f.key ? [i + 1] : []);
  const lag = Math.max(0, ...frames.map((f, i) => i - f.pts)); // 뒤에 나온 장면이 먼저 보여야 하면 그만큼 모두 늦추고, 앞의 빈 시간은 건너뛰게 적는다
  const shifts = runs(frames.map((f, i) => (f.pts - i + lag) * STEP)), moved = shifts.length > 1;
  const entry = box('avc1', zeros(6), u16(1), zeros(16), u16(w, h), u32(0x480000, 0x480000, 0), u16(1), zeros(32), u16(24, 65535), box('avcC', avcC), ...colr(color));
  const table = at => box('stbl', full('stsd', 0, 0, u32(1), entry), full('stts', 0, 0, u32(1, n, STEP)), ...(keys.length < n ? [full('stss', 0, 0, u32(keys.length, ...keys))] : []),
    ...(moved ? [full('ctts', 0, 0, u32(shifts.length, ...shifts.flat()))] : []), full('stsc', 0, 0, u32(1, 1, n, 1)), full('stsz', 0, 0, u32(0, n, ...sizes)), full('stco', 0, 0, u32(1, at)));
  const moov = at => box('moov', full('mvhd', 0, 0, u32(0, 0, scale, length, 0x10000), u16(0x100, 0), zeros(8), MATRIX, zeros(24), u32(2)),
    box('trak', full('tkhd', 0, 3, u32(0, 0, 1, 0, length), zeros(8), u16(0, 0, 0, 0), MATRIX, u32(w * 65536, h * 65536)), ...(moved ? [box('edts', full('elst', 0, 0, u32(1, length, lag * STEP), u16(1, 0)))] : []),
      box('mdia', full('mdhd', 0, 0, u32(0, 0, scale, length), u16(0x55C4, 0)), full('hdlr', 0, 0, u32(0), enc.encode('vide'), zeros(12), enc.encode('CANVAS\0')),
        box('minf', full('vmhd', 0, 1, zeros(8)), box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))), table(at)))));
  const ftyp = box('ftyp', enc.encode('isom'), u32(512), enc.encode('isomiso2avc1mp41')), head = ftyp.length + moov(0).length + 8; // 자리의 숫자는 길이가 늘 같다
  return join([ftyp, moov(head), box('mdat', ...frames.map(f => f.data))]);
}
