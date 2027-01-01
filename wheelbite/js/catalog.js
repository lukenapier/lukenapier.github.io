// The parts bin. Dimensions are millimetres, weights are pounds, prices are USD.
//
// src: 'listed'   price seen on a store page or listing (see `url`), not live
//      'estimate' ballpark price and specs, still to be confirmed with a vendor
// Physical sizes of batteries and enclosures are planning figures, not vendor drawings.

// optional: a board is complete without it. many: you can pick more than one.
export const SLOTS = [
  { id: 'deck', label: 'Deck', hint: 'Sets how long your battery can be and how the board feels.' },
  { id: 'trucks', label: 'Trucks', hint: 'Hanger width decides which motors fit side by side.' },
  { id: 'bushings', label: 'Bushings', optional: true, hint: 'The cheapest way to change how a board rides. Pick by your weight.' },
  { id: 'wheels', label: 'Wheels', hint: 'Bigger rolls smoother and faster. Smaller climbs harder.' },
  { id: 'motors', label: 'Motors', hint: 'Sold as a pair. Lower KV pulls harder, higher KV spins faster.' },
  { id: 'drive', label: 'Drive', hint: 'Mounts plus pulleys or gears. Has to match trucks and wheels.' },
  { id: 'battery', label: 'Battery', hint: 'Finished packs only. More cells in parallel means more range.' },
  { id: 'esc', label: 'ESC', hint: 'The controller between battery and motors.' },
  { id: 'enclosure', label: 'Enclosure', hint: 'Holds the battery and ESC under the deck.' },
  { id: 'remote', label: 'Remote', hint: 'Has to speak the same language as the ESC.' },
  { id: 'gear', label: 'Gear', optional: true, many: true, hint: 'Lights, pads and bits. Add as many as you like.' },
];

const LOADED = 'https://www.loadedboards.com/products/';
const deck = (id, brand, name, price, src, url, length, width, wbMin, wbMax, mount, flex, lb, shape, blurb, extra = {}) =>
  ({ id, slot: 'deck', brand, name, price, src, url, length, width, wbMin, wbMax, mount, flex, lb, shape, blurb, ...extra });

