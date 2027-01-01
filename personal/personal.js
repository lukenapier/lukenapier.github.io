// The private part, as pages. Nothing in this file is private: what you write lives in store.js's repo, not here.
import { sky } from '../sky.js';
import { h, ui, go } from '../universe.js';
import * as store from './store.js';
import { SECTIONS, sectionOf, blank, tagsOf, nameOf, linksOf, findByName, connected, renamed, newest, search, tagCounts, plain, cleanTag, cleanAlbum, albumsOf, isPhoto, tripOf, tripsOf, momentsOf, spotOf, whereOf, warren, below, fold, isId, today } from './text.js';
import { sectionScene, eye, lookOf, mark, world, tunnel } from './looks.js';
import * as cities from './cities.js';
import { room, P, calm, fill, day, dateOf, svg, sigil, said, steps, paintBar, bar, tagLink, thumb, row, rows, fading, unfade, article } from './ui.js';
import './phone.js';
import { photosPage, trayPage, around, split, addPhotos } from './photos.js';
import { tripPage, newTripPage, listPage, exampleTrip, examplePage, journeyPage, whenPicker, sharedTrip } from './travel.js';
import { allPlaces, placeAt } from './places.js';
import { globePage, lightUp, MAP } from './globe.js';
import { holesPage, roomPage, webPage, sharedHole, sourceOf, mine } from './rabbit.js';
import { pick, connectTo } from './link.js';

/* ---------- which page ---------- */

export async function plan([top, a, b, c, d]) {
  if (top === 's') return sharedPage(a, b, c);
  let open = false, trouble = null;
  try { open = await store.resume(); } catch (e) { trouble = e; }
  if (top === 'pair' && open && (b !== 'add' || app()) && a === await store.pairCode()) return { redirect: P };      // the home screen icon of a phone that is already open
  if (top === 'pair') return gate({ code: a, group: 'personal' });
  if (!open) return gate({ trouble, vault: !trouble && await store.hasVault().catch((e) => { trouble = e; return false; }), deep: !!a });
  ready();
  if (!a) return hub();
  if (a === 'search') return searchPage(b ? decodeURIComponent(b) : '');
  if (a === 'stars') return starsPage();
  if (a === 'settings') return settingsPage();
  if (a === 'photos' && b === 'add') return trayPage('add', c ? decodeURIComponent(c) : '');
  if (a === 'photos' && b === 'sort') return trayPage('sort');
  if (a === 'photos') return photosPage(b === 'album' && c ? decodeURIComponent(c) : '');
  if (a === 'new' && b === 'photos') return { redirect: `${P}/photos/add` };
  if (a === 'chess' || (a === 'new' && b === 'chess') || (a === 'e' && store.entry(b)?.section === 'chess')) { const m = await import('./chess.js'); return a === 'e' ? m.gamePage(b, { actions, connections }) : a === 'new' || b === 'new' ? m.newGamePage() : m.chessPage(); }
  if (a === 'travel') return b === 'list' ? listPage() : globePage();
  if (a === 'journey') return store.entry(b)?.places || exampleTrip(b) ? journeyPage(b, c, { photosOf: store.shownPhotos }) : { redirect: `${P}/travel` };
  if (a === 'globe') return b ? globePage(b, c, d) : { redirect: `${P}/travel` };
  if (a === 'rabbit') return holesPage();
  if (a === 'hole') return roomPage(sourceOf(b), b, { actions });
  if (a === 'web') return webPage(b ? sourceOf(b) : mine(), b);
  if (a === 'new') {
    if (b === 'travel' && !(isId(c || '') && store.entry(c))) return newTripPage();
    const e = blank(b), from = isId(c || '') && store.entry(c);
    if (from?.section === 'travel' && b === 'travel') { const before = momentsOf(store.entries(), from.id).at(-1) || from; Object.assign(e, { trip: from.id, date: before.date, ...(before.when ? { when: before.when } : {}), ...(placeAt(from, d) ? { at: d } : {}) }); }
    if (from?.section === 'rabbit' && b === 'rabbit') e.up = from.id;
    await store.keepDraft(e); return { redirect: `${P}/edit/${e.id}` }; }
  if (a === 'edit') return editPage(b);
  if (a === 'e') { const e = store.entry(b); if (!e && exampleTrip(b)) return examplePage(exampleTrip(b)); return e?.section === 'rabbit' ? { redirect: `${P}/hole/${b}` } : e?.section === 'travel' && !tripOf(store.entries(), e) ? tripPage(b, { actions, connections, photosOf: store.shownPhotos }, c) : entryPage(b); }
  if (SECTIONS.some((s) => s.id === a)) return sectionPage(a);
  return { redirect: P };
}
let started = false;
function ready() {
  if (!started) {
    started = true; let hiddenAt = 0;
    offline();
    addEventListener('online', () => store.sync());
    document.addEventListener('visibilitychange', async () => {
      if (document.hidden) { hiddenAt = Date.now(); return; }
      if (!store.unlocked()) return;
      if (Date.now() - hiddenAt > 600000 && !(await store.isStaying())) { await store.lock(); go(); } else store.sync();
    });
    store.onChange(paintBar);
  }
}
// From now on this device keeps a copy of the site, so it opens with no connection. Visitors never get this.
async function offline() {
  const sw = navigator.serviceWorker; if (!sw) return;
  try {
    await sw.register('/sw.js'); await sw.ready;
    if (!sw.controller) await new Promise((ok) => { sw.addEventListener('controllerchange', ok, { once: true }); setTimeout(ok, 5000); });
    for (const big of [cities.FILE, MAP]) if (!await caches.match(big)) await (await fetch(big)).arrayBuffer();     // passing through sw.js is what keeps it
  } catch (e) { console.warn('No offline copy yet:', e.message); }
}
/* ---------- getting in ---------- */

