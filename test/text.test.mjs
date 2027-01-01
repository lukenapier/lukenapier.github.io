import test from 'node:test';
import assert from 'node:assert/strict';
import { toFile, fromFile, blank, tagsOf, linksOf, nameOf, search, backlinks, blocks, inline, plain, isVerse, isId, cleanTag, tagCounts } from '../personal/text.js';
import { qr } from '../personal/qr.js';
import fs from 'node:fs';
import { land, W } from '../personal/land.js';
import { open, spots, SPOTS, FILE } from '../personal/cities.js';
const book = open(fs.readFileSync(new URL('../personal/cities.txt', import.meta.url), 'utf8')), top = (q) => book.find(q)[0];
const make = (o) => ({ ...blank('journal'), ...o });

test('an entry survives being written to a file and read back', () => {
  const e = make({ title: 'Quotes " and: colons', body: '---\nnot a header\n---\n  indented\n\n\nend', tags: ['uno', 'niño'], place: { name: 'Cusco', lat: -13.5, lon: -72 }, media: [{ file: 'media/a-1.jpg', type: 'image/jpeg' }], look: 3 });
  assert.deepEqual(fromFile(e.id, toFile(e)), e);
  assert.ok(isId(e.id));
});
test('files edited by hand in another app still open', () => {
  const e = fromFile('20270101-0a1b2c3d', '---\r\ntitle: My day\r\ntags: [one, two]\r\nsection: nowhere\r\ndate: soon\r\n---\r\nhello');
  assert.equal(e.title, 'My day'); assert.deepEqual(e.tags, ['one', 'two']); assert.equal(e.section, 'journal'); assert.equal(e.date, '2027-01-01'); assert.equal(e.body, 'hello');
  assert.equal(fromFile('20270101-0a1b2c3d', 'just words').body, 'just words');
  assert.deepEqual(fromFile('20270101-0a1b2c3d', '---\nmedia: [{"file":"../entries/x.md"}]\n---\n').media, []);
});
test('tags come from the box and from the writing, in any language', () => {
  assert.deepEqual(tagsOf(make({ tags: ['Dreams'], body: '# Heading\nI #dreams of #montañas and #2027 and a#b (#sí)' })), ['dreams', 'montañas', 'sí']);
  assert.equal(cleanTag('  #Big Idea! '), 'big-idea');
  assert.deepEqual(tagCounts([make({ tags: ['a'] }), make({ tags: ['a', 'b'] })]), [['a', 2], ['b', 1]]);
});
test('links point both ways', () => {
  const a = make({ title: 'Canción' }), b = make({ id: '20270102-00000000', body: 'see [[cancion]] and [[Other thing]]' });
  assert.deepEqual(linksOf(b), ['cancion', 'Other thing']); assert.deepEqual(backlinks([a, b], a), [b]);
});
test('search ignores accents, needs every word, and ranks titles first', () => {
  const a = make({ title: 'El corazón' }), b = make({ id: '20270102-00000000', body: 'mi corazon late', tags: ['amor'] });
  assert.deepEqual(search([b, a], 'corazon'), [a, b]); assert.deepEqual(search([a, b], 'corazón #amo'), [b]); assert.deepEqual(search([a, b], 'zzz'), []); assert.equal(search([a, b], '').length, 2);
});
test('names fall back to the first line', () => { assert.equal(nameOf(make({ body: '\n**Hello** there\nmore' })), 'Hello there'); assert.equal(nameOf(make({})), 'Untitled'); });
test('writing keeps its line breaks and nothing unsafe becomes a link', () => {
  const b = blocks('one\ntwo\n\n# Big\n> said\n- a\n- b\n\n---');
  assert.deepEqual(b.map((x) => [x.t, x.lines?.length]), [['p', 2], ['h', 1], ['quote', 1], ['list', 2], ['hr', undefined]]);
  assert.deepEqual(inline('[x](javascript:alert(1))').filter((x) => x.t === 'a'), []);
  assert.deepEqual(inline('<img src=x onerror=1>'), ['<img src=x onerror=1>']);
  assert.equal(inline('2 * 3 * 4')[0], '2 * 3 * 4'); assert.equal(inline('snake_case_name')[0], 'snake_case_name');
  assert.equal(inline('go https://a.b/c_d_e.')[1].href, 'https://a.b/c_d_e');
  assert.equal(plain('**a** [[b]] [c](http://d)'), 'a b c');
});
test('poems are spotted by their short lines', () => {
  assert.ok(isVerse(make({ section: 'duende', body: 'the sea\nthe sea\nagain' }))); assert.ok(!isVerse(make({ section: 'duende', body: 'x'.repeat(200) + '\n' + 'y'.repeat(200) })));
});
test('the map knows land from sea, and cities sit on or next to land', () => {
  const g = land(), at = (lat, lon) => g[Math.floor((lat + 90) / 2) * W + Math.floor((lon + 180) / 2)];
  for (const [lat, lon] of [[40, -100], [-10, -55], [48, 5], [25, 10], [60, 100], [-25, 135]]) assert.equal(at(lat, lon), 255, `${lat},${lon}`);
  for (const [lat, lon] of [[30, -40], [0, -150], [-30, 80], [35, 18]]) assert.equal(at(lat, lon), 0, `${lat},${lon}`);
  for (const c of SPOTS) assert.ok(Math.abs(c.lat) <= 90 && Math.abs(c.lon) <= 180, c.name);
  let dry = 0; const some = ['Madrid', 'Denver', 'Nairobi', 'Delhi', 'Warsaw', 'Brasilia', 'Chicago', 'Riyadh', 'Alice Springs', 'Novosibirsk'].map(top); for (const c of some) if (!at(c.lat, c.lon)) dry++; assert.equal(dry, 0);
});

