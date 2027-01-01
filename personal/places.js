// The places inside a trip: how a typed list becomes trips, and how places are kept. Nothing here needs a browser.
// A trip holds places (a country, an island), and each place can hold spots (a town, a beach).

export const newKey = () => [...crypto.getRandomValues(new Uint8Array(5))].map((n) => n.toString(36).padStart(2, '0')).join('').slice(0, 8);
const isId = (s) => /^\d{8}-[0-9a-f]{8}$/.test(s), num = (v, max) => Number.isFinite(v) && Math.abs(v) <= max;

// Reads places from a file, which may have been edited by hand.
export function cleanPlaces(v, deep = true, used = new Set()) {
  if (!Array.isArray(v)) return [];
  return v.flatMap((p) => {
    if (typeof p === 'string') p = { name: p }; const name = String(p?.name ?? '').trim().slice(0, 120); if (!name) return [];
    let key = typeof p.key === 'string' && /^[\w-]{1,20}$/.test(p.key) ? p.key : name.normalize('NFD').replace(/\W+/g, '').toLowerCase().slice(0, 14) || 'place'; for (let n = 2; used.has(key); n++) key = `${key.slice(0, 15)}-${n}`; used.add(key);
    const o = { key, name }; if (num(p.lat, 90) && num(p.lon, 180)) Object.assign(o, { lat: p.lat, lon: p.lon }); if (p.in) o.in = String(p.in); if (p.maybe) o.maybe = true;
    const photos = Array.isArray(p.photos) ? [...new Set(p.photos.filter((x) => isId(String(x))))] : []; if (photos.length) o.photos = photos;
    const spots = deep ? cleanPlaces(p.spots, false, used) : []; if (spots.length) o.spots = spots;
    return [o];
  });
}
export const allPlaces = (t) => (t?.places || []).flatMap((p) => [p, ...(p.spots || [])]);
export const placeAt = (t, key) => allPlaces(t).find((p) => p.key === key) || null;
export const placed = (p) => Number.isFinite(p?.lat) && Number.isFinite(p.lon);
// Where you actually stood, in order: the spots, or the place itself when it has none.
export const route = (t) => (t?.places || []).flatMap((p) => { const s = (p.spots || []).filter(placed); return s.length ? s : [p]; }).filter(placed);

/* ---------- when: a day, a month, or only a year ---------- */

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'], pad = (n) => String(n).padStart(2, '0');
export const isWhen = (s) => /^\d{4}(-(0[1-9]|1[0-2]))?$/.test(s);
// The date sorts it. `when` is only there if the day is not known.
export function timed(y, m, d) { const o = { date: `${String(y).padStart(4, '0')}-${pad(m || 1)}-${pad((m && d) || 1)}` }; o.when = !m ? String(y) : !d ? `${y}-${pad(m)}` : undefined; return o; }
export const whenText = (w) => (w.length === 4 ? w : `${MONTHS[+w.slice(5) - 1].replace(/^./, (c) => c.toUpperCase())} ${w.slice(0, 4)}`);
const YEAR = /\b(19|20)\d{2}\b/;
function readWhen(s) { const y = YEAR.exec(s)?.[0]; if (!y) return null; const m = MONTHS.findIndex((x) => new RegExp(`\\b${x.slice(0, 3)}(${x.slice(3)}|t)?\\b`, 'i').test(s)); return timed(+y, m + 1); }

/* ---------- a list, the way people jot one down ---------- */