function gate({ code, vault, trouble, deep }) {
  let pass;
  return {
    group: 'personal', level: 1, scene: eye(), open: false, title: 'Personal', tap: () => pass?.focus(),
    show() {
      ui.setGalaxies(null); ui.foot(); steps(['personal']);
      if (trouble) return fill('gate', h('p', {}, trouble.code ? trouble.message : 'This browser is not letting the site store anything.'));
      if (code || vault) {
        const err = h('p', { class: 'bad', role: 'alert', hidden: true }), button = h('button', { class: 'go' }, 'Open');
        pass = h('input', { type: 'password', id: 'pass', autocomplete: 'current-password', required: true, autofocus: !matchMedia('(pointer: coarse)').matches });
        const stay = h('input', { type: 'checkbox' });
        return fill('gate', h('form', { onsubmit: async (e) => {
          e.preventDefault(); button.disabled = true; button.textContent = 'Opening'; err.hidden = true;
          try { await store.unlock(pass.value, { stay: stay.checked, code }); sky.open(true); if (code || !deep) location.replace(P); if (!code) go(); }
          catch (x) { said(err, x); button.disabled = false; button.textContent = 'Open'; pass.select(); }
        } }, h('label', { for: 'pass' }, 'Passphrase'), h('div', { class: 'inline' }, pass, button), err, h('label', { class: 'check' }, stay, 'Stay open on this device'),
          code && h('p', { class: 'small' }, 'Before you open it, add this page to your home screen or bookmarks. That icon will always bring you back here, even if the browser clears its storage.')));
      }
      fill('gate', h('p', {}, 'This part is private.'), h('button', { class: 'quiet', onclick: setup }, "It's mine, set it up"));
    },
  };
}
function setup() {
  const err = h('p', { class: 'bad', role: 'alert', hidden: true }), button = h('button', { class: 'go' }, 'Open it');
  const tok = h('input', { type: 'password', id: 'tok', required: true, autocomplete: 'off', spellcheck: false }), a = h('input', { type: 'password', id: 'p1', required: true, minlength: '10', autocomplete: 'new-password' }), b = h('input', { type: 'password', id: 'p2', required: true, autocomplete: 'new-password' });
  const out = (href, text) => h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);
  sky.dim(0.2);
  fill('page setup', h('h2', {}, 'Set up your private place'), h('p', {}, 'Your writing will live in a private GitHub repo that belongs to you. You do this once.'),
    h('ol', {},
      h('li', {}, h('h3', {}, out(`https://github.com/new?name=${store.REPO.name}&visibility=private`, 'Make the repo')), h('p', {}, 'Name it ', h('b', {}, store.REPO.name), ' and choose Private. Leave everything else alone.')),
      h('li', {}, h('h3', {}, out('https://github.com/settings/personal-access-tokens/new', 'Make a key that opens only that repo')), h('ul', {},
        h('li', {}, 'Name: anything. Expiration: the longest it offers.'), h('li', {}, 'Repository access: Only select repositories, then ', h('b', {}, store.REPO.name), '.'),
        h('li', {}, 'Permissions, Repositories: add ', h('b', {}, 'Contents'), ' and set it to Read and write.'), h('li', {}, 'Permissions, Account: add ', h('b', {}, 'Gists'), ' and set it to Read and write. This is only for sharing single pieces.'))),
      h('li', {}, h('h3', {}, 'Lock it'), h('form', { onsubmit: async (e) => {
        e.preventDefault(); err.hidden = true;
        if (a.value !== b.value) { said(err, { code: 1, message: 'The two passphrases are different.' }); b.select(); return; }
        button.disabled = true; button.textContent = 'Opening';
        try { await store.setUp(tok.value, a.value); tok.value = a.value = b.value = ''; go(); } catch (x) { said(err, x); button.disabled = false; button.textContent = 'Open it'; }
      } }, h('label', { for: 'tok' }, 'Paste the key'), tok, h('label', { for: 'p1' }, 'Choose a passphrase, 10 characters or more'), a, h('label', { for: 'p2' }, 'Same passphrase again'), b, err, button,
        h('p', { class: 'small' }, 'The key is locked with your passphrase and stays on this device. If you forget the passphrase, make a new key and set up again. Your writing will still be there.')))));
  room.scrollTop = 0;
}

/* ---------- the middle of the personal universe ---------- */

const inSection = (id) => store.entries().filter((e) => (id === 'photos' ? e.media.some((f) => f.thumb) : e.section === id)).sort(newest);
function hub() {
  let off;
  const draw = () => {
    ui.setGalaxies('personal', SECTIONS.map((s, i) => ({ key: s.id, name: s.name, about: s.about, color: s.color, href: `${P}/${s.id}`, seed: i * 2 + 40, grow: Math.min(0.5, inSection(s.id).length * 0.02) })));
    const words = inSection('palabras').filter((e) => e.title), w = words[Math.floor(Date.now() / 3600000) % (words.length || 1)], drafts = store.allDrafts().filter(written), past = store.entries().filter((e) => !e.when && e.date.slice(5) === today().slice(5) && e.date < today()).sort(newest)[0], years = past && +today().slice(0, 4) - +past.date.slice(0, 4);
    fill('hub', drafts.length > 0 && h('p', {}, 'Unfinished: ', drafts.slice(-2).map((d, i) => [i > 0 && ', ', h('a', { href: `${P}/edit/${d.id}` }, nameOf(d))])), past && h('p', {}, years === 1 ? 'A year ago today: ' : `${years} years ago today: `, h('a', { href: `${P}/e/${past.id}` }, nameOf(past))), w && h('p', {}, h('a', { class: 'word', href: `${P}/e/${w.id}`, lang: 'es' }, w.title)));
  };
  return { group: 'personal', level: 1, scene: eye(), title: 'Personal', tap: () => { location.hash = `${P}/new/journal`; }, show() { steps(['personal'], ['settings', P + '/settings']); bar(); draw(); off = store.onChange(draw); }, leave() { off?.(); } };
}
const written = (d) => d.title.trim() || d.body.trim() || d.media.length || d.links?.length;

/* ---------- lists ---------- */

function sectionPage(id) {
  const s = sectionOf(id); let off, pick = '';
  const draw = () => {
    const all = inSection(id), tags = tagCounts(all).slice(0, 14), list = pick ? all.filter((e) => tagsOf(e).includes(pick)) : all;
    const chips = tags.length > 1 && h('div', { class: 'tags' }, tags.map(([t, n]) => h('button', { class: 'tag', 'aria-pressed': String(t === pick), onclick: () => { pick = t === pick ? '' : t; draw(); } }, '#' + t, n > 1 && h('small', {}, n))));
    let body;
    if (!all.length) body = h('p', { class: 'none' }, store.status.state === 'busy' ? 'Looking…' : ['Nothing here yet. ', h('a', { href: `${P}/new/${id}` }, id === 'palabras' ? 'Add your first word' : 'Write the first one')]);
    else if (id === 'palabras') body = h('dl', { class: 'words' }, list.map((e) => h('div', {}, h('dt', { lang: 'es' }, h('a', { href: `${P}/e/${e.id}` }, nameOf(e))), h('dd', {}, plain(e.body).split('\n')[0]))));
    else if (id === 'journal') { const months = new Map(); for (const e of list) { const m = new Date(e.date + 'T12:00').toLocaleDateString('en-US', { month: 'long', year: 'numeric' }); months.set(m, [...(months.get(m) || []), e]); } body = [...months].map(([m, l]) => h('section', {}, h('h3', {}, m), rows(l))); }
    else body = rows(list);
    fill('page list', h('div', { class: 'sky' }), h('h2', { style: `--c:${s.color}` }, s.name), h('p', { class: 'about' }, s.about), chips, body);
  };
  return { group: 'sec:' + id, level: 2, scene: sectionScene(id), title: s.name,
    show() { ui.setGalaxies(null); steps(['personal', P], [s.name.toLowerCase()]); bar('', id); draw(); fading(0.7, 0.2); off = store.onChange(draw); }, leave() { off?.(); unfade(); } };
}

