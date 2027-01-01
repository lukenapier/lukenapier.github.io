// The globe putting on a show: photos that rise off a place, the opening, and a film of every trip.
import { h } from '../universe.js';
import * as store from './store.js';
import { nameOf } from './text.js';
import { samplesFor } from './samples.js';

const keep = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch { /* then it just plays again */ } };

/* ---------- photos ---------- */

// What to show for a place: its own photos, or the stand-ins when it has none. own: [{ e, f }], an entry and one of its files.
export const shotsFor = (own, name, samples) => (own.length ? own : samples ? samplesFor(name) : []);
export const small = (s) => (s.sample ? Promise.resolve(s.src) : store.mediaUrl(s.f.thumb || s.f.file, 'image/jpeg'));
export const whole = (s) => (s.sample ? Promise.resolve(s.src) : store.mediaUrl(s.f.file, s.f.type));
export const altOf = (s) => (s.sample ? `Sample photo: ${s.title}` : nameOf(s.e));
export const sampleNote = (shots) => shots.some((s) => s.sample) && h('p', { class: 'small borrowed' }, 'Sample photos until you add your own');

// A handful of photos hanging in the air over one spot, held by threads of light.
export function floats(press, wake) {
  const el = h('div', { class: 'floats' }); let key = '', list = [], grow = 0, seen = 0;
  const seats = (n, big) => { const w = Math.min(innerWidth, 1500), u = big ? Math.min(w * 0.34, innerHeight * 0.36) : Math.min(w * 0.27, 158), fan = [[], [[0, -1.15]], [[-0.62, -0.95], [0.62, -1.15]], [[-1.12, -0.72], [0, -1.35], [1.12, -0.8]], [[-1.15, -0.5], [-0.58, -1.5], [0.58, -1.6], [1.18, -0.6]], [[-1.2, -0.35], [-0.78, -1.45], [0.28, -1.75], [1.18, -1.15], [1.24, -0.02]]][n]; return [u, fan]; };
  return {
    el, get on() { return list.length > 0; }, get shots() { return list.map((x) => x.shot); },
    set(id, shots, big = false) {
      if (id === key) return; key = id; for (const old of list) { old.box.classList.remove('in'); setTimeout(() => old.box.remove(), 500); }
      const pick = shots.slice(0, innerWidth < 720 ? 3 : 5); grow = 0; seen = 0;
      list = pick.map((shot, i) => {
        const im = h('img', { alt: altOf(shot), draggable: false }), box = h('button', { type: 'button', class: big ? 'float big' : 'float', onclick: () => press(shots, i) }, im), it = { shot, box, x: 0, y: 0, w: 0, ready: false, at: Math.random() * 9 };
        (big ? whole(shot) : small(shot)).then((u) => { im.onload = () => { it.ready = true; box.classList.add('in'); wake(); }; im.src = u; }, () => {}); el.append(box); return it;
      });
      this.big = big;
    },
    // Called on every frame with where the place is on the screen. rise: how far up they have come, 0 to 1.
    move(x, y, rise, dt, t) {
      grow += (rise - grow) * (dt ? 1 - Math.exp(-dt * 3.2) : 1); seen += dt; const [u, fan] = seats(list.length, this.big);
      list.forEach((it, i) => {
        const im = it.box.firstChild, ratio = (im.naturalWidth || 4) / (im.naturalHeight || 3), g = Math.max(0, Math.min(1, grow * 1.5 - i * 0.12)), e = g * g * (3 - 2 * g), w = u * Math.min(1, Math.max(0.68, ratio * 0.76)), ht = w / ratio, pad = 8;
        let px = x + fan[i][0] * u * e + Math.sin(t * 0.5 + it.at) * 5, py = y + fan[i][1] * u * 0.86 * e + Math.cos(t * 0.63 + it.at * 2) * 6; px = Math.max(w / 2 + pad, Math.min(innerWidth - w / 2 - pad, px)); py = Math.max(ht / 2 + pad, py);
        Object.assign(it, { x: px, y: py, w: w * e, h: ht * e }); it.box.style.width = `${w}px`; it.box.style.transform = `translate(${px - w / 2}px, ${py - ht / 2}px) rotate(${(Math.sin(t * 0.37 + it.at) * 1.6 + fan[i][0] * 2.2).toFixed(2)}deg) scale(${(0.15 + 0.85 * e).toFixed(3)})`; it.box.style.setProperty('--rise', e.toFixed(3));
      });
    },
    threads(g, x, y, color) {
      g.globalCompositeOperation = 'lighter'; for (const it of list) if (it.ready) { const f = g.createLinearGradient(x, y, it.x, it.y); f.addColorStop(0, color); f.addColorStop(1, color + '00'); g.strokeStyle = f; for (const [w, a] of [[5, 0.16], [1.4, 0.8]]) { g.lineWidth = w; g.globalAlpha = a; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (it.x - x) * 0.15, y + (it.y - y) * 0.6, it.x, it.y); g.stroke(); } } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    },
    hit: (x, y) => { for (let i = list.length - 1; i >= 0; i--) { const it = list[i]; if (it.ready && Math.abs(x - it.x) < it.w / 2 && Math.abs(y - it.y) < it.h / 2) return i; } return -1; },
  };
}

