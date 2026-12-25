// Dry-runs Parry's rules at thousands of bars per second. Every kind of mashing
// must lose; better timing must climb further; composing must beat only parrying.
import { Duel, FOES, PEDALS, rng, cell, N, COST, FULL } from '../parry/duel.js'
import * as U from '../parry/run.js'
let fails = 0; const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) fails++ }
const gauss = (r) => (r() + r() + r() + r() - 2) * 1.73
export function play(id, o, player, r, max = 400) { const d = new Duel(id, o), S = {}; for (let t = 0; t < max && !d.over; t += 1 / 100) { d.update(t); player(d, t, r, S) } return d }
// sd: timing error. slip: chance to misread one thing. o.compose 0 never leaves a note, 1 anywhere open, 2 where it pays.
export const human = (sd, slip, o = {}) => (d, t, r, S) => {
  const { compose = 2, along = 0.6, solo = true } = o; S.q ||= []; S.seen ||= new Set()
  for (const b of d.bars) for (const n of b.blows) if (!S.seen.has(n) && n.t < t + 0.3) { S.seen.add(n); if (n.hollow ? r() >= slip : false) continue; const e = n.t + gauss(r) * sd, side = r() < slip / 2 ? 1 - n.side : n.side; S.q.push({ t: e, side }); if (n.len) S.q.push({ t: n.t1 + gauss(r) * sd, side, up: true }) }
  const b = d.bar; if (S.b !== b.i + '/' + d.t0) S.b = b.i + '/' + d.t0
  // half a step ahead, decide about the coming step
  for (const b of d.bars) if (!b.count) for (let k = 0; k < N; k++) { const T = d.time(b, k), key = b.i * 100 + k; if (T - t > 0.17 || T < t || S.seen.has(key)) continue; S.seen.add(key)
    let room = Math.floor(d.breath / COST) - S.q.filter((p) => p.place).length
    for (const side of [0, 1]) { const c = cell(k, side), n = d.notes.get(c); if (b.blows.some((q) => q.side === side && q.t - T > -0.7 && q.k <= k && k <= q.k + (q.len || 0))) continue
      if (n) { if (b.solo ? true : r() < along) S.q.push({ t: T + gauss(r) * sd, side }); continue }
      if (b.solo || b.guard.has(c) || !compose || !room) continue
      const pays = (x) => d.damage(x, { lv: 0 }, b) + d.touching(x) + (d.bars.some((q) => q.t > b.t && q.blows.some((n) => !n.hollow && cell(n.k, n.side) === x)) ? 1 : 0), open = [...Array(N * 2).keys()].filter((x) => !d.notes.has(x) && !b.guard.has(x)), top = Math.max(...open.map(pays)), jam = [...d.notes.keys()].filter((x) => b.guard.has(x)).length
      const v = compose === 2 ? (d.notes.size < d.cap || pays(c) > pays(d.oldest) + (d.notes.get(d.oldest)?.lv || 0) ? (pays(c) >= top ? 1 : pays(c) >= top - 1 ? 0.5 : 0.05) : 0) : 0.3; if (r() < v) { room--; S.q.push({ t: T + gauss(r) * sd, side, place: true }) } } }
  if (solo && d.meter >= FULL && d.notes.size >= 4) d.solo()
  S.q = S.q.filter((p) => { if (p.t > t) return true; p.up ? d.release(p.side, t) : d.press(p.side, t) })
}
const every = (dt, f) => (d, t, r, S) => { const k = Math.floor(t / dt); if (k !== S.k) { S.k = k; f(d, t, k, r) } }
export const MASH = {
  'fast alternating': every(0.11, (d, t, k) => d.press(k & 1, t)), 'both hands': every(0.16, (d, t) => { d.press(0, t); d.press(1, t) }),
  'both hands on every step': (d, t, r, S) => { const q = d.near(t); if (q && q.off >= 0 && q.off < 0.02 && S.k !== q.b.i * 10 + q.k) { S.k = q.b.i * 10 + q.k; d.press(0, t); d.press(1, t) } },
  'one hand on every step': (d, t, r, S) => { const q = d.near(t); if (q && q.off >= 0 && q.off < 0.02 && S.k !== q.b.i * 10 + q.k) { S.k = q.b.i * 10 + q.k; d.press(q.k & 1, t) } },
  random: (d, t, r) => { if (r() < 0.04) d.press(+(r() < 0.5), t) }, nothing: () => {},
}
export function night(P, seed, o = {}) {
  const r = rng(seed), R = U.newRun(seed * 7919, o); let time = 0
  for (;;) { const l = U.offersAt(R), hurt = R.hp < R.max * 0.5, c = l.find((q) => hurt && q.heal) || r.pick(l), d = play(c.id, { ...U.duelOpts(R, c), seed: seed * 31 + R.at }, P, r); time += d.t; const T = (tally[c.id] ||= [0, 0, 0, 0]); T[0]++; T[1] += d.t; T[2] += d.over !== 'won'; T[3] += R.hp - d.hp
    if (d.over !== 'won') return { won: false, at: R.at, time }; const gift = U.win(R, c, d); if (gift) U.take(R, r.pick(gift)); if (R.done) return { won: true, at: 9, time } }
}
const tally = {}
if (process.argv[1].endsWith('parry-bot.mjs')) {
  const LATE = +process.argv[2] || 0, only = process.env.ONLY?.split(',')
  for (const [k, m] of Object.entries(MASH)) { let won = 0, hurt = 0, n = 0; for (const id in FOES) for (let i = 0; i < 4; i++) { const d = play(id, { seed: i + 9, pedals: ['delay', 'chord'] }, m, rng(i * 77 + 3)); won += d.over === 'won'; hurt += 1 - d.foe.hp / d.foe.max; n++ } check(!won, `${k}: never wins, deals ${(hurt / n * 100).toFixed(0)}% on average`) }
  for (const id in FOES) { let t = 0, miss = 0, w = 0; for (let i = 0; i < 4; i++) { const d = play(id, { seed: i + 4, past: [[0, 3, 6, 9]] }, human(0, 0), rng(i + 1)); t += d.t / 4; miss += d.stats.miss; w += d.over === 'won' } check(w === 4 && !miss, `${id}: flawless play wins untouched, ${t.toFixed(0)}s${miss ? ', missed ' + miss : ''}`) }
  const rate = {}
  for (const [who, sd, slip, o, run] of [['sharp', 0.03, 0.01, {}], ['decent', 0.045, 0.02, {}], ['careless', 0.045, 0.02, { compose: 1 }], ['no solos', 0.045, 0.02, { solo: false }], ['only parries', 0.03, 0.01, { compose: 0 }], ['shaky', 0.06, 0.05, {}], ['shaky, gentle', 0.06, 0.05, {}, { slow: true }], ['lost', 0.1, 0.2, {}]]) { if (only && !only.includes(who)) continue; const n = 40, l = Array.from({ length: n }, (_, i) => night(human(sd, slip, o), i + 1, { late: LATE, ...run })); rate[who] = l.filter((x) => x.won).length / n; console.log(`     ${who.padEnd(14)} ±${sd * 1000}ms wins ${(rate[who] * 100).toFixed(0)}% of nights, reaches ${(l.reduce((a, b) => a + b.at, 0) / n).toFixed(1)}/9, ${(l.reduce((a, b) => a + b.time, 0) / n / 60).toFixed(0)} min`) }
  console.log('     ' + Object.entries(tally).map(([k, [n, t, l, h]]) => `${k} ${(t / n).toFixed(0)}s ${(100 * l / n).toFixed(0)}% lost −${(h / n).toFixed(1)}♥`).join(' · '))
  if (!LATE) { check(rate.sharp > 0.6 && rate.lost < 0.05, 'good timing finishes the night, bad timing does not'); const took = (compose) => Object.keys(FOES).reduce((a, id) => { for (let i = 0; i < 8; i++) a += play(id, { seed: i + 4, past: [[0, 3, 6, 9]], hp: 99, maxHp: 99 }, human(0.04, 0.015, { compose }), rng(i + 1)).t; return a }, 0), quick = took(2) / took(1)
    check(quick < 0.9, `thinking about where notes go ends a duel ${Math.round((1 - quick) * 100)}% sooner than leaving them anywhere`); check(rate.sharp > rate['only parries'] + 0.3, 'only parrying is not enough') }
  process.exit(fails ? 1 : 0)
}
