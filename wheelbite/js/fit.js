// Everything that knows whether a build works. No DOM in here, so it can be tested in Node.
// A build is a plain object: { deck: part, trucks: part, ... } with missing slots left out.
import { SLOTS, inSlot, byId, FEES } from './catalog.js';

const inches = (mm) => (mm / 25.4).toFixed(1).replace(/\.0$/, '') + '"';
const CORE = { kegel: 'Kegel', abec: 'ABEC', cloud: 'Cloudwheel', at: 'air-tire hub' };

const TRUCK_ROOM = 100;   // wheelbase lost to baseplates and turning trucks
const WIRING = 30;        // slack between battery and ESC
const MOUNT_ROOM = 50;    // hanger width used up by two motor mounts
const MAX_RISER = 15;

/** Free length under the deck, using its longest wheelbase. */
export const roomUnder = (deck) => deck.wbMax - TRUCK_ROOM;

/** Riser height needed to stop the wheels touching the deck. Infinity means risers can't fix it. */
export function riserFor(deck, trucks, wheels) {
  if (trucks.hanger >= deck.width) return 0;           // wheels sit outside the deck
  if (deck.mount !== 'top') return wheels.dia <= 110 ? 0 : Infinity;  // cutouts only go so far
  const need = Math.max(0, (wheels.dia - 90) / 2);
  return need <= MAX_RISER ? Math.ceil(need) : Infinity;
}

/** Motors normally face the middle. On tighter decks they go behind the truck to clear the enclosure. */
export function motorsAtTail(b) {
  if (!b.deck || !b.enclosure) return false;
  const gap = (b.deck.wbMax - b.enclosure.length) / 2;
  return gap < 76 + (b.motors?.dia || 63) / 2 + 6;
}