const decks = [
  deck('evo40', 'Landyachtz', 'Evo 40', 179.99, 'listed', 'https://landyachtz.com/shop/all/skate/boards/downhill-freeride/evo-40-bear', 990, 249, 805, 818, 'drop', 'stiff', 5.2, 'cut', 'Long, stiff and low. Loads of flat room for a big battery.', { low: true }),
  deck('evo36', 'Landyachtz', 'Evo 36', 169, 'estimate', null, 914, 241, 705, 705, 'drop', 'stiff', 4.7, 'cut', 'The Evo ride in a size you can carry onto a bus.', { low: true }),
  deck('vanguard', 'Loaded', 'Vanguard', 184, 'listed', LOADED + 'vanguard-longboard-deck', 1070, 216, 800, 889, 'top', 'flexy', 3.3, 'top', 'The classic springy carver. Needs an enclosure that bends with it.', { grip: true }),
  deck('icarus', 'Loaded', 'Icarus', 219, 'listed', 'https://www.loadedboards.com/collections/icarus-collection', 975, 218, 718, 718, 'drop', 'flexy', 2.9, 'cut', 'Drop-through flex for deep, surfy carving.', { grip: true, low: true }),
  deck('tantien', 'Loaded', 'Tan Tien', 197, 'listed', LOADED + 'tan-tien-longboard-deck', 991, 222, 686, 686, 'drop', 'medium', 3.3, 'cut', 'A little pop, a little flex, happy doing everything.', { grip: true, low: true }),
  deck('dervish', 'Loaded', 'Dervish Sama', 198, 'listed', LOADED + 'dervish-sama-longboard-deck', 1090, 229, 800, 800, 'drop', 'flexy', 3.3, 'cut', 'Long, low and bouncy. Made for all-day cruising.', { grip: true, low: true }),
  deck('tesseract2', 'Loaded', 'Tesseract II', 222, 'listed', LOADED + 'tesseract-ii-longboard-deck', 1000, 244, 572, 622, 'top', 'stiff', 5, 'mini', 'Locked-in freeride platform with deep concave.', { grip: true }),
  deck('basalt', 'Loaded', 'Basalt Tesseract', 216, 'listed', 'https://www.loadedboards.com/collections/decks', 990, 241, 622, 660, 'top', 'stiff', 4.5, 'mini', 'Stiff, light and tough, with kicktails at both ends.', { grip: true }),
  deck('tarab2', 'Loaded', 'Tarab II', 265, 'listed', LOADED + 'tarab-ii-longboard-deck', 1190, 241, 775, 794, 'top', 'medium', 4.9, 'mini', 'A full-size dancer with a long flat middle.', { grip: true }),
  deck('omakase', 'Loaded', 'Omakase', 137, 'listed', LOADED + 'omakase-longboard-deck', 851, 254, 527, 559, 'top', 'stiff', 4, 'mini', 'Wide, short and stubby. A great compact commuter.', { grip: true }),
  deck('tangent', 'Loaded', 'Tangent + brackets', 223, 'listed', LOADED + 'tangent-deck-with-brackets', 914, 248, 746, 746, 'bracket', 'stiff', 4.3, 'bracket', 'Rides inches off the ground. Very stable, very easy to push home.', { grip: true, low: true }),
  deck('coyote', 'Loaded', 'Coyote', 86, 'listed', LOADED + 'coyote-longboard-deck', 781, 213, 445, 445, 'top', 'stiff', 2.8, 'mini', 'Tiny cruiser. Fits under a desk, and fits a tiny battery.', { grip: true }),
  deck('switchblade40', 'Landyachtz', 'Switchblade 40', 185, 'estimate', null, 1016, 254, 787, 800, 'drop', 'stiff', 4.9, 'cut', 'Locked-in downhill platform with deep concave.', { low: true }),
  deck('pranayama', 'Pantheon', 'Pranayama', 170, 'listed', 'https://www.skatesusa.com/products/pantheon-pranayama-gas-guzzler-deck', 797, 235, 660, 660, 'drop', 'stiff', 3.6, 'cut', 'Tiny double drop. As low as it gets, so wheels top out at 90mm.', { low: true, maxWheel: 90 }),
  deck('trip', 'Pantheon', 'Trip', 180, 'estimate', null, 838, 235, 692, 692, 'drop', 'stiff', 3.8, 'cut', 'Double-drop distance deck that turns into a sneaky commuter.', { low: true, maxWheel: 90 }),
  deck('holypro', 'Trampa', 'HolyPro 35°', 215, 'estimate', null, 855, 228, 785, 785, 'mtb', 'medium', 4.4, 'mtb', 'The mountainboard deck e-builders reach for. Takes mountain trucks only.'),
  deck('comp95', 'MBS', 'Comp 95', 120, 'estimate', null, 950, 230, 880, 880, 'mtb', 'medium', 5.3, 'mtb', 'Proper dirt deck with tips shaped to clear a drivetrain.'),
  deck('colt90', 'MBS', 'Colt 90', 85, 'estimate', null, 900, 225, 840, 840, 'mtb', 'stiff', 5.6, 'mtb', 'The cheap way into a real mountainboard.'),
];

