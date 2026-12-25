// Is every gesture worth having? Takes boards from the middle of real runs and tries each
// gesture alone, several ways. Reports how often its best use beats doing nothing, by how
// much, on how many kinds of night, and how often it was the best of all of them.
// Usage: breakwater-gestures.mjs [boards per hand] [ideas]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { simulate, worth, rng, ground, N } from '../breakwater/sim.js'
import { CARDS, lenOf } from '../breakwater/cards.js'
import * as H from '../breakwater/home.js'
const place = (R, S, id, f) => { let b = null; for (let y = 10; y < N - 10; y += 2) for (let x = 10; x < N - 10; x += 2) if (!H.cannot(R, S, id, x, y)) { const v = f(ground(S, x, y), x, y); if (!b || v > b.v) b = { v, x, y } } return b && H.build(R, S, id, b.x, b.y) }
function aimed(S, id, r) { const C = CARDS[id], cl = (v) => Math.max(1.5, Math.min(N - 2.5, v)), soon = S.script.filter((q) => q.turn === S.turn && q.k === 'spawn'), b = r.pick(S.builds.filter((q) => q.hp > 0)), t = S.things.length && r() < 0.8 ? r.pick(S.things) : soon.length ? r.pick(soon) : b, u = r() * 0.7, x = cl(t.x + (b.x - t.x) * u + (r() - 0.5) * 5), y = cl(t.y + (b.y - t.y) * u + (r() - 0.5) * 5), a = Math.atan2(b.y - t.y, b.x - t.x) + (C.shape === 'line' ? Math.PI / 2 : Math.PI) + (r() - 0.5), L = lenOf({ id }) / 2; return { id, up: false, pts: C.shape === 'sky' ? [] : C.shape === 'spot' ? [[x, y]] : [[cl(x - Math.cos(a) * L), cl(y - Math.sin(a) * L)], [cl(x + Math.cos(a) * L), cl(y + Math.sin(a) * L)]] } }
if (!isMainThread) { const { seed, way, ideas } = workerData, r = rng(seed * 31), { R, S: S0 } = H.newHome(seed * 517, 0, way); let S = S0; R.night = 1 + seed % 8; S.sea += R.night * H.RISE; R.oil = 40
  place(R, S, 'light', (h) => h); for (let i = 0; i < 4; i++) place(R, S, 'house', (h) => -Math.abs(h - S.sea - 3)); place(R, S, H.WAYS[way].build, (h) => -Math.abs(h - 9)); H.begin(R, S, H.choices(R, S)[0]); const last = R.last
  for (let i = 0; i < 2; i++) S = simulate(S, [], { frames: false }).S; const base = worth(simulate(S, [], { frames: false }).S), out = {}
  for (const id of [...new Set([...H.COMMON_ALL, ...H.WAYS[way].own])]) { let best = -99; for (let i = 0; i < ideas; i++) best = Math.max(best, worth(simulate(S, [aimed(S, id, r)], { frames: false }).S) - base); out[id] = best }
  parentPort.postMessage({ way, last, out })
} else {
  const n = +process.argv[2] || 4, ideas = +process.argv[3] || 5, from = +process.env.FROM || 0, jobs = [], res = []; for (let i = 1; i <= n; i++) for (const way of Object.keys(H.WAYS)) jobs.push({ seed: i + from, way, ideas })
  await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) { const j = jobs.shift(); await new Promise((done) => { const w = new Worker(new URL(import.meta.url), { workerData: j }); w.on('message', (m) => res.push(m)); w.on('error', (e) => { console.log(e.message); done() }); w.on('exit', done) }) } }))
  const t = {}; for (const { last, out } of res) { const top = Object.entries(out).sort((a, b) => b[1] - a[1])[0][0]; for (const id in out) { const q = (t[id] ||= { n: 0, good: 0, gain: 0, best: 0, on: new Set() }); q.n++; q.gain += Math.max(0, out[id]); if (out[id] > 1) { q.good++; q.on.add(last) } if (id === top) q.best++ } }
  for (const [id, q] of Object.entries(t).sort((a, b) => b[1].gain / b[1].n - a[1].gain / a[1].n)) console.log(`${id.padEnd(11)} helps ${(q.good / q.n * 100).toFixed(0).padStart(3)}% · gain ${(q.gain / q.n).toFixed(1).padStart(4)} · best ${(q.best / q.n * 100).toFixed(0).padStart(2)}% · ${q.on.size} kinds of night · ${q.n} boards`)
}
