import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { readList, cleanPlaces, pinned, tuck, route, timed, whenText, pieces } from '../personal/places.js';
import { toFile, fromFile, blank, nameOf, search, connected, whereOf, spotOf } from '../personal/text.js';
import { open, apart } from '../personal/cities.js';
const book = open(fs.readFileSync(new URL('../personal/cities.txt', import.meta.url), 'utf8')), names = (l) => l.map((p) => [p.name, ...(p.spots || []).map((s) => s.name)]), id = (n) => `20260101-0000000${n}`;

test('a jotted list becomes trips, places and spots', () => {
  const t = readList('Asia (2023)\n- Japan\n\t- Tokyo, Kyoto, \n- Singapore\n# Alps (June 2021)\n+ Austria\n\t+ Innsbruck\n\t+ Hallstatt\n+ \n\n# Portugal, 2018\n* Lisbon: Belém, Alfama');
  assert.deepEqual(t.map((x) => [x.title, x.date, x.when]), [['Asia', '2023-01-01', '2023'], ['Alps', '2021-06-01', '2021-06'], ['Portugal', '2018-01-01', '2018']]);
  assert.deepEqual(t.map((x) => names(x.places)), [[['Japan', 'Tokyo', 'Kyoto'], ['Singapore']], [['Austria', 'Innsbruck', 'Hallstatt']], [['Lisbon', 'Belém', 'Alfama']]]);
});
test('a doubt is kept as a doubt, and nothing typed goes missing', () => {
  assert.deepEqual(pieces('Porto, (4th? maybe braga), Faro (2 nights), (?)'), [{ name: 'Porto' }, { name: 'braga', maybe: true }, { name: 'Faro (2 nights)' }]);
  const [t] = readList('- Chile\n  - Santiago'); assert.equal(t.title, ''); assert.equal(t.date, undefined); assert.deepEqual(names(t.places), [['Chile', 'Santiago']]);
  const [a, b] = readList('Peru 2020\nCusco\nLima\nBrazil 2022\nRio de Janeiro'); assert.deepEqual([names(a.places), names(b.places)], [[['Cusco'], ['Lima']], [['Rio de Janeiro']]]);
});
test('places are pinned inside the one above, and spelling can be off', () => {
  const at = (name, parent) => { const p = { name }, was = pinned(p, parent && { name: parent }, book); return [p.name, p.in, was]; };
  assert.deepEqual(at('inverness', 'Scotland'), ['Inverness', 'United Kingdom', null]); assert.deepEqual(at('Insbruk', 'Austria'), ['Innsbruck', 'Austria', 'Insbruk']);
  assert.deepEqual(at('Paris', 'Texas'), ['Paris', 'Texas, United States', null]); assert.deepEqual(at('Paris'), ['Paris', 'France', null]); assert.equal(at('UK')[0], 'UK'); assert.equal(at('Norwya')[0], 'Norway');
  assert.deepEqual(at("Grandma's house", 'Ireland'), ["Grandma's house", undefined, null]); assert.equal(at('Taj Mahall', 'India')[0], 'Taj Mahal');
});
test('a town finds its country, or the closer region that is already there', () => {
  let p = []; for (const n of ['Lisbon', 'Porto', 'Honolulu']) p = tuck(p, { key: n, ...book.match(n) }, book); assert.deepEqual(names(p), [['Portugal', 'Lisbon', 'Porto'], ['Hawaii', 'Honolulu']]);
  p = tuck([{ key: 'a', name: 'Ireland', lat: 53, lon: -7.6 }], { key: 'b', name: 'Galway', lat: 53.27, lon: -9.05, in: 'Ireland' }, book); assert.deepEqual(names(p), [['Ireland', 'Galway']]);
  p = tuck([{ key: 'a', name: 'UK' }, { key: 'b', name: 'Scotland' }], { key: 'c', ...book.match('Inverness') }, book); assert.deepEqual(names(p), [['UK'], ['Scotland', 'Inverness']]);
});
test('places survive a file, and a bad one is mended or dropped', () => {
  const places = [{ key: 'aa', name: 'Japan', lat: 36, lon: 138, spots: [{ key: 'bb', name: 'Tokyo', lat: 35.7, lon: 139.7, in: 'Japan', maybe: true, photos: [id(5)] }] }], e = { ...blank('travel'), id: id(1), ...timed(2023), places };
  const back = fromFile(id(1), toFile(e)); assert.deepEqual(back.places, places); assert.equal(back.when, '2023'); assert.equal(back.date, '2023-01-01'); assert.equal(nameOf(back), 'Japan'); assert.equal(search([back], 'tokyo').length, 1);
  assert.deepEqual(cleanPlaces(['Rome', { name: '' }, null, { key: 'rome', name: 'Oslo', lat: 999, photos: ['x'] }]), [{ key: 'rome', name: 'Rome' }, { key: 'rome-2', name: 'Oslo' }]);
  const m = { ...blank('travel'), id: id(2), trip: id(1), at: 'bb' }, pic = { ...blank('photos'), id: id(5) }; assert.equal(spotOf([back, m], m).name, 'Tokyo'); assert.equal(whereOf([back, m], m).lat, 35.7); assert.deepEqual(connected([back, pic], pic), [back]); assert.deepEqual(route(back).map((p) => p.key), ['bb']);
});
test('dates can be just a year', () => { assert.deepEqual(timed(2014), { date: '2014-01-01', when: '2014' }); assert.deepEqual(timed(2014, 7, 3), { date: '2014-07-03', when: undefined }); assert.equal(whenText('2014-07'), 'July 2014'); assert.equal(fromFile(id(1), '---\nwhen: 2014\n---\n').date, '2014-01-01'); });
test('letters apart', () => { assert.equal(apart('kitten', 'sitting', 4), 3); assert.equal(apart('a', 'abcdef', 2), 3); });