const trucks = [
  { id: 'cal2', brand: 'Caliber', name: 'II 184mm 50°', price: 40.95, src: 'listed', url: 'https://www.tactics.com/featured-skate/longboard-trucks', hanger: 184, angle: 50, profiles: ['caliber'], lb: 2.6, blurb: 'The hanger most esk8 mounts were designed around.' },
  { id: 'cal3', brand: 'Caliber', name: 'III 184mm 50°', price: 61.95, src: 'listed', url: 'https://www.tactics.com/caliber/caliber-iii-fifty-longboard-trucks/raw', hanger: 184, angle: 50, profiles: ['caliber'], lb: 2.7, blurb: 'Raked hanger, predictable turn. The easy default.' },
  { id: 'cal3-44', brand: 'Caliber', name: 'III 184mm 44°', price: 62, src: 'estimate', hanger: 184, angle: 44, profiles: ['caliber'], lb: 2.7, blurb: 'Lower angle for more stability at speed.' },
  { id: 'paris165', brand: 'Paris', name: 'V3 165mm 50°', price: 59.95, src: 'listed', url: 'https://www.tactics.com/paris/longboard-trucks', hanger: 165, angle: 50, profiles: ['paris'], lb: 2.4, blurb: 'Narrow and nimble, best on small decks.' },
  { id: 'paris180', brand: 'Paris', name: 'V3 180mm 50°', price: 57.95, src: 'listed', url: 'https://www.tactics.com/paris/longboard-trucks', hanger: 180, angle: 50, profiles: ['paris'], lb: 2.6, blurb: 'Surfy, flowing turn. Beloved by carvers.' },
  { id: 'bn220', brand: 'Boardnamics', name: '220mm precision', price: 180, src: 'estimate', hanger: 220, angle: 50, profiles: ['caliber', 'bn'], lb: 3.4, blurb: 'Wide enough for big motors, narrow enough for the street.' },
  { id: 'bn270', brand: 'Boardnamics', name: '270mm precision', price: 200, src: 'estimate', hanger: 270, angle: 50, profiles: ['caliber', 'bn'], lb: 3.9, blurb: 'Ultra-wide. Room for the biggest motors and air tires.' },
  { id: 'infinity', brand: 'Trampa', name: 'Infinity mountain trucks', price: 260, src: 'estimate', hanger: 290, angle: 35, profiles: ['trampa'], mtb: true, lb: 6.2, blurb: 'Sprung trucks for grass, berms and small jumps.' },
  { id: 'matrix2', brand: 'MBS', name: 'Metal Matrix II', price: 250, src: 'estimate', url: 'https://mountainboardsupplyco.bigcartel.com/product/mbs-metal-matrix-ii-truck-system-oil-slick-1', hanger: 300, angle: 35, profiles: ['matrix'], mtb: true, lb: 6.8, blurb: 'Adjustable springs and dampers. Built to be abused.' },
].map((t) => ({ ...t, slot: 'trucks' }));

