// The private part, as pages. Nothing in this file is private: what you write lives in store.js's repo, not here.
import { sky } from '../sky.js';
import { h, ui, go } from '../universe.js';
import * as store from './store.js';
import { SECTIONS, sectionOf, blank, tagsOf, nameOf, linksOf, findByName, backlinks, newest, search, tagCounts, isVerse, blocks, plain, cleanTag, fold, today, isId } from './text.js';
import { sectionScene, eye, lookOf, mark } from './looks.js';
import * as cities from './cities.js';

const room = document.getElementById('room');
const P = '#/personal';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const fill = (cls, ...kids) => { room.className = cls; room.replaceChildren(...kids.flat(9).filter(Boolean)); };
const day = (d, long) => new Date(d + 'T12:00').toLocaleDateString('en-US', long ? { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' } : { month: 'short', day: 'numeric', ...(d.slice(0, 4) === today().slice(0, 4) ? {} : { year: 'numeric' }) });
const svg = (tag, props, ...kids) => { const el = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(props)) el.setAttribute(k, v); el.append(...kids); return el; };
const sigil = (e) => { const m = mark(e); return svg('svg', { viewBox: '-17 -17 34 34', class: 'sigil', 'aria-hidden': 'true' }, svg('path', { d: m.path, fill: 'none', stroke: m.color, 'stroke-width': 1.3 }), svg('path', { d: m.path, fill: 'none', stroke: m.color2, 'stroke-width': 1.3, transform: 'scale(.52) rotate(24)' })); };
const said = (el, e) => { el.textContent = e.code ? e.message : 'Something went wrong. Try again.'; el.hidden = false; if (!e.code) console.error(e); };

/* ---------- which page ---------- */

export async function plan([top, a, b]) {
  if (top === 's') return sharedPage(a, b);
  let open = false, trouble = null;
  try { open = await store.resume(); } catch (e) { trouble = e; }
  if (top === 'pair') return gate({ code: a, group: 'personal' });
  if (!open) return gate({ trouble, vault: !trouble && await store.hasVault().catch((e) => { trouble = e; return false; }), deep: !!a });
  ready();
  if (!a) return hub();
  if (a === 'search') return searchPage(b ? decodeURIComponent(b) : '');
  if (a === 'stars') return starsPage();
  if (a === 'settings') return settingsPage();
  if (a === 'new') { const e = blank(b); await store.keepDraft(e); return { redirect: `${P}/edit/${e.id}` }; }
  if (a === 'edit') return editPage(b);
  if (a === 'e') return entryPage(b);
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
    if (!await caches.match(cities.FILE)) await (await fetch(cities.FILE)).arrayBuffer();     // passing through sw.js is what keeps it
  } catch (e) { console.warn('No offline copy yet:', e.message); }
}
const steps = (...x) => ui.trail(['lucashole', '#/'], ...x);

/* ---------- bar at the bottom ---------- */

const statusEl = h('a', { class: 'status', href: P + '/settings', role: 'status' });
function paintBar() {
  const s = store.status;
  statusEl.textContent = { busy: s.text + '…', saved: '', offline: 'Offline, kept here', trouble: 'Not saved to GitHub yet' }[s.state] || '';
  statusEl.classList.toggle('bad', s.state === 'trouble');
}
function bar(at, section = 'journal') {
  paintBar();
  const link = (id, name) => h('a', { href: `${P}/${id}`, 'aria-current': at === id ? 'page' : undefined }, name);
  ui.foot(h('nav', { class: 'bar', 'aria-label': 'Personal' }, link('search', 'Search'), h('a', { class: 'write', href: `${P}/new/${section === 'photos' ? 'photos' : section}` }, section === 'photos' ? 'Add photos' : section === 'palabras' ? 'Add a word' : 'Write'), link('stars', 'Constellation')), statusEl);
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
    const words = inSection('palabras').filter((e) => e.title), w = words[Math.floor(Date.now() / 3600000) % (words.length || 1)], drafts = store.allDrafts().filter(written);
    fill('hub', drafts.length > 0 && h('p', {}, 'Unfinished: ', drafts.slice(-2).map((d, i) => [i > 0 && ', ', h('a', { href: `${P}/edit/${d.id}` }, nameOf(d))])), w && h('p', {}, h('a', { class: 'word', href: `${P}/e/${w.id}`, lang: 'es' }, w.title)));
  };
  return { group: 'personal', level: 1, scene: eye(), title: 'Personal', tap: () => { location.hash = `${P}/new/journal`; }, show() { steps(['personal'], ['settings', P + '/settings']); bar(); draw(); off = store.onChange(draw); }, leave() { off?.(); } };
}
const written = (d) => d.title.trim() || d.body.trim() || d.media.length;