function searchPage(q) {
  let off;
  const box = h('input', { type: 'search', id: 'q', value: q, placeholder: 'Words or #tags', 'aria-label': 'Search everything', autocomplete: 'off', autofocus: !q });
  const out = h('div');
  const draw = () => {
    const all = store.entries(), found = search(all, box.value), tags = tagCounts(all), top = tags[0]?.[1] || 1;
    out.replaceChildren(...[!box.value.trim() && tags.length > 0 && h('div', { class: 'cloud' }, tags.slice(0, 60).map(([t, n]) => h('button', { class: 'tag', style: `font-size:${(15 + 13 * Math.sqrt((n - 1) / top)).toFixed(0)}px`, onclick: () => { box.value = '#' + t; change(); } }, '#' + t))),
      found.length ? rows(found.slice(0, 200)) : h('p', { class: 'none' }, all.length ? 'Nothing matches that.' : 'There is nothing to search yet.')].filter(Boolean));
  };
  const change = () => { history.replaceState(null, '', `${P}/search${box.value.trim() ? '/' + encodeURIComponent(box.value.trim()) : ''}`); draw(); };
  box.addEventListener('input', change);
  return { group: 'personal', level: 1, still: true, scene: eye(), dim: 0.22, title: 'Search', show() { ui.setGalaxies(null); steps(['personal', P], ['search']); bar('search'); fill('page', box, out); draw(); off = store.onChange(draw); }, leave() { off?.(); } };
}

/* ---------- reading ---------- */

// What a piece is joined to, and the button to join more. Photos are shown with the piece itself.
function connections(e) {
  const list = store.entries(), trip = tripOf(list, e), others = connected(list, e).filter((o) => o.id !== trip?.id && (['photos', 'chess'].includes(e.section) || !isPhoto(o)));
  return others.length > 0 && h('section', { class: 'near' }, h('h3', {}, 'Connected'), rows(others));
}
function entryPage(id) {
  const first = store.entry(id), trip = first && tripOf(store.entries(), first);
  let off, drawn;
  const draw = () => {
    const e = store.entry(id);
    if (!e) { if (drawn !== 0) { drawn = 0; fill('page', h('div', { class: 'sky' }), h('p', { class: 'none' }, store.status.state === 'busy' ? 'Looking…' : 'This one is not here. It may have been deleted.')); } return; }
    const list = store.entries(), mine = tagsOf(e), joined = connected(list, e);
    const same = JSON.stringify([e.title, e.body, e.tags, e.media, e.date, e.when, e.place, e.at, e.section, e.albums, joined.map((o) => [o.id, o.title])]);   // sharing or a new look must not restart the page or the music
    if (drawn === same) return; drawn = same;
    const near = list.filter((o) => o.id !== e.id && !joined.includes(o)).map((o) => [tagsOf(o).filter((t) => mine.includes(t)).length, o]).filter((x) => x[0]).sort((a, b) => b[0] - a[0]).slice(0, 4).map((x) => x[1]);
    fill('page read' + (e.section === 'photos' ? ' picture' : ''), h('div', { class: 'sky' }), article(e, { url: (f) => store.mediaUrl(f.file, f.type), photos: e.section === 'photos' ? [] : store.shownPhotos(e) }), isPhoto(e) && around(e),
      mine.length > 0 && h('div', { class: 'tags' }, mine.map((t) => tagLink(t))), connections(e), near.length > 0 && h('section', { class: 'near' }, h('h3', {}, 'Same tags'), rows(near)), actions(e));
  };
  const s = sectionOf(first?.section), there = trip || first?.section === 'travel', spot = first && spotOf(store.entries(), first), where = first && whereOf(store.entries(), first);
  return { group: 'sec:' + s.id, level: 2, still: true, scene: there ? world() : lookOf(first || { id }), title: first ? nameOf(first) : 'Not found', pins: there && where ? [where] : [],
    show() { ui.setGalaxies(null); steps(['personal', P], [s.name.toLowerCase(), `${P}/${s.id}`], ...(trip ? [[nameOf(trip).slice(0, 30), `${P}/e/${trip.id}`]] : []), ...(spot ? [[spot.name.slice(0, 24), `${P}/e/${trip.id}/${spot.key}`]] : [])); if (trip) bar('', 'travel', { to: `${P}/new/travel/${trip.id}${spot ? '/' + spot.key : ''}`, label: 'Add a moment' }); else bar('', s.id); if (there) { lightUp(); if (Number.isFinite(where?.lat)) sky.face(where.lat, where.lon, { zoom: 5, hold: true }); } draw(); fading(there ? 0.9 : 0.5, 0.16, { head: !there && !isPhoto(first || { media: [] }) }); off = store.onChange(draw); }, leave() { off?.(); unfade(); } };
}
function actions(e, { bare = false } = {}) {
  const note = h('div', { class: 'note', role: 'status' }), say = (...x) => note.replaceChildren(...x.flat(9).filter(Boolean));
  const now = () => store.entry(e.id) || e;
  const shareBox = () => {
    const s = now().share;
    if (!s) { const n = below(store.entries(), e).length, places = now().places?.length, what = places ? `this trip, its places by name, and the photos${n ? ' and moments' : ''} in it` : !n ? 'only this piece' : e.section === 'travel' ? 'this trip and its moments' : `this room and the ${n} below it, and can fall through them`; say(h('p', {}, `Anyone with the link will see ${what}: title, date, words, photos and music. Not your tags, ${places ? 'pins' : 'places'} or anything else. You can stop sharing any time.`), h('button', { class: 'go', onclick: make }, 'Make a link')); return; }
    const link = store.shareLink(s), box = h('input', { readonly: true, value: link, 'aria-label': 'Link', onfocus: (ev) => ev.target.select() });
    say(h('p', {}, `Shared as it was on ${new Date(s.at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}.`), h('div', { class: 'inline' }, box, h('button', { class: 'go', onclick: async (ev) => { const b = ev.target; try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ url: link }); else { await navigator.clipboard.writeText(link); b.textContent = 'Copied'; } } catch (x) { if (x.name !== 'AbortError') box.select(); } } }, 'Copy')),
      h('button', { onclick: make }, 'Share the latest version'), h('button', { onclick: async () => { say(h('p', {}, 'Stopping…')); try { await store.unshare(now()); say(h('p', {}, 'The link no longer works.')); } catch (x) { fail(x); } } }, 'Stop sharing'));
  };
  const fail = (x) => { const p = h('p', { class: 'bad' }); said(p, x); say(p); };
  const make = async () => { say(h('p', {}, 'Making the link…')); try { await store.share(now()); shareBox(); } catch (x) { fail(x); } };
  const more = h('div', { class: 'more-acts', hidden: !bare }, h('button', { onclick: () => connectTo(now(), connected(store.entries(), now())) }, 'Connect'), h('button', { onclick: shareBox }, 'Share'),
    !['travel', 'chess', 'photos'].includes(e.section) && h('button', { onclick: async () => { const n = { ...now(), look: (now().look ?? 0) + 1 }; sky.morph(e.section === 'rabbit' ? tunnel(n, warren(store.entries()).rooms.get(n.id)?.depth) : lookOf(n)); await store.save(n); } }, 'New look'),
    e.section === 'photos' && e.media.filter((f) => f.thumb).length > 1 && h('button', { onclick: async () => { say(h('p', {}, 'Splitting…')); try { location.replace(await split(now())); } catch (x) { fail(x); } } }, 'Split into single photos'),
    h('button', { onclick: () => say(h('p', {}, 'Delete this for good? ', below(store.entries(), e).length > 0 && (e.section === 'travel' ? 'Its moments stay, as trips of their own. ' : 'The rooms below move up one. '), now().share && 'Its share link will stop working too.'), h('button', { class: 'bad', onclick: async () => { try { const up = e.section === 'rabbit' ? store.entry(e.up)?.id : tripOf(store.entries(), e)?.id; if (e.section === 'rabbit') for (const k of store.entries().filter((x) => x.up === e.id)) await store.save({ ...k, up }, { quiet: true }); await store.remove(e.id); location.replace(up ? `${P}/e/${up}` : `${P}/${e.section}`); } catch (x) { fail(x); } } }, 'Delete it'), h('button', { onclick: () => say() }, 'Keep it')) }, 'Delete'));
  const dots = h('button', { class: 'dots3', 'aria-expanded': 'false', onclick: () => { more.hidden = !more.hidden; dots.setAttribute('aria-expanded', String(!more.hidden)); if (more.hidden) say(); } }, 'More');
  return h('div', { class: 'acts' }, h('div', {}, !bare && [h('a', { href: `${P}/edit/${e.id}` }, 'Edit'), dots], more), note);
}

