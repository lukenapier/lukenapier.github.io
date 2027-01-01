// Everything about an entry that doesn't need a browser: its file format, tags, links and search.
import { cleanPlaces, allPlaces, placeAt, isWhen } from './places.js';

export const SECTIONS = [
  { id: 'journal', name: 'Journal', color: '#5cc8ff', title: 'Title, if it has one', body: 'What happened today?', about: 'Days, opinions, things you are working through.' },
  { id: 'travel', name: 'Travel', color: '#3df0b0', title: 'Where?', body: 'What was it like?', about: 'Trips you took, trips you dream of, and what happened on them.' },
  { id: 'rabbit', name: 'Rabbit holes', color: '#ffd23d', title: 'What are you chasing?', body: 'Notes, links, questions', about: 'Everything you fell into, and what you found down there.' },
  { id: 'duende', name: 'Duende', color: '#ff4fa3', title: 'Title, if it has one', body: 'Write it before it leaves.', about: 'Poems, essays, songs, experiments, art.' },
  { id: 'palabras', name: 'Palabras', color: '#ff8b38', title: 'La palabra', body: 'What it means, and where you heard it', about: 'Spanish words and phrases worth keeping.' },
  { id: 'chess', name: 'Chess', color: '#d8f06a', title: 'Title, if it has one', body: 'What decided it? What did you miss?', about: 'Games worth a second look.' },
  { id: 'photos', name: 'Photos', color: '#b88cff', title: 'Title, if it has one', body: 'Caption', about: 'Every picture, from every part of this place.' },
];
export const sectionOf = (id) => SECTIONS.find((s) => s.id === id) || SECTIONS[0];

const pad = (n) => String(n).padStart(2, '0');
export const today = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function newId(d = new Date()) {
  const r = crypto.getRandomValues(new Uint8Array(4));
  return today(d).replaceAll('-', '') + '-' + [...r].map((n) => n.toString(16).padStart(2, '0')).join('');
}
export const isId = (s) => /^\d{8}-[0-9a-f]{8}$/.test(s);
export function blank(section = 'journal') {
  const now = new Date();
  return { id: newId(now), section: sectionOf(section).id, title: '', body: '', tags: [], date: today(now), media: [], created: now.toISOString() };
}

/* ---------- file format: markdown with a small header, readable by Obsidian ---------- */

