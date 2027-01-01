// Reads when a photo was taken from the notes the camera left in the file. Nothing else in there is read or kept.
export function takenAt(u8) {
  // JPEG, HEIC and WebP all hold the same block. Look for its start instead of parsing each format.
  for (let i = 0; i < u8.length - 20; i++) {
    const le = u8[i] === 0x49 && u8[i + 1] === 0x49 && u8[i + 2] === 42 && u8[i + 3] === 0, be = u8[i] === 0x4d && u8[i + 1] === 0x4d && u8[i + 2] === 0 && u8[i + 3] === 42;
    if (!le && !be) continue;
    const t = read(new DataView(u8.buffer, u8.byteOffset + i, u8.length - i), le); if (t) return t;
  }
  return '';
}
function read(d, le) {
  const size = d.byteLength, u16 = (o) => (o + 2 <= size ? d.getUint16(o, le) : 0), u32 = (o) => (o + 4 <= size ? d.getUint32(o, le) : 0);
  const table = (at) => { const out = new Map(); if (!at || at + 2 > size) return out; const n = Math.min(u16(at), 200); for (let k = 0; k < n; k++) { const o = at + 2 + k * 12; out.set(u16(o), o); } return out; };
  const date = (o) => {
    if (o === undefined || u16(o + 2) !== 2) return '';
    let s = ''; const at = u32(o + 8); for (let k = 0; k < 19 && at + k < size; k++) s += String.fromCharCode(d.getUint8(at + k));
    const m = /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)$/.exec(s); if (!m) return '';
    const [, y, mo, da, h, mi, se] = m; return +y > 1900 && +mo >= 1 && +mo <= 12 && +da >= 1 && +da <= 31 && +h < 24 && +mi < 60 && +se < 61 ? `${y}-${mo}-${da}T${h}:${mi}:${se}` : '';
  };
  const top = table(u32(4)), more = top.has(0x8769) ? table(u32(top.get(0x8769) + 8)) : new Map();
  return date(more.get(0x9003)) || date(more.get(0x9004)) || date(top.get(0x0132));     // taken, then digitized, then last changed
}
