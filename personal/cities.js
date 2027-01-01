// Finds any of about 238,000 towns and cities without asking the internet. The list is one text file, loaded once.
// Places from GeoNames (geonames.org), CC BY 4.0. tools/pack-cities.mjs makes the file.

import { LANDS, LANDMARKS } from './landmarks.js';

// Spots that are not towns, placed by hand: name, then latitude and longitude.
export const SPOTS = `Lake Atitlán 14.7 -91.2|Galápagos -0.7 -90.4|Machu Picchu -13.16 -72.54|Salar de Uyuni -20.1 -67.5|Easter Island -27.1 -109.4|Patagonia -50.3 -72.3|Göbekli Tepe 37.22 38.92|Petra 30.33 35.44|Kilimanjaro -3.07 37.35|Everest 27.99 86.93|Angkor Wat 13.41 103.87|Uluru -25.34 131.04|Fiji -17.8 178|Tahiti -17.7 -149.4|Antarctica -75 0|Pripyat 51.4 30.06|Mount Fuji 35.36 138.73|Stonehenge 51.18 -1.83|Chichén Itzá 20.68 -88.57|Teotihuacán 19.69 -98.84|Tikal 17.22 -89.62|Nazca Lines -14.74 -75.13|Lake Titicaca -15.8 -69.4|Iguazú Falls -25.69 -54.44|Death Valley 36.5 -117|Zion 37.3 -113.03|Yosemite 37.75 -119.59|Yellowstone 44.6 -110.5|Grand Canyon 36.1 -112.1|Joshua Tree 33.88 -115.9|Loch Ness 57.3 -4.45|Great Barrier Reef -18.3 147.7|Blue Grotto, Malta 35.82 14.46|Blue Grotto, Capri 40.56 14.21|Eiffel Tower 48.86 2.29|Mont-Saint-Michel 48.64 -1.51|Colosseum 41.89 12.49|Pompeii 40.75 14.49|Vesuvius 40.82 14.43|Sagrada Família 41.4 2.17|Alhambra 37.18 -3.59|Acropolis 37.97 23.73|Delphi 38.48 22.5|Meteora 39.71 21.63|Giant's Causeway 55.24 -6.51|Cliffs of Moher 52.97 -9.43|Isle of Skye 57.3 -6.2|Neuschwanstein 47.56 10.75|Matterhorn 45.98 7.66|Pyramids of Giza 29.98 31.13|Victoria Falls -17.92 25.86|Taj Mahal 27.17 78.04|Ha Long Bay 20.9 107.18|Milford Sound -44.64 167.9|Niagara Falls 43.08 -79.07|Statue of Liberty 40.69 -74.04|Mount Rushmore 43.88 -103.46|Arches 38.73 -109.59|Bryce Canyon 37.59 -112.19|Big Sur 36.27 -121.81|Lake Tahoe 39.1 -120.03|Acadia 44.35 -68.21|Pearl Harbor 21.36 -157.96|Diamond Head 21.26 -157.81|Hanauma Bay 21.27 -157.69|Haleakalā 20.71 -156.25|Lahaina Banyan Tree 20.87 -156.68|Honokalani Beach 20.79 -156|Waimea Canyon 22.07 -159.66`
  .split('|').map((s) => { const m = /^([^,]+)(?:, (.+?))? (-?[\d.]+) (-?[\d.]+)$/.exec(s); return { name: m[1], lat: +m[3], lon: +m[4], where: m[2] || '' }; });
