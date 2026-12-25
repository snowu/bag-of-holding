// Things adrift: how often they come, how often they land by themselves, and how often
// one gesture, or two, can bring them in the same turn.
// Usage: breakwater-adrift.mjs [first seed] [seeds]
import { simulate, clone, pack, unpack, rng, N } from '../breakwater/sim.js'
import { CARDS, lenOf } from '../breakwater/cards.js'
import * as H from '../breakwater/home.js'
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++ }
const place = (R, S, id) => { let b = null; for (let x = 10; x < 110; x += 3) for (let y = 10; y < 110; y += 3) if (!H.cannot(R, S, id, x, y)) { const v = Math.hypot(x - 60, y - 60); if (!b || v < b.v) b = { v, x, y } } H.build(R, S, id, b.x, b.y) }
const from = +process.argv[2] || 1, many = +process.argv[3] || 2, by = {}, cl = (v) => Math.max(2, Math.min(N - 3, v)); let offers = 0, nights = 0, idle = 0, one = 0, two = 0, same = true
const landed = (q) => q.ev.some((e) => e.type === 'ashore')
for (let seed = from; seed < from + many; seed++) for (const way of ['tide', 'cinder', 'green']) for (const night of [1, 4, 7]) {
  const { R, S } = H.newHome(seed * 517, 0, way), r = rng(seed * 91 + night); place(R, S, 'light'); place(R, S, 'house'); place(R, S, 'house'); R.night = night; const o = H.choices(R, S)[0]; nights++; const d = o.script.find((e) => e.k === 'drift'); if (!d) continue; offers++
  H.begin(R, S, o); d.turn = S.turn; const now = simulate(S, [], { frames: false }); if (landed(now)) { idle++; continue }
  const aim = (id) => { const C = CARDS[id], a = Math.atan2(60 - d.y, 60 - d.x) + (r() - 0.5) * 0.9, L = lenOf({ id }), p = [d.x - Math.cos(a) * (id === 'lift' || id === 'pillar' || id === 'quake' ? r() * 5 : r() * 9) + (r() - 0.5) * 3, d.y - Math.sin(a) * r() * 9 + (r() - 0.5) * 3].map(cl); return { id, up: false, cost: 0, pts: C.shape === 'sky' ? [] : C.shape === 'spot' ? [p] : [p, [cl(p[0] + Math.cos(a) * L), cl(p[1] + Math.sin(a) * L)]] } }
  const hand = ['gale', 'spate', 'ridge', 'lift', 'pillar', 'current', 'drawback', 'swell', 'flare']; let got = 0; for (const id of hand) for (let k = 0; k < 7; k++) { const q = simulate(S, [aim(id)], { frames: false }); if (landed(q)) { by[id] = (by[id] || 0) + 1; got = 1; break } }
  one += got; if (!got) for (let k = 0; k < 14; k++) if (landed(simulate(S, [aim(r.pick(hand)), aim(r.pick(hand))], { frames: false }))) { two++; break }
  if (offers < 3) { const a = simulate(S, [aim('gale')], { frames: false }).S, b = simulate(unpack(JSON.parse(JSON.stringify(pack(S)))), [], { frames: false }).S; same &&= JSON.stringify(b.adrift) === JSON.stringify(now.S.adrift) && a.uid === b.uid }
}
// left alone for a whole night: most should still be out there, or gone, at dawn
let gone = 0, all = 0, bare = 0; for (let s = from; s < from + 24; s++) for (const n of [1, 4]) { let { R, S } = H.newHome(s * 7717, 0, 'tide'); place(R, S, 'light'); place(R, S, 'house'); R.night = n; const o = H.choices(R, S)[0], d = o.script.filter((e) => e.k === 'drift').length; if (n === 1 && !d) bare++; if (!d) continue; all += d; H.begin(R, S, o); while (!S.over) S = simulate(S, [], { frames: false }).S; gone += S.saved.length }
console.log(`${gone} of ${all} landed by themselves in a whole night`); ok(gone / all < 1 / 3, 'left alone, it mostly stays out there: only low tides and great waves bring it in'); ok(!bare, 'the second night always brings a raft')
console.log(`${offers} of ${nights} nights; landed alone ${idle}, one gesture ${one}, only two gestures ${two}; by`, JSON.stringify(by))
ok(offers / nights > 0.6, 'most nights bring something'); ok(idle / offers < 0.25, 'it rarely lands by itself'); ok((one + two) / (offers - idle) > 0.8, 'you can nearly always bring it in, in one turn'); ok(same, 'a reloaded island drifts the same way')
process.exit(fails ? 1 : 0)
