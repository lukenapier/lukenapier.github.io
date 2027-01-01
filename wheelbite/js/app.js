import { SLOTS, PARTS, inSlot, byId, FEES } from './catalog.js';
import {
  check, whyNot, motorsAtTail, stats, feel, smallParts, totals, slotPrice, needed, missing, isReady, encode, decode, suggest,
  upgrades, bushingFor, is4wd, own, buy, OWN_FORMS, customId, customPart, PACES,
} from './fit.js';
import { STARTERS } from './starters.js';
import { drawBoard } from './board.js';
import { createViewer } from './board3d.js';
import { loadPosts, postUrl } from './gallery.js';

const app = document.getElementById('app');
const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const money = (n) => (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('wheelbite.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('wheelbite.' + k, JSON.stringify(v)); return true; } catch { return false; /* private mode or full */ } },
};

const DEFAULT_RIDE = { rider: 175, terrain: 'street', miles: 15, hills: 'some', budget: 1500, pace: 'mixed' };
const okWeight = (n) => Number.isFinite(n) && n >= 80 && n <= 350;
const state = {
  build: decode(store.get('build', '')),
  ride: { ...DEFAULT_RIDE, ...store.get('ride', {}) },
  mode: store.get('mode', 'parts') === 'built' ? 'built' : 'parts',
  view: store.get('view', 'flat') === 'spin' ? 'spin' : 'flat',
  slot: 'deck',
  fitsOnly: false,
  ownOpen: false,
  notes: [],
};
if (!okWeight(state.ride.rider)) state.ride.rider = 175;
if (!Object.hasOwn(PACES, state.ride.pace)) state.ride.pace = 'mixed';

const isEmpty = (b) => !SLOTS.some((s) => (s.many ? b[s.id]?.length : b[s.id]));
const shareUrl = (b) => `${location.origin}${location.pathname}#/b/${encode(b)}`;
const garage = () => { const g = store.get('garage', []); return Array.isArray(g) ? g : []; };

function save() {
  store.set('build', encode(state.build));
  store.set('ride', state.ride);
  store.set('mode', state.mode);
  document.documentElement.style.setProperty('--urethane', state.build.wheels?.color || '#ff7a1a');
  $('#nav-build').innerHTML = isEmpty(state.build) ? 'Build' : `<span>My build </span>${money(Math.round(totals(state.build).parts))}`;
}

/* ---------- shared bits ---------- */

const NAMELESS = ['Shop spec', 'Any brand', 'Yours', 'Whatever comes in the box'];
const title = (p) => (NAMELESS.includes(p.brand) ? p.name : `${p.brand} ${p.name}`);

const plate = (p) => {
  const specs = {
    deck: () => [`${p.length}mm long`, `${p.wbMax}mm wheelbase`, p.flex, { top: 'top mount', drop: 'drop through', bracket: 'bracket mount', mtb: 'mountainboard' }[p.mount]],
    trucks: () => [`${p.hanger}mm hanger`, `${p.angle}°`, p.mtb && 'sprung'],
    bushings: () => (p.price ? [`${p.duro}a`, p.style === 'cone' ? 'barrel and cone' : 'double barrel', `suits about ${Math.max(100, Math.round((p.duro - 74) / 0.077 / 5) * 5)} lb`] : []),
    wheels: () => [`${p.dia}mm`, p.duro, { kegel: 'Kegel core', abec: 'ABEC core', cloud: 'Cloud core', at: 'air hub' }[p.core]],
    motors: () => [p.kind === 'hub' ? 'hub drive' : p.kind === 'direct' ? 'direct drive' : null, `${p.kv}KV`, `${p.amps}A each`, p.kind ? null : `${p.can}mm cans`],
    drive: () => [p.type, p.teeth, `fits ${p.minWheel}mm+`],
    battery: () => [`${p.wh}Wh`, `${p.s}S`, `${p.length}mm long`],
    esc: () => [`${p.amps}A per motor`, `up to ${p.maxS}S`],
    enclosure: () => [`${p.length}mm long`, `${p.height}mm deep`, p.flex ? 'flexible' : 'rigid'],
    remote: () => [p.screen ? 'screen' : 'no screen', p.eco === 'vesc' ? 'VESC' : 'Hobbywing only'],
    gear: () => [],
  }[p.slot]();
  return specs.filter(Boolean).map((s) => `<span>${s}</span>`).join('');
};

const statStrip = (b, ride = state.ride) => {
  const s = stats(b, ride);
  const cell = (label, v, unit, hint) => `<div title="${hint}"><dt>${label}</dt><dd>${v == null ? '–' : Math.round(v)}<small>${v == null ? '' : unit}</small></dd></div>`;
  return `<dl class="stats">
    ${cell('Top speed', s.speed, 'mph', 'Estimated, on flat ground with a mostly full battery')}
    ${cell('Range', s.range, 'mi', 'Estimated for your weight and pace')}
    ${cell('Hill grade', s.grade, '%', 'The steepest hill it should hold speed on')}
    ${cell('Weight', isEmpty(b) ? null : s.weight, 'lb', 'All picked parts together')}
  </dl>`;
};

const FEELS = [['turn', 'Locked in', 'Surfy'], ['plush', 'Chattery', 'Plush'], ['flex', 'Stiff', 'Springy'], ['grip', 'Slides', 'Grips']];
const feelHtml = (b) => {
  const f = feel(b, state.ride.rider);
  return `<div class="feel">${FEELS.map(([k, lo, hi]) => `<div role="img" aria-label="${f[k] == null ? `${lo} or ${hi}: not known yet` : `${f[k]} out of 100, from ${lo} to ${hi}`}"${f[k] == null ? ' class="off"' : ''}><span>${lo}</span><i${f[k] == null ? '' : ` style="--v:${f[k]}%"`}></i><span>${hi}</span></div>`).join('')}</div>
    <p class="feel-line">${f.line || 'Pick trucks, wheels and a deck to see how it should feel.'}</p>`;
};

const mathHtml = (b) => {
  const s = stats(b, state.ride), m = s.math;
  if (!m) return '<p>Pick a battery and the working shows up here.</p>';
  const row = (what, v) => `<div><dt>${what}</dt><dd>${v}</dd></div>`;
  return `<dl>
    ${row(`${m.wh}Wh pack, using 90% so the cells last`, `${Math.round(m.usable)}Wh`)}
    ${row({ street: 'Smooth urethane on pavement', rough: 'Big soft wheels on rough pavement', dirt: 'Air tires, on or off road' }[m.terrain], `${m.base}Wh a mile`)}
    ${row(`You plus the board, ${Math.round(m.total)} lb`, `×${m.load.toFixed(2)}`)}
    ${row(`Pace: ${PACES[state.ride.pace].name.toLowerCase()}`, `×${m.style}`)}
    ${m.fwd > 1 ? row('Four motors to spin', `×${m.fwd}`) : ''}
    ${row(`${Math.round(m.usable)} ÷ ${m.perMile.toFixed(1)}Wh a mile`, `${s.range.toFixed(1)} miles`)}</dl>
    <p>Cold days, headwinds, hills and stop signs all take a bite out of this.</p>`;
};

const issueList = (issues) => issues.map((i) => `<li class="${i.level}"><b>${i.title}</b><p>${i.why}</p>
  <div class="fixes">${i.slots.map((s) => `<button type="button" data-act="slot" data-slot="${s}">Change ${SLOTS.find((x) => x.id === s).label.toLowerCase()}</button>`).join('')}</div></li>`).join('');

/* ---------- the board, flat or in 3D ---------- */

let viewer;                                  // made once, on first use
function getViewer() {
  if (viewer === undefined) {
    try { viewer = createViewer(); } catch (e) { console.warn('3D view unavailable:', e); viewer = null; }
  }
  return viewer;
}
function paintBoard(box, b, view, options) {
  const v = view === 'spin' ? getViewer() : null;
  if (!v) { box.innerHTML = drawBoard(b, options); return; }
  if (v.el.parentNode !== box) box.replaceChildren(v.el);
  v.show(b);
}

/* ---------- home ---------- */

function home() {
  const r = state.ride;
  const opt = (name, options, label) => {
    if (name === 'rider' && !options.some(([v]) => v === r.rider)) options = [...options, [r.rider, `${r.rider} lb`]].sort((a, b) => a[0] - b[0]);
    return `<select name="${name}" aria-label="${label}">${options.map(([v, t]) => `<option value="${v}"${String(r[name]) === String(v) ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
  };
  app.innerHTML = `
  <section class="hero grit">
    <div class="wrap">
      <h1>Build an electric longboard that actually fits together.</h1>
      <form id="ride" class="madlib">
        <p>I weigh ${opt('rider', [[120, '120 lb'], [145, '145 lb'], [175, '175 lb'], [200, '200 lb'], [230, '230 lb'], [260, '260 lb']], 'Weight')}
        and ride ${opt('terrain', [['street', 'smooth streets'], ['rough', 'rough pavement'], ['dirt', 'dirt and grass']], 'Terrain')}.
        I want ${opt('miles', [[8, '8 miles'], [15, '15 miles'], [20, '20 miles'], [25, '25 miles'], [35, '35 miles']], 'Range')} on a charge,
        my hills are ${opt('hills', [['flat', 'basically flat'], ['some', 'nothing crazy'], ['steep', 'seriously steep']], 'Hills')},
        and I've got ${opt('budget', [[1000, 'about $1,000'], [1250, 'about $1,250'], [1500, 'about $1,500'], [2000, 'about $2,000'], [3000, 'about $3,000']], 'Budget')}.</p>
        <div class="row"><button class="go">Build my board</button><button type="button" class="plain" data-act="blank">Pick every part myself</button></div>
      </form>
    </div>
    <div class="hero-board" aria-hidden="true">${drawBoard(STARTERS[3].build)}</div>
  </section>
  <section class="wrap starters">
    <h2>Or start from one of ours</h2>
    <p class="lede">Complete boards. Take one as is, or swap parts until it's yours.</p>
    <div class="cards">${STARTERS.map((s) => {
      const st = stats(s.build, r);
      return `<button type="button" class="starter" data-act="starter" data-id="${s.id}" style="--urethane:${s.build.wheels.color}">
        ${drawBoard(s.build, { label: s.name })}
        <span class="starter-text"><b>${s.name}</b><span>${s.line}</span>
        <span class="mini">${Math.round(st.speed)} mph, ${Math.round(st.range)} miles, ${money(Math.round(totals(s.build).parts))} in parts</span></span>
      </button>`;
    }).join('')}</div>
  </section>
  <section class="wrap ways">
    <h2>Two ways to get it</h2>
    <div><h3>Ship me the parts</h3><p>Everything lands at your door, down to the thread locker, with a build sheet written for your exact board.</p></div>
    <div><h3>Build it for me</h3><p>The parts come to our bench. We assemble it, set up the ESC, test ride it and ship you a finished board.</p></div>
  </section>`;
}

/* ---------- builder ---------- */

function builder() {
  // The rider controls sit outside the repainted areas, so typing in them is never interrupted.
  app.innerHTML = `
  <section class="stage grit">
    <div class="wrap">
      <p class="note" id="note" hidden></p>
      <div class="views" role="group" aria-label="View">
        <button type="button" data-act="view" data-view="flat">Underside</button><button type="button" data-act="view" data-view="spin">Spin it</button>
      </div>
      <div id="view" class="view"></div>
      <div class="dash">
        <div><div id="stats"></div>
          <div class="rider"><label>Rider <input aria-label="Rider weight in pounds" type="number" id="rider" inputmode="numeric" min="80" max="350" value="${state.ride.rider}"> lb</label>
          <label>Pace <select id="pace">${Object.entries(PACES).map(([k, p]) => `<option value="${k}"${k === state.ride.pace ? ' selected' : ''}>${p.name}</option>`).join('')}</select></label></div>
          <details class="math"><summary>How we worked out the range</summary><div id="math"></div></details></div>
        <div id="feel"></div>
      </div>
    </div>
  </section>
  <div class="wrap bench">
    <nav id="slots" aria-label="Parts"></nav>
    <section id="options"></section>
    <aside id="side" aria-label="Fit check and total"></aside>
  </div>
  <div class="bar" id="bar"></div>`;
  paintBuilder();
}

const upgradeText = ({ kind, d }) => {
  const n = (v, unit) => `${Math.round(v)} ${unit}${Math.round(v) === 1 ? '' : 's'}`;
  if (kind === 'range') return `${money(Math.round(d.price))} more gets you ${n(d.range, 'more mile')}`;
  if (kind === 'grade') return `${money(Math.round(d.price))} more climbs hills ${Math.round(d.grade)} points steeper`;
  const lose = [d.range < -0.5 && n(-d.range, 'mile'), d.speed < -0.5 && `${Math.round(-d.speed)} mph`, d.grade < -0.5 && `${Math.round(-d.grade)}% of hill`].filter(Boolean);
  return `Save ${money(Math.round(-d.price))} ${lose.length ? `and give up about ${lose.join(' and ')}` : 'and lose nothing you would feel'}`;
};

function partRow(p, slot) {
  const b = state.build, cur = b[slot.id];
  const on = slot.many ? !!cur?.some((g) => g.id === p.id) : cur?.id === p.id;
  const owned = on && cur.owned, no = whyNot(b, p);
  const twice = is4wd(b) && ['motors', 'drive', 'esc'].includes(slot.id);
  const best = slot.id === 'bushings' && !b.trucks?.mtb && bushingFor(state.ride.rider).id === p.id;
  return `<li class="part${on ? ' on' : ''}${no ? ' no' : ''}"${p.color ? ` style="--chip:${p.color}"` : ''}>
    <button type="button" data-act="pick" data-id="${p.id}" data-key="pick-${p.id}" aria-pressed="${on}">
      <span class="who">${p.brand === 'Shop spec' ? 'Any brand' : p.brand}</span>
      <b>${p.name}</b>
      <span class="blurb">${p.blurb}</span>
      <span class="specs">${plate(p)}${best ? `<span class="best">Best match for ${state.ride.rider} lb</span>` : ''}</span>
      ${no ? `<span class="why"><strong>${no.title}.</strong> ${no.why}</span>` : ''}
      <span class="price">${owned ? '$0<small>you own it</small>' : `${money(p.price * (twice ? 2 : 1))}${twice ? '<small>for two sets</small>' : p.src === 'estimate' && p.price ? '<small>estimate</small>' : ''}`}</span>
      <span class="tick">${on ? 'On your board' : no ? 'Use anyway' : 'Add'}</span>
    </button>
    <div class="under">${slot.many || !p.price ? '' : `<button type="button" data-act="own" data-id="${p.id}" data-key="own-${p.id}" aria-pressed="${!!owned}">${owned ? "I need to buy it after all" : 'I already own this'}</button>`}
    ${p.url ? `<a href="${p.url}" target="_blank" rel="noopener">Store page</a>` : ''}</div>
  </li>`;
}

function ownForm(slot) {
  const form = OWN_FORMS[slot.id], mine = state.build[slot.id]?.custom;
  if (!form) return '';
  const word = { deck: 'a deck', trucks: 'trucks', wheels: 'wheels', battery: 'a battery' }[slot.id];
  return `<details class="mine" id="mine"${state.ownOpen || mine ? ' open' : ''}><summary>${mine ? `Your own ${word.replace('a ', '')}, on this board` : `Using ${word} we don't list?`}</summary>
    <form id="own" data-slot="${slot.id}"><p>Measure it and we'll check it like any other part. It costs $0 here.</p>
      <div class="fields">${form.map((f) => `<label>${f.label}${f.options
        ? `<select name="${f.id}">${Object.entries(f.options).map(([v, t]) => `<option value="${v}"${mine?.[f.id] === v ? ' selected' : ''}>${t}</option>`).join('')}</select>`
        : `<input name="${f.id}" type="number" step="0.1" required min="${f.min}" max="${f.max}" value="${mine?.[f.id] ?? f.value}">`}</label>`).join('')}</div>
      <div class="row"><button class="go">${mine ? 'Update it' : 'Use mine'}</button>${mine ? `<button type="button" class="plain" data-act="drop" data-slot="${slot.id}">Take it off</button>` : ''}</div>
    </form></details>`;
}

function optionsHtml(slot) {
  const b = state.build;
  const head = (extra = '') => `<header><div><h1>${slot.label}</h1><p>${slot.hint}</p></div>${extra}</header>`;
  if (slot.id === 'drive' && b.motors?.integrated && !b.drive) {
    return `${head()}<p class="skip">Your ${b.motors.kind === 'hub' ? 'hub' : 'direct drive'} motors turn the wheels themselves, so there's nothing to pick here.</p>`;
  }
  const parts = inSlot(slot.id);
  const rows = parts.map((p) => ({ p, no: whyNot(b, p), on: b[slot.id]?.id === p.id }));
  const hidden = rows.filter((r) => r.no && !r.on).length;
  const shown = rows.filter((r) => !state.fitsOnly || !r.no || r.on);
  if (!slot.many && slot.id !== 'bushings') shown.sort((x, y) => (!!x.no) - (!!y.no) || x.p.price - y.p.price);
  const four = slot.id !== 'motors' ? '' : `<label class="four"><input type="checkbox" data-act="four" data-key="four"${is4wd(b) ? ' checked' : ''}><span><b>Four-wheel drive</b>Motors on both trucks. Twice the pull, better braking, and you buy two of the motors, drive and ESC.</span></label>`;
  return `${head(hidden ? `<label class="toggle"><input type="checkbox" data-act="fits" data-key="fits"${state.fitsOnly ? ' checked' : ''}> Hide the ${hidden} that won't fit</label>` : '')}
    ${four}${slot.id === 'bushings' && b.trucks?.mtb ? '<p class="skip">Your mountain trucks steer on springs, so you can skip bushings.</p>' : ''}${ownForm(slot)}
    <ul class="parts">${shown.map(({ p }) => partRow(p, slot)).join('') || '<li class="none">Nothing here fits the rest of your board. Untick the box to see why.</li>'}</ul>`;
}

function paintBuilder() {
  const b = state.build, ride = state.ride;
  const issues = check(b, ride.rider);
  const errors = issues.filter((i) => i.level === 'error');
  const badSlots = new Set(errors.flatMap((e) => e.slots));
  const slot = SLOTS.find((s) => s.id === state.slot);
  const t = totals(b), left = missing(b), empty = isEmpty(b);

  $('#note').hidden = !state.notes.length;
  $('#note').textContent = state.notes.join(' ');
  const view = state.view === 'spin' && getViewer() ? 'spin' : 'flat';
  for (const el of document.querySelectorAll('[data-view]')) el.setAttribute('aria-pressed', el.dataset.view === view);
  paintBoard($('#view'), b, view, { interactive: true, active: state.slot });
  $('#stats').innerHTML = statStrip(b);
  $('#feel').innerHTML = feelHtml(b);
  $('#math').innerHTML = mathHtml(b);

  $('#slots').innerHTML = SLOTS.map((s) => {
    const p = s.many ? null : b[s.id], n = s.many ? b[s.id]?.length || 0 : 0;
    const skip = !p && s.id === 'drive' && b.motors?.integrated;
    const text = p ? title(p) : n ? b[s.id].map((g) => g.name).join(', ') : skip ? 'Not needed' : s.optional ? 'Optional' : 'Not picked';
    const cost = p?.owned ? 'Yours' : p ? money(slotPrice(b, s.id)) : n ? money(b[s.id].reduce((a, g) => a + g.price, 0)) : '';
    return `<button type="button" data-act="slot" data-slot="${s.id}" data-key="slot-${s.id}" class="slot${p || n ? ' has' : ''}${badSlots.has(s.id) && p ? ' bad' : ''}"${s.id === state.slot ? ' aria-current="true"' : ''}>
      <span>${s.label}</span><b>${text}</b><i>${cost}</i></button>`;
  }).join('');

  $('#options').innerHTML = optionsHtml(slot);

  const small = smallParts(b), ups = upgrades(b, ride);
  $('#side').innerHTML = `
    <h2>Fit check</h2>
    ${empty ? '<p class="quiet">Pick a part and we start checking it against everything else.</p>'
      : issues.length ? `<ul class="issues">${issueList(issues)}</ul>`
      : `<p class="good">${left.length ? 'Everything so far fits together.' : 'Everything fits. This is a real, rideable board.'}</p>`}
    ${ups.length ? `<h2>Worth a look</h2><ul class="ups">${ups.map((u) => `<li><b>${upgradeText(u)}</b><button type="button" data-act="swap" data-id="${u.part.id}">Swap in the ${title(u.part)}</button></li>`).join('')}</ul>` : ''}
    <h2>Total</h2>
    <dl class="sum"><div><dt>Main parts</dt><dd>${money(t.main)}</dd></div>
      <div><dt>Small parts we added</dt><dd>${money(t.small)}</dd></div>
      <div class="big"><dt>Parts</dt><dd>${money(t.parts)}</dd></div></dl>
    ${small.length ? `<details${store.get('smallOpen', false) ? ' open' : ''} id="small"><summary>What small parts?</summary><ul>${small.map((s) => `<li><span>${s.name}<em>${s.why}</em></span><b>${money(s.price)}</b></li>`).join('')}</ul></details>` : ''}
    ${ctaHtml(b, left, errors)}
    ${!empty && left.length && !errors.length ? '<button type="button" class="second" data-act="finish" data-key="finish">Finish it for me</button>' : ''}
    <div class="row"><button type="button" class="plain" data-act="share" data-key="share">Copy link</button>
    ${empty ? '' : '<a class="plain" href="#/garage">Save it</a>'}
    <button type="button" class="plain" data-act="clear" data-key="clear">Start over</button></div>`;

  const need = needed(b).length;
  $('#bar').innerHTML = `<span><b>${money(t.parts)}</b> ${errors.length ? `<em class="bad">${errors.length} won't fit</em>` : `<em>${need - left.length} of ${need} parts</em>`}</span>${ctaHtml(b, left, errors, 'bar')}`;
}

function ctaHtml(b, left, errors, where = 'side') {
  if (errors.length) return `<button type="button" class="go" data-act="slot" data-slot="${errors[0].slots.at(-1)}" data-key="cta-${where}">Fix ${errors.length === 1 ? 'the problem' : errors.length + ' problems'}</button>`;
  if (left.length) return `<button type="button" class="go" data-act="slot" data-slot="${left[0].id}" data-key="cta-${where}">${isEmpty(b) ? 'Start with a deck' : `Next: ${left[0].label.toLowerCase()}`}</button>`;
  return `<a class="go" href="#/checkout" data-key="cta-${where}">Go to checkout</a>`;
}

/* ---------- checkout ---------- */

function receipt(b) {
  const t = totals(b, state.mode);
  const line = (label, name, price) => `<li><span><em>${label}</em>${name}</span><b>${price}</b></li>`;
  return `<ul class="receipt">${SLOTS.filter((s) => !s.many && b[s.id]).map((s) => {
    const two = is4wd(b) && slotPrice(b, s.id) > b[s.id].price;
    return line(s.label, title(b[s.id]) + (two ? ', two sets' : ''), b[s.id].owned ? 'You own it' : money(slotPrice(b, s.id)));
  }).join('')}
    ${(b.gear || []).map((g) => line('Gear', title(g), money(g.price))).join('')}
    ${smallParts(b).map((s) => `<li class="sm"><span>${s.name}</span><b>${money(s.price)}</b></li>`).join('')}</ul>
    <dl class="sum"><div><dt>Parts</dt><dd>${money(t.parts)}</dd></div>
    ${t.build ? `<div><dt>Build, setup and test ride</dt><dd>${money(t.build)}</dd></div>` : ''}
    <div><dt>Shipping</dt><dd>${money(t.ship)}</dd></div>
    <div class="big"><dt>Total</dt><dd id="grand">${money(t.total)}</dd></div></dl>`;
}

function notReady() {
  const n = missing(state.build).length;
  app.innerHTML = `<section class="wrap empty"><h1>Your board isn't finished yet</h1>
    <p>${n ? `${n} ${n === 1 ? 'part is' : 'parts are'} still missing.` : "Some parts don't fit together."} Sort that out and come back.</p>
    <a class="go" href="#/build">Back to the build</a></section>`;
}

const ownsAny = (b) => SLOTS.some((s) => b[s.id]?.owned);

function checkout() {
  const b = state.build;
  if (!isReady(b)) return notReady();
  const way = (id, name, text, price) => `<label class="way"><input type="radio" name="mode" value="${id}"${state.mode === id ? ' checked' : ''}><span><b>${name}</b>${text}</span><i>${price}</i></label>`;
  app.innerHTML = `
  <section class="stage grit slim"><div class="wrap"><h1>Here's your board</h1><div id="view" class="view"></div>${statStrip(b)}<p class="feel-line">${feel(b, state.ride.rider).line}</p></div></section>
  <form class="wrap pay" id="order" autocomplete="off" novalidate>
    <div>
      <fieldset><legend>How do you want it?</legend>
        ${way('parts', 'Ship me the parts', 'You build it. Comes with a build sheet for this exact board.', 'Included')}
        ${way('built', 'Build it for me', `We assemble, set up and test ride it, then ship it finished.${ownsAny(b) ? ' You would send us the parts you already own.' : ''}`, '+' + money(FEES.buildFee))}
      </fieldset>
      <fieldset><legend>Where's it going?</legend>
        <div class="fields"><label class="wide">Name<input name="n"></label><label class="wide">Street<input name="s"></label>
        <label>City<input name="c"></label><label>State<input name="st"></label><label>ZIP<input name="z" inputmode="numeric"></label></div>
      </fieldset>
      <fieldset><legend>Payment</legend><p class="demo">We're not taking orders yet, so there's nothing to pay. Placing this order charges nothing, and nothing you type leaves this page.</p></fieldset>
    </div>
    <aside><h2>Your build</h2><div id="receipt">${receipt(b)}</div>
      <button class="go">Place demo order</button>
      <a class="plain" href="#/build">Change something</a></aside>
  </form>`;
  paintBoard($('#view'), b, 'spin');
}

function done() {
  const b = state.build;
  if (!isReady(b)) return notReady();
  const built = state.mode === 'built';
  app.innerHTML = `
  <section class="stage grit slim"><div class="wrap"><h1>${built ? "That's one for the bench." : "That's a board."}</h1>
    <p class="note">This was a demo, so no order was placed and nothing was charged. Total would have been ${money(totals(b, state.mode).total)}.</p><div id="view" class="view"></div></div></section>
  <section class="wrap empty"><p>${built ? 'When we launch, this is where you would follow your build from parts to test ride.' : 'Here is how you would put it together.'}</p>
    <div class="row"><a class="go" href="#/sheet">See the build sheet</a><a class="plain" href="#/garage">Save it to your garage</a><a class="plain" href="#/">Build another</a></div></section>`;
  paintBoard($('#view'), b, 'spin');
}

/* ---------- build sheet ---------- */

function steps(b) {
  const type = b.motors.kind || b.drive.type, air = b.wheels.core === 'at', four = is4wd(b);
  const motors = b.motors.name.replace(' pair', ''), truck = four ? 'both trucks' : 'the back truck', has = (id) => b.gear?.some((g) => g.id === id);
  const mount = {
    hub: [['Fit the hub truck', 'The kit comes with its own back truck. Keep your other one for the front, and check the sleeves are tight on the motors.']],
    direct: [['Swap in the direct drive', `Pull the hanger off ${truck} and fit the ${motors} assembly in its place. Threadlocker on every metal-to-metal bolt.`]],
  }[type] || [
    ['Mount the motors', `Bolt the ${motors} motors to the ${b.drive.name} mounts. Use threadlocker on every metal-to-metal bolt.`],
    [`Fit the drive to ${truck}`, `Slide the mounts onto the ${b.trucks.custom ? '' : b.trucks.brand + ' '}hanger${four ? 's' : ''} and leave the clamps loose enough to rotate.${type === 'gear' ? ' Pack the gears with grease before closing them up.' : ''}`],
  ];
  const wheels = { hub: 'Only the front pair needs fitting. The back wheels are the motors.', direct: 'Press the drive wheels onto the motor adapters until they sit flush.', gear: 'Seat the drive wheels on the gear output.', belt: 'Push the pulleys fully into the drive wheels, then loop the belts on.' }[type];
  const facing = b.motors.kind ? '' : motorsAtTail(b) ? `, facing ${four ? 'away from the middle' : 'the tail'} so they clear the enclosure` : ', facing the middle';
  return [
    b.deck.grip ? null : ['Grip the deck', 'Lay the grip in one pull, press out bubbles and file the edge before you trim.'],
    b.bushings?.price && !b.trucks.mtb ? ['Swap the bushings', `Undo the kingpin nuts, fit the ${title(b.bushings)}${b.bushings.style === 'cone' ? ' with the barrel by the deck' : ''}, and tighten only until the washers stop spinning.`] : null,
    ['Press the bearings', 'Bearing, spacer, bearing in every wheel. They should spin freely once the axle nut is snug.'],
    ...mount,
    ['Put the wheels on', `${air ? 'Inflate to the pressure printed on the tire. ' : ''}${wheels}`],
    type === 'belt' ? ['Set belt tension', 'Tighten until the belt gives about 5mm when pressed in the middle, then lock the mounts.'] : null,
    ['Bolt trucks to the deck', `Set a ${b.deck.wbMax}mm wheelbase.${smallParts(b).some((s) => s.id === 'risers') ? ' Put the risers under the baseplates.' : ''} Motors go on ${truck}${facing}.${has('footstop') ? ' The footstop shares the front truck bolts.' : ''}`],
    ['Dry fit the enclosure', `Lay the ${b.battery.name} and ${four ? 'both ' : ''}${b.esc.name} inside, check nothing presses on the cells, then mark your holes.`],
    ['Wire it, battery last', `Motor phases and sensors to the ESC, receiver to the ESC, loop key in the positive lead.${four ? ' Link the two ESCs with the CAN cable and split the battery lead with the Y-harness.' : ''} Check polarity with a meter before the pack goes in.`],
    b.esc.eco === 'vesc'
      ? ['Set up the ESC', `Run motor detection in VESC Tool with the wheels off the ground. Set ${b.battery.s}S cutoffs and keep total battery current under ${b.battery.amps}A${four ? ' across both ESCs' : ''}.`]
      : ['Pair the remote', 'Hobbywing needs no tuning. Pair the remote and check every motor turns the same way.'],
    has('lights') || has('taillights') ? ['Add the lights', 'Their mounts go under the truck bolts. Charge them before the first night ride.'] : null,
    ['Seal it and test it', 'Gasket on, screws in. Test brakes at walking pace, then recheck every bolt after your first five miles.'],
  ].filter(Boolean);
}

function sheet() {
  const b = state.build;
  if (!isReady(b)) return notReady();
  app.innerHTML = `<article class="wrap sheet"><header><h1>Build sheet</h1><button type="button" class="plain" data-act="print">Print it</button></header>
    ${drawBoard(b)}
    <h2>On the bench</h2><p>Skate tool, metric hex keys, bearing press, multimeter, soldering iron, heat gun, blue threadlocker, eye protection.</p>
    <p class="warnbox"><b>Lithium packs bite.</b> Take off rings, cover bare terminals, never puncture or open the pack, and don't leave the first charge unattended.</p>
    <h2>Steps</h2><ol>${steps(b).map(([t, d]) => `<li><b>${t}</b><p>${d}</p></li>`).join('')}</ol>
    <a class="plain" href="#/build">Back to the build</a></article>`;
}

/* ---------- garage and gallery ---------- */

const buildCard = (name, b, foot, extra = '') => `<li style="--urethane:${b.wheels?.color || '#ff7a1a'}">
    <div class="pic">${extra}${drawBoard(b, { label: 'Drawing of ' + esc(name) })}</div>
    <div class="info"><h2>${esc(name)}</h2>${statStrip(b)}<p>${feel(b, state.ride.rider).line}</p>${foot}</div></li>`;

function garagePage() {
  const saved = garage(), b = state.build;
  app.innerHTML = `<section class="wrap shelf"><h1>Your garage</h1>
    <p class="lede">Saved on this device only. Numbers are for a ${state.ride.rider} lb rider, so you can compare boards fairly.</p>
    ${isEmpty(b) ? '' : `<form id="stash" class="stash"><label>Name the board you're working on<input name="name" maxlength="40" required placeholder="${esc(b.deck ? b.deck.name + ' build' : 'Project board')}" data-key="stash"></label><button class="go">Save it</button></form>`}
    ${saved.length ? `<ul class="boards">${saved.map((g) => { const gb = decode(g.code); return buildCard(g.name, gb, `<p class="cost">${money(totals(gb).parts)} in parts${isReady(gb) ? '' : ', not finished'}</p><div class="row"><button type="button" class="plain" data-act="open" data-code="${esc(g.code)}">Work on it</button><button type="button" class="plain" data-act="scrap" data-id="${esc(g.id)}">Delete</button></div>`); }).join('')}</ul>`
      : `<p class="quiet">Nothing parked here yet.${isEmpty(b) ? ' <a href="#/build">Start a build</a> and save it.' : ''}</p>`}</section>`;
}

let posts;                                   // kept for the visit so we don't ask GitHub twice
async function galleryPage() {
  const ready = isReady(state.build);
  app.innerHTML = `<section class="wrap shelf"><h1>Boards people really built</h1>
    <p class="lede">Real boards with real miles on them, posted by the people who ride them.</p>
    <div class="post">${ready ? `<a class="go" href="${esc(postUrl(shareUrl(state.build)))}" target="_blank" rel="noopener">Post my board</a><p>Opens GitHub with your current build filled in. You need a free GitHub account, your post is public, and it shows up here once we've checked it.</p>`
      : '<a class="go" href="#/build">Put your board together</a><p>Enter the parts on your real board, then come back here to post it.</p>'}</div>
    <div id="posts" aria-live="polite"><p class="quiet">Loading boards…</p></div></section>`;
  let html;
  try {
    posts ??= await loadPosts();
    html = posts.length ? `<ul class="boards">${posts.map((p) => buildCard(p.name, p.build, `${p.notes ? `<blockquote>${esc(p.notes)}</blockquote>` : ''}<p class="cost">Built by ${esc(p.by)}${p.miles ? `, ${p.miles.toLocaleString('en-US')} miles on it` : ''}</p><div class="row"><button type="button" class="plain" data-act="open" data-code="${esc(p.code)}">Start from this build</button></div>`, p.photo ? `<img src="${esc(p.photo)}" alt="Photo of ${esc(p.name)}" loading="lazy">` : '')).join('')}</ul>`
      : '<p class="quiet">Nobody has posted one yet. Yours could be the first.</p>';
  } catch { html = `<p class="quiet">Couldn't reach GitHub to load the boards. Try again in a few minutes.</p>`; }
  const box = $('#posts');
  if (!box) return;                          // they left while it loaded
  box.innerHTML = html;
  for (const img of box.querySelectorAll('img')) img.addEventListener('error', () => img.remove());
}

/* ---------- actions ---------- */

function setBuild(b, notes = [], slot = 'deck') {
  state.build = { ...b, ...(b.gear && { gear: [...b.gear] }) };
  state.notes = notes;
  state.slot = slot;
  state.fitsOnly = false;
  state.ownOpen = false;
  save();
  if (location.hash === '#/build') route(); else location.hash = '#/build';
}

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove('show'), 2600);
}

