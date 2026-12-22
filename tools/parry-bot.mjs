// Dry-runs Parry's rules at thousands of bars per second. Players of different
// timing error climb the whole ladder; every kind of mashing must lose at once.
import { Duel, FOES, rng } from '../parry/duel.js'
import { fit } from '../parry/duel.js'
import * as U from '../parry/run.js'
let fails = 0; const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) fails++ }
const gauss = (r) => (r() + r() + r() + r() - 2) * 1.73
function play(id, o, player, r) {
  const d = new Duel(id, o), hold = [null, null]; let bar = null, plan = []
  for (let t = 0; t < 500 && !d.over; t += 1 / 120) {
    d.update(t)
    if (d.now !== bar) { bar = d.now; plan = player.plan ? player.plan(d, bar, r) : [] }
    for (const p of plan) if (!p.done && t >= p.t) { p.done = true; p.up ? d.release(p.side, t) : d.press(p.side, t) }
    player.mash?.(d, t, r)
  }
  return d
}
// sd: timing error in s. slip: chance to misremember a note's side or fall for a feint.
const human = (sd, slip, along = true) => ({ along, plan(d, b, r) {
  const out = [], e = () => gauss(r) * sd
  if (b.kind === 'plan') { // the dearest riff it can afford that mostly gets past the guard
    let q = { i: -1, v: Math.min(5, d.breath) * 1.9 }; d.riffs.forEach((f, i) => { if (!d.canPlay(i)) return; const n = fit(f, d.F.steps), v = n.filter((x) => f.from === 'drum' || !b.guard.has(x.s)).length * (2 + f.up) + n.length; if (v > q.v) q = { i, v } }); if (q.i >= 0) { d.choose(q.i); this.next = fit(d.riffs[q.i], d.F.steps).map((n) => ({ t: b.t1 + n.s * b.step + e(), side: r() < slip / 2 ? 1 - n.side : n.side })); return [] } d.choose(-1) }
  if (b.kind === 'listen') { // knows the phrase now; aims for the next bar
    const N = d.F.steps, t0 = b.t1
    for (const n of b.ph) { const s = b.T.back ? N - 1 - n.s : n.s; if (n.kind === 'hollow') { if (r() < slip) out.push({ t: t0 + s * d.step + e(), side: n.side }); continue }
      for (let side of n.both ? [0, 1] : [b.T.swap ? 1 - n.side : n.side]) { if (r() < slip) side = 1 - side; const t = t0 + s * d.step + e(); out.push({ t, side }); if (n.len) out.push({ t: t + n.len * d.step + e(), side, up: true }) } }
    this.next = out; if (!this.along || (b.mood !== 'again' && b.mood !== 'yours')) return []
    return b.ph.filter((n) => n.kind !== 'hollow' && (b.mood === 'yours' || this.knew?.has(n.s + '/' + n.side))).flatMap((n) => (n.both ? [0, 1] : [n.side]).map((side) => ({ t: b.t + n.s * b.step + e(), side }))) }
  if (b.kind === 'parry') { this.knew = new Set(b.ph.map((n) => n.s + '/' + n.side)); return this.next }
  if (b.kind === 'plan') { const open = [...Array(d.F.steps).keys()].filter((s) => !b.guard.has(s)); const pick = open.sort(() => r() - 0.5).slice(0, Math.min(5, d.breath)).sort((a, c) => a - c); let side = 0; this.next = pick.map((s) => ({ t: b.t1 + s * d.step + e(), side: (side ^= 1) })); return [] }
  if (b.kind === 'cut') return this.next
  return [] } })
const mash = { every110: { mash(d, t) { const k = Math.floor(t / 0.11); if (k !== this.k) { this.k = k; d.press(k & 1, t) } } }, bothHands: { mash(d, t) { const k = Math.floor(t / 0.16); if (k !== this.k) { this.k = k; d.press(0, t); d.press(1, t) } } }, onGrid: { mash(d, t) { const k = Math.floor((t + 0.001) / d.step); if (k !== this.k) { this.k = k; d.press(0, t); d.press(1, t) } } }, silent: {}, random: { mash(d, t, r) { if (r() < 0.04) d.press(+(r() < 0.5), t) } } }