// Raise this whenever a new key is added, so devices read again what an older version only half understood.
export const FORMAT = 2;
const KEYS = ['title', 'section', 'date', 'when', 'tags', 'place', 'places', 'media', 'links', 'albums', 'trip', 'at', 'up', 'pgn', 'source', 'look', 'share', 'created', 'updated'];
export function toFile(e) {
  const head = KEYS.filter((k) => e[k] !== undefined && e[k] !== null).map((k) => `${k}: ${JSON.stringify(e[k])}`);
  for (const [k, raw] of Object.entries(e.more || {})) if (!KEYS.includes(k)) head.push(`${k}: ${raw}`);
  return `---\n${head.join('\n')}\n---\n${e.body}`;
}
export function fromFile(id, text) {
  const e = { ...blank(), id, title: '', created: undefined };
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (!m) return { ...e, date: dateFromId(id), body: text };
  e.body = text.slice(m[0].length);
  e.date = dateFromId(id);
  for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(':'), k = line.slice(0, i).trim();
    const raw = line.slice(i + 1).trim();
    if (/^[A-Za-z][\w-]*$/.test(k) && !KEYS.includes(k)) (e.more ||= {})[k] = raw;      // from a newer version, or added by hand: kept as it is
    if (i < 1 || !KEYS.includes(k)) continue;
    let v; try { v = JSON.parse(raw); } catch { v = raw; }          // edited by hand, without quotes
    if (k === 'tags') v = Array.isArray(v) ? v.map(String) : String(v).replace(/[[\]"]/g, '').split(/[,\s]+/).filter(Boolean);
    if (k === 'media' && !Array.isArray(v)) continue;
    if (k === 'links') { if (!Array.isArray(v)) continue; v = [...new Set(v.filter((x) => isId(String(x))))]; }
    if (k === 'albums') { if (!Array.isArray(v)) v = [v]; v = [...new Set(v.map((x) => cleanAlbum(String(x))).filter(Boolean))]; }
    if ((k === 'trip' || k === 'up') && (!isId(String(v)) || v === id)) continue;
    if (k === 'places') { v = cleanPlaces(v); if (!v.length) continue; }
    if (k === 'when') { v = String(v); if (!isWhen(v)) continue; }
    if (k === 'at') v = String(v);
    if (k === 'title' || k === 'pgn' || k === 'source') v = String(v);
    if (k === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(v)) continue;
    e[k] = v;
  }
  e.section = sectionOf(e.section).id; if (e.when && !e.date.startsWith(e.when)) e.date = `${e.when}-01-01`.slice(0, 10);
  e.media = e.media.filter((f) => f && typeof f.file === 'string' && /^media\/[\w.-]+$/.test(f.file));
  return e;
}
const dateFromId = (id) => (isId(id) ? `${id.slice(0, 4)}-${id.slice(4, 6)}-${id.slice(6, 8)}` : today());

/* ---------- tags, links, search ---------- */

export const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();    // "corazón" finds "corazon"
export const cleanTag = (s) => s.trim().replace(/^#+/, '').replace(/\s+/g, '-').replace(/[^\p{L}\p{M}\p{N}_-]/gu, '').toLowerCase();
const TAG = /(^|[\s(¿¡])#([\p{L}\p{N}_-]*\p{L}[\p{L}\p{M}\p{N}_-]*)/gu;
const LINK = /\[\[([^[\]\n]{1,200})\]\]/g;

export function tagsOf(e) {
  const all = [...e.tags, ...[...e.body.matchAll(TAG)].map((m) => m[2])].map(cleanTag).filter(Boolean);
  return [...new Set(all)];
}
export const linksOf = (e) => [...new Set([...e.body.matchAll(LINK)].map((m) => m[1].trim()))];
export function nameOf(e) {
  if (e.title.trim()) return e.title.trim();
  if (e.section === 'travel' && e.place?.name) return e.place.name;
  if (e.places?.length) return e.places.slice(0, 3).map((p) => p.name).join(', ');
  const line = plain(e.body).split('\n').find((l) => l.trim());
  if (line) { const s = line.trim(); return s.length > 60 ? s.slice(0, 57).trimEnd() + '…' : s; }
  return e.place?.name || (e.media.length ? (/^audio/.test(e.media[0].type) ? e.media[0].name || 'Recording' : 'Photo') : 'Untitled');
}
export const plain = (s) => s.replace(LINK, '$1').replace(/\[([^\]\n]+)\]\([^)\n]+\)/g, '$1').replace(/^(#{1,3}|>|[-*]) +/gm, '').replace(/(\*\*|[*_`])(?=\S)(.+?)\1/g, '$2');
export const findByName = (list, name) => list.find((e) => fold(nameOf(e)) === fold(name.trim()));
export const backlinks = (list, e) => { const n = fold(nameOf(e)); return list.filter((o) => o.id !== e.id && linksOf(o).some((l) => fold(l) === n)); };

export const newest = (a, b) => b.date.localeCompare(a.date) || String(b.created || b.id).localeCompare(String(a.created || a.id));
export function search(list, query) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [...list].sort(newest);
  const hits = [];
  for (const e of list) {
    const tags = tagsOf(e).map(fold), name = fold(nameOf(e));
    const rest = fold([plain(e.body), e.place?.name || '', e.place?.in || '', sectionOf(e.section).name, e.date, ...(e.albums || []), ...allPlaces(e).map((p) => p.name)].join('\n'));
    let score = 0;
    const ok = words.every((w) => {
      if (w[0] === '#') { const t = w.slice(1); const hit = tags.some((x) => x === t || x.startsWith(t)); score += 2; return hit; }
      if (name.includes(w)) score += e.title ? 6 : 4; else if (tags.some((t) => t.includes(w))) score += 3; else if (!rest.includes(w)) return false;
      return true;
    });
    if (ok) hits.push([score, e]);
  }
  return hits.sort((a, b) => b[0] - a[0] || newest(a[1], b[1])).map((x) => x[1]);
}
export function tagCounts(list) {
  const n = new Map();
  for (const e of list) for (const t of tagsOf(e)) n.set(t, (n.get(t) || 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
// Short lines mean it was written as verse, so it should be shown as verse.
export function isVerse(e) {
  if (e.section !== 'duende') return false;
  const lines = e.body.split('\n').filter((l) => l.trim());
  return lines.length > 1 && lines.filter((l) => l.length < 64).length / lines.length > 0.85;
}

/* ---------- connections ---------- */

export const cleanAlbum = (s) => s.trim().replace(/\s+/g, ' ').slice(0, 80);
export const isPhoto = (e) => e.section === 'photos' && e.media.some((f) => f.thumb);
const tied = (a, b) => (a.links || []).includes(b.id);
// Everything joined to an entry, from either side: connections first, then [[names]] in the writing.
export function connected(list, e) {
  const out = (e.links || []).map((id) => list.find((o) => o.id === id)).filter(Boolean);
  const more = [...list.filter((o) => tied(o, e)).sort(newest), ...linksOf(e).map((n) => findByName(list, n)).filter(Boolean), ...backlinks(list, e), ...(e.section === 'photos' ? list.filter((o) => allPlaces(o).some((p) => p.photos?.includes(e.id))) : [])];
  return [...new Set([...out, ...more])].filter((o) => o.id !== e.id);
}
// When a piece gets a new name, the [[old name]] in other pieces should follow. Returns the pieces to save.
export function renamed(list, id, before, after) {
  const a = fold(before); if (!before || a === fold(after) || /[[\]\n]/.test(after) || list.some((o) => o.id !== id && fold(nameOf(o)) === a)) return [];
  return list.filter((o) => o.id !== id && linksOf(o).some((l) => fold(l) === a)).map((o) => ({ ...o, body: o.body.replace(LINK, (m, n) => (fold(n.trim()) === a ? `[[${after}]]` : m)) }));
}

/* ---------- albums, trips and rabbit holes ---------- */

export const byTime = (a, b) => a.date.localeCompare(b.date) || String(a.media[0]?.taken || '').localeCompare(String(b.media[0]?.taken || '')) || String(a.created || a.id).localeCompare(String(b.created || b.id));
export function albumsOf(list) {
  const all = new Map();
  for (const e of [...list].filter(isPhoto).sort((a, b) => byTime(b, a))) for (const n of e.albums || []) { if (!all.has(n)) all.set(n, []); all.get(n).push(e); }
  return [...all].map(([name, photos]) => ({ name, photos })).sort((a, b) => newest(a.photos[0], b.photos[0]));
}
// A moment whose trip was deleted stands on its own, so nothing ever goes missing.
export const tripOf = (list, e) => (e.section === 'travel' && e.trip && list.find((o) => o.id === e.trip && o.section === 'travel' && o.id !== e.id)) || null;
export const tripsOf = (list) => list.filter((e) => e.section === 'travel' && !tripOf(list, e));
export const momentsOf = (list, id) => list.filter((e) => e.section === 'travel' && e.trip === id && e.id !== id).sort(byTime);
// Where a moment happened: its own pin, or the place in the trip it belongs to.
export const spotOf = (list, e) => placeAt(tripOf(list, e), e.at);
export const whereOf = (list, e) => (Number.isFinite(e.place?.lat) ? e.place : spotOf(list, e)) || null;
// Rabbit holes are trees: each room knows the one above it. A loop made by two devices at once is cut, not followed.
export function warren(list) {
  const rooms = new Map(list.filter((e) => e.section === 'rabbit').map((e) => [e.id, { e, up: null, kids: [], depth: 0, root: null }]));
  for (const r of rooms.values()) {
    const up = rooms.get(r.e.up); let at = up; while (at && at !== r) at = at.up;
    if (up && at !== r) r.up = up;
  }
  for (const r of rooms.values()) r.up?.kids.push(r);
  const first = (a, b) => String(a.e.created || a.e.id).localeCompare(String(b.e.created || b.e.id)), roots = [...rooms.values()].filter((r) => !r.up).sort((a, b) => newest(a.e, b.e));
  for (const root of roots) { const todo = [root]; root.order = []; root.deep = 0; while (todo.length) { const r = todo.pop(); r.root = root; r.depth = r.up ? r.up.depth + 1 : 0; root.deep = Math.max(root.deep, r.depth); root.order.push(r); r.kids.sort(first); todo.push(...[...r.kids].reverse()); } }
  return { rooms, roots };
}
// What goes along when a piece is shared: a trip's moments, or every room below this one.
export function below(list, e) {
  if (e.section === 'travel') return momentsOf(list, e.id);
  if (e.section !== 'rabbit') return [];
  const out = [], walk = (r) => { for (const k of r.kids) { out.push(k.e); walk(k); } }, r = warren(list).rooms.get(e.id); if (r) walk(r); return out;
}

/* ---------- light markdown, as data. Line breaks always count. ---------- */

const INLINE = /\*\*(?=\S)(.+?)\*\*|(?<![\p{L}\p{N}*])([*_])(?=\S)(.+?)(?<=\S)\2(?![\p{L}\p{N}])|`([^`]+)`|\[\[([^[\]\n]{1,200})\]\]|\[([^\]\n]+)\]\(([^)\s]+)\)|(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)\]])|(?<=^|[\s(¿¡])#([\p{L}\p{N}_-]*\p{L}[\p{L}\p{M}\p{N}_-]*)/gu;
export function inline(s) {
  const out = []; let at = 0;
  for (const m of s.matchAll(INLINE)) {
    if (m.index > at) out.push(s.slice(at, m.index));
    at = m.index + m[0].length;
    if (m[1]) out.push({ t: 'b', kids: inline(m[1]) });
    else if (m[3]) out.push({ t: 'i', kids: inline(m[3]) });
    else if (m[4]) out.push({ t: 'code', text: m[4] });
    else if (m[5]) out.push({ t: 'wiki', text: m[5].trim() });
    else if (m[6]) out.push(/^(https?:\/\/|mailto:)/i.test(m[7]) ? { t: 'a', href: m[7], text: m[6] } : m[0]);
    else if (m[8]) out.push({ t: 'a', href: m[8], text: m[8].replace(/^https?:\/\/(www\.)?/, '') });
    else out.push({ t: 'tag', text: m[9] });
  }
  if (at < s.length) out.push(s.slice(at));
  return out;
}
export function blocks(text) {
  const out = []; let cur = null;
  for (const line of text.replace(/\r/g, '').split('\n')) {
    if (!line.trim()) { cur = null; continue; }
    const h = /^(#{1,3}) +(.+)/.exec(line), q = /^> ?(.*)/.exec(line), li = /^[-*] +(.+)/.exec(line);
    if (/^(-{3,}|\*{3,})\s*$/.test(line)) { out.push({ t: 'hr' }); cur = null; continue; }
    if (h) { out.push({ t: 'h', lines: [inline(h[2])] }); cur = null; continue; }
    const t = q ? 'quote' : li ? 'list' : 'p';
    if (!cur || cur.t !== t) { cur = { t, lines: [] }; out.push(cur); }
    cur.lines.push(inline(q ? q[1] : li ? li[1] : line));
  }
  return out;
}

export function hash(s) { let n = 2166136261; for (const c of s) n = Math.imul(n ^ c.codePointAt(0), 16777619); return n >>> 0; }
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