const FLIPSKY = 'https://flipsky.net/collections/e-skateboard';
const motors = [
  { id: 'f5065', name: '5065 200KV pair', price: 113.6, src: 'listed', url: FLIPSKY, can: 65, dia: 50, kv: 200, amps: 50, watts: 1800, lb: 2.4, blurb: 'Small, light and cheap. For flat towns and lighter riders.' },
  { id: 'f6354-190', name: '6354 190KV pair', price: 154, src: 'listed', url: FLIPSKY, can: 54, dia: 63, kv: 190, amps: 65, watts: 2450, lb: 2.7, blurb: 'Short cans that fit standard trucks. The commuter pick.' },
  { id: 'f6354-140', name: '6354 140KV pair', price: 154, src: 'listed', url: FLIPSKY, can: 54, dia: 63, kv: 140, amps: 65, watts: 2450, lb: 2.7, blurb: 'Same size, geared for torque instead of speed.' },
  { id: 'f6374-190', name: '6374 190KV pair', price: 226, src: 'listed', url: FLIPSKY, can: 74, dia: 63, kv: 190, amps: 85, watts: 3500, lb: 3.9, blurb: 'The workhorse. Strong everywhere, but needs a wide hanger.' },
  { id: 'f6374-140', name: '6374 140KV pair', price: 226, src: 'listed', url: FLIPSKY, can: 74, dia: 63, kv: 140, amps: 85, watts: 3500, lb: 3.9, blurb: 'Hill killer. Slower on top, relentless below.' },
  { id: 'f6384-190', name: '6384 190KV pair', price: 258, src: 'estimate', can: 84, dia: 63, kv: 190, amps: 100, watts: 4000, lb: 4.6, blurb: 'More copper, more heat headroom for heavy riders.' },
  { id: 'f63100-140', name: '63100 140KV pair', price: 380, src: 'estimate', can: 100, dia: 63, kv: 140, amps: 120, watts: 5500, lb: 5.8, blurb: 'Silly power. Only makes sense on air tires.' },
  { id: 'dd75', brand: 'Elofty', name: 'Direct drive 75KV pair', price: 380, src: 'estimate', can: 68, dia: 72, kv: 75, amps: 45, watts: 1500, lb: 5.6, kind: 'direct', profiles: ['caliber'], cores: ['kegel'], minWheel: 85, blurb: 'No belts or gears. Silent, coasts freely, keeps real urethane.' },
  { id: 'dd90', brand: 'Elofty', name: 'Direct drive 90KV pair', price: 380, src: 'estimate', can: 68, dia: 72, kv: 90, amps: 45, watts: 1500, lb: 5.6, kind: 'direct', profiles: ['caliber'], cores: ['kegel'], minWheel: 85, blurb: 'Faster than the 75 but weak off the line. Best as four-wheel drive.' },
  { id: 'hub90', brand: 'Shop spec', name: '90mm hub motors + truck', price: 300, src: 'estimate', can: 54, dia: 90, kv: 75, amps: 40, watts: 900, lb: 5.8, kind: 'hub', hub: 90, blurb: 'Motors live inside the back wheels. Stealthy, simple, firm ride.' },
  { id: 'hub105', brand: 'Shop spec', name: '105mm hub motors + truck', price: 360, src: 'estimate', can: 58, dia: 105, kv: 70, amps: 50, watts: 1200, lb: 7, kind: 'hub', hub: 105, blurb: 'Bigger sleeves take the edge off rough roads.' },
].map((m) => ({ brand: 'Flipsky', ...m, slot: 'motors', integrated: !!m.kind }));

// A set covers both trucks. Hardness is matched to rider weight in fit.js.
const VENOM = 'https://www.motionboardshop.com/pages/bushings-for-cruising-carving';
const bushings = [
  { id: 'stock', brand: 'Whatever comes in the box', name: 'Stock bushings', price: 0, src: 'estimate', duro: 90, style: 'cone', color: '#8b9298', blurb: 'Usually around 90a. Fine for some riders, wrong for most.' },
  ...[[78, '#5fd3ff'], [81, '#4f86ff'], [85, '#ffd02e'], [87, '#a35cff'], [90, '#ff3d3d'], [93, '#35c46a']].map(([duro, color]) => ({ id: 'venom' + duro, brand: 'Venom', name: `Barrel and cone ${duro}a`, price: 20, src: 'listed', url: VENOM, duro, style: 'cone', color, blurb: 'Barrel by the deck, cone below. Turns deep and comes back.' })),
  ...[[85, '#4f86ff'], [88, '#ff6fb0'], [90, '#ffd02e'], [95, '#e8ffd0']].map(([duro, color]) => ({ id: 'riptide' + duro, brand: 'RipTide', name: `Double barrel ${duro === 88 ? '87.5' : duro}a`, price: 34, src: 'estimate', duro, style: 'barrel', color, blurb: 'Two barrels per truck. Steadier at speed, slower to turn.' })),
].map((x) => ({ ...x, slot: 'bushings', lb: 0 }));

