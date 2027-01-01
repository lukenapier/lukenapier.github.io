// The world up close: every town as a light, coasts and borders as lines, and everything you pinned on top.
// It is drawn inside the same sky as the particle globe, so zooming in is one unbroken fall. Nothing is asked of any map server.
import { sky } from '../sky.js';
import { h, ui, phone } from '../universe.js';
import * as store from './store.js';
import * as cities from './cities.js';
import { nameOf, tripOf, tripsOf, momentsOf, connected, isPhoto, isId } from './text.js';
import { R, AWAY, dir, sunAt, moonAt, air, streaks, tripHue, trails, setTrails } from './space.js';
import { floats, shotsFor, opening, film, fresh } from './show.js';
import { viewer } from './phone.js';
import { world } from './looks.js';
import { P, room, calm, fill, steps, thumb, dateOf } from './ui.js';
import { incoming } from './photos.js';
import { startWith, frame, tripList, credit } from './travel.js';
import { allPlaces, placeAt, placed, route, tuck, newKey } from './places.js';

export const MAP = '/personal/world.bin?v=52e7c5d4';
const RAD = Math.PI / 180, MAX = 1200;

/* ---------- drawing the lights and lines ---------- */

// Unpacks what tools/pack-map.mjs made: three groups of lines as points on a ball, joined by two lists, full and coarse.
export function unpack(u8) {
  let at = 0; const num = () => { let n = 0, m = 1, b; do { b = u8[at++]; n += (b & 127) * m; m *= 128; } while (b > 127); return n; }, signed = () => { const n = num(); return n % 2 ? -(n + 1) / 2 : n / 2; };
  const pos = [], groups = []; let v = 0;
  for (let k = 0; k < 3; k++) {
    const full = [], coarse = []; for (let lines = num(); lines > 0; lines--) {
      let x = 0, y = 0, lx = 1e9, ly = 1e9; const n = num();
      for (let i = 0; i < n; i++) { x += signed(); y += signed(); const lon = x * 0.002, lat = y * 0.002; pos.push(...dir(lat, lon)); full.push(v); if (i === n - 1 || Math.hypot(lon - lx, lat - ly) > 0.35) { coarse.push(v); lx = lon; ly = lat; } v++; }
      full.push(0xffffffff); coarse.push(0xffffffff);
    }
    groups.push({ full, coarse });
  }
  return { pos: new Float32Array(pos), groups };
}
const TURN = `uniform mat3 uTurn; uniform vec4 uCam, uFit;   // zoom, lift, fly, aspect / fit, dots per pixel, brightness, time
float set(vec3 d) { vec3 p = uTurn * d; float z = ${AWAY.toFixed(1)} - p.z * ${R} - uCam.z; if (z < .06) { gl_Position = vec4(2., 2., 2., 1.); return 0.; }
  vec2 s = (p.xy * ${R} + vec2(0., uCam.y)) * 2.05 * uFit.x * uCam.x / z; gl_Position = vec4(s.x / uCam.w, s.y, 0., 1.); return smoothstep(.31, .46, p.z); }`;
const LIGHT = `#version 300 es
precision highp float;
layout(location=0) in vec3 d; layout(location=1) in float n; uniform vec3 uHue; out vec3 v;      // uHue: where the sun is. Towns go quiet by day
${TURN}
void main() { float on = set(d), big = n / 48., near = clamp(log2(uCam.x) / 9., 0., 1.);
  float twinkle = .82 + .18 * sin(uFit.w * (1. + fract(d.x * 91.)) + d.y * 400.);
  gl_PointSize = max(1., (1.1 + 2.6 * big * big + near * (1.6 + 5. * big)) * uFit.y);
  float day = smoothstep(-.14, .2, dot(d, uHue));
  v = mix(vec3(1., .5, .16), vec3(1., .88, .7), big) * mix(1.2, mix(.16, .5, near), day) * on * twinkle * uFit.z * mix(.06 + .9 * pow(big, 1.8), .45 + .8 * big, near); }`;
const DOT = `#version 300 es
precision highp float;
in vec3 v; out vec4 o; void main() { float d = length(gl_PointCoord - .5) * 2.; o = vec4(v * (smoothstep(1., .1, d)), 1.); }`;
const LINE = `#version 300 es
precision highp float;
layout(location=0) in vec3 d; uniform vec3 uHue; out vec3 v;
${TURN}
void main() { v = uHue * set(d) * uFit.z; }`;
const FLAT = `#version 300 es
precision highp float;
in vec3 v; out vec4 o; void main() { o = vec4(v, 1.); }`;

