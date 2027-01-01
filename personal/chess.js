// Chess: a game on a board made of dust, its lines and your words around it.
// boardView() works on its own, so shared links can use it too. The pages below it need the store.
import { sky, make, SHAPE } from '../sky.js';
import { h, ui } from '../universe.js';
import * as store from './store.js';
import { blank, sectionOf, nameOf, newest, plain, tagsOf, tagCounts, connected, hash, rng, today } from './text.js';
import { room, P, calm, fill, day, svg, said, steps, bar, tagLink, fading, unfade, prose } from './ui.js';
import { START, GLYPHS, sqName, sq, fromFen, toFen, legal, ending, inCheck, kingOf, fromSan, parsePgn, toPgn, newGame, addMove, pathOf, lineFrom, mainLine, inMain, moveNumber, merge, mentions, chance, scoreText, material, turningPoint, clock, readPaste, about } from './chess-rules.js';

export const chessScene = make({ shape: SHAPE.chess, pal: ['#d8f06a', '#f4ffd0', '#5fe0b0', '#8a6bff', '#3c5dff'], tilt: 0.2, melt: 0.008, trails: 0.2, spin: 0.16 });

/* ---------- pieces ---------- */

// Each piece: its outline, then the lines drawn inside it. 40 by 40, standing near the bottom.
const MEN = {
  p: ['M20 9a5.3 5.3 0 0 1 3.6 9.2c1.2.5 2 1.3 2 2.3h-2.3c.3 4.2 2 6.5 5.7 9.1V35H11v-5.4c3.7-2.6 5.4-4.9 5.7-9.1h-2.3c0-1 .8-1.8 2-2.3A5.3 5.3 0 0 1 20 9Z', 'M12.5 30.6h15'],
  r: ['M10.5 8.5h4.8v3h2.5v-3h4.4v3h2.5v-3h4.8v7.3l-3 2.7.9 8.8 3.1 2.7V35h-21v-5l3.1-2.7.9-8.8-3-2.7Z', 'M13.9 18.5h12.2M13 27.8h14M12 31.2h16'],
  n: ['M11.8 35v-4.6l3-2.3c.2-4.2 2-6.8 5-9.3-2.2 1.2-4.3 1.5-6 1.6l-2.7 2.7-4-3.4c.9-4.4 3.4-8 7-10.7l.6-4.5 3.9 2.7C25.8 8.3 30 14.4 30 22.2c0 2.3-.4 4.3-.9 6l2.1 2.2V35Z', 'M12.9 30.8h17M21.8 11.3c3.2 2.7 4.7 6.6 4.4 12.2M14.8 13.3l1.5-.6'],
  b: ['M20 4.6a2.1 2.1 0 0 1 1.5 3.6c3.7 2.8 5.9 6.7 5.9 10.4 0 2.7-1.3 4.7-3.3 6.1l.9 3.3 4.2 2.2V35H10.8v-4.8L15 28l.9-3.3c-2-1.4-3.3-3.4-3.3-6.1 0-3.7 2.2-7.6 5.9-10.4A2.1 2.1 0 0 1 20 4.6Z', 'M23.9 11.6l-4.7 6M16 24.8h8M14.8 28.4h10.4M12 31.4h16'],
  q: ['M20 5.3a2 2 0 0 1 1.1 3.7l2.8 8 4.3-6.1a2 2 0 1 1 2.2.9L28.2 23l-2.1 4.2 3.4 3V35h-19v-4.8l3.4-3L11.8 23 9.6 11.8a2 2 0 1 1 2.2-.9l4.3 6.1 2.8-8A2 2 0 0 1 20 5.3Z', 'M12.4 23.3c5-1.7 10.2-1.7 15.2 0M14.2 27.3h11.6M12 31h16'],
  k: ['M18.5 3.5h3v2.8h2.8v2.9h-2.8v3c3.3-1.7 9.5-1.3 9.5 4.2 0 3.6-2.7 6-4.7 7.9l-.5 3 3.7 2.9V35h-19v-4.8l3.7-2.9-.5-3C11.7 22.4 9 20 9 16.4c0-5.5 6.2-5.9 9.5-4.2v-3h-2.8V6.3h2.8Z', 'M20 12.5v8.2M13.7 24.3c4.1-1.4 8.5-1.4 12.6 0M14.2 27.5h11.6M12 31h16'],
};
const NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const INK = { w: { halo: '#e6ff7a', fill: '#f6f9dc', line: '#f6f9dc', inner: '#4a5320' }, b: { halo: '#a070ff', fill: '#1a0d33', line: '#c3a4ff', inner: '#c3a4ff' } };
const sideOf = (p) => (p < 'a' ? 'w' : 'b'), SIDE = { w: 'White', b: 'Black' };
const man = (p, cls = '') => { const [a, b] = MEN[p.toLowerCase()], c = INK[sideOf(p)], path = (d, o) => svg('path', { d, fill: 'none', ...o }); return svg('g', { class: 'man ' + cls, transform: 'scale(.25)' }, path(a, { stroke: c.halo, 'stroke-opacity': 0.26, 'stroke-width': 5 }), path(a, { fill: c.fill, stroke: c.line, 'stroke-width': 1.7 }), path(b, { stroke: c.inner, 'stroke-width': 1.5 })); };
const face = (p) => svg('svg', { viewBox: '0 0 10 10', 'aria-hidden': 'true' }, man(p));

/* ---------- drawing with dust: the board, and the light a game leaves behind ---------- */

const mixed = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const LOW = [150, 86, 255], MID = [66, 110, 255], HIGH = [54, 214, 190], LIME = [222, 245, 112], VIOLET = [172, 118, 255];
const depth = (t) => (t < 0.5 ? mixed(LOW, MID, t * 2) : mixed(MID, HIGH, t * 2 - 1));      // violet near you, sea green far away
function paintBoard(g, size) {
  const c = size / 8, r = rng(64), grains = Math.round(Math.min(150, 40 + c));
  g.clearRect(0, 0, size, size); g.fillStyle = '#07040d'; g.fillRect(0, 0, size, size);
  for (let i = 0; i < 64; i++) {
    const x = (i & 7) * c, y = (i >> 3) * c, dark = ((i & 7) + (i >> 3)) % 2, col = depth(1 - (i >> 3) / 7).join();
    if (!dark) { g.fillStyle = `rgba(${col},.055)`; g.fillRect(x, y, c, c); continue; }
    g.fillStyle = `rgba(${col},.2)`; g.fillRect(x, y, c, c);
    for (let n = 0; n < grains; n++) { const s = (0.5 + r() * 0.9) * Math.max(0.6, size / 520); g.fillStyle = `rgba(${col},${(0.12 + r() ** 3 * 0.75).toFixed(2)})`; g.fillRect(x + r() * c, y + r() * c, s, s); }
  }
}
// Every move as a line of light, like a photograph with the shutter left open. Older moves are fainter.
function paintTrails(g, size, moves, flipped, strong = 1) {
  const c = size / 8, at = (i) => { const k = flipped ? 63 - i : i; return [((k & 7) + 0.5) * c, ((k >> 3) + 0.5) * c]; };
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round';
  moves.forEach((n, k) => {
    const m = n.move; if (!m || m.pass) return;
    const r = rng(hash(`${k}:${m.from}:${m.to}`)), age = 0.16 + 0.84 * ((k + 1) / moves.length) ** 1.6, col = (sideOf(m.piece) === 'w' ? LIME : VIOLET).join(), [x1, y1] = at(m.from), [x2, y2] = at(m.to), dx = x2 - x1, dy = y2 - y1, off = (r() - 0.5) * 0.24;
    // A knight turns a corner. Everything else bows a little, so paths taken twice stay apart.
    const hop = /n/i.test(m.piece), long = Math.abs(dx) > Math.abs(dy), mx = hop ? (long ? x2 : x1) : (x1 + x2) / 2 - dy * off, my = hop ? (long ? y1 : y2) : (y1 + y2) / 2 + dx * off;
    const line = (w, a) => { g.lineWidth = w; g.strokeStyle = `rgba(${col},${(a * age * strong).toFixed(3)})`; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(mx, my, x2, y2); g.stroke(); };
    line(c * 0.2, 0.09); line(c * 0.085, 0.2); line(Math.max(0.8, c * 0.026), 0.85);
    for (let i = 0, far = Math.hypot(dx, dy) / c; i < 10 * far; i++) { const t = r(), u = 1 - t, s = Math.max(0.7, c * 0.022), a = r() * 6.28, d = r() * r() * c * 0.2; g.fillStyle = `rgba(${col},${(0.6 * age * strong * r()).toFixed(3)})`; g.fillRect(u * u * x1 + 2 * u * t * mx + t * t * x2 + Math.cos(a) * d, u * u * y1 + 2 * u * t * my + t * t * y2 + Math.sin(a) * d, s, s); }
    const glow = g.createRadialGradient(x2, y2, 0, x2, y2, c * 0.3); glow.addColorStop(0, `rgba(${col},${(0.5 * age * strong).toFixed(3)})`); glow.addColorStop(1, `rgba(${col},0)`); g.fillStyle = glow; g.fillRect(x2 - c * 0.3, y2 - c * 0.3, c * 0.6, c * 0.6);
  });
  g.restore();
}
function paintMen(g, size, board, flipped, alpha = 1) {
  const c = size / 8; g.save(); g.globalAlpha = alpha; g.lineJoin = g.lineCap = 'round';
  board.forEach((p, i) => { if (!p) return; const k = flipped ? 63 - i : i, ink = INK[sideOf(p)], [a, b] = MEN[p.toLowerCase()].map((d) => new Path2D(d)); g.save(); g.translate((k & 7) * c, (k >> 3) * c); g.scale(c / 40, c / 40); g.fillStyle = ink.fill; g.fill(a); g.strokeStyle = ink.line; g.lineWidth = 2; g.stroke(a); g.strokeStyle = ink.inner; g.lineWidth = 1.7; g.stroke(b); g.restore(); });
  g.restore();
}
const sharp = (canvas, w, ht = w) => { const k = Math.min(3, devicePixelRatio || 1); canvas.width = Math.round(w * k); canvas.height = Math.round(ht * k); const g = canvas.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); return g; };
// The living light behind everything answers the board.
function thump(v) { if (calm.matches) return; sky.pulse(v); clearTimeout(thump.t); thump.t = setTimeout(() => sky.pulse(0), 110); }

