// Travel: trips, and the moments inside them, with the globe always behind.
import { sky } from '../sky.js';
import { h, ui } from '../universe.js';
import * as store from './store.js';
import { nameOf, newest, tripsOf, momentsOf, isPhoto, connected, tagsOf } from './text.js';
import { world } from './looks.js';
import { P, fill, steps, bar, sigil, thumb, day, article, tagLink, fading, unfade } from './ui.js';
import { lightUp } from './globe.js';
import { span } from './photos.js';

const placed = (e) => Number.isFinite(e.place?.lat) && Number.isFinite(e.place.lon);
const pinsOf = (list) => list.filter(placed).sort(newest).map((e) => e.place);
const out = (href) => ({ target: '_blank', rel: 'noopener noreferrer', href });
// How close to look so a whole trip fits.
function frame(list) { const p = list.filter(placed).map((e) => e.place); if (!p.length) return null; const mid = (k) => (Math.min(...p.map((x) => x[k])) + Math.max(...p.map((x) => x[k]))) / 2, wide = Math.max(...p.map((x) => Math.hypot(x.lat - mid('lat'), x.lon - mid('lon')))); return [mid('lat'), mid('lon'), Math.max(1, Math.min(5, 26 / Math.max(wide, 1)))]; }

export function travelPage() {
  let off; const open = () => { location.hash = `${P}/globe`; };
  const draw = () => {
    const list = store.entries(), trips = tripsOf(list).sort(newest); sky.pins(pinsOf(list.filter((e) => e.section === 'travel')));
    const line = (t) => { const inside = momentsOf(list, t.id), pic = [t, ...inside].flatMap((e) => [e, ...connected(list, e).filter(isPhoto)]).flatMap((e) => e.media).find((f) => f.thumb); return h('li', {}, h('a', { class: 'row', href: `${P}/e/${t.id}` }, pic ? h('span', { class: 'pic' }, thumb(pic)) : sigil(t), h('span', { class: 'what' }, h('b', {}, nameOf(t)), h('small', {}, [t.place?.dream ? 'Somewhere to go' : span([t, ...inside]), t.place?.name !== nameOf(t) && t.place?.name, inside.length > 0 && `${inside.length} ${inside.length === 1 ? 'moment' : 'moments'}`].filter(Boolean).join(' · '))))); };
    fill('page list', h('div', { class: 'sky' }), h('h2', { style: '--c:#3df0b0' }, 'Travel'), h('p', { class: 'about' }, h('a', { class: 'go', href: `${P}/globe` }, 'Explore the globe')),
      trips.length ? h('ol', { class: 'rows' }, trips.map(line)) : h('p', { class: 'none' }, store.status.state === 'busy' ? 'Looking…' : ['No trips yet. ', h('a', { href: `${P}/new/travel` }, 'Start the first one')]),
      h('p', { class: 'small credit' }, 'City list from ', h('a', out('https://www.geonames.org/'), 'GeoNames'), ', ', h('a', out('https://creativecommons.org/licenses/by/4.0/'), 'CC BY 4.0'), ', repacked to fit here. Coasts and borders from ', h('a', out('https://www.naturalearthdata.com/'), 'Natural Earth'), '.'));
  };
  return { group: 'sec:travel', level: 2, scene: world(), title: 'Travel', tap: open, show() { lightUp(); ui.setGalaxies(null); steps(['personal', P], ['travel']); bar('', 'travel'); draw(); fading(0.9, 0.25); off = store.onChange(draw); const p = pinsOf(store.entries().filter((e) => e.section === 'travel'))[0]; if (p) sky.face(p.lat, p.lon); }, leave() { off?.(); unfade(); } };
}

export function tripPage(id, { actions, connections, photosOf }) {
  let off, drawn;
  const draw = () => {
    const list = store.entries(), t = store.entry(id); if (!t) return location.replace(`${P}/travel`);
    const inside = momentsOf(list, id), all = [t, ...inside], now = JSON.stringify(all.map((e) => [e.title, e.body, e.media, e.tags, e.date, e.place, connected(list, e).map((o) => [o.id, o.title])])); if (now === drawn) return; drawn = now;
    const url = (f) => store.mediaUrl(f.file, f.type), days = new Map(); for (const m of inside) days.set(m.date, [...(days.get(m.date) || []), m]);
    fill('page read trip', h('div', { class: 'sky' }), article(t, { url, photos: photosOf(t), dates: t.place?.dream ? undefined : span(all), quiet: true }),
      tagsOf(t).length > 0 && h('div', { class: 'tags' }, tagsOf(t).map((x) => tagLink(x))),
      h('div', { class: 'acts' }, h('div', {}, h('a', { class: 'go', href: `${P}/new/travel/${id}` }, 'Add a moment'), h('a', { class: 'plain2', href: `${P}/globe/at/${id}` }, 'See it on the globe'))),
      [...days].map(([d, l]) => h('section', { class: 'day' }, h('h3', {}, day(d, true)), l.map((m) => h('div', { class: 'moment' }, article(m, { url, photos: photosOf(m), small: true }), h('a', { class: 'small', href: `${P}/e/${m.id}`, 'aria-label': `Open ${nameOf(m)}` }, 'Open'))))),
      connections(t), actions(t));
  };
  const first = store.entry(id);
  return { group: 'sec:travel', level: 2, still: true, scene: world(), title: nameOf(first), tap: () => { location.hash = `${P}/globe/at/${id}`; }, show() {
    lightUp(); ui.setGalaxies(null); steps(['personal', P], ['travel', `${P}/travel`], [nameOf(first).slice(0, 30)]); bar('', 'travel', { to: `${P}/new/travel/${id}`, label: 'Add a moment' });
    const all = [first, ...momentsOf(store.entries(), id)], f = frame(all); sky.pins(pinsOf(all)); if (f) sky.face(f[0], f[1], { zoom: f[2], hold: true }); draw(); fading(0.95, 0.3); off = store.onChange(draw);
  }, leave() { off?.(); unfade(); } };
}