/* ---------- keeping time ---------- */

// A clock that can be paused, hurried along or stopped. Everything in a show waits on it.
const STOP = Symbol('stop');
function clock() {
  let left = 0, done = null, fail = null, last = performance.now(); const c = { paused: false, over: false };
  const id = setInterval(() => { const n = performance.now(), dt = Math.min(0.25, (n - last) / 1000); last = n; if (!done || c.paused) return; left -= dt; if (left <= 0) { const d = done; done = null; d(); } }, 40);
  c.wait = (s) => new Promise((ok, no) => { if (c.over) return no(STOP); left = s; done = ok; fail = no; });
  c.skip = () => { left = 0; c.paused = false; }; c.stop = () => { c.over = true; clearInterval(id); if (done) { done = null; fail(STOP); } };
  return c;
}
const run = (f) => f().catch((e) => { if (e !== STOP) console.error(e); });

/* ---------- the opening ---------- */

// Out of the dark, the world gathers out of stardust, and then every place lights up in the order you went. Once a day, and any press ends it.
export const fresh = () => keep('globe-opened') !== new Date().toDateString();
export function opening({ stage, story, go, fall, reveal, rest }) {
  const c = clock(), year = h('b', {}), name = h('span', {}), el = h('div', { class: 'reel open', role: 'status' }, h('p', { class: 'say2' }, year, name)); put('globe-opened', new Date().toDateString()); stage.append(el); document.body.classList.add('showing');
  let ended = false; const end = (early) => { if (ended) return; ended = true; c.stop(); removeEventListener('pointerdown', skip, true); removeEventListener('keydown', skip, true); document.body.classList.remove('showing'); el.classList.add('out'); setTimeout(() => el.remove(), 900); reveal(Infinity); rest(early); };
  const skip = (ev) => { if (ev.type === 'pointerdown' && ev.target.tagName === 'CANVAS') { ev.preventDefault(); ev.stopPropagation(); } end(true); }; addEventListener('pointerdown', skip, true); addEventListener('keydown', skip, true);
  const say = (y, t) => { year.textContent = y; name.textContent = t; };
  run(async () => {
    reveal(-1); fall(3.6); await c.wait(3.5); const each = Math.max(0.55, Math.min(1.9, 6 / story.length)); let n = 0, was = null;
    for (const t of story) {
      const y = +t.year; go(t.frame[0], t.frame[1], Math.max(1.1, Math.min(2.1, t.frame[2] * 0.5)), each * 0.85); el.classList.add('on'); name.textContent = '';
      if (was && y > was) { const steps = Math.min(y - was, 8); for (let i = 1; i <= steps; i++) { year.textContent = Math.round(was + (y - was) * i / steps); await c.wait(each * 0.3 / steps); } } was = y; say(t.year, t.name);
      for (let i = 0; i < 12; i++) { reveal(n + (i + 1) / 12 * t.stops.length); await c.wait(each * 0.6 / 12); } n += t.stops.length; await c.wait(each * 0.1);
    }
    say(`${n} ${n === 1 ? 'place' : 'places'}`, story.length === 1 ? 'one trip' : `${story.length} trips`); rest(); await c.wait(2); end();
  });
  return () => end(true);
}

/* ---------- the film ---------- */

