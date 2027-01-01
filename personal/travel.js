// Travel: trips, the places inside them, and the moments and photos at each place. The globe is always behind.
import { tripHue, setTrails, dir } from './space.js';
import { altOf, sampleNote } from './show.js';
import { samplesFor } from './samples.js';
import { viewer } from './phone.js';
import { sky } from '../sky.js';
import { h, ui, go as reload } from '../universe.js';
import * as store from './store.js';
import * as cities from './cities.js';
import { blank, nameOf, newest, tripsOf, momentsOf, spotOf, isPhoto, connected, tagsOf } from './text.js';
import { allPlaces, placeAt, placed, route, newKey, timed, whenText, readList, pinned, tuck, pieces } from './places.js';
import { world } from './looks.js';
import { P, calm, room, fill, steps, sigil, thumb, day, dateOf, article, attached, tagLink, fading, unfade, said } from './ui.js';
import { lightUp } from './globe.js';
import { addPhotos, span } from './photos.js';
import { pick } from './link.js';
import { TRIPS } from './example-trips.js';

const out = (href) => ({ target: '_blank', rel: 'noopener noreferrer', href }), some = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
// Every pin of a trip, in the order you went.
const pinsOf = (list, t) => { const dream = t.place?.dream, r = route(t); return [...(r.length ? r : placed(t.place) ? [t.place] : []), ...momentsOf(list, t.id).map((m) => m.place).filter(placed)].map((p) => ({ lat: p.lat, lon: p.lon, dream: dream || p.dream })); };
// How close to look so a whole trip fits.
export function frame(p) { if (!p.length) return null; const a = p[0].lon, lon = (x) => a + ((x.lon - a + 540) % 360) - 180, mid = (f) => (Math.min(...p.map(f)) + Math.max(...p.map(f))) / 2, y = mid((x) => x.lat), x = mid(lon), wide = Math.max(...p.map((q) => Math.hypot(q.lat - y, lon(q) - x))); return [y, x, Math.max(1, Math.min(5, 26 / Math.max(wide, 1)))]; }
const look = (p) => { const f = frame(p); if (f) sky.face(f[0], f[1], { zoom: f[2], hold: true }); };
const wrote = new Map();      // what was typed, for names that had to be corrected, until the page is closed
const asked = new Map();      // the closest match for names nobody knows. Only ever a question
let book = null; const openBook = () => cities.load().then((b) => (book = b));

/* ---------- trips to try ---------- */

const hidden = () => { try { return localStorage.getItem('no-example-trips') === '1'; } catch { return false; } };
export const exampleTrip = (id) => TRIPS.find((t) => t.id === id);
const samples = (again) => {
  const left = hidden() ? [] : TRIPS.filter((t) => !store.entry(t.id)); if (!left.length) return null;
  return h('section', { class: 'near' }, h('h3', {}, 'Examples'), h('ol', { class: 'rows' }, [...left].reverse().map((t) => { const show = () => look(route(t)); return h('li', {}, h('a', { class: 'row', href: `${P}/e/${t.id}`, onpointerenter: show, onfocus: show }, sigil(t), h('span', { class: 'what' }, h('b', {}, t.title), h('span', {}, t.places.map((p) => p.name).join(', ')), h('small', {}, t.when)))); })),
    h('button', { class: 'quiet', onclick: () => { try { localStorage.setItem('no-example-trips', '1'); } catch { /* they come back next time */ } again(); } }, 'Hide the examples'));
};
export function examplePage(t) {
  return { group: 'sec:travel', level: 2, still: true, scene: world(), title: t.title, show() {
    lightUp(); ui.setGalaxies(null); steps(['personal', P], ['travel', `${P}/travel`], [t.title]); const all = route(t); sky.pins(all); look(all);
    const keep = async (ev) => { ev.target.disabled = true; ev.target.textContent = 'Keeping…'; await store.save({ ...structuredClone(t), created: new Date().toISOString() }); reload(); };
    ui.foot(h('div', { class: 'bar' }, h('button', { class: 'write', onclick: keep }, 'Keep it'))); ui.dock?.({ section: 'travel' });
    fill('page read trip', h('div', { class: 'sky' }), article(t, { url: () => '', dates: `${t.when} · ${some(all.length, 'place')}`, quiet: true }), h('p', { class: 'small' }, 'This is an example. Keep it, and you can add moments and photos to every place.'), again(t), h('section', { class: 'places' }, stops(t.places)));
    fading(0.95, 0.42); const fade = room.onscroll, turn = following(() => t, () => look(all)); room.onscroll = () => { fade(); turn(); };
  }, leave: unfade };
}
// The world turns under you as you read: it goes to whichever place is in the middle of the page.
function following(trip, whole) {
  let seen = null; const turn = () => {
    const mid = innerHeight * 0.5, here = room.scrollTop < 60 ? null : [...document.querySelectorAll('.route .stop')].filter((s) => s.getBoundingClientRect().top < mid).at(-1), key = here?.dataset.key || ''; if (key === seen) return; seen = key;
    for (const s of document.querySelectorAll('.stop.here')) s.classList.remove('here'); here?.classList.add('here'); const p = key && placeAt(trip(), key);
    if (!p) whole(); else if (placed(p)) sky.face(p.lat, p.lon, { zoom: p.spots ? 3.5 : 6, hold: true });
  };
  turn.at = (key) => { seen = key; }; return turn;
}

const again = (t) => route(t).length > 1 && h('p', {}, h('a', { class: 'go', href: `${P}/journey/${t.id}` }, 'Travel it again'));