const drives = [
  { id: 'bn-belt', brand: 'Boardnamics', name: 'Belt kit 16/36, Kegel', price: 130, src: 'estimate', type: 'belt', ratio: 2.25, teeth: '16/36', profiles: ['caliber'], cores: ['kegel'], minWheel: 80, lb: 1.6, blurb: 'Idler mounts and 15mm belts. Quiet and easy to service.' },
  { id: 'belt-abec', brand: 'Shop spec', name: 'Belt kit 15/40, ABEC', price: 119, src: 'estimate', type: 'belt', ratio: 2.67, teeth: '15/40', profiles: ['caliber'], cores: ['abec'], minWheel: 90, lb: 1.7, blurb: 'Pulleys cut for big ABEC-core urethane.' },
  { id: 'belt-paris', brand: 'Shop spec', name: 'Belt kit 16/36, Paris', price: 119, src: 'estimate', type: 'belt', ratio: 2.25, teeth: '16/36', profiles: ['paris'], cores: ['kegel'], minWheel: 80, lb: 1.6, blurb: 'Clamps shaped for the Paris hanger.' },
  { id: 'belt-cloud', brand: 'Shop spec', name: 'Belt kit 16/44, Cloudwheel', price: 135, src: 'estimate', type: 'belt', ratio: 2.75, teeth: '16/44', profiles: ['caliber'], cores: ['cloud'], minWheel: 100, lb: 1.8, blurb: 'Larger pulley to keep 105 and 120mm wheels punchy.' },
  { id: 'm1', brand: 'Boardnamics', name: 'M1 gear drive 2.78', price: 220, src: 'listed', url: 'https://forum.esk8.news/t/us-boardnamics-m1-gear-drives-street-2-78-ratio-straight-cuts/91227', type: 'gear', ratio: 2.78, teeth: '2.78:1', profiles: ['bn'], cores: ['kegel', 'abec'], minWheel: 85, lb: 2.4, blurb: 'Hardened steel gears. No belts to snap, a proud whine.' },
  { id: 'belt-at', brand: 'Shop spec', name: 'AT belt kit 15/66', price: 165, src: 'estimate', type: 'belt', ratio: 4.4, teeth: '15/66', profiles: ['caliber'], cores: ['at'], minWheel: 150, lb: 2.3, blurb: 'Deep reduction for turning big air tires.' },
  { id: 'moon', brand: 'Moon', name: 'AT gear drive 5.2', price: 480, src: 'estimate', url: 'https://atbshop.co.uk/electric-board-accessories/moon-e-skate-all-terrain-moon-drive-kit', type: 'gear', ratio: 5.2, teeth: '5.2:1', profiles: ['bn'], cores: ['at'], minWheel: 150, lb: 5.4, blurb: 'Sealed helical gears for dirt, gravel and grass.' },
  { id: 'belt-matrix', brand: 'Shop spec', name: 'Mountain belt kit 15/66, MBS', price: 240, src: 'estimate', type: 'belt', ratio: 4.4, teeth: '15/66', profiles: ['matrix'], cores: ['at'], minWheel: 150, lb: 3.4, blurb: 'Clamps to Matrix hangers and clears the tips.' },
  { id: 'belt-trampa', brand: 'Shop spec', name: 'Mountain belt kit 15/66, Trampa', price: 260, src: 'estimate', type: 'belt', ratio: 4.4, teeth: '15/66', profiles: ['trampa'], cores: ['at'], minWheel: 150, lb: 3.4, blurb: 'Made for wide Trampa hangers and big motors.' },
].map((d) => ({ ...d, slot: 'drive' }));

