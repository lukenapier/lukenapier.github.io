import { land, W, H } from './personal/land.js';

// A cloud of particles that folds itself into shapes. Every position is worked out on the GPU
// from four random numbers per particle, so nothing is simulated or stored between frames.

// Other files steer it through the exported `sky`: dive into another scene, change shape, place galaxies.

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
// Shapes that only exist inside the miniverses, numbered after the ones above.
export const SHAPE = { jellyfish: 0, veil: 1, spiral: 2, flower: 3, torus: 4, serpents: 5, cube: 6, chess: 7, board: 8, eye: 9, globe: 10, hole: 11 };
// cycles: colours slowly travel along the shape.
export const PALETTES = [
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

// Chess pieces. Turned ones are an outline spun around: [radius, height] from foot to crown.
const TURNED = [
  [[0, -1], [.62, -1], [.64, -.84], [.52, -.76], [.5, -.68], [.3, -.52], [.2, -.1], [.2, .12], [.38, .2], [.38, .26], [.2, .32], [.34, .46], [.4, .64], [.34, .84], [.18, .96], [0, 1]],
  [[0, -1.3], [.66, -1.3], [.68, -1.14], [.54, -1.06], [.52, -.96], [.3, -.76], [.19, -.2], [.2, .3], [.42, .38], [.42, .46], [.24, .52], [.36, .68], [.38, .86], [.28, 1.08], [.1, 1.24], [.1, 1.32], [0, 1.4]],
  [[0, -1.1], [.68, -1.1], [.7, -.92], [.58, -.84], [.55, -.72], [.38, -.56], [.33, -.1], [.36, .4], [.54, .5], [.54, .98], [.38, .98], [.38, .78], [0, .78]],
  [[0, -1.45], [.7, -1.45], [.72, -1.26], [.58, -1.18], [.54, -1.06], [.32, -.84], [.2, -.2], [.23, .5], [.46, .58], [.46, .66], [.26, .74], [.34, .98], [.52, 1.26], [.4, 1.2], [.2, 1.3], [.13, 1.42], [0, 1.48]],
  [[0, -1.5], [.7, -1.5], [.72, -1.3], [.58, -1.22], [.55, -1.1], [.33, -.88], [.22, -.2], [.25, .5], [.48, .58], [.48, .66], [.28, .74], [.36, .98], [.48, 1.18], [.44, 1.24], [.2, 1.34], [0, 1.36]],
];
const LATHE = 20;
// Spread the points by surface area, so wide parts don't look thinner than narrow ones.
const lathe = TURNED.flatMap((line) => {
  const at = [0]; for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]]; at.push(at[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1]) * (.25 + (a[0] + b[0]) / 2)); }
  const out = [];
  for (let k = 0; k < LATHE; k++) { const d = at.at(-1) * k / (LATHE - 1); let i = 1; while (i < at.length - 1 && at[i] < d) i++; const f = (d - at[i - 1]) / (at[i] - at[i - 1]); out.push(line[i - 1][0] + (line[i][0] - line[i - 1][0]) * f, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * f); }
  return out;
});
// The knight is cut from a flat outline and puffed up: outline x y, then the middle of the body next to it.
const HORSE = [
  [-.34, -.62, 0, -.5], [-.3, -.35, .02, -.35], [-.14, -.1, .08, -.15], [-.06, .1, .12, .05], [-.24, .06, .08, .25], [-.42, .0, -.2, .3], [-.56, -.06, -.42, .2], [-.74, .0, -.55, .2], [-.8, .16, -.55, .26],
  [-.7, .36, -.45, .34], [-.5, .6, -.3, .5], [-.3, .82, -.12, .64], [-.24, .98, -.08, .74], [-.2, 1.2, -.1, .9], [-.04, 1.02, .02, .74], [.16, .96, .1, .66], [.38, .78, .2, .5], [.52, .5, .28, .3],
  [.58, .18, .3, .08], [.56, -.14, .26, -.15], [.48, -.42, .18, -.38], [.42, -.62, .1, -.5], [.2, -.66, .06, -.52], [-.1, -.66, 0, -.52],
].flat();

const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec4 a;
uniform float uTime, uMix, uMelt, uAspect, uDpr, uGain, uPoint;
uniform vec4 uFrom, uTo;      // shape, folds, twist, mirrors
uniform vec2 uRot, uMouse;
uniform float uPush, uShift, uZoom, uLift, uWakeOn;
uniform sampler2D uWake;
uniform vec3 uPal[5];
uniform vec4 uTint;
uniform float uCam, uSuck, uSwirl, uPulse, uOpen, uTurn, uAct, uPinN;
uniform vec2 uLathe[${LATHE * 5}];
uniform vec4 uHorse[24], uPins[24];
uniform sampler2D uLand;
uniform vec4 uSun;            // where the sun stands over the globe, and 1 when it counts
out vec3 vCol;
vec3 gCol, gN; float gOwn, gSolid;   // a shape can bring its own colour, and a surface direction so its back stays dim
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

vec3 quarter(vec3 v, int ax, float s, float c) {
  if (ax == 0) return vec3(v.x, c * v.y - s * v.z, s * v.y + c * v.z);
  if (ax == 1) return vec3(c * v.x + s * v.z, v.y, c * v.z - s * v.x);
  return vec3(c * v.x - s * v.y, s * v.x + c * v.y, v.z);
}
vec3 lathed(int row, float u, float ph, out vec3 n) {
  float k = clamp(u, 0., .9999) * ${LATHE - 1}.; int i = row * ${LATHE} + int(k);
  vec2 A = uLathe[i], B = uLathe[i + 1], q = mix(A, B, fract(k)), d = normalize(B - A + 1e-5);
  n = vec3(d.y * cos(ph), -d.x, d.y * sin(ph));
  return vec3(q.x * cos(ph), q.y, q.x * sin(ph));
}
vec3 piece(int k, float r3, float r2, out vec3 n) {       // pawn, knight, bishop, rook, queen, king
  float ph = TAU * a.y, u = a.x;
  if (r3 < .3) ph = TAU * (floor(a.y * 24.) + .5) / 24.;
  else if (r3 < .55) u = (floor(a.x * 34.) + .5) / 34.;
  if (k == 1) {
    if (a.x < .32) { vec3 p = lathed(3, a.x * 1.15, ph, n); p.y += .22; return p; }
    float s = (a.x - .32) / .68 * 24.; int i = int(s);
    vec4 H = mix(uHorse[i], uHorse[(i + 1) % 24], fract(s));
    float q = r3 < .3 ? 1. : r3 < .55 ? (floor(r2 * 5.) + .5) / 5. : sqrt(r2), z = sqrt(max(0., 1. - q * q)) * (a.y < .5 ? 1. : -1.);
    vec2 xy = mix(H.zw, H.xy, q);
    n = normalize(vec3((H.xy - H.zw) * q * 2., z).xyz + vec3(0., 0., z));
    return vec3(xy.x, xy.y * 1.08 - .08, z * .27);
  }
  int row = k == 0 ? 0 : k - 1;
  vec3 p = lathed(row, u, ph, n);
  if (k == 3 && p.y > .74) p.y -= .2 * step(0., cos(ph * 6.));                     // battlements
  if (k == 4 && p.y > 1.05 && p.y < 1.29) p.y += .1 * cos(ph * 8.);                // points of the crown
  if (k == 2 && abs(p.y - .9 - p.x * .9) < .05 && p.x > 0.) p.xz *= .6;            // the cut in the hat
  if (k == 5 && a.x > .955) { float w = (r2 - .5); p = a.y < .5 ? vec3(w * .34, 1.6, 0.) : vec3(0., 1.56 + w * .44, 0.); p += .05 * (vec3(r3, a.z, a.w) - .5); n = vec3(0., 0., 1.); }
  return p;
}