/* ---------- small words ---------- */

const glyphs = (n) => n.nags.map((g) => GLYPHS[g] || '').join('');
const nameMove = (n) => (n.up ? `${moveNumber(n)} ${n.san}${glyphs(n)}` : 'the start');
const speak = (n) => {
  const m = n.move, who = SIDE[n.up.pos.turn]; if (m.pass) return `${who} passes`;
  const end = ending(n.pos);
  return `${Math.ceil(n.ply / 2)}. ${who}: ${m.rook ? (m.to > m.from ? 'castles short' : 'castles long') : `${NAMES[m.piece.toLowerCase()]} ${m.took ? 'takes ' + NAMES[m.took.toLowerCase()] + ' on' : 'to'} ${sqName(m.to)}${m.promo ? ', becomes a ' + NAMES[m.promo] : ''}`}${end === 'checkmate' ? ', checkmate' : inCheck(n.pos) ? ', check' : ''}`;
};
function outcome(game, n) {
  const end = ending(n.pos); if (end === 'checkmate') return `Checkmate. ${SIDE[n.pos.turn === 'w' ? 'b' : 'w']} won.`; if (end) return `A draw: ${end}.`;
  if (n.kids.length || !inMain(n) || !n.up) return '';
  const how = game.head.Termination || '', time = /time/i.test(how) ? ' on time' : '';
  return { '1-0': `White won${time}.`, '0-1': `Black won${time}.`, '1/2-1/2': 'A draw.' }[game.result] || '';
}
const clockText = (t) => { const s = clock(t); return s.startsWith('0:') ? s.slice(2).replace(/^0(?=\d:)/, '') : s; };
const PATHS = { first: 'M6 5v14M19 5l-10 7 10 7Z', prev: 'M17 4 7 12l10 8Z', play: 'M8 4l12 8-12 8Z', pause: 'M8 4v16M16 4v16', next: 'M7 4l10 8-10 8Z', last: 'M18 5v14M5 5l10 7-10 7Z' };
const icon = (k) => svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, svg('path', { d: PATHS[k] }));
const PENS = { G: ['Green', '#4df0a0'], R: ['Red', '#ff5f86'], Y: ['Yellow', '#ffd44f'], B: ['Blue', '#52b4ff'] };
const MARKS = { 1: 'Good move', 2: 'Mistake', 3: 'Brilliant move', 4: 'Blunder', 5: 'Interesting move', 6: 'Doubtful move' };

/* ---------- the board ---------- */

