// 그림 파일의 머리만 읽어 크기를 안다. 펼치기 전에 너무 큰 그림을 거르는 데 쓴다.

/** { w, h }. PNG, JPG, WebP가 아니거나 잘렸으면 null */
export function picSize(b) { const s = read(b); return s?.w > 0 && s.h > 0 ? s : null; }
function read(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.length), word = at => String.fromCharCode(...b.subarray(at, at + 4)), three = at => v.getUint16(at, true) | v.getUint8(at + 2) << 16;
  try {
    if (v.getUint32(0) === 0x89504E47) return word(12) === 'IHDR' ? { w: v.getUint32(16), h: v.getUint32(20) } : null;
    if (word(0) === 'RIFF' && word(8) === 'WEBP') {
      const kind = word(12), bits = v.getUint32(21, true);
      if (kind === 'VP8X') return { w: three(24) + 1, h: three(27) + 1 };
      if (kind === 'VP8L') return { w: (bits & 0x3FFF) + 1, h: (bits >>> 14 & 0x3FFF) + 1 };
      return kind === 'VP8 ' ? { w: v.getUint16(26, true) & 0x3FFF, h: v.getUint16(28, true) & 0x3FFF } : null;
    }
    if (v.getUint16(0) !== 0xFFD8) return null;
    for (let at = 2; v.getUint8(at) === 0xFF;) { // JPG는 토막을 차례로 건너뛰며 크기가 적힌 토막을 찾는다
      const mark = v.getUint8(at + 1);
      if (mark === 0xFF) { at++; continue; }
      if (mark === 0x01 || mark >= 0xD0 && mark <= 0xD8) { at += 2; continue; } // 길이가 없는 토막
      if (mark >= 0xC0 && mark <= 0xCF && ![0xC4, 0xC8, 0xCC].includes(mark)) return { w: v.getUint16(at + 7), h: v.getUint16(at + 5) };
      const long = v.getUint16(at + 2);
      if (long < 2 || mark === 0xDA) return null; // 그림이 시작됐는데 크기가 없었다
      at += 2 + long;
    }
  } catch { /* 잘린 파일 */ }
  return null;
}
/** 아이폰이 한 판에 펼칠 수 있는 넓이를 넘는지. 앱이 올릴 때 줄이는 크기(긴 변 2560)보다 넉넉하다 */
export const tooBig = ({ w, h }) => w * h > 4096 * 4096 || Math.max(w, h) > 16384;
