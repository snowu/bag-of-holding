// Plays whole nights of Carom without a page. "sharp" searches many shots, "decent"
// has a human's aim, "wild" just flings: flinging must not win.
// Usage: node tools/carom-bot.mjs [nights] [late]
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads'
import * as S from '../carom/sim.js'
import { makeTable } from '../carom/table.js'
import * as U from '../carom/run.js'
const STY = { sharp: [90, 0], decent: [34, 0.03], wild: [1, 0] }
const score = (B, C, w) => (C.dealt - B.dealt) + (C.kills - B.kills) * 3 + (C.stars != null ? (B.stars - C.stars) * 6 : 0) - (C.took - B.took) * (w || 3) - (C.over === 'lost' ? 60 : 0) + (C.over === 'won' ? 8 : 0)
export function fight(B, tries, err) { let shots = 0; const r = Math.random
  while (!B.over && shots < 45) { let best = null, bs = -1e9
    if (tries > 1) { const t = S.foes(B).concat(B.balls.filter((b) => b.mate || b.star)); for (let k = 0; k < tries; k++) { const o = t[(r() * t.length) | 0], a = k % 2 && o ? Math.atan2(o.y - B.me.y, o.x - B.me.x) + (r() - 0.5) * 0.12 : r() * 6.283, sh = [a, 0.45 + r() * 0.55, r() < 0.3 ? r() * 2 - 1 : 0, r() < 0.3 ? r() * 2 - 1 : 0], C = S.round(B, sh), s = score(B, C); if (s > bs) { bs = s; best = sh } } } else best = [r() * 6.283, 0.4 + r() * 0.6, 0, 0]
    S.shoot(B, best[0] + (r() + r() - 1) * err, best[1] * (1 + (r() - 0.5) * err * 2), best[2], best[3]); let n = 0; while (!S.advance(B) && n++ < 9000) if (tries === 1 && r() < 0.005) S.useSkill(B, r() * 100, r() * 150); B.ev.length = 0; shots++ }
  return shots }
if (!isMainThread) { const { style, late, seed } = workerData, [tries, err] = STY[style], out = []
  for (const s of seed) { const R = U.newRun(s, 'ivory', late), log = []; let end = null
    while (!end) { const open = U.open(R), n = open[(Math.random() * open.length) | 0], k = U.enter(R, n[0], n[1])
      if (['fight', 'elite', 'boss', 'trick'].includes(k)) { const h0 = R.hp, B = makeTable(R, k), sh = fight(B, tries, err); log.push([R.act, k, sh, h0 - B.hp, B.over]); if (B.over === 'lost' || (!B.over)) { end = 'lost'; break } const w = U.won(R, B); if (w === 'end') { end = 'won'; break } const p = U.prizes(R, k); if (p.length) p[(Math.random() * p.length) | 0].get(R) }
      else if (k === 'bar') { if (R.hp < R.maxHp - 3) R.hp = Math.min(R.maxHp, R.hp + 5); else U.prizes(R, 'elite')[0].get(R) }
      else if (k === 'shop') { for (const q of U.shop(R)) if (R.chalk >= q.cost) { R.chalk -= q.cost; q.get(R) } }
      else { const st = U.story(R); const o = st.opts.filter((q) => !q.can || q.can(R)); o[(Math.random() * o.length) | 0].do(R); if (R.hp <= 0) end = 'lost' } }
    out.push({ end, act: R.act, floor: R.floor, log, charms: R.charms.length, mates: R.mates.length }) }
  parentPort.postMessage(out) } else {
  const n = +process.argv[2] || 8, late = +process.argv[3] || 0; let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ }
  // the line you see is the shot you take
  let same = 0, tot = 0; for (let i = 0; i < 24; i++) { const R = U.newRun(i * 31 + 5, 'ivory', 0); R.act = i % 3; R.floor = 2 + i; const B = makeTable(R, 'fight'), a = S.clone(B), b = JSON.parse(JSON.stringify({ ...B, T: 0, me: 0 })); S.wake(b); const sh = [i, 0.8, 0.3, -0.5]; const C = S.round(a, sh), D = S.round(b, sh); tot++; if (JSON.stringify(C.balls.map((q) => [q.x, q.y, q.hp])) === JSON.stringify(D.balls.map((q) => [q.x, q.y, q.hp]))) same++ }
  ok(same === tot, `the same shot lands the same way after a save (${same}/${tot})`)
  const jobs = [['sharp', n], ['decent', n], ['decent', n], ['wild', n]], res = await Promise.all(jobs.map(([style, k], j) => new Promise((res, rej) => new Worker(new URL(import.meta.url), { workerData: { style, late, seed: Array.from({ length: k }, (_, i) => i * 7919 + j * 104729 + 11) } }).once('message', (m) => res([style, m])).once('error', rej))))
  const by = {}; for (const [s, m] of res) (by[s] = by[s] || []).push(...m)
  for (const [s, m] of Object.entries(by)) { const L = m.flatMap((q) => q.log), g = {}; for (const [a, k, sh, lost] of L) { const o = (g[a + k] = g[a + k] || [0, 0, 0]); o[0]++; o[1] += sh; o[2] += lost } console.log(`${s.padEnd(7)} wins ${m.filter((q) => q.end === 'won').length}/${m.length} · floors ${m.map((q) => q.floor).join(' ')}\n        ` + Object.entries(g).sort().map(([k, o]) => `${k} ${(o[1] / o[0]).toFixed(1)}sh −${(o[2] / o[0]).toFixed(1)}`).join(' | ')) }
  ok(!by.wild.some((q) => q.end === 'won'), 'flinging never wins'); ok(by.sharp.filter((q) => q.end === 'won').length > by.decent.filter((q) => q.end === 'won').length / 2, 'better aim wins more'); process.exit(bad ? 1 : 0) }
