// A 3D model of the current build, made from the same measurements as the fit checks.
// Units are millimetres: x runs along the board (front is +x), y across it, z up.
import { widthAt, deckEnd, GHOST } from './board.js';
import { motorsAtTail, riserFor, is4wd } from './fit.js';

const hex = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
const C = { steel: hex('#b9c0c6'), dark: hex('#5d656c'), black: hex('#24272b'), can: hex('#33383e'), belt: hex('#141618'), box: hex('#2b2e33'), core: hex('#e8ebee'), rubber: hex('#2c2d30'), light: hex('#f4fbff'), tail: hex('#ff2a1a'), ply: hex('#e4bd83'), plyDark: hex('#a87a42'), copper: hex('#c8793a') };
const WOOD = 2, GRIP = 3, GLOW = 4;                  // special finishes; below 1 is shininess

/** Collects triangles as position, normal, colour, finish, and the axle a wheel spins on. */
class Mesh {
  constructor() { this.v = []; this.spin = [0, 0, 0]; }
  vert(p, n, c, m) { this.v.push(...p, ...n, ...c, m, ...this.spin); }
  quad(a, b, c, d, col, m = 0.3, normals) {
    let n = normals;
    if (!n) {
      const u = b.map((v, i) => v - a[i]), w = d.map((v, i) => v - a[i]);
      const k = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...k) || 1;
      n = Array(4).fill(k.map((v) => v / l));
    }
    for (const i of [0, 1, 2, 0, 2, 3]) this.vert([a, b, c, d][i], n[i], col, m);
  }
  /** A box, optionally tipped around y (angle a) and with its lower face inset by `taper`. */
  box(cx, cy, cz, lx, ly, lz, col, m = 0.3, a = 0, taper = 0) {
    const co = Math.cos(a), si = Math.sin(a);
    const at = (x, y, z) => { const t = z < 0 ? taper : 0; const px = x * (lx / 2 - t), pz = z * lz / 2; return [cx + px * co - pz * si, cy + y * (ly / 2 - t), cz + px * si + pz * co]; };
    const p = (s) => [...s].map((ch) => (ch === '+' ? 1 : -1));
    const f = (...k) => this.quad(...k.map((s) => at(...p(s))), col, m);
    f('--+', '+-+', '+++', '-++'); f('-+-', '++-', '+--', '---');
    f('---', '+--', '+-+', '--+'); f('-++', '+++', '++-', '-+-');
    f('+--', '++-', '+++', '+-+'); f('--+', '-++', '-+-', '---');
  }
  /** Spins a profile of [offset, radius] points around an axis: 'y' across the board, 'z' up. */
  lathe(cx, cy, cz, axis, profile, col, m = 0.4, seg = 36) {
    const pt = (o, r, t) => (axis === 'y' ? [cx + r * Math.cos(t), cy + o, cz + r * Math.sin(t)] : [cx + r * Math.cos(t), cy + r * Math.sin(t), cz + o]);
    for (let i = 1; i < profile.length; i++) {
      const [o0, r0, c] = profile[i - 1], [o1, r1] = profile[i];
      const dl = Math.hypot(o1 - o0, r1 - r0) || 1, no = -(r1 - r0) / dl, nr = (o1 - o0) / dl;
      const nm = (t) => (axis === 'y' ? [nr * Math.cos(t), no, nr * Math.sin(t)] : [nr * Math.cos(t), nr * Math.sin(t), no]);
      for (let s = 0; s < seg; s++) {
        const a = s / seg * Math.PI * 2, b = (s + 1) / seg * Math.PI * 2;
        this.quad(pt(o0, r0, a), pt(o0, r0, b), pt(o1, r1, b), pt(o1, r1, a), c || col, m, [nm(a), nm(b), nm(b), nm(a)]);
      }
    }
  }
}

