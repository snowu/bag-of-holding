// Every kind of stop on the climb, headless: is it solved, how many selves does it
// need, how long does it take to build, and can flailing beat it?
// Usage: node tools/threefold-rooms.mjs [climbs] [late hour]
import * as T from '../threefold/sim.js'
import * as U from '../threefold/run.js'
let fails = 0; const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) fails++ }
const N = +process.argv[2] || 3, LATE = +process.argv[3] || 0, all = Object.keys(T.ASPECTS), rows = {}
let broken = 0, unsolved = 0, luck = 0, tries = 0, slow = 0, goalUsed = new Set()
U.LESSONS.forEach((L, i) => { const w = T.solve(U.lesson(i), L.crew, 80, 3); check(w && w.selves === 2, `lesson ${i + 1} needs two selves`) })
for (let g = 0; g < N; g++) for (let act = 0; act < 3; act++) {
  const r = T.rng(g * 77 + act), crew = g ? all.map((a) => [r(), a]).sort((x, y) => x[0] - y[0]).slice(0, 3 + act).map((x) => x[1]) : [...U.BASE]
  const R = { seed: g * 991 + 5, act, late: LATE, crew, up: {}, rooms: act * 4 }; for (const b of U.offers(R, act * 3, 2)) R.up[b.id] = 1
  for (const [type, layer] of [['hunt', 0], ['hunt', 1], ['bells', 1], ['flame', 2], ['elite', 2], ['hunt', 3], ['boss', 4]]) {
    const spec = U.specOf(R, layer, g % 3, type); if (process.argv[4]) spec.layout = type === 'boss' ? spec.layout : process.argv[4]; const t0 = Date.now(), { room, way } = T.build(spec), ms = Date.now() - t0; slow = Math.max(slow, ms)
    const k = `${act + 1} ${type}`, q = (rows[k] ??= { n: 0, par: [0, 0, 0, 0], ms: 0, beats: 0 }); q.n++; q.ms += ms; q.par[way ? way.selves : 0]++; goalUsed.add(room.goal)
    if (!way) { unsolved++; continue } q.beats += way.beats
    // play the answer back the way a person has to: one self at a time
    const recs = []; let ok = false
    way.order.forEach((a, j) => { const s = T.clone(T.unpack(JSON.parse(JSON.stringify(T.pack(room))))); for (let i = 0; i <= j; i++) T.addSelf(s, way.order[i]); recs.push(way.recs[j]); while (s.beat < s.T && !T.won(s)) T.beat(s, recs.map((x) => x[s.beat])); ok = T.won(s) })
    if (!ok) broken++
    for (let m = 0; m < 25; m++) { tries++; const s = T.clone(room), o = crew.slice(0, 3); o.forEach((a) => T.addSelf(s, a)); while (s.beat < s.T && !T.won(s)) T.beat(s, o.map(() => { const x = ['m0', 'm1', 'm2', 'm3', 'm0', 's', 's0', 's1', 's3', 'w']; return x[Math.floor(r() * x.length)] })); if (T.won(s)) luck++ }
  }
}
for (const k in rows) console.log(`     ${k.padEnd(8)} selves needed 1/2/3: ${rows[k].par.slice(1).join('/')} · ${(rows[k].beats / rows[k].n).toFixed(1)} beats · built in ${(rows[k].ms / rows[k].n).toFixed(0)} ms`)
check(!broken, 'every answer works when played one self at a time'); check(!unsolved, `every room was solved (${unsolved} fell back)`); check(goalUsed.size === 4, 'every goal turns up')
check(luck / tries < 0.03, `flailing wins ${(100 * luck / tries).toFixed(1)}% of tries`); console.log(`     slowest room ${slow} ms`)
process.exit(fails ? 1 : 0)