test('the sun and moon stand where they should', async () => {
  const { sunAt, moonAt } = await import('../personal/space.js'), near = (a, b, d) => assert.ok(Math.abs(((a - b + 540) % 360) - 180) < d, `${a} is not near ${b}`);
  const june = sunAt(Date.UTC(2024, 5, 20, 20, 51)); near(june.lat, 23.44, 0.05); near(june.lon, -132.3, 0.6); const march = sunAt(Date.UTC(2024, 2, 20, 3, 6)); near(march.lat, 0, 0.05);
  const t = Date.UTC(2024, 3, 8, 18, 21), s = sunAt(t), m = moonAt(t); near(s.lat, m.lat, 1.5); near(s.lon, m.lon, 2.5);      // the eclipse over North America
  const f = Date.UTC(2024, 8, 18, 2, 34), s2 = sunAt(f), m2 = moonAt(f); near(s2.lon, m2.lon + 180, 3);      // a full moon is opposite the sun
});
test('every sample photo is there and says who took it', async () => {
  const { SAMPLES, samplesFor } = await import('../personal/samples.js'), { existsSync, readdirSync } = await import('node:fs'); let n = 0;
  for (const k of SAMPLES) for (const s of samplesFor(k)) { n++; assert.ok(existsSync(new URL('..' + s.src, import.meta.url)), s.src); assert.ok(s.by && s.title && /^https:\/\/www\.flickr\.com\//.test(s.link), s.src); }
  assert.equal(n, readdirSync(new URL('../personal/samples', import.meta.url)).length); assert.equal(samplesFor('Kāneʻohe').length, 3); assert.equal(samplesFor('Vatican City').length, 3); assert.deepEqual(samplesFor('constructor'), []);
});

test('mountains and parks are known, and a name is never swapped for some other town', () => {
  const at = (name, parent, o = {}) => { const p = { name }; let q = null; pinned(p, parent && { name: parent }, book, { guess: false, ask: (m) => { q = m.name; }, ...o }); return [p.name, p.in, q]; }, ak = book.area('Alaska'), around = { lat: ak.lat, lon: ak.lon, reach: 1300 };
  for (const n of ['Denali', 'Denali National Park', 'Mt McKinley']) { assert.deepEqual(at(n), [n, 'Alaska, United States', null]); assert.deepEqual(at(n, 'Alaska'), [n, 'Alaska, United States', null]); }
  assert.deepEqual(at('Denalli'), ['Denalli', undefined, 'Denali']); assert.deepEqual(at('Hatcher Pass', 'Alaska').slice(0, 2), ['Hatcher Pass', undefined]);
  const q = { name: 'Denizly' }; assert.equal(pinned(q, null, book), null); assert.deepEqual(q, { name: 'Denizly' });      // not even in a pasted list
  assert.equal(at('Seward', null, { around })[1], 'Alaska, United States'); assert.equal(at('Paris', null, { around })[1], 'France');
  assert.deepEqual(names(tuck([], { key: 'a', ...book.match('Denali') }, book)), [['Alaska', 'Denali']]);
});
