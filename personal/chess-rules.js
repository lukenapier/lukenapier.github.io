// Chess itself, with no browser in it: legal moves, FEN, move names (SAN), and PGN files as a tree of lines.
// A square is a number: 0 is a8, 7 is h8, 63 is h1. White pieces are capitals, as in FEN.

export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export const sq = (name) => name.charCodeAt(0) - 97 + (8 - name[1]) * 8;
export const sqName = (i) => 'abcdefgh'[i & 7] + (8 - (i >> 3));
const isWhite = (p) => p < 'a', colorOf = (p) => (p ? (isWhite(p) ? 'w' : 'b') : null), other = (c) => (c === 'w' ? 'b' : 'w');
export class ChessError extends Error {}

/* ---------- positions ---------- */

export function fromFen(fen) {
  const [rows, turn = 'w', castle = '-', ep = '-', half = '0', full = '1'] = String(fen).trim().split(/\s+/), bad = (why) => { throw new ChessError(why); }, board = [];
  for (const row of (rows || '').split('/')) {
    const from = board.length;
    for (const c of row) { if (/[1-8]/.test(c)) for (let i = 0; i < +c; i++) board.push(null); else if (/[pnbrqk]/i.test(c)) board.push(c); else bad('That position has a piece nobody knows.'); }
    if (board.length !== from + 8) bad('That position has a row that is not 8 squares long.');
  }
  if (board.length !== 64) bad('That position does not have 8 rows.');
  if (!/^[wb]$/.test(turn)) bad('That position does not say whose turn it is.');
  for (const k of 'Kk') if (board.filter((p) => p === k).length !== 1) bad('Each side needs exactly one king.');
  if (board.some((p, i) => /p/i.test(p || '') && (i < 8 || i > 55))) bad('A pawn can not stand on the first or last row.');
  // A right to castle only counts while king and rook are still at home.
  const home = { K: [60, 'K', 63, 'R'], Q: [60, 'K', 56, 'R'], k: [4, 'k', 7, 'r'], q: [4, 'k', 0, 'r'] };
  const rights = [...'KQkq'].filter((c) => castle.includes(c) && board[home[c][0]] === home[c][1] && board[home[c][2]] === home[c][3]).join('');
  let hop = /^[a-h][36]$/.test(ep) ? sq(ep) : null;
  if (hop !== null && (board[hop] || board[hop + (turn === 'w' ? 8 : -8)] !== (turn === 'w' ? 'p' : 'P') || hop >> 3 !== (turn === 'w' ? 2 : 5))) hop = null;
  const pos = { board, turn, castle: rights, ep: hop, half: +half || 0, full: Math.max(1, +full || 1) };
  if (attacked(board, board.indexOf(turn === 'w' ? 'k' : 'K'), turn)) bad('The side that just moved is in check, so that position can not happen.');
  return pos;
}
export function toFen(pos) {
  let out = '';
  for (let r = 0; r < 8; r++) { let gap = 0; for (let f = 0; f < 8; f++) { const p = pos.board[r * 8 + f]; if (!p) gap++; else { out += (gap || '') + p; gap = 0; } } out += (gap || '') + (r < 7 ? '/' : ''); }
  const ep = pos.ep !== null && legal(pos).some((m) => m.ep) ? sqName(pos.ep) : '-';     // only when someone can really take
  return `${out} ${pos.turn} ${pos.castle || '-'} ${ep} ${pos.half} ${pos.full}`;
}

/* ---------- how pieces move ---------- */

const LINES = [[-1, 0], [1, 0], [0, -1], [0, 1]], SLANTS = [[-1, -1], [-1, 1], [1, -1], [1, 1]], HOPS = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const WAYS = { n: HOPS, b: SLANTS, r: LINES, q: [...LINES, ...SLANTS], k: [...LINES, ...SLANTS] };
// For every square and piece, the squares it could reach on an empty board, one list per direction.
const RAYS = {};
for (const [k, ways] of Object.entries(WAYS)) RAYS[k] = Array.from({ length: 64 }, (_, i) => ways.map(([dr, df]) => { const out = []; for (let r = (i >> 3) + dr, f = (i & 7) + df; r >= 0 && r < 8 && f >= 0 && f < 8; r += dr, f += df) { out.push(r * 8 + f); if (k === 'n' || k === 'k') break; } return out; }).filter((x) => x.length));

