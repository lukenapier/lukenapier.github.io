// Everything around the globe: where the sun and moon really are, air, clouds, northern lights, and trips as streaks of light.
// Drawn by the globe's own layer in globe.js, in the same coordinates as the particles in sky.js.
import { tripsOf } from './text.js';

const RAD = Math.PI / 180;
export const R = 1.42, AWAY = 4.6;       // the same globe and camera as sky.js
export const dir = (lat, lon) => { const a = lat * RAD, b = lon * RAD, c = Math.cos(a); return [c * Math.sin(b), Math.sin(a), c * Math.cos(b)]; };

/* ---------- sun and moon ---------- */

// The spot on Earth a body stands over, from its place along the ecliptic. Good to a fraction of a degree, which is plenty for light.
function over(n, lon, lat) {
  const e = (23.439 - 4e-7 * n) * RAD, l = lon * RAD, b = lat * RAD, x = Math.cos(b) * Math.cos(l), y = Math.cos(b) * Math.sin(l), z = Math.sin(b), Y = y * Math.cos(e) - z * Math.sin(e), Z = y * Math.sin(e) + z * Math.cos(e);
  return { lat: Math.asin(Z) / RAD, lon: (((Math.atan2(Y, x) / RAD - 280.46062 - 360.98564737 * n + 180) % 360) + 360) % 360 - 180 };
}
const since = (t) => t / 864e5 - 10957.5;
export function sunAt(t = Date.now()) { const n = since(t), g = (357.529 + 0.98560028 * n) * RAD; return over(n, 280.459 + 0.98564736 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g), 0); }
export function moonAt(t = Date.now()) { const n = since(t); return over(n, 218.316 + 13.176396 * n + 6.289 * Math.sin((134.963 + 13.064993 * n) * RAD), 5.128 * Math.sin((93.272 + 13.22935 * n) * RAD)); }

/* ---------- trips ---------- */

// Every trip keeps one colour, in the order they happened.
const HUES = ['#ff5fae', '#45d4ff', '#ffbe4a', '#a78bff', '#4ff0a4', '#ff875a', '#6f9dff', '#f27bff'];
export const tripHue = (list, id) => HUES[Math.max(0, tripsOf(list).sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)).findIndex((t) => t.id === id)) % HUES.length];
// What the trails look like now: trips as { hue, stops: [[x, y, z], ...] }. now: how much of the story has happened, counted in stops.
export const trails = { trips: null, version: 0, now: Infinity };
export const setTrails = (trips) => { trails.trips = trips; trails.version++; trails.now = Infinity; };

const SEG = 36, F = 13;
function ribbons(trips) {
  const out = []; let n = 0;
  trips.forEach(({ hue, stops }, k) => {
    const rgb = [1, 3, 5].map((i) => (parseInt(hue.slice(i, i + 2), 16) / 255) ** 1.6), hops = stops.slice(1).map((b, i) => { const a = stops[i]; return { a, b, an: Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])) }; }), all = hops.reduce((s, x) => s + x.an, 0) || 1; let gone = 0;
    hops.forEach(({ a, b, an }, i) => {
      if (an > 1e-6) {
        const x = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]].map((v) => v / Math.sin(an) * Math.min(0.3, 0.2 * an) * (i % 2 ? -1 : 1));      // bowed to the side as well as up, so it is an arc from above too
        const at = (f) => { const m = Math.sin((1 - f) * an) / Math.sin(an), q = Math.sin(f * an) / Math.sin(an), up = R * (1 + Math.min(0.42, 0.42 * an) * Math.sin(Math.PI * f) + 0.002), w = Math.sin(Math.PI * f); return [0, 1, 2].map((j) => (a[j] * m + b[j] * q + x[j] * w) * up); };
        const put = (f, side) => out.push(...at(f), ...at(Math.min(1, f + 0.01)).map((v, j) => (f > 0.985 ? 2 * at(1)[j] - at(0.99)[j] : v)), side, (gone + an * f) / all, all, n + i + f, ...rgb);
        for (let s = 0; s < SEG; s++) { const p = s / SEG, q = (s + 1) / SEG; put(p, -1); put(p, 1); put(q, -1); put(q, -1); put(p, 1); put(q, 1); }
      }
      gone += an;
    });
    n += stops.length;
  });
  return new Float32Array(out);
}

/* ---------- shaders ---------- */

