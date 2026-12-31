// A cloud of particles that folds itself into shapes. Every position is worked out on the GPU
// from four random numbers per particle, so nothing is simulated or stored between frames.

const SHAPES = [
  // folds, twist, melt, mirrors: where each shape starts. tilt: resting camera pitch.
  // faces: sways toward the viewer instead of spinning, for shapes that are flat from the side.
  { id: 'jellyfish', name: 'Jellyfish', folds: 8, twist: 0.7, melt: 0.35, mirrors: 1, tilt: 0.2 },
  { id: 'veil', name: 'Veil', folds: 3, twist: 0.8, melt: 0.4, mirrors: 1, tilt: 0.05 },
  { id: 'spiral', name: 'Spiral', folds: 2, twist: 1, melt: 0.1, mirrors: 1, tilt: 0.62 },
  { id: 'flower', name: 'Flower', folds: 8, twist: 0.6, melt: 0.15, mirrors: 1, tilt: 0.15, faces: true },
  { id: 'torus', name: 'Torus', folds: 6, twist: 1, melt: 0.1, mirrors: 1, tilt: 0.75 },
  { id: 'serpents', name: 'Serpents', folds: 5, twist: 1, melt: 0.15, mirrors: 1, tilt: 0.05 },
];
// cycles: colours slowly travel along the shape.
const PALETTES = [
  { id: 'vine', name: 'Vine', stops: ['#00d68f', '#c6f432', '#ffab1a', '#ff2a8a', '#7a2cff'], cycles: true },
  { id: 'hyper', name: 'Hyperspace', stops: ['#ff1fa8', '#8a2bff', '#1c6bff', '#00f0e0', '#ffe13a'], cycles: true },
  { id: 'spirit', name: 'Spirit', stops: ['#1540ff', '#1f9dff', '#8fdcff', '#2f6bff', '#5a35ff'] },
  { id: 'ember', name: 'Ember', stops: ['#ff4a12', '#ff9a3c', '#ffe3b8', '#37d9e6', '#0f8fb8'] },
];
const SLIDERS = [
  { id: 'folds', name: 'Folds', min: 2, max: 14, step: 1 },
  { id: 'mirrors', name: 'Mirrors', min: 1, max: 10, step: 1 },
  { id: 'twist', name: 'Twist', min: 0, max: 2, step: 0.01 },
  { id: 'melt', name: 'Melt', min: 0, max: 1, step: 0.01 },
  { id: 'trails', name: 'Trails', min: 0, max: 1, step: 0.01 },
  { id: 'speed', name: 'Speed', min: 0, max: 2, step: 0.01 },
];
const shapeDefaults = (i) => { const { folds, twist, melt, mirrors } = SHAPES[i]; return { folds, twist, melt, mirrors }; };
const DEFAULTS = { shape: 0, palette: 0, trails: 0.5, speed: 1, ...shapeDefaults(0) };

const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec4 a;
uniform float uTime, uMix, uMelt, uAspect, uDpr, uGain, uPoint;
uniform vec4 uFrom, uTo;      // shape, folds, twist, mirrors
uniform vec2 uRot, uMouse;
uniform float uPush, uShift;
uniform vec3 uPal[5];
uniform vec4 uTint;
out vec3 vCol;
const float TAU = 6.2831853;

