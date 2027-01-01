// Photos: each one is its own entry, so it can have a name and tags, sit in albums, and be used anywhere else.
import { h, ui } from '../universe.js';
import * as store from './store.js';
import { blank, tagsOf, nameOf, newest, tagCounts, cleanTag, cleanAlbum, albumsOf, isPhoto, byTime, today } from './text.js';
import { sectionScene } from './looks.js';
import { P, fill, steps, bar, thumb, said, day, dateOf, fading, unfade } from './ui.js';

const albumLink = (name) => `${P}/photos/album/${encodeURIComponent(name)}`;
const names = (s) => [...new Set(String(s || '').split(',').map(cleanAlbum).filter(Boolean))];
const tags = (s) => [...new Set(String(s || '').split(/[,\s]+/).map(cleanTag).filter(Boolean))];

// Turns picked files into photo entries, one at a time so a phone can take a hundred. Each is safe here before the next starts.
export async function addPhotos(files, { albums = '', tagged = '', place, when, step = () => {}, each = () => {} } = {}) {
  const ids = [], missed = []; let n = 0;
  for (const f of files) {
    step(++n, files.length);
    try {
      const m = await store.addFile(f); if (!m.thumb) throw new store.Trouble(`${f.name} is not a photo.`, 'type');
      const then = m.taken ? { date: m.taken.slice(0, 10) } : when || { date: f.lastModified ? today(new Date(f.lastModified)) : today() };     // when: the trip's own date, for photos too old to know theirs
      const e = { ...blank('photos'), media: [m], albums: names(albums), tags: tags(tagged), ...then, ...(place ? { place } : {}) };
      await store.save(e, { quiet: n % 12 !== 0 }); ids.push(e.id); each(e.id);
    } catch (x) { missed.push(x.name === 'QuotaExceededError' ? 'This device is out of storage for the site.' : x.code ? x.message : `${f.name} could not be added.`); if (!x.code) console.error(x); if (x.name === 'QuotaExceededError') break; }
  }
  store.sync(); return { ids, missed };
}

/* ---------- many at once ---------- */

let waiting = null;      // files picked on another page, like the globe, on their way here
export function incoming(files, opts) { waiting = { files: [...files], ...opts }; location.hash = `${P}/photos/add`; }
let picked = [];         // photos chosen in the grid, to sort together