/* ---------- all trips ---------- */

// The trips, newest first. fly(trip, [lat, lon, zoom]) takes the globe there; without it a row just opens the trip.
export function tripList({ fly } = {}) {
  const el = h('div', { class: 'trip-list' }), draw = () => {
    const list = store.entries(), trips = tripsOf(list).sort(newest);
    const line = (t) => {
      const inside = momentsOf(list, t.id), pins = pinsOf(list, t), f = frame(pins), open = `${P}/e/${t.id}`, what = [h('b', {}, nameOf(t)), h('small', {}, [t.place?.dream ? 'Somewhere to go' : span([t, ...inside]), pins.length > 1 && some(pins.length, 'pin')].filter(Boolean).join(' · '))];
      return h('li', { style: `--c:${tripHue(list, t.id)}` }, fly && f ? [h('button', { type: 'button', onclick: () => fly(t, f) }, what), h('a', { href: open, 'aria-label': `Open ${nameOf(t)}` }, 'Open')] : h('a', { class: 'all', href: open }, what));
    };
    el.replaceChildren(...[h('p', { class: 'do' }, h('a', { href: `${P}/new/travel` }, 'New trip'), h('a', { href: `${P}/travel/list` }, 'Paste a list')), trips.length ? h('ol', {}, trips.map(line)) : h('p', { class: 'small' }, store.status.state === 'busy' ? 'Looking…' : 'No trips yet.'), samples(draw)].filter(Boolean));
  };
  draw(); el.draw = draw; return el;
}
export const credit = () => h('p', { class: 'small credit' }, 'Towns from ', h('a', out('https://www.geonames.org/'), 'GeoNames'), ', ', h('a', out('https://creativecommons.org/licenses/by/4.0/'), 'CC BY 4.0'), ', repacked. Coasts from ', h('a', out('https://www.naturalearthdata.com/'), 'Natural Earth'), '.');

/* ---------- a new trip: what it's called and when it was ---------- */

// Year, then month and day if you know them. Calls back with { date, when }.
export function whenPicker(e, change, id = 'year') {
  const [y, m, d] = e.when ? [...e.when.split('-'), '', ''] : (e.date || '').split('-'), months = Array.from({ length: 12 }, (_, i) => new Date(2000, i, 1).toLocaleDateString('en-US', { month: 'long' }));
  const year = h('input', { type: 'text', inputmode: 'numeric', id, class: 'year', maxlength: '4', placeholder: 'Year', autocomplete: 'off', value: y || '' });
  const month = h('select', { 'aria-label': 'Month' }, h('option', { value: '' }, 'Month, if you know'), months.map((n, i) => h('option', { value: i + 1, selected: +m === i + 1 }, n))), dayOf = h('select', { 'aria-label': 'Day' });
  const days = (now) => { dayOf.hidden = !month.value; const n = month.value ? new Date(+year.value || 2000, +month.value, 0).getDate() : 0; dayOf.replaceChildren(h('option', { value: '' }, 'Day'), ...Array.from({ length: n }, (_, i) => h('option', { value: i + 1, selected: +now === i + 1 }, i + 1))); };
  const set = () => { days(dayOf.value); year.setAttribute('aria-invalid', String(!/^[12]\d{3}$/.test(year.value.trim()))); if (/^[12]\d{3}$/.test(year.value.trim())) change(timed(+year.value, +month.value, +dayOf.value)); };
  for (const x of [year, month, dayOf]) x.addEventListener('input', set); days(d);
  return h('div', { class: 'when-in' }, year, month, dayOf);
}
let first = null;      // a spot pressed on the globe, waiting to start a trip
export const startWith = (place) => { first = place; location.hash = `${P}/new/travel`; };
export function newTripPage() {
  const spot = first; first = null; const e = { ...blank('travel'), date: '' };
  const name = h('input', { class: 'title', 'aria-label': 'Name of the trip', placeholder: 'Europe', autocomplete: 'off', enterkeyhint: 'next', autofocus: true }), dream = h('input', { type: 'checkbox' }), note = h('p', { class: 'bad', role: 'alert', hidden: true });
  let busy = false;
  const make = async (ev) => {
    ev?.preventDefault(); if (busy) return; e.title = name.value.trim(); if (!e.title && !spot) { said(note, { code: 1, message: 'Give the trip a name first.' }); return name.focus(); }
    if (!e.date) { if (dream.checked) Object.assign(e, { date: blank().date }); else { said(note, { code: 1, message: 'Which year was it?' }); return document.getElementById('year').focus(); } }
    busy = true; if (dream.checked) e.place = { dream: true };
    try { if (spot) { if (spot.in) await openBook().catch(() => {}); e.places = tuck([], { key: newKey(), ...spot }, book); } await store.save(e); changing = e.id; location.replace(`${P}/e/${e.id}`); } catch (x) { busy = false; said(note, x); }
  };
  return { group: 'sec:travel', level: 2, still: true, scene: world(), dim: 0.28, title: 'New trip', show() {
    lightUp(); ui.setGalaxies(null); steps(['personal', P], ['travel', `${P}/travel`], ['new']); ui.foot(h('div', { class: 'bar' }, h('button', { class: 'write', onclick: make }, 'Make the trip'))); openBook().catch(() => {});
    if (spot) sky.face(spot.lat, spot.lon, { zoom: 5, hold: true });
    fill('page edit start', h('form', { onsubmit: make }, name, h('label', { for: 'year' }, 'When was it?'), whenPicker(e, (w) => Object.assign(e, w)), h('label', { class: 'check' }, dream, "I haven't been yet, I dream of it"), h('button', { class: 'hide', tabindex: '-1', 'aria-hidden': 'true' })), note,
      h('p', {}, spot ? `It starts with ${spot.name || 'the spot you pressed'}. Add more places next.` : 'Next you add the places, then moments and photos from each one.'), h('p', {}, 'Already have it written down somewhere? ', h('a', { href: `${P}/travel/list` }, 'Paste a list')));
  } };
}