// Plays every trip, in order, for as long as you let it. Music comes from songs attached to the trips or their moments.
export function film({ stage, story, go, air, reveal, rest }) {
  const c = clock(), big = h('b', {}), line = h('span', {}), words = h('p', { class: 'say2' }, big, line), lost = h('p', { class: 'small borrowed', hidden: true }, 'Sample photos until you add your own');
  const hold = h('button', { type: 'button', onclick: () => pause() }, 'Pause'), keys = h('div', { class: 'keys2' }, hold, h('button', { type: 'button', onclick: () => c.skip() }, 'Next'), h('button', { type: 'button', onclick: () => end() }, 'Stop')), el = h('div', { class: 'reel film2 on', tabindex: '-1', role: 'region', 'aria-label': 'Film of your trips' }, words, lost, keys);
  const song = new Audio(); song.loop = true; let playing = '', ended = false, lock = null, idle = 0, loud = 0; song.volume = 0; song.play().catch(() => {});      // asked for while your press still counts, or a phone will refuse it later
  const fade = setInterval(() => { const to = c.paused ? 0 : loud, v = song.volume + Math.sign(to - song.volume) * Math.min(0.04, Math.abs(to - song.volume)); song.volume = Math.max(0, Math.min(1, v)); }, 60);
  const tune = async (f) => { if (!f || f.file === playing) return; playing = f.file; loud = 0; try { const u = await store.mediaUrl(f.file, f.type); if (ended) return; song.src = u; await song.play(); loud = 0.8; } catch { /* no song, then. The pictures carry on */ } };
  const pause = () => { c.paused = !c.paused; hold.textContent = c.paused ? 'Play' : 'Pause'; if (c.paused) setTimeout(() => { if (c.paused) song.pause(); }, 1300); else if (playing) song.play().catch(() => {}); stir(); };
  const stir = () => { el.classList.add('awake'); clearTimeout(idle); idle = setTimeout(() => { if (!c.paused) el.classList.remove('awake'); }, 2600); };
  const onKey = (ev) => { const f = { Escape: end, ' ': pause, ArrowRight: () => c.skip() }[ev.key]; if (f && !(ev.key === ' ' && ev.target.tagName === 'BUTTON')) { ev.preventDefault(); f(); } stir(); }, left = () => { if (!document.fullscreenElement) end(); }, back = () => { if (!document.hidden) wake(); };
  const wake = () => navigator.wakeLock?.request('screen').then((l) => { lock = l; if (ended) l.release(); }, () => {});
  const end = () => { if (ended) return; ended = true; c.stop(); clearInterval(fade); clearTimeout(idle); song.pause(); song.removeAttribute('src'); lock?.release(); removeEventListener('keydown', onKey); document.removeEventListener('fullscreenchange', left); document.removeEventListener('visibilitychange', back); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); document.body.classList.remove('showing'); el.classList.add('out'); setTimeout(() => el.remove(), 700); air(null); reveal(Infinity); rest(); };
  el.addEventListener('pointermove', stir); el.addEventListener('pointerdown', stir); addEventListener('keydown', onKey); document.addEventListener('visibilitychange', back);
  stage.append(el); document.body.classList.add('showing'); el.focus({ preventScroll: true }); stir(); wake();
  document.documentElement.requestFullscreen?.().then(() => { if (ended) document.exitFullscreen().catch(() => {}); else document.addEventListener('fullscreenchange', left); }, () => {});
  const say = async (a, b, cls = '') => { words.classList.remove('in'); await c.wait(0.45); big.textContent = a; line.textContent = b; words.className = 'say2 in ' + cls; };
  run(async () => {
    const first = story.find((t) => t.song)?.song; tune(first);
    for (;;) {
      air(null); reveal(-1); go(20, story[0].frame[1] - 50, 0.85, 2.4); await say("Everywhere we've been", `${story.length} ${story.length === 1 ? 'trip' : 'trips'}, ${story.reduce((s, t) => s + t.stops.length, 0)} places`, 'title'); await c.wait(3.4); let n = 0;
      for (const t of story) {
        tune(t.song); air(null); lost.hidden = true; go(t.frame[0], t.frame[1], Math.max(1.1, t.frame[2] * 0.9), 3); await say(t.name, t.year, 'title');
        for (let i = 0; i < 30; i++) { reveal(n + (i + 1) / 30 * t.stops.length); await c.wait(0.11); }
        for (const s of t.stops) {
          air(null); go(s.lat, s.lon, 13, 2.8); await say(s.name, t.name); await c.wait(1.5); const shots = s.shots; lost.hidden = !shots.some((x) => x.sample); if (shots.length) air(s); await c.wait(shots.length ? 4.4 + Math.min(4, shots.length) * 0.7 : 1.8);
        }
        n += t.stops.length;
      }
      air(null); lost.hidden = true; const all = story.at(-1).frame; reveal(Infinity); go(25, all[1], 0.95, 4); await say('', ''); await c.wait(1); for (let i = 0; i < 1; i++) { go(20, all[1] + 120, 0.95, 9); await c.wait(9); }
    }
  });
  return end;
}