/** Every problem and heads-up in a build. Rules only run once the parts they need are picked. */
export function check(b) {
  const out = [];
  const add = (level, slots, title, why) => out.push({ level, slots, title, why });
  const { deck, trucks, wheels, motors, drive, battery, esc, enclosure, remote } = b;

  if (trucks && motors) {
    const spare = trucks.hanger - (2 * motors.can + MOUNT_ROOM);
    if (spare < 0) add('error', ['trucks', 'motors'], 'Motors hit each other', `Two ${motors.can}mm motors and their mounts need about ${2 * motors.can + MOUNT_ROOM}mm. This hanger is ${trucks.hanger}mm.`);
    else if (spare < 8) add('warn', ['trucks', 'motors'], 'Tight motor fit', `Only about ${spare}mm to spare on the hanger. Measure twice.`);
  }
  if (trucks && drive && !drive.profiles.some((p) => trucks.profiles.includes(p))) {
    add('error', ['trucks', 'drive'], "Mounts don't fit these trucks", `This drive clamps to ${drive.profiles.map((p) => ({ caliber: 'Caliber-shaped', paris: 'Paris-shaped', bn: 'Boardnamics' }[p])).join(' or ')} hangers.`);
  }
  if (wheels && drive) {
    if (!drive.cores.includes(wheels.core)) add('error', ['wheels', 'drive'], "Drive doesn't fit this wheel core", `It locks into ${drive.cores.map((c) => CORE[c]).join(' or ')} cores. These wheels have a ${CORE[wheels.core]} core.`);
    else if (wheels.dia < drive.minWheel) add('error', ['wheels', 'drive'], 'Drive would scrape the ground', `Needs wheels of at least ${drive.minWheel}mm. These are ${wheels.dia}mm.`);
  }
  if (deck && trucks && wheels) {
    const riser = riserFor(deck, trucks, wheels);
    if (riser === Infinity) add('error', ['deck', 'trucks', 'wheels'], 'Wheelbite', `${wheels.dia}mm wheels will hit this deck when you lean. Go smaller, or use a hanger at least ${deck.width}mm wide.`);
    else if (riser > 0) add('warn', ['deck', 'wheels'], `Needs ${riser}mm risers`, 'They keep the wheels off the deck in hard turns. Added to your small parts.');
  }
  if (wheels && trucks && wheels.core === 'at' && trucks.hanger < 220) {
    add('error', ['wheels', 'trucks'], 'Trucks too narrow for air tires', 'Air tires and their pulleys need a hanger of 220mm or wider.');
  }
  if (deck && enclosure) {
    const room = roomUnder(deck);
    if (enclosure.only && enclosure.only !== deck.id) add('error', ['deck', 'enclosure'], 'Enclosure is shaped for another deck', `This shell only matches the ${byId.get(enclosure.only).name}.`);
    if (enclosure.length > room) add('error', ['deck', 'enclosure'], 'Enclosure too long', `It's ${enclosure.length}mm long. This deck has about ${room}mm between the trucks.`);
    if (enclosure.width > deck.width - 8) add('error', ['deck', 'enclosure'], 'Enclosure too wide', `It's ${enclosure.width}mm wide and the deck is ${deck.width}mm.`);
    if (!enclosure.flex && deck.flex === 'flexy') add('error', ['deck', 'enclosure'], 'Rigid box on a bendy deck', 'The deck will flex and the box will crack or pull its screws. Use a split or flexible one.');
    else if (!enclosure.flex && deck.flex === 'medium' && enclosure.length > 400) add('warn', ['deck', 'enclosure'], 'This deck flexes a little', 'Use a thick foam gasket so the box can move.');
  }
  if (battery && enclosure) {
    if (battery.height > enclosure.height) add('error', ['battery', 'enclosure'], 'Battery too tall', `The pack is ${battery.height}mm tall. The box is ${enclosure.height}mm deep inside.`);
    const need = enclosure.split ? battery.length : battery.length + 130 + WIRING;
    const have = enclosure.split ? enclosure.batteryMax : enclosure.length;
    if (need > have) add('error', ['battery', 'enclosure'], "Battery won't fit the box", enclosure.split ? `The pack is ${need}mm and the battery half holds ${have}mm.` : `Pack, ESC and wiring need ${need}mm. The box is ${have}mm.`);
  }
  if (battery && deck && !enclosure) {
    const need = battery.length + 130 + WIRING;
    if (need > roomUnder(deck)) add('error', ['battery', 'deck'], 'Battery too long for this deck', `Pack, ESC and wiring need ${need}mm. There's about ${roomUnder(deck)}mm between the trucks.`);
  }
  if (deck && enclosure && wheels && deck.low && enclosure.height > 40 && wheels.dia < 100) {
    add('warn', ['deck', 'enclosure', 'wheels'], 'Low ground clearance', 'A deep box on a dropped deck will scrape speed bumps. Consider 100mm wheels or bigger.');
  }
  if (battery && esc && battery.s > esc.maxS) add('error', ['battery', 'esc'], 'Too much voltage for this ESC', `The pack is ${battery.s}S and the ESC tops out at ${esc.maxS}S.`);
  if (esc && remote && esc.eco !== remote.eco) add('error', ['esc', 'remote'], "Remote can't talk to this ESC", esc.eco === 'hobbywing' ? 'Hobbywing ESCs only pair with their own remote.' : 'That remote only pairs with Hobbywing. Pick a VESC remote.');
  if (motors && esc && esc.amps < motors.amps * 0.65) add('warn', ['motors', 'esc'], 'ESC holds the motors back', `The motors can take ${motors.amps}A each. The ESC gives ${esc.amps}A.`);
  if (motors && battery && battery.amps < motors.amps) add('warn', ['motors', 'battery'], 'Battery will sag', `These motors can pull harder than the pack's ${battery.amps}A rating likes. Limit it in the ESC settings.`);

  const st = stats(b);
  if (st.speed && st.speed > 38) add('warn', ['motors', 'drive', 'wheels'], `${Math.round(st.speed)} mph is no joke`, 'Full-face helmet, gloves and slide practice first. You can also cap the speed in the ESC.');
  if (st.grade != null && st.grade < 10) add('warn', ['motors', 'drive', 'wheels'], 'Weak on hills', `Expect it to slow down on anything steeper than ${Math.round(st.grade)}%.`);
  return out;
}