let sent = null;      // the last opened link, so clicking through a shared rabbit hole doesn't download it again
async function sharedPage(id, code, spot) {
  if (sent?.id === id && sent.code === code && sent.hole) return spot === 'web' ? webPage(sent.hole, sent.hole.top) : roomPage(sent.hole, spot || sent.hole.top);
  return { group: 'shared', level: 1, scene: lookOf({ id: id || '' }), title: 'lucashole', async show() {
    ui.setGalaxies(null); ui.trail(); ui.foot(h('h1', {}, h('a', { href: '#/' }, 'lucashole'))); fill('page', h('div', { class: 'sky' }), h('p', { class: 'none' }, 'Opening…'));
    try {
      const e = await store.openShared(id || '', code || ''); if (!location.hash.includes(id)) return;
      const urls = new Map([e, ...(e.parts || []), ...allPlaces(e)].flatMap((p) => p.media || []).map((f) => [f, store.blobUrl(f)])), clean = (p) => ({ ...p, tags: [], body: p.body.replace(/\[\[([^[\]\n]+)\]\]/g, '$1') }), url = (f) => urls.get(f);
      if (e.section === 'rabbit') { sent = { id, code, hole: sharedHole({ ...e, parts: e.parts || [] }, id, code, urls) }; return go(); }
      sky.morph(e.section === 'travel' ? world() : lookOf(e)); if (e.title) document.title = `${e.title} · lucashole`;
      if (e.pgn) { const m = await import('./chess.js'); sky.morph(m.chessScene); sky.dim(0.14); return fill('page game', m.boardView({ pgn: e.pgn, body: clean(e).body, editable: false, head: h('header', {}, e.title && h('h2', {}, e.title), h('p', { class: 'when' }, day(e.date, true))) })); }
      fill('page read', h('div', { class: 'sky' }), article(clean(e), { shared: true, url }), e.section === 'travel' && sharedTrip(e, url, clean)); fading(0.5, 0.16);
    } catch (x) { const p = h('p', { class: 'none' }); said(p, x); fill('page', h('div', { class: 'sky' }), p); }
  }, leave: unfade };
}

/* ---------- writing ---------- */

