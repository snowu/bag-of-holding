// Plays Breakwater without a screen, on every core. Compares doing nothing, random
// gestures, and a planner that tries N ideas in the foresight and keeps the best.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { simulate, worth, rng, pack, unpack, N, LAYERS } from '../breakwater/sim.js'
import { CARDS, START, costOf, lenOf } from '../breakwater/cards.js'
import { makeIsle } from '../breakwater/isle.js'
const DECKS = [START, [...START, 'frost', 'lift', 'vent', 'pillar'], [...START, 'frost', 'lift', 'quake', 'sink', 'maw', 'bulwark', 'grove', 'ebb']]
function idea(S, hand, energy, r) {
  const plays = [], h = [...hand]; let e = energy
  for (let g = 0; g < 8 && h.length && e >= 0; g++) {
    const i = Math.floor(r() * h.length), id = h[i], c = { id, up: false }; if (costOf(c) > e) continue; h.splice(i, 1); e -= costOf(c); const C = CARDS[id]
    const live = S.things, soon = S.script.filter((q) => q.turn === S.turn && q.k === 'spawn'), b = r.pick(S.builds), t = live.length && r() < 0.75 ? r.pick(live) : soon.length && r() < 0.6 ? r.pick(soon) : b, k = Math.hypot(b.x - t.x, b.y - t.y) || 1, u = r() * 0.8
    const x = Math.max(3, Math.min(92, t.x + (b.x - t.x) * u + (r() - 0.5) * 6)), y = Math.max(3, Math.min(92, t.y + (b.y - t.y) * u + (r() - 0.5) * 6)); let a = Math.atan2(b.y - t.y, b.x - t.x) + (C.shape === 'line' ? Math.PI / 2 : Math.PI) + (r() - 0.5); const L = lenOf(c) * 0.5, cl = (v) => Math.max(1, Math.min(94, v))
    plays.push({ id, up: false, pts: C.shape === 'line' || C.shape === 'swipe' ? [[cl(x - Math.cos(a) * L), cl(y - Math.sin(a) * L)], [cl(x + Math.cos(a) * L), cl(y + Math.sin(a) * L)]] : C.shape === 'sky' ? [] : [[x, y]] })
  }
  return plays
}
function game({ goal, act, layer, seed, tries }) {
  const r = rng(seed * 77 + tries), deck = DECKS[act].slice(); let S = makeIsle(seed, { goal, act, layer }), pile = [], used = {}
  const light0 = S.builds[0].hp, homes = S.builds.filter((b) => b.k === 'house').length
  while (!S.over) {
    const hand = []; while (hand.length < 5) { if (!pile.length) pile = deck.map((d) => [r(), d]).sort((a, b) => a[0] - b[0]).map((q) => q[1]); hand.push(pile.pop()) }
    let best = null; for (let i = 0; i < Math.max(1, tries); i++) { const p = tries ? idea(S, hand, 3, r) : [], q = simulate(S, p, { frames: false }), v = worth(q.S); if (!best || v > best.v) best = { v, q, p } }
    for (const p of best.p) used[p.id] = (used[p.id] || 0) + 1
    S = best.q.S
  }
  return { goal, act, layer, tries, over: S.over, light: light0 - S.builds[0].hp, homes: S.builds.filter((b) => b.k === 'house' && b.hp > 0).length / homes, turn: S.turn, kills: S.kills, used }
}
if (!isMainThread) { parentPort.on('message', (j) => parentPort.postMessage(game(j))) } else {
  let fails = 0; const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) fails++ }
  // foresight is the truth: same plan twice, and through a save, gives the same world
  { const r = rng(4); let S = makeIsle(5, { act: 1, layer: 2, goal: 'hold' }), same = true; for (let i = 0; i < 4 && !S.over; i++) { const p = idea(S, DECKS[2], 4, r), a = simulate(S, p).S, b = simulate(unpack(JSON.parse(JSON.stringify(pack(S)))), p, { frames: false }).S; for (const k of LAYERS) for (let q = 0; q < N * N; q++) if (a[k][q] !== b[k][q]) same = false; if (JSON.stringify(a.things) !== JSON.stringify(b.things)) same = false; S = a } check(same, 'the foresight, the real turn and a reloaded save all agree to the last grain') }
  const n = +process.argv[2] || 4, jobs = [], T = +process.argv[3] || 14
  for (const [act, layer, goal] of [[0, 0, 'hold'], [0, 2, 'hold'], [0, 3, 'surge'], [0, 4, 'crab'], [1, 1, 'hold'], [1, 2, 'basin'], [1, 4, 'peak'], [2, 2, 'hold'], [2, 3, 'surge'], [2, 4, 'moon']].filter((q) => !process.argv[4] || q[2] === process.argv[4])) for (const tries of [0, 1, T]) for (let i = 0; i < n; i++) jobs.push({ goal, act, layer, seed: i * 13 + 3, tries })
  jobs.sort((a, b) => b.tries - a.tries); const res = [], used = {}
  await Promise.all([0, 1, 2, 3].map(() => new Promise((done) => { const w = new Worker(new URL(import.meta.url)); const next = () => { const j = jobs.shift(); if (!j) { w.terminate(); return done() } w.postMessage(j) }; w.on('message', (m) => { res.push(m); next() }); w.on('error', (e) => { console.log(e); fails++; done() }); next() })))
  const av = (l, k) => l.reduce((a, b) => a + b[k], 0) / l.length, tot = {}
  for (const key of [...new Set(res.map((r) => `${r.act}/${r.layer} ${r.goal}`))].sort()) console.log(key.padEnd(11) + [0, 1, T].map((t) => { const l = res.filter((r) => r.tries === t && `${r.act}/${r.layer} ${r.goal}` === key); for (const q of l) { (tot[t] ||= []).push(q); if (t === T) for (const u in q.used) used[u] = (used[u] || 0) + q.used[u] } return ` | ${t === 0 ? 'idle' : t === 1 ? 'random' : 'plans'} light −${av(l, 'light').toFixed(1)} roofs ${(av(l, 'homes') * 100).toFixed(0)}% kills ${av(l, 'kills').toFixed(1)}` }).join(''))
  console.log('plays', JSON.stringify(used)); const S0 = (t) => av(tot[t], 'homes') * 4 - av(tot[t], 'light') * 0.4
  check(S0(T) > S0(0) + 0.6, `planning beats doing nothing (${S0(T).toFixed(2)} against ${S0(0).toFixed(2)})`); check(S0(T) > S0(1) + 0.4, `planning beats random gestures (${S0(1).toFixed(2)})`)
  process.exit(fails ? 1 : 0)
}
