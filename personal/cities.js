// Finds any of about 238,000 towns and cities without asking the internet. The list is one text file, loaded once.
// Places from GeoNames (geonames.org), CC BY 4.0. tools/pack-cities.mjs makes the file.

// Spots that are not towns, placed by hand.
export const SPOTS = `Lake Atitlán 14.7 -91.2|Galápagos -0.7 -90.4|Machu Picchu -13.16 -72.54|Salar de Uyuni -20.1 -67.5|Easter Island -27.1 -109.4|Patagonia -50.3 -72.3|Maui 20.8 -156.3|Santorini 36.4 25.4|Göbekli Tepe 37.22 38.92|Petra 30.33 35.44|Kilimanjaro -3.07 37.35|Everest 27.99 86.93|Angkor Wat 13.41 103.87|Uluru -25.34 131.04|Fiji -17.8 178|Tahiti -17.7 -149.4|Antarctica -75 0|Pripyat 51.4 30.06|Mount Fuji 35.36 138.73|Stonehenge 51.18 -1.83|Chichén Itzá 20.68 -88.57|Teotihuacán 19.69 -98.84|Tikal 17.22 -89.62|Nazca Lines -14.74 -75.13|Lake Titicaca -15.8 -69.4|Iguazú Falls -25.69 -54.44|Death Valley 36.5 -117|Zion 37.3 -113.03|Yosemite 37.75 -119.59|Yellowstone 44.6 -110.5|Grand Canyon 36.1 -112.1|Joshua Tree 33.88 -115.9|Loch Ness 57.3 -4.45|Great Barrier Reef -18.3 147.7`
  .split('|').map((s) => { const m = /^(.+) (-?[\d.]+) (-?[\d.]+)$/.exec(s); return { name: m[1], lat: +m[2], lon: +m[3], where: '' }; });

const SWAP = { ø: 'o', ł: 'l', đ: 'd', ð: 'd', ß: 'ss', æ: 'ae', œ: 'oe', ı: 'i', þ: 'th', ə: 'e' };
// One line in, one line out, so line numbers still match.
export const flat = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[øłđðßæœıþə]/g, (c) => SWAP[c]).replace(/['’‘ʻʼ`.]/g, '').replace(/[-–]/g, ' ');

const BASE = 94, countries = new Intl.DisplayNames('en', { type: 'region' });
export function open(text) {
  const a = text.indexOf('\n'), b = text.indexOf('\n', a + 1);
  const groups = JSON.parse(text.slice(0, a)), codes = text.slice(a + 1, b), names = text.slice(b + 1).split('\n'), total = codes.length / 6;
  const low = '\n' + flat(text.slice(b + 1)) + '\n', starts = new Uint32Array(names.length), first = new Uint32Array(groups.length);
  for (let i = 0, at = 0; i < names.length; i++) { starts[i] = at; at = low.indexOf('\n', at + 1); }
  groups.reduce((n, g, i) => { first[i] = n; return n + g[2]; }, 0);
  const below = (list, v) => { let lo = 0, hi = list.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (list[m] <= v) lo = m; else hi = m - 1; } return lo; };
  const weight = (i) => codes.charCodeAt(i * 6 + 5);
  const home = (line) => (line < total ? line : +names[line].split('\t')[1]);     // other names point at their city
  function read(i) {
    let n = 0; for (let k = 0; k < 5; k++) n = n * BASE + codes.charCodeAt(i * 6 + k) - 33;
    const [cc, region, , named] = groups[below(first, i)];
    return { i, name: names[i], lat: +(Math.floor(n / 36001) / 100 - 90).toFixed(2), lon: +((n % 36001) / 100 - 180).toFixed(2), country: countries.of(cc).replace(' SAR China', ''), region, named: !!named, weight: weight(i) };
  }
  function scan(q, hint, max) {
    const best = new Map(), keep = (line, bonus) => { const i = home(line), s = weight(i) + bonus; if (!(best.get(i) >= s)) best.set(i, s); };
    for (let at = low.indexOf('\n' + q); at >= 0; at = low.indexOf('\n' + q, at + 1)) { const end = low[at + 1 + q.length], line = below(starts, at);
      const nick = line >= total && end !== '\t';
      if (nick && (q.length < 4 || low.indexOf('\t', at) - at > q.length + 5)) continue;      // other names have to be nearly typed out
      keep(line, end === '\n' || end === '\t' ? 24 : end === ' ' ? 6 : nick ? -15 : 0); }
    if (q.length > 3) for (let at = low.indexOf(' ' + q); at >= 0; at = low.indexOf(' ' + q, at + 1)) { const line = below(starts, at); if (line < total) keep(line, -12); }
    let list = [...best].sort((x, y) => y[1] - x[1]);
    if (!hint) return list.slice(0, max).map((x) => read(x[0]));
    const out = []; for (const [i] of list) { const c = read(i); if (flat(`${c.country} ${c.region}`).split(' ').some((w, k, all) => all.slice(k).join(' ').startsWith(hint)) && out.push(c) >= max) break; }
    return out;
  }
  return {
    total, read, name: (i) => names[i],
    // "cordoba", "cordoba, argentina" and "springfield illinois" all work.
    find(text2, max = 8) {
      const [q, hint] = text2.split(',').map((s) => flat(s).trim().replace(/\s+/g, ' ')); if (q.length < 2) return [];
      let list = scan(q, hint, max);
      for (let k = q.lastIndexOf(' '); k > 1 && !hint && list.length < max; k = q.lastIndexOf(' ', k - 1)) list = [...list, ...scan(q.slice(0, k), q.slice(k + 1), max).filter((c) => !list.some((o) => o.i === c.i))].slice(0, max);
      const same = (c) => list.filter((o) => o.name === c.name && o.country === c.country).length > 1;
      return list.map((c) => ({ name: c.name, lat: c.lat, lon: c.lon, in: c.named ? `${c.region}, ${c.country}` : c.country, where: c.named ? `${c.region}, ${c.country}` : same(c) && c.region && c.region !== c.name ? `${c.country}, region of ${c.region}` : c.country }));
    },
  };
}
export const FILE = '/personal/cities.txt?v=e2999d91';
let loading, opening;
const raw = () => loading ||= fetch(FILE).then((r) => { if (!r.ok) throw new Error('cities ' + r.status); return r.text(); }).catch((e) => { loading = null; throw e; });
export const load = () => opening ||= raw().then(open).catch((e) => { opening = null; throw e; });
// Only where the places are and how big: latitude, longitude and size for each, in degrees.
export function points(text) {
  const a = text.indexOf('\n') + 1, n = (text.indexOf('\n', a) - a) / 6, out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { let v = 0; for (let k = 0; k < 5; k++) v = v * BASE + text.charCodeAt(a + i * 6 + k) - 33; out[i * 3] = Math.floor(v / 36001) / 100 - 90; out[i * 3 + 1] = (v % 36001) / 100 - 180; out[i * 3 + 2] = text.charCodeAt(a + i * 6 + 5) - 33; }
  return out;
}
export const lights = () => raw().then(points);
export const spots = (text) => { const q = flat(text).trim(); return q.length < 2 ? [] : SPOTS.filter((s) => (' ' + flat(s.name)).includes(' ' + q)); };