let lines = null, lights = null, asked = false;
// Starts loading the map and adds it to every globe from now on.
export function lightUp() {
  if (asked || !sky.ok) return; asked = true;
  const lost = (e) => { asked = false; console.warn('The map did not load:', e.message); };
  fetch(MAP).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => { lines = unpack(new Uint8Array(b)); sky.wake(); }).catch(lost);
  cities.lights().then((l) => { lights = l; sky.wake(); }).catch(lost);
  sky.layer(paint);
}
function make(gl, vs, fs) {
  const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); }
  gl.linkProgram(p); const u = {}; for (const n of ['uTurn', 'uCam', 'uFit', 'uHue']) u[n] = gl.getUniformLocation(p, n); return { p, u };
}
function paint(gl, c, kept) {          // kept is emptied when the graphics card forgets everything, so this is rebuilt then
  const k = kept.lit ||= { dot: make(gl, LIGHT, DOT), line: make(gl, LINE, FLAT) };
  const buffer = (type, data) => { const b = gl.createBuffer(); gl.bindBuffer(type, b); gl.bufferData(type, data, gl.STATIC_DRAW); return b; };
  if (lights && !k.towns) { const n = lights.length / 3, d = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const [x, y, z] = dir(lights[i * 3], lights[i * 3 + 1]); d.set([x, y, z, lights[i * 3 + 2]], i * 4); } k.towns = gl.createVertexArray(); k.n = n; gl.bindVertexArray(k.towns); buffer(gl.ARRAY_BUFFER, d); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 16, 12); }
  if (lines && !k.coast) { k.coast = gl.createVertexArray(); gl.bindVertexArray(k.coast); buffer(gl.ARRAY_BUFFER, lines.pos); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    const all = [], at = []; for (const g of lines.groups) for (const kind of ['coarse', 'full']) { at.push([all.length, g[kind].length]); for (const i of g[kind]) all.push(i); } k.at = at; buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(all)); }
  const a = Math.cos(c.yaw), b = Math.sin(c.yaw), e = Math.cos(c.pitch), f = Math.sin(c.pitch), turn = [a, -b * f, -b * e, 0, e, -f, b, a * f, a * e];
  const here = (o) => dir(o.lat, o.lon), sun = here(sunAt()); sky.sun(sun); air(gl, c, kept, turn, sun, here(moonAt()));
  const wear = (p, gain) => { gl.useProgram(p.p); gl.uniformMatrix3fv(p.u.uTurn, false, turn); gl.uniform4f(p.u.uCam, c.zoom, c.lift, c.cam, c.aspect); gl.uniform4f(p.u.uFit, c.fit, c.dpr, gain, c.time); };
  if (k.coast) {
    gl.bindVertexArray(k.coast); const full = c.zoom > 5 ? 1 : 0, near = Math.min(1, Math.log(Math.max(1, c.zoom)) / 2);
    [[[0.05, 0.95, 0.72], 0.3 + 0.5 * near], [[0.35, 0.4, 1], 0.2 + 0.4 * near], [[0.3, 0.3, 0.8], c.zoom > 2.2 ? 0.35 * near : 0]].forEach(([hue, gain], i) => { const [from, n] = k.at[i * 2 + full]; if (!gain) return; wear(k.line, gain * c.gain); gl.uniform3fv(k.line.u.uHue, hue); gl.drawElements(gl.LINE_STRIP, n, gl.UNSIGNED_INT, from * 4); });
  }
  if (k.towns) { gl.bindVertexArray(k.towns); wear(k.dot, c.gain); gl.uniform3fv(k.dot.u.uHue, sun); gl.drawArrays(gl.POINTS, 0, k.n); }
  streaks(gl, c, kept, turn); gl.bindVertexArray(kept.vao);
}

/* ---------- where things are on the screen ---------- */

const km = (a, b, c, d) => { const p = dir(a, b), q = dir(c, d); return 6371 * Math.acos(Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2])); };
// The same sums as the shader, both ways.
export function lens(cam, w, ht) {
  const aspect = w / ht, K = 2.05 * Math.min(1, Math.max(0.62, aspect * 1.25)) * cam.zoom, yaw = -cam.lon * RAD, pitch = -cam.lat * RAD, a = Math.cos(yaw), b = Math.sin(yaw), e = Math.cos(pitch), f = Math.sin(pitch);
  return {
    put([x, y, z], up = 1) { const X = x * a + z * b, Z = z * a - x * b, Y = y * e + Z * f, D = Z * e - y * f, s = K * R * up / (AWAY - D * R * up); return [(X * s / aspect + 1) / 2 * w, (1 - Y * s) / 2 * ht, D]; },
    spot(px, py) {
      const rx = (px / w * 2 - 1) * aspect / K, ry = (1 - py / ht * 2) / K, q = rx * rx + ry * ry + 1, disc = AWAY * AWAY - q * (AWAY * AWAY - R * R); if (disc < 0) return null;
      const t = (AWAY - Math.sqrt(disc)) / q, X = rx * t / R, Y = ry * t / R, D = (AWAY - t) / R, y = Y * e - D * f, Z = Y * f + D * e, x = X * a - Z * b, z = X * b + Z * a;
      return { lat: Math.asin(Math.max(-1, Math.min(1, y))) / RAD, lon: Math.atan2(x, z) / RAD };
    },
  };
}

/* ---------- the globe you steer ---------- */

