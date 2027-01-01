// Everything that knows whether a build works and how it should ride.
// No DOM in here, so it can be tested in Node.
// A build is a plain object: { deck: part, trucks: part, ... } with missing slots left out.
// `gear` is a list, and `layout` is only there for four-wheel drive.
import { SLOTS, inSlot, byId, FEES } from './catalog.js';

const CORE = { kegel: 'Kegel', abec: 'ABEC', cloud: 'Cloudwheel', at: 'air-tire hub' };
const HANGER = { caliber: 'Caliber-shaped', paris: 'Paris-shaped', bn: 'Boardnamics', trampa: 'Trampa', matrix: 'MBS Matrix' };

const TRUCK_ROOM = 100;   // wheelbase lost to baseplates and turning trucks
const ESC_ROOM = 160;     // one ESC plus wiring slack
const MOUNT_ROOM = 50;    // hanger width used up by two motor mounts
const MAX_RISER = 15;
const RIDER = 175;

export const is4wd = (b) => !!b.layout;
const DOUBLED = ['motors', 'drive', 'esc'];      // four-wheel drive needs two of each
const times = (b, slot) => (is4wd(b) && DOUBLED.includes(slot) ? 2 : 1);

/** The slots this build can't roll without. */
export const needed = (b) => SLOTS.filter((s) => !s.optional && !(s.id === 'drive' && b.motors?.integrated));

/** Free length under the deck, using its longest wheelbase. */
export const roomUnder = (deck) => deck.wbMax - TRUCK_ROOM;

/** How long the box must be inside for this battery and its controller or controllers. */
const boxNeed = (b) => b.battery.length + ESC_ROOM * (is4wd(b) ? 2 : 1);

/** Riser height needed to stop the wheels touching the deck. Infinity means risers can't fix it. */
export function riserFor(deck, trucks, wheels) {
  if (deck.maxWheel && wheels.dia > deck.maxWheel) return Infinity;
  if (deck.mount === 'mtb' || trucks.hanger >= deck.width) return 0;   // wheels sit outside the deck
  if (deck.mount !== 'top') return wheels.dia <= 110 ? 0 : Infinity;    // cutouts only go so far
  const need = Math.max(0, (wheels.dia - 90) / 2);
  return need <= MAX_RISER ? Math.ceil(need) : Infinity;
}

/** Motors normally face the middle. On tighter decks they go outside the trucks to clear the enclosure. */
export function motorsAtTail(b) {
  if (!b.deck || !b.enclosure) return false;
  return (b.deck.wbMax - b.enclosure.length) / 2 < 76 + (b.motors?.dia || 63) / 2 + 6;
}

/** Bushing hardness that suits this weight, for a balanced ride. */
export const idealDuro = (rider) => Math.max(76, Math.min(97, 74 + 0.077 * rider));