const wheels = [
  { id: 'kegel83', brand: 'Orangatang', name: 'Kegel 80mm 83a', price: 78, src: 'listed', url: 'https://loadedboards.com/kegel-80mm/', dia: 80, face: 56, duro: '83a', core: 'kegel', terrain: 'street', color: '#a873ff', lb: 2.1, blurb: 'Harder and slidier, for smooth roads and showing off.' },
  { id: 'kegel', brand: 'Orangatang', name: 'Kegel 80mm 80a', price: 78, src: 'listed', url: 'https://loadedboards.com/kegel-80mm/', dia: 80, face: 56, duro: '80a', core: 'kegel', terrain: 'street', color: '#ff7a1a', lb: 2.1, blurb: 'The wheel that named the core.' },
  { id: 'caguama', brand: 'Orangatang', name: 'Caguama 85mm 77a', price: 88, src: 'estimate', dia: 85, face: 58, duro: '77a', core: 'kegel', terrain: 'street', color: '#38a9ff', lb: 2.4, blurb: 'Rolls over cracks that stop smaller wheels.' },
  { id: 'boa', brand: 'Boa', name: '100mm 78a', price: 99, src: 'estimate', dia: 100, face: 54, duro: '78a', core: 'kegel', terrain: 'rough', color: '#8be03c', lb: 3.2, blurb: 'Tall urethane on a Kegel-style core.' },
  { id: 'flywheel97', brand: 'ABEC 11', name: 'Flywheel 97mm 77a', price: 105, src: 'estimate', dia: 97, face: 52, duro: '77a', core: 'abec', terrain: 'rough', color: '#ffd02e', lb: 3.1, blurb: 'Old-school big wheel with buttery roll.' },
  { id: 'superfly', brand: 'ABEC 11', name: 'SuperFly 107mm 74a', price: 129, src: 'estimate', dia: 107, face: 56, duro: '74a', core: 'abec', terrain: 'rough', color: '#ff5fa8', lb: 3.8, blurb: 'Huge and soft. The best urethane gets on bad roads.' },
  { id: 'cloud105', brand: 'Cloudwheel', name: 'Discovery 105mm', price: 149, src: 'listed', url: 'https://www.cloudwheel.com/products/cloudwheel-discovery-105mm', dia: 105, face: 65, duro: 'foam core', core: 'cloud', terrain: 'rough', color: '#2fd6c3', lb: 4.2, blurb: 'Airless foam core eats chipseal and never goes flat.' },
  { id: 'cloud120', brand: 'Cloudwheel', name: 'Discovery 120mm', price: 149, src: 'listed', url: 'https://www.walmart.com/brand/maxfind/10039540', dia: 120, face: 65, duro: 'foam core', core: 'cloud', terrain: 'rough', color: '#2fd6c3', lb: 5.2, blurb: 'Even plusher. Likely needs risers on a top-mount.' },
  { id: 'air6', brand: 'Shop spec', name: '6" air tires + hubs', price: 199, src: 'estimate', dia: 155, face: 55, duro: 'air', core: 'at', terrain: 'dirt', color: '#ff4b33', lb: 8.4, blurb: 'Real air. Grass, gravel and terrible streets.' },
  { id: 'air7', brand: 'Shop spec', name: '7" air tires + hubs', price: 260, src: 'estimate', dia: 175, face: 58, duro: 'air', core: 'at', terrain: 'dirt', color: '#ff4b33', lb: 10.2, blurb: 'The go-anywhere size. Wants the widest trucks.' },
  { id: 'air8', brand: 'Shop spec', name: '8" air tires + hubs', price: 280, src: 'estimate', dia: 200, face: 60, duro: 'air', core: 'at', terrain: 'dirt', color: '#ff4b33', lb: 12.4, blurb: 'Full mountainboard size. Rolls over roots and curbs.' },
].map((w) => ({ ...w, slot: 'wheels' }));

// 21700 cells laid flat, 180mm across. `stack` halves the length and doubles the height.
const pack = (id, brand, name, price, src, url, s, p, ah, amps, lb, blurb, stack = 1) => ({
  id, slot: 'battery', brand, name, price, src, url, s, p, ah, amps, lb, blurb, stack,
  wh: Math.round(s * 3.6 * ah),
  length: Math.round((s * p * 22 * 71) / 180 * 1.06 / stack),
  height: stack === 2 ? 50 : 26,
});
const batteries = [
  pack('p10s2p', 'Shop spec', '10S2P', 239, 'estimate', null, 10, 2, 8.4, 60, 4, 'Light and short. Quick trips on a small deck.'),
  pack('p10s3p', 'Shop spec', '10S3P', 330, 'estimate', null, 10, 3, 12.6, 90, 5.8, 'A solid daily pack for compact decks.'),
  pack('p10s4p', 'Shop spec', '10S4P', 420, 'estimate', null, 10, 4, 16.8, 120, 7.6, 'Range over top speed.'),
  pack('p12s3p', 'Cyrusher', '12S3P', 699, 'listed', 'https://www.cyrusher.com/products/battery-pack', 12, 3, 12.6, 90, 6.9, 'Full 12S speed in a shorter pack.'),
  pack('p12s4p', 'MBoards', '12S4P P42A', 599.99, 'listed', null, 12, 4, 16.8, 120, 9.1, 'Molicel P42A cells with a BMS. The one most builders want.'),
  pack('p12s4p45', 'Skyart', '12S4P P45B', 675, 'listed', null, 12, 4, 18, 140, 9.2, 'Newer cells: a bit more range, a bit less sag.'),
  pack('p12s6p', 'Skyart', '12S6P double stack', 890, 'estimate', null, 12, 6, 25.2, 180, 13.6, 'Big range, but tall. Needs the deep enclosure.', 2),
];

