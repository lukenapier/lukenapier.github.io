// Draws the underside of a build, to scale: one SVG unit is one millimetre.
import { errorsIn, motorsAtTail, is4wd } from './fit.js';

// Half-outlines from the middle (0) to the nose (1): [distance, half-width].
const SHAPES = {
  top: [[0, 1], [0.35, 0.99], [0.6, 0.93], [0.8, 0.78], [0.92, 0.5], [0.985, 0.2], [1, 0]],
  mini: [[0, 0.98], [0.3, 1], [0.6, 0.97], [0.8, 0.86], [0.93, 0.64], [0.99, 0.3], [1, 0]],
  mtb: [[0, 1], [0.3, 0.99], [0.55, 0.9], [0.72, 0.62], [0.86, 0.5], [0.97, 0.42], [1, 0]],
  bracket: [[0, 1], [0.35, 0.99], [0.55, 0.92], [0.68, 0.7], [0.73, 0.4], [0.74, 0]],
};
const cutShape = (t) => [[0, 1], [t - 0.36, 0.99], [t - 0.23, 0.9], [t - 0.14, 0.52], [t - 0.06, 0.38], [t + 0.05, 0.38], [Math.min(t + 0.12, 0.94), 0.44], [0.985, 0.3], [1, 0]];

function smooth(points) {
  const n = points.length;
  let d = `M${points[0].map((v) => v.toFixed(1))}`;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((k) => points[(i + k + n) % n]);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${[c1, c2, p2].map((p) => p.map((v) => v.toFixed(1))).join(' ')}`;
  }
  return d + 'Z';
}

const halfShape = (deck) => (deck.shape === 'cut' ? cutShape(Math.min(0.86, deck.wbMax / deck.length)) : SHAPES[deck.shape]);

/** Half-width of the deck in mm at a distance from the middle, for the 3D model. Same curve as outline(). */
const curves = new WeakMap();
export function widthAt(deck, x) {
  if (!curves.has(deck)) {
    const pts = halfShape(deck).map(([t, w]) => [t * deck.length / 2, w * deck.width / 2]), n = pts.length - 1;
    const at = (i) => (i < 0 ? [-pts[1][0], pts[1][1]] : i > n ? [pts[n - 1][0], -pts[n - 1][1]] : pts[i]);
    const line = [pts[0]];
    for (let i = 0; i < n; i++) for (let k = 1; k <= 24; k++) {
      const t = k / 24, [p, q, r, s] = [-1, 0, 1, 2].map((j) => at(i + j));
      line.push([0, 1].map((c) => q[c] + 0.5 * t * (r[c] - p[c] + t * (2 * p[c] - 5 * q[c] + 4 * r[c] - s[c] + t * (3 * (q[c] - r[c]) + s[c] - p[c])))));
    }
    curves.set(deck, line);
  }
  const line = curves.get(deck), d = Math.abs(x);
  const i = line.findIndex((p) => p[0] >= d);
  if (i < 1) return i === 0 ? line[0][1] : 0;
  const [u, v] = [line[i - 1], line[i]];
  return Math.max(0, u[1] + (v[1] - u[1]) * (d - u[0]) / (v[0] - u[0] || 1));
}
/** Where the wood ends, which is short of the trucks on a bracket deck. */
export const deckEnd = (deck) => halfShape(deck).at(-1)[0] * deck.length / 2;
export const GHOST = { length: 960, width: 230, wbMax: 720, shape: 'top', mount: 'top', flex: 'medium' };

function outline(deck) {
  const half = halfShape(deck);
  const pts = half.map(([x, w]) => [x * deck.length / 2, w * deck.width / 2]);
  const flip = (sx, sy) => pts.map(([x, y]) => [x * sx, y * sy]);
  // Walk clockwise, without doubling up the shared middle and tip points.
  return smooth([
    ...flip(1, -1),
    ...flip(1, 1).reverse().slice(1),
    ...flip(-1, 1).slice(1),
    ...flip(-1, -1).reverse().slice(1, -1),
  ]);
}

const rect = (x, y, w, h, r, attrs) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${r}" ${attrs}/>`;

export function drawBoard(b, { interactive = false, active = null, label = '' } = {}) {
  const deck = b.deck || GHOST;
  const bad = new Set(errorsIn(b).flatMap((e) => e.slots));
  const ax = deck.wbMax / 2;
  const hanger = b.trucks?.hanger || 184;
  const uid = 'b' + Math.random().toString(36).slice(2, 8);
  const group = (slot, name, inner, picked = !!b[slot]) => {
    const cls = `pt pt-${slot}${picked ? '' : ' ghost'}${bad.has(slot) && picked ? ' bad' : ''}${active === slot ? ' on' : ''}`;
    return interactive
      ? `<g class="${cls}" data-slot="${slot}"><title>${name}</title>${inner}</g>`
      : `<g class="${cls}">${inner}</g>`;
  };

  let deckArt = `<path d="${outline(deck)}" class="wood"/>`;
  if (b.deck) {
    const lines = Array.from({ length: 9 }, (_, i) => {
      const y = (i - 4) * deck.width / 9;
      const wob = 5 + (i * 7) % 6;
      return `<path d="M${-deck.length / 2} ${y}C${-deck.length / 4} ${y - wob} ${-60} ${y + wob} 0 ${y}S${deck.length / 4} ${y - wob} ${deck.length / 2} ${y + wob / 2}"/>`;
    }).join('');
    deckArt = `<defs><clipPath id="${uid}"><path d="${outline(deck)}"/></clipPath></defs>${deckArt}<g class="grain" clip-path="url(#${uid})">${lines}</g>`;
  }

  const wheelDia = b.wheels?.dia || 85, kind = b.motors?.kind;
  const face = b.wheels?.face || 56;
  const air = b.wheels?.core === 'at';
  let trucks = '', wheels = '', motors = '', drive = '';
  for (const side of [-1, 1]) {
    const x = side * ax;
    trucks += rect(x - 42, -30, 84, 60, 8, 'class="metal-dark"') + rect(x - 13, -hanger / 2, 26, hanger, 9, 'class="metal"') +
      rect(x - 4, -hanger / 2 - face - 12, 8, hanger + 2 * face + 24, 3, 'class="axle"') + `<circle cx="${x}" cy="0" r="11" class="bolt"/>`;
    for (const s of [-1, 1]) {
      const y = s > 0 ? hanger / 2 + 6 : -hanger / 2 - 6 - face;
      if (kind === 'hub' && side < 0) {               // the motor is the wheel
        const d = b.motors.hub;
        motors += rect(x - d / 2, y, d, face, 9, 'class="urethane"') + rect(x - d / 2, y + (s > 0 ? face * 0.45 : 0), d, face * 0.55, 6, 'class="can"');
        continue;
      }
      wheels += rect(x - wheelDia / 2, y, wheelDia, face, air ? 20 : 11, 'class="urethane"');
      if (air) for (let i = 1; i < 8; i++) wheels += rect(x - wheelDia / 2 + (i * wheelDia) / 8 - 2, y + 6, 4, face - 12, 2, 'class="tread"');
      else wheels += rect(x - wheelDia / 2, y + face * 0.42, wheelDia, face * 0.16, 0, 'class="shine"');
    }
  }
  // Motors and drives live on the back truck, and on the front one too with four-wheel drive.
  const dir = motorsAtTail(b) ? -1 : 1;
  const mx = -ax + dir * 76;
  const can = b.motors?.can || 54;
  for (const end of is4wd(b) ? [1, -1] : [1]) for (const s of kind === 'hub' ? [] : [-1, 1]) {
    const flip = end < 0 ? 'transform="scale(-1 1)"' : '';
    const outer = s * (hanger / 2 - 8);
    const y = s > 0 ? outer - 14 - can : outer + 14;
    const dia = b.motors?.dia || 63;
    const cx = kind === 'direct' ? -ax : mx;
    motors += `<g ${flip}>` + rect(cx - dia / 2, y, dia, can, 7, 'class="can"') +
      [0.25, 0.5, 0.75].map((f) => rect(cx - dia / 2 + 5, y + can * f - 1.5, dia - 10, 3, 1, 'class="fin"')).join('') + '</g>';
    if (kind) continue;
    const dy = s > 0 ? outer - 12 : outer;
    drive += `<g ${flip}>` + rect(dir > 0 ? -ax - 32 : -ax - 102, dy, 134, 12, 6, b.drive?.type === 'gear' ? 'class="gearbox"' : 'class="belt"') + '</g>';
  }

  let box = '', cells = '', esc = '';
  const encL = b.enclosure?.length || Math.min(500, deck.wbMax - 130);
  const encW = Math.min(b.enclosure?.width || 190, deck.width - 12);
  if (b.enclosure?.split) box = rect(-encL / 2, -encW / 2, 140, encW, 16, 'class="box"') + rect(-encL / 2 + 146, -70, 14, 140, 2, 'class="bridge"') + rect(-encL / 2 + 166, -encW / 2, encL - 166, encW, 16, 'class="box"');
  else box = rect(-encL / 2, -encW / 2, encL, encW, 18, 'class="box"');
  const right = encL / 2 - 10;
  if (b.battery) {
    const L = b.battery.length, cols = Math.max(4, Math.round(L / 24)), rows = 2;
    const cw = L / cols, ch = 170 / rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells += rect(right - L + c * cw + 1.5, -85 + r * ch + 2, cw - 3, ch - 4, 6, 'class="cell"');
  } else cells = rect(right - 260, -80, 260, 160, 10, 'class="cell"');
  for (let n = 0; n < (is4wd(b) ? 2 : 1); n++) {
    const x0 = -encL / 2 + 12 + n * 128;
    esc += rect(x0, -50, 118, 100, 8, 'class="esc"') + [0, 1, 2, 3, 4].map((i) => rect(x0 + 14 + i * 20, -40, 8, 80, 2, 'class="fin"')).join('');
  }

  const W = 1280, H = 470;
  const dim = b.deck ? `<g class="dim"><path d="M${-ax} 214H${ax}M${-ax} 206v16M${ax} 206v16"/><text x="0" y="209" text-anchor="middle">${Math.round(deck.wbMax)}mm wheelbase</text></g>` : '';
  return `<svg class="board" viewBox="${-W / 2} ${-H / 2} ${W} ${H}" role="img" aria-label="${label || 'Underside of the board, drawn to scale'}">
    ${group('deck', 'Deck', deckArt)}
    ${group('enclosure', 'Enclosure', box)}
    ${group('battery', 'Battery', cells)}
    ${group('esc', 'ESC', esc)}
    ${group('trucks', 'Trucks', trucks)}
    ${group('motors', 'Motors', motors)}
    ${kind ? '' : group('drive', 'Drive', drive)}
    ${group('wheels', 'Wheels', wheels)}
    ${dim}</svg>`;
}