// Repaint without losing keyboard focus.
function repaint() {
  const key = document.activeElement?.dataset?.key;
  save();
  paintBuilder();
  if (key) $(`[data-key="${key}"]`)?.focus({ preventScroll: true });
}

function put(part) {
  const b = state.build;
  b[part.slot] = part;
  if (part.integrated && b.drive) { delete b.drive; toast("Took the drive off. These motors don't need one."); }
  state.notes = [];
  repaint();
}

const actions = {
  slot(el) {
    if (state.slot !== el.dataset.slot) state.ownOpen = false;
    state.slot = el.dataset.slot;
    if (!$('#options')) return;
    const fromElsewhere = !el.closest('#slots');
    repaint();
    if (fromElsewhere || innerWidth < 900) $('#options').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  },
  pick(el) {
    const p = byId.get(el.dataset.id), b = state.build;
    if (p.slot === 'gear') {
      const rest = (b.gear || []).filter((g) => g.id !== p.id);
      b.gear = rest.length === (b.gear || []).length ? [...rest, p] : rest;
      if (!b.gear.length) delete b.gear;
      return repaint();
    }
    if (b[p.slot]?.id !== p.id) return put(p);
    delete b[p.slot];
    state.notes = [];
    repaint();
  },
  own(el) {
    const p = byId.get(el.dataset.id), cur = state.build[p.slot];
    put(cur?.id === p.id && cur.owned ? buy(cur) : own(p));
  },
  drop(el) { delete state.build[el.dataset.slot]; state.ownOpen = false; repaint(); },
  swap(el) { const p = byId.get(el.dataset.id); put(p); toast(`Swapped in the ${title(p)}.`); },
  fits() { state.fitsOnly = !state.fitsOnly; repaint(); },
  four() { if (is4wd(state.build)) delete state.build.layout; else state.build.layout = byId.get('4wd'); repaint(); },
  view(el) {
    if (el.dataset.view === 'spin' && !getViewer()) return toast("This browser can't show 3D, so here's the drawing.");
    state.view = el.dataset.view; store.set('view', state.view); repaint();
  },
  finish() {
    const s = suggest(state.ride, state.build);
    if (!s) return toast("We don't have parts that finish this one. Try changing something you've picked.");
    setBuild(s.build, ['We kept what you picked and filled in the rest.', ...s.notes], state.slot);
  },
  blank() { setBuild({}); },
  starter(el) { setBuild(STARTERS.find((s) => s.id === el.dataset.id).build); },
  open(el) { setBuild(decode(el.dataset.code)); },
  scrap(el) {
    const g = garage().find((x) => String(x.id) === el.dataset.id);
    if (!g || !confirm(`Delete ${g.name} from your garage?`)) return;
    store.set('garage', garage().filter((x) => x !== g && String(x.id) !== el.dataset.id));
    garagePage();
  },
  clear() {
    if (isEmpty(state.build) && !state.build.layout) return;
    setBuild({});
    toast('Cleared. Fresh start.');
  },
  async share() {
    const url = shareUrl(state.build);
    try { await navigator.clipboard.writeText(url); toast('Link copied. Anyone who opens it sees this build.'); }
    catch { prompt('Copy this link', url); }
  },
  print() { window.print(); },
};

