/** PNG들을 favicon.ico 하나로. list: [{ size, bytes }] */
export function icoOf(list) {
  let at = 6 + 16 * list.length; const out = new Uint8Array(at + list.reduce((n, f) => n + f.bytes.length, 0)), v = new DataView(out.buffer);
  v.setUint16(2, 1, true); v.setUint16(4, list.length, true);
  list.forEach(({ size, bytes }, i) => { const p = 6 + 16 * i; out[p] = out[p + 1] = size & 255; v.setUint16(p + 4, 1, true); v.setUint16(p + 6, 32, true); v.setUint32(p + 8, bytes.length, true); v.setUint32(p + 12, at, true); out.set(bytes, at); at += bytes.length; });
  return out;
}
