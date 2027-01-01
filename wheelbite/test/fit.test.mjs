import test from 'node:test';
import assert from 'node:assert/strict';
import { SLOTS, PARTS, inSlot, byId } from '../js/catalog.js';
import { check, errorsIn, whyNot, stats, smallParts, totals, encode, decode, suggest, isReady, missing, needed, feel, own, buy, customPart, customId, upgrades, slotPrice } from '../js/fit.js';
import { STARTERS } from '../js/starters.js';

const pick = (...ids) => Object.fromEntries(ids.map((id) => { const p = byId.get(id); assert.ok(p, id); return [p.slot, p.slot === 'gear' ? [p] : p]; }));
const titles = (b) => check(b).map((i) => i.title);

test('catalog: unique ids, valid slots, sane prices, listed links are https', () => {
  assert.ok(PARTS.length >= 60, `only ${PARTS.length} parts`);
  assert.equal(new Set(PARTS.map((p) => p.id)).size, PARTS.length);
  for (const p of PARTS) {
    assert.ok(SLOTS.some((s) => s.id === p.slot), p.id);
    assert.ok((p.price > 0 || p.id === 'stock') && p.brand && p.name && p.blurb, p.id);
    assert.ok(['listed', 'estimate'].includes(p.src), p.id);
    if (p.url) assert.match(p.url, /^https:\/\//);
    assert.ok(!/[._~]/.test(p.id) && !p.id.startsWith('my-'), `${p.id} would break share links`);
  }
});

test('every part can be used in at least one complete, working build', () => {
  const orphans = PARTS.filter((part) => {
    if (part.slot === 'gear' || part.slot === 'bushings') return false;
    let found = false;
    const order = SLOTS.filter((s) => !s.optional).map((s) => s.id).filter((s) => s !== part.slot).sort((x, y) => (y === 'motors') - (x === 'motors'));
    const walk = (b, i) => {
      if (found) return;
      if (errorsIn(b).length) return;
      if (i === order.length) { found = true; return; }
      if (order[i] === 'drive' && b.motors?.integrated) return walk(b, i + 1);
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
  assert.equal(missing({}).length, SLOTS.filter((s) => !s.optional).length);
});

test('ride numbers land where real boards do', () => {
  const b = pick('evo40', 'cal3', 'caguama', 'f6354-190', 'bn-belt', 'p12s4p', 'fs67', 'enc-flat', 'vx4pro');
  const s = stats(b, { rider: 175 });
  assert.ok(s.speed > 26 && s.speed < 34, `speed ${s.speed}`);
  assert.ok(s.range > 25 && s.range < 42, `range ${s.range}`);
  assert.ok(s.grade > 9 && s.grade < 25, `grade ${s.grade}`);
  const big = stats(b, { rider: 250 });
  assert.ok(big.range < s.range && big.grade < s.grade);
  assert.ok(stats(b, { pace: 'send' }).range < s.range && stats(b, { pace: 'chill' }).range > s.range);
  assert.ok(Math.abs(s.math.usable / s.math.perMile - s.range) < 1e-9, 'the shown working gives the shown range');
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
  assert.equal(encode(decode('evo40.cal3.caguama.f6354-190.bn-belt.p12s4p.fs67.enc-flat.vx4pro')).split('.').length, 9, 'links from the first version still open');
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

test('hub and direct drive builds need no drive, and 4WD doubles the right things', () => {
  const direct = pick('evo40', 'cal3', 'caguama', 'dd75', 'p12s4p', 'fs67', 'enc-flat', 'vx4pro');
  assert.ok(isReady(direct), JSON.stringify(errorsIn(direct)));
  assert.ok(!needed(direct).some((s) => s.id === 'drive'));
  assert.ok(titles({ ...direct, ...pick('bn-belt') }).includes("You don't need a drive"));
  assert.ok(isReady(pick('evo40', 'cal3', 'caguama', 'hub90', 'p12s4p', 'fs67', 'enc-flat', 'vx4pro')));
  assert.ok(titles(pick('superfly', 'hub90')).includes("Front and back wheels don't match"));
  assert.ok(titles(pick('4wd', 'hub90')).includes('No four-wheel hub kit'));
  const two = pick('evo40', 'cal3', 'caguama', 'f6354-190', 'bn-belt', 'p10s3p', 'fs67', 'enc-flat', 'vx4pro'), four = { ...two, ...pick('4wd') };
  assert.ok(isReady(four), JSON.stringify(errorsIn(four)));
  for (const s of ['motors', 'drive', 'esc']) assert.equal(slotPrice(four, s), 2 * slotPrice(two, s));
  assert.equal(slotPrice(four, 'deck'), slotPrice(two, 'deck'));
  assert.ok(stats(four).grade > stats(two).grade * 1.6 && stats(four).range < stats(two).range);
});

test('mountain decks and trucks only go with each other', () => {
  assert.ok(titles(pick('holypro', 'cal3')).includes('Needs mountain trucks'));
  assert.ok(titles(pick('evo40', 'matrix2')).includes('Those are mountain trucks'));
  assert.equal(errorsIn(pick('holypro', 'infinity', 'air8', 'belt-trampa', 'f6374-190')).length, 0);
  assert.ok(titles(pick('pranayama', 'cal3', 'boa')).includes('Wheelbite'));
});

test('ride feel moves the way riders expect', () => {
  const b = pick('evo40', 'cal3', 'caguama');
  assert.ok(feel({ ...b, ...pick('venom78') }).turn > feel({ ...b, ...pick('venom93') }).turn);
  assert.ok(feel({ ...b, ...pick('venom87') }, 230).turn > feel({ ...b, ...pick('venom87') }, 130).turn, 'heavier riders squash bushings more');
  assert.ok(feel({ ...b, ...pick('paris180') }).turn > feel(b).turn);
  assert.ok(feel({ ...b, ...pick('air6') }).plush > feel(b).plush);
  assert.ok(feel({ ...b, ...pick('vanguard') }).flex > feel(b).flex);
  assert.deepEqual([feel({}).turn, feel({}).plush, feel({}).flex, feel({}).line], [null, null, null, '']);
  assert.ok(check({ ...b, ...pick('venom78') }, 230).some((i) => /very soft/.test(i.title)));
  assert.ok(!check({ ...b, ...pick('venom87') }, 175).some((i) => /Bushings/.test(i.title)));
});

test('owned parts cost nothing, survive sharing, and can be bought back', () => {
  const b = { ...STARTERS[0].build }, price = b.deck.price, before = totals(b).parts;
  b.deck = own(own(b.deck));
  assert.ok(Math.abs(before - totals(b).parts - price) < 1e-9);
  const back = decode(encode(b));
  assert.ok(back.deck.owned && back.deck.price === 0);
  assert.equal(buy(back.deck).price, price);
  assert.equal(whyNot(b, byId.get('f6354-190')), null);
});

test('custom parts: round trip, get fit checked, and reject junk', () => {
  const id = customId('deck', { length: 700, width: 230, wb: 420.5, mount: 'top', flex: 'stiff' });
  const b = decode(id + '.enc-flat');
  assert.equal(b.deck.wbMax, 420.5);
  assert.equal(encode(b), id + '.enc-flat');
  assert.ok(titles(b).includes('Enclosure too long'));
  assert.ok(customPart(customId('trucks', { hanger: 180, angle: 50, profile: 'caliber' })));
  assert.equal(customPart(customId('wheels', { dia: 100, duro: 78, core: 'at' })).duro, 'air');
  assert.equal(customPart(customId('battery', { s: 12, ah: 12, amps: 60, length: 350, height: 26 })).wh, 518);
  for (const bad of ['my-deck', 'my-deck-1-2-3-top-stiff', 'my-deck-990-240-760-top-<b>', 'my-deck-600-240-900-top-stiff', 'my-constructor-1', 'my-esc-1', 'my-deck--240-760-top-stiff']) assert.equal(customPart(bad), null, bad);
});

test('gear is a list and shares cleanly', () => {
  const b = decode('evo40.lights.helmet.lights');
  assert.deepEqual(b.gear.map((g) => g.id), ['lights', 'helmet']);
  assert.equal(encode(b), 'evo40.lights.helmet');
  assert.ok(Math.abs(totals(b).main - 179.99 - 129.99) < 1e-9);
});

test('finishing a build keeps what was picked', () => {
  const want = { terrain: 'street', hills: 'some', miles: 15, budget: 1500, rider: 175 };
  const deck = customPart('my-deck-990-240-760-drop-stiff');
  const r = suggest(want, { deck, ...pick('4wd') });
  assert.ok(r && isReady(r.build) && r.build.deck === deck && r.build.layout);
  assert.ok(isReady(suggest(want, pick('holypro')).build), 'street rider with a mountain deck still gets something that fits');
  assert.equal(suggest(want, { deck: customPart('my-deck-600-190-360-top-flexy') }), null);
});

test('upgrade tips are honest', () => {
  for (const s of STARTERS) for (const u of upgrades(s.build, { rider: 175 })) {
    const next = { ...s.build, [u.slot]: u.part };
    assert.ok(isReady(next), s.name + ' ' + u.part.id);
    assert.ok(Math.abs(totals(next).parts - totals(s.build).parts - u.d.price) < 1e-9);
    if (u.kind === 'save') assert.ok(u.d.price < 0); else assert.ok(u.d[u.kind] > 0);
  }
  assert.deepEqual(upgrades({}), []);
});

test('gallery posts: real builds get in, junk and markup do not', async () => {
  const { parsePost, postUrl } = await import('../js/gallery.js');
  const code = encode(STARTERS[0].build), url = 'https://x.test/#/b/' + code;
  const body = decodeURIComponent(new URL(postUrl(url)).searchParams.get('body'));
  assert.ok(parsePost({ title: 'a', body }), 'an unedited template still parses');
  assert.equal(parsePost({ title: 'a', body }).miles, null);
  assert.equal(parsePost({ title: 'a', body }).notes, '');
  const p = parsePost({ title: 'Bus', user: { login: 'kim' }, body: `Build: ${url}\r\nMiles so far: 1,240\r\nHow it rides: great <img src=x onerror=1>[x](javascript:1)\r\n![a](https://github.com/user-attachments/assets/ab-12)` });
  assert.equal(p.miles, 1240);
  assert.equal(p.notes, 'great');
  assert.equal(p.photo, 'https://github.com/user-attachments/assets/ab-12');
  assert.equal(parsePost({ title: 'a', body: `Build: ${url}\nhttps://evil.test/a.png` }).photo, null);
  for (const bad of [null, {}, { body: 'hi' }, { body: '#/b/evo40' }, { body: url, pull_request: {} }]) assert.equal(parsePost(bad), null);
});

test('owned mountain trucks work on a mountain deck', () => {
  const t = customPart(customId('trucks', { hanger: 290, angle: 35, profile: 'trampa' }));
  assert.equal(errorsIn({ ...pick('holypro', 'air8', 'belt-trampa', 'f6374-190'), trucks: t }).length, 0);
  assert.ok(check({ ...pick('holypro', 'infinity', 'venom87') }).some((i) => i.title === "You don't need bushings"));
});
