// One place to join anything to anything. Press things to connect them, press again to let go.
import { h } from '../universe.js';
import * as store from './store.js';
import { SECTIONS, sectionOf, nameOf, search, isPhoto, albumsOf, newest } from './text.js';
import { sigil, thumb, dateOf, said } from './ui.js';
import { addPhotos } from './photos.js';

// chosen: a Set of ids already connected. toggle(id, on) saves one change. start: which kind to show first.
export function pick({ title, chosen, fresh = {}, only = '', except, toggle, start = '', done = () => {} }) {
  let kind = start, album = '';
  const box = h('input', { type: 'search', placeholder: 'Search words or #tags', 'aria-label': 'Search', autocomplete: 'off' }), tabs = h('div', { class: 'tabs', role: 'group', 'aria-label': 'Show' }), out = h('div', { class: 'found' }), note = h('p', { role: 'status', class: 'small' });
  const flip = async (id) => { const on = !chosen.has(id); on ? chosen.add(id) : chosen.delete(id); paint(); try { await toggle(id, on); } catch (x) { on ? chosen.delete(id) : chosen.add(id); paint(); said(note, x); } };
  const tile = (e) => h('button', { type: 'button', class: 'tile', 'aria-pressed': String(chosen.has(e.id)), 'aria-label': nameOf(e), onclick: () => flip(e.id) }, thumb(e.media.find((f) => f.thumb)), e.title.trim() && h('span', {}, e.title));
  const line = (e) => h('button', { type: 'button', class: 'choice', 'aria-pressed': String(chosen.has(e.id)), onclick: () => flip(e.id) }, e.media.some((f) => f.thumb) ? h('span', { class: 'pic' }, thumb(e.media.find((f) => f.thumb))) : sigil(e), h('span', { class: 'what' }, h('b', {}, nameOf(e)), h('small', {}, `${sectionOf(e.section).name}, ${dateOf(e)}`)));
  const paint = () => {
    const at = out.scrollTop, all = store.entries().filter((e) => e.id !== except), kinds = SECTIONS.filter((s) => s.id === 'photos' || all.some((e) => e.section === s.id));
    tabs.replaceChildren(...[{ id: '', name: 'Everything' }, ...kinds].map((s) => h('button', { type: 'button', style: `--c:${s.color || '#fff'}`, 'aria-pressed': String(kind === s.id), onclick: () => { kind = s.id; album = ''; paint(); } }, s.name)));
    tabs.hidden = !!only; up.hidden = kind !== 'photos';
    let list = search(all.filter((e) => (kind ? e.section === kind : true)), box.value); if (kind === 'photos') list = list.filter(isPhoto);
    const albums = kind === 'photos' ? albumsOf(all) : []; if (album) list = list.filter((e) => e.albums?.includes(album));
    if (!box.value.trim()) list = [...list.filter((e) => chosen.has(e.id)).sort(newest), ...list.filter((e) => !chosen.has(e.id))];
    const show = list.slice(0, 90);
    out.replaceChildren(...[albums.length > 0 && h('div', { class: 'tags' }, albums.map((a) => h('button', { type: 'button', class: 'tag', 'aria-pressed': String(a.name === album), onclick: () => { album = a.name === album ? '' : a.name; paint(); } }, a.name, h('small', {}, a.photos.length)))),
      kind === 'photos' ? h('div', { class: 'grid' }, show.map(tile)) : h('div', {}, show.map(line)), !show.length && h('p', { class: 'none' }, kind === 'photos' ? 'No photos here yet. Upload some above.' : 'Nothing matches that.'), list.length > show.length && h('p', { class: 'small' }, 'There are more. Search to narrow it down.')].filter(Boolean));
    out.scrollTop = at;
  };
  const where = h('input', { type: 'text', list: 'link-albums', placeholder: 'Album, if you like', 'aria-label': 'Album for these photos', autocomplete: 'off', value: fresh.albums || '' });
  const files = h('input', { type: 'file', multiple: true, accept: 'image/*', class: 'hide', id: 'link-files', onchange: async () => {
    const list = [...files.files]; files.value = ''; note.hidden = false; note.className = 'small';
    const { ids, missed } = await addPhotos(list, { ...fresh, albums: where.value, step: (n, all) => { note.textContent = `Adding ${n} of ${all}…`; } });
    for (const id of ids) { chosen.add(id); await toggle(id, true); } note.textContent = missed.join(' ') || (ids.length === 1 ? 'Added to Photos and connected.' : `${ids.length} added to Photos and connected.`); paint();
  } });
  const up = h('div', { class: 'upload' }, h('label', { class: 'go', for: 'link-files' }, 'Upload photos'), files, where, h('datalist', { id: 'link-albums' }, albumsOf(store.entries()).map((a) => h('option', { value: a.name }))));
  const d = h('dialog', { class: 'linker', 'aria-label': title }, h('header', {}, h('h2', {}, title), h('button', { type: 'button', class: 'go', onclick: () => d.close() }, 'Done')), box, tabs, up, note, out);
  const shut = () => d.close(), off = store.onChange(() => { if (store.status.state === 'saved') paint(); });
  d.addEventListener('close', () => { removeEventListener('hashchange', shut); off(); d.remove(); done(); });
  d.addEventListener('click', (ev) => { if (ev.target === d) d.close(); }); addEventListener('hashchange', shut);
  box.addEventListener('input', paint); document.body.append(d); paint(); d.showModal(); if (matchMedia('(pointer: coarse)').matches) d.querySelector('.go').focus();
}
// For something already saved: every press is kept straight away, whichever side the link was made from.
export function connectTo(e, now, opts = {}) {
  pick({ title: 'Connect to this', chosen: new Set(now.map((o) => o.id)), except: e.id, toggle: (id, on) => store.connect(e.id, id, on), ...opts });
}
