// Every entry gets a universe of its own, grown from its id. Rerolling just changes the seed.
import { make, SHAPE, PALETTES } from '../sky.js';
import { hash, rng } from './text.js';

const SCENES = {
  journal: { shape: SHAPE.jellyfish, palette: 2 },
  travel: { shape: SHAPE.globe, pal: ['#1fe0a0', '#b6ff6a', '#35d0ff', '#2f6bff', '#25f0c8'], tilt: -0.1, melt: 0.008, trails: 0.2, spin: 0.05 },
  rabbit: { shape: SHAPE.spiral, palette: 1, twist: 1.9, folds: 3, tilt: 0.5 },
  duende: { shape: SHAPE.flower, palette: 0 },
  palabras: { shape: SHAPE.serpents, palette: 3 },
  photos: { shape: SHAPE.torus, pal: ['#b88cff', '#ff6ad0', '#6a5cff', '#36c8ff', '#f0b0ff'], cycles: true },
};
export const sectionScene = (id) => make(SCENES[id]);
// It only ever looks straight back at you: dragging does not turn it.
export const eye = () => make({ shape: SHAPE.eye, pal: ['#22d8e0', '#3c78ff', '#b03cff', '#ffab4a', '#2fe0a0'], cycles: false, folds: 7, twist: 1, tilt: 0, melt: 0.012, trails: 0.3, faces: true, sway: 0, lock: true });
export const world = () => sectionScene('travel');
export function lookOf(e) {
  const r = rng(hash(`${e.seed || e.id}:${e.look ?? 0}`)), shape = Math.floor(r() * 6);
  return make({ shape, palette: Math.floor(r() * PALETTES.length), folds: 2 + Math.floor(r() * 9), mirrors: r() < 0.5 ? 1 : 2 + Math.floor(r() * 6), twist: 0.4 + r() * 1.3, melt: 0.05 + r() ** 2 * 0.5, trails: 0.3 + r() * 0.5 });
}
// A small drawn mark for the same seed, used in lists and as a star.
const marks = new Map();
export function mark(e) {
  const k = `${e.id}:${e.look ?? 0}`;
  if (marks.has(k)) return marks.get(k);
  const r = rng(hash(k)), n = 2 + Math.floor(r() * 7), d = 1 + Math.floor(r() * 5), b = 0.25 + r() * 0.6, hue = lookOf(e).pal; let path = '';
  for (let i = 0; i <= 180; i++) { const t = i / 180 * Math.PI * 2, q = (1 + b * Math.cos(n * t)) / (1 + b), a = t + 0.5 * Math.sin(d * t) * b; path += `${i ? 'L' : 'M'}${(Math.cos(a) * q * 15).toFixed(1)} ${(Math.sin(a) * q * 15).toFixed(1)}`; }
  const out = { path: path + 'Z', color: hue[Math.floor(r() * 2)], color2: hue[2 + Math.floor(r() * 3)] };
  marks.set(k, out); return out;
}
// Every room of a rabbit hole is its own stretch of tunnel. Deeper ones are tighter wound.
export function tunnel(e, depth = 0) {
  const r = rng(hash(`${e.seed || e.id}:${e.look ?? 0}:hole`));
  return make({ shape: SHAPE.hole, palette: Math.floor(r() * PALETTES.length), cycles: true, folds: 3 + Math.floor(r() * 7), mirrors: 1, twist: (r() < 0.5 ? -1 : 1) * (0.3 + r() * 0.8 + Math.min(1.2, depth * 0.12)), tilt: 0, melt: 0.04 + r() * 0.3, trails: 0.3, faces: true, sway: 0.06 });
}