const QUAD = `#version 300 es
out vec2 uv; void main() { uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(uv * 2. - 1., 0., 1.); }`;
const COPY = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uAir;
void main() { o = vec4(texture(uAir, uv).rgb, 1.); }`;
const AIR = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform mat3 uTurn; uniform vec4 uCam, uFit, uMeteor; uniform vec3 uSun, uMoon; uniform sampler2D uLand;
const float R = ${R}, AWAY = ${AWAY.toFixed(1)};
float h(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h(i), h(i + vec3(1, 0, 0)), f.x), mix(h(i + vec3(0, 1, 0)), h(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h(i + vec3(0, 0, 1)), h(i + vec3(1, 0, 1)), f.x), mix(h(i + vec3(0, 1, 1)), h(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float fbm(vec3 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.07 + 3.1; a *= .5; } return s; }
// One thin shell of northern or southern lights: a wavering ring around the magnetic pole, hung with curtains.
float lights(vec3 w, float t) {
  float side = sign(w.y); vec3 pole = side * normalize(vec3(-.153, .987, .048)); float c = acos(clamp(dot(w, pole), -1., 1.)), a = atan(w.x, w.z);
  float ring = .39 + .045 * sin(a * 3. + t * .11) + .022 * sin(a * 7. - t * .17), d = (c - ring) / .042;
  vec2 go = vec2(cos(a), sin(a)); return exp(-d * d) * (.2 + 1.3 * pow(noise(vec3(go * 24., t * .4 + side)), 2.)) * (.35 + .65 * smoothstep(.2, .65, noise(vec3(go * 2.4, t * .07 + 9. * side))));
}
void main() {
  float t = uFit.w, K = 2.05 * uFit.x * uCam.x, near = clamp(log2(max(uCam.x, 1.)) / 3.2, 0., 1.); vec2 s = (uv * 2. - 1.) * vec2(uCam.w, 1.);
  vec3 O = vec3(0., -uCam.y, AWAY - uCam.z), D = normalize(vec3(s / K, -1.)), c = vec3(0.);
  float b = dot(O, D), q = b * b - dot(O, O) + R * R; bool hit = q > 0. && b < 0.;
  float night = 1.;
  if (hit) {
    vec3 n = (O + D * (-b - sqrt(q))) / R, w = n * uTurn; float sd = dot(n, uSun), day = smoothstep(-.1, .42, sd), rim = pow(1. - max(0., dot(n, -D)), 3.); night = 1. - day;
    float la = asin(clamp(w.y, -1., 1.)), lo = atan(w.x, w.z), land = smoothstep(.3, .7, texture(uLand, vec2(lo / 6.2831853 + .5, la / 3.1415927 + .5)).r) * (1. - near), ice = smoothstep(1.12, 1.3, abs(la));
    vec3 sea = vec3(.012, .075, .2), soil = mix(vec3(.07, .15, .06), vec3(.24, .17, .07), smoothstep(.35, .65, noise(w * 7.) + .25 * (1. - abs(abs(la) - .42) * 4.)));
    vec3 ground = mix(mix(sea, soil, land), vec3(.36, .42, .5), ice * (1. - near));
    float v = 1. - near * .8;
    if (near < .98) {
      vec3 p = w * 4.2; float an = t * .008; p.xz = mat2(cos(an), sin(an), -sin(an), cos(an)) * p.xz; vec3 bend = vec3(fbm(p * .8 + 5.), fbm(p * .8 + 11.), fbm(p * .8 + 17.)) - .5; float cloud = smoothstep(.44, .78, fbm(p * vec3(1., 1.7, 1.) + 2.6 * bend)) * (.55 + .45 * noise(p * 9.));
      c += cloud * (1. - near) * (vec3(.42, .46, .52) * day * (.45 + .55 * max(sd, 0.)) + vec3(.012, .016, .03)); ground *= 1. - .6 * cloud;
    }
    c += ground * day * (.55 + .6 * max(sd, 0.)) * v;
    c += vec3(1., .78, .5) * pow(max(0., dot(reflect(D, n), uSun)), 42.) * (1. - land) * .5 * (1. - near);          // the sun lying on the sea
    float e = sd - .01; c += (vec3(1., .36, .12) * exp(-e * e * 520.) * .15 + vec3(.75, .12, .42) * exp(-(e + .055) * (e + .055) * 420.) * .07 + vec3(1., .36, .12) * exp(-e * e * 90.) * rim * .6) * pow(1. - near, 1.6);      // a thin line of sunset, pink on the night side
    c += vec3(.16, .46, 1.) * rim * (.07 + .85 * day);
  } else {
    float far = length(O - b * D) , a = max(0., far / R - 1.); vec3 n = normalize(O - b * D); float sd = dot(n, uSun), lit = smoothstep(-.35, .45, sd), dusk = exp(-pow((sd + .02) / .2, 2.)), ahead = pow(max(0., dot(D, uSun)), 12.);
    float air = exp(-a * 30.) * .95 + exp(-a * 8.) * .16;
    c += air * (vec3(.14, .44, 1.) * (.05 + lit) + vec3(1., .34, .12) * dusk * .5 + vec3(1., .7, .4) * ahead * 1.6);
    if (uMeteor.z != 0.) { vec2 m = uMeteor.zw, e = s - uMeteor.xy; float l = length(m), k = clamp(dot(e, m) / (l * l), 0., 1.), z = length(e - m * k); c += vec3(.8, .92, 1.) * exp(-z * 300.) * (1. - k) * (1. - k) * 1.5; }
  }
  if (uCam.x < 9.) {                         // curtains seen through nine thin shells, green at the foot and violet at the top
    vec3 au = vec3(0.);
    for (int i = 0; i < 9; i++) {
      float f = float(i) / 8., r = R * (1.012 + .085 * f), z = b * b - dot(O, O) + r * r; if (z < 0.) continue; z = sqrt(z); vec3 hue = mix(vec3(.12, 1., .48), vec3(.62, .2, 1.), smoothstep(.2, 1., f)) * (1. - .75 * f);
      vec3 n = (O + D * (-b - z)) / r; au += hue * lights(n * uTurn, t) * (1. - smoothstep(-.25, .15, dot(n, uSun)));
      if (!hit) { n = (O + D * (-b + z)) / r; au += hue * lights(n * uTurn, t) * (1. - smoothstep(-.25, .15, dot(n, uSun))); }
    }
    c += au * .26 * (1. - smoothstep(2., 9., uCam.x));
  }
  vec3 M = O - uMoon; float mb = dot(M, D), mr = .1, mq = mb * mb - dot(M, M) + mr * mr, shy = 1. - smoothstep(.6, 1.5, uMoon.z), front = -b - sqrt(max(q, 0.));
  if (!hit || -mb < front) {
    c += vec3(.5, .55, .7) * .05 * exp(-max(0., length(M - mb * D) - mr) * 14.) * shy;
    if (mq > 0. && mb < 0.) { vec3 n = (M + D * (-mb - sqrt(mq))) / mr; c = mix(c, vec3(.78, .76, .72) * (.02 + max(0., dot(n, uSun))) * (.62 + .6 * fbm(n * uTurn * 4.)), shy * smoothstep(0., .0012, mq)); }
  }
  o = vec4(max(c, 0.) * uFit.z * .52, 1.);
}`;
const RIBBON = `#version 300 es
precision highp float;
layout(location=0) in vec3 a; layout(location=1) in vec3 ahead; layout(location=2) in vec4 k; layout(location=3) in vec3 hue;     // k: side, how far along the trip, its length, when it happened
uniform mat3 uTurn; uniform vec4 uCam, uFit; uniform vec3 uShow; out vec3 v; out float x; out float heat;
vec3 at(vec3 p) { float z = ${AWAY.toFixed(1)} - p.z - uCam.z; return vec3((p.xy + vec2(0., uCam.y)) * 2.05 * uFit.x * uCam.x / max(z, .05), z); }
void main() {
  vec3 p = uTurn * a, A = at(p), B = at(uTurn * ahead); if (A.z < .1) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float r = length(p), seen = smoothstep(-.03, .1, p.z / r - cos(acos(${(R / AWAY).toFixed(5)}) + acos(min(1., ${R} / r)))), close = pow(max(uCam.x, 1.), .55);
  float head = fract(uFit.w * .1 / sqrt(max(k.z, .05)) + k.z * 7.3) * 1.25, back = (head - k.y) * k.z; heat = step(0., back) * exp(-back * 11. * close) * step(head, 1.2);
  float age = uShow.x - k.w; float fresh = exp(-max(age, 0.) * 2.2) * step(age, 60.); v = hue * seen * uFit.z * .74 * smoothstep(0., .04, age) * (1. + 2.5 * fresh); heat = max(heat, fresh * .8) * seen;
  vec2 d = B.xy - A.xy; d = length(d) > 1e-7 ? normalize(d) : vec2(1., 0.); x = k.x; A.xy += vec2(-d.y, d.x) * k.x * uShow.y * (1. + 1.4 * heat);
  gl_Position = vec4(A.x / uCam.w, A.y, 0., 1.);
}`;
const GLOW = `#version 300 es
precision highp float;
in vec3 v; in float x; in float heat; out vec4 o;
void main() { float e = x * x, core = exp(-e * 46.), halo = exp(-e * 6.) * (1. - e); o = vec4(v * (core * .62 + halo * .16) + (v * halo * 1.1 + vec3(dot(v, vec3(.4))) * core * 2.6) * heat, 1.); }`;

