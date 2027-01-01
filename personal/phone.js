// What a phone gets on top of the same pages: a bar for your thumb, a fast way to keep something, swipes, and pictures that fill the screen.
// The bar is drawn everywhere and only shown on small screens, so turning or resizing never leaves it behind.
import { sky } from '../sky.js';
import { h, ui, phone } from '../universe.js';
import * as store from './store.js';
import * as cities from './cities.js';
import { SECTIONS, blank, nameOf, newest, tripsOf } from './text.js';
import { tuck } from './places.js';
import { P, room, svg, calm, dateOf, said } from './ui.js';
import { finder, startWith } from './travel.js';
import { incoming } from './photos.js';

const $ = (id) => document.getElementById(id);
const icon = (...d) => svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, ...d.map((x) => svg('path', { d: x, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })));
const ICON = {
  back: ['M15 5l-7 7 7 7'], home: ['M2 12c5-8 15-8 20 0-5 8-15 8-20 0z', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'], plus: ['M12 5v14', 'M5 12h14'], search: ['M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z', 'M16.500 16.500L21 21'], all: ['M5 5h.01M12 5h.01M19 5h.01M5 12h.01M12 12h.01M19 12h.01M5 19h.01M12 19h.01M19 19h.01'],
  photo: ['M4 7h4l2-3h4l2 3h4v12H4z', 'M12 10a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z'], thought: ['M4 20l1-5L16 4l4 4L9 19z'], place: ['M12 21c-5-6-7-9-7-12a7 7 0 0 1 14 0c0 3-2 6-7 12z', 'M12 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4z'], word: ['M4 19L10 5l6 14', 'M6 14h8', 'M18 10c4 0 4 9 0 9s-4-5 2-5'],
};

/* ---------- the bar ---------- */

let moved = 0; addEventListener('hashchange', () => moved++);
function back() {
  const up = [...$('trail').querySelectorAll('a')].at(-1)?.getAttribute('href') || P;
  if (location.hash === P) location.hash = '#/'; else if (window.navigation ? navigation.canGoBack : moved > 0) history.back(); else location.replace(up);
}
let now = {};
ui.dock = (o = {}) => {
  now = o; document.body.classList.add('docked'); const here = location.hash, tab = (id, name, props, on) => h(props.href ? 'a' : 'button', { class: id, 'aria-current': on ? 'page' : undefined, ...props }, icon(...ICON[id]), h('span', {}, name));
  $('dock').replaceChildren(tab('back', 'Back', { type: 'button', onclick: back }), tab('home', 'Home', { href: P }, here === P), h('button', { type: 'button', class: 'plus', 'aria-label': 'Add something', onclick: capture }, icon(...ICON.plus)), tab('search', 'Search', { href: `${P}/search` }, here.startsWith(`${P}/search`)), tab('all', 'All', { type: 'button', 'aria-label': 'All sections', onclick: menu }));
  const at = SECTIONS.find((s) => here === `${P}/${s.id}`); document.body.classList.toggle('stripped', !!at); if (!at) return;
  $('strip').replaceChildren(...SECTIONS.map((s) => h('a', { href: `${P}/${s.id}`, style: `--c:${s.color}`, 'aria-current': s === at ? 'page' : undefined, onclick: (ev) => { ev.preventDefault(); location.replace(`${P}/${s.id}`); } }, s.name)));
  const on = $('strip').querySelector('[aria-current]'); $('strip').scrollLeft = on.offsetLeft - (innerWidth - on.offsetWidth) / 2;
};

/* ---------- sheets that come up from the bottom ---------- */

export function sheet(label, ...kids) {
  const d = h('dialog', { class: 'sheet', 'aria-label': label }, h('div', { class: 'grip', 'aria-hidden': 'true' }), ...kids), shut = () => d.close(); let from = null, pull = 0;
  addEventListener('hashchange', shut); d.addEventListener('close', () => { removeEventListener('hashchange', shut); d.remove(); }); d.addEventListener('click', (ev) => { if (ev.target === d) d.close(); });
  // Pull it down to put it away.
  d.addEventListener('touchstart', (ev) => { from = ev.touches.length === 1 && d.scrollTop <= 0 && !ev.target.closest('input, textarea, select, .finds') ? ev.touches[0].clientY : null; pull = 0; }, { passive: true });
  d.addEventListener('touchmove', (ev) => { if (from === null) return; pull = Math.max(0, ev.touches[0].clientY - from); d.style.transform = `translateY(${pull}px)`; }, { passive: true });
  d.addEventListener('touchend', () => { if (from === null) return; from = null; if (pull > 90) d.close(); else d.style.transform = ''; });
  document.body.append(d); d.showModal(); sky.rest(700); return d;
}
function menu() {
  const link = (href, name, color) => h('a', { href, style: color && `--c:${color}` }, name);
  sheet('All sections', h('nav', { class: 'places-list' }, SECTIONS.map((s) => link(`${P}/${s.id}`, s.name, s.color))), h('nav', { class: 'more-list' }, link(`${P}/web`, 'Rabbit hole web'), link(`${P}/stars`, 'Constellation'), link(`${P}/settings`, 'Settings'), link('#/', 'Leave for lucashole')));
}
let gone; export function flash(text, href) {
  document.querySelector('.flash')?.remove(); clearTimeout(gone);
  const el = h('p', { class: 'flash', role: 'status' }, text, href && [' ', h('a', { href, onclick: () => el.remove() }, 'Open')]); document.body.append(el); gone = setTimeout(() => el.remove(), 5000);
}

/* ---------- keep something, in two taps ---------- */

function capture() {
  const d = sheet('Add something'), body = h('div', { class: 'capture' }); d.append(body);
  const big = (id, name, color, onclick) => h('button', { type: 'button', style: `--c:${color}`, onclick }, icon(...ICON[id]), name);
  const files = h('input', { type: 'file', multiple: true, accept: 'image/*', id: 'quick-files', class: 'hide', onchange: () => { if (files.files.length) incoming(files.files, {}); } });
  body.append(...[now.to && h('a', { class: 'go wide', href: now.to }, now.label || 'Add to this'), h('div', { class: 'four' }, h('label', { for: 'quick-files', style: '--c:#b88cff' }, icon(...ICON.photo), 'Photo'), files, big('thought', 'Thought', '#5cc8ff', () => thought(d, body)), big('place', 'Place', '#3df0b0', () => place(d, body)), big('word', 'Word', '#ff8b38', () => word(d, body))),
    h('nav', { class: 'more-list' }, h('a', { href: `${P}/new/travel` }, 'Trip'), h('a', { href: `${P}/new/rabbit` }, 'Rabbit hole'), h('a', { href: `${P}/new/duende` }, 'Duende'), h('a', { href: `${P}/chess/new` }, 'Chess game'))].filter(Boolean));
}
// The boxes are focused inside the press itself, because that is the only time a phone will bring its keyboard up.
function thought(d, body) {
  const old = store.allDrafts().find((x) => x.quick && !store.entry(x.id)), e = old || { ...blank('journal'), quick: true }, note = h('p', { class: 'bad', role: 'alert', hidden: true }); let timer, done = false;
  const box = h('textarea', { rows: '5', placeholder: 'What is it?', 'aria-label': 'Your thought', value: e.body, oninput: () => { e.body = box.value; clearTimeout(timer); timer = setTimeout(keep, 400); } });
  const keep = () => { if (done) return; clearTimeout(timer); return e.body.trim() ? store.keepDraft({ ...e }) : store.draft(e.id) && store.dropDraft(e.id); };
  const save = async () => { if (!box.value.trim()) return box.focus(); done = true; clearTimeout(timer); const { quick, ...clean } = e; try { await store.save({ ...clean, body: box.value.trimEnd() }); d.close(); flash('Kept in Journal.', `${P}/e/${e.id}`); } catch (x) { done = false; said(note, x); } };
  body.replaceChildren(h('h2', {}, 'A thought'), box, note, h('div', { class: 'end' }, h('button', { type: 'button', onclick: async () => { clearTimeout(timer); done = true; const { quick, ...clean } = e; await store.keepDraft(clean); location.hash = `${P}/edit/${e.id}`; } }, 'More room'), h('button', { type: 'button', class: 'write', onclick: save }, 'Keep it')));
  box.focus(); d.addEventListener('close', keep);
}
function word(d, body) {
  const a = h('input', { type: 'text', class: 'title', lang: 'es', placeholder: 'La palabra', 'aria-label': 'The word', autocomplete: 'off', autocapitalize: 'none', enterkeyhint: 'next', onkeydown: (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); b.focus(); } } }), b = h('input', { type: 'text', placeholder: 'What it means', 'aria-label': 'What it means', autocomplete: 'off', enterkeyhint: 'done' }), note = h('p', { class: 'bad', role: 'alert', hidden: true });
  const save = async (ev) => { ev.preventDefault(); const title = a.value.trim(); if (!title) return a.focus(); const e = { ...blank('palabras'), title, body: b.value.trim() }; try { await store.save(e); a.value = b.value = ''; a.focus(); flash(`${title} is in Palabras.`, `${P}/e/${e.id}`); } catch (x) { said(note, x); } };
  body.replaceChildren(h('h2', {}, 'A word'), h('form', { onsubmit: save }, a, b, note, h('div', { class: 'end' }, h('button', { type: 'button', onclick: () => d.close() }, 'Done'), h('button', { class: 'write' }, 'Keep it')))); a.focus();
}
function place(d, body) {
  const trips = tripsOf(store.entries()).sort(newest), note = h('p', { class: 'bad', role: 'alert', hidden: true }); let first = trips[0]?.id || '';
  const which = h('select', { id: 'quick-trip', onchange: () => { first = which.value; } }, trips.map((t) => h('option', { value: t.id }, `${nameOf(t)}, ${dateOf(t)}`)), h('option', { value: '' }, 'A new trip'));
  const box = finder({ id: 'quick-place', label: 'Town, beach, mountain…', give: async (list) => {
    if (!first) { d.close(); return startWith(list[0]); }
    try { const book = await cities.load().catch(() => null), t = store.entry(first); let places = t.places || []; for (const p of list) places = tuck(places, p, book); await store.save({ ...t, places }); flash(`${list.map((p) => p.name).join(', ')} ${list.length === 1 ? 'is' : 'are'} in ${nameOf(t)}.`, `${P}/e/${t.id}/${list.at(-1).key}`); d.close(); } catch (x) { said(note, x); }
  } });
  body.replaceChildren(h('h2', {}, 'A place'), h('label', { for: 'quick-trip' }, 'On which trip?'), which, box, note, h('div', { class: 'end' }, h('button', { type: 'button', onclick: () => d.close() }, 'Cancel'), h('button', { type: 'button', class: 'write', onclick: box.typed }, 'Keep it'))); box.box.focus();
}