// Returns position. c is where to look in the palette, e is brightness.
vec3 shape(vec4 cfg, float t, out float c, out float e, out float loose) {
  int id = int(cfg.x + .5);
  float F = cfg.y, T = cfg.z;
  float r1 = h(a.x * 13.1 + a.w * 3.7), r2 = h(a.y * 17.7 + a.z * 5.3), r3 = h(a.z * 11.9 + a.x * 7.1);
  vec3 g = vec3(r1, r2, r3) - .5;                 // small jitter
  float dust = pow(a.w, 9.);                      // a few stragglers wander far off
  vec3 p; e = 1.; loose = 1.; gCol = vec3(0.); gOwn = 0.; gSolid = 0.; gN = vec3(0., 0., 1.);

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
  } else if (id == 6) {                           // a 3x3 cube that scrambles itself and then solves itself
    float f = floor(a.y * 6.), sg = mod(f, 2.) * 2. - 1.; int ax = int(f * .5);
    vec2 cell = floor(vec2(a.x, a.z) * 3.) - 1., q = fract(vec2(a.x, a.z) * 3.) * 2. - 1.;
    if (r3 < .5) { float m = max(abs(q.x), abs(q.y)); q /= mix(m, 1., r2 * .12); }   // crisp sticker edges
    else if (r3 < .62) q *= .35;
    q *= 1. - .08 * dot(q * q, q.yx * q.yx);
    vec2 w = cell + q * .41;
    vec3 v = ax == 0 ? vec3(sg * 1.5, w) : ax == 1 ? vec3(w.y, sg * 1.5, w.x) : vec3(w, sg * 1.5);
    vec3 cl = ax == 0 ? vec3(sg, cell) : ax == 1 ? vec3(cell.y, sg, cell.x) : vec3(cell, sg);
    vec3 nn = ax == 0 ? vec3(sg, 0., 0.) : ax == 1 ? vec3(0., sg, 0.) : vec3(0., 0., sg);
    float T0 = mod(uTurn, 21.); int k = int(T0); float fr = smoothstep(.05, .85, fract(T0));
    for (int i = 0; i < 20; i++) {
      if (i > k) break;
      int j = i < 10 ? i : 19 - i; int mx = (j * 2 + j / 3) % 3;
      float layer = h(float(j) + 2.3) > .5 ? 1. : -1., dir = (h(float(j) + 7.7) > .5 ? 1. : -1.) * (i < 10 ? 1. : -1.);
      if (abs(cl[mx] - layer) > .5) continue;
      float an = (i < k ? 1. : fr) * 1.5707963 * dir, sn = sin(an), cs = cos(an);
      v = quarter(v, mx, sn, cs); nn = quarter(nn, mx, sn, cs);
      if (i < k) cl = floor(quarter(cl, mx, sn, cs) + .5);
    }
    p = v * .62 + g * (.008 + dust * .7); gN = nn; gSolid = 1.;
    gCol = f < .5 ? vec3(1., .28, .02) : f < 1.5 ? vec3(1., .02, .07) : f < 2.5 ? vec3(1., .78, .05) : f < 3.5 ? vec3(.72, .8, 1.) : f < 4.5 ? vec3(.02, .28, 1.) : vec3(.02, .85, .25);
    gOwn = .94; c = f / 6.; e = .92; loose = .05;
  } else if (id == 7) {                           // chess pieces turning into each other
    if (a.w < .13) {                              // a board of light under them
      float cx = floor(a.x * 8.), cz = floor(a.z * 4.) * 2. + mod(cx, 2.);
      vec2 q = vec2(fract(a.x * 8.), fract(a.z * 4.)) - .5; if (r3 < .4) q /= 2. * max(abs(q.x), abs(q.y));
      p = vec3((cx - 3.5 + q.x * .88) * .44, -1.5, (cz - 3.5 + q.y * .88) * .44) + g * .01;
      c = .62 + .05 * cx; e = .9 * smoothstep(2.3, .6, length(p.xz)); loose = .1;
    } else {
      float T0 = uTurn / 3.6, m = clamp((fract(T0) - .68) / .32 * 1.5 - a.w * .5, 0., 1.); int k = int(mod(floor(T0), 6.));
      m = m * m * (3. - 2. * m);
      vec3 n1, n2; p = piece(k, r3, r2, n1);
      if (m > 0.) { vec3 p2 = piece((k + 1) % 6, r3, r2, n2); float an = sin(m * 3.14159); p = mix(p, p2, m); p.xz *= rot(an * 1.4 + p.y * an); p.xz *= 1. + an * .35 * (a.z + .2); n1 = mix(n1, n2, m); }
      p += g * (.012 + dust * .8); gN = n1; gSolid = .9 * (1. - sin(m * 3.14159) * .7);
      c = .1 + .18 * p.y; e = 1.05; loose = .06;
    }
    p *= .98; p.y += .06;
  } else if (id == 8) {                           // a longboard carving
    float lean = sin(t * .9) * .24, air = sin(3.14159 * smoothstep(.05, .75, uAct)), roll = lean + TAU * smoothstep(.1, .68, uAct);
    if (a.z < .56) {
      float u = a.x * 2. - 1., s = r3 < .34 ? sign(a.y - .5) : a.y * 2. - 1.;
      if (r3 > .34 && r3 < .6) s = (floor(a.y * 9.) + .5) / 4.5 - 1.;
      float au = abs(u), hw = .47 * sqrt(max(0., 1. - pow(au, 7.))) * (.8 + .2 * cos(u * 6.2));
      p = vec3(u * 1.72, .05 * s * s + .24 * smoothstep(.74, 1., au) - .05 * cos(u * 1.57), s * hw);
      p.y -= (r2 < .5 ? .05 : 0.) * (1. - step(.34, r3) * .3); c = .05 + u * .1 + abs(s) * .14; e = 1.; loose = .05;
    } else if (a.z < .8) {
      float k = floor(a.x * 4.), sx = mod(k, 2.) * 2. - 1., sz = floor(k * .5) * 2. - 1., v = fract(a.x * 4.);
      float an = TAU * v, rad = .19, zz = (a.y - .5) * .2;
      if (r3 < .4) { an = TAU * (floor(v * 5.) + .5) / 5.; rad *= r2; zz = .1 * sz; } else if (r3 < .7) zz = .1 * sign(a.y - .5);
      an -= uTurn * 5.;
      p = vec3(sx * 1.08 + cos(an) * rad, -.3 + sin(an) * rad, sz * .46 + zz + sx * sin(t * .9) * .05); c = .5; e = 1.2; loose = .05;
    } else if (a.z < .85) {
      float sx = a.x < .5 ? -1. : 1.; p = vec3(sx * 1.08 + g.x * .09, -.3 + .22 * (r2 < .35 ? a.y : 0.), (r2 < .35 ? g.y * .2 : a.y * .86 - .43)); c = .8; e = .9; loose = .05;
    } else {                                      // the road going by
      float lane = floor(a.x * 34.); float x = 2.9 - mod(h(lane) * 5.8 + a.y * .9 + uTurn * (1.1 + h(lane + 9.)), 5.8);
      p = vec3(x, -.56, (h(lane + 3.) - .5) * 3.4); p += g * .02; c = .62 + .3 * h(lane); e = .55 * a.y * smoothstep(2.9, 1.6, abs(x)); loose = .1;
      air = 0.; roll = 0.;
    }
    p.y += .25; p.zy *= rot(roll); p.y += air * .95 - .2; p += g * (.01 + dust * .8);
    if (a.z < .85) p.xz *= rot(sin(t * .9 - .7) * .2);
    p *= mix(.84, .98, clamp(uAspect, 0., 1.));
  } else if (id == 9) {                           // a cosmic eye: threads combed out of a black pupil, lids braided from streams of stars
    float op = uOpen * (1. - .96 * smoothstep(.985, 1., sin(t * .7)) * step(.5, uOpen));
    vec2 look = uMouse * vec2(.2, .1) * uPush + .035 * vec2(sin(t * .4), cos(t * .31));
    float up = mix(-.42, 1., op), dn = mix(.5, 1., op);
    if (a.z < .52) {                              // iris
      float N = 190., k = floor(a.y * N), hk = h(k + .5), s = a.z < .44 ? pow(a.x, 1.35) : .5 + .6 * a.x;
      float ph = TAU * (k + hk) / N, rim = .43 + .025 * sin(t * .9) + .05 * uPulse, lit = .5 + .5 * cos(ph + .62); lit *= lit;
      float R = rim + (.3 + .3 * hk + .16 * lit) * s;
      ph += s * (.075 * sin(ph * 9. + t * .12) + .04 * sin(ph * 23. - t * .2)) + s * s * .085 * sin(s * 7. + k * .9 - t * .8);   // combed into locks, loose at the tips
      p = vec3(vec2(cos(ph) * 1.03, sin(ph) * .97) * R + look * (1. - .3 * s), .12 * (1. - s)) + g * (.004 + .012 * s);
      vec3 warm = s < .3 ? mix(vec3(1., .8, .66), vec3(1., .3, .03), s / .3) : s < .62 ? mix(vec3(1., .3, .03), vec3(.95, .72, .08), (s - .3) / .32) : mix(vec3(.95, .72, .08), vec3(.04, .9, .42), min(1., (s - .62) / .35));
      vec3 cool = s < .45 ? mix(vec3(.5, .2, .55), vec3(.14, .12, 1.), s / .45) : mix(vec3(.14, .12, 1.), vec3(0., .7, 1.), min(1., (s - .45) / .5));
      gCol = mix(cool, warm, smoothstep(.12, .6, lit + .16 * sin(ph * 5.))); gOwn = 1.;
      e = (.5 + 1.25 * lit) * (1.25 - .8 * min(1., s)) * smoothstep(0., .03, s); if (a.z >= .44) e = r3 < .3 ? 1.9 : .25;   // beads of light past the ends
      if (a.z > .505) { gCol = vec3(.03, .05, .5); R = rim * sqrt(r2) * .98; p = vec3(vec2(cos(TAU * a.y), sin(TAU * a.y)) * R + look, 0.); e = .16 * smoothstep(.1, .43, R); }
      float q = exp(-p.x * p.x * .6);
      e *= smoothstep(.0, .05, (1.02 * q - .14) * up - p.y) * smoothstep(.0, .05, p.y + (1.02 * q - .14) * dn); loose = .03;
    } else {                                      // the lids, and what blows off them
      float top = a.y < .5 ? 1. : -1., n = floor(fract(a.y * 2.) * 22.), hn = h(n + 30. * top), x = (fract(a.x + t * .006 * (.5 + hn) * top) * 2. - 1.) * 3.3;
      float q = exp(-x * x * .6), ax = abs(x), lid = (1.02 * q - .14) * (top > 0. ? up : dn) * top;
      lid += smoothstep(.9, 3., ax) * (.3 * sin(x * 1.5 + top * .8 + t * .1) + .16 * x * .8);
      float wide = .025 + .05 * (.5 + .5 * sin(x * 3.1 + top * 2.)) + .2 * smoothstep(1.1, 3., ax);
      float y = lid + top * wide * .8 + wide * (sin(x * (1.1 + 1.6 * hn) + n * 2.1 + t * .22) + .3 * sin(x * 5. + n - t * .3)), fade = 1.;
      if (a.z > .76) {                            // wisps peeling away
        float j = floor(a.y * 90.), hj = h(j + 3.), x0 = (h(j * 1.7 + 2.) * 2. - 1.) * 2.5, s = pow(a.x, .8), side = a.y < .5 ? 1. : -1.; q = exp(-x0 * x0 * .6);
        float base = (1.02 * q - .14) * (side > 0. ? up : dn) * side + smoothstep(.9, 3., abs(x0)) * (.3 * sin(x0 * 1.5 + side * .8 + t * .1) + .128 * x0);
        float sway = s * s * (.55 * sin(hj * 9. + t * .16) + .3 * x0) + .1 * s * sin(s * 6. + j - t * .5);
        x = x0 + sway + (a.w - .5) * .26 * s + s * .16 * (floor(r2 * 5.) / 4. - .5); y = base + side * s * (.45 + 1.05 * hj) + .07 * s * sin(s * 8. + j * 2. + t * .4 + r2); fade = .85 * pow(1. - s, 1.1);
      }
      p = vec3(x, y, -.12 - .1 * hn) + g * (.009 + .03 * smoothstep(1., 3., ax));
      c = x * .21 + .09 * sin(n * 1.3) + .15 * top + .06 * sin(x * 4.); e = 1.25 * fade * (.55 + .8 * pow(.5 + .5 * sin(x * 2.3 + top * 1.4 + t * .15), 2.)); loose = .25;
      if (r3 < .03) { p += (vec3(r1, r2, a.x) - .5) * 2.4; e = 1.4; }
    }
    if (a.z > .52) p += g * .9 * dust;
    p *= 1.14;
  } else if (id == 10) {                          // the world, with your places on it
    float la, lo; const float GR = 1.42;
    if (uPinN > .5 && a.w < .05) {
      vec4 pin = uPins[int(a.x * uPinN)]; la = pin.x; lo = pin.y; float up = a.y * a.y;
      vec3 d = vec3(cos(la) * sin(lo), sin(la), cos(la) * cos(lo)); gN = d; gSolid = .8;
      p = d * (GR + .34 * up) + g * (.05 * (1. - up) + .012); gCol = pin.z > .5 ? vec3(.62, .3, 1.) : vec3(1., .2, .5); gOwn = 1.; e = 2.; loose = 0.;
    } else {
      bool on = false; float q = a.x, w = a.y;
      for (int i = 0; i < 5; i++) { la = asin(2. * q - 1.); lo = (w * 2. - 1.) * 3.14159; if (texture(uLand, vec2(w, la / 3.14159 + .5)).r > .5) { on = true; break; } q = h(q * 7.13 + a.z + float(i)); w = h(w * 5.7 + a.w + float(i) * 1.7); }
      if (!on) { la = asin(2. * a.x - 1.); if (r3 < .5) la = (floor(a.x * 12.) - 5.5) / 12. * 2.9; else lo = (floor(a.y * 24.) + .5) / 24. * TAU; }
      vec3 d = vec3(cos(la) * sin(lo), sin(la), cos(la) * cos(lo));
      p = d * GR + g * (.012 + .9 * dust); gN = d; gSolid = 1.; c = on ? .18 + la * .16 : .62; e = on ? 1.25 : .28; loose = .03; e *= mix(1., mix(.34, 1.05, smoothstep(-.12, .4, dot(d, uSun.xyz))), uSun.w);
    }
  } else if (id == 11) {                          // down the rabbit hole: you are always falling
    float u = a.x; if (r3 < .4) u = (floor(a.x * 30.) + .5 + .1 * g.x) / 30.;      // rings
    u = fract(u - t * .022); float z = mix(4.3, -15., pow(u, .8)), ph = TAU * a.y;
    if (r3 >= .4 && r3 < .85) ph = TAU * (floor(a.y * F * 4.) + .5 + .15 * g.y) / (F * 4.);     // roots running down the walls
    ph += T * z * .22 + .12 * sin(z * .9 + t * .3);
    float R = 1.5 + .16 * cos(F * ph + z * .7 + t * .2) + .09 * sin(z * 2.3);
    p = vec3(cos(ph) * R, sin(ph) * R, z) + g * (.02 + 1.2 * dust);
    p.xy += smoothstep(2., -15., z) * vec2(1.9 * sin(z * .26 + t * .13), 1.5 * sin(z * .21 + 1.3 - t * .11));
    c = u * 1.25 + .08 * sin(ph * 2.); e = 1.5 * smoothstep(0., .1, u) * smoothstep(1., .55, u); loose = .25;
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
  p *= 1. + .07 * uPulse; e *= 1. + .5 * uPulse;
  p += flow(p * .9, t * .8) * uMelt * (.55 + .75 * loose);
  p.xz *= rot(uRot.x); p.yz *= rot(uRot.y);
  gN.xz *= rot(uRot.x); gN.yz *= rot(uRot.y);
  e *= mix(1., .12 + .95 * smoothstep(-.25, .6, gN.z), gSolid);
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
  float c, e, size = 1., own = 0.; vec3 p, hue = vec3(0.);
  int id = gl_VertexID;
  if (id % 380 == 0) {                              // loose dust, always falling
    p = vec3((a.x - .5) * 7., 3. - mod(a.y * 6. + uTime * (.05 + .1 * a.z), 6.), (a.z - .5) * 4.);
    p.x += .12 * sin(uTime * .4 + a.w * 40.);
    c = a.w; e = 1.6; size = 1.5;
  } else {
    p = place(uTo, uTime, c, e); hue = gCol; own = gOwn;
    if (uMix < 1.) {
      float c0, e0; vec3 p0 = place(uFrom, uTime, c0, e0);
      float m = smoothstep(0., 1., clamp(uMix * 1.5 - a.w * .5, 0., 1.));           // stragglers arrive last
      p = mix(p0, p, m) + sin(m * 3.14159) * .35 * (vec3(a.x, a.y, a.z) - .5);
      c = mix(c0, c, m); e = mix(e0, e, m); hue = mix(gCol, hue, own > 0. ? gOwn > 0. ? m : 1. : 0.); own = mix(gOwn, own, m);
    }
  }
  float away = length(p.xy);                        // falling in: everything winds toward the middle
  p.xy *= rot(uSwirl / (.35 + away)); p.xy *= 1. - uSuck * .8;
  float depth = 4.6 - p.z - uCam;
  if (depth < .06) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 1.; vCol = vec3(0.); return; }
  float fit = clamp(uAspect * 1.25, .62, 1.);
  vec2 s = vec2(p.x, p.y + uLift) * 2.05 * fit * uZoom / depth;
  vec3 stir = vec3(0.);                             // the water the pointer just moved through: drift, and how much it lights up
  if (uWakeOn > .5) { stir = textureLod(uWake, s / vec2(uAspect, 1.) * .5 + .5, 0.).xyz; float an = (a.w - .5) * 2.6; s += mat2(cos(an), sin(an), -sin(an), cos(an)) * stir.xy * (.35 + .9 * a.z); }
  gl_Position = vec4(s.x / uAspect, s.y, 0., 1.);

  float px = uPoint * (.75 + .9 * a.w * a.w) * size * 4.6 / depth;
  float glow = 1.;
  if (id % 290 == 1) { px *= 7.; glow = .05; }     // soft out-of-focus specks
  px = min(px, 46.);
  gl_PointSize = max(1., px * uDpr);
  float shrink = min(1., px * uDpr);
  vec3 col = mix(mix(pal(c - uShift), hue, own), uTint.rgb, uTint.a);
  float spark = min(1., stir.z); col = mix(col, pal(c - uShift + .22), spark * .45); e *= 1. + 1.5 * spark * step(.45, a.y * a.w + .3 * spark);
  float near = clamp(1.25 - (depth - 4.6) * .3, .35, 1.7) * min(1., 4.6 / (depth * .55 + 1.)) ;
  near *= smoothstep(.06, .9, depth);
  vCol = col * e * near * glow * shrink * shrink * uGain;
}`;

// Little galaxy clusters. Each one is a handful of galaxies of its own, placed on the screen by the page.
const FAR = `#version 300 es
precision highp float;
layout(location=0) in vec4 a;
uniform vec4 uAt[8], uHue[8];            // x, y, size, seed / colour, brightness
uniform float uTime, uAspect, uDpr, uGather, uSwirl, uGain, uN, uPoint;
uniform vec2 uMouse; uniform float uPush;
out vec3 vCol;
const float TAU = 6.2831853;
float h(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
mat2 rot(float t) { float c = cos(t), s = sin(t); return mat2(c, s, -s, c); }
void main() {
  int k = gl_VertexID % int(uN); vec4 C = uAt[k], H = uHue[k];
  float pick = h(a.w * 7.7 + a.x * 3.1), n = pick < .42 ? 0. : 1. + floor((pick - .42) / .58 * 9.), s = C.w * 17. + n * 3.7;
  float r = pow(a.x, 1.7), big = n < .5 ? .5 : .1 + .15 * h(s + 1.), kind = h(s + 2.), arms = 2. + floor(h(s + 3.) * 2.);
  vec3 p;
  if (n < .5 || kind < .6) {
    float ang = floor(a.y * arms) * TAU / arms + 4.6 * pow(r, .6) + (a.z + a.w - 1.) * .9 / (.5 + r) - uTime * (.16 + .2 * h(s)) * (n < .5 ? .6 : 1.);
    p = vec3(cos(ang) * r, (h(a.y * 9. + a.z) - .5) * .1 * (1. - r), sin(ang) * r);
  } else { float an = TAU * a.y, v = a.z * 2. - 1.; p = vec3(vec2(cos(an), sin(an)) * sqrt(1. - v * v), v * .6).xzy * r * .8; }
  p.yz *= rot(.45 + h(s + 4.) * 1.3 + .1 * sin(uTime * .2 + s)); p.xy *= rot(h(s + 5.) * TAU);
  p *= big;
  if (n > .5) { float an = h(s + 6.) * TAU + uTime * .03 * (h(s + 7.) - .3), d = .5 + .55 * h(s + 8.); p += vec3(cos(an) * d, sin(an) * d * .72, h(s + 9.) - .5); }
  if (a.w > .965) p = vec3(h(a.x * 5.) - .5, h(a.y * 5.) - .5, 0.) * 2.6;
  vec2 q = C.xy * vec2(uAspect, 1.) + p.xy * C.z + uMouse * uPush * .018 * (1. + p.z);
  q *= rot(uSwirl * uGather / (.25 + length(q))); q *= 1. - uGather;
  gl_Position = vec4(q.x / uAspect, q.y, 0., 1.);
  float core = exp(-r * 5.);
  vec3 col = mix(H.rgb, H.brg, .5 * h(s + 11.) * step(.5, n) + .35 * r); col = mix(col, vec3(1., .93, .85), core * .6);
  gl_PointSize = max(1., uPoint * (.7 + .8 * a.z * a.z) * uDpr);
  vCol = col * H.a * uGain * (.35 + .9 * core + .25 * a.z) * (1. - uGather * uGather);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec3 vCol; out vec4 o;
void main() { float d = length(gl_PointCoord - .5) * 2.; o = vec4(vCol * smoothstep(1., .25, d), 1.); }`;

const QUAD = `#version 300 es
out vec2 uv;
void main() { uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(uv * 2. - 1., 0., 1.); }`;

// What the pointer stirs up. Red and green hold a push that drifts along with itself, blue holds light that dies out.
const WAKE = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D uPrev; uniform vec4 uMove; uniform vec2 uGo; uniform vec3 uHow;   // from and to, speed, aspect / push kept / light kept
void main() {
  vec2 push = texture(uPrev, uv).xy; vec4 old = texture(uPrev, uv - push / vec2(uHow.x, 1.) * .12);
  vec2 q = (uv * 2. - 1.) * vec2(uHow.x, 1.), ab = uMove.zw - uMove.xy, d = q - uMove.xy - ab * clamp(dot(q - uMove.xy, ab) / max(dot(ab, ab), 1e-6), 0., 1.);
  float near = exp(-dot(d, d) * 90.), l = length(uGo);
  o = vec4(mix(old.xy * uHow.y, uGo * .075, near * min(.5, l * .3)), min(1.2, old.z * uHow.z + near * min(.22, l * .09)), 1.);
}`;

// Small blurred copy of the picture that remembers earlier frames, which is both glow and trails.
const ECHO = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D uScene, uPrev; uniform vec2 uPx; uniform float uKeep, uZoom;
void main() {
  vec3 now = vec3(0.); float sum = 0.;
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
    float w = exp(-float(x * x + y * y) * .3); now += w * texture(uScene, uv + vec2(x, y) * uPx * .8).rgb; sum += w;
  }
  vec2 q = (uv - .5) * uZoom; float a = .0016; q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q + .5;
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
// The homepage shows what the person picked. Every other place brings its own scene.
let scene = null;
const now = () => scene || { ...set, pal: PALETTES[set.palette].stops, cycles: PALETTES[set.palette].cycles, tilt: SHAPES[set.shape].tilt, faces: SHAPES[set.shape].faces, yaw: 0, sway: 0.45 };
const config = () => { const s = now(); return [s.shape, s.folds, s.twist, s.mirrors]; };
export const make = (o) => { const base = SHAPES[o.shape] || { folds: 6, twist: 1, melt: 0.02, mirrors: 1, tilt: 0.3 }, p = PALETTES[o.palette ?? 0]; return { trails: 0.35, speed: 1, faces: base.faces, folds: base.folds, twist: base.twist, melt: base.melt, mirrors: base.mirrors, tilt: base.tilt, pal: p.stops, cycles: p.cycles, sway: 0.45, yaw: 0, ...o }; };

const view = { yaw: 0.4, pitch: 0, vy: 0, tilt: SHAPES[set.shape].tilt, melt: set.melt, shift: 0, mouse: [0, 0], push: 0, pushGoal: 0, tint: [1, 1, 1, 0], tintGoal: 0, pal: PALETTES[set.palette].stops.map(rgb), turn: 0, act: 0, pulse: 0, pulseGoal: 0, open: 1, openGoal: 1, dim: 1, dimGoal: 1, zoom: 1, zoomGoal: 1, aim: null, seat: 0, seatGoal: 0, small: 1, smallGoal: 1 };
let pilot = null, sun = [0, 0, 0, 0], pace = 2.6, layer = null, been = null, resting = 0;
let galaxies = [], pins = [], trip = null, acting = null, onTap = null;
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
let press = null;
const letGo = () => { clearTimeout(press?.timer); press = null; };
// Is this spot on the shape in the middle?
const onHeart = (x, y) => Math.hypot(x - innerWidth / 2, y - innerHeight * 0.48) < Math.min(innerWidth * 0.42, innerHeight * 0.36);
canvas.addEventListener('pointerdown', (e) => {
  if (e.button === 0 && onHeart(e.clientX, e.clientY)) { letGo(); press = { x: e.clientX, y: e.clientY, timer: setTimeout(() => { press = null; onTap?.('hold'); }, 550) }; } else letGo();
});
canvas.addEventListener('pointermove', (e) => {
  if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 9) letGo();
  canvas.style.cursor = onTap && e.pointerType === 'mouse' && !pointers.size && onHeart(e.clientX, e.clientY) ? 'pointer' : '';
});
canvas.addEventListener('pointerup', () => { if (press) { letGo(); onTap?.('tap'); } });
canvas.addEventListener('pointercancel', letGo);
canvas.addEventListener('contextmenu', (e) => { if (onTap) { e.preventDefault(); letGo(); if (e.pointerType !== 'touch' && onHeart(e.clientX, e.clientY)) onTap('hold'); } });

canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, [e.clientX, e.clientY]); });
canvas.addEventListener('pointermove', (e) => {
  view.mouse = [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / canvas.clientHeight * 2];
  view.pushGoal = 1;
  const last = pointers.get(e.pointerId);
  if (last && pointers.size === 1 && !now().lock) {
    view.aim = null;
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

/* ---------- what other files can do ---------- */

const phone = matchMedia('(max-width: 720px)'), OUT = phone.matches ? 0.5 : 0.95, IN = phone.matches ? 1.1 : 1.5;     // a phone gets there sooner
function wear(next) { scene = next; view.tintGoal = 0; view.aim = null; view.zoomGoal = 1; }
function arrive() {
  trip.swapped = true; trip.t = 0; wear(trip.next); from = to = config(); mix = 1;
  const n = now(); view.pal = n.pal.map(rgb); view.tilt = n.tilt; view.melt = n.melt; view.pitch = 0; view.yaw = n.yaw; view.zoom = 1; view.shift = 0; view.tint[3] = 0;
  for (const fn of trip.swaps) fn();
}
export const sky = {
  ok: !!gl,
  home: () => !scene,
  // Fall into another place. swap runs in the dark middle, when nothing is on screen.
  dive(next, { back = false, swap = () => {} } = {}) {
    if (still.matches || !gl) { wear(next); from = to = config(); mix = 1; swap(); wake(); return; }
    if (trip && !trip.swapped) { trip.next = next; trip.swaps.push(swap); return; }
    const mine = trip = { t: 0, back, next, swaps: [swap], swapped: false };
    setTimeout(() => { if (trip === mine && !mine.swapped) arrive(); }, OUT * 1000 + 350);   // the page never waits on a slow or paused animation
  },
  // Same place, different shape.
  morph(next) { if (trip && !trip.swapped) { trip.next = next; return; } const same = mix >= 1 && from[0] === to[0]; wear(next); if (same && String(config()) === String(to)) { wake(); return; } if (mix >= 1) { from = to; mix = still.matches ? 1 : 0; } to = config(); wake(); },
  galaxies(list) { galaxies = list.map((g) => ({ glow: 0.75, ...g, rgb: rgb(g.color) })); wake(); },
  hover(key) { for (const g of galaxies) g.goal = g.key === key ? 1.5 : 0.75; wake(); },
  pins(list) { pins = list.slice(0, 24); wake(); },
  act(seconds = 1.2) { if (still.matches || !gl) return Promise.resolve(); return new Promise((done) => { acting = { t: 0, seconds, done }; setTimeout(done, seconds * 1000 + 350); }); },
  pulse(v) { view.pulseGoal = v; },
  open(v) { view.openGoal = v ? 1 : 0; wake(); },
  dim(v) { view.dimGoal = v; wake(); },
  // Turn the globe to a spot. hold keeps it there instead of letting the world turn on.
  face(lat, lon, { zoom = 1, hold = false } = {}) {
    const yaw = -lon * Math.PI / 180, pitch = Math.max(-1.3, Math.min(1.3, (hold ? 0.3 / zoom : 0.3) - lat * Math.PI / 180)) - now().tilt; view.zoomGoal = zoom;
    if (hold) view.aim = { yaw, pitch }; else { view.yaw = yaw; view.pitch = pitch; } wake();
  },
  // While someone is steering the globe by hand, they say where the camera is on every frame.
  steer(fn) { pilot = fn; if (fn) view.aim = null; wake(); },
  layer(fn) { layer = fn; wake(); },
  sun(d) { sun = [...d, 1]; },
  // The shape in view gathers itself out of a drifting galaxy, over this many seconds.
  gather(seconds = 3.5) { if (still.matches || !gl) return; to = config(); from = [SHAPE.spiral, 2, 1, 1]; mix = 0; pace = seconds; },
  // On a phone the shape can sit small at the top of a page. y: how high, from 0 in the middle to 1 at the top edge. null puts it back.
  head(y) { view.seatGoal = y === null ? 0 : y; view.smallGoal = y === null ? 1 : 0.4; wake(); },
  // Draw less for a moment, while someone scrolls or types.
  rest(ms = 350) { resting = ms ? Math.max(resting, performance.now() + ms) : 0; },
  camera: () => ({ yaw: view.yaw, pitch: view.pitch + view.tilt, zoom: view.zoom }),
  wake() { wake(); },
  tap(fn) { onTap = fn; },
  calm() { trip = null; acting = null; view.act = 0; },
};

/* ---------- drawing ---------- */

let wake = () => {};
if (gl) start(); else $('edit').hidden = true;   // no WebGL2: a quiet black page that still links out

function start() {
  const MAX = phone.matches ? 72000 : 220000;
  let count = MAX, lean = 1, R, frame = 0, last = 0, slow = 0, seen = 0;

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
    R = { hdr, dots: program(VERT, FRAG), far: program(FAR, FRAG), echo: program(QUAD, ECHO), wake: program(QUAD, WAKE), show: program(QUAD, SHOW), empty: gl.createVertexArray(), vao: gl.createVertexArray(), w: 0, h: 0 };
    const seeds = new Float32Array(MAX * 4);
    for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
    gl.bindVertexArray(R.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.useProgram(R.dots.p); gl.uniform2fv(R.dots.u.uLathe, lathe); gl.uniform4fv(R.dots.u.uHorse, HORSE);
    R.land = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, R.land); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, W, H, 0, gl.RED, gl.UNSIGNED_BYTE, land());
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    R.lit = null; size();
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
    const dpr = Math.min(devicePixelRatio || 1, phone.matches ? 1.6 : 2, Math.sqrt(4.2e6 / (cw * ch)));   // keep 4K screens smooth
    const w = Math.round(cw * dpr), h = Math.round(ch * dpr);
    if (w === R.w && h === R.h) return;
    for (const t of [R.scene, R.a, R.b, R.wa, R.wb]) if (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); }
    canvas.width = w; canvas.height = h;
    Object.assign(R, { w, h, dpr, scene: target(w, h) });
    const q = Math.max(1, Math.round(h / 270));
    R.a = target(Math.ceil(w / q), Math.ceil(h / q)); R.b = target(Math.ceil(w / q), Math.ceil(h / q));
    if (R.hdr) { const k = 150 / Math.min(w, h); R.wa = target(Math.ceil(w * k), Math.ceil(h * k)); R.wb = target(Math.ceil(w * k), Math.ceil(h * k)); }
  }

  const bind = (unit, tex, loc) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(loc, unit); };

  function draw(dt) {
    const ease = (rate) => 1 - Math.exp(-dt * rate);
    const s = now();
    time += dt * s.speed;
    // The fall: in through the middle, then out of a far point in the next place. Going back plays it in reverse.
    let cam = 0, hush = 1, suck = 0, swirl = 0, gather = 0, zoom = 0.9965;
    if (trip) {
      trip.t += dt;
      if (!trip.swapped && trip.t >= OUT) {
        arrive();
      }
      if (!trip.swapped) {
        const x = trip.t / OUT; gather = x * x; swirl = 2.4 * x * x;
        if (trip.back) { cam = -40 * x ** 3; zoom = 1 + 0.03 * x; } else { suck = x * x * (3 - 2 * x); cam = 5.4 * x ** 3; hush = 1 - 0.82 * x ** 2; zoom = 1 - 0.05 * x; }
      } else {
        const x = Math.min(1, trip.t / IN), y = (1 - x) ** 3; gather = (1 - x) ** 2; swirl = -2.6 * y;
        if (trip.back) { cam = 4.3 * y; zoom = 0.9965 + 0.03 * y; } else { cam = -46 * y; zoom = 0.9965 - 0.035 * y; }
        if (x >= 1) trip = null;
      }
    }
    if (acting) { acting.t += dt / acting.seconds; view.act = Math.min(1, acting.t); if (acting.t >= 1) { const d = acting.done; acting = null; d(); } }
    else view.act = 0;
    view.turn += dt * (0.85 + 6 * Math.sin(Math.PI * view.act)) * s.speed;
    mix = Math.min(1, mix + dt / pace); if (mix >= 1) pace = 2.6;
    view.yaw += view.vy; view.vy *= Math.exp(-dt * 3);
    view.small += (view.smallGoal - view.small) * ease(4); view.seat += (view.seatGoal - view.seat) * ease(Math.abs(view.seatGoal - view.seat) < 0.5 ? 14 : 4);
    const fit = Math.min(1, Math.max(0.62, R.w / R.h * 1.25)); let lift = 0.12 + view.seat * 4.6 / (2.05 * fit);
    if (pilot) { const c = pilot(dt); view.yaw = c.yaw; view.pitch = c.pitch - view.tilt; view.zoom = c.zoom; lift = 0; view.vy = 0; }
    else { view.zoom *= (view.zoomGoal / view.zoom) ** ease(1.8); lift /= view.zoom * view.small; }
    const close = pilot ? view.zoom : view.zoom * view.small, drawn = Math.round(count * lean);
    if (pilot) { /* someone is steering */ }
    else if (view.aim) { const off = view.aim.yaw - view.yaw; view.yaw += (off - Math.round(off / 6.2832) * 6.2832) * ease(2); view.pitch += (view.aim.pitch - view.pitch) * ease(2); }
    else if (s.faces) {
      const off = view.yaw - s.yaw - s.sway * Math.sin(time * 0.17);
      if (!pointers.size) view.yaw -= (off - Math.round(off / 6.2832) * 6.2832) * ease(0.7);
    } else view.yaw += dt * (s.spin ?? 0.07) * s.speed;
    if (s.cycles) view.shift += dt * 0.012 * s.speed;
    else view.shift -= (view.shift - Math.round(view.shift)) * ease(1.5);
    view.tilt += (s.tilt - view.tilt) * ease(1.6);
    view.melt += (s.melt - view.melt) * ease(3);
    view.pulse += (view.pulseGoal - view.pulse) * ease(14); view.open += (view.openGoal - view.open) * ease(2.2); view.dim += (view.dimGoal - view.dim) * ease(2.5);
    for (const g of galaxies) g.glow += ((g.goal ?? 0.75) - g.glow) * (dt ? ease(6) : 1);
    if (s.lock) view.pitch -= view.pitch * ease(2);
    view.push += (view.pushGoal - view.push) * ease(4);
    view.tint[3] += (view.tintGoal - view.tint[3]) * ease(3);
    const goal = s.pal.map(rgb);
    view.pal = view.pal.map((c, i) => c.map((v, j) => v + (goal[i][j] - v) * ease(2.5)));

    const { dots, far, echo, show } = R, aspect = R.w / R.h;
    if (R.wa && dt) {
      const at = [view.mouse[0] * aspect, view.mouse[1]]; if (!been || view.pushGoal === 0) been = at;
      const go = [0, 1].map((i) => Math.max(-4, Math.min(4, (at[i] - been[i]) / dt))), w = R.wake;
      gl.disable(gl.BLEND); gl.bindVertexArray(R.empty); gl.useProgram(w.p); gl.bindFramebuffer(gl.FRAMEBUFFER, R.wb.fb); gl.viewport(0, 0, R.wb.w, R.wb.h);
      bind(0, R.wa.tex, w.u.uPrev); gl.uniform4f(w.u.uMove, ...been, ...at); gl.uniform2f(w.u.uGo, ...go); gl.uniform3f(w.u.uHow, aspect, Math.exp(-dt * 1.5), Math.exp(-dt * 1.1));
      gl.drawArrays(gl.TRIANGLES, 0, 3); [R.wa, R.wb] = [R.wb, R.wa]; been = at;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.scene.fb); gl.viewport(0, 0, R.w, R.h);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(dots.p); gl.bindVertexArray(R.vao);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    const u = dots.u, f = gl.uniform1f.bind(gl);
    f(u.uTime, time); f(u.uMix, mix); f(u.uMelt, view.melt); f(u.uAspect, R.w / R.h); f(u.uDpr, R.dpr); f(u.uPush, view.push); f(u.uShift, view.shift % 1);
    // Same overall brightness whatever the screen size or particle count.
    const area = R.w * R.h / (R.dpr * R.dpr);
    f(u.uPoint, Math.min(1.7, Math.max(1.05, Math.sqrt(area) / 700)));
    const thin = s.shape === SHAPE.globe ? Math.max(0, 1 - Math.log(Math.max(1, close)) / 1.9) : 1;     // close up, the map takes over from the particles
    f(u.uZoom, close); f(u.uLift, lift); f(u.uWakeOn, R.wa && dt ? 1 : 0); if (R.wa) bind(3, R.wa.tex, u.uWake);
    f(u.uGain, thin * hush * view.dim * 0.42 * Math.min(phone.matches ? 3.4 : 2.2, (220000 / drawn) * Math.min(1.3, area / 1.1e6 + 0.2)));
    gl.uniform4fv(u.uFrom, from); gl.uniform4fv(u.uTo, to);
    gl.uniform2f(u.uRot, view.yaw, view.tilt + view.pitch); gl.uniform2fv(u.uMouse, view.mouse);
    gl.uniform3fv(u.uPal, view.pal.flat()); gl.uniform4fv(u.uTint, view.tint);
    f(u.uCam, cam); f(u.uSuck, suck); f(u.uSwirl, swirl); f(u.uPulse, view.pulse); f(u.uOpen, view.open); f(u.uTurn, view.turn); f(u.uAct, view.act); f(u.uPinN, pins.length);
    if (pins.length) gl.uniform4fv(u.uPins, pins.flatMap((p) => [p.lat * Math.PI / 180, p.lon * Math.PI / 180, p.dream ? 1 : 0, 0]));
    gl.uniform4fv(u.uSun, sun); bind(2, R.land, u.uLand);
    if (thin > 0) gl.drawArrays(gl.POINTS, 0, drawn);
    if (layer && s.shape === SHAPE.globe) {
      const show = (from[0] === SHAPE.globe || mix >= 1 ? 1 : mix ** 3) * (trip ? (1 - gather) ** 2 * (trip.swapped ? 1 : 0.6) : 1);
      layer(gl, { yaw: view.yaw, pitch: view.tilt + view.pitch, zoom: close, lift, fit, aspect, dpr: R.dpr, time, gain: show * (0.35 + 0.65 * view.dim), cam, ease: count / MAX }, R);
    }

    if (galaxies.length) {
      const w = far.u, n = Math.min(count, galaxies.length * 5200);
      gl.useProgram(far.p);
      gl.uniform4fv(w.uAt, galaxies.flatMap((g) => [g.x, g.y, g.size, g.seed])); gl.uniform4fv(w.uHue, galaxies.flatMap((g) => [...g.rgb, g.glow]));
      f(w.uN, galaxies.length); f(w.uTime, time); f(w.uAspect, R.w / R.h); f(w.uDpr, R.dpr); f(w.uGather, gather); f(w.uSwirl, swirl); f(w.uPush, view.push); f(w.uPoint, 1.15);
      f(w.uGain, 0.62 * (0.4 + 0.6 * view.dim)); gl.uniform2fv(w.uMouse, view.mouse);
      gl.drawArrays(gl.POINTS, 0, n);
    }

    gl.disable(gl.BLEND); gl.bindVertexArray(R.empty);
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.b.fb); gl.viewport(0, 0, R.b.w, R.b.h);
    gl.useProgram(echo.p);
    bind(0, R.scene.tex, echo.u.uScene); bind(1, R.a.tex, echo.u.uPrev);
    gl.uniform2f(echo.u.uPx, 1 / R.b.w, 1 / R.b.h);
    f(echo.u.uZoom, dt ? zoom : 1);
    f(echo.u.uKeep, dt ? Math.pow(0.8 + 0.17 * s.trails, dt * 60) : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    [R.a, R.b] = [R.b, R.a];

    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, R.w, R.h);
    gl.useProgram(show.p);
    bind(0, R.scene.tex, show.u.uScene); bind(1, R.a.tex, show.u.uEcho); f(show.u.uTrail, s.trails);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function tick(now) {
    const ms = now - last, busy = phone.matches && now < resting, quiet = phone.matches && !pilot && !trip && mix >= 1 && view.dim < 0.45 && view.dimGoal < 0.45;
    if ((busy || quiet) && ms < 30) { frame = requestAnimationFrame(tick); return; }      // half the frames are plenty behind words
    last = now; lean += ((busy ? 0.55 : 1) - lean) * Math.min(1, ms / 220);
    // Drop particles on machines that can't keep up.
    if (!busy && !quiet && ++seen > 40 && ms < 250) { slow = slow * 0.95 + ms * 0.05; if (slow > 26 && count > 40000) { count = Math.round(count * 0.8); seen = 0; slow = 0; } }
    draw(Math.min(0.05, ms / 1000));
    frame = requestAnimationFrame(tick);
  }

  // Reduced motion: hold still, but answer when someone changes something.
  function settle() {
    frame = 0; mix = 1;
    const s = now(); to = config(); view.open = view.openGoal; view.dim = view.dimGoal; view.seat = view.seatGoal; view.small = view.smallGoal; view.pulse = 0; view.zoom = view.zoomGoal; if (view.aim) { view.yaw = view.aim.yaw; view.pitch = view.aim.pitch; } if (s.lock) view.pitch = 0;
    view.tilt = s.tilt; if (s.faces && !pointers.size) view.yaw = s.yaw + (s.lock ? 0 : 0.2); if (!s.cycles) view.shift = 0; view.melt = s.melt; view.vy = 0; view.push = 0; view.tint[3] = view.tintGoal; view.pal = s.pal.map(rgb);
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
  sky.stats = () => ({ count, hdr: R.hdr, slow: +slow.toFixed(1), w: R.w, h: R.h, mix, error: gl.getError() });
}