// pgn and body are text. With editable on, moves played on the board and words written are handed to onChange({ pgn, body }).
// Without it anyone can still try moves, they just go nowhere. head is the title, which sits beside the board when there is room. el.view lets the page steer: go(node), at(), restore(path).
export function boardView({ pgn = '', body = '', editable = false, onChange, orientation, links = false, from, head } = {}) {
  const game = parsePgn(pgn)[0] || newGame();
  const whole = !game.errors.length, save = editable && whole;       // never write over a game that could not be read to the end
  let node = game.root, flipped = (orientation || game.head.Orientation) === 'black', text = body;
  let picked = null, drag = null, trails = false, writing = false, pen = null, guess = null, timer = 0, seen = false, ask = null, typed = '';
  const undo = [], INKS = Object.entries(PENS), buttons = new Map();                             // node -> every place it is named
  const change = () => { if (save) onChange?.({ pgn: toPgn(game), body: text }); };
  const X = (i) => (flipped ? 7 - (i & 7) : i & 7) * 10, Y = (i) => (flipped ? 7 - (i >> 3) : i >> 3) * 10;

  /* what it is made of */
  const layer = (c) => svg('g', { class: c }), under = layer('under'), menLayer = layer('men'), over = layer('over'), names = layer('names');
  const face1 = svg('svg', { viewBox: '0 0 80 80', class: 'face', 'aria-hidden': 'true' }, under, names, menLayer, over);
  const dust = h('canvas', { class: 'dust' }), light = h('canvas', { class: 'light' }), sparks = h('canvas', { class: 'sparks' }), choose = h('div', { class: 'choose', role: 'group', 'aria-label': 'Promote to', hidden: true });
  const live = h('p', { class: 'hide', role: 'status' }), lay = h('span', { class: 'hide', id: 'lay' + Math.random().toString(36).slice(2) }), key = h('span', { class: 'key', hidden: true });
  const bd = h('div', { class: 'bd', tabindex: '0', role: 'group', 'aria-label': 'Chess board. Left and right arrows step through the game. To play a move, type it, like Nf3, and press Enter.', 'aria-describedby': lay.id }, dust, light, face1, sparks, choose, key);
  const white = h('span', { class: 'who' }), black = h('span', { class: 'who' }), score = h('span', { class: 'score' });
  const btn = (k, label, fn) => h('button', { type: 'button', 'aria-label': label, title: label, onclick: fn }, icon(k));
  const first = btn('first', 'To the start', () => hop(game.root)), prev = btn('prev', 'Back', () => back()), playing = btn('play', 'Play it through', () => (timer ? halt() : run())), next = btn('next', 'Forward', () => ahead()), last = btn('last', 'To the end', () => hop(lineFrom(node).at(-1)));
  const ctl = h('div', { class: 'ctl' }, first, prev, playing, next, last);
  const ribbon = h('canvas', { class: 'ribbon', role: 'slider', tabindex: '0', 'aria-label': 'Where you are in the game' });
  const tools = h('div', { class: 'knobs' }), say = h('div', { class: 'spoken' }), moves = h('div', { class: 'moves' }), words = h('div', { class: 'words-in' }), side = h('div', { class: 'beside' });
  const out = h('p', { class: 'out small' }), analyse = h('a', { target: '_blank', rel: 'noopener noreferrer' }, 'Analyse this position on Lichess');
  const el = h('div', { class: 'chess' }, h('div', { class: 'stage' }, h('div', { class: 'hold' }, bd, h('div', { class: 'whos' }, white, score, black), ctl), ribbon, tools, say), side, live, lay);
  side.append(head || '', words, moves, out);
  out.append(analyse, h('button', { type: 'button', onclick: async (ev) => { const b = ev.currentTarget; try { await navigator.clipboard.writeText(toPgn(game)); b.textContent = 'Copied'; } catch { b.textContent = 'This browser would not copy'; } setTimeout(() => { b.textContent = 'Copy the PGN'; }, 1800); } }, 'Copy the PGN'));

  /* pieces glide to where they are needed, and keep who they are */
  let men = [], size = 0;
  function setMen(slide = true) {
    const need = new Map(); node.pos.board.forEach((p, i) => { if (p) need.set(i, p); });
    const free = [], keep = [];
    for (const m of men) if (need.get(m.at) === m.p) { need.delete(m.at); keep.push(m); } else free.push(m);
    for (const [i, p] of need) {
      const near = free.filter((m) => m.p === p).sort((a, b) => Math.hypot((a.at & 7) - (i & 7), (a.at >> 3) - (i >> 3)) - Math.hypot((b.at & 7) - (i & 7), (b.at >> 3) - (i >> 3)))[0];
      if (near) { free.splice(free.indexOf(near), 1); near.at = i; near.g.classList.add('going'); keep.push(near); } else { const g = svg('g', { class: 'at' }, man(p)); menLayer.append(g); keep.push({ p, at: i, g }); }
    }
    for (const m of free) m.g.remove();
    men = keep; const done = outcome(game, node), lost = ending(node.pos) === 'checkmate' ? kingOf(node.pos) : /won\.$/.test(done) ? kingOf(node.pos, game.result === '1-0' ? 'b' : 'w') : -1;
    menLayer.classList.toggle('still', !slide || calm.matches);
    for (const m of men) { m.g.style.transform = `translate(${X(m.at)}px,${Y(m.at)}px)`; m.g.classList.toggle('fallen', m.at === lost); if (m.g.classList.contains('going')) { menLayer.append(m.g); m.g.classList.remove('going'); } }
  }
  const box = (i, c) => svg('rect', { x: X(i), y: Y(i), width: 10, height: 10, class: c });
  const aims = () => (picked === null ? [] : legal(node.pos).filter((m) => m.from === picked));
  function paintMarks() {
    const m = node.move, list = [];
    if (m && !m.pass && !guess?.at) list.push(box(m.from, 'from'), box(m.to, 'to')); else if (m && !m.pass) list.push(box(m.to, 'to'));
    if (inCheck(node.pos)) { const k = kingOf(node.pos); for (const r of [5, 3.8]) list.push(svg('circle', { cx: X(k) + 5, cy: Y(k) + 5, r, class: 'danger' })); }
    if (guess?.hint) list.push(box(guess.hint, 'hint'));
    if (picked !== null) list.push(box(picked, 'picked'));
    under.replaceChildren(...list);
    over.replaceChildren(...node.csl.map((s) => svg('circle', { cx: X(sq(s.slice(1))) + 5, cy: Y(sq(s.slice(1))) + 5, r: 4.3, class: 'ring', stroke: PENS[s[0]][1] })), ...node.cal.flatMap((s) => arrow(sq(s.slice(1, 3)), sq(s.slice(3, 5)), PENS[s[0]][1])), ...(drag?.ink && drag.to !== null ? (drag.to === drag.from ? [svg('circle', { cx: X(drag.to) + 5, cy: Y(drag.to) + 5, r: 4.3, class: 'ring', stroke: PENS[drag.ink][1] })] : arrow(drag.from, drag.to, PENS[drag.ink][1])) : []),
      ...[...new Map(aims().map((a) => [a.to, a])).values()].map((a) => (a.took ? svg('circle', { cx: X(a.to) + 5, cy: Y(a.to) + 5, r: 4.4, class: 'aim take' }) : svg('circle', { cx: X(a.to) + 5, cy: Y(a.to) + 5, r: 1.35, class: 'aim' }))));
  }
  function arrow(a, b, color) {
    const x1 = X(a) + 5, y1 = Y(a) + 5, x2 = X(b) + 5, y2 = Y(b) + 5, d = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / d, uy = (y2 - y1) / d, hx = x2 - ux * 3.4, hy = y2 - uy * 3.4, shaft = `M${x1 + ux * 3} ${y1 + uy * 3}L${hx} ${hy}`;
    return [svg('path', { d: shaft, stroke: color, class: 'shaft halo' }), svg('path', { d: shaft, stroke: color, class: 'shaft' }), svg('path', { d: `M${x2 - ux} ${y2 - uy}L${hx - uy * 2} ${hy + ux * 2}L${hx + uy * 2} ${hy - ux * 2}Z`, fill: color, class: 'tip' })];
  }
  function paintNames() { names.replaceChildren(...[0, 1, 2, 3, 4, 5, 6, 7].flatMap((n) => { const put = (x, y, t, a) => { const e = svg('text', { x, y, 'text-anchor': a }); e.textContent = t; return e; }; return [put(n * 10 + 9.5, 79.2, 'abcdefgh'[flipped ? 7 - n : n], 'end'), put(0.5, n * 10 + 3, String(flipped ? n + 1 : 8 - n), 'start')]; })); }
  // Trails of the whole game so far, or only of the piece you picked up: everywhere it has been.
  function paintLight() {
    if (!size) return; const g = sharp(light, size), past = pathOf(node).slice(1);
    if (trails) paintTrails(g, size, past, flipped);
    if (picked !== null) { let at = picked; const been = []; for (const n of [...past].reverse()) { const m = n.move; if (m.pass) continue; if (m.to === at) { been.unshift(n); at = m.from; } else if (m.rook?.[1] === at) { been.unshift({ move: { from: m.rook[0], to: at, piece: m.piece === 'K' ? 'R' : 'r' } }); at = m.rook[0]; } } paintTrails(g, size, been, flipped, 1.5); }
    el.classList.toggle('lit', trails);
  }
  const boom = [];
  function burst(i, color, n) {
    if (calm.matches || !size) return; const c = size / 8, x = (X(i) / 10 + 0.5) * c, y = (Y(i) / 10 + 0.5) * c;
    for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, v = (0.4 + Math.random() ** 2 * 3.4) * c; boom.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * 0.6, t: 0, color }); }
    if (boom.length > n) return;
    const g = sharp(sparks, size); let was = performance.now();
    const frame = (now) => { const dt = Math.min(0.05, (now - was) / 1000); was = now; g.clearRect(0, 0, size, size); g.globalCompositeOperation = 'lighter';
      for (let k = boom.length; k--;) { const p = boom[k]; p.t += dt; if (p.t > p.life) { boom.splice(k, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 3 * dt; p.vy *= 1 - 3 * dt; g.fillStyle = `rgba(${p.color},${(1 - p.t / p.life).toFixed(2)})`; g.fillRect(p.x, p.y, 1.8, 1.8); }
      if (boom.length && el.isConnected) requestAnimationFrame(frame); else { boom.length = 0; g.clearRect(0, 0, size, size); } };
    requestAnimationFrame(frame);
  }

  /* the ribbon: who stood better all the way through, drawn from scores, clocks or the pieces left */
  let story = null;
  function readStory() {
    const line = mainLine(game), scored = line.filter((n) => n.eval).length > line.length / 2, timed = !scored && line.filter((n) => n.clk !== null).length > line.length / 2; let most = 1; if (timed) for (const n of line) most = Math.max(most, n.clk || 0);
    const left = { w: most, b: most }; let was = 0;
    const at = line.map((n) => { if (scored) { const end = ending(n.pos), c = end === 'checkmate' ? (n.pos.turn === 'w' ? -1 : 1) : chance(n.eval); was = c ?? was; return [Math.max(0, was), Math.max(0, -was)]; } if (timed) { if (n.up && n.clk !== null) left[n.up.pos.turn] = n.clk; return [left.w / most, left.b / most]; } const m = Math.tanh(material(n.pos) / 7); return [Math.max(0, m), Math.max(0, -m)]; });
    story = { line, at, kind: scored ? 'eval' : timed ? 'clock' : 'count' }; ribbon.title = { eval: 'Who stood better, by Lichess: White above, Black below', clock: 'Time left: White above, Black below', count: 'Pieces ahead: White above, Black below' }[story.kind];
  }
  const spot = () => { let n = node; while (!story.line.includes(n)) n = n.up; return n; };
  function paintRibbon() {
    if (story) ribbon.hidden = story.line.length < 2;
    const w = ribbon.clientWidth, ht = ribbon.clientHeight; if (!w || !story) return;
    const g = sharp(ribbon, w, ht), { line, at, kind } = story, n = line.length - 1, here = line.indexOf(spot()), pad = 7, high = Math.max(0.12, ...at.map((v) => v[0])), low = Math.max(0.12, ...at.map((v) => v[1])), tall = Math.min((ht - 20) / (high + low), ht * 0.8), mid = (ht - tall * (high + low)) / 2 + tall * high + 2, x = (i) => (n ? pad + (i / n) * (w - pad * 2) : w / 2), r = rng(7), now = x(here);
    if (n) for (const [k, col, dir] of [[0, LIME, -1], [1, VIOLET, 1]]) {
      const val = (px) => { const i = ((px - pad) / (w - pad * 2)) * n, a = Math.max(0, Math.min(n, Math.floor(i))), b = Math.min(n, a + 1), t = i - a; return at[a][k] + (at[b][k] - at[a][k]) * (t * t * (3 - 2 * t)); };
      for (let px = pad; px < w - pad; px += 1.5) { const v = val(px) * tall, past = px <= now; if (guess && !past) break; for (let c = 0; c < v / 2.4 + 0.5; c++) { const u = r(), y = v * u ** 0.7; g.fillStyle = `rgba(${col.join()},${((0.15 + 0.75 * u * r()) * (past ? 1 : 0.36)).toFixed(2)})`; g.fillRect(px + r() * 1.5, mid + dir * (y + 0.5), 1.3, 1.3); } }
      for (const [a, b, o] of [[pad, now, 0.95], [now, guess ? now : w - pad, 0.32]]) { if (b - a < 1) continue; g.beginPath(); for (let px = a; px <= b; px += 1.5) g.lineTo(px, mid + dir * val(px) * tall); g.lineTo(b, mid + dir * val(b) * tall); g.strokeStyle = `rgba(${col.join()},${o})`; g.lineWidth = 1.3; g.stroke(); }
    }
    line.forEach((m, i) => { if (guess && i > here) return; const o = i <= here ? 1 : 0.55;
      if (kind === 'eval' && i) { const d = (at[i][0] - at[i][1]) - (at[i - 1][0] - at[i - 1][1]); if (Math.abs(d) > 0.3) { const v = at[i][0] - at[i][1]; g.globalAlpha = o; g.fillStyle = '#ff5f86'; g.beginPath(); g.arc(x(i), mid - v * tall, 2.8, 0, 7); g.fill(); } }
      if (m.key) { const s = 5.5, cx = x(i), cy = 7; g.globalAlpha = o; g.fillStyle = '#ffd44f'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4 - Math.PI / 2, d = k % 2 ? s * 0.34 : s; g.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); } g.fill(); } g.globalAlpha = 1; });
    const off = spot() !== node; g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(now, 3); g.lineTo(now, ht - 3); g.stroke(); const v = at[here]; g.beginPath(); g.arc(now, mid - (v[0] - (kind === 'clock' ? 0 : v[1])) * tall, 3.6, 0, 7); if (off) { g.fillStyle = '#07040d'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke(); } else { g.fillStyle = '#fff'; g.fill(); }
    ribbon.setAttribute('aria-valuemin', 0); ribbon.setAttribute('aria-valuemax', n); ribbon.setAttribute('aria-valuenow', here); ribbon.setAttribute('aria-valuetext', nameMove(node) + (node.eval ? ', ' + scoreText(node.eval) : ''));
  }
  const scrub = (ev) => { if (guess) return; const b = ribbon.getBoundingClientRect(), i = Math.round(((ev.clientX - b.left - 7) / (b.width - 14)) * (story.line.length - 1)); const n = story.line[Math.max(0, Math.min(story.line.length - 1, i))]; if (n !== node) { halt(); go(n); } };
  ribbon.addEventListener('pointerdown', (ev) => { if (ev.button) return; ribbon.setPointerCapture(ev.pointerId); scrub(ev); }); ribbon.addEventListener('pointermove', (ev) => { if (ribbon.hasPointerCapture(ev.pointerId)) scrub(ev); });

  /* going from move to move */
  function go(to, { quiet = false } = {}) {
    const step = to.up === node, was = node; node = to; picked = null; ask = null; choose.hidden = true;
    setMen(); paintMarks(); paintLight(); paintRibbon(); paintWho(); paintSay(); if (pen) paintTools();
    for (const n of [was, node]) for (const b of buttons.get(n) || []) { if (n === node) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }
    prev.disabled = first.disabled = !node.up; next.disabled = last.disabled = !node.kids.length;
    analyse.href = 'https://lichess.org/analysis/standard/' + toFen(node.pos).replaceAll(' ', '_') + (flipped ? '?color=black' : '');
    lay.textContent = ['w', 'b'].map((c) => `${SIDE[c]}: ${[...'kqrbnp'].flatMap((k) => node.pos.board.flatMap((p, i) => (p && p.toLowerCase() === k && sideOf(p) === c ? [`${NAMES[k]} ${sqName(i)}`] : []))).join(', ')}.`).join(' ');
    if (!quiet) live.textContent = node.up ? [speak(node) + '.', outcome(game, node)].join(' ') : 'The start.';
    if (step && node.move && !quiet) { const end = ending(node.pos) === 'checkmate', m = node.move; if (m.took) burst(m.at, (sideOf(m.took) === 'w' ? LIME : VIOLET).join(), 46); if (end) burst(kingOf(node.pos), '255,212,79', 220); if (end || m.took || inCheck(node.pos)) thump(end ? 1.6 : m.took ? 0.6 : 0.35); }
  }
  const hop = (n) => { halt(); if (!guess && n !== node) go(n); }, back = () => node.up && hop(node.up), ahead = () => node.kids[0] && hop(node.kids[0]);
  const halt = () => { if (!timer) return; clearTimeout(timer); timer = 0; playing.replaceChildren(icon('play')); playing.setAttribute('aria-label', playing.title = 'Play it through'); };
  function run() {
    if (!node.kids.length) go(game.root); if (!node.kids.length) return; playing.replaceChildren(icon('pause')); playing.setAttribute('aria-label', playing.title = 'Pause');
    const tick = () => { if (!el.isConnected || document.hidden || !node.kids.length) return halt(); go(node.kids[0]); if (!node.kids.length) return halt(); timer = setTimeout(tick, Math.min(9000, 950 + (node.key ? 900 : 0) + node.text.length * 48)); };      // it waits while there is something to read
    timer = setTimeout(tick, 250);
  }
  function paintWho() {
    const last2 = { w: null, b: null }; for (const n of pathOf(node)) if (n.up && n.clk !== null) last2[n.up.pos.turn] = n.clk;
    const name = (c) => { const x = game.head[SIDE[c]], r = game.head[SIDE[c] + 'Elo']; return [x && !/^\?*$/.test(x) ? x : SIDE[c], /^\d+$/.test(r || '') && h('small', {}, r)]; };
    for (const [c, e] of [['w', white], ['b', black]]) { e.className = `who ${c}${node.pos.turn === c ? ' turn' : ''}`; e.replaceChildren(h('i', {}), h('b', {}, ...name(c).filter(Boolean)), last2[c] !== null ? h('span', { class: 'clk' }, clockText(last2[c])) : ''); }
    score.textContent = scoreText(node.eval); score.title = node.eval ? 'Lichess engine, from White’s side' : '';
  }

  /* words */
  // Any move named in a text becomes a way to get there.
  const mark2 = (n, b) => { if (!buttons.has(n)) buttons.set(n, []); buttons.get(n).push(b); if (n === node) b.setAttribute('aria-current', 'true'); return b; };
  const named = (t, n) => mark2(n, h('button', { type: 'button', class: 'named', title: nameMove(n), onclick: () => hop(n) }, t));
  function lit(t, start) { const parts = []; let at = 0; for (const m of mentions(t, game, start)) { parts.push(t.slice(at, m.at), named(m.text, m.node)); at = m.end; } parts.push(t.slice(at)); return parts.flatMap((p) => (typeof p === 'string' ? p.split(/(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)\]])/).map((s, i) => (i % 2 ? h('a', { href: s, target: '_blank', rel: 'noopener noreferrer' }, s.replace(/^https?:\/\/(www\.)?/, '')) : s)) : [p])); }
  function paintWords() {
    if (writing) return;
    if (!text.trim()) return words.replaceChildren(...(save ? [h('button', { type: 'button', class: 'begin', onclick: () => write(true, 'body') }, 'What decided it? Write about it here.')] : []));
    const p = h('div', { class: 'prose' }, prose(text, { links })), walk = document.createTreeWalker(p, 4, { acceptNode: (t) => (t.parentElement.closest('a, code') ? 2 : 1) }), all = []; while (walk.nextNode()) all.push(walk.currentNode);
    let start = game.root; for (const t of all) { const found = mentions(t.data, game, start); if (!found.length) continue; start = found.at(-1).node; t.replaceWith(...lit2(t.data, found)); }
    words.replaceChildren(p);
  }
  const lit2 = (t, found) => { const parts = []; let at = 0; for (const m of found) { parts.push(t.slice(at, m.at), named(m.text, m.node)); at = m.end; } return [...parts, t.slice(at)]; };
  function paintMoves() {
    const note = (t, start, c = 'note-in') => h('p', { class: c }, lit(t, start));
    const walk = (from, started, deep) => {
      const parts = []; let p = null, num = true; const close = () => { p = null; num = true; }, put = (x) => { if (!p) parts.push(p = h('p', { class: 'line-in' })); p.append(x, ' '); };
      const one = (n) => { if (n.before) { close(); parts.push(note(n.before, n.up)); } put(mark2(n, h('button', { type: 'button', class: 'mv' + (n.key ? ' star' : ''), onclick: () => { hop(n); if (writing && innerWidth < 900) say.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); } }, (n.ply % 2 || num) && h('small', {}, moveNumber(n)), n.san, glyphs(n) && h('i', { class: n.nags.some((g) => g === 2 || g === 4 || g === 6) ? 'bad' : '' }, glyphs(n)), n.csl.length + n.cal.length > 0 && h('i', { class: 'drawn', title: 'Has drawings', style: `--ink:${PENS[(n.cal[0] || n.csl[0])[0]][1]}` })))); num = false; if (n.text) { close(); parts.push(note(n.text, n)); } };
      if (started) one(from);
      for (let n = from; n.kids.length; n = n.kids[0]) { one(n.kids[0]); for (const k of n.kids.slice(1)) { close(); parts.push(h('div', { class: 'var' + (deep > 2 ? ' deep' : '') }, walk(k, true, deep + 1))); } }
      return parts;
    };
    const r = game.root, end = mainLine(game).at(-1), fin = outcome(game, end);
    moves.replaceChildren(...[!whole && h('p', { class: 'bad' }, game.errors[0]), r.text && note(r.text, r), ...walk(r, false, 0), fin && h('p', { class: 'small' }, fin)].filter(Boolean));
  }
  const repaint = () => { buttons.clear(); paintWords(); paintMoves(); readStory(); paintRibbon(); paintSay(); };

  /* under the board: what is said about this move, or the place to say it */
  const noteBox = h('textarea', { rows: '2', oninput: () => { node.text = noteBox.value; grow(noteBox); change(); clearTimeout(retell.t); retell.t = setTimeout(retell, 250); } });
  // The list follows while you type. Waiting for the box to lose focus would swap buttons out from under the press that did it.
  const retell = () => { if (writing) { buttons.clear(); paintMoves(); } };
  const grow = (t) => { const y = room?.scrollTop; t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; if (room) room.scrollTop = y; };
  function paintSay() {
    if (guess) return;
    if (writing) {
      const who = nameMove(node), label = node.up ? `A note on ${who}` : 'A note before the first move'; if (noteBox.value !== node.text) noteBox.value = node.text; noteBox.placeholder = label; noteBox.setAttribute('aria-label', label);
      const press = (on, label2, text2, fn, c = '') => h('button', { type: 'button', class: c, 'aria-pressed': String(!!on), 'aria-label': label2, title: label2, onclick: fn }, text2);
      const bar2 = h('div', { class: 'marks' }, node.up && Object.entries(MARKS).map(([g, label2]) => press(node.nags.includes(+g), label2, GLYPHS[g], () => { const on = node.nags.includes(+g); node.nags = node.nags.filter((x) => x > 6); if (!on) node.nags.unshift(+g); change(); repaint(); })),
        press(node.key, 'Key moment', '✦', () => { node.key = !node.key; if (node.key) thump(0.5); change(); repaint(); }, 'star'));
      const more = h('div', { class: 'marks' }, node.up && !inMain(node) && h('button', { type: 'button', onclick: raise }, 'Make main line'), node.up && h('button', { type: 'button', onclick: cut }, 'Delete from here'));
      const had = say.contains(noteBox); if (had) { [...say.children].forEach((c) => c !== noteBox && c.remove()); say.append(bar2, more); } else say.replaceChildren(noteBox, bar2, more);      // moving the box would close the keyboard
      requestAnimationFrame(() => noteBox.isConnected && grow(noteBox)); return;
    }
    const fin = outcome(game, node), none = !node.up && !node.text && !node.kids.length;
    say.replaceChildren(h('p', {}, node.up && h('b', {}, nameMove(node)), node.up && ' ', node.text && h('span', {}, lit(node.text, node)), fin && !node.text && h('span', {}, fin), none && 'Move a piece to begin.'));
  }
  function paintTools() {
    const b = (t, fn, on, title) => h('button', { type: 'button', onclick: fn, title, 'aria-pressed': on === undefined ? undefined : String(!!on) }, t);
    if (pen) return tools.replaceChildren(...INKS.map(([k, [n, c]]) => h('button', { type: 'button', class: 'ink', style: `--ink:${c}`, 'aria-pressed': String(pen === k), 'aria-label': n, title: n, onclick: () => { pen = k; paintTools(); } })), ...(node.csl.length + node.cal.length ? [b('Clear', wipe)] : []), ...(undo.length ? [b('Undo', takeBack)] : []), b('Done', () => draws(false)), h('span', { class: 'hint' }, 'Drag for an arrow, press for a circle. Draw it again to take it off.'));
    tools.replaceChildren(...(guess ? [b('Show me', () => reveal()), b('Stop', () => stopGuess())] : [save && b(writing ? 'Done writing' : 'Write', () => write(!writing), undefined), save && b('Draw', () => draws(true), undefined, 'Arrows and circles on the board. With a mouse, the right button always draws.'), b('Trails', () => { trails = !trails; paintTools(); paintLight(); }, trails, 'See every move so far as light'), b('Flip', flip, undefined, 'See it from the other side'),
      mainLine(game).length > 3 && b('Guess', startGuess, undefined, `Play it again and find ${SIDE[flipped ? 'b' : 'w']}’s moves`), undo.length > 0 && b('Undo', takeBack)].filter(Boolean)));
  }
  function flip() { flipped = !flipped; paintNames(); setMen(false); paintMarks(); paintLight(); paintTools(); if (save && !guess) { if (flipped) game.head.Orientation = 'black'; else delete game.head.Orientation; change(); } }

  // Drawings belong to the position they were made on, and travel inside the PGN the way Lichess writes them.
  function draws(on) { halt(); pen = on ? pen || 'G' : null; el.classList.toggle('drawing', !!pen); picked = null; paintMarks(); paintLight(); paintTools(); }
  function redraw(n, csl, cal) { const was = [n.csl, n.cal]; n.csl = csl; n.cal = cal; did(() => { [n.csl, n.cal] = was; if (alive(n)) go(n, { quiet: true }); }); change(); repaint(); paintMarks(); paintTools(); }
  const wipe = () => redraw(node, [], []);

  let essay = null;
  function write(on, focus) {
    writing = on; pen = null; el.classList.remove('drawing'); el.classList.toggle('writing', on); halt();
    if (on) {
      essay = h('textarea', { class: 'essay', value: text, rows: '5', placeholder: sectionOf('chess').body, 'aria-label': 'Your analysis', oninput: () => { text = essay.value; grow(essay); change(); } });
      const put = h('button', { type: 'button', onpointerdown: (ev) => ev.preventDefault(), onclick: () => { const t = node.up ? `${moveNumber(node).replace('…', '...')} ${node.san}` : ''; if (!t) return; const a = essay.selectionStart, gap = a && !/\s$/.test(essay.value.slice(0, a)) ? ' ' : ''; essay.setRangeText(gap + t + ' ', a, essay.selectionEnd, 'end'); text = essay.value; grow(essay); change(); essay.focus({ preventScroll: true }); } }, 'Mention the move on the board');
      words.replaceChildren(essay, h('p', { class: 'small' }, put, ' Moves you name here, like 14. Nf3, will jump the board to them.')); requestAnimationFrame(() => grow(essay)); if (focus === 'body') essay.focus();
    }
    paintTools(); repaint();
  }

  /* changing the lines */
  const did = (fn) => { undo.push(fn); if (undo.length > 60) undo.shift(); paintTools(); };
  const takeBack = () => { const f = undo.pop(); if (!f || guess) return; halt(); f(); change(); paintTools(); repaint(); };
  const alive = (n) => { let at = n; while (at.up) { if (!at.up.kids.includes(at)) return false; at = at.up; } return at === game.root; };
  const swapTo = (n) => { const was = node; node = alive(was) ? was : n; go(alive(n) ? n : node, { quiet: true }); };
  function play(m) {
    halt(); if (guess) return tryGuess(m);
    const up = node, many = up.kids.length, n = addMove(up, m), made = up.kids.length > many;
    if (made) { did(() => { up.kids.splice(up.kids.indexOf(n), 1); swapTo(up); }); buttons.clear(); }
    go(n); if (made) { repaint(); change(); }
  }
  function cut() { const n = node, up = n.up, i = up.kids.indexOf(n); up.kids.splice(i, 1); did(() => { up.kids.splice(i, 0, n); swapTo(n); }); go(up, { quiet: true }); live.textContent = `${nameMove(n)} and what follows is gone. Undo brings it back.`; repaint(); change(); }
  function raise() { let n = node; while (n.up.kids[0] === n) n = n.up; const up = n.up, i = up.kids.indexOf(n); up.kids.splice(i, 1); up.kids.unshift(n); did(() => { up.kids.splice(0, 1); up.kids.splice(i, 0, n); swapTo(node); }); repaint(); change(); }

  /* playing it again from memory */
  function startGuess() {
    halt(); if (pen) draws(false); if (writing) write(false); const s = flipped ? 'b' : 'w'; let at = node; const todo = (n) => lineFrom(n).slice(1).some((k) => k.up.pos.turn === s); if (!todo(at)) at = game.root; if (!todo(at)) return;
    guess = { side: s, right: 0, all: 0, miss: 0, hint: 0, ready: false }; el.classList.add('guessing'); paintTools(); go(at, { quiet: true }); wait(350);
  }
  const tell = (...t) => { say.replaceChildren(h('p', {}, ...t)); live.textContent = say.textContent; };
  function wait(ms) { const g = guess; g.ready = false; setTimeout(() => { if (guess !== g || !el.isConnected) return; if (!node.kids.length) return stopGuess(true); if (node.pos.turn !== g.side) { go(node.kids[0]); return wait(650); } Object.assign(g, { miss: 0, hint: 0, ready: true }); paintMarks(); tell(h('b', {}, `Move ${Math.floor(node.ply / 2) + 1}.`), ` What did ${SIDE[g.side]} play?`); }, calm.matches ? Math.min(ms, 250) : ms); }
  function tryGuess(m) {
    const g = guess, want = node.kids[0], same = (a) => a.from === m.from && a.to === m.to && a.promo === m.promo; setMen(); if (!g.ready) return;
    if (same(want.move)) { if (!g.miss) g.right++; g.all++; const star = want.key; go(want); if (star) { thump(1); burst(want.move.to, LIME.join(), 90); } tell(h('b', {}, nameMove(want)), ` ${want.text || (g.miss ? 'That was it.' : 'Yes.')}`); return wait(900 + Math.min(4500, want.text.length * 40)); }
    const side2 = node.kids.find((k) => k.move && same(k.move)); g.miss++; picked = null; const san = side2?.san || addName(m);
    if (g.miss > 2) return reveal(); if (g.miss === 2) g.hint = want.move.from; paintMarks(); paintLight();
    tell(h('b', {}, `Not ${san}.`), side2?.text ? ` ${side2.text}` : g.miss === 2 ? ' This is the piece that moved.' : ' Try again.');
  }
  const addName = (m) => { const n = addMove(node, m); node.kids.pop(); return n.san; };      // only to know what it is called
  function reveal() { const g = guess, n = node.kids[0]; if (!g?.ready) return; g.all++; go(n); tell(h('b', {}, nameMove(n)), n.text ? ' ' + n.text : ' was the move.'); wait(1700 + Math.min(4500, n.text.length * 40)); }
  function stopGuess(done) { const g = guess; guess = null; el.classList.remove('guessing'); paintTools(); repaint(); go(node, { quiet: true }); if (g.all) { tell(`${SIDE[g.side]}: you found ${g.right} of ${g.all} on the first try.`); if (done && g.right === g.all) thump(1.5); } }

  /* hands on the board */
  const over2 = (ev) => { const b = face1.getBoundingClientRect(), x = Math.floor(((ev.clientX - b.left) / b.width) * 8), y = Math.floor(((ev.clientY - b.top) / b.height) * 8); if (x < 0 || y < 0 || x > 7 || y > 7) return null; const i = y * 8 + x; return flipped ? 63 - i : i; };
  const mine = (i) => i !== null && node.pos.board[i] && sideOf(node.pos.board[i]) === node.pos.turn && (!guess || (guess.ready && guess.side === node.pos.turn)) && !!legal(node.pos).length;
  const pick = (i) => { picked = i; paintMarks(); paintLight(); };
  function drop(to) {
    const all = aims().filter((m) => m.to === to); if (!all.length) return false;
    if (all.length === 1) { play(all[0]); return true; }
    ask = all; choose.replaceChildren(...all.map((m) => h('button', { type: 'button', 'aria-label': NAMES[m.promo], onclick: () => { choose.hidden = true; play(m); bd.focus({ preventScroll: true }); } }, face(node.pos.turn === 'w' ? m.promo.toUpperCase() : m.promo))));
    choose.style.left = `${X(to) * 1.25}%`; const low = Y(to) > 35; choose.style.top = low ? 'auto' : '0'; choose.style.bottom = low ? '0' : 'auto'; choose.hidden = false; requestAnimationFrame(() => !choose.hidden && choose.firstChild.focus({ preventScroll: true })); return true;      // after the press that opened it has had its say about focus
  }
  face1.addEventListener('pointerdown', (ev) => {
    const i = over2(ev); if (i === null || drag) return; if (ask) { ask = null; choose.hidden = true; pick(null); setMen(); return; }
    const ink = save && !guess && ((ev.button === 2 && (ev.shiftKey && ev.altKey ? 'Y' : ev.shiftKey ? 'R' : ev.altKey ? 'B' : 'G')) || (pen && !ev.button && pen));
    if (ink) { drag = { ink, from: i, to: i, id: ev.pointerId }; face1.setPointerCapture(ev.pointerId); paintMarks(); return; }
    if (ev.button) return; halt();
    if (picked !== null && picked !== i && drop(i)) return;
    if (!node.pos.board[i]) { if (picked !== null) pick(null); return; }
    const again = picked === i; pick(i); drag = { from: i, again, x: ev.clientX, y: ev.clientY, moved: false, can: mine(i), id: ev.pointerId, touch: ev.pointerType !== 'mouse' }; if (drag.can) face1.setPointerCapture(ev.pointerId);
  });
  face1.addEventListener('pointermove', (ev) => {
    if (!drag) { if (ev.pointerType === 'mouse') face1.style.cursor = mine(over2(ev)) ? 'grab' : ''; return; } if (ev.pointerId !== drag.id) return;
    if (drag.ink) { const t = over2(ev); if (t !== drag.to) { drag.to = t; paintMarks(); } return; }
    if (!drag.can || (!drag.moved && Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) < 5)) return;
    const m = men.find((o) => o.at === drag.from), b = face1.getBoundingClientRect(); if (!m) return; if (!drag.moved) { drag.moved = true; menLayer.append(m.g); m.g.classList.add('held'); }
    m.g.style.transform = `translate(${((ev.clientX - b.left) / b.width) * 80 - 5}px,${((ev.clientY - b.top) / b.height) * 80 - (drag.touch ? 8 : 5)}px)`;      // a little above the finger, so it can be seen
    const t = over2(ev); if (t !== drag.to) { drag.to = t; under.querySelector('.over')?.remove(); if (t !== null && aims().some((a) => a.to === t)) under.append(box(t, 'over')); }
  });
  const letGo = (ev) => {
    const d = drag; if (!d || ev.pointerId !== d.id) return; drag = null;
    if (d.ink) { if (d.to !== null && ev.type === 'pointerup') { const k = d.to === d.from ? 'csl' : 'cal', name = d.to === d.from ? sqName(d.to) : sqName(d.from) + sqName(d.to), had = node[k].find((x) => x.slice(1) === name), now = node[k].filter((x) => x.slice(1) !== name); if (!had || had[0] !== d.ink) now.push(d.ink + name); redraw(node, k === 'csl' ? now : node.csl, k === 'cal' ? now : node.cal); } else paintMarks(); return; }
    const m = men.find((o) => o.g.classList.contains('held')); m?.g.classList.remove('held'); under.querySelector('.over')?.remove();
    if (d.moved) { const t = ev.type === 'pointerup' ? over2(ev) : null; if (t === null || t === d.from || !drop(t)) { setMen(); if (t !== d.from) pick(null); } else if (ask && m) m.g.style.transform = `translate(${X(t)}px,${Y(t)}px)`; } else if (d.again) pick(null);
  };
  face1.addEventListener('pointerup', letGo); face1.addEventListener('pointercancel', letGo);
  face1.addEventListener('contextmenu', (ev) => { if (save) ev.preventDefault(); });
  // Touching a piece that can move holds the page still. Anywhere else on the board still scrolls it.
  face1.addEventListener('touchstart', (ev) => { const i = over2(ev.touches[0]); if (pen || (ev.touches.length === 1 && mine(i))) ev.preventDefault(); }, { passive: false });

  /* keys: arrows to step, or type a move */
  const showTyped = () => { key.textContent = typed; key.hidden = !typed; };
  bd.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && ask) { ev.stopPropagation(); ask = null; choose.hidden = true; setMen(); pick(null); bd.focus({ preventScroll: true }); return; }
    if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.target !== bd) return;
    if (/^[a-hKQRBNkqrnxO0o1-8=-]$/.test(ev.key)) { typed = (typed + ev.key).slice(0, 8); showTyped(); ev.preventDefault(); }
    else if (ev.key === 'Backspace' && typed) { typed = typed.slice(0, -1); showTyped(); ev.preventDefault(); }
    else if (ev.key === 'Escape' && (typed || picked !== null)) { typed = ''; showTyped(); pick(null); ev.stopPropagation(); }
    else if (ev.key === 'Enter' && typed) { ev.preventDefault(); const m = fromSan(node.pos, typed) || fromSan(node.pos, typed[0].toUpperCase() + typed.slice(1).toLowerCase()) || fromSan(node.pos, typed.toUpperCase().replaceAll('0', 'O')); const t = typed; typed = ''; showTyped(); if (m && !m.pass && (!guess || guess.ready)) play(m); else live.textContent = `${t} is not a legal move here.`; }
    else if (ev.key === 'Home' || ev.key === 'End') { ev.preventDefault(); hop(ev.key === 'Home' ? game.root : lineFrom(node).at(-1)); }
  });
  bd.addEventListener('blur', () => { typed = ''; showTyped(); });
  const keys = (ev) => {
    if (!el.isConnected) { if (seen) document.removeEventListener('keydown', keys); return; } seen = true;
    if (ev.target.closest?.('input, textarea, select, [contenteditable]')) return;
    if ((ev.ctrlKey || ev.metaKey) && !ev.shiftKey && ev.key.toLowerCase() === 'z' && undo.length) { ev.preventDefault(); takeBack(); return; }
    if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey || guess) return;
    if (ev.key === 'ArrowLeft') { ev.preventDefault(); back(); } else if (ev.key === 'ArrowRight') { ev.preventDefault(); ahead(); }
  };
  document.addEventListener('keydown', keys);

  const fit = () => { const w = bd.clientWidth; if (w && w !== size) { size = w; paintBoard(sharp(dust, w), w); paintLight(); } paintRibbon(); };
  new ResizeObserver(fit).observe(bd);
  paintNames(); paintTools(); paintMoves(); paintWords(); readStory();
  const find = (path) => { let n = game.root; for (const s of path) { const k = n.kids.find((x) => x.san === s); if (!k) break; n = k; } return n; };
  go(typeof from === 'number' ? mainLine(game)[Math.min(mainLine(game).length - 1, Math.max(0, from))] : from ? find(from) : game.root, { quiet: true }); setMen(false);
  el.view = { go: hop, at: () => node, path: () => pathOf(node).slice(1).map((n) => n.san), game, write, writing: () => writing, stop: () => { halt(); seen = true; document.removeEventListener('keydown', keys); } };
  return el;
}

