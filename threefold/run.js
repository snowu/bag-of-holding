// What there is to play: 24 hand-drawn hours, three rooms a day, and a clock that
// never stops. Only the last two are generated, and the solver beats each one first.
import { ASPECTS, rng } from './sim.js'
import { HOURS, roomOf } from './hours.js'
import { WAYS } from './ways.js'
export { HOURS, roomOf }
export const ACTS = [
  { name: 'Eleven', line: 'The lamps are lit. The stairs go up.' },
  { name: 'Half Past', line: 'The clockwork is awake now, and curious.' },
  { name: 'The Last Minute', line: 'Up here the wind has stopped halfway through a gust.' },
]
export const OPEN = 3 // this many unsolved hours are open at once, so nobody gets stuck on one
export const LIVES = 3
export const wayOf = (i) => { const w = WAYS[HOURS[i].id]; return { order: w.order, selves: w.order.length, beats: w.beats, recs: w.recs.map((r) => { const l = r.split(' '); while (l.length < HOURS[i].T) l.push('w'); return l }) } }
export const isOpen = (i, done) => { let k = 0; for (let j = 0; j < i; j++) if (!done[HOURS[j].id]) k++; return k < OPEN }
const POOL = [['husk', 'needle', 'grudge', 'fuse'], ['husk', 'needle', 'maul', 'mirror', 'twin', 'flicker', 'fuse', 'grudge'], ['needle', 'maul', 'mirror', 'twin', 'caller', 'grudge', 'flicker', 'lantern', 'fuse']]
const LAY = [['open', 'vault', 'chasm', 'tier', 'tier'], ['vault', 'chasm', 'tier', 'cracked', 'tier'], ['cracked', 'chasm', 'vault', 'tier', 'tier']]
const deal = (r) => Object.keys(ASPECTS).map((a) => [r(), a]).sort((x, y) => x[0] - y[0]).slice(0, 3).map((x) => x[1])
// Room n (from 0) of a run. Every room deals three selves, so no two ask for the same trick.
export function specOf(seed0, n, daily) {
  const seed = (seed0 + n * 7001) >>> 0, r = rng(seed), act = daily ? n : n < 4 ? 0 : n < 10 ? 1 : 2, deep = daily ? 0 : Math.max(0, n - 12)
  const boss = !daily && n % 7 === 6, type = boss ? 'boss' : daily ? ['bells', 'slay', 'flame'][(n + seed0) % 3] : ['bells', 'slay', 'flame'][(n + (seed0 % 3)) % 3]
  const o = { seed, up: {}, act, T: act ? 8 : 7, roster: deal(r), pool: POOL[act], layout: r.pick(LAY[act]), par: 2, goal: type, tough: deep > 6 }
  if (boss) { const b = ((n / 7) | 0) % 3; return { ...o, layout: 'open', tough: false, pool: ['husk'], budget: 2 + (b === 2 ? 1 : 0), boss: { k: ['hour', 'under', 'midnight'][b], hp: [12, 12, 16][b] + Math.min(8, deep >> 1) } } }
  if (type === 'bells') return { ...o, bells: act ? 3 : 2, layout: !act && o.layout !== 'tier' ? 'open' : o.layout, budget: [1.6, 2.6, 4][act] + deep * 0.15 }
  if (type === 'flame') return { ...o, far: [4, 6, 7][act], budget: [1.6, 2.6, 4][act] + deep * 0.15 }
  return { ...o, budget: Math.min(13, [3.6, 6.8, 9][act] + deep * 0.3) }
}