function editPage(id) {
  const kept = store.entry(id), e = structuredClone(store.draft(id) || kept || null);
  if (!e || !isId(id)) return { redirect: P };
  e.tags ||= []; let timer, dirty = false, done = false;
  const keep = () => { clearTimeout(timer); if (dirty && !done) { dirty = false; return store.keepDraft(structuredClone(e)); } };
  const touch = () => { dirty = true; sum(); clearTimeout(timer); timer = setTimeout(keep, 500); };
  const onHide = () => { if (document.hidden) keep(); };
  const beat = () => { sky.pulse(0.55); clearTimeout(beat.t); beat.t = setTimeout(() => sky.pulse(0), 90); };
  const note = h('p', { class: 'bad', role: 'alert', hidden: true });

  const title = h('input', { class: 'title', value: e.title, 'aria-label': 'Title', autocomplete: 'off', enterkeyhint: 'next' });
  const body = h('textarea', { value: e.body, rows: '6', 'aria-label': 'Writing', autofocus: !['travel', 'palabras', 'photos', 'rabbit'].includes(e.section) });
  const grow = () => { const y = room.scrollTop; body.style.height = 'auto'; body.style.height = body.scrollHeight + 4 + 'px'; room.scrollTop = y; };
  const hints = h('div', { class: 'hints', hidden: true });
  const wiki = () => {       // [[ offers things you already wrote
    const m = /\[\[([^[\]\n]{0,60})$/.exec(body.value.slice(0, body.selectionStart)); hints.hidden = !m; if (!m) return;
    const names = store.entries().filter((x) => x.id !== e.id && (x.title.trim() || !isPhoto(x))).sort(newest).map(nameOf).filter((n) => !/[[\]]/.test(n) && fold(n).includes(fold(m[1]))).slice(0, 5);
    hints.replaceChildren(...(names.length ? names.map((n) => h('button', { type: 'button', onpointerdown: (ev) => ev.preventDefault(), onclick: () => { const at = body.selectionStart - m[1].length; body.setRangeText(n + ']]', at, body.selectionStart, 'end'); hints.hidden = true; e.body = body.value; touch(); body.focus(); } }, n)) : [h('span', {}, 'Close it with ]] to link something you have not written yet.')]));
  };
  title.addEventListener('input', () => { e.title = title.value; touch(); beat(); });
  title.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); body.focus(); } });
  body.addEventListener('input', () => { e.body = body.value; touch(); grow(); beat(); wiki(); }); body.addEventListener('click', wiki); body.addEventListener('blur', () => setTimeout(() => { hints.hidden = true; }, 200));

  const tagBox = h('input', { id: 'tags', list: 'known', autocomplete: 'off', placeholder: 'dreams, family', autocapitalize: 'none', enterkeyhint: 'done' }), tagRow = h('span', { class: 'tags' });
  const paintTags = () => tagRow.replaceChildren(...e.tags.map((t) => h('button', { type: 'button', class: 'tag', title: 'Remove ' + t, onclick: () => { e.tags = e.tags.filter((x) => x !== t); paintTags(); touch(); } }, '#' + t, h('small', { 'aria-hidden': 'true' }, '×'))));
  const takeTags = () => { const t = tagBox.value.split(/[,\n]+/).map(cleanTag).filter(Boolean); if (!t.length) return; e.tags = [...new Set([...e.tags, ...t])]; tagBox.value = ''; paintTags(); touch(); };
  tagBox.addEventListener('input', () => { if (tagBox.value.includes(',')) takeTags(); }); tagBox.addEventListener('change', takeTags); tagBox.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); takeTags(); } });

  const date = e.section === 'travel' || e.when ? whenPicker(e, (w) => { Object.assign(e, w); touch(); }, 'date') : h('input', { type: 'date', id: 'date', value: e.date, onchange: () => { if (date.value) { e.date = date.value; touch(); } } });
  const where = placePicker(e, touch), files = h('div', { class: 'files' }), busy = h('span', { role: 'status' });
  const paintFiles = () => files.replaceChildren(...e.media.map((f) => h('div', {}, f.thumb ? thumb(f) : h('span', { class: 'name' }, f.name || f.type), h('button', { type: 'button', 'aria-label': `Remove ${f.name || 'file'}`, onclick: () => { e.media = e.media.filter((x) => x !== f); paintFiles(); touch(); } }, 'Remove'))));
  // Pictures become photos of their own, connected to this. Music and video stay inside it.
  const joined = h('div', { class: 'joined' });
  const paintLinks = () => {
    const list = (e.links || []).map((x) => store.entry(x)).filter(Boolean), cut = (o) => h('button', { type: 'button', 'aria-label': `Disconnect ${nameOf(o)}`, onclick: () => { e.links = e.links.filter((x) => x !== o.id); paintLinks(); touch(); } }, 'Remove');
    joined.replaceChildren(...[list.some(isPhoto) && h('div', { class: 'files' }, list.filter(isPhoto).map((o) => h('div', {}, thumb(o.media.find((f) => f.thumb)), cut(o)))), ...list.filter((o) => !isPhoto(o)).map((o) => h('p', {}, h('b', {}, nameOf(o)), h('small', {}, sectionOf(o.section).name), cut(o)))].filter(Boolean));
  };
  const choose = (start) => pick({ title: start ? 'Photos for this' : 'Connect to this', start, chosen: new Set(e.links || []), except: id, toggle: (x, on) => { e.links = on ? [...new Set([...(e.links || []), x])] : (e.links || []).filter((y) => y !== x); paintLinks(); touch(); } });
  const albumBox = h('input', { type: 'text', id: 'in-albums', list: 'my-albums', autocomplete: 'off', value: (e.albums || []).join(', '), placeholder: 'Peru 2026', onchange: () => { e.albums = [...new Set(albumBox.value.split(',').map(cleanAlbum).filter(Boolean))]; touch(); } });
  let adding = Promise.resolve();
  const add = (list) => { adding = adding.then(async () => { note.hidden = true; let n = 0; for (const f of list) { busy.textContent = `Adding ${++n} of ${list.length}…`; if (/^image/.test(f.type) && e.section !== 'photos') { const { ids, missed } = await addPhotos([f]); if (ids.length) { e.links = [...(e.links || []), ...ids]; paintLinks(); touch(); } if (missed.length) said(note, { code: 1, message: missed[0] }); continue; } try { e.media = [...e.media, await store.addFile(f)]; paintFiles(); touch(); } catch (x) { said(note, x); } } busy.textContent = ''; }); return adding; };
  const pickFile = h('input', { type: 'file', multiple: true, accept: 'audio/*,video/*', id: 'pick', class: 'hide', onchange: () => { add([...pickFile.files]); pickFile.value = ''; } });
  const paste = (ev) => { const f = [...ev.clipboardData.files]; if (f.length) { ev.preventDefault(); add(f); } };
  const drop = (ev) => { if (!ev.dataTransfer?.types.includes('Files')) return; ev.preventDefault(); if (ev.type === 'drop') add([...ev.dataTransfer.files]); };

  const kinds = h('select', { id: 'kind', onchange: () => { e.section = kinds.value; words2(); touch(); } }, SECTIONS.filter((s) => !['photos', 'chess'].includes(s.id) || s.id === e.section).map((s) => h('option', { value: s.id, selected: s.id === e.section }, s.name)));
  const gist = h('summary', {}), sum = () => { gist.textContent = [sectionOf(e.section).name, e.date && dateOf(e), e.place?.name, ...e.tags.slice(0, 3).map((t) => '#' + t)].filter(Boolean).join(' · '); };
  const words2 = () => { const s = sectionOf(e.section); title.placeholder = s.title; body.placeholder = s.body; where.hidden = !['travel', 'photos'].includes(e.section) && !e.place || !!e.places && !e.place?.name || (e.section === 'travel' && !!e.at && !e.place); part.replaceChildren(...belongs()); if (e.trip && e.section === 'travel') { title.placeholder = 'What was it?'; body.placeholder = 'What happened?'; } if (e.up && e.section === 'rabbit') title.placeholder = 'What is down here?'; title.lang = e.section === 'palabras' ? 'es' : ''; };
  // Which trip a moment is from, or which room this one is under.
  const part = h('div', { class: 'part' });
  const belongs = () => {
    const list = store.entries(), sel = (label, first, options, key) => [h('label', { for: 'part-of' }, label), h('select', { id: 'part-of', onchange: (ev) => { if (ev.target.value) e[key] = ev.target.value; else delete e[key]; if (key === 'trip') delete e.at; words2(); touch(); } }, h('option', { value: '' }, first), options.map((o) => h('option', { value: o.id, selected: o.id === e[key] }, '\u00a0'.repeat((o.in || 0) * 3) + nameOf(o.e || o))))];
    if (e.section === 'travel' && !momentsOf(list, id).length && !e.places) {
      const t = tripsOf(list).filter((x) => x.id !== id).sort(newest), spots = allPlaces(store.entry(e.trip)), own = !!e.place;
      return [...(t.length ? sel('Part of', 'A trip of its own', t, 'trip') : []), ...(spots.length ? [h('label', { for: 'at-place' }, 'At'), h('select', { id: 'at-place', onchange: (ev) => { if (ev.target.value) e.at = ev.target.value; else delete e.at; words2(); touch(); } }, h('option', { value: '' }, 'No place in particular'), store.entry(e.trip).places.flatMap((p) => [[p, 0], ...(p.spots || []).map((s) => [s, 1])]).map(([p, n]) => h('option', { value: p.key, selected: p.key === e.at }, '\u00a0'.repeat(n * 3) + p.name)))] : []), ...(e.at && !own ? [h('button', { type: 'button', class: 'join', onclick: () => { where.hidden = false; where.querySelector('input').focus(); } }, 'Pin the exact spot')] : [])];
    }
    if (e.section === 'rabbit') { const under = new Set([id, ...(kept ? below(list, kept).map((x) => x.id) : [])]), t = warren(list).roots.flatMap((r) => r.order).filter((r) => !under.has(r.e.id)).map((r) => ({ id: r.e.id, e: r.e, in: r.depth })); return t.length ? sel('Down from', 'Nothing, this opens a new hole', t, 'up') : []; }
    return [];
  };
  const finish = async () => {
    takeTags(); await adding; e.title = e.title.trim(); e.body = e.body.replace(/\s+$/, '');
    if (e.section !== 'travel') delete e.trip; if (!e.trip) delete e.at; if (e.section !== 'rabbit') delete e.up;
    if (!written(e) && !e.place) { said(note, { code: 1, message: 'There is nothing here to save yet.' }); return; }
    done = true; clearTimeout(timer);
    try {
      const was = store.entry(id), moved = was ? renamed(store.entries(), id, nameOf(was), nameOf(e)) : []; for (const o of moved) await store.save(o, { quiet: true });
      if (was?.when && (was.when !== e.when || was.date !== e.date)) for (const o of store.entries().filter((x) => x.when === was.when && (x.trip === id || allPlaces(was).some((p) => p.photos?.includes(x.id))))) await store.save({ ...o, date: e.date, when: e.when }, { quiet: true });     // "sometime in 2014" follows the trip
      await store.save({ ...e, share: was?.share }); location.replace(e.section === 'rabbit' ? `${P}/hole/${id}` : `${P}/e/${!was && e.trip ? e.trip + (e.at ? '/' + e.at : '') : id}`); } catch (x) { done = false; said(note, x.name === 'QuotaExceededError' ? { code: 1, message: 'This device is out of storage for the site.' } : x); }
  };
  const keys = (ev) => { if ((ev.ctrlKey || ev.metaKey) && (ev.key === 's' || ev.key === 'Enter')) { ev.preventDefault(); finish(); } };
  const s = sectionOf(e.section);
  return { group: 'sec:' + s.id, level: 2, still: true, scene: e.section === 'travel' ? world() : e.section === 'rabbit' ? tunnel(e) : e.section === 'photos' ? sectionScene('photos') : lookOf(e), dim: 0.3, title: kept ? 'Edit' : 'Write',
    show() {
      ui.setGalaxies(null); steps(['personal', P], [s.name.toLowerCase(), `${P}/${s.id}`], [kept ? 'edit' : 'new']);
      const sure = h('span');
      ui.foot(h('div', { class: 'bar' }, h('button', { onclick: () => sure.replaceChildren(h('button', { class: 'bad', onclick: async () => { done = true; clearTimeout(timer); await store.dropDraft(id); location.replace(kept ? `${P}/e/${id}` : `${P}/${s.id}`); } }, kept ? 'Yes, undo my changes' : 'Yes, throw it away')) }, 'Discard'), sure, h('button', { class: 'write', onclick: finish }, 'Save')));
      fill('page edit', title, body, hints, e.section !== 'photos' && h('div', { class: 'files-row' }, h('button', { type: 'button', onclick: () => choose('photos') }, 'Photos'), h('button', { type: 'button', onclick: () => choose('') }, 'Connect'), h('label', { for: 'pick', tabindex: '-1' }, 'Music or video'), pickFile, busy), files, joined, note,
        h('details', { class: 'facts', open: ['travel', 'photos'].includes(e.section) }, gist, part, where, h('div', { class: 'meta' }, e.section !== 'chess' && e.section !== 'photos' && [h('label', { for: 'kind' }, 'Section'), kinds], h('label', { for: 'tags' }, 'Tags'), h('div', {}, tagRow, tagBox), e.section === 'photos' && [h('label', { for: 'in-albums' }, 'Albums'), albumBox, h('datalist', { id: 'my-albums' }, albumsOf(store.entries()).map((a) => h('option', { value: a.name })))], h('label', { for: 'date' }, 'Date'), date)), h('datalist', { id: 'known' }, tagCounts(store.entries()).slice(0, 100).map(([t]) => h('option', { value: t }))),
        h('p', { class: 'small' }, 'Type [[ to link something you wrote.'));
      sum(); words2(); paintTags(); paintFiles(); paintLinks(); grow(); if (e.section === 'travel') lightUp();
      document.addEventListener('visibilitychange', onHide); document.addEventListener('paste', paste); document.addEventListener('dragover', drop); document.addEventListener('drop', drop); document.addEventListener('keydown', keys);
      if (e.section === 'photos' && !written(e)) title.placeholder = 'Title, if it has one';
    },
    leave() { takeTags(); keep(); sky.pulse(0); document.removeEventListener('visibilitychange', onHide); document.removeEventListener('paste', paste); document.removeEventListener('dragover', drop); document.removeEventListener('drop', drop); document.removeEventListener('keydown', keys); if (!done && !written(e) && !kept && !e.place && !location.hash.includes('/globe/pin/')) store.dropDraft(id); } };
}
function placePicker(e, touch) {
  const name = h('input', { id: 'place', autocomplete: 'off', autocapitalize: 'words', spellcheck: false, role: 'combobox', 'aria-expanded': 'false', 'aria-controls': 'places', 'aria-autocomplete': 'list', value: e.place?.name || '', placeholder: 'City or spot' });
  const dream = h('input', { type: 'checkbox', checked: !!e.place?.dream }), list = h('ul', { id: 'places', role: 'listbox', 'aria-label': 'Places', hidden: true }), under = h('p', { class: 'small', role: 'status' });
  // A pin that came from the list goes away when the name changes. One placed on the map stays.
  let found = [], at = -1, book = null, trouble = false, placed = Number.isFinite(e.place?.lat) && (!e.place.in || !!e.place.exact);
  const set = (p) => {
    const { lat, lon, in: where, exact } = { ...e.place, ...p }; const next = { name: name.value.trim() };
    if (Number.isFinite(lat)) Object.assign(next, { lat, lon }); if (where) next.in = where; if (exact) next.exact = true; if (dream.checked) next.dream = true;
    e.place = next.name || Number.isFinite(lat) ? next : undefined; touch(); tell();
  };
  const tell = () => { under.textContent = e.place?.in ? `Pinned in ${e.place.in}.` : Number.isFinite(e.place?.lat) ? 'Pinned.' : trouble ? 'The city list did not load. You can pick the spot on the globe.' : 'Pick from the list as you type, or find the exact spot on the globe.'; };
  const shut = () => { list.hidden = true; at = -1; name.setAttribute('aria-expanded', 'false'); name.removeAttribute('aria-activedescendant'); };
  const choose = (c) => { name.value = c.name; placed = false; shut(); set({ lat: c.lat, lon: c.lon, in: c.in, exact: undefined }); if (!c.in) placed = true; };
  const mark = (n) => { at = n; [...list.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === at))); name.setAttribute('aria-activedescendant', 'place-' + at); list.children[at].scrollIntoView({ block: 'nearest' }); };
  const offer = () => {
    found = [...cities.spots(name.value), ...(book?.find(name.value) || [])].slice(0, 8); at = -1;
    list.replaceChildren(...found.map((c, i) => h('li', { id: 'place-' + i, role: 'option', 'aria-selected': 'false', onpointerdown: (ev) => ev.preventDefault(), onclick: () => choose(c) }, h('b', {}, c.name), c.where && h('span', {}, c.where))));
    list.hidden = !found.length; name.setAttribute('aria-expanded', String(!!found.length)); name.removeAttribute('aria-activedescendant');
  };
  const ready2 = () => { if (!book) cities.load().then((b) => { book = b; trouble = false; if (document.activeElement === name && name.value.trim() && !Number.isFinite(e.place?.lat)) offer(); tell(); }, () => { trouble = true; tell(); }); };
  name.addEventListener('focus', ready2);
  name.addEventListener('input', () => { if (!name.value.trim()) placed = false; set(placed ? {} : { lat: undefined, lon: undefined, in: undefined, exact: undefined }); offer(); });
  name.addEventListener('keydown', (ev) => {
    if (list.hidden) return;
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); mark((at + (ev.key === 'ArrowDown' ? 1 : at < 0 ? 0 : -1) + found.length) % found.length); }
    else if (ev.key === 'Enter' && !ev.ctrlKey && !ev.metaKey) { ev.preventDefault(); choose(found[Math.max(0, at)]); }
    else if (ev.key === 'Escape') { ev.stopPropagation(); shut(); }
  });
  name.addEventListener('blur', () => {       // typed in full but never picked: take the biggest place with that name
    const same = (c) => cities.flat(c.name).trim() === cities.flat(name.value).trim(), c = !Number.isFinite(e.place?.lat) && found.find(same);
    if (c) choose(c); else setTimeout(shut, 150);
  });
  dream.addEventListener('change', () => set({}));
  tell(); if (e.section === 'travel') ready2();
  return h('div', { class: 'where' }, h('label', { for: 'place' }, 'Place'), h('div', { class: 'combo' }, name, list), under, h('label', { class: 'check' }, dream, "I haven't been yet, I dream of it"), h('a', { class: 'plain2', href: `${P}/globe/pin/${e.id}`, onclick: (ev) => { ev.preventDefault(); location.replace(ev.currentTarget.href); } }, 'Find it on the globe'));
}