/* ---------- getting a game ---------- */

const trouble = (message, code = 'chess') => Object.assign(new Error(message), { code });
export async function fetchPgn(want) {
  const url = want.game ? `https://lichess.org/game/export/${want.game}?evals=true&clocks=true&literate=false` : `https://lichess.org/api/study/${want.study}${want.chapter ? '/' + want.chapter : ''}.pgn`;
  let r; try { r = await fetch(url, { headers: { accept: 'application/x-chess-pgn' }, cache: 'no-store', signal: AbortSignal.timeout(20000) }); }
  catch { throw trouble(navigator.onLine === false ? 'There is no connection right now. You can still paste a PGN.' : 'Lichess did not answer. Try again, or paste the PGN instead.', 'offline'); }
  if (r.status === 429) throw trouble('Lichess wants a short break between requests. Try again in a minute.', 'busy');
  if (!r.ok && want.study && [401, 403, 404].includes(r.status)) throw trouble('Lichess will not show that study. If it is private, set its visibility to unlisted in the study’s settings, or paste its PGN here.', 'private');
  if (r.status === 404) throw trouble('Lichess has no game at that link. Check that all of it was copied.', 'missing');
  if (!r.ok) throw trouble(`Lichess answered with an error (${r.status}). Try again in a minute, or paste the PGN.`, 'lichess');
  return r.text();
}
// A fingerprint of the moves and notes as they came in, to know later whether anything was added here.
const stamp = (game) => hash(toPgn(game, { headers: false })).toString(36);
const addressOf = (want) => (want.game ? 'https://lichess.org/' + want.game : want.study ? `https://lichess.org/study/${want.study}${want.chapter ? '/' + want.chapter : ''}` : '');
function entryFrom(game, want) {
  const a = about(game, addressOf(want)); if (want.black) game.head.Orientation = 'black'; game.head.Imported = stamp(game);
  return { ...blank('chess'), title: want.study ? a.chapter || a.title : a.title, date: a.date || today(), pgn: toPgn(game), ...(a.source ? { source: want.game ? addressOf(want) : a.source } : {}) };
}
let opening = null;                                                 // { id, ply }: where a link pointed, used once