/* ---------- swiping ---------- */

let start = null;
addEventListener('touchstart', (ev) => {
  const t = ev.touches[0], el = ev.target; start = null; if (!phone.matches || ev.touches.length > 1 || !(room.contains(el) || el.id === 'sky') || document.querySelector('dialog[open]')) return;
  if (t.clientX < 26 || t.clientX > innerWidth - 26 || el.closest('input, textarea, select, audio, video, canvas:not(#sky), .globe, .sideways, .chess, .game')) return;      // the edges belong to the phone's own back swipe
  start = { x: t.clientX, y: t.clientY, at: ev.timeStamp };
}, { passive: true });
addEventListener('touchend', (ev) => {
  if (!start) return; const t = ev.changedTouches[0], dx = t.clientX - start.x, dy = t.clientY - start.y, quick = ev.timeStamp - start.at < 700; start = null; if (!quick || Math.abs(dx) < 64 || Math.abs(dx) < 2 * Math.abs(dy)) return;
  const go = (f) => { if (!calm.matches) room.animate([{ transform: `translateX(${dx * 0.5}px)`, opacity: 0.2 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }); f(); }, press = (q) => { const a = room.querySelector(q) || $('foot').querySelector(q); if (a) go(() => a.click()); };
  const at = SECTIONS.findIndex((s) => location.hash === `${P}/${s.id}`); if (at >= 0) { const s = SECTIONS[at + (dx < 0 ? 1 : -1)]; if (s) go(() => location.replace(`${P}/${s.id}`)); return; }
  if (room.classList.contains('picture')) press(dx < 0 ? '.older' : '.newer'); else if (room.classList.contains('hole') && dx < 0) press('a.write');
}, { passive: true });

/* ---------- pictures, edge to edge ---------- */

// Every grid of pictures opens this way on a phone. Sideways for the next one, down to put it away.
room.addEventListener('click', (ev) => {
  const a = ev.target.closest('a.tile'); if (!a || !phone.matches || ev.ctrlKey || ev.metaKey || ev.shiftKey || !store.unlocked()) return;
  const all = [...a.closest('.grid').querySelectorAll('a.tile')], ids = [...new Set(all.map((x) => x.getAttribute('href').split('/').pop()))], shots = ids.map(store.entry).filter(Boolean).flatMap((e) => e.media.filter((f) => f.thumb).map((f) => ({ e, f }))); if (!shots.length) return;
  ev.preventDefault(); viewer(shots, Math.min(shots.length - 1, all.indexOf(a)));
});
export function viewer(shots, at = 0) {
  const text = h('p', {}), row = h('div', { class: 'film sideways', tabindex: '0', role: 'group', 'aria-label': 'Photos' }), d = h('dialog', { class: 'viewer', 'aria-label': 'Photos' }, row, h('button', { type: 'button', class: 'shut', 'aria-label': 'Close', onclick: () => d.close() }, '×'), text); let shown = -1;
  const see = new IntersectionObserver((list) => { for (const x of list) if (x.isIntersecting && !x.target.src) { const { f, src } = shots[x.target.dataset.n]; see.unobserve(x.target); if (src) { x.target.src = src; continue; } store.mediaUrl(f.thumb, 'image/jpeg').then((u) => { x.target.src ||= u; }, () => {}); store.mediaUrl(f.file, f.type).then((u) => { x.target.src = u; }, () => { x.target.alt = 'This photo could not be loaded. It may need a connection.'; }); } }, { root: row, rootMargin: '0px 110%' });
  for (const [n, { e, title }] of shots.entries()) { const im = h('img', { alt: e ? nameOf(e) : title, 'data-n': n, draggable: false }); row.append(h('figure', {}, im)); }
  const tell = () => { const n = Math.max(0, Math.min(shots.length - 1, Math.round(row.scrollLeft / (row.clientWidth || 1)))); if (n === shown) return; shown = n; const { e, title, by, link } = shots[n], many = `${n + 1} of ${shots.length}`; if (!e) return text.replaceChildren(h('b', {}, title), h('small', {}, `Sample photo by ${by}, `, h('a', { class: 'in', href: 'https://creativecommons.org/licenses/by/2.0/', target: '_blank', rel: 'noopener noreferrer' }, 'CC BY 2.0'), ` · ${many}`), h('a', { href: link, target: '_blank', rel: 'noopener noreferrer' }, 'Original')); text.replaceChildren(h('b', {}, e.title.trim()), h('small', {}, `${dateOf(e)} · ${many}`), h('a', { href: `${P}/e/${e.id}` }, 'Details')); };
  row.addEventListener('scroll', tell, { passive: true }); row.addEventListener('keydown', (ev) => { const k = { ArrowRight: 1, ArrowLeft: -1 }[ev.key]; if (k) { ev.preventDefault(); row.scrollTo({ left: (shown + k) * row.clientWidth, behavior: calm.matches ? 'auto' : 'smooth' }); } });
  let from = null; row.addEventListener('touchstart', (ev) => { from = ev.touches.length === 1 && (visualViewport?.scale ?? 1) < 1.05 ? [ev.touches[0].clientX, ev.touches[0].clientY] : null; }, { passive: true });
  row.addEventListener('touchend', (ev) => { if (!from) return; const t = ev.changedTouches[0], dy = t.clientY - from[1]; if (dy > 90 && dy > 2 * Math.abs(t.clientX - from[0])) d.close(); from = null; }, { passive: true });
  const shut = () => d.close(), turned = () => { row.scrollLeft = shown * row.clientWidth; }; addEventListener('hashchange', shut); addEventListener('resize', turned); d.addEventListener('close', () => { removeEventListener('hashchange', shut); removeEventListener('resize', turned); see.disconnect(); d.remove(); });
  document.body.append(d); d.showModal(); row.scrollLeft = at * row.clientWidth; tell(); for (const im of row.querySelectorAll('img')) see.observe(im); sky.rest(60000); d.addEventListener('close', () => sky.rest(0)); row.focus({ preventScroll: true });
}