// Islands and regions big enough to hold places of their own: middle, then how far they reach in km.
export const AREAS = `Scotland 56.8 -4.2 330|England 52.6 -1.4 340|Wales 52.3 -3.8 130|Northern Ireland 54.6 -6.7 95|Normandy 49.1 -0.1 170|Brittany 48.2 -2.9 150|Provence 43.9 5.7 160|Corsica 42.1 9.1 100|Tuscany 43.4 11.1 130|Sicily 37.6 14.1 170|Sardinia 40.1 9 150|Amalfi Coast 40.63 14.6 30|Cinque Terre 44.13 9.71 12|Capri 40.55 14.23 6|Andalusia 37.4 -4.7 270|Catalonia 41.8 1.6 150|Mallorca 39.6 3 60|Ibiza 38.98 1.43 30|Canary Islands 28.3 -15.8 280|Algarve 37.1 -8.2 90|Azores 38.5 -28 350|Madeira 32.75 -17 40|Bavaria 48.9 11.5 200|Crete 35.2 24.9 150|Santorini 36.4 25.4 18|Mykonos 37.45 25.37 15|Rhodes 36.2 28 50|Corfu 39.6 19.8 40|Bali -8.4 115.2 80|Java -7.3 110 550|Hokkaido 43.4 142.8 290|Okinawa 26.5 127.9 70|Phuket 7.95 98.34 35|Zanzibar -6.13 39.35 60|Tasmania -42 146.6 220|Oʻahu 21.47 -157.98 45|Maui 20.8 -156.33 50|Kauaʻi 22.05 -159.53 35|Molokaʻi 21.13 -157.02 35|Lānaʻi 20.83 -156.93 20|Big Island 19.6 -155.5 90`
  .split('|').map((s) => { const m = /^(.+) (-?[\d.]+) (-?[\d.]+) ([\d.]+)$/.exec(s); return { name: m[1], lat: +m[2], lon: +m[3], km: +m[4], where: '' }; });
const ALSO = { uk: 'United Kingdom', 'great britain': 'United Kingdom', britain: 'United Kingdom', usa: 'United States', us: 'United States', america: 'United States', 'the states': 'United States', holland: 'Netherlands', 'the netherlands': 'Netherlands', 'czech republic': 'Czechia', burma: 'Myanmar (Burma)', myanmar: 'Myanmar (Burma)', turkey: 'Türkiye', 'ivory coast': 'Côte d’Ivoire', bosnia: 'Bosnia & Herzegovina', uae: 'United Arab Emirates', 'hong kong': 'Hong Kong', macau: 'Macao', vatican: 'Vatican City', 'the vatican': 'Vatican City', 'the bahamas': 'Bahamas', 'the philippines': 'Philippines' };
const RAD = Math.PI / 180;
export const km = (a, b) => 12742 * Math.asin(Math.min(1, Math.sqrt(Math.sin((b.lat - a.lat) * RAD / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin((b.lon - a.lon) * RAD / 2) ** 2)));
// How many letters apart two names are, giving up past max.
export function apart(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1; let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; let low = i; for (let j = 1; j <= b.length; j++) { next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (next[j] < low) low = next[j]; } if (low > max) return max + 1; row = next; }
  return row[b.length];
}