document.addEventListener('click', (e) => {
  const svgPart = e.target.closest('.board [data-slot]');
  const el = e.target.closest('[data-act]');
  if (el && el.type !== 'checkbox') actions[el.dataset.act]?.(el);
  else if (svgPart) actions.slot(svgPart);
});
document.addEventListener('input', (e) => {
  // Live, so nothing repaints when focus moves on: that would swallow the click that moved it.
  if (e.target.id === 'rider' && okWeight(e.target.valueAsNumber)) { state.ride.rider = Math.round(e.target.valueAsNumber); repaint(); }
});
document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.type === 'checkbox') actions[el.dataset.act]?.(el);
  if (el.id === 'rider') el.value = state.ride.rider;
  if (el.id === 'pace') { state.ride.pace = el.value; repaint(); }
  if (el.form?.id === 'ride') { state.ride[el.name] = /^\d+$/.test(el.value) ? +el.value : el.value; save(); }
  if (el.name === 'mode') { state.mode = el.value; save(); $('#receipt').innerHTML = receipt(state.build); }
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  if (e.target.id === 'ride') { const s = suggest(state.ride); setBuild(s.build, s.notes); }
  if (e.target.id === 'order') location.hash = '#/done';
  if (e.target.id === 'own') {
    const slot = e.target.dataset.slot, p = customPart(customId(slot, data));
    if (!p) return toast(slot === 'deck' ? 'The wheelbase has to be shorter than the deck.' : 'Check those numbers and try again.');
    put(p);
    toast('Yours is on the board.');
  }
  if (e.target.id === 'stash') {
    const name = data.name.trim();
    if (!name) return;
    const ok = store.set('garage', [{ id: Date.now().toString(36), name, code: encode(state.build) }, ...garage()].slice(0, 60));
    garagePage();
    toast(ok ? `${name} is in your garage.` : "This browser won't let us save. Use Copy link instead.");
  }
});
document.addEventListener('toggle', (e) => {
  if (e.target.id === 'small') store.set('smallOpen', e.target.open);
  if (e.target.id === 'mine') state.ownOpen = e.target.open;
}, true);

/* ---------- router ---------- */

const routes = { '': home, build: builder, checkout, done, sheet, garage: garagePage, gallery: galleryPage };
function route() {
  const [, page = '', arg] = location.hash.split('/');
  if (page === 'b') {
    let code = arg || '';
    try { code = decodeURIComponent(code); } catch { /* mangled link: use it as it came */ }
    const shared = decode(code);
    if (!isEmpty(shared)) state.build = shared;
    state.notes = [];
    state.slot = 'deck';
    history.replaceState(null, '', '#/build');
    return route();
  }
  (Object.hasOwn(routes, page) ? routes[page] : home)();
  for (const a of document.querySelectorAll('.top nav a')) a.toggleAttribute('aria-current', a.getAttribute('href') === '#/' + page);
  save();
  scrollTo(0, 0);
}
addEventListener('hashchange', route);
route();
$('#count').textContent = PARTS.length;
