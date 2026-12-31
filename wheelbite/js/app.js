import { SLOTS, PARTS, inSlot, byId, FEES } from './catalog.js';
import { check, whyNot, motorsAtTail, stats, smallParts, totals, missing, isReady, encode, decode, suggest } from './fit.js';
import { STARTERS } from './starters.js';
import { drawBoard } from './board.js';

const app = document.getElementById('app');
const $ = (sel, root = document) => root.querySelector(sel);
const money = (n) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('wheelbite.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('wheelbite.' + k, JSON.stringify(v)); } catch { /* private mode: just don't save */ } },
};

const DEFAULT_RIDE = { rider: 175, terrain: 'street', miles: 15, hills: 'some', budget: 1500 };
const state = {
  build: decode(store.get('build', '')),
  ride: { ...DEFAULT_RIDE, ...store.get('ride', {}) },
  mode: store.get('mode', 'parts') === 'built' ? 'built' : 'parts',
  slot: 'deck',
  fitsOnly: false,
  notes: [],
};

function save() {
  store.set('build', encode(state.build));
  store.set('ride', state.ride);
  store.set('mode', state.mode);
  document.documentElement.style.setProperty('--urethane', state.build.wheels?.color || '#ff7a1a');
  const n = Object.keys(state.build).length;
  const link = $('#nav-build');
  link.textContent = n ? `My build ${money(totals(state.build).parts)}` : 'Build';
}

/* ---------- shared bits ---------- */

const plate = (p) => {
  const specs = {
    deck: () => [`${p.length}mm long`, `${p.wbMax}mm wheelbase`, p.flex],
    trucks: () => [`${p.hanger}mm hanger`, `${p.angle}°`],
    wheels: () => [`${p.dia}mm`, p.duro, { kegel: 'Kegel core', abec: 'ABEC core', cloud: 'Cloud core', at: 'air hub' }[p.core]],
    motors: () => [`${p.kv}KV`, `${p.amps}A each`, `${p.can}mm cans`],
    drive: () => [p.type, p.teeth, `fits ${p.minWheel}mm+`],
    battery: () => [`${p.wh}Wh`, `${p.s}S`, `${p.length}mm long`],
    esc: () => [`${p.amps}A per motor`, `up to ${p.maxS}S`],
    enclosure: () => [`${p.length}mm long`, `${p.height}mm deep`, p.flex ? 'flexible' : 'rigid'],
    remote: () => [p.screen ? 'screen' : 'no screen', p.eco === 'vesc' ? 'VESC' : 'Hobbywing only'],
  }[p.slot]();
  return specs.map((s) => `<span>${s}</span>`).join('');
};

const statStrip = (b) => {
  const s = stats(b, state.ride.rider);
  const cell = (label, v, unit, title) => `<div title="${title}"><dt>${label}</dt><dd>${v == null ? '–' : Math.round(v)}<small>${v == null ? '' : unit}</small></dd></div>`;
  return `<dl class="stats">
    ${cell('Top speed', s.speed, 'mph', 'Estimated, on flat ground with a mostly full battery')}
    ${cell('Range', s.range, 'mi', 'Estimated for your weight at a relaxed pace')}
    ${cell('Hill grade', s.grade, '%', 'The steepest hill it should hold speed on')}
    ${cell('Weight', Object.keys(b).length ? s.weight : null, 'lb', 'All picked parts together')}
  </dl>`;
};

const issueList = (issues) => issues.map((i) => `<li class="${i.level}"><b>${i.title}</b><p>${i.why}</p>
  <div class="fixes">${i.slots.map((s) => `<button type="button" data-act="slot" data-slot="${s}">Change ${SLOTS.find((x) => x.id === s).label.toLowerCase()}</button>`).join('')}</div></li>`).join('');

/* ---------- home ---------- */