const SWAP = { ø: 'o', ł: 'l', đ: 'd', ð: 'd', ß: 'ss', æ: 'ae', œ: 'oe', ı: 'i', þ: 'th', ə: 'e' };
// One line in, one line out, so line numbers still match.
export const flat = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[øłđðßæœıþə]/g, (c) => SWAP[c]).replace(/['’‘ʻʼ`.]/g, '').replace(/[-–]/g, ' ');

// Landmarks, each with every name it answers to: "Denali National Park" is also just "Denali", unless something else has that name in full.
let marks; const landmarks = () => marks ||= LANDMARKS.split('|').map((s) => { const [n, lat, lon, k] = s.split(';'), names = n.split('/'), full = names.flatMap((x) => { const f = flat(x).trim(), g = f.replace(/ and preserve$/, ''); return f === g ? [f] : [f, g]; }), where = LANDS[k]; return { name: names[0], lat: +lat, lon: +lon, in: where, where, country: where.split(', ').at(-1), full, core: full.map((x) => x.replace(/ (national|provincial|state) (park|monument|preserve|seashore|lakeshore|recreation area|historical park|historic site)( and preserve)?$/, '').replace(/^(mount|mt|lake|lago|lac|loch|cape|the) /, '')) }; });
const sights = (q) => { const k = q.replace(/^mt /, 'mount '), score = (m) => (m.full.includes(k) ? 0 : m.core.includes(k) ? 1 : m.full.some((x) => x.startsWith(k)) ? 2 : m.core.some((x) => x.startsWith(k)) ? 3 : 9); return q.length < 3 ? [] : landmarks().map((m) => [score(m), m]).filter((x) => x[0] < 9).sort((a, b) => a[0] - b[0]).map(([s, m]) => ({ ...m, exact: s < 2, whole: s === 0 })); };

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
    return { i, name: names[i], lat: +(Math.floor(n / 36001) / 100 - 90).toFixed(2), lon: +((n % 36001) / 100 - 180).toFixed(2), country: countries.of(cc).replace(' SAR China', ''), region, cc, named: !!named, weight: weight(i) };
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
  /* ---------- whole countries, states, islands and regions ---------- */
  const spans = new Map(); groups.forEach(([cc, region, n, named], i) => { for (const [k, name] of [[cc, null], ...(named ? [[`${cc}/${region}`, region]] : [])]) { const o = spans.get(k) || { cc, region: name, parts: [] }; o.parts.push([first[i], n]); spans.set(k, o); } });
  const middle = (o) => { let x = 0, y = 0, z = 0; for (const [from, n] of o.parts) for (let i = from, step = Math.max(1, n >> 7); i < from + n; i += step) { const c = read(i), a = c.lat * RAD, b = c.lon * RAD; x += Math.cos(a) * Math.cos(b) * step; y += Math.cos(a) * Math.sin(b) * step; z += Math.sin(a) * step; } return { lat: +(Math.atan2(z, Math.hypot(x, y)) / RAD).toFixed(2), lon: +(Math.atan2(y, x) / RAD).toFixed(2) }; };
  let whole; const byName = () => whole ||= new Map([...spans.values()].reverse().map((o) => [flat(o.region || countries.of(o.cc).replace(' SAR China', '')), o]));
  function area(text) {
    const q = flat(text).trim(), hand = AREAS.find((a) => flat(a.name) === q); if (hand) return hand;
    const o = byName().get(ALSO[q] ? flat(ALSO[q]) : q) || byName().get(q.replace(/^the /, '')); if (!o) return null;
    return { name: o.region || countries.of(o.cc).replace(' SAR China', ''), ...middle(o), cc: o.cc, region: o.region, parts: o.parts };
  }
  // A test for "is this town in there", made from a place's name, or from its pin.
  function inside(p) {
    if (!p) return null; const a = area(p.name), at = a?.km ? a : Number.isFinite(p.lat) ? { ...p, km: 60 } : null;
    if (a && !a.km) { const land = countries.of(a.cc).replace(' SAR China', ''), f = (c) => !!c.country && c.country === land && (!a.region || (c.region || '') === a.region || (c.in || '').startsWith(a.region + ',')); f.size = a.region ? 900 : 4000; f.area = a; return f; }
    if (!at) return null; const f = (c) => km(at, c) <= at.km; f.size = at.km; f.area = at; return f;
  }
  // The best place for a typed name: inside its parent when there is one, and forgiving about spelling.
  // sure is false when it had to guess. big: it holds other places, so a country beats a town of the same name.
  // around: where the rest of the trip is, so that a name many places share means the one nearby.
  function match(text, parent = null, big = false, around = null) {
    const q = flat(text).trim().replace(/\s+/g, ' '); if (q.length < 2) return null;
    const ok = inside(parent), whole = big || !parent, near = (s) => !ok || (ok.area.cc ? km(ok.area, s) < 2600 : ok(s)), nearest = (l) => (ok ? [...l].sort((a, b) => km(ok.area, a) - km(ok.area, b)) : l)[0];
    const typed = text.trim(), mine = (name) => (flat(name).trim() === q && typed !== typed.toLowerCase() ? typed : name);          // your own accents and capitals stay
    const town = (c, sure, name = c.name) => ({ name: sure ? mine(name) : name, lat: c.lat, lon: c.lon, in: c.named ? `${c.region}, ${c.country}` : c.country, country: c.country, sure });
    const spot = (s, sure) => ({ name: sure ? mine(s.name) : s.name, lat: s.lat, lon: s.lon, ...(s.where ? { in: s.where } : {}), sure });
    const land = area(text); if (land && whole) return spot(ALSO[q] && typed === typed.toUpperCase() ? { ...land, name: typed } : flat(land.name) === q ? land : { ...land, name: typed === typed.toLowerCase() ? land.name : typed }, true);
    const s = nearest(SPOTS.filter((x) => flat(x.name) === q && near(x))); if (s) return spot(s, true);
    const close = (c) => !!around && km(around, c) < (around.reach || 1500), pull = (l) => [...l.filter(close), ...l.filter((c) => !close(c))];
    const hits = scan(q, '', ok || around ? 900 : 40).filter((c) => !ok || ok(c)), same = pull(hits.filter((c) => flat(c.name) === q).sort((a, b) => b.weight - a.weight))[0];
    const seen = pull(sights(q).filter((m) => m.exact && near(m)))[0], mark = () => ({ name: typed === typed.toLowerCase() ? seen.name : typed, lat: seen.lat, lon: seen.lon, ...(seen.in ? { in: seen.in, country: seen.country } : {}), sure: true });
    if (seen && (!same || (close(seen) && !close(same)) || (seen.whole && same.weight < 62 && close(seen) === close(same)))) return mark();
    if (same) return town(same, true);
    if (land && near(land) && !(parent && area(parent.name)?.name === land.name)) return spot(land, true);
    const start = pull(hits).find((c) => flat(c.name).startsWith(q + ' ')); if (start) return town(start, true, typed === typed.toLowerCase() ? typed.replace(/(^|\s)\p{L}/gu, (x) => x.toUpperCase()) : typed);
    // Nothing fits exactly, so look for the closest spelling.
    const max = Math.min(4, Math.floor(q.length * 0.34)); let best = null, score = max + 1; if (!max) return null;
    const look = (name, make) => { const n = flat(name), d = apart(q, n, max) + (n[0] === q[0] ? 0 : 1); if (d < score) { score = d; best = make; } };
    for (const x of [...SPOTS, ...AREAS]) if (near(x)) look(x.name, () => spot(x, false));
    for (const m of landmarks()) if (near(m) && (!around || close(m))) for (const n of [...m.full, ...m.core]) look(n, () => ({ name: m.name, lat: m.lat, lon: m.lon, in: m.in, country: m.country, sure: false }));
    if (whole) for (const o of byName().values()) { const name = o.region || countries.of(o.cc); look(name, () => spot({ name, ...middle(o) }, false)); }
    let top = best ? Infinity : 0; const ranges = ok?.area.parts || [[0, total]];
    for (const [from, n] of ranges) for (let i = from; i < from + n; i++) {
      const at = starts[i] + 1, len = (starts[i + 1] ?? low.length) - at; if (Math.abs(len - q.length) > max || low[at] !== q[0] || (!ok && weight(i) < 62)) continue;
      const d = apart(q, low.slice(at, at + len), max); if (d > score || d > max || (d === score && weight(i) <= top)) continue; const c = read(i); if (ok && !ok(c)) continue; score = d; top = weight(i); best = () => town(c, false);
    }
    return best ? best() : null;
  }
  return {
    total, read, name: (i) => names[i], area, inside, match,
    // "cordoba", "cordoba, argentina" and "springfield illinois" all work.
    find(text2, max = 8) {
      const [q, hint] = text2.split(',').map((s) => flat(s).trim().replace(/\s+/g, ' ')); if (q.length < 2) return [];
      let list = scan(q, hint, max);
      for (let k = q.lastIndexOf(' '); k > 1 && !hint && list.length < max; k = q.lastIndexOf(' ', k - 1)) list = [...list, ...scan(q.slice(0, k), q.slice(k + 1), max).filter((c) => !list.some((o) => o.i === c.i))].slice(0, max);
      const same = (c) => list.filter((o) => o.name === c.name && o.country === c.country).length > 1;
      return list.map((c) => ({ name: c.name, lat: c.lat, lon: c.lon, country: c.country, in: c.named ? `${c.region}, ${c.country}` : c.country, where: c.named ? `${c.region}, ${c.country}` : same(c) && c.region && c.region !== c.name ? `${c.country}, region of ${c.region}` : c.country }));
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
// What to offer under a box as someone types: whole regions and known spots, then towns with landmarks among them.
export function suggest(text, book, { inside = null, around = null, max = 8 } = {}) {
  const q = flat(text).trim(), a = !inside && q.length > 2 && book?.area(text), hand = spots(text), marks = sights(q).filter((m) => !inside || inside(m)), towns = book?.find(text, inside || around ? 400 : max) || [], exact = (c) => flat(c.name).trim() === q, near = (c) => !!around && km(around, c) < (around.reach || 1500);
  const all = [...(a && !a.km ? [{ ...a, where: '' }] : []), ...hand, ...marks.filter((m) => m.exact && !towns.some(exact)).slice(0, 2), ...towns.slice(0, 2), ...marks.slice(0, 3), ...towns.slice(2)], list = all.filter((c, i) => all.findIndex((o) => o.name === c.name && km(o, c) < 30) === i), first = inside || near;
  return [...list.filter(first), ...list.filter((c) => !first(c))].slice(0, max);
}
export const spots = (text) => { const q = flat(text).trim(); return q.length < 2 ? [] : [...AREAS, ...SPOTS].filter((s) => (' ' + flat(s.name)).includes(' ' + q)); };
