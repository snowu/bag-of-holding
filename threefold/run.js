// The climb: what each stop on the map asks for, the lessons, and the late hours.
import { drawn, ASPECTS, BOONS, rng } from './sim.js'
import { makeMap } from '../shared/map.js'
export const ACTS = [
  { name: 'Eleven', line: 'The lamps are lit. The stairs go up.', sky: ['#0a0d1b', '#1b2142'], tile: ['#242a4a', '#1f2440'], wall: ['#3b4470', '#4d5890'], glow: '#7fe3d0' },
  { name: 'Half Past', line: 'The clockwork is awake now, and curious.', sky: ['#140b1e', '#34203f'], tile: ['#38274a', '#312141'], wall: ['#5a3d6e', '#74508c'], glow: '#ffb86b' },
  { name: 'The Last Minute', line: 'Up here the wind has stopped halfway through a gust.', sky: ['#170a12', '#4a1f2c'], tile: ['#432736', '#3a212f'], wall: ['#6d3b49', '#8b4e5b'], glow: '#ff7ea8' },
]
export const LAYERS = 5
export const KINDS = {
  hunt: { name: 'Hunt', icon: '⚔️', color: '#e8dfc8', prize: 'a boon' },
  bells: { name: 'Bells', icon: '🔔', color: '#ffe066', prize: 'a new self' },
  flame: { name: 'Relay', icon: '🔥', color: '#ff8a5c', prize: 'a candle' },
  elite: { name: 'Bad Hour', icon: '💀', color: '#ff5a6e', prize: 'a boon and 8 sand' },
  shop: { name: 'Winder', icon: '⏳', color: '#7fe3d0', prize: '' },
  boss: { name: 'Keeper', icon: '🌒', color: '#c9a7ff', prize: 'a boon and a candle' },
}
export const LATE = ['Rooms hold more of them.', 'You start with 3 candles, not 4.', 'One boon fewer to choose from.', 'One enemy in every room has 1 more health.', 'Keepers have half again the health.', 'Every loop is a beat shorter.']
export const late = (R, n) => (R.late || 0) >= n
export const BASE = ['edge', 'reach', 'ward']
export const beats = (R) => (R.act === 0 ? 7 : 8) + (R.up.beat || 0) - (late(R, 6) ? 1 : 0)
export function newMap(seed) {
  const r = rng(seed); let row = -1, used = []
  return makeMap(r, LAYERS, (l) => {
    if (l !== row) { row = l; used = [] }
    if (l === LAYERS - 1) return 'boss'; if (l === 0) return 'hunt'
    const from = [['hunt'], ['hunt', 'bells', 'flame'], ['elite', 'bells', 'flame', 'shop'], ['shop', 'hunt', 'elite', 'flame', 'bells']][l].filter((k) => !used.includes(k))
    const k = r.pick(from); used.push(k); return k
  })
}
const POOL = [['husk', 'needle', 'grudge', 'fuse'], ['husk', 'needle', 'maul', 'mirror', 'twin', 'flicker', 'fuse', 'grudge'], ['needle', 'maul', 'mirror', 'twin', 'caller', 'grudge', 'flicker', 'lantern', 'fuse']]
const LAY = [['open', 'vault', 'chasm'], ['vault', 'chasm', 'open', 'cracked'], ['cracked', 'chasm', 'vault', 'open']]
const BUDGET = [[2.4, 3.6, 4.4, 5], [6, 6.6, 7.2, 8], [8, 9, 10, 11]]
export function specOf(R, layer, i, type) {
  const seed = (R.seed + R.act * 7001 + layer * 607 + i * 53) >>> 0, r = rng(seed), a = R.act, more = late(R, 1) ? 1.5 : 0
  const o = { seed, up: R.up, T: beats(R), roster: R.crew, tough: late(R, 4), pool: a === 0 && layer === 0 ? ['husk', 'needle'] : POOL[a], layout: a === 0 && layer === 0 ? 'open' : r.pick(LAY[a]), par: a === 0 && layer === 0 ? 1 : 2, type }
  if (type === 'boss') { const hp = [12, 12, 16][a]; return { ...o, goal: 'boss', layout: 'open', tough: false, pool: a === 2 ? ['husk', 'needle'] : ['husk'], budget: 2 + more, boss: { k: ['hour', 'under', 'midnight'][a], hp: late(R, 5) ? Math.ceil(hp * 1.5) : hp } } }
  if (type === 'bells') return { ...o, goal: 'bells', bells: a === 0 ? 2 : 3, layout: a === 0 ? 'open' : o.layout, budget: [1.6, 2.6, 4][a] + more }
  if (type === 'flame') return { ...o, goal: 'flame', far: [4, 6, 7][a], budget: [1.6, 2.6, 4][a] + more }
  return { ...o, goal: 'slay', budget: BUDGET[a][Math.min(3, layer)] + more + (type === 'elite' ? 2.4 : 0), par: type === 'elite' && a > 0 ? 3 : o.par }
}
export const offers = (R, n, salt) => { const r = rng(R.seed + salt * 977 + R.rooms * 31 + R.act * 13); return BOONS.filter((b) => (!b.for || R.crew.includes(b.for)) && (R.up[b.id] || 0) < (b.max || 1)).map((b) => [r(), b]).sort((x, y) => x[0] - y[0]).slice(0, Math.max(1, n - (late(R, 3) ? 1 : 0))).map((x) => x[1]) }
export const strangers = (R, n, salt) => { const r = rng(R.seed + salt * 131 + R.rooms * 17 + R.act); return Object.keys(ASPECTS).filter((a) => !R.crew.includes(a)).map((a) => [r(), a]).sort((x, y) => x[0] - y[0]).slice(0, n).map((x) => x[1]) }
export const LESSONS = [
  { crew: ['edge', 'reach'], T: 6, goal: 'bells', say: 'Two bells. They must ring on the same beat, and there is only one of you. For now. Tap a tile to step, walk into a bell to ring it, tap yourself to wait.', then: 'The minute starts again, and your past self is already in it. Its dotted line shows where it will go. Ring the other bell when it rings.', map: ['.......', 'B.....B', '.......', '.#.#.#.', '.......', '.......', '...@...'] },
  { crew: ['edge', 'reach'], T: 7, goal: 'bells', say: 'This gate stays open while somebody stands on the matching plate. Somebody could be you.', then: 'Your past self is holding the gate, if you left it on the plate. Go through and ring the bell.', map: ['...B...', '.......', '###G###', '.......', '.#...#.', 'g......', '...@...'] },
  { crew: ['edge', 'reach'], T: 7, goal: 'slay', say: 'A Mirror blocks the side it faces, and it faces whoever is nearest. Get its attention, then be somewhere else as well.', then: 'It is watching one of you. Be the other one. If you both hit it on the same beat, that is a chord, and it hits harder.', map: ['.......', '...i...', '.......', '.#...#.', '.......', '.......', '...@...'] },
]
export const lesson = (i) => { const L = LESSONS[i]; return drawn(L.map, { T: L.T, goal: L.goal, up: {} }) }