// Does this color attack the square?
function attacked(board, i, by) {
  const P = (k) => (by === 'w' ? k.toUpperCase() : k), f = i & 7, back = i + (by === 'w' ? 8 : -8);
  if (back >= 0 && back < 64 && ((f > 0 && board[back - 1] === P('p')) || (f < 7 && board[back + 1] === P('p')))) return true;
  for (const [t] of RAYS.n[i]) if (board[t] === P('n')) return true;
  for (const [t] of RAYS.k[i]) if (board[t] === P('k')) return true;
  for (const [kind, rays] of [['r', RAYS.r[i]], ['b', RAYS.b[i]]]) for (const ray of rays) for (const t of ray) { const p = board[t]; if (p) { if (p === P(kind) || p === P('q')) return true; break; } }
  return false;
}
export const kingOf = (pos, c = pos.turn) => pos.board.indexOf(c === 'w' ? 'K' : 'k');
export const inCheck = (pos) => attacked(pos.board, kingOf(pos), other(pos.turn));

function* reach(pos, i) {
  const { board, turn } = pos, p = board[i], kind = p.toLowerCase(), foe = (t) => board[t] && colorOf(board[t]) !== turn;
  if (kind === 'p') {
    const up = turn === 'w' ? -8 : 8, last = turn === 'w' ? 0 : 7, first = turn === 'w' ? 6 : 1, f = i & 7;
    const step = function* (t, more) { if (t >> 3 === last) for (const promo of 'qnrb') yield { from: i, to: t, piece: p, promo, ...more }; else yield { from: i, to: t, piece: p, ...more }; };
    if (!board[i + up]) { yield* step(i + up); if (i >> 3 === first && !board[i + up * 2]) yield { from: i, to: i + up * 2, piece: p, hop: i + up }; }
    for (const d of [-1, 1]) { if (f + d < 0 || f + d > 7) continue; const t = i + up + d; if (foe(t)) yield* step(t, { took: board[t], at: t }); else if (t === pos.ep) yield { from: i, to: t, piece: p, took: board[t - up], at: t - up, ep: true }; }
    return;
  }
  for (const ray of RAYS[kind][i]) for (const t of ray) { if (!board[t]) { yield { from: i, to: t, piece: p }; continue; } if (foe(t)) yield { from: i, to: t, piece: p, took: board[t], at: t }; break; }
  if (kind === 'k') for (const [right, side] of turn === 'w' ? [['K', 1], ['Q', -1]] : [['k', 1], ['q', -1]]) {
    if (!pos.castle.includes(right)) continue;
    const rook = side > 0 ? i + 3 : i - 4, by = other(turn);
    let clear = true; for (let t = i + side; t !== rook; t += side) if (board[t]) clear = false;
    if (clear && ![i, i + side, i + 2 * side].some((t) => attacked(board, t, by))) yield { from: i, to: i + 2 * side, piece: p, rook: [rook, i + side] };
  }
}
const HOME = { 60: 'KQ', 63: 'K', 56: 'Q', 4: 'kq', 7: 'k', 0: 'q' };
// Play a move. Positions never change, so every step of a game can be kept.
export function play(pos, m) {
  if (m.pass) return { ...pos, turn: other(pos.turn), ep: null, half: pos.half + 1, full: pos.full + (pos.turn === 'b' ? 1 : 0) };
  const board = pos.board.slice();
  if (m.took) board[m.at] = null;
  board[m.from] = null; board[m.to] = m.promo ? (isWhite(m.piece) ? m.promo.toUpperCase() : m.promo) : m.piece;
  if (m.rook) { board[m.rook[1]] = board[m.rook[0]]; board[m.rook[0]] = null; }
  const gone = (HOME[m.from] || '') + (HOME[m.to] || ''), castle = gone ? [...pos.castle].filter((c) => !gone.includes(c)).join('') : pos.castle;
  return { board, turn: other(pos.turn), castle, ep: m.hop ?? null, half: m.took || /p/i.test(m.piece) ? 0 : pos.half + 1, full: pos.full + (pos.turn === 'b' ? 1 : 0) };
}
const known = new WeakMap();
export function legal(pos) {
  if (known.has(pos)) return known.get(pos);
  const out = [], by = other(pos.turn);
  for (let i = 0; i < 64; i++) if (colorOf(pos.board[i]) === pos.turn) for (const m of reach(pos, i)) { const next = play(pos, m); if (!attacked(next.board, kingOf(next, pos.turn), by)) out.push(m); }
  known.set(pos, out); return out;
}
// How the game stands: '' while it goes on.
export function ending(pos) {
  if (!legal(pos).length) return inCheck(pos) ? 'checkmate' : 'stalemate';
  const men = pos.board.filter((p) => p && !/k/i.test(p));
  if (!men.length || (men.length === 1 && /[bn]/i.test(men[0]))) return 'not enough pieces to win';
  return '';
}
export function perft(pos, depth) { const all = legal(pos); return depth <= 1 ? (depth ? all.length : 1) : all.reduce((n, m) => n + perft(play(pos, m), depth - 1), 0); }