const BULLET = /^(?:[-*+•–◦]|\d+[.)])(?:\s+|$)/;
// Commas separate places, except inside brackets.
export function pieces(s) { const out = ['']; let deep = 0; for (const c of s) { if (c === '(') deep++; if (c === ')') deep = Math.max(0, deep - 1); if (!deep && (c === ',' || c === ';')) out.push(''); else out[out.length - 1] += c; } return out.map(one).filter(Boolean); }
const DOUBT = /\b(maybe|perhaps|possibly|probably|not sure|i think|might be)\b|\?/gi;
function one(s) {
  s = s.trim().replace(/[.:]+$/, ''); const doubt = s.search(DOUBT) >= 0; DOUBT.lastIndex = 0;
  if (doubt) s = s.replace(DOUBT, ' ').replace(/\b\d+(st|nd|rd|th)\b/gi, ' ').replace(/[()]/g, ' ');
  s = s.replace(/\s+/g, ' ').trim(); return /[\p{L}\p{N}]/u.test(s) ? { name: s.slice(0, 120), ...(doubt ? { maybe: true } : {}) } : null;
}
export function readList(text) {
  const lines = text.replace(/\r/g, '').split('\n').map((raw) => { const lead = /^[\s\u00a0]*/.exec(raw)[0], rest = raw.slice(lead.length).trimEnd(), b = BULLET.exec(rest); return { in: [...lead].reduce((n, c) => n + (c === '\t' ? 4 : 1), 0), b: !!b, text: b ? rest.slice(b[0].length).trim() : rest }; }).filter((l) => l.text || l.b);
  const bullets = lines.some((l) => l.b), trips = []; let t = null, last = null, base = 0;
  const begin = (title, when) => { t = { title, ...(when || {}), places: [] }; trips.push(t); last = null; base = null; };
  for (const l of lines) {
    if (!l.text) continue; const hash = /^#{1,6}\s*(.+)/.exec(l.text);
    if (hash || (!l.b && l.in === 0 && (!t || bullets || YEAR.test(l.text)))) {
      const s = (hash ? hash[1] : l.text).replace(/[*_]{2}/g, '').trim(), when = readWhen(s);
      const title = when ? s.replace(/\s*[([][^)\]]*\b(19|20)\d{2}\b[^)\]]*[)\]]/, '').replace(new RegExp(`[\\s,–-]*\\b(?:(?:${MONTHS.map((m) => m.slice(0, 3) + '[a-z]*').join('|')})\\s+)?(?:19|20)\\d{2}\\b\\s*$`, 'i'), '') : s;
      begin(title.replace(/[:\s]+$/, '').trim() || s, when); continue;
    }
    if (!t) begin('', null); if (base === null) base = l.in;
    const colon = /^([^:]{2,60}):\s*(.+)$/.exec(l.text), top = l.in <= base || !last;
    if (top) { for (const p of pieces(colon ? colon[1] : l.text)) { last = { key: newKey(), ...p }; t.places.push(last); } if (colon && last) last.spots = pieces(colon[2]).map((p) => ({ key: newKey(), ...p })); }
    else last.spots = [...(last.spots || []), ...pieces(l.text).map((p) => ({ key: newKey(), ...p }))];
  }
  return trips;
}

/* ---------- onto the map ---------- */

// Gives a place its pin. book is the opened city list. What was typed is only ever replaced by a guess if `guess` says so, and the guess is
// a country or region, or a place inside the one above. Then it returns what was typed. Any other guess is handed to ask(), and nothing changes.
export function pinned(p, parent, book, { guess = true, around = null, ask = () => {} } = {}) {
  const m = book.match(p.name.replace(/\([^)]*\)/g, ' '), parent, !!p.spots?.length, around); if (!m) return null;
  if (!m.sure && (!guess || (!parent && m.country))) { ask(m); return null; }
  const typed = p.name; if (!/\(/.test(typed)) p.name = m.name; Object.assign(p, { lat: m.lat, lon: m.lon }); if (m.in) p.in = m.in; else delete p.in;
  return m.sure || p.name === typed ? null : typed;
}
// Puts a spot under the place it belongs to, and adds that country or state when it isn't there yet.
export function tuck(places, spot, book) {
  if (!spot.in || !book) return [...places, spot];
  const town = { ...spot, country: spot.in.split(', ').at(-1) }, inside = (p) => book.inside(p), homes = places.filter((p) => inside(p)?.(town)).sort((a, b) => inside(a).size - inside(b).size);
  if (homes[0]) return places.map((p) => (p === homes[0] ? { ...p, spots: [...(p.spots || []), spot] } : p));
  const name = spot.in.split(', ')[0], a = book.area(name); if (!a || a.name === spot.name) return [...places, spot];
  return [...places, { key: newKey(), name: a.name, lat: a.lat, lon: a.lon, spots: [spot] }];
}
