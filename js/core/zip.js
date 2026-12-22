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