/* ---------- lists ---------- */

const tagLink = (t, n) => h('a', { class: 'tag', href: `${P}/search/${encodeURIComponent('#' + t)}` }, '#' + t, n > 1 && h('small', {}, n));
function thumb(f, e) {
  const img = h('img', { alt: f.name?.replace(/\.\w+$/, '') || '', loading: 'lazy', draggable: false });
  store.mediaUrl(f.thumb || f.file, f.type).then((u) => { img.src = u; }, () => { img.replaceWith(h('span', { class: 'lost' }, 'Not loaded')); });
  return e ? h('a', { href: `${P}/e/${e.id}`, title: nameOf(e) }, img) : img;
}
function row(e) {
  const pic = e.media.find((f) => f.thumb), text = plain(e.body).split('\n').filter((l) => l.trim()), lead = (e.title.trim() ? text : text.slice(1)).join(' ').slice(0, 150);
  return h('li', {}, h('a', { class: 'row', href: `${P}/e/${e.id}` }, pic ? h('span', { class: 'pic' }, thumb(pic)) : sigil(e), h('span', { class: 'what' }, h('b', { lang: e.section === 'palabras' ? 'es' : undefined }, nameOf(e)), lead && h('span', {}, lead), h('small', {}, [day(e.date), e.place?.name !== nameOf(e) && e.place?.name, tagsOf(e).slice(0, 4).map((t) => '#' + t).join(' '), store.isWaiting(e.id) && 'not uploaded yet'].filter(Boolean).join(' · ')))));
}
const rows = (list) => h('ol', { class: 'rows' }, list.map(row));
// The shape fades back as you scroll into the words.
function fading(top, bottom) { const f = () => sky.dim(top + (bottom - top) * Math.min(1, room.scrollTop / (innerHeight * 0.35))); room.onscroll = f; f(); }
const unfade = () => { room.onscroll = null; };

