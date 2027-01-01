// Where you are and how you get from place to place. The address after the # is the map:
// #/  the universe, #/projects/wheelbite  a project, #/personal/...  the private part.
import { sky, make, SHAPE } from './sky.js';

export const $ = (id) => document.getElementById(id);
// Small element maker. Text always goes in as text, never as HTML.
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') el.style.cssText = v;
    else if (k === 'value') el.value = v;                     // as an attribute it would do nothing on a textarea
    else if (k in el && k !== 'list' && k !== 'form' && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k === 'className' ? 'class' : k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter((x) => x !== null && x !== undefined && x !== false));
  return el;
}

const PROJECTS = [
  { id: 'lookahead', name: 'Lookahead', about: 'Smart cube trainer', url: '/lookahead/', color: '#5cc8ff', act: 1.5,
    scene: make({ shape: SHAPE.cube, pal: ['#5cc8ff', '#ffffff', '#8a7bff', '#2f6bff', '#5cf0e0'], tilt: 0.52, melt: 0.008, trails: 0.15, spin: 0.22 }) },
  { id: 'openfile', name: 'Openfile', about: 'Chess opening trainer', url: 'https://github.com/lukenapier/openfile-chess-trainer', color: '#8dff6a', act: 1.9,
    scene: make({ shape: SHAPE.chess, pal: ['#2fe08a', '#d9ff8a', '#fff0c0', '#9a6bff', '#3c7dff'], tilt: 0.2, melt: 0.008, trails: 0.2, spin: 0.35 }) },
  { id: 'wheelbite', name: 'Wheelbite', about: 'Electric longboard builder', url: '/wheelbite/', color: '#ff8b38', act: 1.5,
    scene: make({ shape: SHAPE.board, pal: ['#ff8b38', '#ffd08a', '#ff3d7f', '#a873ff', '#ff6a1a'], tilt: 0.5, melt: 0.008, trails: 0.25, faces: true, yaw: 0.55, sway: 0.35 }) },
];

export const phone = matchMedia('(max-width: 720px)');
const wide = () => innerWidth / innerHeight > 1.15;
// Positions run from -1 to 1 across and up the screen. size is in half screen heights.
const SPOTS = {
  home: () => (wide() ? [[-0.72, 0.36, 0.2], [-0.72, -0.4, 0.2]] : [[-0.5, 0.72, 0.13], [0.5, -0.7, 0.13]]),
  projects: () => (wide() ? [[-0.74, 0.52, 0.15], [-0.8, -0.02, 0.15], [-0.74, -0.56, 0.15]] : [[-0.64, 0.74, 0.1], [0, 0.78, 0.1], [0.64, 0.74, 0.1]]),
  personal: () => (wide() ? [[-0.68, 0.62, 0.14], [-0.82, 0.08, 0.14], [-0.68, -0.48, 0.14], [0.68, 0.62, 0.14], [0.82, 0.08, 0.14], [0.68, -0.48, 0.14], [0, 0.74, 0.11]]
    : [[-0.64, 0.7, 0.085], [0, 0.76, 0.085], [0.64, 0.7, 0.085], [-0.7, -0.36, 0.085], [-0.25, -0.5, 0.085], [0.25, -0.5, 0.085], [0.7, -0.36, 0.085]]),
};

/* ---------- galaxies and their names ---------- */