function home() {
  const r = state.ride;
  const opt = (name, options) => `<select name="${name}" aria-label="${name}">${options.map(([v, t]) => `<option value="${v}"${String(r[name]) === String(v) ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
  app.innerHTML = `
  <section class="hero grit">
    <div class="wrap">
      <h1>Build an electric longboard that actually fits together.</h1>
      <form id="ride" class="madlib">
        <p>I weigh ${opt('rider', [[120, '120 lb'], [145, '145 lb'], [175, '175 lb'], [200, '200 lb'], [230, '230 lb'], [260, '260 lb']])}
        and ride ${opt('terrain', [['street', 'smooth streets'], ['rough', 'rough pavement'], ['dirt', 'dirt and grass']])}.
        I want ${opt('miles', [[8, '8 miles'], [15, '15 miles'], [20, '20 miles'], [25, '25 miles'], [35, '35 miles']])} on a charge,
        my hills are ${opt('hills', [['flat', 'basically flat'], ['some', 'nothing crazy'], ['steep', 'seriously steep']])},
        and I've got ${opt('budget', [[1000, 'about $1,000'], [1250, 'about $1,250'], [1500, 'about $1,500'], [2000, 'about $2,000'], [3000, 'about $3,000']])}.</p>
        <div class="row"><button class="go">Build my board</button><button type="button" class="plain" data-act="blank">Pick every part myself</button></div>
      </form>
    </div>
    <div class="hero-board" aria-hidden="true">${drawBoard(STARTERS[3].build)}</div>
  </section>
  <section class="wrap starters">
    <h2>Or start from one of ours</h2>
    <p class="lede">Five complete boards. Take one as is, or swap parts until it's yours.</p>
    <div class="cards">${STARTERS.map((s) => {
      const st = stats(s.build, r.rider);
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
  app.innerHTML = `
  <section class="stage grit">
    <div class="wrap" id="stage"></div>
  </section>
  <div class="wrap bench">
    <nav id="slots" aria-label="Parts"></nav>
    <section id="options" aria-live="off"></section>
    <aside id="side" aria-label="Fit check and total"></aside>
  </div>
  <div class="bar" id="bar"></div>`;
  paintBuilder();
}

function paintBuilder() {
  const b = state.build;
  const issues = check(b);
  const errors = issues.filter((i) => i.level === 'error');
  const badSlots = new Set(errors.flatMap((e) => e.slots));
  const slot = SLOTS.find((s) => s.id === state.slot);
  const t = totals(b);
  const left = missing(b);

  $('#stage').innerHTML = `${state.notes.length ? `<p class="note">${state.notes.join(' ')}</p>` : ''}${drawBoard(b, { interactive: true, active: state.slot })}${statStrip(b)}`;

  $('#slots').innerHTML = SLOTS.map((s) => {
    const p = b[s.id];
    return `<button type="button" data-act="slot" data-slot="${s.id}" data-key="slot-${s.id}" class="slot${p ? ' has' : ''}${badSlots.has(s.id) && p ? ' bad' : ''}"${s.id === state.slot ? ' aria-current="true"' : ''}>
      <span>${s.label}</span><b>${p ? `${p.brand === 'Shop spec' ? '' : p.brand + ' '}${p.name}` : 'Not picked'}</b><i>${p ? money(p.price) : ''}</i></button>`;
  }).join('');

  const rows = inSlot(slot.id).map((p) => ({ p, no: whyNot(b, p), on: b[slot.id] === p }));
  const hidden = rows.filter((r) => r.no && !r.on).length;
  const shown = rows.filter((r) => !state.fitsOnly || !r.no || r.on).sort((x, y) => (!!x.no) - (!!y.no) || x.p.price - y.p.price);
  $('#options').innerHTML = `
    <header><div><h1>${slot.label}</h1><p>${slot.hint}</p></div>
      ${hidden ? `<label class="toggle"><input type="checkbox" data-act="fits" data-key="fits"${state.fitsOnly ? ' checked' : ''}> Hide the ${hidden} that won't fit</label>` : ''}</header>
    <ul class="parts">${shown.map(({ p, no, on }) => `
      <li class="part${on ? ' on' : ''}${no ? ' no' : ''}"${p.color ? ` style="--chip:${p.color}"` : ''}>
        <button type="button" data-act="pick" data-id="${p.id}" data-key="pick-${p.id}" aria-pressed="${on}">
          <span class="who">${p.brand === 'Shop spec' ? 'Any brand' : p.brand}</span>
          <b>${p.name}</b>
          <span class="blurb">${p.blurb}</span>
          <span class="specs">${plate(p)}</span>
          ${no ? `<span class="why"><strong>${no.title}.</strong> ${no.why}</span>` : ''}
          <span class="price">${money(p.price)}${p.src === 'estimate' ? '<small>estimate</small>' : ''}</span>
          <span class="tick">${on ? 'On your board' : no ? 'Use anyway' : 'Add'}</span>
        </button>
        ${p.url ? `<a href="${p.url}" target="_blank" rel="noopener">Store page</a>` : ''}
      </li>`).join('') || '<li class="none">Nothing here fits the rest of your board. Untick the box to see why.</li>'}</ul>`;

  const small = smallParts(b);
  $('#side').innerHTML = `
    <h2>Fit check</h2>
    ${!Object.keys(b).length ? '<p class="quiet">Pick a part and we start checking it against everything else.</p>'
      : issues.length ? `<ul class="issues">${issueList(issues)}</ul>`
      : `<p class="good">${left.length ? 'Everything so far fits together.' : 'Everything fits. This is a real, rideable board.'}</p>`}
    <h2>Total</h2>
    <dl class="sum"><div><dt>Main parts</dt><dd>${money(t.main)}</dd></div>
      <div><dt>Small parts we added</dt><dd>${money(t.small)}</dd></div>
      <div class="big"><dt>Parts</dt><dd>${money(t.parts)}</dd></div></dl>
    ${small.length ? `<details${store.get('smallOpen', false) ? ' open' : ''} id="small"><summary>What small parts?</summary><ul>${small.map((s) => `<li><span>${s.name}<em>${s.why}</em></span><b>${money(s.price)}</b></li>`).join('')}</ul></details>` : ''}
    ${ctaHtml(b, left, errors)}
    <div class="row"><button type="button" class="plain" data-act="share" data-key="share">Copy link</button>
    <button type="button" class="plain" data-act="clear" data-key="clear">Start over</button></div>`;

  $('#bar').innerHTML = `<span><b>${money(t.parts)}</b> ${errors.length ? `<em class="bad">${errors.length} won't fit</em>` : `<em>${SLOTS.length - left.length} of ${SLOTS.length} parts</em>`}</span>${ctaHtml(b, left, errors, 'bar')}`;
}

function ctaHtml(b, left, errors, where = 'side') {
  if (errors.length) return `<button type="button" class="go" data-act="slot" data-slot="${errors[0].slots[errors[0].slots.length - 1]}" data-key="cta-${where}">Fix ${errors.length === 1 ? 'the problem' : errors.length + ' problems'}</button>`;
  if (left.length) return `<button type="button" class="go" data-act="slot" data-slot="${left[0].id}" data-key="cta-${where}">${left.length === SLOTS.length ? 'Start with a deck' : `Next: ${left[0].label.toLowerCase()}`}</button>`;
  return `<a class="go" href="#/checkout" data-key="cta-${where}">Go to checkout</a>`;
}

/* ---------- checkout ---------- */

function receipt(b) {
  const t = totals(b, state.mode);
  return `<ul class="receipt">${SLOTS.map((s) => `<li><span><em>${s.label}</em>${b[s.id].brand === 'Shop spec' ? '' : b[s.id].brand + ' '}${b[s.id].name}</span><b>${money(b[s.id].price)}</b></li>`).join('')}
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

function checkout() {
  const b = state.build;
  if (!isReady(b)) return notReady();
  const way = (id, title, text, price) => `<label class="way"><input type="radio" name="mode" value="${id}"${state.mode === id ? ' checked' : ''}><span><b>${title}</b>${text}</span><i>${price}</i></label>`;
  app.innerHTML = `
  <section class="stage grit slim"><div class="wrap"><h1>Here's your board</h1>${drawBoard(b)}${statStrip(b)}</div></section>
  <form class="wrap pay" id="order" autocomplete="off" novalidate>
    <div>
      <fieldset><legend>How do you want it?</legend>
        ${way('parts', 'Ship me the parts', `You build it. Comes with a build sheet for this exact board.`, 'Included')}
        ${way('built', 'Build it for me', 'We assemble, set up and test ride it, then ship it finished.', '+' + money(FEES.buildFee))}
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
}

function done() {
  const b = state.build;
  if (!isReady(b)) return notReady();
  const built = state.mode === 'built';
  app.innerHTML = `
  <section class="stage grit slim"><div class="wrap"><h1>${built ? "That's one for the bench." : "That's a board."}</h1>
    <p class="note">This was a demo, so no order was placed and nothing was charged. Total would have been ${money(totals(b, state.mode).total)}.</p>${drawBoard(b)}</div></section>
  <section class="wrap empty"><p>${built ? 'When we launch, this is where you would follow your build from parts to test ride.' : 'Here is how you would put it together.'}</p>
    <div class="row"><a class="go" href="#/sheet">See the build sheet</a><a class="plain" href="#/">Build another</a></div></section>`;
}

/* ---------- build sheet ---------- */

function steps(b) {
  const gear = b.drive.type === 'gear', air = b.wheels.core === 'at';
  return [
    b.deck.grip ? null : ['Grip the deck', 'Lay the grip in one pull, press out bubbles and file the edge before you trim.'],
    ['Press the bearings', 'Bearing, spacer, bearing in every wheel. They should spin freely once the axle nut is snug.'],
    ['Mount the motors', `Bolt both ${b.motors.name.replace(' pair', '')} motors to the ${b.drive.name} mounts. Use threadlocker on every metal-to-metal bolt.`],
    ['Fit the drive to the back truck', `Slide the mounts onto the ${b.trucks.brand} hanger and leave the clamps loose enough to rotate.${gear ? ' Pack the gears with grease before closing them up.' : ''}`],
    ['Put the wheels on', `${air ? 'Inflate to the pressure printed on the tire. ' : ''}${gear ? 'Seat the drive wheels on the gear output.' : 'Push the pulleys fully into the drive wheels, then loop the belts on.'}`],
    gear ? null : ['Set belt tension', 'Tighten until the belt gives about 5mm when pressed in the middle, then lock the mounts.'],
    ['Bolt trucks to the deck', `Set a ${b.deck.wbMax}mm wheelbase.${smallParts(b).some((s) => s.id === 'risers') ? ' Put the risers under the baseplates.' : ''} Motors go on the back truck, ${motorsAtTail(b) ? 'facing the tail so they clear the enclosure' : 'facing the middle'}.`],
    ['Dry fit the enclosure', `Lay the ${b.battery.name} and ${b.esc.name} inside, check nothing presses on the cells, then mark your holes.`],
    ['Wire it, battery last', `Motor phases and sensors to the ESC, receiver to the ESC, loop key in the positive lead. Check polarity with a meter before the pack goes in.`],
    b.esc.eco === 'vesc'
      ? ['Set up the ESC', `Run motor detection in VESC Tool with the wheels off the ground. Set ${b.battery.s}S cutoffs and keep total battery current under ${b.battery.amps}A.`]
      : ['Pair the remote', 'Hobbywing needs no tuning. Pair the remote and check both motors turn the same way.'],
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

/* ---------- actions ---------- */

function setBuild(b, notes = [], slot = 'deck') {
  state.build = { ...b };
  state.notes = notes;
  state.slot = slot;
  state.fitsOnly = false;
  save();
  location.hash = '#/build';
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

const actions = {
  slot(el) {
    state.slot = el.dataset.slot;
    if (!$('#options')) return;
    const fromElsewhere = !el.closest('#slots');
    repaint();
    if (fromElsewhere || innerWidth < 900) $('#options').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  },
  pick(el) {
    const p = byId.get(el.dataset.id);
    if (state.build[p.slot] === p) delete state.build[p.slot];
    else state.build[p.slot] = p;
    state.notes = [];
    repaint();
  },
  fits() { state.fitsOnly = !state.fitsOnly; repaint(); },
  blank() { setBuild({}); },
  starter(el) { setBuild(STARTERS.find((s) => s.id === el.dataset.id).build); },
  clear() {
    const old = state.build;
    if (!Object.keys(old).length) return;
    state.build = {}; state.notes = []; state.slot = 'deck';
    repaint();
    toast('Cleared. Fresh start.');
  },
  async share() {
    const url = `${location.origin}${location.pathname}#/b/${encode(state.build)}`;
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
document.addEventListener('change', (e) => {
  if (e.target.dataset.act === 'fits') actions.fits();
  if (e.target.form?.id === 'ride') { state.ride[e.target.name] = /^\d+$/.test(e.target.value) ? +e.target.value : e.target.value; save(); }
  if (e.target.name === 'mode') { state.mode = e.target.value; save(); $('#receipt').innerHTML = receipt(state.build); }
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  if (e.target.id === 'ride') { const s = suggest(state.ride); setBuild(s.build, s.notes); }
  if (e.target.id === 'order') location.hash = '#/done';
});
document.addEventListener('toggle', (e) => { if (e.target.id === 'small') store.set('smallOpen', e.target.open); }, true);

/* ---------- router ---------- */

const routes = { '': home, build: builder, checkout, done, sheet };
function route() {
  const [, page = '', arg] = location.hash.split('/');
  if (page === 'b') {
    const shared = decode(decodeURIComponent(arg || ''));
    if (Object.keys(shared).length) state.build = shared;
    state.notes = [];
    state.slot = 'deck';
    save();
    history.replaceState(null, '', '#/build');
    return route();
  }
  (routes[page] || home)();
  save();
  scrollTo(0, 0);
}
addEventListener('hashchange', route);
route();
$('#count').textContent = PARTS.length;