export function buildMesh(b) {
  const mesh = new Mesh();
  const deck = b.deck || GHOST, wheels = b.wheels, trucks = b.trucks;
  const ax = deck.wbMax / 2, hub = b.motors?.kind === 'hub' ? b.motors.hub : 0;
  const R = (wheels?.dia || 85) / 2, face = wheels?.face || 56, hanger = trucks?.hanger || 184;
  const mtb = deck.mount === 'mtb', dropped = deck.mount === 'drop' || deck.mount === 'bracket';
  const riser = trucks && wheels && b.deck ? riserFor(deck, trucks, wheels) : 0;
  const gap = dropped ? 34 : mtb ? 58 : 60 + (Number.isFinite(riser) ? riser : 0);   // axle to deck underside
  const slope = 0.52;                                                                 // mountainboard tip angle

  /* deck */
  const end = deckEnd(deck), half = deck.length / 2;
  const rise = (x) => {
    const d = Math.abs(x);
    if (mtb) { const s = Math.max(0, d - ax * 0.62); return slope * s * Math.min(1, s / 60); }
    if (deck.shape === 'mini') { const s = Math.max(0, d - ax - 52); return s * s * 0.0022 + s * 0.12; }
    if (deck.shape === 'cut') { const s = Math.min(1, Math.max(0, (ax - 60 - d) / 90)); return -(deck.maxWheel ? 26 : 10) * s * s * (3 - 2 * s); }
    if (deck.shape === 'bracket') return -34;
    return deck.flex === 'flexy' ? 12 * (1 - (d / half) ** 2) : 0;
  };
  const base = R + gap - rise(ax), T = 11, NX = 110, NY = 12;
  const z = (x, v) => base + rise(x) + v * v * 7 * Math.min(1, widthAt(deck, x) / 90);
  const row = (x) => { const w = Math.max(0.5, widthAt(deck, x)); return Array.from({ length: NY + 1 }, (_, j) => { const v = j / NY * 2 - 1; return [x, v * w, z(x, v)]; }); };
  const xs = Array.from({ length: NX + 1 }, (_, i) => { const t = i / NX * 2 - 1; return Math.sign(t) * (1 - (1 - Math.abs(t)) ** 1.8) * end; });
  const rows = xs.map(row), up = (p, k) => [p[0], p[1], p[2] + k];
  const wood = b.deck ? WOOD : 0.1, bare = b.deck ? C.ply : C.dark;
  const plies = [C.ply, C.plyDark, C.ply, wheels ? hex(wheels.color) : C.plyDark, C.ply];
  const normal = (i, j, s) => {
    const a = rows[Math.max(0, i - 1)][j], c = rows[Math.min(NX, i + 1)][j], d = rows[i][Math.max(0, j - 1)], e = rows[i][Math.min(NY, j + 1)];
    const u = [c[0] - a[0], 0, c[2] - a[2]], w = [0, e[1] - d[1], e[2] - d[2]];
    const n = [-u[2] * w[1], -u[0] * w[2], u[0] * w[1]], l = Math.hypot(...n) || 1;
    return n.map((q) => q / l * s);
  };
  for (let i = 0; i < NX; i++) {
    for (let j = 0; j < NY; j++) {
      const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
      mesh.quad(...q.map(([a, c]) => up(rows[a][c], T)), C.black, b.deck ? GRIP : 0.1, q.map(([a, c]) => normal(a, c, 1)));
      mesh.quad(...q.map(([a, c]) => rows[a][c]), bare, wood, q.map(([a, c]) => normal(a, c, -1)));
    }
    for (const j of [0, NY]) for (let k = 0; k < 5; k++) {
      const p = rows[i][j], q = rows[i + 1][j], s = j ? 1 : -1, l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const n = [-(q[1] - p[1]) / l * s, (q[0] - p[0]) / l * s, 0];
      mesh.quad(up(p, k * T / 5), up(q, k * T / 5), up(q, (k + 1) * T / 5), up(p, (k + 1) * T / 5), b.deck ? plies[k] : C.dark, 0.25, [n, n, n, n]);
    }
  }

  /* one wheel, centred on its axle */
  const wheel = (x, y, out, r, isHub) => {
    mesh.spin = [x, R, 1];
    const w = face, i = -w / 2, o = w / 2, s = (off) => y + 0 * off;
    const prof = (pts) => mesh.lathe(x, s(0), R, 'y', pts, null, 0.55);
    const col = wheels ? hex(wheels.color) : C.dark, side = (k) => k * out;
    if (!isHub && wheels?.core === 'at') {
      const rim = r * 0.52;
      mesh.lathe(x, y, R, 'y', [[i * 0.7, rim], [i, r * 0.72], [i * 0.86, r * 0.92], [i * 0.45, r], [o * 0.45, r], [o * 0.86, r * 0.92], [o, r * 0.72], [o * 0.7, rim]], C.rubber, 0.15, 44);
      for (let k = 0; k < 26; k++) { const t = k / 26 * Math.PI * 2; mesh.box(x + Math.cos(t) * r, y + (k % 2 ? 9 : -9), R + Math.sin(t) * r, 5, w * 0.42, 9, C.rubber, 0.1, t); }
      mesh.lathe(x, y, R, 'y', [[i * 0.62, 11], [i * 0.62, rim], [o * 0.62, rim], [o * 0.62, 11]], col, 0.6);
      for (let k = 0; k < 5; k++) { const t = k / 5 * Math.PI * 2; for (const e of [-1, 1]) mesh.box(x + Math.cos(t) * rim * 0.6, y + e * (w * 0.31 + 1), R + Math.sin(t) * rim * 0.6, rim * 0.34, 2, rim * 0.3, C.black, 0.1, t); }
    } else {
      const c = isHub ? r * 0.8 : r * 0.46;
      mesh.lathe(x, y, R, 'y', [[i * 0.92, c], [i, r * 0.82], [i * 0.78, r], [o * 0.78, r], [o, r * 0.82], [o * 0.92, c]], col, 0.55, 44);
      mesh.lathe(x, y, R, 'y', [[i * 0.8, 9], [i * 0.8, c + 1], [o * 0.8, c + 1], [o * 0.8, 9]], isHub ? C.can : C.core, 0.45);
      const n = isHub ? 8 : 6;
      for (let k = 0; k < n; k++) { const t = k / n * Math.PI * 2, d = c * (isHub ? 0.72 : 0.7); for (const e of [-1, 1]) mesh.box(x + Math.cos(t) * d, y + e * (w * 0.4 + 0.8), R + Math.sin(t) * d, c * 0.3, 1.6, c * 0.22, isHub ? C.steel : C.dark, 0.3, t); }
    }
    mesh.lathe(x, y, R, 'y', [[side(o * 0.6), 11], [side(o * 0.6), 11.5], [side(o + 4), 11.5], [side(o + 4), 4]].sort((p, q) => p[0] - q[0]), C.steel, 0.8, 18);
    mesh.spin = [0, 0, 0];
  };

  /* trucks */
  const bush = b.bushings ? hex(b.bushings.color) : hex('#8b9298'), atTail = motorsAtTail(b);
  for (const e of [1, -1]) {
    const x = e * ax, tilt = mtb ? e * Math.atan(slope) : 0, top = R + gap, metal = trucks ? C.steel : C.dark;
    if (deck.shape === 'bracket') { const near = end - 40; mesh.box(e * (near + ax) / 2, 0, R + gap - 17, ax - near + 50, 70, 7, C.steel, 0.7, e * Math.atan2(34, ax - near)); }
    if (riser > 0 && Number.isFinite(riser)) mesh.box(x, 0, top - riser / 2, 88, 60, riser, C.black, 0.1);
    const plate = top - (dropped ? -T - 4 : Number.isFinite(riser) ? riser : 0) - 4;
    mesh.box(x, 0, plate, 86, 58, 8, C.dark, 0.6, tilt);
    for (const px of [-32, 32]) for (const py of [-21, 21]) mesh.lathe(x + px, py, plate + 4 + (mtb ? px * slope * e : 0), 'z', [[0, 5], [3, 5], [3, 0]], C.steel, 0.8, 10);
    const h = plate - R;
    mesh.lathe(x - e * 9, 0, R, 'z', [[6, 0], [6, 13], [h * 0.42, 14], [h * 0.42, 17], [h * 0.45, 17]], bush, 0.35, 24);
    mesh.lathe(x - e * 9, 0, R, 'z', [[h * 0.45, 20], [h * 0.52, 20], [h * 0.52, 15], [h * 0.95, 15], [h * 0.95, 0]], bush, 0.35, 24);
    mesh.lathe(x - e * 9, 0, R, 'z', [[-15, 0], [-15, 8], [-6, 8], [-6, 17], [-2, 17]], C.steel, 0.8, 20);
    mesh.box(x + e * 8, 0, R + h * 0.42, 30, 34, h * 0.6, metal, 0.65, e * 0.5);
    mesh.lathe(x, 0, R, 'y', [[-hanger / 2, 0], [-hanger / 2, 11], [-hanger * 0.24, 13], [-24, 20], [24, 20], [hanger * 0.24, 13], [hanger / 2, 11], [hanger / 2, 0]], metal, 0.65, 24);
    mesh.lathe(x, 0, R, 'y', [[-hanger / 2 - face - 16, 0], [-hanger / 2 - face - 16, 4], [hanger / 2 + face + 16, 4], [hanger / 2 + face + 16, 0]], C.steel, 0.9, 14);
    for (const s of [1, -1]) wheel(x, s * (hanger / 2 + 6 + face / 2), s, hub && e < 0 ? hub / 2 : R, !!hub && e < 0);

    /* motors and whatever connects them to the wheels */
    const m = b.motors;
    if (!m || hub || (e > 0 && !is4wd(b))) continue;
    for (const s of [1, -1]) {
      const outer = hanger / 2 - 8, dir = m.kind ? 0 : atTail ? e : -e;
      const mx = x + dir * 78, mr = m.dia / 2, y0 = s * (outer - 14), y1 = s * (outer - 14 - m.can), lo = Math.min(y0, y1), len = m.can;
      mesh.lathe(mx, lo, R, 'y', [[0, 6], [0, mr - 3], [3, mr], [len - 3, mr], [len, mr - 3], [len, 6]], C.can, 0.7, 32);
      for (const f of [0.22, 0.78]) mesh.lathe(mx, lo + len * f - 2, R, 'y', [[0, mr + 0.6], [4, mr + 0.6]], C.copper, 0.8, 32);
      if (m.kind) continue;
      mesh.box((mx + x) / 2, s * (outer - 10), R, 104, 7, 40, C.steel, 0.7);
      if (!b.drive) continue;
      const by = s * (outer + 1), r1 = Math.min(R - 6, 12.7 * b.drive.ratio), r0 = 12.7, D = 78;
      if (b.drive.type === 'gear') {
        const g = Math.min(R - 5, 34);
        mesh.box((mx + x) / 2, by, R, D, 15, g * 1.7, C.steel, 0.75);
        for (const cx of [mx, x]) mesh.lathe(cx, by - 8, R, 'y', [[0, 0], [0, g], [16, g], [16, 0]], C.steel, 0.75, 30);
      } else {
        for (const [cx, r] of [[mx, r0], [x, r1]]) {
          mesh.lathe(cx, by - 8, R, 'y', [[0, 0], [0, r - 1], [16, r - 1], [16, 0]], C.steel, 0.7, 30);
          mesh.lathe(cx, by - 7, R, 'y', [[0, r - 1], [0, r + 2], [14, r + 2], [14, r - 1]], C.belt, 0.15, 30);
        }
        const lean = Math.asin((r1 - r0) / D);
        for (const k of [1, -1]) {                       // the two straight runs of belt
          const nx = -dir * Math.sin(lean) * -1, nz = k * Math.cos(lean);
          const p = [mx - nx * (r0 + 0.5), R + nz * (r0 + 0.5)], q = [x - nx * (r1 + 0.5), R + nz * (r1 + 0.5)];
          mesh.box((p[0] + q[0]) / 2, by, (p[1] + q[1]) / 2, Math.hypot(q[0] - p[0], q[1] - p[1]), 14, 3, C.belt, 0.15, Math.atan2(q[1] - p[1], q[0] - p[0]));
        }
      }
    }
  }

  /* enclosure, or the bare electronics if there's no box yet */
  const under = base + Math.min(rise(0), rise(ax * 0.5)) + 3, enc = b.enclosure;
  if (enc) {
    const H = enc.height + 5, W = Math.min(enc.width, deck.width - 10);
    const boxes = enc.split ? [[-enc.length / 2 + 70, 140], [83, enc.length - 166]] : [[0, enc.length]];
    for (const [cx, l] of boxes) {
      mesh.box(cx, 0, under - H / 2, l, W, H, C.box, 0.5, 0, Math.min(16, H * 0.4));
      mesh.box(cx, 0, under - 1.5, l + 14, Math.min(W + 14, deck.width - 4), 3, C.box, 0.4);
      for (const px of [-1, 1]) for (const py of [-1, 1]) mesh.lathe(cx + px * (l / 2 - 4), py * (W / 2 + 2), under - 3, 'z', [[-3, 0], [-3, 4], [0, 4]], C.steel, 0.8, 10);
    }
    if (enc.split) for (const y of [-40, 0, 40]) mesh.box(-enc.length / 2 + 153, y, under - 8, 30, 12, 8, C.belt, 0.2);
  } else {
    if (b.battery) mesh.box(b.battery.length / 2 - 60, 0, under - b.battery.height / 2, b.battery.length, 176, b.battery.height, hex('#3f9468'), 0.4);
    if (b.esc) mesh.box(-150, 0, under - 14, 118, 100, 24, hex('#3b5078'), 0.5);
  }

  const gear = new Set((b.gear || []).map((g) => g.id));
  for (const [id, e, col] of [['lights', 1, C.light], ['taillights', -1, C.tail]]) if (gear.has(id)) {
    for (const y of [-19, 19]) { mesh.box(e * (ax + 58), y, R + gap - 9, 34, 26, 15, C.black, 0.3); mesh.box(e * (ax + 76), y, R + gap - 9, 3, 20, 10, col, GLOW); }
  }
  if (gear.has('footstop')) mesh.box(ax - 74, 0, z(ax - 74, 0) + T + 9, 16, 90, 18, C.can, 0.3);
  return { data: new Float32Array(mesh.v), size: Math.max(deck.length, deck.wbMax + R * 2), mid: R + gap * 0.5 };
}

