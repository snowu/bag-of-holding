// Dry-runs Parry's rules at thousands of bars per second. Players of different
// timing error climb the whole ladder; every kind of mashing must lose at once.
import { Duel, FOES, TIERS, TECHS, FIGURES, rng } from '../parry/duel.js'
let fails = 0; const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) fails++ }
const gauss = (r) => (r() + r() + r() + r() - 2) * 1.73
function play(id, o, player, r) {
  const d = new Duel(id, o), hold = [null, null]; let bar = null, plan = []
  for (let t = 0; t < 400 && !d.over; t += 1 / 120) {
    d.update(t)
    if (d.now !== bar) { bar = d.now; plan = player.plan ? player.plan(d, bar, r) : [] }
    for (const p of plan) if (!p.done && t >= p.t) { p.done = true; p.up ? d.release(p.side, t) : d.press(p.side, t) }
    player.mash?.(d, t, r)
  }
  return d
}
// sd: timing error in s. slip: chance to misremember a note's side or fall for a feint.
const human = (sd, slip) => ({ plan(d, b, r) {
  const out = [], e = () => gauss(r) * sd
  if (b.kind === 'listen') { // knows the phrase now; aims for the next bar
    const N = d.F.steps, t0 = b.t1
    for (const n of b.ph) { const s = b.T.back ? N - 1 - n.s : n.s; if (n.kind === 'hollow') { if (r() < slip) out.push({ t: t0 + s * d.step + e(), side: n.side }); continue }
      for (let side of n.both ? [0, 1] : [b.T.swap ? 1 - n.side : n.side]) { if (r() < slip) side = 1 - side; const t = t0 + s * d.step + e(); out.push({ t, side }); if (n.len) out.push({ t: t + n.len * d.step + e(), side, up: true }) } }
    this.next = out; return [] }
  if (b.kind === 'parry') return this.next
  if (b.kind === 'plan') { const open = [...Array(d.F.steps).keys()].filter((s) => !b.guard.has(s)); const pick = open.sort(() => r() - 0.5).slice(0, d.earned).sort((a, c) => a - c); let side = 0; this.next = pick.map((s) => ({ t: b.t1 + s * d.step + e(), side: (side ^= 1) })); return [] }
  if (b.kind === 'cut') return this.next
  return [] } })
const mash = { every110: { mash(d, t) { const k = Math.floor(t / 0.11); if (k !== this.k) { this.k = k; d.press(k & 1, t) } } }, bothHands: { mash(d, t) { const k = Math.floor(t / 0.16); if (k !== this.k) { this.k = k; d.press(0, t); d.press(1, t) } } }, onGrid: { mash(d, t) { const k = Math.floor((t + 0.001) / d.step); if (k !== this.k) { this.k = k; d.press(0, t); d.press(1, t) } } }, silent: {}, random: { mash(d, t, r) { if (r() < 0.04) d.press(+(r() < 0.5), t) } } }

for (const [name, m] of Object.entries(mash)) { let won = 0, dealt = 0; const n = 5; for (const id in FOES) for (let i = 0; i < n; i++) { const r = rng(i * 77 + 3), d = play(id, { seed: i + 9 }, { ...m }, r); if (d.over === 'won') won++; dealt += 1 - d.foe.hp / d.foe.max } check(won === 0, `${name}: never wins, ${(dealt / n / Object.keys(FOES).length * 100).toFixed(0)}% of foe health on average`) }
for (const id in FOES) { const d = play(id, { seed: 4 }, human(0, 0), rng(1)); check(d.over === 'won' && d.stats.miss === 0, `${id}: flawless play wins untouched in ${(d.now.t1).toFixed(0)}s, ${d.round} rounds`) }
const ladder = (sd, slip, seed) => { const r = rng(seed); let hp = 10, max = 10; const techs = []; for (let k = 0; k < TIERS.length; k++) { const d = play(r.pick(TIERS[k]), { seed: seed * 31 + k, hp, maxHp: max, techs, level: Math.max(0, k - 3) }, human(sd, slip), r); if (d.over !== 'won') return k; hp = Math.min(max, d.hp + 3); const t = r.pick(TECHS.filter((q) => !techs.includes(q.id))); techs.push(t.id); if (t.id === 'heart') { max += 3; hp += 3 } } return TIERS.length }
const rate = {}
for (const [who, sd, slip] of [['tight', 0.022, 0.01], ['decent', 0.035, 0.03], ['shaky', 0.05, 0.07], ['lost', 0.09, 0.2]]) { const n = 60, res = Array.from({ length: n }, (_, i) => ladder(sd, slip, i + 1)); rate[who] = res.filter((x) => x === TIERS.length).length / n; console.log(`     ${who.padEnd(6)} (±${sd * 1000}ms) clears the ladder ${(rate[who] * 100).toFixed(0)}% · average duels won ${(res.reduce((a, b) => a + b) / n).toFixed(1)}/7`) }
check(rate.tight > 0.6 && rate.lost < 0.05 && rate.tight > rate.decent && rate.decent > rate.shaky, 'better timing climbs further')
process.exit(fails ? 1 : 0)