/** Every problem and heads-up in a build. Rules only run once the parts they need are picked. */
export function check(b, rider = RIDER) {
  const out = [];
  const add = (level, slots, title, why) => out.push({ level, slots, title, why });
  const { deck, trucks, wheels, motors, drive, battery, esc, enclosure, remote, bushings } = b;

  if (deck && trucks && (deck.mount === 'mtb') !== !!trucks.mtb) {
    add('error', ['deck', 'trucks'], deck.mount === 'mtb' ? 'Needs mountain trucks' : 'Those are mountain trucks', deck.mount === 'mtb' ? 'The angled tips on this deck only suit mountainboard trucks.' : 'They bolt to the angled tips of a mountainboard deck, not a longboard.');
  }
  if (trucks && motors && !motors.integrated) {
    const need = 2 * motors.can + MOUNT_ROOM, spare = trucks.hanger - need;
    if (spare < 0) add('error', ['trucks', 'motors'], 'Motors hit each other', `Two ${motors.can}mm motors and their mounts need about ${need}mm. This hanger is ${trucks.hanger}mm.`);
    else if (spare < 8) add('warn', ['trucks', 'motors'], 'Tight motor fit', `Only about ${spare}mm to spare on the hanger. Measure twice.`);
  }
  if (motors?.integrated && drive) add('error', ['motors', 'drive'], 'You don\'t need a drive', 'These motors turn the wheels directly. Take the drive off.');
  if (motors?.kind === 'direct' && trucks && !motors.profiles.some((p) => trucks.profiles.includes(p))) {
    add('error', ['trucks', 'motors'], "Direct drive doesn't fit these trucks", 'It swaps onto Caliber-shaped trucks.');
  }
  if (motors?.kind === 'direct' && wheels) {
    if (!motors.cores.includes(wheels.core)) add('error', ['wheels', 'motors'], "Direct drive doesn't fit this wheel core", `It needs a Kegel core. These have a ${CORE[wheels.core]} core.`);
    else if (wheels.dia < motors.minWheel) add('error', ['wheels', 'motors'], 'Motors would scrape the ground', `Needs wheels of at least ${motors.minWheel}mm.`);
  }
  if (motors?.kind === 'hub' && wheels && Math.abs(wheels.dia - motors.hub) > 7) {
    add('error', ['wheels', 'motors'], "Front and back wheels don't match", `The hubs are ${motors.hub}mm and your front wheels are ${wheels.dia}mm. Keep them within 7mm.`);
  }
  if (motors?.kind === 'hub' && trucks?.mtb) add('error', ['trucks', 'motors'], "Hub truck won't fit a mountainboard", 'The hub kit comes with its own longboard truck.');
  if (is4wd(b) && motors?.kind === 'hub') add('error', ['motors'], 'No four-wheel hub kit', "We don't stock front hub motors. Use belts, gears or direct drive, or switch to two-wheel drive.");
  if (trucks && drive && !drive.profiles.some((p) => trucks.profiles.includes(p))) {
    add('error', ['trucks', 'drive'], "Mounts don't fit these trucks", `This drive clamps to ${drive.profiles.map((p) => HANGER[p]).join(' or ')} hangers.`);
  }
  if (wheels && drive) {
    if (!drive.cores.includes(wheels.core)) add('error', ['wheels', 'drive'], "Drive doesn't fit this wheel core", `It locks into ${drive.cores.map((c) => CORE[c]).join(' or ')} cores. These wheels have a ${CORE[wheels.core]} core.`);
    else if (wheels.dia < drive.minWheel) add('error', ['wheels', 'drive'], 'Drive would scrape the ground', `Needs wheels of at least ${drive.minWheel}mm. These are ${wheels.dia}mm.`);
  }
  if (deck && trucks && wheels) {
    const riser = riserFor(deck, trucks, wheels);
    if (riser === Infinity) add('error', ['deck', 'trucks', 'wheels'], 'Wheelbite', deck.maxWheel && wheels.dia > deck.maxWheel ? `This deck sits so low that wheels max out at ${deck.maxWheel}mm.` : `${wheels.dia}mm wheels will hit this deck when you lean. Go smaller, or use a hanger at least ${deck.width}mm wide.`);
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
    if (enclosure.split && is4wd(b)) add('error', ['enclosure'], 'No room for a second ESC', 'The small half of a split box holds one controller. Four-wheel drive needs two.');
    const need = enclosure.split ? battery.length : boxNeed(b);
    const have = enclosure.split ? enclosure.batteryMax : enclosure.length;
    if (need > have) add('error', ['battery', 'enclosure'], "Battery won't fit the box", enclosure.split ? `The pack is ${need}mm and the battery half holds ${have}mm.` : `Pack, ${is4wd(b) ? 'both ESCs' : 'ESC'} and wiring need ${need}mm. The box is ${have}mm.`);
  }
  if (battery && deck && !enclosure && boxNeed(b) > roomUnder(deck)) {
    add('error', ['battery', 'deck'], 'Battery too long for this deck', `Pack, ESC and wiring need ${boxNeed(b)}mm. There's about ${roomUnder(deck)}mm between the trucks.`);
  }
  if (deck && enclosure && wheels && deck.low && enclosure.height > 40 && wheels.dia < 100) {
    add('warn', ['deck', 'enclosure', 'wheels'], 'Low ground clearance', 'A deep box on a dropped deck will scrape speed bumps. Consider 100mm wheels or bigger.');
  }
  if (battery && esc && battery.s > esc.maxS) add('error', ['battery', 'esc'], 'Too much voltage for this ESC', `The pack is ${battery.s}S and the ESC tops out at ${esc.maxS}S.`);
  if (esc && remote && esc.eco !== remote.eco) add('error', ['esc', 'remote'], "Remote can't talk to this ESC", esc.eco === 'hobbywing' ? 'Hobbywing ESCs only pair with their own remote.' : 'That remote only pairs with Hobbywing. Pick a VESC remote.');
  if (motors && esc && esc.amps < motors.amps * 0.65) add('warn', ['motors', 'esc'], 'ESC holds the motors back', `The motors can take ${motors.amps}A each. The ESC gives ${esc.amps}A.`);
  if (motors && battery && battery.amps < motors.amps * (is4wd(b) ? 1.5 : 1)) add('warn', ['motors', 'battery'], 'Battery will sag', `These motors can pull harder than the pack's ${battery.amps}A rating likes. Limit it in the ESC settings.`);

  const st = stats(b, { rider });
  if (trucks && !trucks.mtb && bushings) {
    const off = bushings.duro - idealDuro(rider);
    if (off < -7) add('warn', ['bushings'], 'Bushings are very soft for you', `At ${rider} lb these will feel twitchy${st.speed > 22 ? ', and speed wobbles get likely' : ''}. Around ${Math.round(idealDuro(rider))}a suits your weight.`);
    else if (off > 7) add('warn', ['bushings'], 'Bushings are very hard for you', `At ${rider} lb the board will barely want to turn. Around ${Math.round(idealDuro(rider))}a suits your weight.`);
  }
  if (trucks?.mtb && bushings?.price) add('warn', ['bushings'], "You don't need bushings", 'Mountain trucks steer on springs. Take these off and save the money.');
  if (st.speed > 38) add('warn', ['motors', drive ? 'drive' : 'wheels'], `${Math.round(st.speed)} mph is no joke`, 'Full-face helmet, gloves and slide practice first. You can also cap the speed in the ESC.');
  if (st.grade != null && st.grade < 10) add('warn', drive ? ['motors', 'drive', 'wheels'] : ['motors', 'wheels'], 'Weak on hills', `Expect it to slow down on anything steeper than ${Math.round(st.grade)}%.`);
  return out;
}

