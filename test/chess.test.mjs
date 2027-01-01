import test from 'node:test';
import assert from 'node:assert/strict';
import { START, sq, fromFen, toFen, legal, play, ending, inCheck, perft, toSan, fromSan, parsePgn, toPgn, newGame, addMove, mainLine, everyNode, merge, mentions, readPaste, about, turningPoint, chance, scoreText } from '../personal/chess-rules.js';

const after = (fen, ...sans) => sans.reduce((p, s) => { const m = fromSan(p, s); assert.ok(m, `${s} should be legal`); return play(p, m); }, fromFen(fen));
const sans = (g) => mainLine(g).slice(1).map((n) => n.san);
const KIWI = 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1';

test('every legal move is found, and no others', () => {
  for (const [fen, depth, n] of [[START, 4, 197281], [KIWI, 3, 97862], ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 4, 43238], ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 3, 9467], ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3, 62379]]) assert.equal(perft(fromFen(fen), depth), n, fen);
});
test('positions survive being written down, and impossible ones are refused', () => {
  for (const f of [START, KIWI, '8/8/8/8/8/5k2/6q1/7K w - - 12 80']) assert.equal(toFen(fromFen(f)), f);
  assert.equal(toFen(after(START, 'e4')), 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1');       // nobody can take on e3
  assert.match(toFen(after(START, 'e4', 'a6', 'e5', 'd5')), / w KQkq d6 0 3$/);
  assert.equal(fromFen('4k3/8/8/8/8/8/8/4K2R w KQkq - 0 1').castle, 'K');
  for (const f of ['', 'nonsense', '8/8/8/8/8/8/8/8 w - - 0 1', '4k3/8/8/8/8/8/8/4K2P w - - 0 1', '4k3/8/8/8/8/8/8/4K3 x - - 0 1', '4k3/4R3/8/8/8/8/8/4K3 w - - 0 1', '9/8/8/8/8/8/8/8 w - - 0 1']) assert.throws(() => fromFen(f), f);
});
test('castling, en passant, promotion and the ways a game ends', () => {
  const k = after('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'O-O', 'O-O-O'); assert.equal(toFen(k), '2kr3r/8/8/8/8/8/8/R4RK1 w - - 2 2');
  assert.equal(fromSan(fromFen('4k3/8/8/8/8/5r2/8/4K2R w K - 0 1'), 'O-O'), null);                               // through check
  assert.ok(fromSan(fromFen('1r2k3/8/8/8/8/8/8/R3K3 w Q - 0 1'), 'O-O-O'));                                     // only the rook crosses an attacked square
  assert.equal(after(START, 'e4', 'a6', 'e5', 'd5', 'exd6').board[sq('d5')], null);
  assert.equal(fromSan(after(START, 'e4', 'a6', 'e5', 'd5', 'h3', 'h6'), 'exd6'), null);                        // one move too late
  const p = fromFen('1n2k3/P7/8/8/8/8/8/4K3 w - - 0 1'); assert.equal(legal(p).filter((m) => m.promo).length, 8); assert.equal(toSan(p, fromSan(p, 'axb8=Q+')), 'axb8=Q+'); assert.equal(toSan(p, fromSan(p, 'a8N')), 'a8=N');
  const mate = after(START, 'f3', 'e5', 'g4', 'Qh4'); assert.equal(ending(mate), 'checkmate'); assert.ok(inCheck(mate));
  assert.equal(ending(fromFen('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')), 'stalemate'); assert.equal(ending(fromFen('7k/8/6K1/8/8/8/8/8 b - - 0 1')), 'not enough pieces to win'); assert.equal(ending(fromFen(START)), '');
});
test('move names say just enough to be clear, and sloppy ones are still read', () => {
  const name = (fen, a, b) => { const p = fromFen(fen); return toSan(p, legal(p).find((m) => m.from === sq(a) && m.to === sq(b))); };
  assert.equal(name('4k3/8/8/8/8/8/8/R4RK1 w - - 0 1', 'a1', 'd1'), 'Rad1');
  assert.equal(name('4k3/8/R7/8/8/8/R7/6K1 w - - 0 1', 'a6', 'a4'), 'R6a4');
  assert.equal(name('1k6/8/8/3Q3Q/8/8/K7/7Q w - - 0 1', 'h5', 'd1'), 'Qh5d1');
  assert.equal(name('4k3/8/8/b7/8/2N3N1/8/4K3 w - - 0 1', 'g3', 'e4'), 'Ne4');                                    // the other knight is pinned, so no letter is needed
  const p = after(START, 'e4', 'e5');
  for (const s of ['Nf3', 'Ng1f3', 'Ng1-f3', 'Ngf3', 'N1f3', 'g1f3', 'Nf3!?', 'Nf3+']) assert.equal(toSan(p, fromSan(p, s)), 'Nf3', s);
  for (const s of ['Nf6', 'Ke3', 'hello', 'e9', '', 'O-O']) assert.equal(fromSan(p, s), null, s);
});

const RICH = `[Event "Club night \\"B\\""]
[White "Ana"]
[Black "Luis"]
[Result "1-0"]
[Date "2026.03.14"]

{ Before it starts. [%csl Ge4] } 1. e4 { [%eval 0.24] [%clk 0:03:00] } 1... e5 $5 (1... c5 { Sharper. } 2. Nf3 (2. c3 d5) 2... d6) (1... e6?!) 2. Nf3 { [%key] The
second line. [%cal Gf3e5,Rb8c6] } 2... Nc6 ({ Or here } 2... Nf6 3. Nxe5) 3. Bb5 a6 ; a loose remark
4. Ba4 1-0`;
test('a PGN keeps its lines, words, drawings, clocks and scores', () => {
  const [g] = parsePgn(RICH); assert.deepEqual(g.errors, []); assert.deepEqual(sans(g), ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4']);
  const [root, e4, e5, nf3, nc6, , a6] = mainLine(g);
  assert.equal(g.head.Event, 'Club night "B"'); assert.equal(root.text, 'Before it starts.'); assert.deepEqual(root.csl, ['Ge4']);
  assert.deepEqual([e4.eval, e4.clk, e4.text], [{ cp: 24 }, 180, '']); assert.deepEqual(e5.nags, [5]); assert.deepEqual(e4.kids.map((k) => k.san), ['e5', 'c5', 'e6']); assert.deepEqual(e4.kids[2].nags, [6]);
  assert.deepEqual(e4.kids[1].kids.map((k) => k.san), ['Nf3', 'c3']); assert.equal(nf3.key, true); assert.equal(nf3.text, 'The\nsecond line.'); assert.deepEqual(nf3.cal, ['Gf3e5', 'Rb8c6']);
  assert.equal(nf3.kids[1].before, 'Or here'); assert.equal(nc6.text, ''); assert.equal(a6.text, 'a loose remark');
  const once = toPgn(g), again = toPgn(parsePgn(once)[0]); assert.equal(again, once); assert.match(once, /\(1\.\.\. c5 \{ Sharper\. \} 2\. Nf3 \(2\. c3 d5\) 2\.\.\. d6\)/); assert.match(once, /1-0\n$/);
});
test('a game from a position, with Black to move, keeps its numbers', () => {
  const [g] = parsePgn('[SetUp "1"]\n[FEN "4k3/8/8/8/8/8/4P3/4K3 b - - 0 40"]\n\n40... Kd7 41. e4 *'); assert.deepEqual(sans(g), ['Kd7', 'e4']);
  assert.match(toPgn(g), /\n\n40\.\.\. Kd7 41\. e4 \*/); assert.equal(newGame(KIWI).head.FEN, KIWI); assert.equal(newGame().head.FEN, undefined);
});
test('a study comes apart into chapters, even when a comment looks like a header', () => {
  const g = parsePgn('[Event "S: One"]\n[Site "https://lichess.org/study/abcdefgh/11111111"]\n\n1. e4 { he said\n[Event "no"] } *\n\n\n[Event "S: Two"]\n[StudyName "S"]\n[ChapterName "Two"]\n[ChapterURL "https://lichess.org/study/abcdefgh/22222222"]\n\n*\n\n[Event "S: Three"]\n\n1. d4 d5 *');
  assert.deepEqual(g.map((x) => x.head.Event), ['S: One', 'S: Two', 'S: Three']); assert.equal(mainLine(g[0])[1].text, 'he said\n[Event "no"]');
  assert.equal(about(g[1]).title, 'Two'); assert.equal(about(g[1]).source, 'https://lichess.org/study/abcdefgh/22222222');
});
test('broken and unusual PGN says what is wrong and keeps the rest', () => {
  const [a] = parsePgn('1. e4 e5 2. Ke3 Nc6'); assert.deepEqual(sans(a), ['e4', 'e5']); assert.match(a.errors[0], /2\. Ke3/);
  const [b] = parsePgn('1. e4 e5 (1... Nf9 2. d4 (2. c4)) 2. Nf3 *'); assert.deepEqual(sans(b), ['e4', 'e5', 'Nf3']); assert.equal(b.errors.length, 1);
  const [c] = parsePgn('[Variant "Chess960"]\n[FEN "bqnbrnkr/pppppppp/8/8/8/8/PPPPPPPP/BQNBRNKR w KQkq - 0 1"]\n\n1. d4 *'); assert.match(c.errors[0], /Chess960/);
  assert.deepEqual(sans(parsePgn('e4 e5 Nf3')[0]), ['e4', 'e5', 'Nf3']); assert.deepEqual(sans(parsePgn('1.e4 e5 2.-- d5 *')[0]), ['e4', 'e5', '--', 'd5']);
  assert.equal(parsePgn('   ').length, 0); assert.equal(parsePgn('1. e4 {never closed')[0].root.kids[0].text, 'never closed');
  const long = '{ ' + Array.from({ length: 5 }, () => 'word '.repeat(14).trim()).join('\n') + ' }'; assert.ok(!parsePgn('1. e4 ' + long.slice(0, 64) + '\n' + long.slice(64), { unfold: true })[0].root.kids[0].text.includes('\n'));
});
test('writing can not break the file it is saved in', () => {
  const g = newGame(), n = addMove(g.root, fromSan(g.root.pos, 'e4')); n.text = 'a } brace { and [%clk 1] and\n\n[Event "x"]'; g.head.White = 'a "quote" \\ slash';
  const all = parsePgn(toPgn(g)); assert.equal(all.length, 1); assert.equal(all[0].head.White, g.head.White); assert.match(all[0].root.kids[0].text, /^a \) brace \( and \[ %clk 1\] and\n\n\[Event "x"\]$/); assert.equal(all[0].root.kids[0].clk, null);
});
test('merging adds what is new and loses nothing', () => {
  const [a] = parsePgn('1. e4 { mine } e5 (1... c5) 2. Nf3 *'), [b] = parsePgn('1. e4 { theirs [%eval 0.3] } e5 2. Nf3 (2. f4) Nc6 1-0'); merge(a, b);
  assert.equal(toPgn(a, { headers: false }), '1. e4 { mine\ntheirs [%eval 0.30] } 1... e5 (1... c5) 2. Nf3 (2. f4) 2... Nc6 1-0');
  const before = toPgn(a); merge(a, b); assert.equal(toPgn(a), before);
});
test('moves mentioned in writing are found, and squares are not', () => {
  const [g] = parsePgn('1. e4 e5 2. Nf3 Nc6 (2... Nf6 3. Nxe5) 3. Bb5 a6 4. O-O Nf6 *'), at = (t) => mentions(t, g).map((m) => `${m.node.ply}${m.node.san}`);
  assert.deepEqual(at('After 3. Bb5 a6 I castled with 0-0, not 3.Bb5?! again.'), ['5Bb5', '6a6', '7O-O', '5Bb5']);
  assert.deepEqual(at('The pawn on e4 was weak. 2...Nf6 was the move, then Nxe5.'), ['4Nf6', '5Nxe5']);
  assert.deepEqual(at('On move 2 I thought a lot. 9. Qh5 never came, nor Qh8.'), ['3Nf3']); assert.deepEqual(at('Version 1.5, 3 pawns, sNf3x'), []);
  assert.deepEqual(at('1. e4 e5 2. Nf3'), ['1e4', '2e5', '3Nf3']);
});
test('links of every kind are understood', () => {
  assert.deepEqual(readPaste('https://lichess.org/AbCd1234'), { game: 'AbCd1234', black: undefined, ply: undefined });
  assert.deepEqual(readPaste('look at this https://lichess.org/AbCd1234XyZ9/black?theme=x#37 wow'), { game: 'AbCd1234', black: true, ply: 37 });
  assert.deepEqual(readPaste('lichess.org/study/AbCd1234/ZzZz9999#last'), { study: 'AbCd1234', chapter: 'ZzZz9999' }); assert.deepEqual(readPaste('https://lichess.org/study/embed/AbCd1234/ZzZz9999'), { study: 'AbCd1234', chapter: 'ZzZz9999' });
  assert.deepEqual(readPaste('https://lichess.org/study/AbCd1234'), { study: 'AbCd1234', chapter: undefined }); assert.equal(readPaste('https://lichess.org/broadcast/a/b/AbCd1234/ZzZz9999').study, 'AbCd1234');
  for (const s of ['https://lichess.org/training', 'https://lichess.org/@/someone', 'https://www.chess.com/game/live/1', 'https://example.com', 'hello', '', 'https://lichess.org/study/mine/hot']) assert.ok(readPaste(s).trouble, s);
  assert.equal(readPaste(KIWI).fen, KIWI); assert.equal(readPaste('https://lichess.org/analysis/standard/' + KIWI.replaceAll(' ', '_')).fen, KIWI); assert.ok(readPaste(RICH).pgn); assert.ok(readPaste('1. e4 e5').pgn);
});
test('names, dates, scores and the turning point', () => {
  const [g] = parsePgn('[White "Ana"]\n[Black "?"]\n[Date "2026.??.??"]\n[UTCDate "2026.02.03"]\n[Site "https://lichess.org/AbCd1234"]\n\n1. e4 { [%eval 0.2] } e5 { [%eval 0.3] } 2. Qh5 { [%eval -0.5] } Ke7 { [%eval #1] } 3. Qxe5# *');
  assert.deepEqual([about(g).title, about(g).date, about(g).source], ['Ana', '2026-02-03', 'https://lichess.org/AbCd1234']); assert.equal(turningPoint(g).san, 'Ke7');
  assert.equal(scoreText({ cp: -130 }), '−1.3'); assert.equal(scoreText({ mate: -3 }), '−M3'); assert.ok(chance({ cp: 100 }) > 0.1 && chance({ mate: -2 }) === -1);
  for (const n of everyNode(g.root)) assert.ok(n.pos);
});

test('arrows and circles drawn in a Lichess study come along, side lines and start included', () => {
  const g = parsePgn('[Event "S: One"]\n[Site "https://lichess.org/study/abcdefgh/ijklmnop"]\n\n{ [%csl Gd4][%cal Ge2e4,Rd2d4] } { Look at the middle. }\n1. e4 { [%csl Re5,Yd5][%cal Bd1h5] } { Takes space. } 1... e5 (1... c5 { [%cal Yc5d4] }) *')[0], again = parsePgn(toPgn(g))[0];
  for (const x of [g, again]) { const [e4] = x.root.kids, [, c5] = e4.kids; assert.deepEqual([x.root.csl, x.root.cal, x.root.text], [['Gd4'], ['Ge2e4', 'Rd2d4'], 'Look at the middle.']); assert.deepEqual([e4.csl, e4.cal, e4.text], [['Re5', 'Yd5'], ['Bd1h5'], 'Takes space.']); assert.deepEqual(c5.cal, ['Yc5d4']); }
});