/* ---------- drawing ---------- */

const ask = (q) => globalThis.matchMedia?.(q) || { matches: false }, quiet = ask('(prefers-reduced-motion: reduce)'), small = ask('(max-width: 720px)');
let meteor = null, next = 6;
function program(gl, vs, fs) {
  const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); }
  gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u };
}
const spun = (m, [x, y, z]) => [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z];
const wear = (gl, { p, u }, c, turn, gain) => { gl.useProgram(p); gl.uniformMatrix3fv(u.uTurn, false, turn); gl.uniform4f(u.uCam, c.zoom, c.lift, c.cam, c.aspect); gl.uniform4f(u.uFit, c.fit, c.dpr, gain, c.time); };

// The air goes on first, at a lower resolution because it is all soft, and the map is drawn over it.
export function air(gl, c, kept, turn, sun, moon) {
  const k = kept.space ||= { air: program(gl, QUAD, AIR), copy: program(gl, QUAD, COPY), ribbon: program(gl, RIBBON, GLOW) }, part = (small.matches ? 0.42 : 0.5) * (0.5 + 0.5 * c.ease), w = Math.ceil(kept.w * part), h = Math.ceil(kept.h * part);
  if (k.w !== w || k.h !== h) {
    if (k.tex) { gl.deleteTexture(k.tex); gl.deleteFramebuffer(k.fb); } Object.assign(k, { w, h, tex: gl.createTexture(), fb: gl.createFramebuffer() }); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, k.tex);
    if (kept.hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    gl.bindFramebuffer(gl.FRAMEBUFFER, k.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, k.tex, 0);
  }
  if (!quiet.matches && c.time > next) { const a = -0.5 - Math.random() * 0.7, left = Math.random() < 0.5 ? -1 : 1; meteor = { t: c.time, x: left * Math.random() * c.aspect, y: 0.55 + Math.random() * 0.4, dx: -left * Math.cos(a), dy: Math.sin(a) }; next = c.time + 9 + Math.random() * 14; }
  let m = [0, 0, 0, 0]; if (meteor) { const f = (c.time - meteor.t) / 0.9; if (f > 1 || f < 0) meteor = null; else { const far = f * 1.1, tail = -0.34 * Math.sin(Math.PI * f) - 0.001; m = [meteor.x + meteor.dx * far, meteor.y + meteor.dy * far, meteor.dx * tail, meteor.dy * tail]; } }
  gl.disable(gl.BLEND); gl.bindVertexArray(kept.empty); gl.bindFramebuffer(gl.FRAMEBUFFER, k.fb); gl.viewport(0, 0, w, h); wear(gl, k.air, c, turn, c.gain); const u = k.air.u;
  gl.uniform3fv(u.uSun, spun(turn, sun)); gl.uniform3fv(u.uMoon, spun(turn, moon).map((v) => v * 2.3)); gl.uniform4fv(u.uMeteor, m); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, kept.land); gl.uniform1i(u.uLand, 6); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, kept.scene.fb); gl.viewport(0, 0, kept.w, kept.h); gl.useProgram(k.copy.p); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, k.tex); gl.uniform1i(k.copy.u.uAir, 5); gl.drawArrays(gl.TRIANGLES, 0, 3);
}
export function streaks(gl, c, kept, turn) {
  const k = kept.space; if (!trails.trips || !k) return;
  if (k.version !== trails.version) {
    const d = ribbons(trails.trips); k.version = trails.version; k.n = d.length / F; k.vao ||= gl.createVertexArray(); k.buf ||= gl.createBuffer(); gl.bindVertexArray(k.vao); gl.bindBuffer(gl.ARRAY_BUFFER, k.buf); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    for (const [i, n, at] of [[0, 3, 0], [1, 3, 3], [2, 4, 6], [3, 3, 10]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, F * 4, at * 4); }
  }
  if (!k.n) return; gl.bindVertexArray(k.vao); wear(gl, k.ribbon, c, turn, c.gain); gl.uniform3f(k.ribbon.u.uShow, Math.min(trails.now, 1e6), 9 * c.dpr * 2 / kept.h, 0); gl.drawArrays(gl.TRIANGLES, 0, k.n);
}