/* ---------- constellation: everything as stars, tied together by tags and links ---------- */

function starsPage() {
  let stop = () => {};
  return { group: 'personal', level: 1, still: true, scene: eye(), dim: 0.1, title: 'Constellation', show() {
    ui.setGalaxies(null); steps(['personal', P], ['constellation']); bar('stars');
    const list = store.entries();
    if (!list.length) return fill('page', h('div', { class: 'sky' }), h('p', { class: 'none' }, 'Your first entry will be the first star. ', h('a', { href: P + '/new/journal' }, 'Write it')));
    const c = h('canvas', { class: 'stars', tabindex: '0', role: 'img', 'aria-label': `${list.length} entries joined by their tags and links. Search lists the same entries.` }); fill('whole', c);
    stop = constellation(c, list);
  }, leave() { stop(); } };
}
function constellation(c, list) {
  const g = c.getContext('2d'), nodes = [], ties = [], by = new Map(); let seed = 1; const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const add = (k, o) => { if (!by.has(k)) { const a = rand() * 6.28, r = 60 + rand() * 260, n = { x: Math.cos(a) * r, y: Math.sin(a) * r, vx: 0, vy: 0, n: 0, ...o }; by.set(k, n); nodes.push(n); } return by.get(k); };
  const tie = (a, b, l) => { ties.push([a, b, l]); a.n++; b.n++; };
  for (const e of list) { const m = mark(e); add(e.id, { e, name: nameOf(e), path: new Path2D(m.path), color: sectionOf(e.section).color }); }
  for (const e of list) { for (const t of tagsOf(e)) tie(by.get(e.id), add('#' + t, { tag: t, name: '#' + t }), 70); for (const l of linksOf(e)) { const o = findByName(list, l); if (o && o !== e) tie(by.get(e.id), by.get(o.id), 90); } for (const id of new Set([...(e.links || []), e.trip, e.up])) if (by.get(id)?.e && id !== e.id) tie(by.get(e.id), by.get(id), 80); }
  let heat = 1, frame, zoom = 1, ox = 0, oy = 0, hot = null, w, H, moved = 0; const ptr = new Map();
  const step = () => {
    for (let i = 0; i < nodes.length; i++) { const a = nodes[i]; a.vx -= a.x * 0.0028 * heat; a.vy -= a.y * 0.0036 * heat; for (let j = i + 1; j < nodes.length; j++) { const b = nodes[j], dx = a.x - b.x || 0.1, dy = a.y - b.y || 0.1, d = dx * dx + dy * dy + 60, f = Math.min(6, 1500 / d) * heat / Math.sqrt(d); a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f; } }
    for (const [a, b, l] of ties) { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - l) / d * 0.03 * heat; a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f; }
    for (const n of nodes) { n.x += n.vx; n.y += n.vy; n.vx *= 0.82; n.vy *= 0.82; } heat *= 0.988;
  };
  const size = () => { w = c.clientWidth; H = c.clientHeight; const d = Math.min(2, devicePixelRatio || 1); c.width = w * d; c.height = H * d; kick(); };
  const at = (x, y) => nodes.map((n) => [Math.hypot(n.x * zoom + w / 2 + ox - x, n.y * zoom + H / 2 + oy - y), n]).sort((a, b) => a[0] - b[0]).find((x2) => x2[0] < 26)?.[1];
  const draw = () => {
    const d = c.width / w; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, H); const X = (n) => n.x * zoom + w / 2 + ox, Y = (n) => n.y * zoom + H / 2 + oy;
    for (const [a, b] of ties) { const on = a === hot || b === hot; g.strokeStyle = on ? '#fff' : (a.color || b.color); g.globalAlpha = on ? 0.8 : 0.28; g.beginPath(); g.moveTo(X(a), Y(a)); g.lineTo(X(b), Y(b)); g.stroke(); }
    g.globalAlpha = 1; g.textAlign = 'center'; g.font = '13px system-ui, sans-serif';
    for (const n of nodes) {
      const x = X(n), y = Y(n);
      if (n.e) { const k = (0.55 + Math.min(0.5, n.n * 0.06)) * Math.min(1.4, Math.max(0.7, zoom)); g.save(); g.translate(x, y); g.scale(k, k); g.shadowColor = n.color; g.shadowBlur = 14; g.strokeStyle = n.color; g.lineWidth = 1.6 / k; g.stroke(n.path); g.restore(); } else { g.fillStyle = '#cbc8d6'; g.beginPath(); g.arc(x, y, 2 + Math.min(4, n.n * 0.5), 0, 7); g.fill(); }
      if (n === hot || nodes.length < 45 || n.n > 5 || zoom > 1.5) { const t = n.name.length > 28 && n !== hot ? n.name.slice(0, 26) + '…' : n.name; g.lineWidth = 4; g.strokeStyle = '#020104'; g.strokeText(t, x, y + (n.e ? 27 : 18)); g.fillStyle = n === hot ? '#fff' : n.e ? '#dcd9e6' : '#a9a6b4'; g.fillText(t, x, y + (n.e ? 27 : 18)); }
    }
  };
  const loop = () => { frame = 0; if (heat > 0.02) { step(); } draw(); if (heat > 0.02) frame = requestAnimationFrame(loop); };
  const kick = () => { if (!frame) frame = requestAnimationFrame(loop); };
  if (calm.matches) { for (let i = 0; i < 300; i++) step(); heat = 0; }
  const spread = () => { const p = [...ptr.values()]; return Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]); };
  const scale = (k, x, y) => { const z = Math.min(4, Math.max(0.3, zoom * k)); k = z / zoom; ox = x - w / 2 - (x - w / 2 - ox) * k; oy = y - H / 2 - (y - H / 2 - oy) * k; zoom = z; kick(); };
  const pos = (ev) => { const b = c.getBoundingClientRect(); return [ev.clientX - b.left, ev.clientY - b.top]; };
  c.onpointerdown = (ev) => { c.setPointerCapture(ev.pointerId); ptr.set(ev.pointerId, pos(ev)); moved = 0; };
  c.onpointermove = (ev) => { const p = pos(ev), last = ptr.get(ev.pointerId); if (!last) { const n = at(...p); if (n !== hot) { hot = n; c.style.cursor = n ? 'pointer' : 'grab'; kick(); } return; } if (ptr.size === 2) { const d = spread(); ptr.set(ev.pointerId, p); scale(spread() / (d || 1), ...p); moved = 99; } else { ox += p[0] - last[0]; oy += p[1] - last[1]; moved += Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]); ptr.set(ev.pointerId, p); kick(); } };
  c.onpointerup = (ev) => { const p = pos(ev); ptr.delete(ev.pointerId); if (moved < 9) { const n = at(...p); if (n) location.hash = n.e ? `${P}/e/${n.e.id}` : `${P}/search/${encodeURIComponent('#' + n.tag)}`; } };
  c.onpointercancel = (ev) => ptr.delete(ev.pointerId);
  c.addEventListener('wheel', (ev) => { ev.preventDefault(); scale(Math.exp(-ev.deltaY * 0.0015), ...pos(ev)); }, { passive: false });
  addEventListener('resize', size); size(); zoom = Math.min(1.7, Math.max(0.8, Math.min(w, H) / 480));
  return () => { cancelAnimationFrame(frame); removeEventListener('resize', size); };
}

