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
  story: { name: 'Landing', icon: '🕯️', color: '#c8b6ff', prize: '' },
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
    const from = [['hunt'], ['hunt', 'bells', 'flame', 'story'], ['elite', 'bells', 'flame', 'shop'], ['shop', 'hunt', 'elite', 'flame', 'bells', 'story']][l].filter((k) => !used.includes(k))
    const k = r.pick(from); used.push(k); return k
  })
}
const POOL = [['husk', 'needle', 'grudge', 'fuse'], ['husk', 'needle', 'maul', 'mirror', 'twin', 'flicker', 'fuse', 'grudge'], ['needle', 'maul', 'mirror', 'twin', 'caller', 'grudge', 'flicker', 'lantern', 'fuse']]
const LAY = [['open', 'vault', 'chasm', 'tier', 'tier'], ['vault', 'chasm', 'tier', 'cracked', 'tier'], ['cracked', 'chasm', 'vault', 'tier', 'tier']]
const BUDGET = [[2.4, 3.6, 4.4, 5], [6, 6.6, 7.2, 8], [8, 9, 10, 11]]
export function specOf(R, layer, i, type) {
  const seed = (R.seed + R.act * 7001 + layer * 607 + i * 53) >>> 0, r = rng(seed), a = R.act, more = late(R, 1) ? 1.5 : 0
  const o = { seed, up: R.up, T: beats(R), roster: R.crew, tough: late(R, 4), pool: a === 0 && layer === 0 ? ['husk', 'needle'] : POOL[a], layout: a === 0 && layer === 0 ? 'open' : r.pick(LAY[a]), par: a === 0 && layer === 0 ? 1 : 2, type }
  if (type === 'boss') { const hp = [12, 12, 16][a]; return { ...o, goal: 'boss', layout: 'open', tough: false, pool: a === 2 ? ['husk', 'needle'] : ['husk'], budget: 2 + more, boss: { k: ['hour', 'under', 'midnight'][a], hp: late(R, 5) ? Math.ceil(hp * 1.5) : hp } } }
  if (type === 'bells') return { ...o, goal: 'bells', bells: a === 0 ? 2 : 3, layout: a === 0 && o.layout !== 'tier' ? 'open' : o.layout, budget: [1.6, 2.6, 4][a] + more }
  if (type === 'flame') return { ...o, goal: 'flame', far: [4, 6, 7][a], budget: [1.6, 2.6, 4][a] + more }
  return { ...o, goal: 'slay', budget: BUDGET[a][Math.min(3, layer)] + more + (type === 'elite' ? 2.4 : 0), par: type === 'elite' && a > 0 ? 3 : o.par }
}
export const offers = (R, n, salt) => { const r = rng(R.seed + salt * 977 + R.rooms * 31 + R.act * 13); return BOONS.filter((b) => (!b.for || R.crew.includes(b.for)) && (R.up[b.id] || 0) < (b.max || 1)).map((b) => [r(), b]).sort((x, y) => x[0] - y[0]).slice(0, Math.max(1, n - (late(R, 3) ? 1 : 0))).map((x) => x[1]) }
export const strangers = (R, n, salt) => { const r = rng(R.seed + salt * 131 + R.rooms * 17 + R.act); return Object.keys(ASPECTS).filter((a) => !R.crew.includes(a)).map((a) => [r(), a]).sort((x, y) => x[0] - y[0]).slice(0, n).map((x) => x[1]) }
export const LESSONS = [
  { crew: ['edge', 'reach'], T: 6, goal: 'bells', say: 'Two bells. They must ring on the same beat, and there is only one of you. For now. Tap a tile to step, walk into a bell to ring it, tap yourself to wait.', then: 'The minute starts again, and your past self is already in it. Its dotted line shows where it will go. Ring the other bell when it rings.', map: ['.......', 'B.....B', '.......', '.#.#.#.', '.......', '.......', '...@...'] },
  { crew: ['edge', 'reach'], T: 7, goal: 'bells', say: 'This gate stays open while somebody stands on the matching plate. Somebody could be you.', then: 'Your past self is holding the gate, if you left it on the plate. Go through and ring the bell.', map: ['...B...', '.......', '###G###', '.......', '.#...#.', 'g......', '...@...'] },
  { crew: ['edge', 'reach'], T: 8, goal: 'bells', say: 'That ledge is too high for one of you. Walk up beside it, then wait there for yourself.', then: 'Step onto the same tile as your past self and it gives you a boost. Then climb.', map: ['..^D^..', '..^^^..', '.......', '#.....#', '.......', '.......', '...@...'] },
  { crew: ['edge', 'reach'], T: 7, goal: 'slay', say: 'A Mirror blocks the side it faces, and it faces whoever is nearest. Get its attention, then be somewhere else as well.', then: 'It is watching one of you. Be the other one. If you both hit it on the same beat, that is a chord, and it hits harder.', map: ['.......', '...i...', '.......', '.#...#.', '.......', '.......', '...@...'] },
]
export const lesson = (i) => { const L = LESSONS[i]; return drawn(L.map, { T: L.T, goal: L.goal, up: {} }) }