export const errorsIn = (b) => check(b).filter((i) => i.level === 'error');

/** Would this part work with everything else already picked? Returns the first reason it doesn't. */
export function whyNot(b, part) {
  if (part.slot === 'gear' || part.slot === 'bushings') return null;
  const next = { ...b, [part.slot]: part };
  if (part.integrated) delete next.drive;         // picking these takes the drive off
  return errorsIn(next).find((e) => e.slots.includes(part.slot)) || null;
}

export const PACES = { chill: { name: 'Cruising', use: 0.85 }, mixed: { name: 'Mixed', use: 1 }, send: { name: 'Sending it', use: 1.35 } };

/** Ride estimates, plus the working behind the range number. Rider weight is in pounds. */
export function stats(b, { rider = RIDER, pace = 'mixed' } = {}) {
  const { wheels, motors, drive, battery, esc } = b;
  const st = { speed: null, range: null, grade: null, weight: 0, math: null };
  for (const { id } of SLOTS) st.weight += (b[id]?.lb || 0) * times(b, id);
  const total = rider + st.weight;
  const ratio = motors?.integrated ? 1 : drive?.ratio;
  const dia = motors?.hub || wheels?.dia;
  if (dia && motors && ratio && battery) {
    st.speed = (motors.kv * battery.s * 3.6 * 0.85 / ratio) * Math.PI * dia * 60 / 1e6 / 1.609;
  }
  if (battery) {
    const terrain = wheels?.terrain || 'street';
    const base = { street: 22, rough: 26, dirt: 40 }[terrain];
    const load = total / 200, style = PACES[pace].use, fwd = is4wd(b) ? 1.06 : 1;
    const perMile = base * load * style * fwd;
    st.range = (battery.wh * 0.9) / perMile;
    st.math = { wh: battery.wh, usable: battery.wh * 0.9, terrain, base, load, style, fwd, perMile, total };
  }
  if (dia && motors && ratio) {
    const amps = Math.min(motors.amps, esc ? esc.amps : motors.amps) * 0.5;  // what it can hold, not the peak
    const torque = (is4wd(b) ? 4 : 2) * (9.55 / motors.kv) * amps * ratio * (motors.integrated ? 1 : 0.9);
    const newtons = torque / (dia / 2000);
    st.grade = Math.max(0, Math.min(35, (newtons / (total * 0.4536 * 9.81) - 0.02) * 100));
  }
  return st;
}