// Reads a code the way a scanner does: format bits, unmask, collect, check the error correction, decode.
function read(m) {
  const n = m.length, v = (n - 17) / 4, EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; } const mul = (a, b) => a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0;
  let f = 0; for (let i = 14; i >= 8; i--) f = f << 1 | m[8][i === 8 ? 7 : 14 - i]; f = f << 1 | m[8][8]; f = f << 1 | m[7][8]; for (let i = 5; i >= 0; i--) f = f << 1 | m[i][8];
  const spec = ['111011111000100', '111001011110011', '111110110101010', '111100010011101', '110011000101111', '110001100011000', '110110001000001', '110100101110110'];   // published table, level L
  const mask = spec.indexOf(f.toString(2).padStart(15, '0')); assert.ok(mask >= 0, 'format bits are a published value');
  const M = [(r, c) => (r + c) % 2, (r) => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2, (r, c) => r * c % 2 + r * c % 3, (r, c) => (r * c % 2 + r * c % 3) % 2, (r, c) => ((r + c) % 2 + r * c % 3) % 2][mask];
  const AL = { 2: [6, 18], 3: [6, 22], 5: [6, 30], 7: [6, 22, 38], 10: [6, 28, 50], 11: [6, 30, 54], 12: [6, 32, 58] }[v] || [];
  const fn = (r, c) => (r < 9 && c < 9) || (r < 9 && c >= n - 8) || (r >= n - 8 && c < 9) || r === 6 || c === 6 || (v >= 7 && ((r < 6 && c >= n - 11) || (c < 6 && r >= n - 11))) || AL.some((a) => AL.some((b) => !((a === 6 && b === 6) || (a === 6 && b === AL.at(-1)) || (b === 6 && a === AL.at(-1))) && Math.abs(r - a) < 3 && Math.abs(c - b) < 3));
  const bits = []; let up = true; for (let c = n - 1; c > 0; c -= 2) { if (c === 6) c--; for (let i = 0; i < n; i++) { const r = up ? n - 1 - i : i; for (const x of [c, c - 1]) if (!fn(r, x)) bits.push(m[r][x] ^ (M(r, x) ? 0 : 1)); } up = !up; }
  const words = []; for (let i = 0; i + 8 <= bits.length; i += 8) words.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  const [ec, nb] = { 2: [10, 1], 3: [15, 1], 5: [26, 1], 7: [20, 2], 10: [18, 4], 11: [20, 4], 12: [24, 4] }[v], short = nb - words.length % nb, dl = Math.floor(words.length / nb) - ec, B = Array.from({ length: nb }, () => []); let k = 0;
  for (let i = 0; i <= dl; i++) for (let b = 0; b < nb; b++) if (i < dl || b >= short) B[b].push(words[k++]); const data = B.flat(); for (let i = 0; i < ec; i++) for (let b = 0; b < nb; b++) B[b].push(words[k++]);
  for (const b of B) for (let s = 0; s < ec; s++) assert.equal(b.reduce((a, x) => mul(a, EXP[s]) ^ x, 0), 0, 'error correction adds up');
  const s = data.map((x) => x.toString(2).padStart(8, '0')).join(''), cb = v < 10 ? 8 : 16; assert.equal(s.slice(0, 4), '0100'); const len = parseInt(s.slice(4, 4 + cb), 2);
  return Buffer.from(Array.from({ length: len }, (_, i) => parseInt(s.slice(4 + cb + i * 8, 12 + cb + i * 8), 2))).toString();
}
test('phone codes read back exactly', () => { for (const len of [26, 45, 100, 150, 250, 300, 350]) { const t = 'https://lukenapier.github.io/#/pair/'.padEnd(len, 'aZ9_-').slice(0, len); assert.equal(read(qr(t)), t); } });
test('any city can be found, whatever the accents, and lands in the right spot', () => {
  const near = (q, lat, lon, where) => { const c = top(q); assert.ok(c && Math.hypot(c.lat - lat, c.lon - lon) < 0.3, `${q}: ${JSON.stringify(c)}`); if (where) assert.match(c.in, where); };
  assert.ok(book.total > 230000);
  near('madrid', 40.42, -3.7, /Spain/); near('São Paulo', -23.55, -46.63, /Brazil/); near('sao paulo', -23.55, -46.63); near('lodz', 51.77, 19.47); near('SEVILLE', 37.38, -5.97, /Spain/); near('xian', 34.26, 108.93);
  near('new york', 40.71, -74, /New York, United States/); near('springfield, illinois', 39.8, -89.64); near('springfield oregon', 44.05, -123.02); near('cordoba, spain', 37.89, -4.77); near('calgary', 51.05, -114.07, /Alberta/); near('hobart', -42.88, 147.33, /Tasmania/); near('suva', -18.14, 178.44, /Fiji/); near('ushuaia', -54.8, -68.3); near('hong kong', 22.28, 114.17);
  assert.ok(!book.find('new york').some((c) => c.name === 'Jakarta')); assert.ok(book.find('sa').some((c) => c.name === 'São Paulo')); assert.ok(!book.find('sa').some((c) => c.name === 'Jakarta'));
  for (const q of ['', 'a', '  ', ',', 'zzzzqq', '[[', '\\', 'x, y']) assert.ok(Array.isArray(book.find(q)), q);
  assert.equal(spots('machu')[0].name, 'Machu Picchu'); assert.equal(spots('chichen')[0].lat, 20.68);
});
test('the offline copy includes every file the page needs', () => {
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), dir = new URL('../personal/', import.meta.url);
  for (const n of [...fs.readdirSync(dir).filter((x) => x.endsWith('.js')).map((x) => '/personal/' + x), '/sky.js', '/universe.js', '/style.css']) assert.ok(sw.includes(`'${n}'`), n);
  assert.match(FILE, /^\/personal\/cities\.txt\?v=[0-9a-f]{8}$/);
});