float h(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
mat2 rot(float t) { float c = cos(t), s = sin(t); return mat2(c, s, -s, c); }
vec3 pal(float t) {
  t = fract(t) * 5.; int i = int(t); float f = smoothstep(0., 1., t - float(i));
  return mix(uPal[i], uPal[(i + 1) % 5], f);
}
// Smooth smoke-like drift: sines bending sines.
vec3 flow(vec3 p, float t) {
  vec3 q = p + .35 * sin(p.yzx * 2.1 + vec3(t * .4, t * .31, t * .37));
  q += .18 * sin(q.zxy * 4.3 + vec3(-t * .5, t * .43, t * .35));
  q += .07 * sin(q.yzx * 9.1 + t * .6);
  return q - p;
}

// Returns position. c is where to look in the palette, e is brightness.
vec3 shape(vec4 cfg, float t, out float c, out float e, out float loose) {
  int id = int(cfg.x + .5);
  float F = cfg.y, T = cfg.z;
  float r1 = h(a.x * 13.1 + a.w * 3.7), r2 = h(a.y * 17.7 + a.z * 5.3), r3 = h(a.z * 11.9 + a.x * 7.1);
  vec3 g = vec3(r1, r2, r3) - .5;                 // small jitter
  float dust = pow(a.w, 9.);                      // a few stragglers wander far off
  vec3 p; e = 1.; loose = 1.;

  if (id == 0) {                                  // jellyfish
    if (a.z < .42) {
      float th = pow(a.x, .8) * 1.95, ph = TAU * a.y;
      if (r3 < .55) ph = TAU * (floor(a.y * F * 4.) + .5 + .1 * g.x) / (F * 4.);   // ribs
      float beat = sin(t * 1.25 - th * 1.4);
      float R = .82 * (1. + .1 * beat * smoothstep(.2, 1.8, th));
      R *= 1. + .09 * cos(F * ph) * smoothstep(.7, 1.9, th);
      p = vec3(sin(th) * cos(ph), cos(th) * .86, sin(th) * sin(ph)) * R;
      p.y += .72;
      p += g * (.02 + dust * .8);
      c = th * .27; e = 1.15; loose = .25;
    } else {
      float inner = step(.72, a.z);
      float n = mix(F * 3., F, inner);
      float k = floor(a.y * n), ph = TAU * (k + .5) / n;
      float s = pow(a.x, .85);
      float len = mix(2.5, 1.9, inner) * (.75 + .35 * h(k + 3.));
      float wave = sin(s * 5.5 - t * 1.25 + k * 1.7) * .3 * s + sin(s * 11. - t * 1.7 + k) * .09 * s;
      ph += T * s * 1.6 + wave;
      float R = mix(.74 * (1. - .35 * s) + .1 * sin(s * 7. - t + k), .2 + .16 * sin(s * 9. - t * 1.1 + k * 2.), inner);
      float wide = mix(.012, .05, inner) + .2 * s * s;
      p = vec3(cos(ph) * R, .52 - s * len, sin(ph) * R) + g * wide * (.35 + 1.6 * a.w * a.w);
      p += g * dust * 1.1 * s;
      if (inner > .5) p.xz += (a.w - .5) * .22 * vec2(-sin(ph), cos(ph)) * (1. - s * .6);   // frilly arms
      c = .42 + s * .62 + inner * .15; e = 1.05 * (1. - .75 * s); loose = .3 + s;
    }
    p *= .92; p.y += .22;
  } else if (id == 1) {                           // veil
    float u = fract(a.x + t * .012), y = (u * 2. - 1.) * 2.3;
    float v = a.y;
    if (r3 < .6) v = (floor(v * 46.) + .5 + g.x * .12) / 46.;                      // threads
    float s = sin((v - .5) * 3.14159);                                              // crowd the edges
    float bend = 1.15 + .5 * sin(y * 1.3 + t * .22);
    float ang = T * y * 1.5 + .9 * sin(y * .9 - t * .2) + s * bend;
    float w = .5 + .26 * sin(y * 1.7 + 1.3 + t * .16);
    float rip = .09 * sin(s * F * 2.2 + y * 3.1 - t * .5);
    p = vec3(.62 * sin(y * 1.15 + t * .17) + .16 * sin(y * 2.6 - t * .23), -y, .35 * cos(y * 1.05 + t * .13));
    p.xz += (w + rip) * vec2(cos(ang), sin(ang)) - w * .55 * vec2(cos(ang - s * bend), sin(ang - s * bend));
    p += g * (.012 + 1.1 * dust);
    c = u * .85 + s * .13; e = 1.1 * smoothstep(0., .12, u) * smoothstep(1., .82, u); loose = .55;
  } else if (id == 2) {                           // spiral
    float r = pow(a.x, .66) * 1.95, arm = floor(a.y * F);
    float spread = (r1 + r2 + r3 - 1.5) * (r3 < .42 ? 1.7 : .5 - .1 * r) + (a.w - .5) * .12;
    float ang = arm * TAU / F + T * 3.4 * pow(r + .05, .72) + spread * .75 / (.35 + r * .6) - t * .11;
    float rr = r + g.y * .16;
    p = vec3(cos(ang) * rr, g.z * (.07 + .55 * exp(-r * 3.2)) + dust * g.x, sin(ang) * rr);
    c = r * .42; e = 1.25 * (1.25 - r * .42) * (.5 + .5 * exp(-spread * spread * 14.)); loose = .5;
  } else if (id == 3) {                           // flower: rings of petals opening forever
    const float N = 9.;
    float n = floor(a.x * N), life = fract((n + .5) / N + t * .014), dir = mod(n, 2.) * 2. - 1.;
    float ph = TAU * a.y, turn = dir * t * .045 + T * life * 1.7 * dir;
    float petal = abs(cos(ph * F * .5));
    float R = pow(life, 1.25) * 1.95;
    float edge = r3 < .5 ? 1. : mix(.55, 1., sqrt(a.z));                           // outline, then veins
    if (r3 >= .5) { ph = (floor(ph / TAU * F * 8.) + .5) / (F * 8.) * TAU; petal = abs(cos(ph * F * .5)); }
    float rad = R * (.56 + .5 * pow(petal, .7)) * edge;
    p = vec3(cos(ph + turn) * rad, sin(ph + turn) * rad, .34 * sin(rad * 3.6 - t * .55) + .3 * petal * life * edge - .25 * life);
    p += g * (.014 + .8 * dust);
    c = life * 1.1 + petal * .16; e = 1.05 * smoothstep(0., .14, life) * smoothstep(1., .72, life); loose = .5;
  } else if (id == 4) {                           // torus: a net woven from two windings
    float dir = r3 < .5 ? 1. : -1., lines = F * 4.;
    float u = TAU * a.x, wind = floor(T * 3. + .5);
    float w = TAU * (floor(a.y * lines) + .5) / lines + dir * u * wind + t * .16;
    if (a.z < .2) w = TAU * a.y * 1.;                                               // faint skin
    float r = .56 * (1. + .16 * sin(F * u + t * .5));
    float R = 1.12 + .05 * sin(t * .4);
    p = vec3((R + r * cos(w)) * cos(u + t * .06), r * sin(w), (R + r * cos(w)) * sin(u + t * .06));
    p += g * (.014 + .9 * dust);
    c = .5 + .5 * sin(w) * .55 + u / TAU; e = a.z < .2 ? .5 : .95; loose = .4;
  } else {                                        // serpents: two snakes climbing each other
    float s = a.x, side = floor(a.y * 2.), y = (s * 2. - 1.) * 1.7;
    float ang = T * y * 2.3 + side * 3.14159 - t * .22, dir = r3 < .5 ? 1. : -1.;
    float body = .235 * smoothstep(0., .4, s) * (1. - .55 * smoothstep(.93, 1., s)) * (1. + .28 * smoothstep(.86, .93, s));
    float w = TAU * (floor(fract(a.y * 2.) * F * 2.) + .5) / (F * 2.) + dir * s * 34.;   // diamond scales
    if (a.z < .1) w = TAU * a.z / .1;
    vec3 ax = vec3(cos(ang), 0., sin(ang)), up = normalize(vec3(-sin(ang) * T * .95, 1., cos(ang) * T * .95));
    vec3 q = normalize(cross(up, ax));
    p = ax * (.5 + .07 * sin(y * 3. - t * .7)) + vec3(0., y, 0.) + body * (ax * cos(w) + q * sin(w));
    p += g * (.012 + 1.1 * dust);
    c = s * .8 + side * .5 + .1 * sin(w); e = 1.; loose = .35;
  }
  return p;
}

vec3 place(vec4 cfg, float t, out float c, out float e) {
  float loose;
  vec3 p = shape(cfg, t, c, e, loose);
  p += flow(p * .9, t * .8) * uMelt * (.55 + .75 * loose);
  p.xz *= rot(uRot.x); p.yz *= rot(uRot.y);
  float M = floor(cfg.w + .5);                    // kaleidoscope: turn and flip copies around the view
  if (M > 1.5) {
    float k = floor(h(a.w * 31.7 + a.y * 9.1) * M);
    if (h(a.z * 23.3 + a.x * 8.7) > .5) p.x = -p.x;
    p.xy *= rot(k * TAU / M);
    c += .06 * k;
  }
  return p;
}

void main() {
  float c, e, size = 1.; vec3 p;
  int id = gl_VertexID;
  if (id % 380 == 0) {                              // loose dust, always falling
    p = vec3((a.x - .5) * 7., 3. - mod(a.y * 6. + uTime * (.05 + .1 * a.z), 6.), (a.z - .5) * 4.);
    p.x += .12 * sin(uTime * .4 + a.w * 40.);
    c = a.w; e = 1.6; size = 1.5;
  } else {
    p = place(uTo, uTime, c, e);
    if (uMix < 1.) {
      float c0, e0; vec3 p0 = place(uFrom, uTime, c0, e0);
      float m = smoothstep(0., 1., clamp(uMix * 1.5 - a.w * .5, 0., 1.));           // stragglers arrive last
      p = mix(p0, p, m) + sin(m * 3.14159) * .35 * (vec3(a.x, a.y, a.z) - .5);
      c = mix(c0, c, m); e = mix(e0, e, m);
    }
  }
  float depth = 4.6 - p.z;
  float fit = clamp(uAspect * 1.25, .62, 1.);
  vec2 s = vec2(p.x, p.y + .12) * 2.05 * fit / depth;
  vec2 d = s - uMouse * vec2(uAspect, 1.);
  s += normalize(d + 1e-4) * exp(-dot(d, d) * 16.) * .13 * uPush;
  gl_Position = vec4(s.x / uAspect, s.y, 0., 1.);

  float px = uPoint * (.75 + .9 * a.w * a.w) * size * 4.6 / depth;
  float glow = 1.;
  if (id % 290 == 1) { px *= 7.; glow = .05; }     // soft out-of-focus specks
  gl_PointSize = max(1., px * uDpr);
  float shrink = min(1., px * uDpr);
  vec3 col = mix(pal(c - uShift), uTint.rgb, uTint.a);
  float near = clamp(1.25 - (depth - 4.6) * .3, .35, 1.7);
  vCol = col * e * near * glow * shrink * shrink * uGain;
}`;

const FRAG = `#version 300 es
precision highp float;
in vec3 vCol; out vec4 o;
void main() { float d = length(gl_PointCoord - .5) * 2.; o = vec4(vCol * smoothstep(1., .25, d), 1.); }`;

const QUAD = `#version 300 es
out vec2 uv;
void main() { uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(uv * 2. - 1., 0., 1.); }`;

// Small blurred copy of the picture that remembers earlier frames, which is both glow and trails.
const ECHO = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D uScene, uPrev; uniform vec2 uPx; uniform float uKeep;
void main() {
  vec3 now = vec3(0.); float sum = 0.;
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
    float w = exp(-float(x * x + y * y) * .3); now += w * texture(uScene, uv + vec2(x, y) * uPx * .8).rgb; sum += w;
  }
  vec2 q = (uv - .5) * .9965; float a = .0016; q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q + .5;
  vec3 old = vec3(0.);
  for (int i = 0; i < 4; i++) old += texture(uPrev, q + (vec2(i & 1, i >> 1) - .5) * uPx * 1.7).rgb;
  o = vec4(now / sum * (1. - uKeep) + old * .25 * uKeep, 1.);
}`;

const SHOW = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D uScene, uEcho; uniform float uTrail;
float n(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec3 c = texture(uScene, uv).rgb + texture(uEcho, uv).rgb * (.9 + 1.3 * uTrail);
  float l = max(c.r, max(c.g, c.b)) + 1e-5;
  vec3 hue = c / l; float m = 1. - exp(-l * 1.35);
  c = mix(hue * m, 1. - exp(-c * 1.35), .35) + smoothstep(1.6, 7., l) * .35;   // keep colour, let the core go white
  o = vec4(pow(c, vec3(.88)) + (n(gl_FragCoord.xy) - .5) / 255., 1.);
}`;

const $ = (id) => document.getElementById(id);
const canvas = $('sky');
const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
const still = matchMedia('(prefers-reduced-motion: reduce)');
const rgb = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 1.6);

/* ---------- settings ---------- */

function load() {
  const s = { ...DEFAULTS };
  try {
    const saved = JSON.parse(localStorage.getItem('sky')) || {};
    if (SHAPES[saved.shape]) s.shape = saved.shape;
    if (PALETTES[saved.palette]) s.palette = saved.palette;
    Object.assign(s, shapeDefaults(s.shape));
    for (const { id, min, max } of SLIDERS) if (Number.isFinite(saved[id])) s[id] = Math.min(max, Math.max(min, saved[id]));
  } catch { /* nothing saved, or storage is off */ }
  return s;
}
const set = load();
const save = () => { try { localStorage.setItem('sky', JSON.stringify(set)); } catch { /* fine */ } };
const config = () => [set.shape, set.folds, set.twist, set.mirrors];

const view = { yaw: 0.4, pitch: 0, vy: 0, tilt: SHAPES[set.shape].tilt, melt: set.melt, shift: 0, mouse: [0, 0], push: 0, pushGoal: 0, tint: [1, 1, 1, 0], tintGoal: 0, pal: PALETTES[set.palette].stops.map(rgb) };
let from = config(), to = config(), mix = 1, time = 20;

function morph() {
  if (mix >= 1) { from = to; mix = still.matches ? 1 : 0; }
  to = config();
  save(); wake();
}

/* ---------- controls ---------- */

function radios(box, name, list, onPick) {
  list.forEach((item, i) => {
    const l = document.createElement('label'); l.className = 'pick';
    const input = Object.assign(document.createElement('input'), { type: 'radio', name, value: i });
    const span = document.createElement('span'); span.textContent = item.name;
    l.append(input, span); box.append(l);
    input.addEventListener('change', () => onPick(i));
  });
}
radios($('shapes'), 'shape', SHAPES, (i) => { set.shape = i; Object.assign(set, shapeDefaults(i)); sync(); morph(); });
radios($('colors'), 'palette', PALETTES, (i) => { set.palette = i; save(); wake(); });
for (const s of SLIDERS) {
  const l = document.createElement('label'); l.className = 'slide';
  const input = Object.assign(document.createElement('input'), { type: 'range', id: 's-' + s.id, min: s.min, max: s.max, step: s.step });
  l.append(s.name, input); $('sliders').append(l);
  input.addEventListener('input', () => {
    set[s.id] = +input.value;
    if (s.id === 'folds' || s.id === 'mirrors') morph();
    else { if (s.id === 'twist') { to = config(); if (mix >= 1) from = to; } save(); wake(); }
  });
}
function sync() {
  document.querySelector(`[name=shape][value="${set.shape}"]`).checked = true;
  document.querySelector(`[name=palette][value="${set.palette}"]`).checked = true;
  for (const s of SLIDERS) $('s-' + s.id).value = set[s.id];
}
$('toggle').addEventListener('click', () => {
  const open = $('panel').hidden;
  $('panel').hidden = !open;
  $('toggle').setAttribute('aria-expanded', open);
  $('toggle').textContent = open ? 'Close' : 'Edit shape';
});
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('panel').hidden) { $('toggle').click(); $('toggle').focus(); } });
$('panel').addEventListener('submit', (e) => e.preventDefault());
$('random').addEventListener('click', () => {
  const r = (a, b) => a + Math.random() * (b - a);
  set.shape = (set.shape + 1 + Math.floor(Math.random() * (SHAPES.length - 1))) % SHAPES.length;
  set.palette = Math.floor(Math.random() * PALETTES.length);
  set.folds = Math.round(r(2, 12));
  set.mirrors = Math.random() < 0.4 ? 1 : Math.round(r(2, 8));
  set.twist = +r(0.3, 1.8).toFixed(2); set.melt = +(Math.random() ** 1.5 * 0.8).toFixed(2); set.trails = +r(0.2, 0.9).toFixed(2);
  sync(); morph();
});
$('reset').addEventListener('click', () => { const { shape, palette } = set; Object.assign(set, DEFAULTS, shapeDefaults(shape), { shape, palette }); sync(); morph(); });
sync();

const pointers = new Map();
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, [e.clientX, e.clientY]); });
canvas.addEventListener('pointermove', (e) => {
  view.mouse = [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / canvas.clientHeight * 2];
  view.pushGoal = 1;
  const last = pointers.get(e.pointerId);
  if (last && pointers.size === 1) {
    const dx = (e.clientX - last[0]) * 0.006;
    view.yaw -= dx; view.vy = -dx * 0.5;
    view.pitch = Math.max(-1.5, Math.min(1.5, view.pitch + (e.clientY - last[1]) * 0.006));
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
  }
  wake();
});
const lift = (e) => { pointers.delete(e.pointerId); if (e.pointerType !== 'mouse') view.pushGoal = 0; };
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
canvas.addEventListener('pointerleave', () => { view.pushGoal = 0; });
for (const a of document.querySelectorAll('nav a')) {
  const on = () => { view.tint = [...rgb(a.style.getPropertyValue('--c').trim()), view.tint[3]]; view.tintGoal = 0.8; wake(); };
  const off = () => { view.tintGoal = 0; wake(); };
  a.addEventListener('pointerenter', on); a.addEventListener('focus', on);
  a.addEventListener('pointerleave', off); a.addEventListener('blur', off);
}

/* ---------- drawing ---------- */

let wake = () => {};
if (gl) start(); else $('edit').hidden = true;   // no WebGL2: a quiet black page that still links out

function start() {
  const MAX = innerWidth < 700 ? 110000 : 220000;
  let count = MAX, R, frame = 0, last = 0, slow = 0, seen = 0;

  function program(vs, fs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
    return { p, u };
  }

  function setup() {
    const hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    R = { hdr, dots: program(VERT, FRAG), echo: program(QUAD, ECHO), show: program(QUAD, SHOW), empty: gl.createVertexArray(), vao: gl.createVertexArray(), w: 0, h: 0 };
    const seeds = new Float32Array(MAX * 4);
    for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
    gl.bindVertexArray(R.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    size();
  }

  function target(w, h) {
    const tex = gl.createTexture(), fb = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (R.hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    return { tex, fb, w, h };
  }

  function size() {
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (!cw || !ch) return;
    const dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / (cw * ch)));   // keep 4K screens smooth
    const w = Math.round(cw * dpr), h = Math.round(ch * dpr);
    if (w === R.w && h === R.h) return;
    for (const t of [R.scene, R.a, R.b]) if (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); }
    canvas.width = w; canvas.height = h;
    Object.assign(R, { w, h, dpr, scene: target(w, h) });
    const q = Math.max(1, Math.round(h / 270));
    R.a = target(Math.ceil(w / q), Math.ceil(h / q)); R.b = target(Math.ceil(w / q), Math.ceil(h / q));
  }

  const bind = (unit, tex, loc) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(loc, unit); };

  function draw(dt) {
    const ease = (rate) => 1 - Math.exp(-dt * rate);
    time += dt * set.speed;
    mix = Math.min(1, mix + dt / 2.6);
    view.yaw += view.vy; view.vy *= Math.exp(-dt * 3);
    if (SHAPES[set.shape].faces) {
      const off = view.yaw - 0.45 * Math.sin(time * 0.17);
      if (!pointers.size) view.yaw -= (off - Math.round(off / 6.2832) * 6.2832) * ease(0.7);
    } else view.yaw += dt * 0.07 * set.speed;
    if (PALETTES[set.palette].cycles) view.shift += dt * 0.012 * set.speed;
    else view.shift -= (view.shift - Math.round(view.shift)) * ease(1.5);
    view.tilt += (SHAPES[set.shape].tilt - view.tilt) * ease(1.6);
    view.melt += (set.melt - view.melt) * ease(3);
    view.push += (view.pushGoal - view.push) * ease(4);
    view.tint[3] += (view.tintGoal - view.tint[3]) * ease(3);
    const goal = PALETTES[set.palette].stops.map(rgb);
    view.pal = view.pal.map((c, i) => c.map((v, j) => v + (goal[i][j] - v) * ease(2.5)));

    const { dots, echo, show } = R;
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.scene.fb); gl.viewport(0, 0, R.w, R.h);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(dots.p); gl.bindVertexArray(R.vao);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    const u = dots.u, f = gl.uniform1f.bind(gl);
    f(u.uTime, time); f(u.uMix, mix); f(u.uMelt, view.melt); f(u.uAspect, R.w / R.h); f(u.uDpr, R.dpr); f(u.uPush, view.push); f(u.uShift, view.shift % 1);
    // Same overall brightness whatever the screen size or particle count.
    const area = R.w * R.h / (R.dpr * R.dpr);
    f(u.uPoint, Math.min(1.7, Math.max(1.05, Math.sqrt(area) / 700)));
    f(u.uGain, 0.42 * Math.min(2.2, (220000 / count) * Math.min(1.3, area / 1.1e6 + 0.2)));
    gl.uniform4fv(u.uFrom, from); gl.uniform4fv(u.uTo, to);
    gl.uniform2f(u.uRot, view.yaw, view.tilt + view.pitch); gl.uniform2fv(u.uMouse, view.mouse);
    gl.uniform3fv(u.uPal, view.pal.flat()); gl.uniform4fv(u.uTint, view.tint);
    gl.drawArrays(gl.POINTS, 0, count);

    gl.disable(gl.BLEND); gl.bindVertexArray(R.empty);
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.b.fb); gl.viewport(0, 0, R.b.w, R.b.h);
    gl.useProgram(echo.p);
    bind(0, R.scene.tex, echo.u.uScene); bind(1, R.a.tex, echo.u.uPrev);
    gl.uniform2f(echo.u.uPx, 1 / R.b.w, 1 / R.b.h);
    f(echo.u.uKeep, dt ? Math.pow(0.8 + 0.17 * set.trails, dt * 60) : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    [R.a, R.b] = [R.b, R.a];

    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, R.w, R.h);
    gl.useProgram(show.p);
    bind(0, R.scene.tex, show.u.uScene); bind(1, R.a.tex, show.u.uEcho); f(show.u.uTrail, set.trails);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function tick(now) {
    const ms = now - last; last = now;
    // Drop particles on machines that can't keep up.
    if (++seen > 40 && ms < 250) { slow = slow * 0.95 + ms * 0.05; if (slow > 26 && count > 40000) { count = Math.round(count * 0.8); seen = 0; slow = 0; } }
    draw(Math.min(0.05, ms / 1000));
    frame = requestAnimationFrame(tick);
  }

  // Reduced motion: hold still, but answer when someone changes something.
  function settle() {
    frame = 0; mix = 1;
    view.tilt = SHAPES[set.shape].tilt; if (SHAPES[set.shape].faces && !pointers.size) view.yaw = 0.2; if (!PALETTES[set.palette].cycles) view.shift = 0; view.melt = set.melt; view.vy = 0; view.push = 0; view.tint[3] = view.tintGoal; view.pal = PALETTES[set.palette].stops.map(rgb);
    draw(0);
  }
  wake = () => { if (still.matches && !frame) frame = requestAnimationFrame(settle); };
  function play() {
    cancelAnimationFrame(frame); frame = 0; last = performance.now(); seen = 0; slow = 0;
    if (still.matches) wake(); else frame = requestAnimationFrame(tick);
  }

  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(frame); frame = 0; });
  canvas.addEventListener('webglcontextrestored', () => { setup(); play(); });
  addEventListener('resize', () => { size(); wake(); });
  still.addEventListener('change', play);
  setup(); play();
  window.sky = { stats: () => ({ count, hdr: R.hdr, slow: +slow.toFixed(1), w: R.w, h: R.h, mix, error: gl.getError() }) };
}
