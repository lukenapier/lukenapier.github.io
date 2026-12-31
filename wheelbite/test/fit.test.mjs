import test from 'node:test';
import assert from 'node:assert/strict';
import { SLOTS, PARTS, inSlot, byId } from '../js/catalog.js';
import { check, errorsIn, whyNot, stats, smallParts, totals, encode, decode, suggest, isReady, missing } from '../js/fit.js';
import { STARTERS } from '../js/starters.js';

const pick = (...ids) => Object.fromEntries(ids.map((id) => { const p = byId.get(id); assert.ok(p, id); return [p.slot, p]; }));
const titles = (b) => check(b).map((i) => i.title);

test('catalog: unique ids, valid slots, sane prices, listed links are https', () => {
  assert.ok(PARTS.length >= 60, `only ${PARTS.length} parts`);
  assert.equal(new Set(PARTS.map((p) => p.id)).size, PARTS.length);
  for (const p of PARTS) {
    assert.ok(SLOTS.some((s) => s.id === p.slot), p.id);
    assert.ok(p.price > 0 && p.brand && p.name && p.blurb, p.id);
    assert.ok(['listed', 'estimate'].includes(p.src), p.id);
    if (p.url) assert.match(p.url, /^https:\/\//);
    assert.ok(!/[._]/.test(p.id), `${p.id} would break share links`);
  }
});

test('every part can be used in at least one complete, working build', () => {
  const orphans = PARTS.filter((part) => {
    let found = false;
    const order = SLOTS.map((s) => s.id).filter((s) => s !== part.slot);
    const walk = (b, i) => {
      if (found) return;
      if (errorsIn(b).length) return;
      if (i === order.length) { found = true; return; }
      for (const p of inSlot(order[i])) { walk({ ...b, [order[i]]: p }, i + 1); if (found) return; }
    };
    walk({ [part.slot]: part }, 0);
    return !found;
  });
  assert.deepEqual(orphans.map((p) => p.id), []);
});

test('fit rules catch the classic mistakes', () => {
  assert.ok(titles(pick('cal3', 'f6374-190')).includes('Motors hit each other'));
  assert.ok(!titles(pick('cal3', 'f6354-190')).includes('Motors hit each other'));
  assert.equal(errorsIn(pick('bn270', 'f63100-140')).length, 0);
  assert.ok(titles(pick('paris180', 'bn-belt')).includes("Mounts don't fit these trucks"));
  assert.ok(titles(pick('superfly', 'bn-belt')).includes("Drive doesn't fit this wheel core"));
  assert.ok(titles(pick('kegel', 'm1')).includes('Drive would scrape the ground'));
  assert.ok(titles(pick('icarus', 'cal3', 'cloud120')).includes('Wheelbite'));
  assert.ok(titles(pick('vanguard', 'enc-flat')).includes('Rigid box on a bendy deck'));
  assert.ok(titles(pick('p12s6p', 'enc-flat')).includes('Battery too tall'));
  assert.ok(titles(pick('coyote', 'p12s4p')).includes('Battery too long for this deck'));
  assert.ok(titles(pick('fs67', 'hwremote')).includes("Remote can't talk to this ESC"));
  assert.ok(titles(pick('evo40', 'enc-vanguard')).includes('Enclosure is shaped for another deck'));
});

test('whyNot explains a candidate and stays quiet when it fits', () => {
  assert.equal(whyNot(pick('cal3'), byId.get('f6354-190')), null);
  assert.equal(whyNot(pick('cal3'), byId.get('f6374-190')).title, 'Motors hit each other');
});

test('empty and partial builds do not crash', () => {
  assert.deepEqual(check({}), []);
  for (const p of PARTS) { check({ [p.slot]: p }); stats({ [p.slot]: p }); smallParts({ [p.slot]: p }); }
  assert.equal(totals({}).total, 0);
  assert.equal(missing({}).length, SLOTS.length);
});

test('ride numbers land where real boards do', () => {
  const b = pick('evo40', 'cal3', 'caguama', 'f6354-190', 'bn-belt', 'p12s4p', 'fs67', 'enc-flat', 'vx4pro');
  const s = stats(b, 175);
  assert.ok(s.speed > 26 && s.speed < 34, `speed ${s.speed}`);
  assert.ok(s.range > 25 && s.range < 42, `range ${s.range}`);
  assert.ok(s.grade > 9 && s.grade < 25, `grade ${s.grade}`);
  assert.ok(stats(b, 250).range < s.range && stats(b, 250).grade < s.grade);
});

test('totals add up in both modes', () => {
  const b = STARTERS[0].build;
  for (const mode of ['parts', 'built']) {
    const t = totals(b, mode);
    assert.ok(Math.abs(t.main + t.small + t.build + t.ship - t.total) < 1e-9);
  }
  assert.ok(totals(b, 'built').total > totals(b, 'parts').total);
});

test('small parts follow the build', () => {
  const ids = (b) => smallParts(b).map((p) => p.id);
  assert.ok(ids(pick('evo40')).includes('grip'));
  assert.ok(!ids(pick('vanguard')).includes('grip'));
  assert.ok(ids(pick('vanguard', 'cal3', 'cloud105')).includes('risers'));
  assert.ok(ids(pick('m1')).includes('grease') && !ids(pick('m1')).includes('belts'));
  assert.match(smallParts(pick('p10s2p'))[0].name, /42\.0V/);
});

test('share links survive a round trip and ignore junk', () => {
  const b = STARTERS[0].build;
  assert.equal(encode(decode(encode(b))), encode(b));
  assert.deepEqual(decode('<script>.nope.__proto__'), {});
  assert.deepEqual(decode(undefined), {});
  assert.deepEqual(decode('cal3'), {}, 'part in the wrong slot is dropped');
});

test('starter builds are complete and fit', () => {
  for (const s of STARTERS) {
    assert.deepEqual(errorsIn(s.build).map((e) => e.title), [], s.name);
    assert.ok(isReady(s.build), s.name);
  }
});

test('suggest always returns a working build, quickly, across every answer', () => {
  let slowest = 0;
  for (const terrain of ['street', 'rough', 'dirt']) for (const hills of ['flat', 'some', 'steep'])
    for (const miles of [8, 15, 25]) for (const budget of [900, 1500, 2500]) for (const rider of [120, 260]) {
      const t = performance.now();
      const { build } = suggest({ terrain, hills, miles, budget, rider });
      slowest = Math.max(slowest, performance.now() - t);
      assert.ok(isReady(build), JSON.stringify({ terrain, hills, miles, budget, rider }));
      assert.equal(build.wheels.terrain, terrain);
    }
  assert.ok(slowest < 1500, `slowest suggest took ${slowest | 0}ms`);
  console.log(`slowest suggest: ${slowest | 0}ms`);
});