export function newGamePage() {
  let busy = false;
  const box2 = h('textarea', { id: 'paste', rows: '3', placeholder: 'https://lichess.org/…', spellcheck: false, autocapitalize: 'none', autocomplete: 'off', autofocus: !matchMedia('(pointer: coarse)').matches }), button = h('button', { class: 'go' }, 'Bring it in'), err = h('p', { class: 'bad', role: 'alert', hidden: true }), more = h('div', { class: 'more' });
  const open = (e) => location.replace(`${P}/e/${e.id}`);
  const keep = async (games, want) => { let e; for (const [i, g] of games.entries()) { e = entryFrom(g, want); if (want.ply) opening = { id: e.id, ply: want.ply }; await store.save(e, { quiet: i < games.length - 1 }); } if (games.length === 1) open(e); else location.replace(`${P}/chess`); };
  const guard = (fn) => async (...a) => { if (busy) return; busy = true; button.disabled = true; err.hidden = true; try { await fn(...a); } catch (x) { said(err, x.name === 'QuotaExceededError' ? { code: 1, message: 'This device is out of storage for the site.' } : x); } finally { busy = false; button.disabled = false; button.textContent = 'Bring it in'; } };
  const clean = (link) => (/^https?:/.test(link || '') ? addressOf(readPaste(link)) : ''), have = (g) => { const at = clean(about(g).source); return at && store.entries().find((e) => e.section === 'chess' && clean(e.source) === at); };
  // Several games came back: tick the ones to keep. The chapter the link pointed at starts ticked; without one, everything new does.
  const choose = (games, want) => {
    const aimed = want.chapter && games.find((g) => clean(about(g).source).endsWith('/' + want.chapter)), go = h('button', { type: 'button', class: 'go', onclick: guard(() => keep(on(), { ...want, chapter: undefined })) }), all = h('button', { type: 'button', onclick: () => { const full = on().length < games.length; for (const b of boxes) b.checked = full; count(); } });
    const boxes = games.map((g) => h('input', { type: 'checkbox', checked: aimed ? g === aimed : !g.errors.length && !have(g), onchange: () => count() })), on = () => games.filter((g, i) => boxes[i].checked), count = () => { const n = on().length; go.disabled = !n; go.textContent = n === games.length ? `Bring in all ${n}` : n ? `Bring in ${n}` : 'Pick at least one'; all.textContent = n === games.length ? 'Select none' : 'Select all'; };
    more.replaceChildren(h('div', { class: 'pick-head' }, h('h3', {}, `${games.length} ${want.study ? 'chapters' : 'games'}${games[0].head.StudyName ? ' in ' + games[0].head.StudyName : ''}`), all), h('ol', { class: 'picks' }, games.map((g, i) => { const old = have(g), a = about(g); return h('li', {}, h('label', {}, boxes[i], h('span', {}, h('b', {}, (want.study && a.chapter) || a.title || `Game ${i + 1}`), g.errors.length ? h('small', { class: 'bad' }, g.errors[0]) : h('small', {}, [old && 'You already have this one', want.study && a.title !== a.chapter && a.title, `${Math.ceil((mainLine(g).length - 1) / 2)} moves`].filter(Boolean).join(' · '))))); })), h('div', { class: 'pick-foot' }, go)); count(); more.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' });
  };
  const bring = guard(async (force) => {
    more.replaceChildren(); const want = readPaste(box2.value); if (want.trouble) throw trouble(want.trouble);
    const there = !force && want.game && store.entries().find((e) => e.section === 'chess' && e.source && addressOf(want) === addressOf(readPaste(e.source)));
    if (there) { more.replaceChildren(h('p', {}, 'You already have this one: ', h('a', { href: `${P}/e/${there.id}` }, nameOf(there)), '.'), h('button', { type: 'button', onclick: () => bring(true) }, 'Bring it in again')); return; }
    if (want.fen) { let g; try { g = newGame(want.fen); } catch (x) { throw trouble(x.message); } return keep([g], {}); }
    if (!want.pgn) button.textContent = 'Asking Lichess…';
    const games = parsePgn(want.pgn || await fetchPgn({ ...want, chapter: undefined }), { unfold: !!want.pgn }), good = games.filter((g) => !g.variant && (g.root.kids.length || g.head.FEN || g.root.text || games.length > 1));
    if (!good.length) throw trouble(games.find((g) => g.errors.length)?.errors[0] || 'There are no moves in that.');
    if (good.length === 1) { const g = good[0], old = !force && want.study && have(g); if (old) { more.replaceChildren(h('p', {}, 'You already have this one: ', h('a', { href: `${P}/e/${old.id}` }, nameOf(old)), '.'), h('button', { type: 'button', onclick: () => bring(true) }, 'Bring it in again')); return; } if (!g.errors.length) return keep([g], want); err.textContent = g.errors[0]; err.hidden = false; if (g.root.kids.length) more.replaceChildren(h('button', { type: 'button', onclick: guard(() => keep([g], want)) }, 'Bring in the part that could be read')); return; }
    choose(good, want);
  });
  box2.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey || (!ev.shiftKey && !box2.value.includes('\n') && !!box2.value.trim()))) { ev.preventDefault(); bring(); } });
  const s = sectionOf('chess');
  return { group: 'sec:chess', level: 2, still: true, scene: chessScene, dim: 0.3, title: 'New game', show() {
    ui.setGalaxies(null); steps(['personal', P], ['chess', `${P}/chess`], ['new']); bar('', 'chess');
    fill('page chess-new', h('h2', { style: `--c:${s.color}` }, 'New game'), h('form', { onsubmit: (ev) => { ev.preventDefault(); bring(); } }, h('label', { for: 'paste' }, 'Paste a Lichess game or study link, or a PGN'), box2, err, h('div', { class: 'inline' }, button, h('button', { type: 'button', onclick: guard(() => keep([newGame()], {})) }, 'Start from an empty board'))), more);
  }, leave() {} };
}