function sectionPage(id) {
  const s = sectionOf(id); let off, pick = '';
  const pinsNow = () => store.entries().filter((e) => e.place && Number.isFinite(e.place.lat)).sort(newest).map((e) => e.place);
  const draw = () => {
    const all = inSection(id), tags = tagCounts(all).slice(0, 14), list = pick ? all.filter((e) => tagsOf(e).includes(pick)) : all;
    const chips = tags.length > 1 && h('div', { class: 'tags' }, tags.map(([t, n]) => h('button', { class: 'tag', 'aria-pressed': String(t === pick), onclick: () => { pick = t === pick ? '' : t; draw(); } }, '#' + t, n > 1 && h('small', {}, n))));
    let body;
    if (!all.length) body = h('p', { class: 'none' }, store.status.state === 'busy' ? 'Looking…' : ['Nothing here yet. ', h('a', { href: `${P}/new/${id}` }, { photos: 'Add your first photos', palabras: 'Add your first word', travel: 'Pin your first place' }[id] || 'Write the first one')]);
    else if (id === 'photos') body = h('div', { class: 'grid' }, list.flatMap((e) => e.media.filter((f) => f.thumb).map((f) => thumb(f, e))));
    else if (id === 'palabras') body = h('dl', { class: 'words' }, list.map((e) => h('div', {}, h('dt', { lang: 'es' }, h('a', { href: `${P}/e/${e.id}` }, nameOf(e))), h('dd', {}, plain(e.body).split('\n')[0]))));
    else if (id === 'journal') { const months = new Map(); for (const e of list) { const m = new Date(e.date + 'T12:00').toLocaleDateString('en-US', { month: 'long', year: 'numeric' }); months.set(m, [...(months.get(m) || []), e]); } body = [...months].map(([m, l]) => h('section', {}, h('h3', {}, m), rows(l))); }
    else body = rows(list);
    fill('page list', h('div', { class: 'sky' }), h('h2', { style: `--c:${s.color}` }, s.name), h('p', { class: 'about' }, s.about), chips, body,
      id === 'travel' && h('p', { class: 'small credit' }, 'City list from ', h('a', { href: 'https://www.geonames.org/', target: '_blank', rel: 'noopener noreferrer' }, 'GeoNames'), ', ', h('a', { href: 'https://creativecommons.org/licenses/by/4.0/', target: '_blank', rel: 'noopener noreferrer' }, 'CC BY 4.0'), ', repacked to fit here.'));
    if (id === 'travel') sky.pins(pinsNow());
  };
  return { group: 'sec:' + id, level: 2, scene: sectionScene(id), title: s.name, pins: id === 'travel' ? pinsNow() : [],
    show() { ui.setGalaxies(null); steps(['personal', P], [s.name.toLowerCase()]); bar('', id); draw(); fading(0.7, 0.2); off = store.onChange(draw); if (id === 'travel') { const p = pinsNow()[0]; if (p) sky.face(p.lat, p.lon); } }, leave() { off?.(); unfade(); } };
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

function words(parts, { links = true } = {}) {
  return parts.map((p) => {
    if (typeof p === 'string') return p;
    if (p.t === 'b') return h('strong', {}, words(p.kids, { links })); if (p.t === 'i') return h('em', {}, words(p.kids, { links })); if (p.t === 'code') return h('code', {}, p.text);
    if (p.t === 'a') return h('a', { href: p.href, target: '_blank', rel: 'noopener noreferrer' }, p.text);
    if (!links) return p.t === 'tag' ? '' : p.text;
    if (p.t === 'tag') return tagLink(p.text);
    const to = findByName(store.entries(), p.text);
    return to ? h('a', { class: 'wiki', href: `${P}/e/${to.id}` }, p.text) : h('a', { class: 'wiki missing', href: '#', title: 'Not written yet. Press to start it.', onclick: async (ev) => { ev.preventDefault(); const e = { ...blank('rabbit'), title: p.text }; await store.keepDraft(e); location.hash = `${P}/edit/${e.id}`; } }, p.text);
  });
}
function prose(text, opts) {
  let n = 0; const line = (l) => h('span', { class: 'line', style: `--n:${Math.min(n++, 40)}` }, words(l, opts));
  return blocks(text).map((b) => b.t === 'hr' ? h('hr') : b.t === 'h' ? h('h3', {}, line(b.lines[0])) : b.t === 'list' ? h('ul', {}, b.lines.map((l) => h('li', {}, line(l)))) : h(b.t === 'quote' ? 'blockquote' : 'p', {}, b.lines.map((l, i) => [i > 0 && h('br'), line(l)])));
}
// Music moves the shape.
let ear = null;
function listen(el) {
  el.addEventListener('play', () => {
    try {
      ear ||= new AudioContext(); ear.resume();
      if (!el.tap) { const src = ear.createMediaElementSource(el); el.tap = ear.createAnalyser(); el.tap.fftSize = 256; el.tap.smoothingTimeConstant = 0.6; src.connect(el.tap); el.tap.connect(ear.destination); }
      const bins = new Uint8Array(el.tap.frequencyBinCount);
      const beat = () => { if (el.paused || !el.isConnected) { if (!el.isConnected) el.pause(); sky.pulse(0); return; } el.tap.getByteFrequencyData(bins); let s = 0; for (let i = 1; i < 14; i++) s += bins[i]; sky.pulse(Math.min(1.6, (s / 13 / 255) ** 2 * 2)); requestAnimationFrame(beat); };
      beat();
    } catch { /* it still plays */ }
  });
  return el;
}
function attached(list, url) {
  return list.map((f) => {
    const kind = f.type.split('/')[0];
    const el = kind === 'image' ? h('img', { alt: f.name?.replace(/\.\w+$/, '') || '', width: f.w ? String(f.w) : undefined, height: f.h ? String(f.h) : undefined }) : kind === 'video' ? h('video', { controls: true, playsinline: 'true', preload: 'metadata' }) : listen(h('audio', { controls: true, 'aria-label': f.name || 'Recording' }));
    const box = h('figure', { class: kind }, el, kind === 'audio' && f.name && h('figcaption', {}, f.name.replace(/\.\w+$/, '')));
    Promise.resolve(url(f)).then((u) => { el.src = u; }, () => box.replaceChildren(h('p', { class: 'bad' }, `${f.name || 'This file'} could not be loaded. It may need a connection.`)));
    return box;
  });
}
function article(e, { shared = false, url }) {
  const head = e.title.trim() || (e.place?.name ?? '');
  return h('article', { class: isVerse(e) ? 'verse' : e.section === 'palabras' ? 'palabra' : '' }, head && h('h2', { lang: e.section === 'palabras' ? 'es' : undefined }, head),
    h('p', { class: 'when' }, [day(e.date, true), e.place && (e.place.name !== head ? e.place.name + (e.place.in && e.place.in !== e.place.name ? ', ' + e.place.in : '') : e.place.in !== head && e.place.in), e.place?.dream && 'somewhere to go'].filter(Boolean).join(' · ')),
    e.media.length > 0 && h('div', { class: 'media' }, attached(e.media, url)), h('div', { class: 'prose' }, prose(e.body, { links: !shared })));
}

function entryPage(id) {
  const first = store.entry(id);
  let off, drawn;
  const draw = () => {
    const e = store.entry(id);
    if (!e) { if (drawn !== 0) { drawn = 0; fill('page', h('div', { class: 'sky' }), h('p', { class: 'none' }, store.status.state === 'busy' ? 'Looking…' : 'This one is not here. It may have been deleted.')); } return; }
    const same = JSON.stringify([e.title, e.body, e.tags, e.media, e.date, e.place, e.section]);   // sharing or a new look must not restart the page or the music
    if (drawn === same) return; drawn = same;
    const list = store.entries(), mine = tagsOf(e), from = backlinks(list, e), to = linksOf(e).map((n) => findByName(list, n)).filter(Boolean);
    const near = list.filter((o) => o.id !== e.id && !from.includes(o) && !to.includes(o)).map((o) => [tagsOf(o).filter((t) => mine.includes(t)).length, o]).filter((x) => x[0]).sort((a, b) => b[0] - a[0]).slice(0, 4).map((x) => x[1]);
    fill('page read', h('div', { class: 'sky' }), article(e, { url: (f) => store.mediaUrl(f.file, f.type) }),
      mine.length > 0 && h('div', { class: 'tags' }, mine.map((t) => tagLink(t))),
      from.length > 0 && h('section', { class: 'near' }, h('h3', {}, 'Links here'), rows(from)), near.length > 0 && h('section', { class: 'near' }, h('h3', {}, 'Nearby'), rows(near)), actions(e));
  };
  const s = sectionOf(first?.section);
  return { group: 'sec:' + s.id, level: 2, still: true, scene: lookOf(first || { id }), title: first ? nameOf(first) : 'Not found',
    show() { ui.setGalaxies(null); steps(['personal', P], [s.name.toLowerCase(), `${P}/${s.id}`]); bar('', s.id); draw(); fading(0.5, 0.16); off = store.onChange(draw); }, leave() { off?.(); unfade(); } };
}
function actions(e) {
  const note = h('div', { class: 'note', role: 'status' }), say = (...x) => note.replaceChildren(...x.flat(9).filter(Boolean));
  const now = () => store.entry(e.id) || e;
  const shareBox = () => {
    const s = now().share;
    if (!s) { say(h('p', {}, 'Anyone with the link will see only this piece: its title, date, words, photos and music. Not your tags, places or anything else. You can stop sharing any time.'), h('button', { class: 'go', onclick: make }, 'Make a link')); return; }
    const link = store.shareLink(s), box = h('input', { readonly: true, value: link, 'aria-label': 'Link', onfocus: (ev) => ev.target.select() });
    say(h('p', {}, `Shared as it was on ${new Date(s.at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}.`), h('div', { class: 'inline' }, box, h('button', { class: 'go', onclick: async (ev) => { const b = ev.target; try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ url: link }); else { await navigator.clipboard.writeText(link); b.textContent = 'Copied'; } } catch (x) { if (x.name !== 'AbortError') box.select(); } } }, 'Copy')),
      h('button', { onclick: make }, 'Share the latest version'), h('button', { onclick: async () => { say(h('p', {}, 'Stopping…')); try { await store.unshare(now()); say(h('p', {}, 'The link no longer works.')); } catch (x) { fail(x); } } }, 'Stop sharing'));
  };
  const fail = (x) => { const p = h('p', { class: 'bad' }); said(p, x); say(p); };
  const make = async () => { say(h('p', {}, 'Making the link…')); try { await store.share(now()); shareBox(); } catch (x) { fail(x); } };
  return h('div', { class: 'acts' }, h('div', {}, h('a', { class: 'go', href: `${P}/edit/${e.id}` }, 'Edit'), h('button', { onclick: shareBox }, 'Share'),
    h('button', { onclick: async () => { const n = { ...now(), look: (now().look ?? 0) + 1 }; sky.morph(lookOf(n)); await store.save(n); } }, 'New look'),
    h('button', { onclick: () => say(h('p', {}, 'Delete this for good? ', now().share && 'Its share link will stop working too.'), h('button', { class: 'bad', onclick: async () => { try { await store.remove(e.id); location.replace(`${P}/${e.section}`); } catch (x) { fail(x); } } }, 'Delete it'), h('button', { onclick: () => say() }, 'Keep it')) }, 'Delete')), note);
}

