// Small QR encoder: byte mode, lowest error correction, versions 1 to 15 (up to 520 bytes).
const ECC = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22], BLOCKS = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6];
const EXP = [], LOG = [];
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);

function rawModules(v) {
  let n = (16 * v + 128) * v + 64;
  if (v >= 2) { const a = Math.floor(v / 7) + 2; n -= (25 * a - 10) * a - 55; if (v >= 7) n -= 36; }
  return n;
}
function generator(deg) {
  let g = [1];
  for (let i = 0; i < deg; i++) { const r = [...g, 0]; g.forEach((c, j) => { r[j + 1] ^= mul(c, EXP[i]); }); g = r; }
  return g.slice(1);
}
function remainder(data, gen) {
  const r = gen.map(() => 0);
  for (const b of data) { const f = b ^ r.shift(); r.push(0); gen.forEach((c, i) => { r[i] ^= mul(c, f); }); }
  return r;
}
function align(v) {
  if (v === 1) return [];
  const n = Math.floor(v / 7) + 2, step = Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2, out = [6];
  for (let p = v * 4 + 10; out.length < n; p -= step) out.splice(1, 0, p);
  return out;
}
const MASKS = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];

export function qr(text) {
  const bytes = [...new TextEncoder().encode(text)];
  let v = 1, cap;
  for (; ; v++) { if (v > 15) throw new Error('Too long for a QR code'); cap = Math.floor(rawModules(v) / 8) - ECC[v] * BLOCKS[v]; if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= cap * 8) break; }
  const bits = [], add = (n, len) => { for (let i = len - 1; i >= 0; i--) bits.push(n >> i & 1); };
  add(4, 4); add(bytes.length, v < 10 ? 8 : 16); for (const b of bytes) add(b, 8);
  add(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let p = 0xec; data.length < cap; p ^= 0xec ^ 0x11) data.push(p);

  const total = Math.floor(rawModules(v) / 8), nb = BLOCKS[v], short = nb - total % nb, len = Math.floor(total / nb), gen = generator(ECC[v]), parts = [];
  for (let i = 0, k = 0; i < nb; i++) { const d = data.slice(k, k += len - ECC[v] + (i < short ? 0 : 1)); parts.push([d, remainder(d, gen)]); }
  const words = [];
  for (let i = 0; i <= len - ECC[v]; i++) for (const [d] of parts) if (i < d.length) words.push(d[i]);
  for (let i = 0; i < ECC[v]; i++) for (const [, e] of parts) words.push(e[i]);

  const n = v * 4 + 17, m = Array.from({ length: n }, () => Array(n).fill(0)), fixed = m.map((r) => r.slice());
  const set = (x, y, on) => { if (x >= 0 && y >= 0 && x < n && y < n) { m[y][x] = on ? 1 : 0; fixed[y][x] = 1; } };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, d !== 2 && d !== 4); }
  const al = align(v), last = al.length - 1;
  al.forEach((cx, i) => al.forEach((cy, j) => { if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(cx + x, cy + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); }));
  const format = (mask) => {
    const d = 1 << 3 | mask; let r = d; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >> 9) * 0x537;
    const b = (d << 10 | r) ^ 0x5412, bit = (i) => b >> i & 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(n - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, n - 15 + i, bit(i));
    set(8, n - 8, 1);
  };
  format(0);
  if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >> 11) * 0x1f25; const b = v << 12 | r; for (let i = 0; i < 18; i++) { const a = n - 11 + i % 3, c = Math.floor(i / 3); set(a, c, b >> i & 1); set(c, a, b >> i & 1); } }
  let k = 0;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let s = 0; s < n; s++) for (let j = 0; j < 2; j++) { const x = right - j, y = (right + 1 & 2) === 0 ? n - 1 - s : s; if (!fixed[y][x]) { m[y][x] = k < words.length * 8 ? words[k >> 3] >> (7 - (k & 7)) & 1 : 0; k++; } }
  }
  const flip = (f) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fixed[y][x] && !f(x, y)) m[y][x] ^= 1; };
  let best = 0, low = Infinity;
  MASKS.forEach((f, i) => { flip(f); format(i); const p = penalty(m, n); if (p < low) { low = p; best = i; } flip(f); });
  flip(MASKS[best]); format(best);
  return m;
}
function penalty(m, n) {
  let p = 0, dark = 0;
  for (const at of [(a, b) => m[a][b], (a, b) => m[b][a]]) for (let a = 0; a < n; a++) { let run = 0, prev = -1; for (let b = 0; b < n; b++) { const c = at(a, b); run = c === prev ? run + 1 : 1; prev = c; if (run === 5) p += 3; else if (run > 5) p++; } }
  for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) if (m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3;
  for (const r of m) for (const c of r) dark += c;
  return p + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
}