const escs = [
  { id: 'fs67', brand: 'Flipsky', name: 'Dual FSESC 6.7 Plus', price: 153, src: 'listed', url: 'https://flipsky.net/products/dual-fsesc6-7-plus-with-power-button', maxS: 12, amps: 60, eco: 'vesc', lb: 1.1, blurb: 'Great value dual controller with a power button built in.' },
  { id: 'fs66mini', brand: 'Flipsky', name: 'Dual FSESC 6.6 Mini', price: 199.99, src: 'listed', url: 'https://flipsky.net/products/dual-fsesc6-6-based-upon-vesc6-with-aluminum-heatsink-mini-size', maxS: 12, amps: 50, eco: 'vesc', lb: 0.8, blurb: 'Smaller heatsink for thin enclosures.' },
  { id: 'fs75100', brand: 'Flipsky', name: 'Dual 75100', price: 172, src: 'listed', url: null, maxS: 20, amps: 100, eco: 'vesc', lb: 1.5, blurb: 'High current for the money. Mount it to metal.' },
  { id: 'dv6pro', brand: 'MakerX', name: 'DV6 Pro', price: 260, src: 'estimate', maxS: 12, amps: 100, eco: 'vesc', lb: 1.2, blurb: 'Compact and strong. A forum favourite.' },
  { id: 'd100s', brand: 'MakerX', name: 'D100S', price: 330, src: 'estimate', maxS: 18, amps: 100, eco: 'vesc', lb: 1.4, blurb: 'Extra voltage headroom if you plan to upgrade later.' },
  { id: 'hobbywing', brand: 'Hobbywing', name: 'Dual belt ESC', price: 189, src: 'estimate', maxS: 12, amps: 40, eco: 'hobbywing', lb: 0.9, blurb: 'Buttery and silent, no tuning. Only talks to its own remote.' },
].map((e) => ({ ...e, slot: 'esc', length: 130 }));

const enclosures = [
  { id: 'enc-shorty', name: 'Shorty 345', price: 55, length: 345, height: 32, lb: 1, blurb: 'For mini cruisers and small packs.' },
  { id: 'enc-mid', name: 'Mid 500', price: 65, length: 500, height: 32, lb: 1.3, blurb: 'Fits most mid-length decks.' },
  { id: 'enc-flat', name: 'Flat 620', price: 75, length: 620, height: 32, lb: 1.6, blurb: 'Made for a 12S4P and an ESC in one row.' },
  { id: 'enc-long', name: 'Long 700', price: 95, length: 700, height: 34, lb: 1.9, blurb: 'Extra room for tidy wiring on long decks.' },
  { id: 'enc-deep', name: 'Deep 500', price: 140, length: 500, height: 60, lb: 2.2, blurb: 'Tall enough for double-stacked packs.' },
  { id: 'enc-split', name: 'Split box 610', price: 120, length: 610, height: 32, split: true, batteryMax: 450, flex: true, lb: 1.7, blurb: 'Two boxes with a flexible bridge, so bendy decks can bend.' },
  { id: 'enc-vanguard', name: 'Vanguard flex shell', price: 110, length: 640, height: 32, flex: true, only: 'vanguard', lb: 1.6, blurb: 'Curved to match the Vanguard and nothing else.' },
].map((e) => ({ ...e, slot: 'enclosure', brand: 'Shop spec', src: 'estimate', width: 200 }));