export function trayPage(mode, album = '') {
  if (mode === 'sort' && !picked.length) return { redirect: `${P}/photos` };
  const from = waiting; waiting = null;
  const ids = mode === 'sort' ? [...picked] : [], cards = new Map(), dirty = new Set(); let busy = 0, off;
  const all = { album: '', tags: [] };
  const change = async (id, f) => { const e = store.entry(id); if (e) { dirty.add(id); await store.save(f(e), { quiet: true }); } };
  const note = h('p', { role: 'status' }), bad = h('p', { class: 'bad', role: 'alert', hidden: true }), grid = h('div', { class: 'tray' });
  const count = () => { note.textContent = busy ? `Adding ${busy.n} of ${busy.all}…` : ids.length ? `${ids.length} ${ids.length === 1 ? 'photo' : 'photos'}. Names and tags keep themselves.` : ''; rest.hidden = !ids.length && !busy; };
  const card = (id) => {
    const e = store.entry(id); if (!e) return;
    const next = () => { const at = ids.indexOf(id), c = cards.get(ids[at + 1]); (c?.querySelector('.name') || finish).focus(); };
    const name = h('input', { type: 'text', class: 'name', value: e.title, placeholder: 'Name', 'aria-label': 'Name', autocomplete: 'off', enterkeyhint: 'next', onchange: () => change(id, (x) => ({ ...x, title: name.value.trim() })), onkeydown: (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); next(); } } });
    const tag = h('input', { type: 'text', class: 'tagged', value: e.tags.join(', '), placeholder: 'Tags', 'aria-label': 'Tags', autocomplete: 'off', autocapitalize: 'none', enterkeyhint: 'next', onchange: () => { change(id, (x) => ({ ...x, tags: tags(tag.value) })); }, onkeydown: (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); next(); } } });
    const c = h('div', { class: 'card' }, thumb(e.media.find((f) => f.thumb)), name, tag, h('small', {}, dateOf(e), e.media[0].taken ? '' : ' (no date in the file)'), h('button', { type: 'button', class: 'quiet', onclick: async () => { ids.splice(ids.indexOf(id), 1); c.remove(); cards.delete(id); count(); if (mode === 'add') await store.remove(id); } }, mode === 'add' ? 'Remove' : 'Leave out'));
    cards.set(id, c); grid.append(c);
  };
  const add = async (files) => {
    if (!files.length) return; bad.hidden = true; busy = { n: 0, all: files.length }; count();
    const { missed } = await addPhotos(files, { albums: albumBox.value, tagged: tagBox.value, place: from?.place, step: (n) => { busy.n = n; count(); }, each: (id) => { ids.push(id); card(id); } });
    busy = 0; count(); if (missed.length) said(bad, { code: 1, message: missed.join(' ') });
  };
  const pick = h('input', { type: 'file', multiple: true, accept: 'image/*', id: 'many', class: 'hide', onchange: () => { const f = [...pick.files]; pick.value = ''; add(f); } });
  // Changing the album or tags up here changes them on every photo in the tray, and only swaps what was set from up here.
  const albumBox = h('input', { type: 'text', id: 'all-album', list: 'albums', value: album || from?.album || '', autocomplete: 'off', placeholder: 'Peru 2026', onchange: async () => { const was = names(all.album), is = names(albumBox.value); all.album = albumBox.value; for (const id of ids) await change(id, (x) => ({ ...x, albums: [...new Set([...(x.albums || []).filter((a) => !was.includes(a)), ...is])] })); } });
  const tagBox = h('input', { type: 'text', id: 'all-tags', autocomplete: 'off', autocapitalize: 'none', placeholder: 'family, beach', onchange: async () => { const was = all.tags, is = tags(tagBox.value); all.tags = is; for (const id of ids) { await change(id, (x) => ({ ...x, tags: [...new Set([...x.tags.filter((t) => !was.includes(t)), ...is])] })); const c = cards.get(id); if (c) c.querySelector('.tagged').value = store.entry(id).tags.join(', '); } } });
  all.album = albumBox.value;
  const finish = h('button', { class: 'write', onclick: () => { const a = names(albumBox.value)[0]; location.replace(from?.back || (a ? albumLink(a) : `${P}/photos`)); } }, 'Done');
  const rest = h('div', { hidden: true }, note, bad, grid);
  return { group: 'sec:photos', level: 2, still: true, scene: sectionScene('photos'), dim: 0.18, title: mode === 'sort' ? 'Sort photos' : 'Add photos',
    show() {
      ui.setGalaxies(null); steps(['personal', P], ['photos', `${P}/photos`], [mode === 'sort' ? 'sort' : 'add']); ui.foot(h('div', { class: 'bar' }, finish));
      fill('page many', h('h2', {}, mode === 'sort' ? 'Sort these' : 'Add photos'), from?.place && h('p', {}, `They will be pinned ${from.place.name ? 'at ' + from.place.name : 'where you pressed'}.`),
        mode === 'add' && h('div', { class: 'files-row' }, h('label', { class: 'go', for: 'many' }, 'Choose photos'), pick, h('span', { class: 'small' }, 'As many as you like. Each keeps the date it was taken.')),
        h('div', { class: 'meta' }, h('label', { for: 'all-album' }, mode === 'sort' ? 'Put all in album' : 'Album'), albumBox, h('label', { for: 'all-tags' }, 'Tag them all'), tagBox), h('datalist', { id: 'albums' }, albumsOf(store.entries()).map((a) => h('option', { value: a.name }))), rest);
      ids.forEach(card); count(); if (from?.files) add(from.files);
    },
    leave() { off?.(); document.activeElement?.blur?.(); if (mode === 'sort') picked = []; setTimeout(() => store.sync(), 50); } };
}

/* ---------- looking through them ---------- */