export const errorsIn = (b) => check(b).filter((i) => i.level === 'error');

/** Would this part work with everything else already picked? Returns the first reason it doesn't. */
export function whyNot(b, part) {
  return errorsIn({ ...b, [part.slot]: part }).find((e) => e.slots.includes(part.slot)) || null;
}

/** Ride estimates. Rider weight is in pounds. */
export function stats(b, rider = 175) {
  const { wheels, motors, drive, battery, esc } = b;
  const st = { speed: null, range: null, grade: null, weight: null };
  const picked = Object.values(b).filter(Boolean);
  st.weight = picked.reduce((s, p) => s + (p.lb || 0), 0);
  const total = rider + st.weight;
  if (wheels && motors && drive && battery) {
    const rpm = (motors.kv * battery.s * 3.6 * 0.85) / drive.ratio;
    st.speed = (rpm * Math.PI * wheels.dia * 60) / 1e6 / 1.609;
  }
  if (battery) {
    const whPerMile = { street: 22, rough: 26, dirt: 40 }[wheels?.terrain || 'street'];
    st.range = (battery.wh * 0.9) / (whPerMile * (total / 200));
  }
  if (wheels && motors && drive) {
    const amps = Math.min(motors.amps, esc ? esc.amps : motors.amps) * 0.5;  // what it can hold, not the peak
    const torque = 2 * (9.55 / motors.kv) * amps * drive.ratio * 0.9;
    const newtons = torque / (wheels.dia / 2000);
    st.grade = Math.max(0, Math.min(35, (newtons / (total * 0.4536 * 9.81) - 0.02) * 100));
  }
  return st;
}

/** The stuff people forget to order, worked out from the build. */
export function smallParts(b) {
  const list = [];
  const add = (id, name, price, why) => list.push({ id, name, price, why });
  if (b.battery) {
    add('charger', `${b.battery.s}S charger (${(b.battery.s * 4.2).toFixed(1)}V, 4A)`, 45, 'Matched to your pack voltage');
    add('loopkey', 'Anti-spark loop key (XT90-S)', 14, 'Your real off switch');
  }
  if (b.esc && b.battery) add('wiring', 'Connectors, silicone wire, heat shrink', 24, 'Battery to ESC to motors');
  if (b.wheels) add('bearings', 'Bearings and spacers, set of 8', 20, 'Two per wheel');
  if (b.drive?.type === 'belt') add('belts', 'Spare belts, pair', 18, "You'll snap one far from home");
  if (b.drive?.type === 'gear') add('grease', 'Gear grease', 12, 'Top up every few hundred miles');
  if (b.deck && b.trucks) add('hardware', 'Truck bolts, lock nuts, threadlocker', 16, 'Vibration undoes everything else');
  if (b.enclosure) add('gasket', 'Foam gasket and enclosure screws', 14, 'Keeps puddles out');
  if (b.deck && !b.deck.grip) add('grip', 'Coarse grip tape', 18, 'This deck comes bare');
  if (b.deck && b.trucks && b.wheels) {
    const riser = riserFor(b.deck, b.trucks, b.wheels);
    if (riser > 0 && riser < Infinity) add('risers', `${riser}mm risers and longer bolts`, 15, 'Prevents wheelbite');
  }
  return list;
}

export function totals(b, mode = 'parts') {
  const main = SLOTS.reduce((s, { id }) => s + (b[id]?.price || 0), 0);
  const small = smallParts(b).reduce((s, p) => s + p.price, 0);
  const build = mode === 'built' ? FEES.buildFee : 0;
  const ship = main === 0 ? 0 : mode === 'built' ? FEES.shipBuilt : FEES.shipParts;
  return { main, small, parts: main + small, build, ship, total: main + small + build + ship };
}