const remotes = [
  { id: 'vx1', brand: 'Flipsky', name: 'VX1', price: 35, src: 'estimate', eco: 'vesc', screen: false, blurb: 'Basic, cheap and it works.' },
  { id: 'vx2pro', brand: 'Flipsky', name: 'VX2 Pro', price: 65, src: 'estimate', eco: 'vesc', screen: true, blurb: 'Colour screen with speed and battery.' },
  { id: 'vx4pro', brand: 'Flipsky', name: 'VX4 Pro', price: 71, src: 'listed', url: 'https://flipsky.net/products/remote-controller-vx4-pro', eco: 'vesc', screen: true, blurb: 'Hall-sensor throttle and live board data.' },
  { id: 'puck', brand: 'Hoyt St', name: 'Puck', price: 179, src: 'estimate', eco: 'vesc', screen: false, blurb: 'Rock-solid connection and a lovely throttle.' },
  { id: 'hwremote', brand: 'Hobbywing', name: 'Paired remote', price: 45, src: 'estimate', eco: 'hobbywing', screen: true, blurb: 'The one that goes with the Hobbywing ESC.' },
].map((r) => ({ ...r, slot: 'remote', lb: 0 }));

const gear = [
  { id: 'lights', brand: 'ShredLights', name: 'SL-300 headlights, pair', price: 69.99, src: 'listed', url: 'https://bustinboards.com/products/shredlights-sl-300-skateboard-headlights', blurb: 'Clip under the front truck and light up cracks.' },
  { id: 'taillights', brand: 'ShredLights', name: 'Tail lights, pair', price: 65, src: 'estimate', blurb: 'So the car behind you knows.' },
  { id: 'fullface', brand: 'Any brand', name: 'Full-face helmet', price: 150, src: 'estimate', blurb: 'What we would wear above 25 mph.' },
  { id: 'helmet', brand: 'Any brand', name: 'Skate helmet', price: 60, src: 'estimate', blurb: 'The minimum. Get one rated for bikes and skating.' },
  { id: 'gloves', brand: 'Any brand', name: 'Slide gloves', price: 40, src: 'estimate', blurb: 'Pucks on your palms save your skin.' },
  { id: 'wrists', brand: 'Any brand', name: 'Wrist guards', price: 30, src: 'estimate', blurb: 'Wrists go first in slow falls.' },
  { id: 'knees', brand: 'Any brand', name: 'Knee pads', price: 45, src: 'estimate', blurb: 'Nobody regrets knee pads.' },
  { id: 'footstop', brand: 'Any brand', name: 'Footstop', price: 20, src: 'estimate', blurb: 'Bolts on at the front truck so your foot stays put under braking.' },
  { id: 'fenders', brand: 'Any brand', name: 'Mud guards', price: 45, src: 'estimate', blurb: 'For wet days on big wheels.' },
  { id: 'tool', brand: 'Any brand', name: 'Skate tool', price: 15, src: 'estimate', blurb: 'Axle nuts, kingpins and truck bolts in one pocket.' },
].map((g) => ({ ...g, slot: 'gear', lb: 0 }));

// Not a part, but it changes the price and the maths, so it travels with the build.
const layouts = [{ id: '4wd', slot: 'layout', brand: 'Setup', name: 'Four-wheel drive', price: 0, lb: 0 }];

export const PARTS = [...decks, ...trucks, ...bushings, ...gear, ...wheels, ...motors, ...drives, ...batteries, ...escs, ...enclosures, ...remotes];
export const byId = new Map([...PARTS, ...layouts].map((p) => [p.id, p]));
export const inSlot = (slot) => PARTS.filter((p) => p.slot === slot);

// Placeholder business numbers. Change these before any real launch.
export const FEES = { buildFee: 349, shipParts: 49, shipBuilt: 89 };