// Landings between rooms. Every one of them is about how you treat yourself.
const gain = (R, id) => { const b = BOONS.find((q) => q.id === id); R.up[id] = (R.up[id] || 0) + 1; R.taken.push(b.name); return b.name }
const boon = (R) => { const b = offers(R, 2, 77)[0]; if (!b) { R.sand += 9; return 'Nine grains of sand' } return gain(R, b.id) }
const kind = (R) => { R.kin = (R.kin || 0) + 2 }
export const TALES = [
  { id: 'coat', title: 'A coat on the stairs', text: 'Your coat, exactly. The one you are wearing. There is a hole in the back you do not remember, and something in the pocket.', opts: [
    { name: 'Mend the hole', note: 'It costs you a little sand.', can: (R) => R.sand >= 4, do: (R) => { R.sand -= 4; kind(R); return 'You sew by the light of a window that shows the same minute of moon. Whoever wore it will be warmer next time. It will be you.' } },
    { name: 'Go through the pocket', note: 'A boon.', do: (R) => boon(R) + '. And a note in your own hand: "Sorry about this."' } ] },
  { id: 'door', title: 'Three doors, one draught', text: 'You hear yourself on the other side, asking if anybody is there. The voice is very tired.', opts: [
    { name: 'Answer', note: 'Give up a candle so it can see.', can: (R) => R.candles > 1, do: (R) => { R.candles--; kind(R); kind(R); return '"Oh good," you say, from the other side. "I thought it was just me."' } },
    { name: 'Keep quiet', note: 'Pocket what was left on the sill.', do: (R) => { R.sand += 8; return 'Eight sand. The voice stops after a while. You remember, now, a door that nobody answered.' } } ] },
  { id: 'chess', title: 'A game half played', text: 'A board by the window. White is losing. Both chairs are worn in the same way.', opts: [
    { name: 'Play white', note: 'A boon.', do: (R) => boon(R) + '. You make one move and turn the board for whoever is next.' },
    { name: 'Tip the king over', note: 'Gently. Let everyone go home. Ten sand.', do: (R) => { R.sand += 10; return 'Under the king there is a little sand. You have always hidden things there.' } } ] },
  { id: 'cot', title: 'Somebody asleep', text: 'It is the you who fell in the last room but one. They look younger than you do.', opts: [
    { name: 'Sit with them a while', note: 'A candle burns lower. Yours or theirs.', do: (R) => { kind(R); kind(R); R.sand = Math.max(0, R.sand - 6); return 'They wake, see you, and nod. "Which one are you?" "The one after." It is the best conversation you have had all minute.' } },
    { name: 'Take their candle', note: 'One more chance for you.', do: (R) => { R.candles = Math.min(6, R.candles + 1); R.kin = Math.max(0, (R.kin || 0) - 2); return 'They do not wake. You are quite sure you did not wake, either.' } } ] },
  { id: 'mirror', title: 'A tall mirror', text: 'There are three of you in it. You count twice.', opts: [
    { name: 'Wave', note: 'See who waves first.', do: (R) => { kind(R); R.sand += 3; return 'All three, at once, a beat late. One of them has left some sand on the frame.' } },
    { name: 'Break it', note: 'A boon, and a candle goes out.', can: (R) => R.candles > 1, do: (R) => { R.candles--; return boon(R) + '. For the rest of the climb you try not to look at your hands.' } } ] },
  { id: 'bell', title: 'The bell ringer', text: 'An old woman with a rope and nothing on the end of it. "It has been a minute to midnight since I was a girl," she says. "You get used to it."', opts: [
    { name: 'Ask her what is at the top', note: 'She tells you a trick.', do: (R) => boon(R) + '. "And be nice to the first one," she says. "The first one never knows if anybody is coming."' },
    { name: 'Hold the rope while she sits down', note: 'It is heavier than it looks.', do: (R) => { kind(R); return 'You hold a rope with no bell for what must be several years. It takes no time at all.' } } ] },
]
export const tale = (R) => { const l = TALES.filter((t) => !(R.told || []).includes(t.id)), t = rng(R.seed + R.act * 71 + R.at.layer * 13).pick(l.length ? l : TALES); (R.told ||= []).push(t.id); return t.id }
export const KIN = 12 // how kindly you have to climb for the last ending
export const ENDINGS = {
  strike: { name: 'Let it strike', title: 'Midnight, at last', text: 'The hand falls. The bell rings. Somewhere below, a city that has waited all night breathes out. For a moment there are three of you on the landing, and then, as is usual, one.' },
  keep: { name: 'Keep the minute', title: 'One minute, yours', text: 'You put the minute in your pocket. It is warm. The city goes on waiting, and does not mind, because it does not know. Whenever you are lonely you take it out, and there you all are.' },
  three: { name: 'Go down together', title: 'Three on the stairs', text: 'You hold the hand still for one more second, and in that second you all agree. The bell rings. Nobody fades. It takes a while to get down, with three of you, and only one coat. You take turns.' },
}