export const missing = (b) => SLOTS.filter((s) => !b[s.id]);
export const isReady = (b) => missing(b).length === 0 && errorsIn(b).length === 0;

/** Build <-> short string, for share links and saving. Unknown ids are dropped. */
export const encode = (b) => SLOTS.map((s) => b[s.id]?.id || '_').join('.');
export function decode(str) {
  const b = {};
  String(str || '').split('.').forEach((id, i) => {
    const part = byId.get(id);
    if (part && SLOTS[i] && part.slot === SLOTS[i].id) b[part.slot] = part;
  });
  return b;
}

/**
 * Turn "how I ride" into a complete, working build.
 * want: { rider lb, terrain street|rough|dirt, miles, hills flat|some|steep, budget }
 */
export function suggest(want) {
  const needGrade = { flat: 10, some: 16, steep: 23 }[want.hills];
  const wheelSet = inSlot('wheels').filter((w) => w.terrain === want.terrain);
  const platformCache = new Map();

  // Best-value deck + enclosure that takes this battery, truck and wheel. Tiny decks are a
  // deliberate choice, so they only win here when nothing longer comes close on price.
  const platform = (trucks, wheels, battery) => {
    const key = [trucks.id, wheels.id, battery.id].join();
    if (!platformCache.has(key)) {
      let best = null;
      for (const deck of inSlot('deck')) {
        if (riserFor(deck, trucks, wheels) === Infinity) continue;
        for (const enclosure of inSlot('enclosure')) {
          const cost = deck.price + enclosure.price + Math.max(0, 700 - deck.wbMax) * 0.7;
          if (best && cost >= best.cost) continue;
          if (errorsIn({ deck, enclosure, trucks, wheels, battery }).length) continue;
          best = { deck, enclosure, cost };
        }
      }
      platformCache.set(key, best);
    }
    return platformCache.get(key);
  };

  let winner = null;
  for (const wheels of wheelSet) for (const drive of inSlot('drive')) {
    if (errorsIn({ wheels, drive }).length) continue;
    for (const trucks of inSlot('trucks')) for (const motors of inSlot('motors')) {
      if (errorsIn({ wheels, drive, trucks, motors }).length) continue;
      for (const battery of inSlot('battery')) {
        const p = platform(trucks, wheels, battery);
        if (!p) continue;
        for (const esc of inSlot('esc')) {
          if (battery.s > esc.maxS) continue;
          const remote = byId.get(esc.eco === 'hobbywing' ? 'hwremote' : 'vx4pro');
          const b = { deck: p.deck, trucks, wheels, motors, drive, battery, esc, enclosure: p.enclosure, remote };
          const st = stats(b, want.rider);
          const cost = totals(b).total;
          const penalty =
            Math.max(0, want.miles - st.range) * 60 +
            Math.max(0, want.miles * 1.2 - st.range) * 6 +
            Math.max(0, motors.amps - battery.amps) * 3 +
            Math.max(0, needGrade - st.grade) * 45 +
            Math.max(0, 20 - st.speed) * 60 +
            Math.max(0, st.speed - 36) * 25 +
            Math.max(0, cost - want.budget) * 1.5 +
            cost * 0.2;
          if (!winner || penalty < winner.penalty) winner = { build: b, penalty, stats: st, cost };
        }
      }
    }
  }
  const notes = [];
  if (winner.cost > want.budget) notes.push(`It's ${Math.round(winner.cost - want.budget)} dollars over your budget.`);
  if (winner.stats.range < want.miles - 0.5) notes.push(`Range lands at ${Math.round(winner.stats.range)} miles, short of the ${want.miles} you asked for.`);
  if (winner.stats.grade < needGrade - 1) notes.push('Steep hills will slow it down.');
  return { build: winner.build, notes };
}
