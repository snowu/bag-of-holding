// Where the island's labels go. The most important is placed first, as near its spot as it can
// be without covering another; whatever finds no room says it shorter, and failing that waits.
// A label stays on the side it had last frame if that is still free, give or
// take 3 pixels, so nothing hops about.
const clash = (a, b, give = 0) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 - give && Math.abs(a.y - b.y) < (a.h + b.h) / 2 - give
const SIDES = (w, h) => [[0, 0], [0, -h], [0, h], [w * 0.6, 0], [-w * 0.6, 0], [w * 0.55, -h], [-w * 0.55, -h], [w * 0.55, h], [-w * 0.55, h], [0, -2 * h], [0, 2 * h], [0, -3 * h], [0, 3 * h]]
// labels: { key, x, y, pri, says: [{ t, w, h }, shorter…], near } · blocks: { x, y, w, h } centred, firm if no label may touch it
// must: shown whatever it covers, for a blow to a building
// near: only as far as this many sides, for marks that must stay by their owner
export function layout(labels, blocks, box, last = new Map()) {
  const taken = [...blocks], out = [], kept = new Map()
  for (const l of [...labels].sort((a, b) => a.pri - b.pri)) {
    let hit = null
    for (let n = 0; n < l.says.length && !hit; n++) { const s = l.says[n], all = SIDES(s.w, s.h), was = last.get(l.key), order = all.map((_, i) => i).filter((i) => i < (l.near || 99)); if (was != null && order.includes(was)) order.unshift(was)
      for (const i of order) { const r = { x: Math.max(box.l + s.w / 2, Math.min(box.r - s.w / 2, l.x + all[i][0])), y: Math.max(box.t + s.h / 2, Math.min(box.b - s.h / 2, l.y + all[i][1])), w: s.w, h: s.h }; if (Math.abs(r.x - l.x) > s.w * 0.6 + 40 || Math.abs(r.y - l.y) > s.h * 3 + 40 || taken.some((q) => clash(r, q, i === was && !q.firm ? 3 : 0))) continue; hit = { ...r, t: s.t, l }; kept.set(l.key, i); break } }
    if (!hit && l.must) { const s = l.says[0], at = [...SIDES(s.w, s.h), [0, -4 * s.h], [0, 4 * s.h], [0, 0]].map((d) => ({ x: Math.max(box.l + s.w / 2, Math.min(box.r - s.w / 2, l.x + d[0])), y: Math.max(box.t + s.h / 2, Math.min(box.b - s.h / 2, l.y + d[1])), w: s.w, h: s.h, t: s.t, l })); hit = at.find((r) => !out.some((q) => clash(r, q))) || at[0] }
    if (hit) { taken.push(hit); out.push(hit) }
  }
  last.clear(); for (const [k, i] of kept) last.set(k, i)
  return out
}
// Marks that say the same thing in the same place become one, with a count.
export function gather(l, r) { const out = []; for (const q of l) { const g = out.find((o) => o.t === q.t && Math.hypot(o.x / o.n - q.x, o.top - q.y) < r); if (g) { g.n++; g.x += q.x; g.top = Math.min(g.top, q.y) } else out.push({ ...q, n: 1, top: q.y }) } return out.map((o) => ({ ...o, x: o.x / o.n, y: o.top })) }
