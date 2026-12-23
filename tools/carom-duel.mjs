// How clever are Carom's monsters, and can its bosses be beaten? Plays single tables
// with a person's aim. Usage: node tools/carom-duel.mjs [tables each] [folder with another carom/]
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads'
import { pathToFileURL } from 'node:url'
import { availableParallelism } from 'node:os'
const dir = process.argv[3] ? pathToFileURL(process.argv[3] + '/').href : new URL('../', import.meta.url).href
if (!isMainThread) {
  const { dir, act, kind, n, seed } = workerData, S = await import(dir + 'carom/sim.js'), { makeTable } = await import(dir + 'carom/table.js'), U = await import(dir + 'carom/run.js'), r = Math.random
  const out = { win: 0, n: 0, turns: 0, took: 0, hits: 0, foeTurns: 0, self: 0, left: 0, t: 0 }, t0 = Date.now()
  const val = (B, C) => (C.dealt - B.dealt) + (C.kills - B.kills) * 3 - (C.took - B.took) * 2.2 - (C.over === 'lost' ? 60 : 0) + (C.over === 'won' ? 8 : 0)
  // Judges a shot as a person can: what it hits, not what the monsters will answer.
  const see = (B, sh) => { const C = S.clone(B); S.shoot(C, ...sh); let k = 0; while (C.phase === 'roll' && !C.over && k++ < 2600) { S.step(C); if (!S.awake(C)) break } return val(B, C) + Math.min(...S.foes(C).map((e) => Math.hypot(e.x - C.me.x, e.y - C.me.y)), 60) * 0.02 }
  for (let i = 0; i < n && Date.now() - t0 < 48000; i++) { const R = U.newRun(seed + i * 977, 'ivory', 0); R.act = act; R.floor = 2 + act * 7 + (kind === 'boss' ? 5 : 2); R.at = { layer: kind === 'boss' ? 6 : 2, i: 0 }
    for (let k = 0; k < 2 + act * 3; k++) { const p = U.prizes(R, 'fight'); if (p.length) p[(r() * p.length) | 0].get(R) } R.hp = Math.round(R.maxHp * 0.85)
    const B = makeTable(R, kind); let shots = 0
    while (!B.over && shots++ < 40) { let best = null, bs = -1e9; const t = S.foes(B)
      for (let k = 0; k < 26; k++) { const o = t[(r() * t.length) | 0], a = k % 3 && o ? Math.atan2(o.y - B.me.y, o.x - B.me.x) + (r() - 0.5) * 0.14 : r() * 6.283, sh = [a, 0.5 + r() * 0.5, 0, r() < 0.3 ? r() * 2 - 1 : 0], s = see(B, sh); if (s > bs) { bs = s; best = sh } }
      S.shoot(B, best[0] + (r() + r() - 1) * 0.03, best[1], best[2], best[3]); let g = 0, done = false; while (!done && B.phase === 'roll' && g++ < 5000) done = S.advance(B)
      if (B.phase === 'foes') { const roll = S.foes(B).filter((e) => ['roll', 'hunt'].includes(S.FOES[e.foe].act)), took = B.took; out.foeTurns += roll.length; B.ev.length = 0; while (!done && g++ < 9000) done = S.advance(B); if (B.took > took) out.hits += B.ev.filter((e) => e.k === 'ouch' && !e.fall).length; out.self += B.ev.filter((e) => e.k === 'die' && e.foe !== 'fuse').length } B.ev.length = 0 }
    out.n++; out.turns += shots; out.took += B.took; if (B.over === 'won') { out.win++; out.left += B.hp } }
  parentPort.postMessage(out)
} else {
  const n = +process.argv[2] || 12, jobs = []; for (const kind of ['fight', 'boss']) for (const act of [0, 1, 2]) for (let k = 0; k < 2; k++) jobs.push({ dir, act, kind, n: Math.ceil(n / 2), seed: 11 + k * 50021 + act * 7 }); const res = {}
  await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, async () => { while (jobs.length) { const j = jobs.shift(), o = await new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: j }).once('message', ok).once('error', no)), q = (res[j.kind + ' act ' + (j.act + 1)] ||= {}); for (const k in o) q[k] = (q[k] || 0) + o[k] } }))
  for (const [k, q] of Object.entries(res).sort()) console.log(`${k}: won ${q.win}/${q.n} · ${(q.turns / q.n).toFixed(1)} shots · lost ${(q.took / q.n).toFixed(1)} life · a monster's charge hits ${(q.hits / q.foeTurns * 100).toFixed(0)}% · throws itself or a friend away ${(q.self / q.foeTurns * 100).toFixed(1)}%`)
}