/* ---------- settings ---------- */

// Opens like an app, with no browser around it. Apple keeps an icon's storage apart from Safari's, so there the icon has to carry the key.
const app = () => matchMedia('(display-mode: standalone)').matches || !!navigator.standalone;
let offered = null; addEventListener('beforeinstallprompt', (ev) => { ev.preventDefault(); offered = ev; });
function homeScreen() {
  if (app()) return [h('p', {}, 'You are in it.')];
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), say = h('p', { role: 'status', class: 'small' });
  if (apple) return [h('p', {}, 'Press Get it ready, then Share, then Add to Home Screen. Open the icon and type your passphrase once more.'), h('button', { onclick: async () => { location.hash = `#/pair/${await store.pairCode()}/add`; } }, 'Get it ready'), h('p', { class: 'small' }, 'That icon carries your locked key. It still needs your passphrase, but do not share its address.')];
  return [h('p', {}, 'Full screen, with its own icon, and it opens with no connection.'), h('button', { onclick: async () => { if (!offered) { say.textContent = 'In your browser menu, choose Add to Home screen or Install.'; return; } await offered.prompt(); offered = null; } }, 'Add to home screen'), say];
}
function settingsPage() {
  let off;
  return { group: 'personal', level: 1, still: true, scene: eye(), dim: 0.22, title: 'Settings', async show() {
    ui.setGalaxies(null); steps(['personal', P], ['settings']); bar('settings');
    const state = h('p', { role: 'status' }), phone = h('div'), sure = h('span');
    const draw = () => { const s = store.status, n = store.waiting(); state.className = s.state === 'trouble' ? 'bad' : ''; state.textContent = s.state === 'trouble' || s.state === 'offline' ? s.text + (n ? ` ${n} waiting to upload.` : '') : s.state === 'busy' ? s.text + '…' : n ? `${n} waiting to upload.` : 'Everything is saved to your private repo.'; };
    const show = async () => {
      const link = `${location.origin}/#/pair/${await store.pairCode()}`, { qr } = await import('./qr.js'), m = qr(link), n = m.length + 8, c = h('canvas', { width: String(n * 6), height: String(n * 6), class: 'qr', role: 'img', 'aria-label': 'Code to scan with your phone' }), g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, n * 6, n * 6); g.fillStyle = '#000'; m.forEach((r, y) => r.forEach((v, x) => { if (v) g.fillRect((x + 4) * 6, (y + 4) * 6, 6, 6); }));
      phone.replaceChildren(h('p', {}, 'Scan this with your phone camera, then type the same passphrase there.'), c, h('p', { class: 'small' }, 'Show it to nobody else. It still needs your passphrase, but treat it like a key.'), h('button', { onclick: async (ev) => { const b = ev.target; try { await navigator.clipboard.writeText(link); b.textContent = 'Copied'; } catch { b.textContent = 'Could not copy'; } } }, 'Copy it as a link'));
    };
    fill('page settings', h('h2', {}, 'Settings'), state, h('h3', {}, 'Your phone'), phone, h('h3', {}, 'On your home screen'), ...homeScreen(), h('h3', {}, 'This device'),
      h('div', { class: 'acts' }, h('div', {}, h('button', { onclick: async () => { await store.lock(); location.replace(P); go(); } }, 'Lock now'), h('button', { onclick: () => store.sync() }, 'Check for changes'),
        h('button', { onclick: () => sure.replaceChildren(h('button', { class: 'bad', onclick: async () => { await store.forget(); for (const w of await navigator.serviceWorker?.getRegistrations() || []) await w.unregister(); for (const k of await window.caches?.keys() || []) if (k.startsWith('lucashole')) await caches.delete(k); location.replace(P); go(); } }, store.waiting() ? `Yes, and lose ${store.waiting()} not uploaded yet` : 'Yes, remove it')) }, 'Remove everything from this device'), sure)),
      h('h3', {}, 'Your files'), h('p', {}, h('a', { href: `https://github.com/${store.REPO.owner}/${store.REPO.name}`, target: '_blank', rel: 'noopener noreferrer' }, 'Open the repo on GitHub'), '. Every entry is a plain Markdown file, so you can take it all with you or open it in Obsidian.'));
    phone.append(h('button', { class: 'go', onclick: show }, 'Add my phone')); draw(); off = store.onChange(draw);
  }, leave() { off?.(); } };
}