let shown = { kind: null, list: [] };
function setGalaxies(kind, list = []) {
  shown = { kind, list };
  $('galaxies').replaceChildren(...list.map((g) => {
    const a = h('a', { href: g.href, style: `--c:${g.color}`, title: g.about, 'aria-current': g.on ? 'true' : undefined }, h('span', {}, g.name));
    const on = () => sky.hover(g.key), off = () => sky.hover(shown.list.find((x) => x.on)?.key);
    a.addEventListener('pointerenter', on); a.addEventListener('focus', on); a.addEventListener('pointerleave', off); a.addEventListener('blur', off);
    if (g.click) a.addEventListener('click', (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); if (!a.held) g.click(); a.held = false; });
    if (g.hold) {
      let timer;
      a.addEventListener('pointerdown', (e) => { a.held = false; if (e.pointerType !== 'mouse') timer = setTimeout(() => { a.held = true; g.hold(); }, 550); });
      for (const t of ['pointerup', 'pointercancel', 'pointerleave']) a.addEventListener(t, () => clearTimeout(timer));
      a.addEventListener('contextmenu', (e) => { e.preventDefault(); if (e.pointerType !== 'touch') g.hold(); });
    }
    return a;
  }));
  place();
  sky.hover(list.find((x) => x.on)?.key);
}
function place() {
  const { kind, list } = shown, spots = kind ? SPOTS[kind]() : [];
  sky.galaxies(list.map((g, i) => ({ key: g.key, color: g.color, seed: i + 1 + (g.seed || 0), x: spots[i][0], y: spots[i][1], size: spots[i][2] * (1 + (g.grow || 0)), glow: g.on ? 1.5 : 0.75, goal: g.on ? 1.5 : 0.75 })));
  [...$('galaxies').children].forEach((a, i) => {
    const [x, y, s] = spots[i], r = Math.max(34, s * innerHeight / 2);
    Object.assign(a.style, { left: (x + 1) / 2 * innerWidth + 'px', top: (1 - y) / 2 * innerHeight - r + 'px', width: Math.max(88, r * 2) + 'px', paddingTop: r * 2 + 'px' });
  });
}
addEventListener('resize', place);

/* ---------- places ---------- */

let leaving = false;
const jump = (url) => { location.href = url; };
async function launch(p) {
  if (leaving) return; leaving = true;
  await sky.act(p.act);
  document.body.classList.add('diving');
  sky.dive(p.scene, { swap: () => { document.body.classList.add('gone'); jump(p.url); } });
}
const trail = (...steps) => { $('trail').hidden = !steps.length; $('trail').replaceChildren(...steps.flatMap(([name, href], i) => [i ? h('i', { 'aria-hidden': 'true' }, '/') : '', href ? h('a', { href }, name) : h('span', { 'aria-current': 'page' }, name)])); };
const foot = (...kids) => $('foot').replaceChildren(...kids);
const empty = () => { $('room').replaceChildren(); $('room').className = ''; };

const home = () => ({
  group: 'home', level: 0, scene: null, title: 'lucashole',
  show() {
    setGalaxies('home', [
      { key: 'projects', name: 'Projects', about: 'Things I built', href: '#/projects', color: '#ff9a3c', seed: 4 },
      { key: 'personal', name: 'Personal', about: 'Private', href: '#/personal', color: '#a06bff', seed: 9 },
    ]);
    trail(); empty(); foot(h('h1', {}, 'lucashole'));
  },
});

function projects(id) {
  const p = PROJECTS.find((x) => x.id === id) || PROJECTS[0];
  return {
    group: 'projects', level: 1, scene: p.scene, title: p.name, tap: (how) => (how === 'hold' ? jump(p.url) : launch(p)),
    show() {
      setGalaxies('projects', PROJECTS.map((x, i) => ({
        key: x.id, name: x.name, about: x.about, href: x.url, color: x.color, on: x === p, seed: i * 3 + 20,
        click: () => (x === p ? launch(p) : location.replace('#/projects/' + x.id)), hold: () => jump(x.url),
      })));
      trail(['lucashole', '#/'], ['projects']); empty();
      foot(h('a', { class: 'homeward', href: '#/' }, 'Home'), h('a', { class: 'open', href: p.url, style: `--c:${p.color}`, onclick: (e) => { if (!e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); launch(p); } } }, `Open ${p.name}`));
    },
  };
}

/* ---------- getting around ---------- */