/* ---------- places, as the line you travelled ---------- */

// Draws the places of a trip. Everything that can be pressed comes from `own`, so a shared trip is the same thing without it.
export function stops(places, { inside = () => [], extra = () => null, own = null, to = null } = {}) {
  const stop = (p, parent) => h('li', { class: 'stop' + (parent ? ' spot2' : ''), 'data-key': p.key, tabindex: '-1' },
    h('div', { class: 'name' }, h(parent ? 'h4' : 'h3', {}, own ? h('button', { type: 'button', 'aria-expanded': String(own.open === p.key), onclick: () => own.press(p) }, p.name) : to && placed(p) ? h('a', { href: to(p) }, p.name) : p.name), (p.maybe || (own && !placed(p))) && h('small', {}, [p.maybe && 'maybe', own && !placed(p) && 'not on the map yet'].filter(Boolean).join(', ')), own && h('button', { type: 'button', class: 'more', 'aria-label': `Add to ${p.name}`, 'aria-expanded': String(own.open === p.key), onclick: () => own.press(p) }, '+')),
    own?.open === p.key && own.tools(p, parent), extra(p), inside(p), p.spots?.length > 0 && h('ol', {}, p.spots.map((s) => stop(s, p))));
  return h('ol', { class: 'route' }, places.map((p) => stop(p, null)));
}
// A box that finds places as you type. It takes several at once with commas. give(places) gets them already pinned.
// around() says where the trip is. A name it does not know is kept as typed, and at most asked about.
export function finder({ label, parent = null, give, id, value = '', single = false, around = () => null }) {
  const list = h('ul', { class: 'finds', role: 'listbox', id: id + '-list', hidden: true }), box = h('input', { type: 'text', id, placeholder: label, 'aria-label': label, autocomplete: 'off', autocapitalize: 'words', spellcheck: false, enterkeyhint: 'done', role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': 'false', 'aria-controls': id + '-list', value }); let found = [], at = -1;
  const shut = () => { list.hidden = true; at = -1; box.setAttribute('aria-expanded', 'false'); box.removeAttribute('aria-activedescendant'); };
  const take = (l) => { if (!single) box.value = ''; else if (l[0]) box.value = l[0].name; shut(); if (l.length) give(l); };
  const choose = (c) => take([{ key: newKey(), name: c.name, lat: c.lat, lon: c.lon, ...(c.in || c.where ? { in: c.in || c.where } : {}) }]);
  const offer = () => {
    found = book ? cities.suggest(box.value.trim(), book, { inside: book.inside(parent), around: around(), max: 6 }) : []; at = -1; list.replaceChildren(...found.map((c, i) => h('li', { role: 'option', id: `${id}-${i}`, 'aria-selected': 'false', onpointerdown: (ev) => ev.preventDefault(), onclick: () => choose(c) }, h('b', {}, c.name), c.where && h('span', {}, c.where)))); list.hidden = !found.length; box.setAttribute('aria-expanded', String(!!found.length)); box.removeAttribute('aria-activedescendant');
  };
  const typed = () => take((single ? [{ name: box.value.trim() }] : pieces(box.value)).filter((p) => p.name).map((p) => { const o = { key: newKey(), ...p }; if (book) pinned(o, parent, book, { guess: false, around: around(), ask: (m) => asked.set(o.key, m) }); return o; }));
  box.addEventListener('focus', () => openBook().then(() => { if (document.activeElement === box && box.value.trim() && !single) offer(); }, () => {}), { once: true });
  box.addEventListener('input', offer); box.addEventListener('blur', () => setTimeout(shut, 150));
  box.addEventListener('keydown', (ev) => {
    if ((ev.key === 'ArrowDown' || ev.key === 'ArrowUp') && found.length && !list.hidden) { ev.preventDefault(); at = (at + (ev.key === 'ArrowDown' ? 1 : at < 0 ? 0 : -1) + found.length) % found.length; [...list.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === at))); box.setAttribute('aria-activedescendant', `${id}-${at}`); }
    else if (ev.key === 'Enter') { ev.preventDefault(); if (at >= 0) choose(found[at]); else if (box.value.trim()) openBook().catch(() => {}).then(typed); }
    else if (ev.key === 'Escape' && !list.hidden) { ev.preventDefault(); ev.stopPropagation(); shut(); }
  });
  const el = h('div', { class: 'combo finder' }, box, list); el.box = box; el.typed = () => { if (box.value.trim()) typed(); }; return el;
}
// Where a trip is: the region in its name ("Alaska, summer 2021"), or the middle of what is already in it.
const whereabouts = (t) => {
  if (!book || !t) return null; const words = (t.title || '').replace(/[^\p{L}\p{M}'ʻ’\s-]/gu, ' ').split(/\s+/).filter(Boolean);
  for (let n = Math.min(4, words.length); n > 0; n--) for (let i = 0; i + n <= words.length; i++) { const a = words.slice(i, i + n).join(' '), r = a.length > 3 && book.area(a); if (r) return { lat: r.lat, lon: r.lon, reach: r.km ? r.km * 1.3 : r.region ? 1300 : 1900 }; }
  const l = route(t); return l.length ? { lat: l[0].lat, lon: l[0].lon } : null;
};
// Fixing one place: its name and pin, where it sits, and taking it out. change(places) keeps the result.
function fixPlace(t, p, change, pin) {
  const parent = t.places.find((x) => x.spots?.some((s) => s.key === p.key)) || null, sibs = parent ? parent.spots : t.places, at = sibs.findIndex((x) => x.key === p.key); let now = { ...p };
  const d = h('dialog', { class: 'linker fix', 'aria-label': `Edit ${p.name}` }), maybe = h('input', { type: 'checkbox', checked: !!p.maybe }), under = h('p', { class: 'small', role: 'status' });
  const tell = () => { under.textContent = placed(now) ? `On the map${now.in ? ` in ${now.in}` : ''}.` : 'Not on the map yet. Pick it from the list, or find it on the globe.'; };
  const box = finder({ id: 'fix-name', label: 'Name', parent, value: p.name, single: true, around: () => whereabouts(t), give: ([c]) => { const { in: _, ...rest } = now; now = { ...rest, name: c.name, ...(placed(c) ? { lat: c.lat, lon: c.lon, ...(c.in ? { in: c.in } : {}) } : {}) }; tell(); } });
  const home = h('select', { id: 'fix-home' }, h('option', { value: '' }, 'On its own'), t.places.filter((x) => x.key !== p.key).map((x) => h('option', { value: x.key, selected: x.key === parent?.key }, x.name))), less = (l) => l.filter((x) => x.key !== p.key).map((x) => (x.spots ? { ...x, spots: x.spots.filter((s) => s.key !== p.key) } : x));
  const put = (list, o, to, i) => { const l = less(list); if (!to) { l.splice(i ?? l.length, 0, o); return l; } return l.map((x) => { if (x.key !== to) return x; const s = [...(x.spots || [])]; s.splice(i ?? s.length, 0, o); return { ...x, spots: s }; }); };
  const done = (ev) => { ev?.preventDefault(); const name = box.box.value.trim() || p.name, sure = (m) => (m?.sure ? m : null), fix = name !== now.name && name !== p.name && book ? sure(book.match(name, parent)) || sure(book.match(name, null, false, whereabouts(t))) : null, o = { ...now, name }; if (fix) { Object.assign(o, { lat: fix.lat, lon: fix.lon }); if (fix.in) o.in = fix.in; else delete o.in; } if (maybe.checked) o.maybe = true; else delete o.maybe; wrote.delete(p.key); asked.delete(p.key); const to = home.value, same = to === (parent?.key || ''); d.close();
    // Its pin moved out of the country it sat in, so it goes where it belongs. A country that only held this one goes with it.
    const moved = placed(o) && (o.lat !== p.lat || o.lon !== p.lon), ok = same && parent && moved && book?.inside(parent);
    if (ok && !ok({ ...o, country: o.in?.split(', ').at(-1) })) return change(tuck(less(t.places).filter((x) => x.key !== parent.key || x.spots?.length || x.photos?.length || momentsOf(store.entries(), t.id).some((m) => m.at === x.key)), o, book));
    change(put(t.places, o, to, same ? at : undefined)); };
  const off = h('button', { type: 'button', class: 'join', hidden: !placed(p), onclick: () => { const { lat, lon, in: _, ...rest } = now; now = rest; off.hidden = true; tell(); } }, 'Take it off the map');
  const move = (by) => { d.close(); change(put(t.places, p, parent?.key, at + by)); };
  tell(); openBook().catch(() => {});
  d.append(h('header', {}, h('h2', {}, p.name), h('button', { type: 'button', class: 'go', onclick: done }, 'Done')), h('form', { onsubmit: done }, h('label', { for: 'fix-name' }, 'Name'), box, under, pin && h('button', { type: 'button', class: 'join', onclick: () => { done(); pin(p.key); } }, 'Find it on the globe'), off,
    h('label', { class: 'check' }, maybe, "I'm not sure about this one"), !p.spots?.length && t.places.length > (parent ? 0 : 1) && [h('label', { for: 'fix-home' }, 'Inside'), home], h('div', { class: 'acts' }, h('div', {}, at > 0 && h('button', { type: 'button', onclick: () => move(-1) }, 'Move up'), at < sibs.length - 1 && h('button', { type: 'button', onclick: () => move(1) }, 'Move down'), h('button', { type: 'button', class: 'bad', onclick: () => { d.close(); change(less(t.places)); } }, p.spots?.length ? `Take out, with its ${some(p.spots.length, 'place')}` : 'Take out'))), pin && h('p', { class: 'small' }, 'Moments and photos from a place you take out are kept.')));
  const shut = () => d.close(); addEventListener('hashchange', shut); d.addEventListener('close', () => { removeEventListener('hashchange', shut); d.remove(); }); d.addEventListener('click', (ev) => { if (ev.target === d) d.close(); });
  document.body.append(d); d.showModal(); box.box.blur(); d.querySelector('.go').focus();
}
// "You wrote" under a corrected name, with a way back. For a name nobody knows, only a question.
const spelled = (p, keep, use) => asked.has(p.key) && !placed(p) ? h('p', { class: 'small' }, `Not on the map yet. Did you mean ${asked.get(p.key).name}${asked.get(p.key).in ? ', ' + asked.get(p.key).in : ''}? `, h('button', { type: 'button', class: 'join', onclick: () => { const m = asked.get(p.key); asked.delete(p.key); use(m); } }, 'Yes, that one')) : wrote.has(p.key) && h('p', { class: 'small' }, `You wrote “${wrote.get(p.key)}”. `, h('button', { type: 'button', class: 'join', onclick: () => { const w = wrote.get(p.key); wrote.delete(p.key); keep(w); } }, 'Keep what I wrote'));
// Back to your own words also takes off the pin, because that belonged to the guess.
const mine = (x, name) => { const { lat, lon, in: _, ...rest } = x; return { ...rest, name }; }, yes = (x, m) => ({ ...x, name: m.name, lat: m.lat, lon: m.lon, ...(m.in ? { in: m.in } : {}) });
const swap = (places, key, f) => places.map((p) => (p.key === key ? f(p) : p.spots ? { ...p, spots: p.spots.map((s) => (s.key === key ? f(s) : s)) } : p));

/* ---------- a list, pasted ---------- */

export function listPage() {
  let trips = null; const box = h('textarea', { rows: '12', 'aria-label': 'Your list', spellcheck: false, autofocus: true, placeholder: 'Japan (2023)\n- Tokyo\n\t- Shibuya, Ueno\n- Hokkaido\n\t- Sapporo, maybe Otaru\n\nPortugal (June 2024)\n- Lisbon, Porto' }), note = h('p', { class: 'bad', role: 'alert', hidden: true });
  const read = async () => {
    note.hidden = true; const got = readList(box.value); if (!got.length) return said(note, { code: 1, message: 'Paste or type a list first.' });
    try { await openBook(); } catch { said(note, { code: 1, message: 'The list of places did not load, so nothing is on the map yet. You can still keep the trips.' }); }
    wrote.clear(); asked.clear(); if (book) for (const t of got) { const around = whereabouts({ title: t.title }), put = (p, parent) => { const was = pinned(p, parent, book, { around, ask: (m) => asked.set(p.key, m) }); if (was) wrote.set(p.key, was); }; for (const p of t.places) { put(p, null); for (const s of p.spots || []) put(s, p); } }
    trips = got.map((t) => ({ ...blank('travel'), date: '', ...t })); check(); room.scrollTop = 0;
  };
  const check = () => {
    sky.pins(trips.flatMap(route)); look(trips.flatMap(route)); const y = room.scrollTop, all = trips.flatMap(allPlaces), ends = trips.flatMap((t) => t.places.flatMap((x) => (x.spots?.length ? x.spots : [x]))), lost = all.filter((p) => !placed(p)).length;
    ui.foot(h('div', { class: 'bar' }, h('button', { onclick: write }, 'Change the list'), h('button', { class: 'write', onclick: keep }, trips.length === 1 ? 'Make the trip' : `Make ${trips.length} trips`)));
    fill('page trip review', h('h2', {}, 'Does this look right?'), h('p', {}, `${some(trips.length, 'trip')}, ${some(ends.length, 'place')}. ${lost ? `${lost === 1 ? 'One is' : lost + ' are'} not on the map yet.` : 'All of them are on the map.'} Press a name to fix it.`), note,
      trips.map((t, i) => { const change = (places) => { t.places = places; check(); }; return h('section', { class: 'one' }, h('input', { class: 'title', value: t.title, 'aria-label': 'Name of the trip', placeholder: 'Name of the trip', oninput: (ev) => { t.title = ev.target.value; } }), whenPicker(t, (w) => Object.assign(t, w), 'year-' + i), stops(t.places, { extra: (p) => spelled(p, (w) => change(swap(t.places, p.key, (x) => mine(x, w))), (m) => change(swap(t.places, p.key, (x) => yes(x, m)))), own: { press: (p) => fixPlace(t, p, change) } })); })); room.scrollTop = y;
  };
  const write = () => { trips = null; ui.foot(h('div', { class: 'bar' }, h('button', { class: 'write', onclick: read }, 'Read it'))); fill('page edit paste', h('h2', {}, 'Paste your trips'), h('p', {}, 'Trip names with a year, countries under them, and towns or spots under those. Commas work too, and spelling can be off.'), box, note); box.focus(); };
  const keep = async () => {
    const bare = trips.findIndex((t) => !t.date); if (bare >= 0) { said(note, { code: 1, message: `Which year was ${trips[bare].title || 'the trip without a name'}?` }); return document.getElementById('year-' + bare).focus(); }
    try { const last = trips.at(-1); for (const t of trips) await store.save({ ...t, title: t.title.trim(), places: t.places.length ? t.places : undefined }, { quiet: t !== last }); location.replace(trips.length === 1 ? `${P}/e/${last.id}` : `${P}/travel`); } catch (x) { said(note, x); }
  };
  return { group: 'sec:travel', level: 2, still: true, scene: world(), dim: 0.35, title: 'Paste a list of trips', show() { lightUp(); ui.setGalaxies(null); steps(['personal', P], ['travel', `${P}/travel`], ['list']); openBook().catch(() => {}); write(); } };
}

/* ---------- one trip ---------- */

let changing = null;      // the trip being edited, until you press Done
export const editTrip = (id) => { changing = id; };
export function tripPage(id, { actions, connections, photosOf }, go = '') {
  let off, drawn, open = '', focus = '', later, busy = ''; const url = (f) => store.mediaUrl(f.file, f.type);
  // Small changes save here at once and go up together a moment later.
  const save = async (f) => { const t = store.entry(id), n = f(t); await store.save({ ...n, places: n.places?.length ? n.places : undefined }, { quiet: true }); draw(); clearTimeout(later); later = setTimeout(() => store.sync(), 1500); };
  const change = (places) => save((t) => ({ ...t, places }));
  const add = (key) => async (list) => {
    focus = key ? 'in-' + key : 'add-place';
    await save((t) => { let places = t.places || []; if (key) places = swap(places, key, (p) => ({ ...p, spots: [...(p.spots || []), ...list] })); else for (const p of list) places = tuck(places, p, book); return { ...t, places }; });
    const p = list.at(-1); if (placed(p)) { turn.at(p.key); sky.face(p.lat, p.lon, { zoom: 6, hold: true }); }
  };
  const photosAt = (p, t) => {
    const put = (x, on) => save((n) => ({ ...n, places: swap(n.places, p.key, (q) => ({ ...q, photos: on ? [...new Set([...(q.photos || []), x])] : (q.photos || []).filter((i) => i !== x) })) })), pin = placed(p) ? { place: { name: p.name, lat: p.lat, lon: p.lon, ...(p.in ? { in: p.in } : {}) } } : {};
    return { fresh: { ...pin, when: t.when ? { date: t.date, when: t.when } : undefined, albums: nameOf(t) }, put };
  };
  const tools = (p, parent) => {
    const t = store.entry(id), { fresh, put } = photosAt(p, t), files = h('input', { type: 'file', multiple: true, accept: 'image/*', class: 'hide', id: 'files-' + p.key, onchange: async () => {
      const l = [...files.files]; if (!l.length) return; const say = (s) => { busy = s; const el = document.getElementById('busy'); if (el) el.textContent = s; };
      const { ids, missed } = await addPhotos(l, { ...fresh, step: (n, all) => say(`Adding ${n} of ${all}…`) }); busy = missed.join(' '); await save((n) => ({ ...n, places: swap(n.places, p.key, (q) => ({ ...q, photos: [...new Set([...(q.photos || []), ...ids])] })) }));
    } });
    return h('div', { class: 'tools2' }, h('div', { class: 'do' }, h('a', { class: 'go', href: `${P}/new/travel/${id}/${p.key}` }, 'Add a moment'), h('label', { class: 'go', for: files.id }, 'Add photos'), files, h('button', { type: 'button', onclick: () => pick({ title: `Photos from ${p.name}`, start: 'photos', chosen: new Set(placeAt(store.entry(id), p.key)?.photos || []), only: 'photos', fresh, toggle: put }) }, 'Use ones already here'), h('button', { type: 'button', onclick: () => fixPlace(store.entry(id), p, change, (k) => { location.hash = `${P}/globe/place/${id}/${k}`; }) }, 'Edit')),
      h('p', { class: 'small', role: 'status', id: 'busy' }, busy), !parent && finder({ id: 'in-' + p.key, label: `Add a place in ${p.name}`, parent: p, around: () => whereabouts(store.entry(id)), give: add(p.key) }));
  };
  const press = (p) => { open = open === p.key ? '' : p.key; busy = ''; focus = ''; draw(); if (open && placed(p)) { turn.at(p.key); sky.face(p.lat, p.lon, { zoom: 6, hold: true }); } if (open) document.querySelector(`[data-key="${p.key}"] .name button`)?.focus({ preventScroll: true }); };
  const moment = (m) => h('div', { class: 'moment' }, !m.when && h('p', { class: 'small' }, day(m.date, true)), article(m, { url, photos: photosOf(m), small: true }), h('a', { class: 'small', href: `${P}/e/${m.id}`, 'aria-label': `Open ${nameOf(m)}` }, 'Open'));
  const mode = (on) => { changing = on ? id : null; open = ''; drawn = ''; draw(); foot(); };
  const foot = () => ui.foot(h('nav', { class: 'bar', 'aria-label': 'Trip' }, changing === id ? [h('button', { class: 'write', onclick: () => mode(false) }, 'Done'), h('button', { onclick: () => { const b = document.getElementById('add-place'); b.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); b.focus({ preventScroll: true }); } }, 'Add a place'), h('a', { href: `${P}/edit/${id}` }, 'Name and dates')] : [h('a', { href: `${P}/globe/at/${id}` }, 'Globe'), route(store.entry(id)).length > 1 && h('a', { href: `${P}/journey/${id}` }, 'Travel it again'), h('button', { onclick: () => mode(true) }, 'Edit')]));
  const draw = () => {
    const list = store.entries(), t = store.entry(id); if (!t) return location.replace(`${P}/travel`); const edit = changing === id;
    const inside = momentsOf(list, id), all = [t, ...inside], shots = (p) => (p.photos || []).map(store.entry).filter(Boolean), now = JSON.stringify([edit, open, busy, [...wrote.keys()], [...asked.keys()], all.map((e) => [e.title, e.body, e.media, e.tags, e.date, e.when, e.place, e.places, e.at, connected(list, e).map((o) => [o.id, o.title])]), allPlaces(t).flatMap(shots).map((e) => [e.title, e.media])]); if (now === drawn) return; drawn = now;
    const half = document.activeElement?.closest?.('.finder')?.querySelector('input'), typing = half && { id: half.id, text: half.value }, y = room.scrollTop;      // an update from another device must not eat what you are typing
    const loose = inside.filter((m) => !spotOf(list, m)), days = new Map(); for (const m of loose) { const k = m.when ? '' : m.date; days.set(k, [...(days.get(k) || []), m]); }
    const spots = (t.places || []).reduce((n, p) => n + (p.spots?.length || 1), 0), pics = (p) => { const s = shots(p); return s.length > 0 && h('div', { class: 'grid' }, s.map((e) => h('a', { class: 'tile', href: `${P}/e/${e.id}`, title: nameOf(e) }, thumb(e.media.find((f) => f.thumb)), e.title.trim() && h('span', {}, e.title)))); };
    fill('page read trip', h('div', { class: 'sky' }), article(t, { url, photos: photosOf(t).filter((o) => !allPlaces(t).some((p) => p.photos?.includes(o.id))), dates: [t.place?.dream ? '' : span(all), t.places?.length > 0 && some(spots, 'place'), inside.length > 0 && some(inside.length, 'moment')].filter(Boolean).join(' · '), quiet: true }),
      tagsOf(t).length > 0 && h('div', { class: 'tags' }, tagsOf(t).map((x) => tagLink(x))),
      h('section', { class: 'places' }, t.places?.length > 0 && stops(t.places, { inside: (p) => inside.filter((m) => m.at === p.key).map(moment), extra: (p) => [spelled(p, (w) => change(swap(store.entry(id).places, p.key, (x) => mine(x, w))), (m) => { const l = store.entry(id).places, p2 = yes(placeAt({ places: l }, p.key), m), top = l.some((x) => x.key === p.key); change(top ? tuck(l.filter((x) => x.key !== p.key), p2, book) : swap(l, p.key, () => p2)); }), pics(p)], ...(edit ? { own: { open, press, tools } } : { to: (p) => `${P}/globe/at/${id}/${p.key}` }) }),
        edit && finder({ id: 'add-place', label: t.places?.length ? 'Add another place' : t.place?.dream ? 'Where would you go?' : 'Where did you go?', around: () => whereabouts(store.entry(id)), give: add('') }), edit && h('p', { class: 'small' }, t.places?.length ? 'Press a place to add moments and photos to it.' : 'A country, a city, an island, a beach. Use commas to add several.')),
      [...days].map(([d, l]) => h('section', { class: 'day' }, h('h3', {}, d ? day(d, true) : 'Along the way'), l.map((m) => h('div', { class: 'moment' }, article(m, { url, photos: photosOf(m), small: true }), h('a', { class: 'small', href: `${P}/e/${m.id}`, 'aria-label': `Open ${nameOf(m)}` }, 'Open'))))),
      edit && h('p', {}, h('a', { class: 'plain2', href: `${P}/new/travel/${id}` }, 'Add a moment from no place in particular')), connections(t), edit && actions(t, { bare: true }));
    room.scrollTop = y; const at = focus || typing?.id; focus = ''; const el = at && document.getElementById(at); if (el) { if (typing?.id === at && typing.text) el.value = typing.text; el.focus({ preventScroll: true }); if (el.getBoundingClientRect().bottom > innerHeight - 130) el.scrollIntoView({ block: 'center' }); }
    sky.pins(pinsOf(list, t));
  };
  const turn = following(() => store.entry(id), () => look(pinsOf(store.entries(), store.entry(id))));
  const top = store.entry(id); if (!top.places?.length) changing = id; else if (changing !== id) changing = null;
  return { group: 'sec:travel', level: 2, still: true, scene: world(), title: nameOf(top), tap: () => { location.hash = `${P}/globe/at/${id}`; }, show() {
    lightUp(); ui.setGalaxies(null); steps(['personal', P], ['travel', `${P}/travel`], [nameOf(top).slice(0, 30)]); ui.dock?.({ section: 'travel', to: `${P}/new/travel/${id}`, label: `Add a moment to ${nameOf(top).slice(0, 30)}` }); foot();
    if (placeAt(top, go) && changing === id) open = go; look(pinsOf(store.entries(), top)); draw(); fading(0.95, 0.42); const fade = room.onscroll; room.onscroll = () => { fade(); turn(); }; off = store.onChange(draw);
    if (placeAt(top, go)) document.querySelector(`[data-key="${go}"]`)?.scrollIntoView({ block: 'center' });
  }, leave() { off?.(); unfade(); clearTimeout(later); store.sync(); } };
}
// The trip again, one place at a time. Your finger moves the cards and the world together: halfway between two cards is halfway between two cities.
// Stand-ins for a place with no photos yet.
const borrowed = (name) => { let on = 'all'; try { on = localStorage.getItem('globe-photos') || 'all'; } catch { /* the usual */ } const l = on === 'all' ? samplesFor(name) : []; return l.length > 0 && [h('div', { class: 'grid' }, l.map((s, i) => h('button', { type: 'button', class: 'tile', 'aria-label': altOf(s), onclick: () => viewer(l, i) }, h('img', { src: s.src, alt: '', loading: 'lazy', draggable: false })))), sampleNote(l)]; };
export function journeyPage(id, key, { photosOf }) {
  const t = store.entry(id) || exampleTrip(id), own = !!store.entry(id), list = store.entries(), hue = own ? tripHue(list, id) : '#ff5fae', stopsOf = t.places.flatMap((p) => { const s = (p.spots || []).filter(placed); return s.length ? s.map((x) => ({ p: x, over: p })) : placed(p) ? [{ p, over: null }] : []; }); if (!stopsOf.length) return { redirect: `${P}/e/${id}` };
  const url = (f) => store.mediaUrl(f.file, f.type), at0 = Math.max(0, key ? stopsOf.findIndex((s) => s.p.key === key || s.over?.key === key) : 0), RAD = Math.PI / 180, fine = (d) => d - Math.round(d / 360) * 360; let cam = null, shown = -1;
  const card = ({ p, over }, n) => {
    const shots = (p.photos || []).map(store.entry).filter(Boolean), inside = own ? momentsOf(list, id).filter((m) => m.at === p.key) : [];
    return h('section', { class: 'card2', 'aria-label': `${p.name}, ${n + 1} of ${stopsOf.length}` }, h('p', { class: 'small' }, [over?.name, p.maybe && 'maybe'].filter(Boolean).join(' · ') || t.title), h('h2', {}, p.name),
      shots.length > 0 && h('div', { class: 'grid' }, shots.map((e) => h('a', { class: 'tile', href: `${P}/e/${e.id}`, title: nameOf(e) }, thumb(e.media.find((f) => f.thumb))))), !shots.length && !inside.length && borrowed(p.name), inside.map((m) => h('div', { class: 'moment' }, article(m, { url, photos: photosOf(m), small: true }))),
      own && h('p', { class: 'do' }, h('a', { class: 'plain2', href: `${P}/new/travel/${id}/${p.key}` }, 'Add a moment'), h('a', { class: 'plain2', href: `${P}/e/${id}/${p.key}`, onclick: () => { if (!shots.length && !inside.length) editTrip(id); } }, shots.length || inside.length ? 'Open it in the trip' : 'Add photos')));
  };
  const row = h('div', { class: 'film sideways', tabindex: '0', role: 'group', 'aria-label': `Places in ${nameOf(t)}` }, stopsOf.map(card)), dots = h('p', { class: 'dots', 'aria-hidden': 'true' }, stopsOf.map(() => h('i'))), wide = () => row.children[1] ? row.children[1].offsetLeft - row.children[0].offsetLeft : row.clientWidth || 1;
  const spot = () => Math.max(0, Math.min(stopsOf.length - 1, row.scrollLeft / wide())), step = (k) => row.scrollTo({ left: (Math.round(spot()) + k) * wide(), behavior: calm.matches ? 'auto' : 'smooth' });
  const keys = (ev) => { if (ev.target.closest?.('input, dialog')) return; const k = { ArrowRight: 1, ArrowLeft: -1 }[ev.key]; if (k) { ev.preventDefault(); step(k); } };
  const aim = () => {
    const x = spot(), i = Math.floor(x), f = x - i, a = stopsOf[i].p, b = stopsOf[Math.min(i + 1, stopsOf.length - 1)].p, far = cities.km(a, b) / 6371, near = 11, over = Math.min(near, Math.max(1, 1 / Math.max(far, 0.02))), zoom = Math.exp(Math.log(near) + (Math.log(over) - Math.log(near)) * Math.sin(Math.PI * f) ** 2);
    return { lat: a.lat + (b.lat - a.lat) * f, lon: a.lon + fine(b.lon - a.lon) * f, zoom };
  };
  const tell = () => { const n = Math.round(spot()); if (n === shown) return; shown = n; [...dots.children].forEach((d, i) => d.classList.toggle('on', i === n)); history.replaceState(null, '', `${P}/journey/${id}/${stopsOf[n].p.key}`); };
  return { group: 'sec:travel', level: 2, still: true, scene: world(), title: nameOf(t), show() {
    lightUp(); ui.setGalaxies(null); steps(['personal', P], ['travel', `${P}/travel`], [nameOf(t).slice(0, 24), `${P}/e/${id}`], ['journey']); ui.foot(); ui.dock?.({ section: 'travel', ...(own ? { to: `${P}/new/travel/${id}`, label: 'Add a moment' } : {}) });
    fill('whole journey', h('div', { class: 'deck' }, row, dots)); row.scrollLeft = at0 * wide(); tell(); row.addEventListener('scroll', () => { tell(); sky.wake(); }, { passive: true }); document.addEventListener('keydown', keys); sky.pins(stopsOf.map((s) => s.p)); setTrails([{ hue, stops: stopsOf.map((s) => dir(s.p.lat, s.p.lon)) }]); row.focus({ preventScroll: true });
    sky.steer((dt) => {
      const to = aim(), now = sky.camera(); cam ||= calm.matches ? to : { lat: -now.pitch / RAD, lon: -now.yaw / RAD, zoom: now.zoom }; const e = dt ? 1 - Math.exp(-dt * 7) : 1;
      cam = { lat: cam.lat + (to.lat - cam.lat) * e, lon: cam.lon + fine(to.lon - cam.lon) * e, zoom: cam.zoom * (to.zoom / cam.zoom) ** e }; const fit = Math.min(1, Math.max(0.62, innerWidth / innerHeight * 1.25)), low = Math.min(0.5, 0.36 * 1.09 / (fit * cam.zoom));      // the cards cover the bottom, so the place sits above the middle
      return { yaw: -cam.lon * RAD, pitch: low - cam.lat * RAD, zoom: cam.zoom };
    });
  }, leave() { sky.steer(null); setTrails(null); document.removeEventListener('keydown', keys); } };
}
// The same trip for someone with the link: places, photos and moments, nothing to press.
export function sharedTrip(e, url, clean) {
  const all = allPlaces(e), parts = (e.parts || []).map(clean), one = (p) => h('div', { class: 'moment' }, !p.when && h('p', { class: 'small' }, day(p.date, true)), article(p, { shared: true, url, small: true }));
  return [stops(e.places || [], { extra: (p) => p.media?.length > 0 && h('div', { class: 'media' }, attached(p.media.map((f) => Object.assign(f, { title: f.name })), url)), inside: (p) => parts.filter((m) => m.at === p.key).map(one) }), parts.filter((m) => !all.some((p) => p.key === m.at)).map(one)];
}
