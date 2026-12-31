const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n; });
export function crc32(bytes, crc = 0) { crc = ~crc; for (let i = 0; i < bytes.length; i++) crc = TABLE[(crc ^ bytes[i]) & 255] ^ crc >>> 8; return ~crc >>> 0; }

/** 압축하지 않는 zip. PNG는 이미 압축되어 있다. */
export function zipStore(files, when = new Date()) {
  const time = when.getHours() << 11 | when.getMinutes() << 5 | when.getSeconds() >> 1, date = when.getFullYear() - 1980 << 9 | when.getMonth() + 1 << 5 | when.getDate();
  const parts = [], central = []; let at = 0;
  const put = (list, spec) => { const b = new Uint8Array(spec.reduce((n, [, s]) => n + s, 0)), v = new DataView(b.buffer); let o = 0; for (const [x, s] of spec) { s === 2 ? v.setUint16(o, x, true) : v.setUint32(o, x, true); o += s; } list.push(b); return b.length; };
  for (const { name, bytes } of files) {
    const n = new TextEncoder().encode(name), common = [[20, 2], [0x800, 2], [0, 2], [time, 2], [date, 2], [crc32(bytes), 4], [bytes.length, 4], [bytes.length, 4], [n.length, 2], [0, 2]];
    put(central, [[0x02014b50, 4], [20, 2], ...common, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]]); central.push(n);
    at += put(parts, [[0x04034b50, 4], ...common]) + n.length + bytes.length; parts.push(n, bytes);
  }
  const size = central.reduce((n, b) => n + b.length, 0); put(central, [[0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [size, 4], [at, 4], [0, 2]]);
  const all = [...parts, ...central], out = new Uint8Array(all.reduce((n, b) => n + b.length, 0)); let o = 0; for (const b of all) { out.set(b, o); o += b.length; }
  return out;
}

const wrong = () => Object.assign(new Error('zip이 아니거나 상했습니다'), { code: 'bad_file' });
/** 압축을 푼다. 적힌 크기보다 커지면 멈춘다 */
async function inflate(body, size) {
  const read = new Blob([body]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), out = new Uint8Array(size); let at = 0;
  for (;;) { const { done, value } = await read.read(); if (done) return at === size ? out : null; if (at + value.length > size) { read.cancel().catch(() => {}); return null; } out.set(value, at); at += value.length; }
}
/** zip을 Map(이름 → 내용)으로 */
export async function zipRead(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.length), out = new Map(), text = new TextDecoder();
  let room = 1e7 + bytes.length * 20; // 풀어서 이보다 커지면 일부러 부풀린 파일이다. 그림은 거의 줄지 않는다
  try {
    let end = bytes.length - 22;
    const far = Math.max(0, end - 65535); // 끝 표시 뒤에는 설명이 65535바이트까지만 올 수 있다
    while (v.getUint32(end, true) !== 0x06054b50) if (--end < far) throw wrong();
    let at = v.getUint32(end + 16, true);
    for (let n = v.getUint16(end + 10, true); n > 0; n--) {
      if (v.getUint32(at, true) !== 0x02014b50) throw wrong();
      const crc = v.getUint32(at + 16, true), way = v.getUint16(at + 10, true), packed = v.getUint32(at + 20, true), size = v.getUint32(at + 24, true), name = v.getUint16(at + 28, true), head = v.getUint32(at + 42, true);
      if (v.getUint32(head, true) !== 0x04034b50) throw wrong();
      const from = head + 30 + v.getUint16(head + 26, true) + v.getUint16(head + 28, true), raw = bytes.subarray(from, from + packed), body = (room -= size) < 0 ? null : way === 0 ? raw : way === 8 ? await inflate(raw, size) : null;
      if (body?.length !== size || crc32(body) !== crc) throw wrong();
      out.set(text.decode(bytes.subarray(at + 46, at + 46 + name)).replaceAll('\\', '/'), body); // 윈도우의 어떤 도구는 폴더를 \로 적는다
      at += 46 + name + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
    }
  } catch { throw wrong(); }
  return out;
}