/**
 * How it should ride, each from 0 to 100, or null when the part that decides it isn't picked.
 * These are rules of thumb: softer bushings turn more, softer and bigger wheels smooth more.
 */
export function feel(b, rider = RIDER) {
  const { deck, trucks, wheels, motors } = b;
  const lim = (v) => Math.round(Math.max(4, Math.min(96, v)));
  const out = { turn: null, plush: null, flex: null, grip: null, line: '' };
  if (trucks) {
    const bush = b.bushings || byId.get('stock');
    let t = trucks.mtb ? 48 : 50 - (bush.duro - idealDuro(rider)) * 4.5 + (trucks.angle - 48) * 2;
    if (!trucks.mtb && bush.style === 'barrel') t -= 9;
    if (trucks.profiles.includes('paris')) t += 9;
    if (trucks.hanger > 200) t -= 6;
    if (deck) t += (740 - deck.wbMax) * 0.06 - (deck.mount === 'top' ? 0 : 4);
    out.turn = lim(t);
  }
  if (wheels) {
    const duro = parseFloat(wheels.duro);
    let p = wheels.core === 'at' ? 92 : wheels.core === 'cloud' ? 70 + (wheels.dia - 105) * 0.5 : 30 + (83 - duro) * 2.4 + (wheels.dia - 80) * 0.9;
    if (deck) p += { stiff: 0, medium: 5, flexy: 11 }[deck.flex];
    if (motors?.kind === 'hub') p -= 16;         // thin urethane over a motor
    out.plush = lim(p);
    out.grip = lim(wheels.core === 'at' ? 80 : wheels.core === 'cloud' ? 58 : 38 + (83 - duro) * 5 + (wheels.face - 52) * 2);
  }
  if (deck) out.flex = lim({ stiff: 14, medium: 48, flexy: 80 }[deck.flex] + (rider - 175) * 0.12);
  const words = [];
  if (out.turn != null) words.push(out.turn > 66 ? 'surfy' : out.turn > 54 ? 'carvy' : out.turn > 40 ? 'balanced' : 'locked in');
  if (out.plush != null) words.push(out.plush > 70 ? 'plush' : out.plush > 42 ? 'smooth enough' : 'firm underfoot');
  if (out.flex > 65) words.push('springy');
  if (words.length > 1) {
    const joined = words.slice(0, -1).join(', ') + ' and ' + words.at(-1);
    const verdict = out.turn > 66 ? 'Built for carving, not top speed.' : out.turn <= 40 ? 'Stays calm when things get fast or rough.' : out.plush > 70 ? 'Bad roads are its thing.' : 'An easy board to live with.';
    out.line = joined[0].toUpperCase() + joined.slice(1) + '. ' + verdict;
  }
  return out;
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
  if (is4wd(b) && b.esc) add('canbus', 'CAN cable and Y-harness', 16, 'Links the two ESCs');
  if (b.wheels) add('bearings', 'Bearings and spacers, set of 8', 20, 'Two per wheel');
  if (b.drive?.type === 'belt') add('belts', is4wd(b) ? 'Spare belts, four' : 'Spare belts, pair', is4wd(b) ? 36 : 18, "You'll snap one far from home");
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

/** What one slot costs in this build. */
export const slotPrice = (b, slot) => (b[slot]?.price || 0) * times(b, slot);

export function totals(b, mode = 'parts') {
  const main = SLOTS.reduce((s, { id }) => s + slotPrice(b, id), 0) + (b.gear || []).reduce((s, g) => s + g.price, 0);
  const small = smallParts(b).reduce((s, p) => s + p.price, 0);
  const build = mode === 'built' ? FEES.buildFee : 0;
  const ship = main + small === 0 ? 0 : mode === 'built' ? FEES.shipBuilt : FEES.shipParts;
  return { main, small, parts: main + small, build, ship, total: main + small + build + ship };
}

export const missing = (b) => needed(b).filter((s) => !b[s.id]);
export const isReady = (b) => missing(b).length === 0 && errorsIn(b).length === 0;

/* ---------- parts people already own ---------- */

export const own = (part) => ({ ...part, owned: true, was: part.was ?? part.price, price: 0 });
export const buy = (part) => { const { owned, was, ...rest } = part; return owned ? { ...rest, price: was } : part; };

const num = (v, min, max) => { const n = Number(v); return v !== '' && Number.isFinite(n) && n >= min && n <= max ? Math.round(n * 10) / 10 : null; };
const one = (v, list) => (list.includes(v) ? v : null);

/** Questions we ask about a part that isn't in the catalog. Order matters: it is also the share-link order. */
export const OWN_FORMS = {
  deck: [
    { id: 'length', label: 'Length (mm)', min: 600, max: 1300, value: 990 },
    { id: 'width', label: 'Width (mm)', min: 180, max: 300, value: 240 },
    { id: 'wb', label: 'Wheelbase (mm)', min: 350, max: 1100, value: 760 },
    { id: 'mount', label: 'Mount', options: { top: 'Top mount', drop: 'Drop through', mtb: 'Mountainboard' } },
    { id: 'flex', label: 'Flex', options: { stiff: 'Stiff', medium: 'A little', flexy: 'Bouncy' } },
  ],
  trucks: [
    { id: 'hanger', label: 'Hanger width (mm)', min: 130, max: 340, value: 180 },
    { id: 'angle', label: 'Angle (degrees)', min: 20, max: 60, value: 50 },
    { id: 'profile', label: 'Hanger shape', options: { caliber: 'Caliber style', paris: 'Paris style', trampa: 'Trampa mountain', matrix: 'MBS mountain', other: 'Something else' } },
  ],
  wheels: [
    { id: 'dia', label: 'Diameter (mm)', min: 60, max: 210, value: 85 },
    { id: 'duro', label: 'Hardness (a)', min: 65, max: 101, value: 78 },
    { id: 'core', label: 'Core', options: { kegel: 'Kegel style', abec: 'ABEC style', at: 'Air tires' } },
  ],
  battery: [
    { id: 's', label: 'Cells in series (S)', min: 6, max: 20, value: 12 },
    { id: 'ah', label: 'Capacity (Ah)', min: 2, max: 60, value: 12 },
    { id: 'amps', label: 'Max current (A)', min: 10, max: 300, value: 60 },
    { id: 'length', label: 'Length (mm)', min: 80, max: 900, value: 350 },
    { id: 'height', label: 'Height (mm)', min: 15, max: 100, value: 26 },
  ],
};

/** 'my-deck-990-240-760-drop-stiff' -> a part, or null if anything is off. */
export function customPart(id) {
  const [my, slot, ...raw] = String(id).split('-');
  const form = my === 'my' && Object.hasOwn(OWN_FORMS, slot) ? OWN_FORMS[slot] : null;
  if (!form || raw.length !== form.length) return null;
  const v = {};
  form.forEach((f, i) => { v[f.id] = f.options ? one(raw[i], Object.keys(f.options)) : num(raw[i].replace('p', '.'), f.min, f.max); });
  if (Object.values(v).some((x) => x === null)) return null;
  const base = { id, slot, brand: 'Yours', price: 0, was: 0, src: 'estimate', owned: true, custom: v };
  if (slot === 'deck') {
    if (v.wb > v.length - 20) return null;
    return { ...base, name: 'My deck', length: v.length, width: v.width, wbMin: v.wb, wbMax: v.wb, mount: v.mount, flex: v.flex, lb: 4, grip: true, low: v.mount === 'drop', shape: { top: 'top', drop: 'cut', mtb: 'mtb' }[v.mount], blurb: 'Measured by you.' };
  }
  if (slot === 'trucks') return { ...base, name: 'My trucks', hanger: v.hanger, angle: v.angle, profiles: [v.profile], mtb: ['trampa', 'matrix'].includes(v.profile), lb: 2.7, blurb: 'Measured by you.' };
  if (slot === 'wheels') {
    const at = v.core === 'at';
    return { ...base, name: 'My wheels', dia: v.dia, face: 55, duro: at ? 'air' : v.duro + 'a', core: v.core, terrain: at ? 'dirt' : v.dia >= 95 ? 'rough' : 'street', color: '#e9ecef', lb: at ? 9 : 2.5, blurb: 'Measured by you.' };
  }
  return { ...base, name: 'My battery', s: v.s, p: 0, ah: v.ah, amps: v.amps, length: v.length, height: v.height, wh: Math.round(v.s * 3.6 * v.ah), lb: +(v.s * 3.6 * v.ah / 80).toFixed(1), blurb: 'Measured by you.' };
}
export const customId = (slot, values) => ['my', slot, ...OWN_FORMS[slot].map((f) => String(values[f.id]).replace('.', 'p'))].join('-');

/* ---------- share links ---------- */

/** Build <-> short string, for share links and saving. '~' marks a part you own. */
export function encode(b) {
  const ids = SLOTS.filter((s) => !s.many && b[s.id]).map((s) => b[s.id].id + (b[s.id].owned && !b[s.id].custom ? '~' : ''));
  if (is4wd(b)) ids.push('4wd');
  return [...ids, ...(b.gear || []).map((g) => g.id)].join('.');
}
export function decode(str) {
  const b = {};
  for (const token of String(str || '').split('.').slice(0, 40)) {
    const owned = token.endsWith('~'), id = owned ? token.slice(0, -1) : token;
    const found = byId.get(id) || customPart(id);
    if (!found) continue;
    if (found.slot === 'gear') { b.gear ||= []; if (!b.gear.includes(found)) b.gear.push(found); }
    else b[found.slot] = owned ? own(found) : found;
  }
  return b;
}

/* ---------- suggestions ---------- */

/** Best bushing set for a weight. `lean` below zero is carvier, above is steadier. */
export function bushingFor(rider, lean = 0) {
  const target = idealDuro(rider) + lean;
  return inSlot('bushings').filter((x) => x.price && x.style === 'cone').reduce((a, x) => (Math.abs(x.duro - target) < Math.abs(a.duro - target) ? x : a));
}

/**
 * Turn "how I ride" into a complete, working build. Anything in `keep` stays put.
 * want: { rider lb, terrain street|rough|dirt, miles, hills flat|some|steep, budget }
 * Returns null when nothing in the catalog completes what's kept.
 */
export function suggest(want, keep = {}) {
  const needGrade = { flat: 10, some: 16, steep: 23 }[want.hills];
  const pool = (slot) => (keep[slot] ? [keep[slot]] : inSlot(slot));
  const base = keep.layout ? { layout: keep.layout } : {};
  const platformCache = new Map();

  // Best-value deck + enclosure that takes this battery, truck and wheel. Tiny decks are a
  // deliberate choice, so they only win here when nothing longer comes close on price.
  const platform = (trucks, wheels, battery) => {
    const key = [trucks.id, wheels.id, battery.id].join();
    if (!platformCache.has(key)) {
      let best = null;
      for (const deck of pool('deck')) {
        if (errorsIn({ deck, trucks, wheels }).length) continue;
        for (const enclosure of pool('enclosure')) {
          const cost = deck.price + enclosure.price + Math.max(0, 700 - deck.wbMax) * 0.7;
          if (best && cost >= best.cost) continue;
          if (errorsIn({ ...base, deck, enclosure, trucks, wheels, battery }).length) continue;
          best = { deck, enclosure, cost };
        }
      }
      platformCache.set(key, best);
    }
    return platformCache.get(key);
  };

  let wheelSet = pool('wheels');
  if (!keep.wheels) wheelSet = wheelSet.filter((w) => w.terrain === want.terrain);
  let winner = null;
  const search = () => {
    for (const wheels of wheelSet) for (const trucks of pool('trucks')) for (const motors of pool('motors')) {
      if (keep.drive && motors.integrated) continue;
      if (errorsIn({ ...base, wheels, trucks, motors }).length) continue;
      for (const drive of motors.integrated ? [undefined] : pool('drive')) {
        const train = { ...base, wheels, trucks, motors, ...(drive && { drive }) };
        if (errorsIn(train).length) continue;
        for (const battery of pool('battery')) {
          const p = platform(trucks, wheels, battery);
          if (!p) continue;
          for (const esc of pool('esc')) {
            const remote = keep.remote || byId.get(esc.eco === 'hobbywing' ? 'hwremote' : 'vx4pro');
            if (battery.s > esc.maxS || esc.eco !== remote.eco) continue;
            const b = { ...train, deck: p.deck, battery, esc, enclosure: p.enclosure, remote };
            const st = stats(b, { rider: want.rider, pace: want.pace });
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
            if (!winner || penalty < winner.penalty) winner = { build: b, penalty, stats: st };
          }
        }
      }
    }
  };
  search();
  if (!winner && !keep.wheels) { wheelSet = inSlot('wheels'); platformCache.clear(); search(); }   // kept parts may rule out this terrain
  if (!winner) return null;

  const build = { ...winner.build };
  if (keep.gear) build.gear = keep.gear;
  if (keep.bushings) build.bushings = keep.bushings;
  else if (!build.trucks.mtb && !build.trucks.custom) build.bushings = bushingFor(want.rider);
  const cost = totals(build).total, notes = [];
  if (!keep.wheels && build.wheels.terrain !== want.terrain) notes.push(`Nothing that fits your parts is made for ${{ street: 'smooth streets', rough: 'rough pavement', dirt: 'dirt' }[want.terrain]}, so these wheels are the closest we have.`);
  if (cost > want.budget) notes.push(`It's $${Math.round(cost - want.budget)} over your budget with shipping.`);
  if (winner.stats.range < want.miles - 0.5) notes.push(`Range lands at ${Math.round(winner.stats.range)} miles, short of the ${want.miles} you asked for.`);
  if (winner.stats.grade < needGrade - 1) notes.push('Steep hills will slow it down.');
  return { build, notes };
}

/** Single swaps worth knowing about on a finished board: more range, more climb, or less money. */
export function upgrades(b, ride = {}) {
  if (!isReady(b)) return [];
  const now = stats(b, ride), cost = totals(b).parts, warns = check(b, ride.rider).length;
  const best = {};
  const offer = (kind, score, o) => { if (!best[kind] || score > best[kind].score) best[kind] = { kind, score, ...o }; };
  for (const slot of ['battery', 'motors', 'drive', 'esc', 'wheels']) {
    if (!b[slot] || b[slot].owned) continue;
    for (const part of inSlot(slot)) {
      if (part.id === b[slot].id || !!part.integrated !== !!b[slot].integrated) continue;
      const next = { ...b, [slot]: part };
      if (check(next, ride.rider).length > warns || errorsIn(next).length) continue;
      const st = stats(next, ride), price = totals(next).parts - cost;
      const d = { price, range: st.range - now.range, grade: st.grade - now.grade, speed: st.speed - now.speed };
      const keeps = (k, by) => d[k] >= -now[k] * by;
      if (price > 0 && d.range >= 2 && keeps('grade', 0.12) && keeps('speed', 0.12)) offer('range', d.range / (price + 20), { part, slot, d });
      if (price > 0 && d.grade >= 3 && keeps('range', 0.05) && keeps('speed', 0.15)) offer('grade', d.grade / (price + 20), { part, slot, d });
      if (price <= -15 && slot !== 'wheels' && keeps('range', 0.05) && keeps('grade', 0.05) && keeps('speed', 0.08)) offer('save', -price, { part, slot, d });
    }
  }
  return ['range', 'grade', 'save'].filter((k) => best[k]).map((k) => best[k]);
}
