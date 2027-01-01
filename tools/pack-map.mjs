// node tools/pack-map.mjs countries-10m.json states-10m.json
// Packs coastlines, borders and US state lines into personal/world.bin for the globe you can zoom into.
// The files come from the npm packages world-atlas (Natural Earth, public domain) and us-atlas (US Census, public domain).
// Three groups (coasts, borders, states): a count of lines, then per line a count of points and steps of 0.002 degrees, all as varints.
import fs from 'node:fs'; import { createHash } from 'node:crypto';
const STEP = 0.002, bytes = [];
const num = (n) => { while (n > 127) { bytes.push(n & 127 | 128); n = Math.floor(n / 128); } bytes.push(n); };
const signed = (n) => num(n < 0 ? -n * 2 - 1 : n * 2);
// Leave out points that sit almost on a straight line between their neighbours.
function thin(p, tol) {
  const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1; const todo = [[0, p.length - 1]];
  while (todo.length) { const [a, b] = todo.pop(); let far = 0, at = -1; const dx = p[b][0] - p[a][0], dy = p[b][1] - p[a][1], l = Math.hypot(dx, dy);
    for (let i = a + 1; i < b; i++) { const d = l ? Math.abs(dx * (p[i][1] - p[a][1]) - dy * (p[i][0] - p[a][0])) / l : Math.hypot(p[i][0] - p[a][0], p[i][1] - p[a][1]); if (d > far) { far = d; at = i; } }
    if (far > tol) { keep[at] = 1; todo.push([a, at], [at, b]); } }
  return p.filter((_, i) => keep[i]);
}
function read(file, object) {
  const t = JSON.parse(fs.readFileSync(file)), { scale: s, translate: o } = t.transform, uses = new Uint8Array(t.arcs.length);
  const count = (a) => (Array.isArray(a) ? a.forEach(count) : uses[a < 0 ? ~a : a]++); for (const g of t.objects[object].geometries) count(g.arcs || []);
  return t.arcs.map((arc, i) => { let x = 0, y = 0; return { uses: uses[i], line: arc.map(([dx, dy]) => [(x += dx) * s[0] + o[0], (y += dy) * s[1] + o[1]]) }; });
}
const world = read(process.argv[2], 'countries'), states = read(process.argv[3], 'states');
const edge = ([a, b], [c, d]) => (Math.abs(a) > 179.99 && Math.abs(c) > 179.99) || (b < -85 && d < -85);      // where the flat map was cut, not a real coast
let points = 0;
for (const list of [world.filter((a) => a.uses === 1), world.filter((a) => a.uses > 1), states.filter((a) => a.uses > 1)]) {
  const lines = [];
  for (const { line } of list) { let run = [line[0]]; for (let i = 1; i < line.length; i++) { if (edge(line[i - 1], line[i])) { if (run.length > 1) lines.push(run); run = []; } run.push(line[i]); } if (run.length > 1) lines.push(run); }
  num(lines.length);
  for (const l of lines) { const p = thin(l, 0.0035); num(p.length); points += p.length; let x = 0, y = 0; for (const [lon, lat] of p) { const X = Math.round(lon / STEP), Y = Math.round(lat / STEP); signed(X - x); signed(Y - y); x = X; y = Y; } }
}
const out = Buffer.from(bytes); fs.writeFileSync('personal/world.bin', out);
const v = createHash('sha1').update(out).digest('hex').slice(0, 8);
if (fs.existsSync('personal/globe.js')) fs.writeFileSync('personal/globe.js', fs.readFileSync('personal/globe.js', 'utf8').replace(/world\.bin\?v=\w+/, 'world.bin?v=' + v));
console.log({ points, MB: (out.length / 1e6).toFixed(2), v });
