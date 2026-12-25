// The generated rooms, headless: the endless clock and the daily three. Is each one
// solved, how many selves does it need, how long to build, and can flailing beat it?
// Usage: node tools/threefold-rooms.mjs [runs] [rooms in each]
import { isMainThread, Worker, workerData, parentPort } from 'node:worker_threads'
import * as T from '../threefold/sim.js'
import * as U from '../threefold/run.js'
const N = +process.argv[2] || 6, DEEP = +process.argv[3] || 21
function room1({ g, n, daily }) {
  const spec = U.specOf(g * 99991 + 17, n, daily), t0 = Date.now(), { room, way, tries } = T.build(spec), o = { g, n, daily, act: spec.act, goal: room.goal, fell: room.goal !== spec.goal || tries >= 60, ms: Date.now() - t0, selves: way?.selves || 0, beats: way?.beats || 0, ok: false, luck: 0 }
  if (!way) return o
  // play the answer back the way a person has to: one self at a time
  const recs = []; way.order.forEach((a, j) => { const s = T.clone(T.unpack(JSON.parse(JSON.stringify(T.pack(room))))); for (let i = 0; i <= j; i++) T.addSelf(s, way.order[i]); recs.push(way.recs[j]); while (s.beat < s.T && !T.won(s)) T.beat(s, recs.map((x) => x[s.beat])); o.ok = T.won(s) })
  const r = T.rng(g + n), x = ['m0', 'm1', 'm2', 'm3', 'm0', 's', 's0', 's1', 's3', 'w']; for (let m = 0; m < 40; m++) { const s = T.clone(room); spec.roster.forEach((a) => T.addSelf(s, a)); while (s.beat < s.T && !T.won(s)) T.beat(s, spec.roster.map(() => r.pick(x))); if (T.won(s)) o.luck++ }
  return o
}
if (!isMainThread) { for (const j of workerData) parentPort.postMessage(room1(j)) } else {
  const jobs = [], out = [], W = 3; for (let g = 1; g <= N; g++) { for (let n = 0; n < DEEP; n++) jobs.push({ g, n, daily: false }); for (let n = 0; n < 3; n++) jobs.push({ g: g + 500, n, daily: true }) }
  await Promise.all(Array.from({ length: W }, (_, k) => new Promise((res) => { const w = new Worker(new URL(import.meta.url), { workerData: jobs.filter((_, i) => i % W === k) }); w.on('message', (m) => out.push(m)); w.on('error', (e) => { console.log(e); res() }); w.on('exit', res) })))
  let fails = 0; const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) fails++ }
  const rows = {}; for (const o of out) { const q = (rows[`${o.act + 1} ${o.goal}`] ??= { n: 0, par: [0, 0, 0, 0], ms: 0, top: 0, beats: 0 }); q.n++; q.par[o.selves]++; q.ms += o.ms; q.top = Math.max(q.top, o.ms); q.beats += o.beats }
  for (const k of Object.keys(rows).sort()) { const q = rows[k]; console.log(`     ${k.padEnd(8)} ${String(q.n).padStart(3)} rooms · selves needed 1/2/3: ${q.par.slice(1).join('/')} · ${(q.beats / q.n).toFixed(1)} beats · built in ${(q.ms / q.n).toFixed(0)} ms, worst ${q.top}`) }
  check(out.length === jobs.length, `${out.length} of ${jobs.length} rooms built`); check(out.every((o) => o.ok), 'every answer works when played one self at a time'); check(!out.some((o) => o.fell), `no room fell back to a plain one (${out.filter((o) => o.fell).length})`)
  const solo = out.filter((o) => o.selves === 1).length; check(solo / out.length < 0.08, `one self alone is enough in ${(100 * solo / out.length).toFixed(0)}%`)
  const luck = out.reduce((a, o) => a + o.luck, 0) / out.length / 40; check(luck < 0.03, `flailing wins ${(100 * luck).toFixed(1)}% of tries`)
  process.exit(fails ? 1 : 0)
}
