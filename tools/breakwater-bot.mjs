// Plays whole runs of Breakwater without a screen, on every core: place, build, pick a
// night, defend it. Compares doing nothing, random gestures, and a planner that tries N
// ideas in the foresight and keeps the best, once for each of the three hands.
// The planner may also do nothing, as a player looking at the bar would.
// Usage: breakwater-bot.mjs [runs] [tries] [late] [tide|cinder|green]. ONLY=idle,random,plans; FROM=seeds to skip;
// WITHOUT=touch,great,hand takes those away, to see what is doing the work
import { Worker, isMainThread, parentPort } from 'node:worker_threads'
import { simulate, worth, rng, pack, unpack, ground, clone, N, LAYERS } from '../breakwater/sim.js'
import { CARDS, lenOf } from '../breakwater/cards.js'
import * as H from '../breakwater/home.js'
const BOSSY = ['crab', 'peak', 'moon']
const legal = (plays, energy, pay) => { let e = energy; for (let i = 0; i < plays.length; i++) { e -= plays[i].cost; if (e + pay.filter((q) => q < i).length < 0) return null } return e + pay.length }
function idea(R, S, hand, energy, r, wise) { // the planner knows to go for the leaders; random play does not
  let last = null; energy += r.pick([0, 0, 1, 2])
  const plays = [], h = [...hand]; let e = energy; const X = process.env.WITHOUT || '', T = !X.includes('touch') && r() < 0.8 ? r.pick(H.WAYS[S.way].touch) : null; if (X.includes('hand')) h.length = 0; if (T) h.push({ id: T, up: S.relics.includes('springtide') })
  if (!X.includes('great') && (S.charge || 0) >= 4 && r() < 0.5) h.push({ id: H.WAYS[S.way].great, up: false })
  for (let g = 0; g < 11 && h.length && e >= 0; g++) {
    const i = Math.floor(r() * h.length), c = h[i]; const k = H.price(R, plays, c); if (k > e) continue; h.splice(i, 1); e -= k; const C = CARDS[c.id]
    const soon = S.script.filter((q) => q.turn === S.turn && q.k === 'spawn'), b = r.pick(S.builds.filter((q) => q.hp > 0)), afloat = [...S.adrift, ...S.script.filter((q) => q.k === 'drift' && q.turn === S.turn)], raft = afloat.length && r() < 0.3 ? r.pick(afloat) : null, chief = wise && S.led && r() < 0.5 && S.things.find((q) => q.lead), t = raft || chief || (S.things.length && r() < 0.75) ? raft || chief || r.pick(S.things) : soon.length && r() < 0.6 ? r.pick(soon) : b, u = r() * 0.8, cl = (v) => Math.max(1.5, Math.min(N - 2.5, v))
    const near = last && r() < 0.55, x = cl(near ? last[0] + (r() - 0.5) * 5 : t.x + (b.x - t.x) * u + (r() - 0.5) * 6), y = cl(near ? last[1] + (r() - 0.5) * 5 : t.y + (b.y - t.y) * u + (r() - 0.5) * 6); if (C.shape !== 'sky') last = [x, y]; const a = Math.atan2(b.y - t.y, b.x - t.x) + (raft ? 0 : C.shape === 'line' ? Math.PI / 2 : Math.PI) + (r() - 0.5), L = lenOf(c) * 0.5
    plays.push({ ...c, cost: k, pts: C.shape === 'line' || C.shape === 'swipe' ? [[cl(x - Math.cos(a) * L), cl(y - Math.sin(a) * L)], [cl(x + Math.cos(a) * L), cl(y + Math.sin(a) * L)]] : C.shape === 'sky' ? [] : [[x, y]] })
  }
  return plays
}
function place(R, S, id, score) { let b = null; for (let y = 10; y < N - 10; y += 2) for (let x = 10; x < N - 10; x += 2) if (!H.cannot(R, S, id, x, y)) { const v = score(ground(S, x, y), x, y); if (!b || v > b.v) b = { v, x, y } } return b && H.build(R, S, id, b.x, b.y) }
function run({ seed, tries, late = 0, way }) {
  const r = rng(seed * 77 + tries), n = H.newHome(seed * 1013, late, way), R = n.R; let S = n.S, why = ''; const log = [], used = {}, met = {}, gifts = [], early = [], hurt = {}, kills = {}, lit = {}, W = H.WAYS[way], L = () => S.builds.find((b) => b.k === 'light'), t0 = Date.now()
  const homeScore = (h, x, y) => -Math.abs(h - H.lastTide(R, S) - 1.2) + S.v[y * N + x] * (way === 'cinder' ? -2 : 1.5) + (S.r[y * N + x] > 0.5 ? 1 : 0) - (L() ? Math.hypot(L().x - x, L().y - y) * 0.06 : 0)
  place(R, S, 'light', (h) => h)
  while (true) {
    while (R.free.house) if (!place(R, S, 'house', homeScore)) break
    while (R.oil >= 3 && L().hp < R.max - 1 && H.build(R, S, 'mend', L().x, L().y)); while (R.oil >= 5 && S.builds.filter((b) => b.k === 'house' && b.hp > 0).length < 7) if (!place(R, S, 'house', homeScore)) break
    if (R.oil >= 8 && !S.builds.some((b) => b.k === W.build && b.hp > 0)) place(R, S, W.build, (h, x, y) => way === 'cinder' ? -Math.abs(Math.hypot(x - S.peak.x, y - S.peak.y) - 13) : way === 'green' ? S.v[y * N + x] * 3 : (Math.hypot(x - (S.springs[0]?.x ?? 60), y - (S.springs[0]?.y ?? 60)) * -0.2) - Math.abs(h - 9))
    const l = H.choices(R, S), o = l[Math.floor(r() * l.length)], hp0 = R.light; H.begin(R, S, o); const up0 = S.builds.filter((b) => b.k === 'house' && b.hp > 0).length
    R.pile = []; let hand = []; while (!S.over) {
      hand = H.deal(R, S, hand); const flame = H.flame(S)
      let best = null; for (let i = 0; i < Math.max(1, tries); i++) { const p = tries && !(tries > 1 && !i) ? idea(R, S, hand, flame, r, tries > 1) : []; let q = simulate(S, p, { frames: false }), left = legal(p, flame, q.pay); if (left == null) { p.pop(); while (p.length && legal(p, flame, []) == null) p.pop(); q = simulate(S, p, { frames: false }); left = legal(p, flame, q.pay) } const v = worth(q.S) + Math.min(left, H.keepUp(R)) * 0.6 + q.S.gift * 0.6 + (q.S.charge || 0) * 0.5 + (q.S.over === 'won' ? 3 : 0); if (!best || v > best.v) best = { v, q, p, left } }
      best.q.S.kept = Math.min(H.keepUp(R), Math.max(0, best.left)); for (const c of best.p) { const k = c.id + (c.ch ? '~' : ''); used[c.id] = (used[c.id] || 0) + 1; if (c.ch) used['charm ' + c.ch] = (used['charm ' + c.ch] || 0) + 1; if (c.i != null) hand = hand.filter((h) => h.i !== c.i) } gifts.push(best.p.filter((c) => !CARDS[c.id].touch).length); for (const e of best.q.ev) if (e.type === 'react' && e.first) met[e.k] = (met[e.k] || 0) + 1
      S = best.q.S; for (const e of best.q.ev) if (e.type === 'death') kills[e.why] = (kills[e.why] || 0) + 1; else if (e.type === 'hurt' && S.builds.some((b) => b.id === e.id)) { const k = o.kind + ':' + e.why; hurt[k] = (hurt[k] || 0) + e.n; if (e.id === L().id) lit[k] = (lit[k] || 0) + e.n }
    }
    if (!BOSSY.includes(o.kind)) { early.push([R.night, S.turn - S.from, S.turn < S.turns ? 1 : 0]) } log.push([o.kind, S.builds.filter((b) => b.k === 'house' && b.hp > 0).length - up0, L().hp - hp0]); R.light = L().hp; if (S.over === 'lost') { why = o.kind; break }
    const d = H.dawn(R, S); if (d.kind === 'moon') break; if (d.relics.length) H.swear(R, S, r.pick(d.relics)); if (d.cards.length) R.deck.push(r.pick(d.cards)); if (d.charms.length && (!d.practise || r() < 0.6)) H.charmed(R, r.pick(d.charms)); else if (d.practise) { const c = R.deck.find((q) => !q.up); if (c) c.up = true }
    if ([1, 4, 7].includes(R.night)) { const s = H.storyFor(R), c = s.opts.filter((q) => !q.need || q.need(R)); r.pick(c).do(R, S); L().hp = R.light; L().max = R.max }
  }
  return { seed, tries, way, late, won: S.over !== 'lost', nights: R.night, light: R.light, landed: R.landed || 0, souls: R.souls, lost: R.lost, sea: +S.sea.toFixed(1), kills: S.kills, why, log, hurt, lit, met, used, gifts, early, dead: kills, ms: Date.now() - t0 }
}
if (!isMainThread) { parentPort.on('message', (j) => parentPort.postMessage(run(j))) } else {
  let fails = 0; const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) fails++ }, runs = +process.argv[2] || 4, T = +process.argv[3] || 6, late = +process.argv[4] || 0
  { // the foresight is the truth, and what you do to the ground is still there days later
    const r = rng(4), { R, S: S0 } = H.newHome(5, 0, 'cinder'); let S = S0, same = true; place(R, S, 'light', (h) => h); place(R, S, 'house', (h) => -Math.abs(h - 8)); place(R, S, 'house', (h) => -Math.abs(h - 9)); H.begin(R, S, H.choices(R, S)[0]); const deck = ['frost', 'fissure', 'vent', 'spring', 'spate', 'bramble', 'bloom', 'lift', 'quake', 'wake'].map((id, i) => ({ id, up: false, ch: ['echo', 'fire', 'cold', 'life', 'tide'][i] }))
    S.relics = R.relics = ['rime', 'heavy', 'lens']; const wall = { id: 'ridge', up: true, pts: [[52, 60], [68, 60]] }, before = S.g[60 * N + 60]
    for (let i = 0; i < 3 && !S.over; i++) { const p = i ? idea(R, S, deck, 4, r) : [wall], a = simulate(S, p).S, b = simulate(unpack(JSON.parse(JSON.stringify(pack(S)))), p, { frames: false }).S; for (const k of LAYERS) for (let q = 0; q < N * N; q++) if (a[k][q] !== b[k][q]) same = false; if (JSON.stringify([a.things, a.builds, a.springs, a.vents]) !== JSON.stringify([b.things, b.builds, b.springs, b.vents])) same = false; S = a }
    check(same, 'the foresight, the real turn and a reloaded save all agree to the last grain'); for (let n = 0; n < 5; n++) { S.builds[0].hp = 10; S.over = null; H.dawn(R, S); H.begin(R, S, H.choices(R, S)[0]); while (!S.over) S = simulate(S, [], { frames: false }).S } check(S.g[60 * N + 60] > before + 4, `a wall raised on night 1 still stands on night 6 (+${(S.g[60 * N + 60] - before).toFixed(1)})`)
  }
  const only = (process.env.ONLY || 'idle,random,plans').split(','), jobs = [], ways = process.argv[5] ? [process.argv[5]] : Object.keys(H.WAYS), from = +process.env.FROM || 0; for (let i = 0; i < runs; i++) for (const way of ways) for (const tries of [T, 1, 0]) if (only.includes(tries > 1 ? 'plans' : tries ? 'random' : 'idle')) jobs.push({ seed: i + 1 + from, tries, late, way }); jobs.sort((a, b) => b.tries - a.tries); const res = []
  await Promise.all([0, 1, 2, 3].map(() => new Promise((done) => { const w = new Worker(new URL(import.meta.url)); const next = () => { const j = jobs.shift(); if (!j) { w.terminate(); return done() } w.postMessage(j) }; w.on('message', (m) => { res.push(m); if (process.env.V) console.log(m.seed, m.tries, m.way, m.ms + 'ms', m.nights, m.log.map((x) => x.join(' ')).join(' | ')); next() }); w.on('error', (e) => { console.log(e); fails++; done() }); next() })))
  const av = (l, k) => (l.reduce((a, b) => a + +b[k], 0) / l.length).toFixed(1), top = (l, k, n) => { const o = {}; for (const q of l) for (const z in q[k]) o[z] = (o[z] || 0) + q[k][z]; const t = Object.values(o).reduce((a, b) => a + b, 0); return Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([z, v]) => `${z} ${(v / t * 100).toFixed(0)}%`).join(', ') }
  for (const way of ways) { for (const [n, t] of [['idle', 0], ['random', 1], ['plans', T]].filter((q) => only.includes(q[0]))) { const l = res.filter((q) => q.way === way && q.tries === t); console.log(`${way.padEnd(7)}${n.padEnd(7)}won ${l.filter((q) => q.won).length}/${l.length} · nights ${av(l, 'nights')} · light ${av(l, 'light')} · people ${av(l, 'souls')} · brought in ${av(l, 'landed')} · roofs lost ${av(l, 'lost')} · died to ${l.filter((q) => q.why).map((q) => q.why + q.nights).join(' ') || '-'}`) } const l = res.filter((q) => q.way === way && q.tries === (only.includes('plans') ? T : only.includes('random') ? 1 : 0)); console.log(`        light hit by ${top(l, 'lit', 6)}\n        kills by ${top(l, 'dead', 6)}\n        hurt by ${top(l, 'hurt', 6)}\n        combos ${top(l, 'met', 7)} · ${(l.reduce((a, q) => a + Object.values(q.met).reduce((x, y) => x + y, 0), 0) / l.reduce((a, q) => a + q.gifts.length, 0)).toFixed(2)} a turn · gestures a turn ${[0, 1, 2, 3, 4, 5, 6].map((n) => Math.round(l.reduce((a, q) => a + q.gifts.filter((g) => g === n).length, 0) / l.reduce((a, q) => a + q.gifts.length, 0) * 100) + '%').join(' ')}\n        killed them all early on ${Math.round(l.flatMap((q) => q.early).reduce((a, e) => a + e[2], 0) / l.flatMap((q) => q.early).length * 100)}% of nights; turns on nights 1-9: ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => { const z = l.flatMap((q) => q.early).filter((e) => e[0] === n); return z.length ? (z.reduce((a, e) => a + e[1], 0) / z.length).toFixed(1) : '-' }).join(' ')}\n        used ${top(l, 'used', 14)}`) }
  const P = res.filter((q) => q.tries === T), I = res.filter((q) => !q.tries); if (P.length && I.length) check(+av(P, 'nights') > +av(I, 'nights') && +av(P, 'souls') > +av(I, 'souls'), 'planning beats doing nothing'); process.exit(fails ? 1 : 0)
}