for (const [name, m] of Object.entries(mash)) { let won = 0, dealt = 0; const n = 5, riffs = [{ sig: 'a', from: 'drum', up: 2, name: 'x', notes: [0, 0.25, 0.5, 0.75].map((p, i) => ({ p, side: i & 1, deg: i })) }]; for (const id in FOES) for (let i = 0; i < n; i++) { const r = rng(i * 77 + 3), d = play(id, { seed: i + 9, riffs }, { ...m }, r); if (d.over === 'won') won++; dealt += 1 - d.foe.hp / d.foe.max } check(won === 0, `${name}: never wins, ${(dealt / n / Object.keys(FOES).length * 100).toFixed(0)}% of foe health on average`) }
for (const id in FOES) { const d = play(id, { seed: 4 }, human(0, 0), rng(1)); check(d.over === 'won' && d.stats.miss === 0, `${id}: flawless play wins untouched in ${(d.now.t1).toFixed(0)}s, ${d.round} rounds`) }
// A whole night: walks the map, steals riffs, takes prizes, meets nobody.
function night(sd, slip, seed, late = 0, along = true, slow = false) {
  const r = rng(seed), R = U.newRun(seed * 7919, { late, slow }); let time = 0, duets = 0, clean = 0
  for (R.act = 0; R.act < 3; R.act++) { R.map = U.newMap(R.seed + R.act); let i = 0
    for (let l = 0; l < U.LAYERS; l++) {
      const n = l ? R.map[l - 1][i].next : R.map[0].map((_, k) => k); const want = R.hp < R.max * 0.5 ? n.find((k) => R.map[l][k].type === 'rest') : null; i = want ?? r.pick(n); const type = R.map[l][i].type; R.at = { layer: l, i }
      if (type === 'rest') { if (R.hp < R.max - 3 || !R.riffs.length) R.hp = Math.min(R.max, R.hp + 5); else U.practise(R, 0); continue }
      if (type === 'shop') { if (R.coins >= 15) { R.coins -= 15; const t = U.techOffers(R, 1, 3)[0]; if (t) U.addTech(R, t.id) } continue } if (type === 'story') { R.hp = Math.min(R.max, R.hp + 1); continue }
      const foe = U.foeAt(R, l, i, type), d = play(foe.id, { ...U.duelOpts(R, foe, l), seed: seed * 31 + l + R.act * 9 }, human(sd, slip, along), r); time += d.now.t1; duets += d.stats.duets; clean += d.stats.clean; tally[foe.id] ||= [0, 0, 0, 0]; const q = tally[foe.id]; q[0]++; q[1] += d.now.t1; q[2] += d.over !== 'won'; q[3] += R.hp - d.hp
      if (d.over !== 'won') return { won: false, at: R.act * 5 + l, time, duets, clean }
      R.beaten.push(foe.id); R.coins += U.pay(d.stats, type === 'star'); R.hp = Math.min(R.max, d.hp + U.recover(R) + (type === 'boss' ? 3 : 0))
      const steal = () => { const f = d.stolen.at(-1); if (!f) return false; if (R.riffs.length < 3) R.riffs.push(f); else R.riffs[2] = f; return true }, tech = () => { const t = U.techOffers(R, 1)[0]; if (t) U.addTech(R, t.id) }
      if (type === 'star') { steal(); tech() } else if (R.riffs.length < 3 && r() < 0.6) steal() || tech(); else tech()
    } }
  return { won: true, at: 15, time, duets, clean }
}
const tally = {}, rate = {}, LATE = +process.argv[2] || 0
for (const [who, sd, slip, along, slow] of [['tight', 0.022, 0.01, true], ['decent', 0.035, 0.03, true], ['silent', 0.035, 0.03, false], ['shaky', 0.05, 0.07, true], ['gentle', 0.05, 0.07, true, true], ['lost', 0.09, 0.2, true]]) { const n = 40, res = Array.from({ length: n }, (_, i) => night(sd, slip, i + 1, LATE, along, slow)), av = (k) => (res.reduce((a, b) => a + b[k], 0) / n); rate[who] = res.filter((x) => x.won).length / n; console.log(`     ${who.padEnd(6)} (±${sd * 1000}ms${along ? '' : ', never sings along'}) finishes ${(rate[who] * 100).toFixed(0)}% of nights · gets ${av('at').toFixed(1)}/15 along · ${(av('time') / 60).toFixed(0)} min · ${av('duets').toFixed(1)} duets · ${av('clean').toFixed(1)} clean riffs`) }
console.log('     ' + Object.entries(tally).map(([k, [n, t, l, h]]) => `${k} ${n}× ${(t / n).toFixed(0)}s ${(100 * l / n).toFixed(0)}% lost −${(h / n).toFixed(1)}♥`).join('\n     '))
check(LATE > 0 || (rate.tight > 0.6 && rate.lost < 0.05), 'good timing finishes the night, bad timing does not'); check(rate.tight >= rate.decent && rate.decent >= rate.shaky, 'better timing climbs further')
// Every stranger's every answer, for a rich healthy player and a broke dying one.
let told = 0; for (const st of U.STORIES) for (const o of st.opts) for (const poor of [0, 1]) { const R = U.newRun(5); if (poor) R.hp = 1; else { R.coins = 50; R.riffs.push({ sig: 'a', from: 'reed', up: 0, name: 'x', notes: [] }) } if (o.need && !o.need(R)) continue; const l = o.do(R); told++; if (!l || /undefined|NaN/.test(l) || R.hp < 1 || R.hp > R.max || R.coins < 0) check(false, `${st.id}: ${o.t}`) }
check(told > 20, `${told} story answers all leave you standing`)
let kind = 0; for (let k = 1; k <= 300; k++) { const R = U.newRun(k * 77); for (R.act = 0; R.act < 3; R.act++) { R.map = U.newMap(R.seed + R.act); let best = R.map[4].map(() => 0); for (let l = 3; l >= 0; l--) best = R.map[l].map((n) => (n.type === 'story') + Math.max(...n.next.map((j) => best[j]))); kind += Math.max(...best) / 300 } }
console.log(`     strangers you can meet in a night, choosing for them: ${kind.toFixed(1)}`); check(kind > 2.5, 'the kind ending is within reach')
process.exit(fails ? 1 : 0)