let here = null, turn = 0;
export async function go() {
  const mine = ++turn, parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  let next;
  if (parts[0] === 'projects') next = projects(parts[1]);
  else if (['personal', 'pair', 's'].includes(parts[0])) {
    try { next = await (await import('./personal/personal.js')).plan(parts); }
    catch (e) { console.error(e); next = { group: 'personal', level: 1, scene: null, title: 'lucashole', show() { setGalaxies(null); trail(['lucashole', '#/']); foot(); $('room').className = 'gate'; $('room').replaceChildren(h('p', {}, e.code ? e.message : 'This part did not load. Check your connection and refresh the page.')); } }; }
    if (mine !== turn) return;
    if (next.redirect) return location.replace(next.redirect);
  } else next = home();

  const from = here; here = next; manifest(parts[0] === 'pair');
  const beside = phone.matches && from && from.level === next.level && from.group.startsWith('sec:') && next.group.startsWith('sec:');      // swiping between sections should not feel like a journey
  const show = () => {
    document.body.classList.remove('diving', 'gone'); document.body.dataset.place = next.group.split(':')[0];
    document.title = next.title === 'lucashole' ? next.title : `${next.title} · lucashole`;
    $('edit').hidden = next.group !== 'home' || !sky.ok;
    from?.leave?.(); $('room').scrollTop = 0; document.body.classList.remove('docked', 'stripped', 'bare'); sky.head(null);
    sky.pulse(0); sky.pins(next.pins || []); sky.open(next.open ?? true); sky.dim(next.dim ?? 1); sky.tap(next.tap || null);
    next.show();
    if (from) ($('room').querySelector('[autofocus]') || (next.group === 'home' || next.group === 'projects' ? null : $('room')))?.focus({ preventScroll: true });
  };
  if (!from || from.group === next.group || next.still || beside) { sky.morph(next.scene); show(); return; }
  document.body.classList.add('diving');
  sky.dive(next.scene, { back: next.level < from.level, swap: () => { if (here === next) show(); } });
}
export const ui = { setGalaxies, trail, foot, dock: null };

// The app card for home screens. The page that carries a phone's key leaves it out, so that icon opens that very page.
function manifest(off) {
  const has = document.querySelector('link[rel=manifest]'); if (off) has?.remove(); else if (!has) document.head.append(h('link', { rel: 'manifest', href: '/app.webmanifest' }));
}
// Where the page ends when a keyboard is up, for browsers that lay it on top.
const keys = () => { const v = visualViewport; document.documentElement.style.setProperty('--kb', `${v && v.scale === 1 ? Math.max(0, Math.round(innerHeight - v.height - v.offsetTop)) : 0}px`); };
visualViewport?.addEventListener('resize', keys); visualViewport?.addEventListener('scroll', keys);
// Sideways over the shape goes from project to project.
let down = null; $('sky').addEventListener('pointerdown', (e) => { down = e.pointerType === 'touch' && e.isPrimary ? [e.clientX, e.clientY, e.timeStamp] : null; });
$('sky').addEventListener('pointerup', (e) => {
  if (!down || here?.group !== 'projects') return; const dx = e.clientX - down[0], quick = e.timeStamp - down[2] < 700; if (!quick || Math.abs(dx) < 70 || Math.abs(dx) < 2 * Math.abs(e.clientY - down[1])) return;
  const at = PROJECTS.findIndex((p) => p.scene === here.scene), next = PROJECTS[at + (dx < 0 ? 1 : -1)]; if (next) location.replace('#/projects/' + next.id);
});
$('room').addEventListener('scroll', () => sky.rest(), { passive: true, capture: true }); document.addEventListener('input', () => sky.rest(900));

addEventListener('hashchange', go);
addEventListener('pageshow', (e) => { if (e.persisted) { leaving = false; sky.calm(); document.body.classList.remove('diving', 'gone'); } });   // came back with the back button
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || document.querySelector('dialog[open]') || here?.group === 'home' || !$('panel').hidden) return;
  const up = [...$('trail').querySelectorAll('a')].at(-1); if (up && !e.target.closest('input, textarea')) location.hash = up.hash;
});
// The shape sits behind the page, so scrolling over it still scrolls the page.
$('sky').addEventListener('wheel', (e) => { $('room').scrollTop += e.deltaY; }, { passive: true });
go();
