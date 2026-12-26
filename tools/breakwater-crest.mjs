// Later nights: a crest has one leader, killing it breaks the rest, and a cleared island
// does not wait for the next crest.
import { simulate, clone } from '../breakwater/sim.js'
import * as H from '../breakwater/home.js'
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++ }
const place = (R, S, id) => { let b = null; for (let x = 10; x < 110; x += 3) for (let y = 10; y < 110; y += 3) if (!H.cannot(R, S, id, x, y)) { const v = Math.hypot(x - 60, y - 60); if (!b || v < b.v) b = { v, x, y } } H.build(R, S, id, b.x, b.y) }
const start = (seed, night) => { const { R, S } = H.newHome(seed * 517, 0, 'tide'); place(R, S, 'light'); place(R, S, 'house'); place(R, S, 'house'); R.night = night; const o = H.choices(R, S).find((q) => !['crab', 'peak', 'moon'].includes(q.kind)); if (!o) return null; H.begin(R, S, o); return { R, S } }
let led = 0, packs = 0, soon = 0, routed = 0
for (let seed = 1; seed <= 8; seed++) for (const night of [0, 1, 3, 4, 6, 7]) { const g = start(seed, night); if (!g) continue; const { S } = g, by = {}
  for (const e of S.script) if (e.pack) (by[e.pack] ||= []).push(e); for (const p of Object.values(by)) { packs++; if (night < 2) soon++; if (p.length > 2 && p.filter((e) => e.lead).length === 1) led++ } }
ok(packs > 10 && led === packs, `each of ${packs} led crests has exactly one leader`); ok(!soon, 'none on the first two nights')
{ const { S } = start(3, 4); S.biome = 0; const t = S.turn; S.script = [1, 0, 0].map((lead, i) => ({ turn: t, k: 'spawn', kind: 'stilt', x: 60 + i * 14, y: 40, pack: 1, lead })); const a = simulate(S, [], { frames: false }); const L = a.S.things.find((q) => q.lead); ok(a.S.things.length === 3 && L.hp === 4, `a leader is tougher (${L?.hp} hearts, not 2)`)
  const q = clone(a.S), l = q.things.find((o) => o.lead); l.hp = 1; q.script = []; const z = simulate(q, [{ id: 'spark', up: false, cost: 0, pts: [[l.x, l.y]] }], { frames: false }), e = z.ev.find((o) => o.type === 'rout'); routed = z.ev.filter((o) => o.type === 'death' && o.why === 'rout').length; ok(e?.n === 2 && routed === 2, `its death breaks the other ${e?.n}; ${routed} of them die of it`) }
{ const { S } = start(3, 4), t = S.turn, T = S.turns; S.script = [{ turn: t + 3, k: 'spawn', kind: 'wader', x: 60, y: 6 }]; const a = simulate(S, [], { frames: false }).S; ok(a.turns === T - 2 && a.early === 2 && a.script[0].turn === a.turn, 'a cleared island skips its two empty turns, and pays for them') }
process.exit(fails ? 1 : 0)
