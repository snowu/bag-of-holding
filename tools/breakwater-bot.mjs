// Plays whole runs of Breakwater without a screen, on every core: place, build, pick a
// night, defend it. Compares doing nothing, random gestures, and a planner that tries N
// ideas in the foresight and keeps the best. Usage: breakwater-bot.mjs [runs] [tries] [late]
import { Worker, isMainThread, parentPort } from 'node:worker_threads'
import { simulate, worth, rng, pack, unpack, ground, clone, N, LAYERS } from '../breakwater/sim.js'
import { CARDS, costOf, lenOf } from '../breakwater/cards.js'
import * as H from '../breakwater/home.js'
function idea(S, hand, energy, r) {
  const plays = [], h = [...hand]; let e = energy
  for (let g = 0; g < 9 && h.length && e >= 0; g++) {
    const i = Math.floor(r() * h.length), c = h[i]; if (costOf(c) > e) continue; h.splice(i, 1); e -= costOf(c); const C = CARDS[c.id]
    const soon = S.script.filter((q) => q.turn === S.turn && q.k === 'spawn'), b = r.pick(S.builds.filter((q) => q.hp > 0)), t = S.things.length && r() < 0.75 ? r.pick(S.things) : soon.length && r() < 0.6 ? r.pick(soon) : b, u = r() * 0.8, cl = (v) => Math.max(1.5, Math.min(N - 2.5, v))
    const x = cl(t.x + (b.x - t.x) * u + (r() - 0.5) * 6), y = cl(t.y + (b.y - t.y) * u + (r() - 0.5) * 6), a = Math.atan2(b.y - t.y, b.x - t.x) + (C.shape === 'line' ? Math.PI / 2 : Math.PI) + (r() - 0.5), L = lenOf(c) * 0.5
    plays.push({ ...c, pts: C.shape === 'line' || C.shape === 'swipe' ? [[cl(x - Math.cos(a) * L), cl(y - Math.sin(a) * L)], [cl(x + Math.cos(a) * L), cl(y + Math.sin(a) * L)]] : C.shape === 'sky' ? [] : [[x, y]] })
  }
  return plays
}
function place(R, S, id, score) { let b = null; for (let y = 10; y < N - 10; y += 2) for (let x = 10; x < N - 10; x += 2) if (!H.cannot(R, S, id, x, y)) { const v = score(ground(S, x, y), x, y); if (!b || v > b.v) b = { v, x, y } } return b && H.build(R, S, id, b.x, b.y) }
function run({ seed, tries, late = 0, low = false }) {
  const r = rng(seed * 77 + tries), n = H.newHome(seed * 1013, late), R = n.R; let S = n.S, why = ''; const log = [], hurt = {}, L = () => S.builds.find((b) => b.k === 'light'), t0 = Date.now()
  const homeScore = (h, x, y) => -Math.abs(h - (low ? 6 : H.lastTide(R, S) + 1.2)) + S.v[y * N + x] * 1.5 - (L() ? Math.hypot(L().x - x, L().y - y) * 0.06 : 0)
  place(R, S, 'light', (h) => h)
  while (true) {
    while (R.free.house) if (!place(R, S, 'house', homeScore)) break
    while (R.oil >= 3 && L().hp < R.max - 1 && H.build(R, S, 'mend', L().x, L().y)); while (R.oil >= 5 && S.builds.filter((b) => b.k === 'house' && b.hp > 0).length < 7) if (!place(R, S, 'house', homeScore)) break
    const l = H.choices(R, S), o = l[Math.floor(r() * l.length)], hp0 = R.light; H.begin(R, S, o); const up0 = S.builds.filter((b) => b.k === 'house' && b.hp > 0).length
    let pile = []; while (!S.over) {
      const hand = []; while (hand.length < H.cards(S) + (R.relics.includes('lens') ? 1 : 0) && hand.length < R.deck.length) { if (!pile.length) pile = R.deck.map((d) => [r(), d]).sort((a, b) => a[0] - b[0]).map((q) => q[1]); hand.push(pile.pop()) }
      let best = null; for (let i = 0; i < Math.max(1, tries); i++) { const p = tries ? idea(S, hand, H.flame(S), r) : [], q = simulate(S, p, { frames: false }), v = worth(q.S); if (!best || v > best.v) best = { v, q } }
      S = best.q.S; for (const e of best.q.ev) if (e.type === 'hurt' && S.builds.some((b) => b.id === e.id)) { const k = o.kind + ':' + e.why; hurt[k] = (hurt[k] || 0) + e.n }
    }
    log.push([o.kind, S.builds.filter((b) => b.k === 'house' && b.hp > 0).length - up0, L().hp - hp0]); R.light = L().hp; if (S.over === 'lost') { why = o.kind; break }
    const d = H.dawn(R, S); if (d.kind === 'moon') break; if (d.relics.length) R.relics.push(r.pick(d.relics)); if (d.cards.length) R.deck.push(r.pick(d.cards)); if (d.practise) { const c = R.deck.find((q) => !q.up); if (c) c.up = true }
    if ([1, 4, 7].includes(R.night)) { const s = H.storyFor(R), c = s.opts.filter((q) => !q.need || q.need(R)); r.pick(c).do(R); L().hp = R.light; L().max = R.max }
  }
  return { seed, tries, low, late, won: S.over !== 'lost', nights: R.night, light: R.light, souls: R.souls, lost: R.lost, sea: +S.sea.toFixed(1), kills: S.kills, why, log, hurt, ms: Date.now() - t0 }
}
if (!isMainThread) { parentPort.on('message', (j) => parentPort.postMessage(run(j))) } else {
  let fails = 0; const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) fails++ }, runs = +process.argv[2] || 4, T = +process.argv[3] || 6, late = +process.argv[4] || 0
  { // the foresight is the truth, and what you do to the ground is still there days later
    const r = rng(4), { R, S: S0 } = H.newHome(5); let S = S0, same = true; place(R, S, 'light', (h) => h); place(R, S, 'house', (h) => -Math.abs(h - 8)); place(R, S, 'house', (h) => -Math.abs(h - 9)); H.begin(R, S, H.choices(R, S)[0]); const deck = ['frost', 'lift', 'vent', 'spring', 'maw'].map((id) => ({ id, up: false }))
    const wall = { id: 'bulwark', up: false, pts: [[52, 60], [68, 60]] }, before = S.g[60 * N + 60]
    for (let i = 0; i < 3 && !S.over; i++) { const p = i ? idea(S, deck, 4, r) : [wall], a = simulate(S, p).S, b = simulate(unpack(JSON.parse(JSON.stringify(pack(S)))), p, { frames: false }).S; for (const k of LAYERS) for (let q = 0; q < N * N; q++) if (a[k][q] !== b[k][q]) same = false; if (JSON.stringify([a.things, a.builds, a.springs]) !== JSON.stringify([b.things, b.builds, b.springs])) same = false; S = a }
    check(same, 'the foresight, the real turn and a reloaded save all agree to the last grain'); for (let n = 0; n < 5; n++) { S.builds[0].hp = 10; S.over = null; H.dawn(R, S); H.begin(R, S, H.choices(R, S)[0]); while (!S.over) S = simulate(S, [], { frames: false }).S } check(S.g[60 * N + 60] > before + 4, `a wall raised on night 1 still stands on night 6 (+${(S.g[60 * N + 60] - before).toFixed(1)})`)
  }
  const jobs = []; for (let i = 0; i < runs; i++) { for (const tries of [T, 1, 0]) jobs.push({ seed: i + 1 + (+process.env.FROM || 0), tries, late }); jobs.push({ seed: i + 1 + (+process.env.FROM || 0), tries: T, late, low: true }) } jobs.sort((a, b) => b.tries - a.tries); const res = []
  await Promise.all([0, 1, 2, 3].map(() => new Promise((done) => { const w = new Worker(new URL(import.meta.url)); const next = () => { const j = jobs.shift(); if (!j) { w.terminate(); return done() } w.postMessage(j) }; w.on('message', (m) => { res.push(m); if (process.env.V) console.log(m.seed, m.tries, m.low ? 'low' : '', m.ms + 'ms', m.nights, m.log.map((x) => x.join(' ')).join(' | ')); next() }); w.on('error', (e) => { console.log(e); fails++; done() }); next() })))
  const av = (l, k) => (l.reduce((a, b) => a + +b[k], 0) / l.length).toFixed(1), g = (t, low = false) => res.filter((q) => q.tries === t && q.low === low)
  for (const [n, l] of [['idle', g(0)], ['random', g(1)], ['plans', g(T)], ['plans, but builds low', g(T, true)]]) { console.log(n.padEnd(22), `won ${l.filter((q) => q.won).length}/${l.length} · nights ${av(l, 'nights')} · light ${av(l, 'light')} · people ${av(l, 'souls')} · roofs lost ${av(l, 'lost')} · died to ${l.filter((q) => q.why).map((q) => q.why + q.nights).join(' ') || '-'}`) }
  const H2 = {}; for (const q of res) for (const k in q.hurt) H2[k] = (H2[k] || 0) + q.hurt[k]; console.log('hurt by', Object.entries(H2).sort((a, b) => b[1] - a[1]).slice(0, 14).map((q) => q.join(' ')).join(' · '))
  check(av(g(T), 'nights') - av(g(1), 'nights') >= 0 && +av(g(T), 'souls') > +av(g(0), 'souls'), 'planning beats doing nothing'); process.exit(fails ? 1 : 0)
}