/* ---------- move names ---------- */

export function toSan(pos, m) {
  if (m.pass) return '--';
  let s;
  if (m.rook) s = m.to > m.from ? 'O-O' : 'O-O-O';
  else if (/p/i.test(m.piece)) s = (m.took ? sqName(m.from)[0] + 'x' : '') + sqName(m.to) + (m.promo ? '=' + m.promo.toUpperCase() : '');
  else {
    const twins = legal(pos).filter((o) => o.piece === m.piece && o.to === m.to && o.from !== m.from), a = sqName(m.from);
    const which = !twins.length ? '' : twins.every((o) => (o.from & 7) !== (m.from & 7)) ? a[0] : twins.every((o) => o.from >> 3 !== m.from >> 3) ? a[1] : a;
    s = m.piece.toUpperCase() + which + (m.took ? 'x' : '') + sqName(m.to);
  }
  const next = play(pos, m);
  return s + (inCheck(next) ? (legal(next).length ? '+' : '#') : '');
}
// Reads what people really write: Nf3, N1f3, Ng1-f3, e8Q, 0-0, exd6 e.p. Returns null when it is not one legal move.
export function fromSan(pos, text) {
  const s = text.replace(/\s*e\.?p\.?$/, '').replace(/[+#!?]+$/, '');
  if (s === '--' || s === 'Z0') return inCheck(pos) ? null : { pass: true };
  if (/^[0Oo]-?[0Oo](-?[0Oo])?$/.test(s)) { const long = s.replaceAll('-', '').length === 3; return legal(pos).find((m) => m.rook && m.to < m.from === long) || null; }
  const x = /^([KQRBNP])?([a-h])?([1-8])?[x:-]?([a-h][1-8])(?:=?\(?([QRBNqrbn])\)?)?$/.exec(s); if (!x) return null;
  const kind = (x[1] || '').toLowerCase(), to = sq(x[4]), promo = x[5]?.toLowerCase();
  const plain = !kind && x[2] && x[3];                      // e2e4, or g1f3, as computers write it
  const fits = legal(pos).filter((m) => m.to === to && (plain || m.piece.toLowerCase() === (kind || 'p')) && (!x[2] || sqName(m.from)[0] === x[2]) && (!x[3] || sqName(m.from)[1] === x[3]) && (m.promo || undefined) === (m.promo ? promo || 'q' : promo));
  return fits.length === 1 ? fits[0] : null;
}

/* ---------- games as trees ---------- */
// A node is one move: { san, move, pos, ply, up, kids, text, before, nags, csl, cal, clk, eval, key, more }.
// kids[0] is the main line, the rest are other ideas. The root is the position before any move.

const fresh = (o) => ({ san: '', move: null, pos: null, ply: 0, up: null, kids: [], text: '', before: '', nags: [], csl: [], cal: [], clk: null, eval: null, key: false, more: [], ...o });
export function newGame(fen, head = {}) {
  const pos = fromFen(fen || START), set = toFen(pos) !== START;
  return { head: { ...head, ...(set ? { SetUp: '1', FEN: toFen(pos) } : {}) }, root: fresh({ pos, ply: (pos.full - 1) * 2 + (pos.turn === 'b' ? 1 : 0) }), result: '*', errors: [] };
}
export function addMove(node, move) {
  const san = toSan(node.pos, move), there = node.kids.find((k) => k.san === san); if (there) return there;
  const kid = fresh({ san, move, pos: play(node.pos, move), ply: node.ply + 1, up: node }); node.kids.push(kid); return kid;
}
export const pathOf = (node) => { const out = []; for (let n = node; n; n = n.up) out.unshift(n); return out; };
export const lineFrom = (node) => { const out = []; for (let n = node; n; n = n.kids[0]) out.push(n); return out; };
export const mainLine = (game) => lineFrom(game.root);
export const inMain = (node) => { for (let n = node; n.up; n = n.up) if (n.up.kids[0] !== n) return false; return true; };
export function* everyNode(from) { const todo = [from]; while (todo.length) { const n = todo.pop(); yield n; todo.push(...[...n.kids].reverse()); } }
export const moveNumber = (node) => `${Math.ceil(node.ply / 2)}${node.ply % 2 ? '.' : '…'}`;
export const GLYPHS = { 1: '!', 2: '?', 3: '!!', 4: '??', 5: '!?', 6: '?!', 7: '□', 10: '=', 13: '∞', 14: '⩲', 15: '⩱', 16: '±', 17: '∓', 18: '+−', 19: '−+', 22: '⨀', 23: '⨀', 32: '⟳', 36: '→', 40: '↑', 132: '⇆', 138: '⨁', 146: 'N' };
const SUFFIX = { '!': 1, '?': 2, '!!': 3, '??': 4, '!?': 5, '?!': 6 };

/* ---------- PGN ---------- */

const secs = (s) => s.split(':').reduce((n, x) => n * 60 + parseFloat(x), 0);
export const clock = (t) => { const s = Math.max(0, Math.floor(t)), two = (n) => String(n).padStart(2, '0'); return `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`; };
// Comments carry drawings, clocks and engine scores as [%commands]. The words are what is left.
function takeComment(node, raw, first) {
  const text = raw.replace(/\[%(\w+)\s*([^\]]*)\]/g, (all, cmd, v) => {
    v = v.trim();
    if (cmd === 'csl' || cmd === 'cal') { const shape = cmd === 'csl' ? /^[GRYB][a-h][1-8]$/ : /^[GRYB][a-h][1-8][a-h][1-8]$/; for (const x of v.split(/[\s,]+/)) if (shape.test(x) && !node[cmd].includes(x)) node[cmd].push(x); }
    else if (cmd === 'clk' && /^[\d:.]+$/.test(v)) node.clk = secs(v);
    else if (cmd === 'eval' && /^#?[-+]?\d/.test(v)) { const x = v.split(',')[0]; node.eval = x[0] === '#' ? { mate: parseInt(x.slice(1), 10) } : { cp: Math.round(parseFloat(x) * 100) }; }
    else if (cmd === 'key') node.key = true;
    else node.more.push(all);
    return ' ';
  }).split('\n').map((l) => l.replace(/[ \t]+/g, ' ').trim()).join('\n').trim();
  if (text) { const k = first ? 'before' : 'text'; node[k] = node[k] ? node[k] + '\n' + text : text; }
}
// Some programs fold long lines at 80 letters. Those breaks are not the writer's.
const folded = (s) => { const l = s.split('\n').filter((x) => x.trim()); return l.length > 3 && l.every((x) => x.length <= 82) && l.slice(0, -1).filter((x) => x.length > 60).length >= (l.length - 1) * 0.6; };

const TOKEN = /\{([^}]*)\}?|;([^\n]*)|\$(\d+)|([()])|(1-0|0-1|1\/2-1\/2|½-½|\*)(?![\w-])|(\d+)\s*\.+|(\d+)(?=\s)|([^\s(){};$]+)/g;
// One file can hold many games. Lichess sends each chapter of a study as one.
export function parsePgn(text, { unfold = false } = {}) {
  const src = String(text).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/^%.*$/gm, ''), games = [];
  // A header line only counts outside a comment, so the text is walked once, piece by piece.
  let at = 0;
  const head = /\s*\[\s*(\w+)\s+"((?:[^"\\\n]|\\.)*)"\s*\]/y;
  while (at < src.length) {
    const tags = {};
    for (let m; head.lastIndex = at, (m = head.exec(src));) { tags[m[1]] = m[2].replace(/\\(["\\])/g, '$1'); at = head.lastIndex; }
    const from = at; let deep = false;
    while (at < src.length) { const c = src[at]; if (deep) { if (c === '}') deep = false; } else if (c === '{') deep = true; else if (c === ';') { const n = src.indexOf('\n', at); at = n < 0 ? src.length : n; continue; } else if (c === '[' && /^\[\s*\w+\s+"/.test(src.slice(at, at + 60))) break; at++; }
    const body = src.slice(from, at); if (!body.trim() && !Object.keys(tags).length) break;
    games.push(readGame(tags, unfold && folded(body) ? body.replace(/\{[^}]*\}/g, (c) => c.replace(/\s*\n\s*/g, ' ')) : body));
  }
  return games;
}
const WON = /^(1-0|0-1|1\/2-1\/2|\*)$/;
function readGame(head, body) {
  const kind = head.Variant?.trim(); let game;
  if (kind && !/^(standard|chess|from position)$/i.test(kind)) { game = newGame(); game.head = head; game.errors.push(`This is a game of ${kind}. Only standard chess can be replayed here.`); game.variant = kind; return game; }
  try { game = newGame(head.FEN); } catch (e) { game = newGame(); game.errors.push(e.message); game.head = head; return game; }
  game.head = head; if (WON.test(head.Result || '')) game.result = head.Result;
  let node = game.root, fresh1 = false, skip = 0; const stack = [];
  // Words written before a side line starts wait for its first move.
  let waiting = [];
  for (const m of body.matchAll(TOKEN)) {
    const [, note, rest, nag, paren, result, , , word] = m;
    if (skip) { if (paren === '(') skip++; else if (paren === ')') skip--; if (skip) continue; if (paren === ')') { const s = stack.pop(); node = s.node; fresh1 = false; waiting = []; } continue; }
    if (note !== undefined || rest !== undefined) { const c = note ?? rest; if (fresh1) waiting.push(c); else takeComment(node, c); continue; }
    if (nag) { if (!fresh1 && node.up && !node.nags.includes(+nag)) node.nags.push(+nag); continue; }
    if (paren === '(') { if (!node.up) { skip = 1; stack.push({ node }); continue; } stack.push({ node }); node = node.up; fresh1 = true; waiting = []; continue; }
    if (paren === ')') { if (stack.length) node = stack.pop().node; fresh1 = false; waiting = []; continue; }
    if (result) { if (!stack.length) { game.result = result === '½-½' ? '1/2-1/2' : result; } continue; }
    if (!word || /^\.+$/.test(word)) continue;
    if (SUFFIX[word]) { if (node.up) node.nags.push(SUFFIX[word]); continue; }
    if (/^e\.?p\.?$/.test(word)) continue;
    const move = fromSan(node.pos, word);
    if (!move) {
      const where = { ply: node.ply + 1 }; game.errors.push(`Move ${moveNumber(where)} ${word} is not a legal move here${stack.length ? ', so that side line stops there' : ', so the game stops there'}.`);
      if (!stack.length) return game; skip = 1; continue;
    }
    const next = addMove(node, move), suffix = /[!?]+$/.exec(word)?.[0];
    if (fresh1) { for (const c of waiting) takeComment(next, c, true); waiting = []; fresh1 = false; }
    if (SUFFIX[suffix] && !next.nags.includes(SUFFIX[suffix])) next.nags.push(SUFFIX[suffix]);
    node = next;
  }
  return game;
}

const clean = (s) => s.replaceAll('{', '(').replaceAll('}', ')').replace(/\[%/g, '[ %').trim();
function notes(n) {
  const cmd = [n.key && '[%key]', n.csl.length && `[%csl ${n.csl.join(',')}]`, n.cal.length && `[%cal ${n.cal.join(',')}]`, n.eval && `[%eval ${n.eval.mate !== undefined ? '#' + n.eval.mate : (n.eval.cp / 100).toFixed(2)}]`, n.clk !== null && `[%clk ${clock(n.clk)}]`, ...n.more].filter(Boolean).join(' ');
  const all = [clean(n.text), cmd].filter(Boolean).join(' ');
  return all ? `{ ${all} }` : '';
}
const ORDER = ['Event', 'Site', 'Date', 'Round', 'White', 'Black', 'Result'];
export function toPgn(game, { headers = true } = {}) {
  const out = [];
  const say = (n, num) => { if (n.before) out.push(`{ ${clean(n.before)} }`); if (n.ply % 2 || num || n.before) out.push(`${Math.ceil(n.ply / 2)}${n.ply % 2 ? '.' : '...'}`); out.push(n.san, ...n.nags.map((g) => '$' + g)); const c = notes(n); if (c) out.push(c); return !!c; };
  // The number is written again after anything that interrupts, as other programs expect.
  const walk = (node, num) => {
    for (let n = node; n.kids.length;) {
      const [main, ...rest] = n.kids; num = say(main, num);
      for (const r of rest) { const at = out.length, c = say(r, true); walk(r, c); out[at] = '(' + out[at]; out[out.length - 1] += ')'; num = true; }
      n = main;
    }
  };
  const first = notes(game.root); if (first) out.push(first);
  walk(game.root, true); out.push(game.result);
  const moves = out.join(' ');
  if (!headers) return moves;
  const h = { ...game.head, Result: game.result }, keys = [...ORDER.filter((k) => k in h), ...Object.keys(h).filter((k) => !ORDER.includes(k))];
  return keys.map((k) => `[${k} "${String(h[k]).replace(/\s+/g, ' ').replace(/(["\\])/g, '\\$1')}"]`).join('\n') + '\n\n' + moves + '\n';
}

// Bring in what is new from another copy of the same game, without losing anything in this one.
export function merge(mine, theirs) {
  const walk = (a, b) => {
    for (const k of ['text', 'before']) if (b[k] && !a[k].includes(b[k])) a[k] = a[k] ? a[k] + '\n' + b[k] : b[k];
    for (const k of ['nags', 'csl', 'cal', 'more']) for (const x of b[k]) if (!a[k].includes(x)) a[k].push(x);
    a.eval ||= b.eval; a.clk ??= b.clk; a.key ||= b.key;
    for (const k of b.kids) walk(addMove(a, k.move), k);
  };
  walk(mine.root, theirs.root); mine.head = { ...theirs.head, ...mine.head }; if (mine.result === '*') mine.result = theirs.result; return mine;
}

/* ---------- reading the game ---------- */

// White's chances from -1 to 1, the way Lichess bends engine scores so that +9 and +12 look alike.
export const chance = (e) => (!e ? null : e.mate !== undefined ? (e.mate > 0 || Object.is(e.mate, 0) ? 1 : -1) : 2 / (1 + Math.exp(-0.00368 * e.cp)) - 1);
export const scoreText = (e) => (!e ? '' : e.mate !== undefined ? `${e.mate < 0 ? '−' : ''}M${Math.abs(e.mate)}` : `${e.cp > 0 ? '+' : e.cp < 0 ? '−' : ''}${(Math.abs(e.cp) / 100).toFixed(1)}`);
const WORTH = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export const material = (pos) => pos.board.reduce((n, p) => n + (p ? (isWhite(p) ? 1 : -1) * WORTH[p.toLowerCase()] : 0), 0);
// The moment worth looking at: the first one marked by hand, else the biggest swing, else how it ended.
export function turningPoint(game) {
  const line = mainLine(game), marked = line.find((n) => n.key); if (marked) return marked;
  let best = null, most = 0.25;
  for (let i = 1; i < line.length; i++) { const a = chance(line[i - 1].eval), b = chance(line[i].eval); if (a !== null && b !== null && Math.abs(b - a) > most) { most = Math.abs(b - a); best = line[i]; } }
  return best || line.at(-1);
}

// Find the moves mentioned in writing: "14. Nf3", "14...Qh4", "move 23", or just "Nxe5" when that was played.
const SAID = /(?<![\p{L}\p{N}])(?:(?:[Mm]ove\s+)(\d{1,3})(?![\p{N}.]|\s*\.)|(?:(\d{1,3})\s?(\.{3}|…|\.)\s?)?((?:[KQRBN][a-h]?[1-8]?x?[a-h][1-8]|[a-h]x?[a-h]?[1-8](?:=[QRBN])?|[O0]-[O0](?:-[O0])?)[+#]?[!?]{0,2}))(?![\p{L}\p{N}])/gu;
export function mentions(text, game, start = game.root) {
  const out = [], bare = (s) => s.replace(/[+#!?]+$/, '').replaceAll('0', 'O'), main = mainLine(game); let last = start;
  for (const m of text.matchAll(SAID)) {
    const [all, num, n, dots, san] = m; let hit = null;
    if (num) hit = main.find((x) => x.up && Math.ceil(x.ply / 2) === +num) || null;
    else {
      const name = /^[0O]-/.test(san) ? bare(san) : san.replace(/[+#!?]+$/, ''), black = dots && dots !== '.';
      const fits = []; for (const x of everyNode(game.root)) if (x.up && bare(x.san) === name) fits.push(x);
      if (n) hit = fits.find((x) => Math.ceil(x.ply / 2) === +n && (black ? x.ply % 2 === 0 : x.ply % 2 === 1)) || fits.find((x) => Math.ceil(x.ply / 2) === +n) || null;
      // "e4" on its own is usually a square, so a bare pawn step is left alone.
      // "12. Nf3 Nc6": a name right after another move is most likely the reply to it.
      else { const reply = last.kids.find((k) => bare(k.san) === name); if (reply && /^[\s,]*$/.test(text.slice(out.at(-1)?.end ?? 0, m.index)) && out.length) hit = reply; else if (!/^[a-h][1-8]$/.test(name)) hit = reply || fits.find((x) => inMain(x) && x.ply > last.ply) || fits.find(inMain) || fits[0] || null; }
    }
    if (hit) { out.push({ at: m.index, end: m.index + all.length, text: all, node: hit }); last = hit; }
  }
  return out;
}

/* ---------- Lichess addresses ---------- */

// What was pasted: { game }, { study, chapter }, { pgn }, { fen } or { trouble }.
const ROOMS = new Set(['training', 'analysis', 'practice', 'streamer', 'insights', 'features']);
export function readPaste(text) {
  const s = text.trim(), url = /(?:https?:\/\/)?(?:www\.)?lichess\.org\/[^\s"<>]+/i.exec(s);
  if (/^\s*\[\w+\s+"/.test(s) || /(^|\s)1\s*\./.test(s)) return { pgn: s };
  if (url) {
    const u = new URL(/^http/i.test(url[0]) ? url[0] : 'https://' + url[0]), p = u.pathname.split('/').filter(Boolean), id = (x, n = 8) => (new RegExp(`^[A-Za-z0-9]{${n}}$`).test(x || '') ? x : undefined);
    if (p[0] === 'study' || (p[0] === 'embed' && p[1] === 'study')) { const r = p.filter((x) => x !== 'study' && x !== 'embed'); if (id(r[0])) return { study: r[0], chapter: id(r[1]) }; return { trouble: 'That link goes to a list of studies. Open the one you want and copy its link.' }; }
    if (p[0] === 'broadcast' && id(p[3])) return { study: p[3], chapter: id(p[4]) };
    if (p[0] === 'analysis' && p.length > 1) { const fen = decodeURIComponent(p.slice(p[1] === 'standard' ? 2 : 1).join('/')).replaceAll('_', ' '); if (fen.split('/').length === 8) return { fen }; }
    const g = p[0] === 'embed' ? p.filter((x) => x !== 'embed' && x !== 'game')[0] : p[0];
    if (!ROOMS.has(g) && (id(g) || id(g, 12))) return { game: g.slice(0, 8), black: p.includes('black') || undefined, ply: /^#\d+$/.test(u.hash) ? +u.hash.slice(1) : undefined };
    return { trouble: 'That Lichess page is not a game or a study. Open the game itself and copy the link from there.' };
  }
  if (/chess\.com\//i.test(s)) return { trouble: 'Chess.com does not let other sites read its games. Open the game there, press Share, copy the PGN and paste that here.' };
  if (/^[pnbrqkPNBRQK1-8/]+\s+[wb](\s|$)/.test(s)) return { fen: s };
  if (/^https?:\/\//i.test(s)) return { trouble: 'Only Lichess links can be opened from here. For other sites, paste the PGN.' };
  if (/^(?:[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8]|O-O)[+#!?]*(\s|$)/.test(s)) return { pgn: s };
  return { trouble: s ? 'That does not look like a Lichess link or a PGN.' : 'Paste a link or a PGN first.' };
}
// The name, date and address an imported game should get.
export function about(game, source) {
  const H = game.head, known = (x) => (x && !/^\?+$/.test(x.trim()) ? x.trim() : ''), w = known(H.White), b = known(H.Black);
  const chapter = known(H.ChapterName) || (H.StudyName && H.Event?.startsWith(H.StudyName + ': ') ? H.Event.slice(H.StudyName.length + 2) : /\/study\//.test(H.Site || source || '') ? known(H.Event) : '');
  const d = /^(\d{4})\.(\d\d)\.(\d\d)$/.exec(H.Date && !H.Date.includes('?') ? H.Date : H.UTCDate || ''), real = d && !Number.isNaN(Date.parse(`${d[1]}-${d[2]}-${d[3]}`));
  const link = H.ChapterURL || (/^https:\/\/lichess\.org\//.test(H.Site || '') ? H.Site : '') || source || '';
  return { title: w && b ? `${w} vs ${b}` : chapter || w || b, chapter, date: real ? `${d[1]}-${d[2]}-${d[3]}` : undefined, source: link };
}
