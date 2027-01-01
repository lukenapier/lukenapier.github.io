// Where every room goes when you step back and look at all the rabbit holes at once. Only numbers in here, no drawing.
// Each hole is a web: its mouth in the middle, one ring per step down, wound a little so long tunnels spiral.
export const RING = 130, WIND = 0.3;
export function weave({ roots }) {
  const holes = roots.map((root) => {
    const many = []; for (const r of root.order) many[r.depth] = (many[r.depth] || 0) + 1;
    const rings = [0]; for (let d = 1; d <= root.deep; d++) rings[d] = Math.max(rings[d - 1] + RING, many[d] * 96 / (Math.PI * 2));
    const leaves = new Map(), count = (r) => { const n = r.kids.length ? r.kids.reduce((s, k) => s + leaves.get(k), 0) : 1; leaves.set(r, n); };
    [...root.order].reverse().forEach(count);
    const spots = new Map(), todo = [[root, 0, Math.PI * 2]];
    while (todo.length) {
      const [r, a, b] = todo.pop(), turn = (a + b) / 2 + r.depth * WIND - Math.PI / 2, R = rings[r.depth];
      spots.set(r.e.id, { r, x: Math.cos(turn) * R, y: Math.sin(turn) * R, turn, R });
      let at = a; for (const k of r.kids) { const w = (b - a) * leaves.get(k) / leaves.get(r); todo.push([k, at, at + w]); at += w; }
    }
    return { root, rings, spots, size: rings.at(-1) + 90, x: 0, y: 0 };
  });
  // Biggest hole in the middle, the rest settle around it without touching.
  const placed = [];
  for (const hole of [...holes].sort((a, b) => b.size - a.size)) {
    for (let k = 0; placed.length; k++) {
      const a = k * 0.5, d = placed[0].size + 14 * k; hole.x = Math.cos(a) * d; hole.y = Math.sin(a) * d * 0.8;
      if (placed.every((o) => Math.hypot(o.x - hole.x, o.y - hole.y) > o.size + hole.size + 30)) break;
    }
    placed.push(hole);
  }
  const all = new Map(); for (const o of holes) for (const [id, s] of o.spots) all.set(id, { ...s, x: s.x + o.x, y: s.y + o.y, hole: o });
  return { holes, all };
}