const STRIDE = 13;
const VERT = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 c; layout(location=3) in vec3 s;
uniform vec4 uCam;   // yaw, pitch, distance, height of the middle
uniform float uSpin, uAspect;
out vec3 vN, vP, vC, vL; flat out float vM;
void main() {
  vec3 q = p, m = n;
  if (s.z > .5) {
    float a = cos(uSpin), b = sin(uSpin); mat2 r = mat2(a, b, -b, a);
    q.xz = r * (q.xz - s.xy) + s.xy; m.xz = r * m.xz;
  }
  vL = q; q.z -= uCam.w;
  float cy = cos(uCam.x), sy = sin(uCam.x), cp = cos(uCam.y), sp = sin(uCam.y);
  mat3 yaw = mat3(cy, sy, 0., -sy, cy, 0., 0., 0., 1.);
  mat3 view = mat3(1., 0., 0., 0., sp, cp, 0., cp, -sp) ;   // columns: right, away, up
  q = yaw * q; m = yaw * m;
  vec3 e = vec3(q.x, q.y * sp + q.z * cp, -q.y * cp + q.z * sp);
  vN = vec3(m.x, m.y * sp + m.z * cp, -m.y * cp + m.z * sp);
  vP = e; vC = c.rgb; vM = c.a;
  float d = uCam.z - e.z, near = 60., far = 6000.;
  gl_Position = vec4(e.x * 3.2 / uAspect, e.y * 3.2, (far + near) / (far - near) * d - 2. * far * near / (far - near), d);
}`;
const FRAG = `#version 300 es
precision highp float;
in vec3 vN, vP, vC, vL; flat in float vM; out vec4 o; uniform float uDist;
float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
void main() {
  vec3 v = normalize(vec3(0., 0., uDist) - vP), n = normalize(vN);
  if (dot(n, v) < 0.) n = -n;
  vec3 c = vC; float shine = min(vM, 1.);
  if (vM > 3.5) { o = vec4(1. - exp(-c * 4.), 1.); return; }
  if (vM > 2.5) { shine = .06; c *= .55 + .95 * h(floor(vL.xy * .9)); }
  else if (vM > 1.5) { shine = .35; float g = noise(vec2(vL.x * .012, vL.y * .22 + noise(vL.xy * .01) * 3.)); c *= .74 + .36 * g + .1 * noise(vec2(vL.x * .03, vL.y * 1.3)); }
  vec3 key = normalize(vec3(-.45, .8, .6)), fill = normalize(vec3(.8, -.35, .5));
  vec3 lit = c * (vec3(.2, .22, .26) + vec3(1.5, 1.42, 1.3) * max(dot(n, key), 0.) + vec3(.4, .5, .66) * max(dot(n, fill), 0.));
  float spec = pow(max(dot(n, normalize(key + v)), 0.), mix(12., 70., shine)) * shine * shine * 1.5;
  float rim = pow(1. - max(dot(n, v), 0.), 3.) * (.1 + .3 * shine);
  lit += spec + rim * vec3(.55, .66, .85);
  o = vec4(pow(1. - exp(-lit * 1.25), vec3(1. / 2.2)), 1.);
}`;

/** One reusable viewer. Returns null when the browser can't do WebGL2. */
export function createViewer() {
  const el = document.createElement('canvas');
  el.className = 'spin'; el.tabIndex = 0;
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', '3D model of your board. Drag or use the arrow keys to turn it.');
  const gl = el.getContext('webgl2', { antialias: true, alpha: true });
  if (!gl) return null;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const cam = { yaw: 0.55, pitch: 0.42, vy: 0 };
  let prog, u, count = 0, model = { size: 1000, mid: 80 }, data, frame = 0, last = 0, spin = 0, held = null, idle = 0, seen = true;

  function setup() {
    prog = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog); gl.useProgram(prog);
    u = Object.fromEntries(['uCam', 'uSpin', 'uAspect', 'uDist'].map((n) => [n, gl.getUniformLocation(prog, n)]));
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    [[0, 3, 0], [1, 3, 3], [2, 4, 6], [3, 3, 10]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, STRIDE * 4, o * 4); });
    gl.enable(gl.DEPTH_TEST);
    if (data) upload();
  }
  function upload() { gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); count = data.length / STRIDE; }

  function draw() {
    const w = el.clientWidth, h = el.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    if (!w || !h) return;
    const W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (el.width !== W || el.height !== H) { el.width = W; el.height = H; }
    const aspect = W / H, half = model.size / 2, sp = Math.abs(Math.sin(cam.pitch)), cp = Math.cos(cam.pitch);
    // Close enough to fill the frame at this tilt, whichever way the board is turned.
    const dist = 1.12 * 3.2 * Math.max(half / aspect, half * sp * 0.92 + 100 * cp) + half * cp * 0.8;
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(u.uCam, cam.yaw, cam.pitch, dist, model.mid);
    gl.uniform1f(u.uSpin, spin); gl.uniform1f(u.uAspect, aspect); gl.uniform1f(u.uDist, dist);
    gl.drawArrays(gl.TRIANGLES, 0, count);
  }
  function tick(now) {
    if (!el.isConnected || !seen) { frame = 0; return; }   // stop when it's off the page or scrolled away
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    cam.yaw += cam.vy; cam.vy *= Math.exp(-dt * 4);
    if (!still.matches) {
      if (!held && now > idle) cam.yaw += dt * 0.22;
      spin -= dt * 2.4;
    }
    draw();
    frame = still.matches && Math.abs(cam.vy) < 1e-4 ? 0 : requestAnimationFrame(tick);
  }
  const wake = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } };
  const turn = (dx, dy) => { cam.yaw += dx; cam.pitch = Math.max(-1.45, Math.min(1.5, cam.pitch + dy)); idle = performance.now() + 4000; wake(); };

  el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); held = [e.clientX, e.clientY]; });
  el.addEventListener('pointermove', (e) => {
    if (!held) return;
    const dx = (e.clientX - held[0]) * 0.009, dy = (e.clientY - held[1]) * 0.009;
    held = [e.clientX, e.clientY]; cam.vy = dx * 0.35; turn(dx, dy);
  });
  for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, () => { held = null; });
  el.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] }[e.key];
    if (d) { e.preventDefault(); turn(...d); }
  });
  el.addEventListener('webglcontextlost', (e) => e.preventDefault());
  el.addEventListener('webglcontextrestored', () => { setup(); wake(); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }).observe(el);
  addEventListener('resize', () => { if (el.isConnected) wake(); });
  setup();
  return {
    el,
    show(b) { const m = buildMesh(b); data = m.data; model = m; upload(); wake(); },
    look(yaw, pitch) { cam.yaw = yaw; cam.pitch = pitch; idle = performance.now() + 60000; wake(); },
  };
}