function sharedPage(id, code) {
  return { group: 'shared', level: 1, scene: lookOf({ id: id || '' }), title: 'lucashole', async show() {
    ui.setGalaxies(null); ui.trail(); ui.foot(h('h1', {}, h('a', { href: '#/' }, 'lucashole'))); fill('page', h('div', { class: 'sky' }), h('p', { class: 'none' }, 'Opening…'));
    try {
      const e = await store.openShared(id || '', code || ''); if (!location.hash.includes(id)) return;
      const urls = new Map(e.media.map((f) => [f, store.blobUrl(f)]));
      sky.morph(lookOf(e)); if (e.title) document.title = `${e.title} · lucashole`;
      fill('page read', h('div', { class: 'sky' }), article({ ...e, tags: [], body: e.body.replace(/\[\[([^[\]\n]+)\]\]/g, '$1') }, { shared: true, url: (f) => urls.get(f) })); fading(0.5, 0.16);
    } catch (x) { const p = h('p', { class: 'none' }); said(p, x); fill('page', h('div', { class: 'sky' }), p); }
  }, leave: unfade };
}

/* ---------- writing ---------- */

function editPage(id) {
  const kept = store.entry(id), e = structuredClone(store.draft(id) || kept || null);
  if (!e || !isId(id)) return { redirect: P };
  e.tags ||= []; let timer, dirty = false, done = false;
  const keep = () => { clearTimeout(timer); if (dirty && !done) { dirty = false; return store.keepDraft(structuredClone(e)); } };
  const touch = () => { dirty = true; clearTimeout(timer); timer = setTimeout(keep, 500); };
  const onHide = () => { if (document.hidden) keep(); };
  const beat = () => { sky.pulse(0.55); clearTimeout(beat.t); beat.t = setTimeout(() => sky.pulse(0), 90); };
  const note = h('p', { class: 'bad', role: 'alert', hidden: true });

  const title = h('input', { class: 'title', value: e.title, 'aria-label': 'Title', autocomplete: 'off', enterkeyhint: 'next' });
  const body = h('textarea', { value: e.body, rows: '6', 'aria-label': 'Writing', autofocus: !['travel', 'palabras', 'photos'].includes(e.section) });
  const grow = () => { const y = room.scrollTop; body.style.height = 'auto'; body.style.height = body.scrollHeight + 4 + 'px'; room.scrollTop = y; };
  const hints = h('div', { class: 'hints', hidden: true });
  const wiki = () => {       // [[ offers things you already wrote
    const m = /\[\[([^[\]\n]{0,60})$/.exec(body.value.slice(0, body.selectionStart)); hints.hidden = !m; if (!m) return;
    const names = store.entries().filter((x) => x.id !== e.id).map(nameOf).filter((n) => !/[[\]]/.test(n) && fold(n).includes(fold(m[1]))).slice(0, 5);
    hints.replaceChildren(...(names.length ? names.map((n) => h('button', { type: 'button', onpointerdown: (ev) => ev.preventDefault(), onclick: () => { const at = body.selectionStart - m[1].length; body.setRangeText(n + ']]', at, body.selectionStart, 'end'); hints.hidden = true; e.body = body.value; touch(); body.focus(); } }, n)) : [h('span', {}, 'Close it with ]] to link something you have not written yet.')]));
  };
  title.addEventListener('input', () => { e.title = title.value; touch(); beat(); });
  title.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); body.focus(); } });
  body.addEventListener('input', () => { e.body = body.value; touch(); grow(); beat(); wiki(); }); body.addEventListener('click', wiki); body.addEventListener('blur', () => setTimeout(() => { hints.hidden = true; }, 200));

  const tagBox = h('input', { id: 'tags', list: 'known', autocomplete: 'off', placeholder: 'dreams, family', autocapitalize: 'none', enterkeyhint: 'done' }), tagRow = h('span', { class: 'tags' });
  const paintTags = () => tagRow.replaceChildren(...e.tags.map((t) => h('button', { type: 'button', class: 'tag', title: 'Remove ' + t, onclick: () => { e.tags = e.tags.filter((x) => x !== t); paintTags(); touch(); } }, '#' + t, h('small', { 'aria-hidden': 'true' }, '×'))));
  const takeTags = () => { const t = tagBox.value.split(/[,\n]+/).map(cleanTag).filter(Boolean); if (!t.length) return; e.tags = [...new Set([...e.tags, ...t])]; tagBox.value = ''; paintTags(); touch(); };
  tagBox.addEventListener('input', () => { if (tagBox.value.includes(',')) takeTags(); }); tagBox.addEventListener('change', takeTags); tagBox.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); takeTags(); } });

  const date = h('input', { type: 'date', id: 'date', value: e.date, onchange: () => { if (date.value) { e.date = date.value; touch(); } } });
  const where = placePicker(e, touch), files = h('div', { class: 'files' }), busy = h('span', { role: 'status' });
  const paintFiles = () => files.replaceChildren(...e.media.map((f) => h('div', {}, f.thumb ? thumb(f) : h('span', { class: 'name' }, f.name || f.type), h('button', { type: 'button', 'aria-label': `Remove ${f.name || 'file'}`, onclick: () => { e.media = e.media.filter((x) => x !== f); paintFiles(); touch(); } }, 'Remove'))));
  let adding = Promise.resolve();
  const add = (list) => { adding = adding.then(async () => { note.hidden = true; let n = 0; for (const f of list) { busy.textContent = `Adding ${++n} of ${list.length}…`; try { e.media = [...e.media, await store.addFile(f)]; paintFiles(); touch(); } catch (x) { said(note, x); } } busy.textContent = ''; }); return adding; };
  const pick = h('input', { type: 'file', multiple: true, accept: 'image/*,audio/*,video/*', id: 'pick', class: 'hide', onchange: () => { add([...pick.files]); pick.value = ''; } });
  const paste = (ev) => { const f = [...ev.clipboardData.files]; if (f.length) { ev.preventDefault(); add(f); } };
  const drop = (ev) => { if (!ev.dataTransfer?.types.includes('Files')) return; ev.preventDefault(); if (ev.type === 'drop') add([...ev.dataTransfer.files]); };

  const kinds = h('fieldset', { class: 'kinds' }, h('legend', { class: 'hide' }, 'Where it goes'), SECTIONS.map((s) => h('label', { style: `--c:${s.color}` }, h('input', { type: 'radio', name: 'kind', value: s.id, checked: s.id === e.section, onchange: () => { e.section = s.id; words2(); touch(); } }), h('span', {}, s.name))));
  const words2 = () => { const s = sectionOf(e.section); title.placeholder = s.title; body.placeholder = s.body; where.hidden = e.section !== 'travel' && !e.place; title.lang = e.section === 'palabras' ? 'es' : ''; };
  const finish = async () => {
    takeTags(); await adding; e.title = e.title.trim(); e.body = e.body.replace(/\s+$/, '');
    if (!written(e) && !e.place) { said(note, { code: 1, message: 'There is nothing here to save yet.' }); return; }
    done = true; clearTimeout(timer);
    try { await store.save({ ...e, share: store.entry(id)?.share }); location.replace(`${P}/e/${id}`); } catch (x) { done = false; said(note, x.name === 'QuotaExceededError' ? { code: 1, message: 'This device is out of storage for the site.' } : x); }
  };
  const keys = (ev) => { if ((ev.ctrlKey || ev.metaKey) && (ev.key === 's' || ev.key === 'Enter')) { ev.preventDefault(); finish(); } };
  const s = sectionOf(e.section);
  return { group: 'sec:' + s.id, level: 2, still: true, scene: lookOf(e), dim: 0.3, title: kept ? 'Edit' : 'Write',
    show() {
      ui.setGalaxies(null); steps(['personal', P], [s.name.toLowerCase(), `${P}/${s.id}`], [kept ? 'edit' : 'new']);
      const sure = h('span');
      ui.foot(h('div', { class: 'bar' }, h('button', { onclick: () => sure.replaceChildren(h('button', { class: 'bad', onclick: async () => { done = true; clearTimeout(timer); await store.dropDraft(id); location.replace(kept ? `${P}/e/${id}` : `${P}/${s.id}`); } }, kept ? 'Yes, undo my changes' : 'Yes, throw it away')) }, 'Discard'), sure, h('button', { class: 'write', onclick: finish }, 'Save')));
      fill('page edit', kinds, title, body, hints, h('div', { class: 'files-row' }, h('label', { class: 'go', for: 'pick', tabindex: '-1' }, 'Add photos, music or video'), pick, busy), files, note, where,
        h('div', { class: 'meta' }, h('label', { for: 'tags' }, 'Tags'), h('div', {}, tagRow, tagBox), h('label', { for: 'date' }, 'Date'), date), h('datalist', { id: 'known' }, tagCounts(store.entries()).slice(0, 100).map(([t]) => h('option', { value: t }))),
        h('p', { class: 'small' }, 'Drafts keep themselves on this device. Use #tags and [[links]] right in your writing, **bold**, *italic*, and # for a heading.'));
      words2(); paintTags(); paintFiles(); grow();
      document.addEventListener('visibilitychange', onHide); document.addEventListener('paste', paste); document.addEventListener('dragover', drop); document.addEventListener('drop', drop); document.addEventListener('keydown', keys);
      if (e.section === 'photos' && !written(e)) title.placeholder = 'Title, if it has one';
    },
    leave() { takeTags(); keep(); sky.pulse(0); document.removeEventListener('visibilitychange', onHide); document.removeEventListener('paste', paste); document.removeEventListener('dragover', drop); document.removeEventListener('drop', drop); document.removeEventListener('keydown', keys); if (!done && !written(e) && !kept && !e.place) store.dropDraft(id); } };
}
function placePicker(e, touch) {
  const name = h('input', { id: 'place', autocomplete: 'off', autocapitalize: 'words', spellcheck: false, role: 'combobox', 'aria-expanded': 'false', 'aria-controls': 'places', 'aria-autocomplete': 'list', value: e.place?.name || '', placeholder: 'City or spot' });
  const dream = h('input', { type: 'checkbox', checked: !!e.place?.dream }), list = h('ul', { id: 'places', role: 'listbox', 'aria-label': 'Places', hidden: true }), under = h('p', { class: 'small', role: 'status' });
  const map = h('canvas', { width: '720', height: '320', role: 'img', 'aria-label': 'World map. Press to place the pin.' });
  const paint = async () => {
    const { land, W, H } = await import('./land.js'), g = map.getContext('2d'), L = land(); g.clearRect(0, 0, 720, 320);
    g.fillStyle = '#35c99a'; for (let r = 15; r < H - 2; r++) for (let c = 0; c < W; c++) if (L[r * W + c]) g.fillRect(c * 4 + 1, (H - 3 - r) * 4.4 - 4, 2.4, 2.4);
    if (Number.isFinite(e.place?.lat)) { const x = (e.place.lon + 180) * 2, y = (H - 3 - (e.place.lat + 90) / 2) * 4.4; g.strokeStyle = g.fillStyle = e.place.dream ? '#b88cff' : '#ff4fa3'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.beginPath(); g.arc(x, y, 13, 0, 7); g.stroke(); }
  };
  // A pin that came from the list goes away when the name changes. One placed on the map stays.
  let found = [], at = -1, book = null, trouble = false, placed = Number.isFinite(e.place?.lat) && !e.place.in;
  const set = (p) => {
    const { lat, lon, in: where } = { ...e.place, ...p }; const next = { name: name.value.trim() };
    if (Number.isFinite(lat)) Object.assign(next, { lat, lon }); if (where) next.in = where; if (dream.checked) next.dream = true;
    e.place = next.name || Number.isFinite(lat) ? next : undefined; touch(); paint(); tell();
  };
  const tell = () => { under.textContent = e.place?.in ? `Pinned in ${e.place.in}.` : Number.isFinite(e.place?.lat) ? 'Pinned.' : trouble ? 'The city list did not load. Press the map to place the pin.' : 'Pick from the list as you type, or press the map for anywhere else.'; };
  const shut = () => { list.hidden = true; at = -1; name.setAttribute('aria-expanded', 'false'); name.removeAttribute('aria-activedescendant'); };
  const choose = (c) => { name.value = c.name; placed = false; shut(); set({ lat: c.lat, lon: c.lon, in: c.in }); if (!c.in) placed = true; };
  const mark = (n) => { at = n; [...list.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === at))); name.setAttribute('aria-activedescendant', 'place-' + at); list.children[at].scrollIntoView({ block: 'nearest' }); };
  const offer = () => {
    found = [...cities.spots(name.value), ...(book?.find(name.value) || [])].slice(0, 8); at = -1;
    list.replaceChildren(...found.map((c, i) => h('li', { id: 'place-' + i, role: 'option', 'aria-selected': 'false', onpointerdown: (ev) => ev.preventDefault(), onclick: () => choose(c) }, h('b', {}, c.name), c.where && h('span', {}, c.where))));
    list.hidden = !found.length; name.setAttribute('aria-expanded', String(!!found.length)); name.removeAttribute('aria-activedescendant');
  };
  const ready2 = () => { if (!book) cities.load().then((b) => { book = b; trouble = false; if (document.activeElement === name && name.value.trim() && !Number.isFinite(e.place?.lat)) offer(); tell(); }, () => { trouble = true; tell(); }); };
  name.addEventListener('focus', ready2);
  name.addEventListener('input', () => { if (!name.value.trim()) placed = false; set(placed ? {} : { lat: undefined, lon: undefined, in: undefined }); offer(); });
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
  map.addEventListener('click', (ev) => { const b = map.getBoundingClientRect(), x = (ev.clientX - b.left) / b.width * 720, y = (ev.clientY - b.top) / b.height * 320; placed = true; set({ lon: Math.round(x / 2 - 180), lat: Math.max(-85, Math.min(85, Math.round((87 - y / 4.4) * 2 - 90))), in: undefined }); });
  paint(); tell(); if (e.section === 'travel') ready2();
  return h('div', { class: 'where' }, h('label', { for: 'place' }, 'Place'), h('div', { class: 'combo' }, name, list), under, h('label', { class: 'check' }, dream, "I haven't been yet, I dream of it"), map);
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
  for (const e of list) { for (const t of tagsOf(e)) tie(by.get(e.id), add('#' + t, { tag: t, name: '#' + t }), 70); for (const l of linksOf(e)) { const o = findByName(list, l); if (o && o !== e) tie(by.get(e.id), by.get(o.id), 90); } }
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
    fill('page settings', h('h2', {}, 'Settings'), state, h('h3', {}, 'Your phone'), phone, h('h3', {}, 'This device'),
      h('div', { class: 'acts' }, h('div', {}, h('button', { onclick: async () => { await store.lock(); location.replace(P); go(); } }, 'Lock now'), h('button', { onclick: () => store.sync() }, 'Check for changes'),
        h('button', { onclick: () => sure.replaceChildren(h('button', { class: 'bad', onclick: async () => { await store.forget(); for (const w of await navigator.serviceWorker?.getRegistrations() || []) await w.unregister(); for (const k of await window.caches?.keys() || []) if (k.startsWith('lucashole')) await caches.delete(k); location.replace(P); go(); } }, store.waiting() ? `Yes, and lose ${store.waiting()} not uploaded yet` : 'Yes, remove it')) }, 'Remove everything from this device'), sure)),
      h('h3', {}, 'Your files'), h('p', {}, h('a', { href: `https://github.com/${store.REPO.owner}/${store.REPO.name}`, target: '_blank', rel: 'noopener noreferrer' }, 'Open the repo on GitHub'), '. Every entry is a plain Markdown file, so you can take it all with you or open it in Obsidian.'));
    phone.append(h('button', { class: 'go', onclick: show }, 'Add my phone')); draw(); off = store.onChange(draw);
  }, leave() { off?.(); } };
}
