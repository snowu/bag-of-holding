// Proves the hand-drawn rooms: every one can be done by its crew inside the time,
// no smaller part of the crew can do it, and stumbling about does not.
//   node tools/threefold-hours.mjs [id,...]     V=1 prints a solution
// WRITE=1 saves the answers to threefold/ways.js, which the page uses for hints and par.
import { writeFileSync } from 'node:fs'
import { isMainThread, Worker, workerData, parentPort } from 'node:worker_threads'
import { HOURS, roomOf } from '../threefold/hours.js'
import * as T from '../threefold/sim.js'
const perms = (l) => (l.length < 2 ? [l] : l.flatMap((a, i) => perms([...l.slice(0, i), ...l.slice(i + 1)]).map((r) => [a, ...r])))
const parts = (l) => { const o = []; for (let m = 1; m < 2 ** l.length - 1; m++) o.push(l.filter((_, i) => m >> i & 1)); return o }
export function best(room, crew, width, seeds) { let b = null; for (const o of perms(crew)) for (let s = 1; s <= seeds; s++) { const w = T.plan(room, o, width, s); if (w && (!b || w.selves < b.selves || (w.selves === b.selves && w.beats < b.beats))) b = w } return b }
function judge(H) {
  const room = roomOf(H), way = best(room, H.crew, H.width || 130, H.crew.length > 2 ? 1 : 2); let less = null
  for (const p of parts(H.crew)) { const w = best(room, p, p.length === 1 ? 700 : 260, 1); if (w && (!less || w.selves < less.selves)) less = w }
  const r = T.rng(7); let luck = 0; const n = 1500; for (let i = 0; i < n; i++) { const order = H.crew.slice().sort(() => r() - 0.5), s = T.clone(room); for (const a of order) T.addSelf(s, a); while (s.beat < s.T && !T.won(s)) T.beat(s, order.map((a) => { const q = Math.floor(r() * 7); return q < 5 ? (q === 4 ? 'w' : 'm' + q) : 's' + (T.ASPECTS[a].dirs ? Math.floor(r() * 4) : '') })); if (T.won(s)) luck++ }
  return { id: H.id, way, less, luck: luck / n }
}
if (!isMainThread) { for (const id of workerData) parentPort.postMessage(judge(HOURS.find((h) => h.id === id))) } else if (process.argv[1].endsWith('threefold-hours.mjs')) {
  const ids = process.argv[2]?.split(',') || HOURS.map((h) => h.id), out = {}, W = 3
  await Promise.all(Array.from({ length: W }, (_, k) => new Promise((res) => { const w = new Worker(new URL(import.meta.url), { workerData: ids.filter((_, i) => i % W === k) }); w.on('message', (m) => { out[m.id] = m }); w.on('error', (e) => { console.log(e); res() }); w.on('exit', res) })))
  let fails = 0
  for (const id of ids) { const o = out[id], H = HOURS.find((h) => h.id === id); if (!o) { fails++; console.log('FAIL', id, 'no answer'); continue }
    const full = o.way?.selves === H.crew.length, ok = full && !o.less && o.luck < 0.03 && (H.par == null || o.way.beats <= H.par); if (!ok) fails++
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${String(HOURS.indexOf(H) + 1).padStart(2)} ${id.padEnd(9)} T${H.T} ${o.way ? `${o.way.selves} selves (${o.way.order}) in ${o.way.beats}` : 'NOT SOLVED'}${o.less ? ` · but ${o.less.order} do it in ${o.less.beats}` : ''} · luck ${(o.luck * 100).toFixed(1)}%`); if (process.env.V) for (const [k, w] of [['way', o.way], ['less', o.less]]) if (w) console.log(`       ${k}: ` + w.recs.map((r, i) => w.order[i] + ' ' + r.slice(0, w.beats).join(' ')).join(' | ')) }
  if (process.env.WRITE && !fails && ids.length === HOURS.length) writeFileSync(new URL('../threefold/ways.js', import.meta.url), '// Written by tools/threefold-hours.mjs: how the tower does each room, one string of moves per self.\nexport const WAYS = {\n' + ids.map((id) => { const w = out[id].way; return `  ${id}: { order: ${JSON.stringify(w.order)}, recs: ${JSON.stringify(w.recs.map((r) => r.slice(0, w.beats).join(' ')))}, beats: ${w.beats} },` }).join('\n') + '\n}\n')
  process.exit(fails ? 1 : 0)
}