let left = null;      // where you left the globe
// What the globe shows, kept on this device. The first choice is the one you start with.
const SHOWS = { pins: [['near', 'grouped'], ['all', 'every one, glowing'], ['none', 'hidden']], photos: [['all', 'mine, or samples'], ['mine', 'only mine'], ['none', 'hidden']], names: [['mine', 'my places'], ['all', 'towns too'], ['none', 'hidden']] };
const shown = (k) => { let v; try { v = localStorage.getItem('globe-' + k); } catch { /* the usual, then */ } return SHOWS[k].some((o) => o[0] === v) ? v : SHOWS[k][0][0]; };
// mode: '' to wander, 'at' to start on an entry or one of its places, 'pin' to choose the spot for a draft, 'place' to choose it for a place in a trip.
export function globePage(mode = '', id = '', key = '') {
  const draft = mode === 'pin' && isId(id) ? store.draft(id) || store.entry(id) : null, fix = mode === 'place' ? placeAt(store.entry(id), key) : null, start = mode === 'at' || fix ? store.entry(id) : null; let stop = () => {};
  if ((mode === 'pin' && !draft) || (mode === 'place' && !fix)) return { redirect: `${P}/travel` }; const roam = !draft && !fix;
  return { group: 'sec:travel', level: 2, still: true, scene: world(), dim: 1, title: 'The globe', show() {
    ui.setGalaxies(null); ui.foot(); if (roam) { ui.dock?.({ section: 'travel' }); document.body.classList.add('bare'); } steps(['personal', P], ...(start || draft ? [['travel', `${P}/travel`]] : []), ...(start ? [[nameOf(start).slice(0, 24), `${P}/e/${id}`]] : []), [draft || fix ? 'pick a spot' : start ? 'globe' : 'travel']);
    if (!sky.ok) { const list = tripList(); stop = store.onChange(list.draw); return fill('page', h('h2', { style: '--c:#3df0b0' }, 'Travel'), list); }      // no globe here, but the trips are still trips
    lightUp(); stop = explore({ draft, start, fix, key });
  }, leave() { stop(); } };
}
function explore({ draft, start, fix, key }) {
  const roam = !draft && !fix; let show2 = shown('pins'), faces = shown('photos'), act = null, names = roam ? shown('names') : 'all';      // picking a spot, you need the towns to aim by
  const c = h('canvas', { class: 'over', tabindex: '0', role: 'application', 'aria-label': 'Globe. Drag to turn, pinch or scroll to zoom, press to choose a spot. Arrow keys and plus and minus work too.' }), g = c.getContext('2d'), card = h('section', { class: 'spot', hidden: true, 'aria-live': 'polite' });
  const now = sky.camera(), cam = { lat: Math.max(-85, Math.min(85, -now.pitch / RAD)), lon: ((-now.yaw / RAD + 180) % 360 + 360) % 360 - 180, zoom: now.zoom };
  let w = 0, ht = 0, fly = null, spin = [0, 0], book = null, order = null, unit = null, tags = [], tagAt = 0, mark = null, pins = [], groups = [], off, moved = 0, last = [], dirty = true;
  const ptr = new Map(); let hang = 0, t0 = 0, held = null, story = []; const touch = () => { dirty = true; sky.wake(); }, skyEl = document.getElementById('sky');

  /* moving */
  const wrap = (d) => d - Math.round(d / 360) * 360, steady = () => { cam.lon = wrap(cam.lon); cam.lat = Math.max(-86, Math.min(86, cam.lat)); cam.zoom = Math.max(0.8, Math.min(MAX, cam.zoom)); };
  const perPx = () => 2 / ht * (AWAY - R) / (2.05 * Math.min(1, Math.max(0.62, w / ht * 1.25)) * cam.zoom) / R / RAD;
  const go = (lat, lon, zoom = cam.zoom, secs = 0) => {
    spin = [0, 0]; const far = km(cam.lat, cam.lon, lat, lon) / 6371; zoom = Math.max(0.8, Math.min(MAX, zoom)); hang = secs ? 0.5 : 0;
    if (calm.matches) { Object.assign(cam, { lat, lon, zoom }); steady(); return touch(); }
    const mid = Math.min(cam.zoom, zoom, 1.5 / Math.max(far, 1e-6)), flat = Math.sqrt(cam.zoom * zoom);      // far away means up, over and down
    fly = { t: 0, s: secs || 1.1 + Math.min(1.6, far * 1.2 + Math.abs(Math.log(zoom / cam.zoom)) * 0.16), a: { ...cam }, d: [lat - cam.lat, wrap(lon - cam.lon)], z: Math.log(zoom / cam.zoom), dip: Math.max(0, Math.log(flat / mid)) }; touch();
  };
  // Zooming in near a pin holds on to that pin and brings it toward the middle.
  const around = (k, x, y, reach = 80) => { fly = null; const q = k > 1 && nearest(x, y); if (q && q[0] < reach) { x = q[1].x; y = q[1].y; const f = 1 - k ** -0.5; shove((w / 2 - x) * f, (ht * 0.45 - y) * f); x += (w / 2 - x) * f; y += (ht * 0.45 - y) * f; } const a = lens(cam, w, ht).spot(x, y); cam.zoom *= k; steady(); const b = lens(cam, w, ht).spot(x, y); if (a && b) { cam.lat += a.lat - b.lat; cam.lon += wrap(a.lon - b.lon); } steady(); touch(); };
  const shove = (dx, dy) => { const p = perPx(); cam.lat += dy * p; cam.lon -= dx * p / Math.max(0.25, Math.cos(cam.lat * RAD)); steady(); };
  const nearest = (x, y) => groups.map((o) => [Math.hypot(o.x - x, o.y - y), o]).sort((a, b) => a[0] - b[0])[0];
  let clock = performance.now();
  sky.steer((dt) => {
    const was = clock; clock = performance.now(); if (dt) dt = Math.min(0.25, (clock - was) / 1000);       // real time, so a slow phone still arrives when it should
    if (fly) { fly.t = Math.min(1, fly.t + dt / fly.s); const x = fly.t, e = x * x * x * (x * (x * 6 - 15) + 10); cam.lat = fly.a.lat + fly.d[0] * e; cam.lon = fly.a.lon + fly.d[1] * e; cam.zoom = Math.exp(Math.log(fly.a.zoom) + fly.z * e - fly.dip * Math.sin(Math.PI * e)); if (fly.free) cam.lon = wrap(cam.lon); else steady(); dirty = true; if (fly.t >= 1) fly = null; }
    else if (!ptr.size && dt && Math.hypot(...spin) > 4) { shove(spin[0] * dt, spin[1] * dt); const k = Math.exp(-dt * 3.2); spin = [spin[0] * k, spin[1] * k]; dirty = true; }
    else if (act && hang && dt) { cam.zoom *= 1 + dt * 0.012 * hang; cam.lon += dt * hang * 0.6 / cam.zoom; dirty = true; }      // nothing in a show ever quite stands still
    t0 += dt; if (!w) over(); if (roam) gather(dt); if (trails.now < 1e9 || air2.on) dirty = true; if (dirty) { dirty = false; over(); }
    return { yaw: -cam.lon * RAD, pitch: -cam.lat * RAD, zoom: cam.zoom };
  });

  /* what you pinned */
  const pics = new Map(), pic = (f) => { if (!pics.has(f.thumb)) { const im = new Image(); pics.set(f.thumb, im); im.onload = touch; store.mediaUrl(f.thumb, 'image/jpeg').then((u) => { im.src = u; }, () => {}); } return pics.get(f.thumb); };
  const light = () => setTrails(show2 === 'none' ? null : story.map((t) => ({ hue: t.hue, stops: t.stops.map((s) => s.d) })));
  const load = () => {
    const list = store.entries(), on = (e) => Number.isFinite(e.place?.lat) && Number.isFinite(e.place.lon);
    const files = (l) => l.flatMap((e) => e.media.filter((f) => f.thumb).map((f) => ({ e, f })));
    const mine = (t, p) => { const e = { ...t, place: { ...p, dream: t.place?.dream } }, shots = (p.photos || []).map(store.entry).filter(Boolean), there = list.filter((m) => m.trip === t.id && m.at === p.key); return { e, key: p.key, name: p.name, n: there.length + shots.length, d: dir(p.lat, p.lon), own: files([...new Set([...shots, ...there, ...there.flatMap((m) => connected(list, m).filter(isPhoto))])]), rank: 0 }; };
    const shown = new Set(list.flatMap(allPlaces).flatMap((p) => p.photos || [])), atPlace = (e) => list.some((t) => allPlaces(t).some((q) => q.photos?.includes(e.id) && q.lat === e.place.lat && q.lon === e.place.lon));
    pins = list.filter((e) => on(e) && !(shown.has(e.id) && atPlace(e))).map((e) => { const face = e.media.find((f) => f.thumb) || (e.section === 'photos' ? null : connected(list, e).filter(isPhoto).flatMap((x) => x.media).find((f) => f.thumb)); return { e, d: dir(e.place.lat, e.place.lon), face, own: files([e, ...(e.section === 'photos' ? [] : connected(list, e).filter(isPhoto))]), rank: e.section === 'photos' ? 2 : tripOf(list, e) ? 1 : 0 }; }).concat(tripsOf(list).flatMap((t) => route(t).map((p) => mine(t, p)))).sort((a, b) => a.rank - b.rank); for (const p of pins) { p.face ||= p.own[0]?.f; const t = p.e.section === 'travel' && (tripOf(list, p.e) || p.e); p.hue = p.e.place.dream ? '#b88cff' : t ? tripHue(list, t.id) : '#ffd28a'; }
    // The story, oldest trip first: what the streaks of light, the opening and the film all follow.
    story = roam ? tripsOf(list).filter((t) => !t.place?.dream).sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)).map((t) => {
      const kids = momentsOf(list, t.id), at = t.places ? route(t).map((p) => ({ key: p.key, name: p.name, lat: p.lat, lon: p.lon })) : [t, ...kids].filter(on).map((e) => ({ id: e.id, name: nameOf(e), lat: e.place.lat, lon: e.place.lon }));
      const stops = at.map((p) => ({ ...p, d: dir(p.lat, p.lon), pin: pins.find((q) => (p.key ? q.key === p.key && q.e.id === t.id : q.e.id === p.id)) }));
      return { id: t.id, name: nameOf(t), year: (t.when || t.date).slice(0, 4), hue: tripHue(list, t.id), stops, frame: frame(at), song: [t, ...kids].flatMap((e) => e.media).find((f) => /^audio/.test(f.type)) };
    }).filter((t) => t.stops.length) : []; let n = 0; for (const t of story) for (const s of t.stops) { n++; if (s.pin) s.pin.born = n - 0.5; } const was = trails.now; light(); trails.now = was;
    touch();
  };
  const embers = new Map(), ember = (color) => { if (!embers.has(color)) { const s = document.createElement('canvas'), n = 64, x = s.getContext('2d'); s.width = s.height = n; const f = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); f.addColorStop(0, '#fff'); f.addColorStop(0.14, '#fff'); f.addColorStop(0.24, color); f.addColorStop(0.5, color + '55'); f.addColorStop(1, color + '00'); x.fillStyle = f; x.fillRect(0, 0, n, n); embers.set(color, s); } return embers.get(color); };
  const hue = (p) => p.hue;

  /* photos that rise as you come close */
  const shots = (p) => (faces === 'none' ? [] : shotsFor(p.own, p.name, faces === 'all')), air2 = floats((list, i) => viewer(list, i), () => touch());
  const gather = (dt) => {
    const L = lens(cam, w || 1, ht || 1); let rise = 1;
    if (!act) {      // in the film the film decides
      rise = Math.max(0, Math.min(1, Math.log(cam.zoom / 4) / Math.log(2.6))); let best = null, near = Math.min(w, ht) * 0.34;
      if (rise > 0) for (const p of pins) { const [x, y, d] = L.put(p.d); if (d < 0.6) continue; const far = Math.hypot(x - w / 2, y - ht * 0.5) - (held === p ? 44 : 0); if (far < near && shots(p).length) { near = far; best = p; } }
      if (best !== held) { held = best; air2.set(held ? `${held.e.id}/${held.key || ''}/${faces}` : '', held ? shots(held) : []); dirty = true; }
    }
    if (held) { const [x, y] = L.put(held.d); air2.move(x, y, rise, dt, t0); }
  };

  /* names of places, biggest first, only where there is room */
  const name = (L) => {
    if (!book || !order) return; tagAt = performance.now(); tags = []; const taken = groups.map((q) => [q.x - 24, q.y - 14, q.x + 110, q.y + 14]), limit = Math.max(8, w * ht / 24000), low = Math.cos(Math.min(1.1, 1.5 / cam.zoom)), me = dir(cam.lat, cam.lon);
    for (const i of order) {
      const x = unit[i * 3], y = unit[i * 3 + 1], z = unit[i * 3 + 2]; if (x * me[0] + y * me[1] + z * me[2] < low) continue;
      const [px, py, d] = L.put([x, y, z]); if (d < 0.42 || px < 4 || py < 60 || px > w - 40 || py > ht - 20) continue;
      const r = [px - 6, py - 11, px + 16 + book.name(i).length * 7.5, py + 11]; if (taken.some((o) => r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1])) continue; taken.push(r); tags.push(i); if (tags.length >= limit) break;
    }
  };
  const over = () => {
    const W = skyEl.clientWidth, H = skyEl.clientHeight; if (W !== w || H !== ht || !c.width) { w = W; ht = H; const d = Math.min(2, devicePixelRatio || 1); c.width = w * d; c.height = ht * d; c.style.height = ht + 'px'; }
    const k = c.width / w, L = lens(cam, w, ht); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, ht);
    const every = show2 === 'all', gap = every ? 12 : 26, far = []; groups = []; if (show2 !== 'none') for (const p of pins) { if (trails.now < (p.born ?? 0)) continue; const [x, y, d] = L.put(p.d); if (every && d < 0.34) { if (Math.hypot(x - w / 2, y - ht / 2) < w * 2) far.push([x, y, p]); continue; } if (d < 0.34 || x < -40 || y < -40 || x > w + 40 || y > ht + 40) continue; const near = groups.find((q) => Math.hypot(q.x - x, q.y - y) < (q.list[0].face && !every ? 40 : gap)); if (near) near.list.push(p); else groups.push({ x, y, list: [p] }); }
    if (names !== 'all') { tags = []; } else if (performance.now() - tagAt > 140) name(L); else setTimeout(touch, 150);
    g.textBaseline = 'middle'; g.textAlign = 'left'; g.lineJoin = 'round';
    for (const i of tags) { const [x, y, d] = L.put([unit[i * 3], unit[i * 3 + 1], unit[i * 3 + 2]]); if (d < 0.4) continue; const big = lights[i * 3 + 2] > 40; g.font = `${big ? 14 : 13}px system-ui, sans-serif`; g.globalAlpha = Math.min(1, (d - 0.38) * 5); g.lineWidth = 3.5; g.strokeStyle = 'rgba(2,1,4,.85)'; const t = book.name(i); g.strokeText(t, x + 8, y); g.fillStyle = big ? '#f2eee6' : '#bdb8c6'; g.fillText(t, x + 8, y); } g.globalAlpha = 1;
    const said = []; const call = (t, x, y) => { if (names === 'none' || act) return; const wide = t.length * 8; if (said.some((o) => Math.abs(o[1] - y) < 17 && x < o[0] + o[2] && x + wide > o[0])) return; said.push([x, y, wide]); g.font = '600 14px system-ui, sans-serif'; g.lineWidth = 4; g.strokeStyle = '#020104'; g.strokeText(t, x, y); g.fillStyle = '#fff'; g.fillText(t, x, y); };
    // Every pin at once: each one its own light, and the ones behind the world shining faintly through it.
    if (every) {
      g.globalCompositeOperation = 'lighter'; for (const [x, y, p] of far) { g.globalAlpha = 0.3; g.drawImage(ember(hue(p)), x - 9, y - 9, 18, 18); }
      g.globalAlpha = 1; for (const q of groups) for (const p of q.list) { const [x, y] = L.put(p.d), r = p.rank === 2 ? 15 : 21; g.drawImage(ember(hue(p)), x - r, y - r, r * 2, r * 2); } g.globalCompositeOperation = 'source-over';
      if (cam.zoom > 3) for (const q of groups) if (q.list[0].rank < 2) call(q.list[0].name || nameOf(q.list[0].e), q.x + 13, q.y);
    } else for (const q of [...groups].reverse()) {
      const top = q.list[0], face = q.list.find((p) => p.face)?.face, im = face && pic(face), r = im ? 20 : 7, color = hue(top); g.shadowColor = color; g.shadowBlur = 16; g.fillStyle = im ? '#120c1c' : color; g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.fill(); g.shadowBlur = 0;
      if (im?.naturalWidth) { g.save(); g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.clip(); g.drawImage(im, q.x - r, q.y - r, r * 2, r * 2); g.restore(); }
      g.strokeStyle = color; g.lineWidth = 2; g.beginPath(); g.arc(q.x, q.y, r + (im ? 0 : 4), 0, 7); g.stroke();
      if (q.list.length > 1 && !act) { g.fillStyle = '#f6f4fa'; g.beginPath(); g.arc(q.x + r * 0.8 + 3, q.y - r * 0.8 - 3, 10, 0, 7); g.fill(); g.fillStyle = '#120c1c'; g.font = '600 12px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(String(q.list.length), q.x + r * 0.8 + 3, q.y - r * 0.8 - 2.5); g.textAlign = 'left'; }
      else if (top.rank < 2 && (cam.zoom > 2 || pins.length < 12)) call(top.name || nameOf(top.e), q.x + r + 9, q.y);
    }
    // A place that has just lit up rings once.
    for (const p of pins) { if (trails.now > 1e9 || !(trails.now >= p.born)) { p.lit = 0; continue; } p.lit ||= t0; const age = (t0 - p.lit) / 1.3; if (age >= 1) continue; const [x, y, d] = L.put(p.d); if (d < 0.3) continue; g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, (1 - age) ** 2); g.strokeStyle = hue(p); g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 8 + 46 * age, 0, 7); g.stroke(); const r = 50 * (1 - age) + 10; g.drawImage(ember(hue(p)), x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    if (air2.on && held) { const [x, y] = L.put(held.d); air2.threads(g, x, y, held.hue); }
    if (mark) { const [x, y, d] = L.put(dir(mark.lat, mark.lon)); if (d > 0.3) { g.strokeStyle = '#7df0d2'; g.lineWidth = 2; for (const r of [6, 16]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); } } }
  };

  /* what a press does */
  const near = (lat, lon) => { if (!book) return null; let best = -1, score = Infinity; const c0 = Math.cos(lat * RAD); for (let i = 0; i < lights.length; i += 3) { const a = lights[i] - lat; if (a > 1.5 || a < -1.5) continue; const b = wrap(lights[i + 1] - lon) * c0, d = Math.hypot(a, b) * 111 - Math.min(6, lights[i + 2] * 0.15); if (d < score) { score = d; best = i / 3; } } if (best < 0) return null; const t = book.read(best), far = km(lat, lon, t.lat, t.lon); return far < 160 ? { ...t, far, in: t.named ? `${t.region}, ${t.country}` : t.country } : null; };
  const show = (...kids) => { card.hidden = false; card.replaceChildren(h('button', { type: 'button', class: 'shut', 'aria-label': 'Close', onclick: () => { card.hidden = true; mark = null; touch(); c.focus(); } }, '×'), ...kids.flat(9).filter(Boolean)); };
  const at = (lat, lon, known) => {
    mark = { lat: +lat.toFixed(5), lon: +lon.toFixed(5) }; touch();
    const t = known || near(lat, lon), close = known || (t && t.far < 25), place = { name: close ? t.name : '', lat: mark.lat, lon: mark.lon, ...(t && (known || t.far < 40) ? { in: t.in } : {}), exact: true };
    const head = [h('h2', {}, close ? t.name : t ? `${Math.round(t.far)} km from ${t.name}` : 'Far from any town'), h('p', { class: 'small' }, [t?.in, `${Math.abs(mark.lat).toFixed(3)}° ${mark.lat < 0 ? 'S' : 'N'}, ${Math.abs(mark.lon).toFixed(3)}° ${mark.lon < 0 ? 'W' : 'E'}`].filter(Boolean).join(' · '))];
    if (fix) return show(head, h('button', { class: 'go', onclick: async () => { const e = store.entry(start.id), put = (p) => (p.key === fix.key ? { ...p, lat: place.lat, lon: place.lon, ...(place.in ? { in: place.in } : {}) } : p.spots ? { ...p, spots: p.spots.map(put) } : p); await store.save({ ...e, places: e.places.map(put) }); location.replace(`${P}/e/${e.id}/${fix.key}`); } }, `Put ${fix.name} here`));
    if (draft) return show(head, h('button', { class: 'go', onclick: async () => { const e = structuredClone(store.draft(draft.id) || store.entry(draft.id) || draft); e.place = { ...place, name: e.place?.name && !e.place.in ? e.place.name : place.name, ...(e.place?.dream ? { dream: true } : {}) }; await store.keepDraft(e); location.replace(`${P}/edit/${e.id}`); } }, 'Pin it here'));
    const pinOf = () => ({ name: place.name || (t ? `Near ${t.name}` : 'A spot'), lat: place.lat, lon: place.lon, ...(place.in ? { in: place.in } : {}) });
    const trips = tripsOf(store.entries()).sort((a, b) => (b.id === start?.id) - (a.id === start?.id) || b.date.localeCompare(a.date)), pickFiles = h('input', { type: 'file', multiple: true, accept: 'image/*', id: 'spot-files', class: 'hide', onchange: () => incoming(pickFiles.files, { place, back: `${P}/travel`, album: start && start.section === 'travel' ? nameOf(start) : '' }) });
    const which = h('select', { 'aria-label': 'Add this place to a trip', onchange: async () => { const t2 = store.entry(which.value); if (!t2) return; const spot = { key: newKey(), ...pinOf() }; await store.save({ ...t2, places: tuck(t2.places || [], spot, book) }); location.hash = `${P}/e/${t2.id}/${spot.key}`; } }, h('option', { value: '' }, 'Add to a trip…'), trips.map((x) => h('option', { value: x.id }, nameOf(x))));
    show(head, h('div', { class: 'do' }, h('label', { class: 'go', for: 'spot-files' }, 'Add photos here'), pickFiles, h('button', { onclick: () => startWith(pinOf()) }, 'New trip here'), trips.length > 0 && which));
  };
  const about = (list) => show(h('ol', { class: 'rows' }, list.slice(0, 30).map(({ e, face, key, name, n }) => h('li', {}, h('a', { class: 'row', href: `${P}/e/${e.id}${key ? '/' + key : ''}` }, face ? h('span', { class: 'pic' }, thumb(face)) : null, h('span', { class: 'what' }, h('b', {}, name || nameOf(e)), h('small', {}, [key && nameOf(e), dateOf(e), key ? n > 0 && `${n} kept here` : e.place.name !== nameOf(e) && e.place.name, e.place.dream && 'somewhere to go'].filter(Boolean).join(' · '))))))), list.length === 1 && cam.zoom < 100 && h('div', { class: 'do' }, h('button', { onclick: () => go(list[0].e.place.lat, list[0].e.place.lon, Math.max(60, cam.zoom * 5)) }, 'Go closer')));
  const hush = () => { card.hidden = true; mark = null; touch(); };
  const press = (x, y) => {
    const f = air2.hit(x, y); if (f >= 0 && roam) return viewer(shots(held), f);
    const q = nearest(x, y);
    if (q && q[0] < 28 && !draft && !fix) { const P2 = q[1].list.map((p) => p.e.place), far = Math.max(...P2.map((p) => km(p.lat, p.lon, P2[0].lat, P2[0].lon))); if (P2.length > 1 && far > 8 && cam.zoom < 400) { card.hidden = true; mark = null; const lat = P2.reduce((s, p) => s + p.lat, 0) / P2.length, lon = P2[0].lon + P2.reduce((s, p) => s + wrap(p.lon - P2[0].lon), 0) / P2.length; return go(lat, lon, Math.max(cam.zoom * 2, Math.min(500, 4200 / far))); } about(q[1].list); return go(P2[0].lat, P2[0].lon, Math.max(cam.zoom, Math.min(40, cam.zoom * 5))); }
    if (roam && !card.hidden) return hush();      // first press puts the card away, the next one picks a spot
    const s = lens(cam, w, ht).spot(x, y); if (s) at(s.lat, s.lon); else { card.hidden = true; mark = null; touch(); }
  };

  /* hands */
  const pos = (ev) => [ev.clientX, ev.clientY], spread = () => { const p = [...ptr.values()]; return Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]); }; let tapped = 0, pull = null;      // pull: press twice and hold, then slide up or down to zoom with one finger
  const busy = (on) => { clearTimeout(busy.t); if (on) document.body.classList.add('moving'); else busy.t = setTimeout(() => document.body.classList.remove('moving'), 500); };
  c.onpointerdown = (ev) => { c.setPointerCapture(ev.pointerId); ptr.set(ev.pointerId, pos(ev)); moved = ptr.size > 1 ? 99 : 0; pull = ptr.size === 1 && ev.pointerType === 'touch' && ev.timeStamp - tapped < 320 ? pos(ev) : null; if (pull) clearTimeout(press.t); slide(false); fly = null; spin = [0, 0]; last = []; };
  c.onpointermove = (ev) => {
    const p = pos(ev), was = ptr.get(ev.pointerId); if (!was) { c.style.cursor = groups.some((q) => Math.hypot(q.x - p[0], q.y - p[1]) < 24) ? 'pointer' : 'grab'; return; }
    if (ptr.size === 2) { const a = spread(), m = [...ptr.values()].reduce((s, q) => [s[0] + q[0] / 2, s[1] + q[1] / 2], [0, 0]); ptr.set(ev.pointerId, p); around(spread() / (a || 1), ...m); shove((p[0] - was[0]) / 2, (p[1] - was[1]) / 2); }
    else if (pull) { moved += Math.abs(p[1] - was[1]); ptr.set(ev.pointerId, p); if (moved > 6) around(Math.exp((was[1] - p[1]) * 0.012), ...pull); }
    else { shove(p[0] - was[0], p[1] - was[1]); moved += Math.hypot(p[0] - was[0], p[1] - was[1]); ptr.set(ev.pointerId, p); last.push([ev.timeStamp, ...p]); last = last.slice(-5); } if (moved > 12) busy(true); if (moved > 60 && roam && !card.hidden) hush(); touch();
  };
  c.onpointerup = (ev) => {
    if (!ptr.delete(ev.pointerId) || ptr.size) return; busy(false);      // the press that skipped the opening began somewhere else const drew = pull; pull = null; if (drew && moved >= 9) { tapped = 0; return touch(); }
    if (moved >= 9) { const a = last[0], b = last.at(-1); if (b && ev.timeStamp - b[0] < 60 && b[0] > a[0]) { const s = (b[0] - a[0]) / 1000; spin = [(b[1] - a[1]) / s, (b[2] - a[2]) / s]; } touch(); return; }
    if (ev.timeStamp - tapped < 320) { tapped = 0; clearTimeout(press.t); const s = lens(cam, w, ht).spot(...pos(ev)); if (s) go(s.lat, s.lon, cam.zoom * 3); return; }
    tapped = ev.timeStamp; const p = pos(ev); clearTimeout(press.t); const hit = nearest(...p); if (roam && ((hit && hit[0] < 28) || air2.hit(...p) >= 0)) press(...p); else press.t = setTimeout(() => press(...p), 330);
  };
  c.onpointercancel = c.onlostpointercapture = (ev) => { ptr.delete(ev.pointerId); if (!ptr.size) busy(false); };      // a finger the browser took away must not count as one still down
  c.addEventListener('wheel', (ev) => { ev.preventDefault(); around(Math.exp(-ev.deltaY * (ev.ctrlKey ? 0.01 : 0.0022)), ...pos(ev), 36); }, { passive: false });
  c.addEventListener('keydown', (ev) => { const m = { ArrowLeft: [70, 0], ArrowRight: [-70, 0], ArrowUp: [0, 70], ArrowDown: [0, -70] }[ev.key]; if (m) { ev.preventDefault(); shove(...m); touch(); } else if (ev.key === '+' || ev.key === '=') go(cam.lat, cam.lon, cam.zoom * 2); else if (ev.key === '-') go(cam.lat, cam.lon, cam.zoom / 2); else if (ev.key === 'Enter') { ev.preventDefault(); at(cam.lat, cam.lon); } });

  /* going somewhere by name */
  const found = h('ul', { class: 'finds', hidden: true }), box = h('input', { type: 'search', placeholder: 'Fly to…', 'aria-label': 'Fly to a place', autocomplete: 'off', spellcheck: false });
  const visit = (p) => { box.value = ''; found.hidden = true; box.blur(); go(p.lat, p.lon, p.in === undefined ? 24 : 90); at(p.lat, p.lon, { ...p, in: p.in || '' }); };
  const offer = () => { const list = [...cities.spots(box.value), ...(book?.find(box.value) || [])].slice(0, 7); found.hidden = !list.length; found.replaceChildren(...list.map((p) => h('li', {}, h('button', { type: 'button', onclick: () => visit(p) }, h('b', {}, p.name), p.where && h('span', {}, p.where))))); return list; };
  box.addEventListener('input', offer); box.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { const l = offer(); if (l[0]) visit(l[0]); } });
  const b = (t, label, f) => h('button', { type: 'button', 'aria-label': label, onclick: f }, t), resize = () => touch();
  fill('whole globe', c, h('div', { class: 'seek' }, box, found), h('div', { class: 'zoom' }, b('+', 'Closer', () => go(cam.lat, cam.lon, cam.zoom * 2.5)), b('−', 'Further', () => go(cam.lat, cam.lon, cam.zoom / 2.5)), b('All', 'Whole world', () => go(cam.lat * 0.5, cam.lon, 1))), (draft || fix) && h('p', { class: 'say' }, fix ? `Where is ${fix.name}? Press the spot.` : 'Press the exact spot.'), air2.el, card);
  // Your trips, out of the way until you ask for them.
  const list = roam && tripList({ fly: (t, f) => { if (phone.matches) slide(false); go(f[0], f[1], Math.max(1.2, f[2] * 1.3)); } }), drawer = roam && h('section', { class: 'drawer', id: 'trips', 'aria-label': 'Your trips', hidden: true }), pill = roam && h('button', { type: 'button', class: 'pill', 'aria-expanded': 'false', 'aria-controls': 'trips', onclick: () => slide(drawer.hidden) }, 'Trips');
  function slide(open) { if (!roam || drawer.hidden === !open || (!open && !phone.matches && ptr.size)) return; drawer.hidden = !open; pill.setAttribute('aria-expanded', String(open)); if (open) hush(); }
  // A show takes over the camera, and gives it back at the end.
  const reveal = (n) => { trails.now = n; touch(); }, home2 = () => { const p = story.at(-1)?.frame || [cam.lat, cam.lon]; go(p[0], p[1], 1.25); };
  const play = (what) => {
    if (act || !story.length) return; slide(false); hush(); const was = { ...cam }; held = null; air2.set('', []);
    const end = what({ stage: room, story: story.map((t) => ({ ...t, stops: t.stops.map((s) => ({ ...s, shots: s.pin ? shots(s.pin) : [] })) })), go, reveal,
      fall: (secs) => { sky.gather(secs); const f = story[0].frame; fly = { t: 0, s: secs, a: { lat: f[0] * 0.4 + 30, lon: f[1] - 150, zoom: 0.03 }, d: [-30, 120], z: Math.log(1.1 / 0.03), dip: 0, free: true }; },
      air: (s) => { held = s?.pin || null; air2.set(s ? `film/${s.name}/${s.lat}` : '', s ? s.shots : [], true); },
      rest: () => { act = null; hang = 0; held = null; air2.set('', []); if (what === film) go(was.lat, was.lon, was.zoom); else home2(); } });
    if (what === opening || what === film) act = end;
  };
  if (roam) {
    const choice = (k, label, set) => { const now = shown(k), el = h('select', { id: `${k}-shown`, onchange: () => { set(el.value); try { localStorage.setItem('globe-' + k, el.value); } catch { /* only for now, then */ } touch(); } }, SHOWS[k].map(([v, t]) => h('option', { value: v, selected: v === now }, t))); return [h('label', { for: el.id }, label), el]; };
    drawer.append(h('button', { type: 'button', class: 'grab', 'aria-label': 'Close your trips', onclick: () => slide(false) }), h('p', { class: 'plays' }, h('button', { type: 'button', class: 'play', onclick: () => play(film) }, 'Play the film'), h('button', { type: 'button', class: 'plain2', onclick: () => play(opening) }, 'See the opening')), list, h('p', { class: 'pins-row' }, choice('pins', 'Pins', (v) => { show2 = v; light(); }), choice('photos', 'Photos', (v) => { faces = v; held = null; air2.set('', []); }), choice('names', 'Names', (v) => { names = v; })), credit()); let grab = 0;
    drawer.addEventListener('touchstart', (ev) => { grab = drawer.scrollTop <= 0 ? ev.touches[0].clientY : Infinity; }, { passive: true }); drawer.addEventListener('touchend', (ev) => { if (ev.changedTouches[0].clientY - grab > 60) slide(false); }, { passive: true });
    const seek = room.querySelector('.seek'), glass = h('button', { type: 'button', class: 'glass', onclick: () => { seek.classList.add('open'); box.focus(); } }, 'Fly to');
    seek.classList.add('folds'); seek.prepend(glass); box.addEventListener('blur', () => setTimeout(() => { if (!box.value.trim()) seek.classList.remove('open'); }, 200)); room.append(pill, drawer); if (!start && innerWidth > 1000) { drawer.hidden = false; pill.setAttribute('aria-expanded', 'true'); }
  }
  cities.load().then((x) => { book = x; const wait = () => { if (!lights) return setTimeout(wait, 200); const n = lights.length / 3, bins = Array.from({ length: 95 }, () => []); unit = new Float32Array(n * 3); for (let i = 0; i < n; i++) { unit.set(dir(lights[i * 3], lights[i * 3 + 1]), i * 3); bins[Math.max(0, Math.min(94, lights[i * 3 + 2]))].push(i); } order = bins.reverse().flat(); tagAt = 0; touch(); }; wait(); }, (e) => { show(h('p', {}, 'The names of places did not load. The globe still works.')); console.warn(e); });
  load(); off = store.onChange(() => { load(); list && list.draw(); }); addEventListener('resize', resize);
  const one = start && key && !fix ? placeAt(start, key) : null, intro = roam && !start && !left && story.length > 0 && !calm.matches && fresh(), home = roam && !start && (left || (pins[0] && { ...pins[0].e.place, zoom: 1.25 }));
  const whole = start && !fix && start.places ? frame(route(start)) : null, aim = draft?.place || (placed(one) ? one : null) || (placed(fix) ? fix : null) || (whole ? { lat: whole[0], lon: whole[1] } : start?.place); if (Number.isFinite(aim?.lat)) { const trip = start && !draft && !fix ? [start, ...momentsOf(store.entries(), start.id), ...route(start).map((place) => ({ place }))].filter((e) => Number.isFinite(e.place?.lat)) : [], far = Math.max(0, ...trip.map((e) => km(e.place.lat, e.place.lon, aim.lat, aim.lon))); go(aim.lat, aim.lon, aim === one ? (one.spots ? 8 : 40) : far > 5 ? Math.max(1.2, Math.min(200, 3200 / far)) : 40); if (draft) mark = aim; } else if (intro) play(opening); else if (home) go(home.lat, home.lon, home.zoom); else go(cam.lat, cam.lon, 1.25);
  return () => { act?.(); act = null; setTrails(null); if (roam && !start) left = { ...cam }; off(); clearTimeout(press.t); clearTimeout(busy.t); document.body.classList.remove('moving'); removeEventListener('resize', resize); sky.steer(null); };
}