export function photosPage(album = '') {
  let off, pickTag = '', selecting = false; const chosen = new Set();
  const pictures = () => store.entries().filter((e) => e.media.some((f) => f.thumb) && (!album || e.albums?.includes(album))).sort((a, b) => byTime(b, a));
  const draw = () => {
    const all = pictures(), top = tagCounts(all).slice(0, 14), list = pickTag ? all.filter((e) => tagsOf(e).includes(pickTag)) : all, albums = album ? [] : albumsOf(store.entries());
    const tile = (e, f) => {
      const inner = [thumb(f), e.section === 'photos' && e.title.trim() && h('span', {}, e.title)];
      if (!selecting) return h('a', { class: 'tile', href: `${P}/e/${e.id}`, title: nameOf(e) }, inner);
      if (!isPhoto(e)) return null;
      return h('button', { type: 'button', class: 'tile', 'aria-pressed': String(chosen.has(e.id)), 'aria-label': nameOf(e), onclick: (ev) => { chosen.has(e.id) ? chosen.delete(e.id) : chosen.add(e.id); ev.currentTarget.setAttribute('aria-pressed', String(chosen.has(e.id))); tools(); } }, inner);
    };
    fill('page list', h('div', { class: 'sky' }), h('h2', { style: '--c:#b88cff' }, album || 'Photos'), h('p', { class: album ? 'about keep' : 'about' }, album ? `${all.length} ${all.length === 1 ? 'photo' : 'photos'}${all.length ? `, ${span(all)}` : ''}` : 'Every picture, from every part of this place.'),
      albums.length > 0 && h('div', { class: 'albums' }, albums.map((a) => h('a', { href: albumLink(a.name) }, thumb(a.photos[0].media.find((f) => f.thumb)), h('b', {}, a.name), h('small', {}, a.photos.length)))),
      top.length > 1 && h('div', { class: 'tags' }, top.map(([t, n]) => h('button', { class: 'tag', 'aria-pressed': String(t === pickTag), onclick: () => { pickTag = t === pickTag ? '' : t; draw(); } }, '#' + t, n > 1 && h('small', {}, n)))),
      all.length > 0 ? [toolbar, h('div', { class: 'grid' }, list.flatMap((e) => e.media.filter((f) => f.thumb).map((f) => tile(e, f))))] : h('p', { class: 'none' }, store.status.state === 'busy' ? 'Looking…' : ['Nothing here yet. ', h('a', { href: `${P}/photos/add` }, 'Add your first photos')]));
    tools();
  };
  const toolbar = h('div', { class: 'tools' }), ask = h('span');
  const tools = () => {
    ask.replaceChildren();
    toolbar.replaceChildren(...(selecting ? [h('span', { role: 'status' }, chosen.size ? `${chosen.size} selected` : 'Press the ones you want'), chosen.size > 0 && h('button', { class: 'go', onclick: () => { picked = [...chosen]; location.hash = `${P}/photos/sort`; } }, 'Name, tag or file them'),
      album && chosen.size > 0 && h('button', { onclick: async () => { for (const id of chosen) { const e = store.entry(id); await store.save({ ...e, albums: e.albums.filter((a) => a !== album) }, { quiet: true }); } chosen.clear(); store.sync(); draw(); } }, 'Take out of this album'), h('button', { onclick: () => { selecting = false; chosen.clear(); draw(); } }, 'Stop selecting')]
      : [h('button', { onclick: () => { selecting = true; draw(); } }, 'Select'), album && h('button', { onclick: rename }, 'Rename album'), ask]).filter(Boolean));
  };
  const rename = () => {
    const box = h('input', { type: 'text', value: album, 'aria-label': 'Album name' });
    ask.replaceChildren(h('form', { class: 'inline', onsubmit: async (ev) => { ev.preventDefault(); const to = names(box.value)[0]; if (!to || to === album) return tools(); for (const e of store.entries().filter((x) => x.albums?.includes(album))) await store.save({ ...e, albums: [...new Set(e.albums.map((a) => (a === album ? to : a)))] }, { quiet: true }); store.sync(); location.replace(albumLink(to)); } }, box, h('button', { class: 'go' }, 'Rename'))); box.select();
  };
  return { group: 'sec:photos', level: 2, scene: sectionScene('photos'), title: album || 'Photos',
    show() { ui.setGalaxies(null); steps(['personal', P], ...(album ? [['photos', `${P}/photos`], [album]] : [['photos']])); bar('', 'photos', { to: `${P}/photos/add${album ? '/' + encodeURIComponent(album) : ''}` }); draw(); fading(0.7, 0.2); off = store.onChange(() => { if (!selecting && !ask.childElementCount) draw(); }); }, leave() { off?.(); unfade(); } };
}
// Exact days win over "sometime in 2014", when there are any.
export const span = (list) => { const known = list.filter((e) => !e.when), d = (known.length ? known : list).map((e) => e.date).sort(); if (!known.length) return list[0] ? dateOf(list[0]) : ''; const a = d[0], b = d.at(-1); return a === b ? day(a) : `${day(a)} to ${day(b)}`; };

// Under a single photo: which albums it is in, and its neighbours.
export function around(e) {
  const all = store.entries().filter(isPhoto).sort((a, b) => byTime(b, a)), same = e.albums?.[0] ? all.filter((x) => x.albums?.includes(e.albums[0])) : all, at = same.findIndex((x) => x.id === e.id), go = (x, name) => x && h('a', { href: `${P}/e/${x.id}`, class: name.toLowerCase(), onclick: (ev) => { ev.preventDefault(); location.replace(`${P}/e/${x.id}`); } }, name);
  return h('div', { class: 'around' }, e.albums?.length > 0 && h('span', {}, 'In ', e.albums.map((a, i) => [i > 0 && ', ', h('a', { href: albumLink(a) }, a)])), go(same[at - 1], 'Newer'), go(same[at + 1], 'Older'));
}
// Older uploads put many photos in one entry. This gives each its own, and anything connected stays connected.
export async function split(e) {
  const pics = e.media.filter((f) => f.thumb), title = cleanAlbum(e.title), ids = [];
  for (const [i, f] of pics.entries()) { const n = { ...blank('photos'), media: [f], ...(f.taken ? { date: f.taken.slice(0, 10) } : { date: e.date, when: e.when }), tags: tagsOf(e), albums: [...new Set([...(e.albums || []), title].filter(Boolean))], links: e.links, body: i ? '' : e.body, ...(e.place ? { place: e.place } : {}) }; await store.save(n, { quiet: true }); ids.push(n.id); }
  for (const o of store.entries().filter((x) => x.links?.includes(e.id))) await store.save({ ...o, links: [...new Set(o.links.flatMap((id) => (id === e.id ? ids : [id])))] }, { quiet: true });
  const rest = e.media.filter((f) => !f.thumb); if (rest.length) await store.save({ ...e, media: rest }); else await store.remove(e.id);
  return title ? albumLink(title) : `${P}/photos`;
}
