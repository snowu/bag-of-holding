// Pictures of Threefold for a person to judge: rooms of every kind, a scrub, a statue.
import { harness } from './harness.mjs'
const h = await harness(), V = { width: 360, height: 700 }
const page = async () => { const p = await h.open('threefold', V); return [p, async (n, ms = 900) => { await p.waitForTimeout(ms); await p.screenshot({ path: `.shots/tf-${n}.png` }) }] }
const room = (p, act, layer, type, seed, layout, plan = 1) => p.evaluate(([act, layer, type, seed, layout, plan]) => {
  const L = __three, U = L.U, T = L.T, crew = ['edge', 'reach', 'ward', 'hook', 'ember', 'veil', 'choir', 'still'], C = [crew.slice(0, 3), crew.slice(3, 6), ['choir', 'still', 'edge']][act]
  L.R = { seed, act, late: 0, crew: C, up: {}, taken: [], candles: 3, sand: 12, rooms: 4, par: 2, chords: 0, kin: 0, stage: 'room', path: [], at: { layer, i: 0 }, map: U.newMap(1) }
  const spec = U.specOf(L.R, layer, 0, type); if (layout) spec.layout = layout; let b; for (let k = 0; k < 9; k++) { b = T.build({ ...spec, seed: seed + k }); if (b.way?.selves > 1) break }
  L.R.room = { type, room: T.pack(b.room), way: b.way, order: b.way.order.slice(0, plan), recs: b.way.recs.slice(0, plan), cur: null }; L.enter(); L.choose(L.R.crew.find((a) => !b.way.order.slice(0, plan).includes(a) && (b.way.order[plan] ?? a) === a) || L.R.crew.find((a) => !b.way.order.slice(0, plan).includes(a)))
  const rec = b.way.recs[plan] || []; for (let i = 0; i < 2 && L.phase === 'play' && rec[i]; i++) { L.commit(rec[i]); L.tick(0.4) }
}, [act, layer, type, seed, layout, plan])
const parts = {
  async rooms() { const [p, shot] = await page(); await shot('title', 1500); await room(p, 0, 1, 'hunt', 5, 'tier'); await shot('tier1', 1600); const q = await p.evaluate(() => { const L = __three, u = L.G.view.selves[L.G.cur.i]; return L.tilePx(u.x, Math.max(0, u.y - 1)) }); await p.mouse.move(q[0], q[1]); await p.mouse.down(); await shot('hold', 500); await p.mouse.up(); await room(p, 1, 3, 'elite', 12, 'tier'); await shot('tier2', 1600); await room(p, 2, 3, 'hunt', 33, 'cracked'); await shot('act3', 1600) },
  async more() { const [p, shot] = await page(); await room(p, 0, 2, 'flame', 9, 'tier', 0); await shot('flame', 1600); await room(p, 1, 2, 'bells', 4, 'vault', 2); await shot('bells', 1600); await room(p, 0, 4, 'boss', 3, null); await shot('hour', 1600); await room(p, 1, 4, 'boss', 3, null); await shot('under', 1600); await room(p, 2, 4, 'boss', 3, null, 2); await shot('midnight', 1600) },
  async end() { const [p, shot] = await page(); await room(p, 1, 1, 'hunt', 21, 'tier', 1); await p.evaluate(() => { const L = __three; L.setScrub(4.5) }); await shot('scrub', 1200); await p.evaluate(() => { const L = __three; L.setScrub(null); const w = L.R.room.way || L.G.way, T = L.T, s = T.clone(L.G.room); for (const a of w.order) T.addSelf(s, a); const h = [{ s }]; while (!T.won(h.at(-1).s)) { const n = T.clone(h.at(-1).s); T.beat(n, w.recs.map((r) => r[n.beat] || 'w')); h.push({ s: n }) } L.carve(h, () => L.mapView()) }); await shot('statue', 4200); await p.evaluate(() => __three.uncarve()); await shot('map', 500) },
}
const one = parts[process.argv[2]]; await Promise.all((one ? [one] : Object.values(parts)).map((f) => f())); await h.done()
