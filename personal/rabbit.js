// Rabbit holes. Each room is a slide at some depth, with tunnels to the rooms below it. The web shows all of them at once.
import { h, ui } from '../universe.js';
import * as store from './store.js';
import { blank, nameOf, warren, connected, isPhoto } from './text.js';
import { tunnel, sectionScene, mark } from './looks.js';
import { P, calm, fill, steps, bar, rows, sigil, said, article, fading, unfade } from './ui.js';
import { weave, RING, WIND } from './web.js';
import { EXAMPLE } from './example.js';

// Where the rooms come from: this person's own, the example, or a link someone was sent. All of them read the same way.
export const mine = () => ({ list: store.entries(), room: (id) => `${P}/hole/${id}`, web: (id) => `${P}/web${id ? '/' + id : ''}`, home: [['personal', P], ['rabbit holes', `${P}/rabbit`]], own: true, url: (f) => store.mediaUrl(f.file, f.type) });
const example = () => ({ ...mine(), list: EXAMPLE, own: false, keep: true });
export const sourceOf = (id) => (!store.entry(id) && EXAMPLE.some((e) => e.id === id) ? example() : mine());
const hidden = () => { try { return localStorage.getItem('no-example') === '1'; } catch { return false; } };
const down = (n) => (n === 0 ? 'The surface' : `${n} down`);

export function holesPage() {
  let off;
  const draw = () => {
    const { roots } = warren(store.entries()), sample = !store.entry(EXAMPLE[0].id) && !hidden() ? warren(EXAMPLE).roots[0] : null;
    const line = (root, note) => h('li', {}, h('a', { class: 'row', href: `${P}/hole/${root.e.id}` }, sigil(root.e), h('span', { class: 'what' }, h('b', {}, nameOf(root.e)), h('small', {}, [root.order.length === 1 ? 'Just the opening so far' : `${root.order.length} rooms, ${root.deep} deep`, note].filter(Boolean).join(' · ')))));
    fill('page list', h('div', { class: 'sky' }), h('h2', { style: '--c:#ffd23d' }, 'Rabbit holes'), h('p', { class: 'about' }, 'Open one. Dig. See where it comes out.'),
      roots.length > 0 && h('p', {}, h('a', { class: 'go', href: `${P}/web` }, 'See the whole web')),
      roots.length > 0 && h('ol', { class: 'rows' }, roots.map((r) => line(r))),
      sample && h('div', {}, h('ol', { class: 'rows' }, line(sample, 'An example')), h('button', { class: 'quiet', onclick: () => { try { localStorage.setItem('no-example', '1'); } catch { /* it comes back next time */ } draw(); } }, 'Hide the example')));
  };
  return { group: 'sec:rabbit', level: 2, scene: sectionScene('rabbit'), title: 'Rabbit holes', show() { ui.setGalaxies(null); steps(['personal', P], ['rabbit holes']); bar('', 'rabbit'); draw(); fading(0.8, 0.2); off = store.onChange(draw); }, leave() { off?.(); unfade(); } };
}

export async function dig(up) { const e = { ...blank('rabbit'), ...(up ? { up } : {}) }; await store.keepDraft(e); location.hash = `${P}/edit/${e.id}`; }
async function keep() { for (const e of EXAMPLE) await store.save({ ...e, tags: [] }, { quiet: true }); store.sync(); dispatchEvent(new HashChangeEvent('hashchange')); }