/* ---------- one game ---------- */

export function gamePage(id, { actions, connections } = {}) {
  const start = store.entry(id); let off, board, last, shape, pend = null, timer = 0, loud = 0, gone = false;
  const after = h('div', { class: 'chess-after' }), near = h('div'), head = h('header'), hold = h('div'), from = h('div', { class: 'chess-source' }), wrong = h('p', { class: 'bad', role: 'alert', hidden: true });
  // Kept on this device almost at once. GitHub hears about it after a pause, so an evening of analysis is not a hundred commits.
  const keep = async () => {
    clearTimeout(timer); if (!pend) return; const e = store.entry(id), now = pend, draft = store.draft(id); pend = null; if (!e) return;
    last = { ...last, ...now }; loud = 1;
    try { await store.save({ ...e, ...now }, { quiet: true }); if (draft) await store.keepDraft({ ...draft, ...now }); wrong.hidden = true; }
    catch (x) { pend ||= now; said(wrong, x.name === 'QuotaExceededError' ? { code: 1, message: 'This device is out of storage for the site, so the last change is not saved.' } : x); }
  };
  const send = () => { if (loud) { loud = 0; store.sync(); } };
  const changed = (x) => { const e = store.entry(id) || {}; pend = {}; for (const k of ['pgn', 'body']) if (x[k] !== (e[k] || '')) pend[k] = x[k]; if (!Object.keys(pend).length) { pend = null; return; } clearTimeout(timer); timer = setTimeout(async () => { await keep(); clearTimeout(send.t); send.t = setTimeout(send, 20000); }, 700); };
  const flush = () => { const p = keep(); clearTimeout(send.t); return p.then(send); };
  const onHide = () => { if (document.hidden) flush(); };

  const source = (e) => {
    const want = e.source ? readPaste(e.source) : {}, note = h('div', { class: 'note', role: 'status' }), say = (...x) => note.replaceChildren(...x.filter(Boolean));
    if (!/^https?:\/\//.test(e.source || '')) return [];
    const use = async (game) => { game.head.Imported = game.fresh; const mine = board.view.game.head.Orientation; if (mine) game.head.Orientation = mine; pend = { ...pend, pgn: toPgn(game) }; await flush(); build(store.entry(id), board.view.path()); };
    const refresh = async () => {
      say(h('p', {}, 'Asking Lichess…'));
      try {
        await keep(); const all = parsePgn(await fetchPgn(want)), theirs = all.length === 1 ? all[0] : all.find((g) => about(g).title === e.title) || all[0], now = parsePgn(store.entry(id).pgn || '')[0] || newGame();
        if (!theirs || theirs.errors.length) throw trouble(theirs?.errors[0] || 'Lichess sent nothing back.');
        theirs.fresh = stamp(theirs); if (theirs.fresh === (now.head.Imported || stamp(now))) return say(h('p', {}, 'Nothing new on Lichess.'));
        if (stamp(now) === now.head.Imported) { await use(theirs); return; }       // nothing was added here, so nothing can be lost
        const same = toFen(now.root.pos) === toFen(theirs.root.pos);
        say(h('p', {}, 'Lichess has a newer version, and you have added things here. ' + (same ? 'You can add what is new and keep all of yours, or start over from theirs.' : 'It starts from a different position now, so the two can not be joined. Taking theirs removes your lines and notes here.') + ' Your writing stays either way.'),
          same && h('button', { class: 'go', onclick: () => { const g = merge(now, theirs); g.fresh = theirs.fresh; use(g).catch(fail); } }, 'Add what is new'), h('button', { class: 'bad', onclick: () => use(theirs).catch(fail) }, 'Replace my lines and notes'), h('button', { onclick: () => say() }, 'Leave it'));
      } catch (x) { fail(x); }
    }, fail = (x) => { const p = h('p', { class: 'bad' }); said(p, x); say(p); };
    return [h('div', { class: 'inline' }, h('a', { href: e.source, target: '_blank', rel: 'noopener noreferrer' }, want.study ? 'Open the study on Lichess' : want.game ? 'Open the game on Lichess' : 'Where it came from'), (want.game || want.study) && h('button', { type: 'button', onclick: refresh }, 'Refresh from Lichess')), note];
  };
  const paintHead = (e) => { const g = board.view.game.head, good = (x) => x && !/^\?+$|^-$/.test(x) && x; head.replaceChildren(h('h2', {}, nameOf(e)), h('p', { class: 'when' }, [day(e.date, true), !/\/study\//.test(e.source || '') && good(g.Event) && good(g.Event).replace(/ https?:\S+/, ''), good(g.Opening)].filter(Boolean).join(' · '))); };
  function build(e, path) {
    const writing = board?.view.writing(), y = room.scrollTop; board?.view.stop();
    board = boardView({ pgn: e.pgn || '', body: e.body, editable: true, links: true, onChange: changed, from: path, head }); if (writing) board.view.write(true);
    last = { pgn: e.pgn || '', body: e.body }; hold.replaceChildren(board); from.replaceChildren(...source(e)); paintHead(e); room.scrollTop = y;
  }
  const draw = () => {
    const e = store.entry(id);
    if (!e) { if (gone !== 1) { gone = 1; board?.view.stop(); board = null; fill('page', h('div', { class: 'sky' }), h('p', { class: 'none' }, store.status.state === 'busy' ? 'Looking…' : 'This one is not here. It may have been deleted.')); } return; }
    if (!board) { gone = 0; fill('page game', wrong, hold, after); after.replaceChildren(from, near, actions ? actions(e) : ''); const o = opening?.id === id ? opening.ply : undefined; opening = null; build(e, o); }
    else if (!pend && ((e.pgn || '') !== last.pgn || e.body !== last.body)) build(e, board.view.path());      // another device, or another page, changed it
    // Only what it is tied to gets drawn again, so the board never loses its place.
    const now = JSON.stringify([e.title, e.date, tagsOf(e), connected(store.entries(), e).map((o) => [o.id, nameOf(o)])]);
    if (now !== shape) { shape = now; paintHead(e); const t = tagsOf(e); near.replaceChildren(...[t.length > 0 && h('div', { class: 'tags' }, t.map((x) => tagLink(x))), connections?.(e)].filter(Boolean)); }
  };
  return { group: 'sec:chess', level: 2, still: true, scene: chessScene, dim: 0.14, title: start ? nameOf(start) : 'Not found',
    show() { ui.setGalaxies(null); steps(['personal', P], ['chess', `${P}/chess`]); bar('', 'chess'); draw(); off = store.onChange(draw); document.addEventListener('visibilitychange', onHide); },
    leave() { off?.(); document.removeEventListener('visibilitychange', onHide); board?.view.stop(); flush(); sky.pulse(0); } };
}

/* ---------- all the games ---------- */

// Each game as a long exposure: its turning point, with every move that led there still glowing.
const minis = new Map();
function mini(e) {
  const c = h('canvas', { class: 'chess-mini', 'aria-hidden': 'true' }), key2 = e.pgn || ''; let busy = 0;
  const load = () => { if (!minis.has(key2)) { const g = parsePgn(key2)[0] || newGame(), n = turningPoint(g); minis.set(key2, { line: lineFrom(g.root), at: n, flipped: g.head.Orientation === 'black' }); } return minis.get(key2); };
  const paint = (m, n) => { const w = c.clientWidth || 132, g = sharp(c, w), path = pathOf(n); paintBoard(g, w); paintTrails(g, w, path.slice(1), m.flipped, 1); paintMen(g, w, n.pos.board, m.flipped, 1); };
  const see = new IntersectionObserver((x) => { if (!x[0].isIntersecting) return; see.disconnect(); setTimeout(() => { const m = load(); paint(m, m.at); c.classList.add('on'); }, 0); }, { rootMargin: '200px' }); see.observe(c);
  // Point at it and the whole game goes by.
  const show = () => { if (calm.matches || busy) return; const m = load(), all = m.line; let i = 0; if (all.length < 2) return; busy = setInterval(() => { if (!c.isConnected || i >= all.length) { clearInterval(busy); busy = 0; if (c.isConnected) setTimeout(() => !busy && paint(m, m.at), 900); return; } paint(m, all[i++]); }, Math.max(45, Math.min(160, 3600 / all.length))); };
  const stop = () => { if (!busy) return; clearInterval(busy); busy = 0; const m = load(); paint(m, m.at); };
  c.replay = show; c.still = stop; return c;
}
function gameRow(e) {
  const c = mini(e), lead = plain(e.body).split('\n').filter((l) => l.trim()).join(' ').slice(0, 150), head = /^\[Result "([^"]+)"\]/m.exec(e.pgn || '')?.[1], won = { '1-0': '1–0', '0-1': '0–1', '1/2-1/2': '½–½' }[head];
  return h('li', {}, h('a', { class: 'game-row', href: `${P}/e/${e.id}`, onpointerenter: (ev) => { if (ev.pointerType === 'mouse') c.replay(); }, onpointerleave: () => c.still() }, c, h('span', { class: 'what' }, h('b', {}, nameOf(e)), lead && h('span', {}, lead), h('small', {}, [won, day(e.date), tagsOf(e).slice(0, 3).map((t) => '#' + t).join(' '), store.isWaiting(e.id) && 'not uploaded yet'].filter(Boolean).join(' · ')))));
}
export function chessPage() {
  const s = sectionOf('chess'); let off, pick = '', drawn;
  const draw = () => {
    const all = store.entries().filter((e) => e.section === 'chess').sort(newest), tags = tagCounts(all).slice(0, 14); if (pick && !tags.some(([t]) => t === pick)) pick = ''; const list = pick ? all.filter((e) => tagsOf(e).includes(pick)) : all;
    const now = JSON.stringify([pick, list, list.map((e) => store.isWaiting(e.id)), all.length || store.status.state]); if (now === drawn) return; drawn = now;
    fill('page list', h('div', { class: 'sky' }), h('h2', { style: `--c:${s.color}` }, s.name), h('p', { class: 'about' }, s.about),
      tags.length > 1 && h('div', { class: 'tags' }, tags.map(([t, n]) => h('button', { class: 'tag', 'aria-pressed': String(t === pick), onclick: () => { pick = t === pick ? '' : t; draw(); } }, '#' + t, n > 1 && h('small', {}, n)))),
      all.length ? h('ol', { class: 'chess-games' }, list.map(gameRow)) : h('p', { class: 'none' }, store.status.state === 'busy' ? 'Looking…' : ['Nothing here yet. ', h('a', { href: `${P}/chess/new` }, 'Bring in your first game')]));
  };
  return { group: 'sec:chess', level: 2, scene: chessScene, title: s.name, show() { ui.setGalaxies(null); steps(['personal', P], ['chess']); bar('', 'chess', { to: `${P}/chess/new`, label: 'New game' }); draw(); fading(0.75, 0.2); off = store.onChange(draw); }, leave() { off?.(); unfade(); } };
}
