// Pieces every private page is made of: rows, writing, pictures and the bar at the bottom.
import { sky } from '../sky.js';
import { h, ui, phone } from '../universe.js';
import * as store from './store.js';
import { blank, sectionOf, tagsOf, nameOf, findByName, blocks, plain, today, isVerse } from './text.js';
import { whenText } from './places.js';
import { mark } from './looks.js';

export const room = document.getElementById('room');
export const P = '#/personal';
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const fill = (cls, ...kids) => { room.className = cls; room.replaceChildren(...kids.flat(9).filter(Boolean)); };
export const day = (d, long) => new Date(d + 'T12:00').toLocaleDateString('en-US', long ? { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' } : { month: 'short', day: 'numeric', ...(d.slice(0, 4) === today().slice(0, 4) ? {} : { year: 'numeric' }) });
// The date of an entry, or just its year when that is all anyone remembers.
export const dateOf = (e, long) => (e.when ? whenText(e.when) : day(e.date, long));
export const svg = (tag, props, ...kids) => { const el = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(props)) el.setAttribute(k, v); el.append(...kids); return el; };
export const sigil = (e) => { const m = mark(e); return svg('svg', { viewBox: '-17 -17 34 34', class: 'sigil', 'aria-hidden': 'true' }, svg('path', { d: m.path, fill: 'none', stroke: m.color, 'stroke-width': 1.3 }), svg('path', { d: m.path, fill: 'none', stroke: m.color2, 'stroke-width': 1.3, transform: 'scale(.52) rotate(24)' })); };
export const said = (el, e) => { el.textContent = e.code ? e.message : 'Something went wrong. Try again.'; el.hidden = false; if (!e.code) console.error(e); };

export const steps = (...x) => ui.trail(['lucashole', '#/'], ...x);

/* ---------- bar at the bottom ---------- */

const statusEl = h('a', { class: 'status', href: P + '/settings', role: 'status' });
export function paintBar() {
  const s = store.status;
  statusEl.textContent = { busy: s.text + '…', saved: '', offline: 'Offline, kept here', trouble: 'Not saved to GitHub yet' }[s.state] || '';
  statusEl.classList.toggle('bad', s.state === 'trouble');
}
export function bar(at, section = 'journal', { to, label } = {}) {
  paintBar();
  const link = (id, name) => h('a', { href: `${P}/${id}`, 'aria-current': at === id ? 'page' : undefined }, name);
  ui.dock?.({ at, section, to, label });
  ui.foot(h('nav', { class: 'bar main', 'aria-label': 'Personal' }, link('search', 'Search'), h('a', { class: 'write', href: to || `${P}/new/${section}` }, label || { photos: 'Add photos', palabras: 'Add a word', travel: 'New trip', rabbit: 'New hole', chess: 'New game' }[section] || 'Write'), link('stars', 'Constellation')), statusEl);
}

/* ---------- lists ---------- */

export const tagLink = (t, n) => h('a', { class: 'tag', href: `${P}/search/${encodeURIComponent('#' + t)}` }, '#' + t, n > 1 && h('small', {}, n));
export function thumb(f, e) {
  const img = h('img', { alt: f.name?.replace(/\.\w+$/, '') || '', loading: 'lazy', draggable: false });
  store.mediaUrl(f.thumb || f.file, f.type).then((u) => { img.src = u; }, () => { img.replaceWith(h('span', { class: 'lost' }, 'Not loaded')); });
  return e ? h('a', { href: `${P}/e/${e.id}`, title: nameOf(e) }, img) : img;
}
export function row(e) {
  const pic = e.media.find((f) => f.thumb), text = plain(e.body).split('\n').filter((l) => l.trim()), lead = (e.title.trim() ? text : text.slice(1)).join(' ').slice(0, 150);
  return h('li', {}, h('a', { class: 'row', href: `${P}/e/${e.id}` }, pic ? h('span', { class: 'pic' }, thumb(pic)) : sigil(e), h('span', { class: 'what' }, h('b', { lang: e.section === 'palabras' ? 'es' : undefined }, nameOf(e)), lead && h('span', {}, lead), h('small', {}, [dateOf(e), e.place?.name !== nameOf(e) && e.place?.name, tagsOf(e).slice(0, 4).map((t) => '#' + t).join(' '), store.isWaiting(e.id) && 'not uploaded yet'].filter(Boolean).join(' · ')))));
}
export const rows = (list) => h('ol', { class: 'rows' }, list.map(row));
// The shape fades back as you scroll into the words. On a phone it is a small thing at the top that scrolls away with the page.
export function fading(top, bottom, { head = room.classList.contains('list') } = {}) {
  const small = phone.matches && head, reach = small ? 150 : innerHeight * 0.35, f = () => { sky.dim(top + (bottom - top) * Math.min(1, room.scrollTop / reach)); if (small) sky.head(1 - 2 * (118 - room.scrollTop) / innerHeight); }; room.classList.toggle('small-sky', small); room.onscroll = f; f();
}
export const unfade = () => { room.onscroll = null; };

/* ---------- reading ---------- */

function words(parts, opts = {}) {
  const { links = true } = opts;
  return parts.map((p) => {
    if (typeof p === 'string') return p;
    if (p.t === 'b') return h('strong', {}, words(p.kids, opts)); if (p.t === 'i') return h('em', {}, words(p.kids, opts)); if (p.t === 'code') return h('code', {}, p.text);
    if (p.t === 'a') return h('a', { href: p.href, target: '_blank', rel: 'noopener noreferrer' }, p.text);
    if (!links) return p.t === 'tag' ? '' : p.text;
    if (p.t === 'tag') return tagLink(p.text);
    const to = findByName(store.entries(), p.text);
    return to ? h('a', { class: 'wiki', href: `${P}/e/${to.id}` }, p.text) : h('a', { class: 'wiki missing', href: '#', title: 'Not written yet. Press to start it.', onclick: async (ev) => { ev.preventDefault(); const from = opts.from, e = { ...blank('rabbit'), title: p.text, ...(from?.section === 'rabbit' ? { up: from.id } : {}) }; await store.keepDraft(e); location.hash = `${P}/edit/${e.id}`; } }, p.text);
  });
}
export function prose(text, opts) {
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
export function attached(list, url) {
  return list.map((f) => {
    const kind = f.type.split('/')[0];
    let el = kind === 'image' ? h('img', { alt: f.name?.replace(/\.\w+$/, '') || '', width: f.w ? String(f.w) : undefined, height: f.h ? String(f.h) : undefined }) : kind === 'video' ? h('video', { controls: true, playsinline: 'true', preload: 'metadata' }) : listen(h('audio', { controls: true, 'aria-label': f.name || 'Recording' }));
    const box = h('figure', { class: kind }, el, kind === 'audio' && f.name ? h('figcaption', {}, f.name.replace(/\.\w+$/, '')) : f.title && h('figcaption', {}, f.title));
    if (f.to) el.replaceWith(h('a', { href: f.to }, el.cloneNode())), el = box.querySelector('img');
    Promise.resolve(url(f)).then((u) => { el.src = u; }, () => box.replaceChildren(h('p', { class: 'bad' }, `${f.name || 'This file'} could not be loaded. It may need a connection.`)));
    return box;
  });
}

// A whole piece. photos: connected photo entries, shown as part of it. A handful are shown big, more as a grid.
export function article(e, { shared = false, url, photos = [], dates, small = false, quiet = false }) {
  const head = e.title.trim() || (e.place?.name ?? ''), pics = photos.flatMap((p) => p.media.filter((f) => f.thumb).map((f) => ({ ...f, title: p.title.trim(), to: `${P}/e/${p.id}` }))), grid = pics.length > 3, place = e.place && [e.place.name !== head && e.place.name, e.place.in !== head && e.place.in !== e.place.name && e.place.in].filter(Boolean).join(', ');
  const when = [!small && (dates || dateOf(e, true)), place, e.place?.dream && 'somewhere to go'].filter(Boolean).join(' · ');
  return h('article', { class: isVerse(e) ? 'verse' : e.section === 'palabras' ? 'palabra' : '' }, head && h(small ? 'h4' : 'h2', { lang: e.section === 'palabras' ? 'es' : undefined }, head), !(quiet && e.section === 'rabbit') && when && h('p', { class: 'when' }, when),
    e.media.length > 0 && h('div', { class: 'media' }, attached(e.media.map((f) => (f.name && shared ? { ...f, title: /^image/.test(f.type) ? f.name : undefined } : f)), url)), h('div', { class: 'prose' }, prose(e.body, { links: !shared, from: e })),
    pics.length > 0 && (grid ? h('div', { class: 'grid' }, pics.map((f) => h('a', { class: 'tile', href: f.to, title: f.title || 'Photo' }, thumb(f), f.title && h('span', {}, f.title)))) : h('div', { class: 'media after' }, attached(pics, url))));
}