export function roomPage(src, id, { actions } = {}) {
  let off, drawn, { rooms } = warren(src.list); const first = rooms.get(id);
  if (!first) return { group: 'sec:rabbit', level: 2, scene: tunnel({ id }), title: 'Not found', show() { ui.setGalaxies(null); steps(...src.home); ui.foot(); fill('page', h('div', { class: 'sky' }), h('p', { class: 'none' }, store.status.state === 'busy' ? 'Looking…' : 'This room is not here. It may have been filled in.')); if (src.own) off = store.onChange(() => { if (store.entry(id)) { off(); off = null; dispatchEvent(new HashChangeEvent('hashchange')); } }); }, leave() { off?.(); } };
  const order = first.root.order, at = order.indexOf(first), next = order[at + 1], back = order[at - 1];
  const draw = () => {
    if (src.own) { src = mine(); ({ rooms } = warren(src.list)); }
    const r = rooms.get(id); if (!r) return location.replace(`${P}/rabbit`);
    const e = r.e, near = connected(src.list, e).filter((o) => o.id !== r.up?.e.id && !r.kids.some((k) => k.e.id === o.id)), pics = src.own ? near.filter(isPhoto) : [], others = near.filter((o) => o.section === 'rabbit'), rest = near.filter((o) => o.section !== 'rabbit' && !isPhoto(o));
    const now = JSON.stringify([e.title, e.body, e.media, r.kids.map((k) => [k.e.id, k.e.title]), near.map((o) => [o.id, o.title])]); if (now === drawn) return; drawn = now;
    const door = (o, deep) => h('a', { class: 'door', href: src.room(o.id) }, sigil(o), h('span', {}, nameOf(o), deep && h('small', {}, deep)));
    const more = (k) => { const n = k.root.order.filter((x) => { let u = x.up; while (u && u !== k) u = u.up; return u === k; }).length; return n ? `${n} more below` : ''; };
    fill('page read hole', h('div', { class: 'gap' }), h('p', { class: 'depth' }, h('span', { class: 'plumb', 'aria-hidden': 'true' }, Array.from({ length: r.depth + 1 }, (_, i) => h('i', { class: i === r.depth ? 'on' : '' }))), down(r.depth)),
      article(e, { url: src.url, photos: pics, shared: !src.own, quiet: true }),
      r.kids.length > 0 && h('nav', { class: 'doors', 'aria-label': 'Go deeper' }, r.kids.map((k) => door(k.e, more(k)))),
      others.length > 0 && h('nav', { class: 'doors side', 'aria-label': 'Side tunnels' }, h('h3', {}, 'Side tunnels'), others.map((o) => { const t = rooms.get(o.id); return door(o, t && t.root !== r.root ? `In ${nameOf(t.root.e)}` : t ? down(t.depth) : ''); })),
      rest.length > 0 && h('section', { class: 'near' }, h('h3', {}, 'Connected'), rows(rest)),
      src.keep && h('div', { class: 'acts' }, h('div', {}, h('button', { class: 'go', onclick: (ev) => { ev.target.disabled = true; ev.target.textContent = 'Keeping…'; keep(); } }, 'Keep it'), h('span', { class: 'small' }, 'This is an example. Keeping it copies it into your rabbit holes, where you can change it and dig.'))),
      src.own && h('div', { class: 'dig' }, h('button', { class: 'go', onclick: () => dig(id) }, 'Dig deeper here')), src.own && actions?.(e));
  };
  const step = (r) => { if (r) location.hash = src.room(r.e.id); };
  const keys = (ev) => { if (ev.target.closest?.('input, textarea, select, audio, video, dialog') || document.querySelector('dialog[open]') || ev.ctrlKey || ev.metaKey || ev.altKey) return; if (ev.key === 'ArrowRight') step(next); if (ev.key === 'ArrowLeft') step(back); };
  return { group: 'room:' + id, level: 3 + first.depth, scene: tunnel(first.e, first.depth), dim: 0.75, title: nameOf(first.e), nextRoom: next,
    show() {
      ui.setGalaxies(null); steps(...src.home, ...(first.up ? [[nameOf(first.root.e).slice(0, 30), src.room(first.root.e.id)]] : []), [first.up ? down(first.depth) : nameOf(first.e).slice(0, 30)]);
      if (src.own) ui.dock?.({ section: 'rabbit', to: `${P}/new/rabbit/${id}`, label: 'Dig deeper here' });
      ui.foot(h('nav', { class: 'bar', 'aria-label': 'Around this hole' }, first.up ? h('a', { href: src.room(first.up.e.id) }, 'Back up') : null,
        next ? h('a', { class: 'write', href: src.room(next.e.id) }, next.up === first ? 'Fall deeper' : 'Next tunnel') : first.up && h('a', { class: 'write', href: src.room(first.root.e.id) }, 'Back to the surface'), h('a', { href: src.web(first.root.e.id) }, 'The web')));
      draw(); fading(0.75, 0.3); if (src.own) off = store.onChange(draw); document.addEventListener('keydown', keys);
    }, leave() { off?.(); unfade(); document.removeEventListener('keydown', keys); } };
}

/* ---------- the web ---------- */

const TINT = ['#ffe9a8', '#ffd23d', '#ff9a3c', '#ff4fa3', '#b03cff', '#5c6bff', '#22d8e0', '#2fe0a0'];     // the surface first, then each step down
const tint = (d) => TINT[Math.min(d, TINT.length - 1)];
export function webPage(src, focus) {
  let stop = () => {};
  return { group: src.own || src.keep ? 'sec:rabbit' : 'shared:web', level: 2, still: true, scene: sectionScene('rabbit'), dim: 0.05, title: 'The web', show() {
    ui.setGalaxies(null); if (src.own) ui.dock?.({ section: 'rabbit' }); steps(...src.home, ['the web']); ui.foot(focus ? h('nav', { class: 'bar' }, h('a', { class: 'write', href: src.room(focus) }, 'Fall in')) : '');
    const w = warren(src.list); if (!w.roots.length) return fill('page', h('div', { class: 'sky' }), h('p', { class: 'none' }, 'No rabbit holes yet. ', h('a', { href: `${P}/new/rabbit` }, 'Open the first one')));
    const c = h('canvas', { class: 'stars', tabindex: '0', role: 'img', 'aria-label': `${w.roots.length} rabbit holes with ${w.rooms.size} rooms. Each ring out from the middle is one step deeper. The Rabbit holes page lists them.` });
    const button = (t, name, f) => h('button', { type: 'button', 'aria-label': name, onclick: f }, t), view = {};
    fill('whole', c, h('div', { class: 'zoom' }, button('+', 'Closer', () => view.scale(1.5)), button('−', 'Further', () => view.scale(1 / 1.5)), button('All', 'See everything', () => view.all())), h('p', { class: 'legend small', role: 'status' })); stop = spin(c, w, src, focus, view);
  }, leave() { stop(); } };
}
function spin(c, w, src, focus, view) {
  const g = c.getContext('2d'), { holes, all } = weave(w), ptr = new Map(), legend = c.parentNode.querySelector('.legend'); let W0, H0, x0 = 0, y0 = 0, z = 1, goal = null, hot = null, moved = 0, frame, before = 0;
  const ties = []; for (const s of all.values()) for (const o of connected(src.list, s.r.e)) { const t = all.get(o.id); if (t && s.r.e.id < o.id && s.r.up?.e.id !== o.id && t.r.up?.e.id !== s.r.e.id) ties.push([s, t]); }
  const art = new Map(); for (const s of all.values()) art.set(s, new Path2D(mark(s.r.e).path));
  const glows = TINT.map((color) => { const k = document.createElement('canvas'); k.width = k.height = 64; const q = k.getContext('2d'), gr = q.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, color); gr.addColorStop(0.35, color + '55'); gr.addColorStop(1, color + '00'); q.fillStyle = gr; q.fillRect(0, 0, 64, 64); return k; });
  // A tunnel follows the winding of the web, so it is drawn through the in-between angles.
  const path = (s) => { const p = all.get(s.r.up.e.id), o = s.hole, pts = []; let d = s.turn - p.turn; if (p.r.depth === 0) d = WIND; for (let i = 0; i <= 10; i++) { const f = i / 10, a = s.turn - d * (1 - f) ** 1.6, R = p.R + (s.R - p.R) * f; pts.push([o.x + Math.cos(a) * R, o.y + Math.sin(a) * R]); } return pts; };
  const lines = [...all.values()].filter((s) => s.r.up).map((s) => [s, path(s)]);
  // Each ring says how deep it is in the widest gap between its rooms.
  for (const o of holes) o.says = o.rings.map((_, k) => { const t = [...o.spots.values()].filter((s) => s.r.depth === k).map((s) => ((s.turn % 6.2832) + 6.2832) % 6.2832).sort((a, b) => a - b); let best = 1.57, wide = 0; t.forEach((a, i) => { const gap = i + 1 < t.length ? t[i + 1] - a : t[0] + 6.2832 - a; if (gap > wide) { wide = gap; best = a + gap / 2; } }); return best; });
  const X = (x) => (x - x0) * z + W0 / 2, Y = (y) => (y - y0) * z + H0 / 2;
  const fit = (list) => { let a = Infinity, b = Infinity, d = -Infinity, e = -Infinity; for (const o of list) { a = Math.min(a, o.x - o.size); d = Math.max(d, o.x + o.size); b = Math.min(b, o.y - o.size); e = Math.max(e, o.y + o.size); } return { x: (a + d) / 2, y: (b + e) / 2, z: Math.min(1.8, W0 / (d - a), (H0 - 170) / (e - b)) }; };
  const draw = (t) => {
    const dt = Math.min(0.05, (t - before) / 1000 || 0); before = t;
    if (goal) { const k = calm.matches ? 1 : 1 - Math.exp(-dt * 4); z *= (goal.z / z) ** k; x0 += (goal.x - x0) * k; y0 += (goal.y - y0) * k; if (k === 1 || Math.abs(Math.log(goal.z / z)) < 0.003 && Math.hypot(goal.x - x0, goal.y - y0) * z < 0.5) goal = null; }
    const d = c.width / W0; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W0, H0); g.lineJoin = 'round';
    const lit = new Set(); for (let r = hot?.r; r; r = r.up) lit.add(r);
    for (const o of holes) for (let k = 1; k < o.rings.length; k++) {                // the strands that run across, sagging like a real web
      g.strokeStyle = tint(k); g.globalAlpha = 0.13; g.lineWidth = 1; g.beginPath(); const R = o.rings[k], n = 12;
      for (let i = 0; i <= n; i++) { const a = i / n * 6.2832 + k * WIND, m = a - 3.1416 / n; i ? g.quadraticCurveTo(X(o.x + Math.cos(m) * R * 0.9), Y(o.y + Math.sin(m) * R * 0.9), X(o.x + Math.cos(a) * R), Y(o.y + Math.sin(a) * R)) : g.moveTo(X(o.x + Math.cos(a) * R), Y(o.y + Math.sin(a) * R)); } g.stroke();
      if (RING * z > 70) { g.globalAlpha = 0.6; g.fillStyle = tint(k); g.font = '13px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(`${k} down`, X(o.x + Math.cos(o.says[k]) * R), Y(o.y + Math.sin(o.says[k]) * R) + 4); }
    }
    for (const [a, b] of ties) { const on = a === hot || b === hot, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, far = a.hole !== b.hole, bend = far ? 0.16 : 0.3; g.strokeStyle = on ? '#fff' : '#7df0d2'; g.globalAlpha = on ? 0.95 : 0.5; g.lineWidth = on ? 2 : 1.2; g.setLineDash([2, 6]); g.lineDashOffset = -t / 90; g.beginPath(); g.moveTo(X(a.x), Y(a.y)); g.quadraticCurveTo(X(mx - (b.y - a.y) * bend), Y(my + (b.x - a.x) * bend), X(b.x), Y(b.y)); g.stroke(); } g.setLineDash([]);
    for (const [s, pts] of lines) {
      const on = lit.has(s.r); g.strokeStyle = on ? '#fff' : tint(s.r.depth); g.globalAlpha = on ? 0.95 : 0.55; g.lineWidth = on ? 2.4 : Math.max(0.8, 1.8 * Math.min(1, z)); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.stroke();
      const f = (t / 2600 + s.turn) % 1 * 10, i = Math.floor(f), q = pts[i + 1] || pts[i], x = pts[i][0] + (q[0] - pts[i][0]) * (f - i), y = pts[i][1] + (q[1] - pts[i][1]) * (f - i); g.globalAlpha = 0.9; g.drawImage(glows[Math.min(7, s.r.depth)], X(x) - 5, Y(y) - 5, 10, 10);     // something always falling
    }
    for (const s of all.values()) {
      const x = X(s.x), y = Y(s.y); if (x < -80 || y < -80 || x > W0 + 80 || y > H0 + 80) continue;
      const k = Math.min(1.5, Math.max(0.22, z)) * (s.r.depth ? 0.85 : 1.5), q = 40 * k; g.globalAlpha = lit.size && !lit.has(s.r) ? 0.45 : 0.85; g.drawImage(glows[Math.min(7, s.r.depth)], x - q, y - q, q * 2, q * 2);
      g.globalAlpha = 1; g.save(); g.translate(x, y); if (!calm.matches) g.rotate(t / 9000 * (s.r.depth % 2 ? 1 : -1)); g.scale(k, k); g.strokeStyle = s === hot || s.r.e.id === focus ? '#fff' : tint(s.r.depth); g.lineWidth = 1.5 / k; g.stroke(art.get(s)); g.restore();
    }
    g.textAlign = 'center'; g.lineJoin = 'round';
    for (const s of all.values()) {
      const big = s.r.depth === 0; if (!big && s !== hot && RING * z < 78) continue; const x = X(s.x), y = Y(s.y); if (x < -90 || y < -40 || x > W0 + 90 || y > H0 + 40) continue;
      const name = nameOf(s.r.e), cut = big ? 40 : 24, text = name.length > cut && s !== hot ? name.slice(0, cut - 2).trimEnd() + '…' : name, drop = Math.min(1.5, Math.max(0.22, z)) * (big ? 24 : 14) + 16; g.font = big ? '18px "Iowan Old Style", Palatino, Georgia, serif' : '13px system-ui, sans-serif';
      g.lineWidth = 4; g.strokeStyle = '#020104'; g.strokeText(text, x, y + drop); g.fillStyle = s === hot ? '#fff' : big ? '#f6f4fa' : '#cfccd9'; g.fillText(text, x, y + drop);
    }
    frame = calm.matches && !goal ? 0 : requestAnimationFrame(draw);
  };
  const kick = () => { if (!frame) frame = requestAnimationFrame(draw); };
  const size = () => { const first = !W0; W0 = c.clientWidth; H0 = c.clientHeight; const d = Math.min(2, devicePixelRatio || 1); c.width = W0 * d; c.height = H0 * d; if (first) { const o = focus && all.get(focus)?.hole, f = fit(o ? [o] : holes); x0 = f.x; y0 = f.y; z = f.z * 0.55; goal = f; } kick(); };
  const at = (x, y) => [...all.values()].map((s) => [Math.hypot(X(s.x) - x, Y(s.y) - y), s]).sort((a, b) => a[0] - b[0]).find(([d, s]) => d < Math.max(22, (s.r.depth ? 16 : 28) * z))?.[1];
  const scale = (k, x = W0 / 2, y = H0 / 2) => { goal = null; const n = Math.min(4, Math.max(0.05, z * k)), wx = (x - W0 / 2) / z + x0, wy = (y - H0 / 2) / z + y0; z = n; x0 = wx - (x - W0 / 2) / z; y0 = wy - (y - H0 / 2) / z; kick(); };
  const light = (s) => { if (s === hot) return; hot = s; c.style.cursor = s ? 'pointer' : 'grab'; legend.textContent = s ? `${nameOf(s.r.e)}, ${down(s.r.depth).toLowerCase()}` : ''; kick(); };
  const pos = (ev) => { const b = c.getBoundingClientRect(); return [ev.clientX - b.left, ev.clientY - b.top]; }, spread = () => { const p = [...ptr.values()]; return Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]); };
  c.onpointerdown = (ev) => { c.setPointerCapture(ev.pointerId); ptr.set(ev.pointerId, pos(ev)); moved = ptr.size > 1 ? 99 : 0; goal = null; };
  c.onpointermove = (ev) => { const p = pos(ev), last = ptr.get(ev.pointerId); if (!last) { light(at(...p)); return; } if (ptr.size === 2) { const was = spread(); ptr.set(ev.pointerId, p); scale(spread() / (was || 1), ...p); } else { x0 -= (p[0] - last[0]) / z; y0 -= (p[1] - last[1]) / z; moved += Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]); ptr.set(ev.pointerId, p); kick(); } };
  c.onpointerup = (ev) => { const p = pos(ev); ptr.delete(ev.pointerId); if (moved < 9) { const s = at(...p); if (s) location.hash = src.room(s.r.e.id); } };
  c.onpointercancel = (ev) => ptr.delete(ev.pointerId);
  c.addEventListener('wheel', (ev) => { ev.preventDefault(); scale(Math.exp(-ev.deltaY * 0.0015), ...pos(ev)); }, { passive: false });
  const keys = (ev) => { const m = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -60], ArrowDown: [0, 60] }[ev.key]; if (m) { ev.preventDefault(); x0 += m[0] / z; y0 += m[1] / z; kick(); } else if (ev.key === '+' || ev.key === '=') scale(1.3); else if (ev.key === '-') scale(1 / 1.3); }; c.addEventListener('keydown', keys);
  Object.assign(view, { scale: (k) => scale(k), all: () => { goal = fit(holes); kick(); } });
  addEventListener('resize', size); size(); return () => { cancelAnimationFrame(frame); removeEventListener('resize', size); };
}
// A hole someone was sent: the same rooms, without anything private around them.
export function sharedHole(data, gist, code, urls) {
  const list = [data, ...data.parts].map((p, i) => ({ id: p.seed, section: 'rabbit', title: p.title, body: p.body.replace(/\[\[([^[\]\n]+)\]\]/g, '$1'), date: p.date, look: p.look ?? undefined, up: i ? p.up : undefined, links: p.links || [], tags: [], media: p.media, created: String(i).padStart(5, '0') }));
  const base = `#/s/${gist}/${code}`; return { list, top: data.seed, room: (id) => (id === data.seed ? base : `${base}/${id}`), web: () => `${base}/web`, home: [], own: false, url: (f) => urls.get(f) };
}
