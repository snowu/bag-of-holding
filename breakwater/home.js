// The game itself: one island, nine nights. The ground keeps everything you do to it,
// the sea stands a little higher every dawn, and you decide what to build where.
import { N, M, SEA, THIN, blank, rng, clamp, ground, settle, FOES } from './sim.js'
import { CARDS, NOW, RELICS, CHARMS, CHARGE, fits, costOf as flameOf } from './cards.js'
import { WAYS, VOWS, COMMON } from './ways.js'
import { noise, SHAPES } from './isle.js'
export const NIGHTS = 9, RISE = 0.28, MOON = 0.5, NEED = 40
export const SEASONS = [
  { name: 'The Wet', text: 'The sea has been climbing for eleven years. This is the last island with grass on it. You have the last lamp, two families, and a hand the ground listens to.' },
  { name: 'The Burning', text: 'The warm patch has opened. Smoke all day, and what climbs out of the sea is tougher now. Whatever comes out of there sets hard, and the sea cannot wear it down.' },
  { name: 'The Long Dark', text: 'The ponds froze overnight. Only the hardiest still come. The moon is very large, and seems to be looking for something.' },
]
export const LATE = ['More of them come.', 'Great waves are higher.', 'The sea climbs faster.', 'Roofs stand 2 hits, not 3.', 'You begin with 7 light, not 10.']
export const BOSS = { 2: 'crab', 5: 'peak', 8: 'moon' }
export const BUILDS = {
  light: { name: 'The light', icon: '🗼', cost: 0, shape: 'spot', r: 2.6, color: '#ffd98a', text: 'If it falls, everything does. High ground stays dry the longest.' },
  house: { name: 'Roof', icon: '🏠', cost: 5, shape: 'spot', r: 2.4, color: '#ffb0a0', text: 'Earns 2 oil every dawn, or 3 with green around it. Its people count at the end.' },
  wheel: { name: 'Wheel', icon: '🎡', cost: 8, shape: 'spot', r: 2.7, color: '#6fd0ff', text: 'Whenever water has run past it, you have 1 more flame the turn after.' },
  kiln: { name: 'Kiln', icon: '♨️', cost: 8, shape: 'spot', r: 4.2, color: '#ff9a4d', text: 'Whenever lava has come near it, you draw 1 more gesture the turn after.' },
  hive: { name: 'Hive', icon: '🐝', cost: 8, shape: 'spot', r: 6, color: '#ffd23f', text: 'While thick forest stands all around it, you have 1 more flame every turn.' },
  well: { name: 'Well', icon: '💧', cost: 4, work: true, shape: 'spot', r: 2.4, color: '#6fd0ff', text: 'Opens a spring that never stops. Five at most.' },
  levee: { name: 'Levee', icon: '🪨', cost: 2, work: true, shape: 'spot', r: 4, color: '#c9b0a0', text: 'A mound of rock. Lava goes round it, and nothing on it burns.' },
  plant: { name: 'Plant', icon: '🌳', cost: 2, work: true, shape: 'spot', r: 6, color: '#8fe07a', text: 'A thick young grove, anywhere dry.' },
  mend: { name: 'Mend', icon: '🔨', cost: 3, shape: 'spot', r: 5, color: '#8ff0c0', text: 'Repairs the nearest building, or the light, by 1. Each time you mend the light, it costs 1 more.' },
}
export const KINDS = { // each asks something different of the ground, and pays differently
  tide: { name: 'High tide', icon: '👣', color: '#7fd6c2', prize: 'a gesture and a charm', text: 'They walk out of the sea in crests, with a hush between.' },
  wave: { name: 'Great wave', icon: '🌊', color: '#6fc8ff', prize: 'a gesture, a charm, 6 oil', text: 'One very large wave on the third turn, and company.' },
  rain: { name: 'Downpour', icon: '🌧️', color: '#9ab4ff', prize: 'a charm, or practice', text: 'It rains all night. Low ground fills, and things swim.' },
  hunt: { name: 'The hunt', icon: '🐾', color: '#ffb27a', prize: 'a keepsake', text: 'Heavy ones, from two sides at once.' },
  burn: { name: 'Hot wind', icon: '🔥', color: '#ff7a4d', prize: 'a gesture, a charm, 8 oil', text: 'The mountain throws sparks, and the sparks have legs.' },
  bells: { name: 'The ringing', icon: '🔔', color: '#ffe08a', prize: 'a keepsake and a gesture', text: 'Bells in the shallows. Each one lifts the sea half a step every turn it stands, for good.' },
  crab: { name: 'Old Barnacle', icon: '🦀', color: '#ff9a8a', prize: 'a vow, a gesture and 3 light', text: 'It has eaten nine lighthouses.' },
  peak: { name: 'The mountain', icon: '🌋', color: '#ff7a4d', prize: 'a vow, a gesture and 3 light', text: 'It opens all the way. Drown the crater three times, or outlast it.' },
  moon: { name: 'The moon', icon: '🌕', color: '#e8e4ff', prize: 'the end of it', text: 'She comes as close as she can. The sea will not stop rising until dawn.' },
}
const POOL = [[['wader', 1], ['swarm', 1.7], ['stilt', 1.7], ['eel', 1.5]], [['wader', 1], ['swarm', 1.7], ['ember', 1.3], ['shell', 2.4], ['stilt', 1.6]], [['wader', 1], ['swarm', 1.7], ['shell', 2.4], ['eel', 1.5], ['stilt', 1.6]]]
// What the sea brings that is worth having. Get it onto dry land before dawn, any way you can.
export const DRIFT = {
  raft: { name: 'Raft', icon: '🛟', color: '#ffe0a0', gives: '3 people and a roof to place', text: 'Three people, holding on. Get them to land and you have 3 more souls, and a roof to place at dusk.' },
  barrel: { name: 'Barrels', icon: '🛢️', color: '#e8bd7e', gives: '6 oil', text: 'Lamp oil, roped together. Get it to land for 6 oil.' },
  lantern: { name: 'Lantern', icon: '🏮', color: '#ffb07a', gives: '2 light', text: 'Somebody else’s lamp, still lit. Get it to land and yours is mended by 2.' },
}
// The sea learns. Kill most of a night's visitors one way and it sends whatever minds that
// least. Do it differently the next night and it begins to forget.
const CAUSE = { drown: 'water', riptide: 'water', lava: 'heat', steam: 'heat', fire: 'heat', green: 'green', lightning: 'force', quake: 'force', fall: 'force', slam: 'force', shatter: 'force', slide: 'force', star: 'force' }
export const LEARN = { water: { say: 'saw them drown', send: ['stilt', 'mason'] }, heat: { say: 'saw them burn', send: ['mason', 'delver'] }, green: { say: 'saw the forest take them', send: ['ember', 'delver'] }, force: { say: 'saw them broken', send: ['shell', 'delver'] } }
const COST = { wader: 1, stilt: 1.6, eel: 1.5, shell: 2.4, ember: 1.2, delver: 0.9, mason: 0.8 }
function study(R, S) { const n = {}; let all = 0; for (const k in S.dead) if (CAUSE[k]) { n[CAUSE[k]] = (n[CAUSE[k]] || 0) + S.dead[k]; all += S.dead[k] } const top = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; R.learn ||= {}; const hit = top && n[top] >= 3 && n[top] / all >= 0.5 ? top : null; for (const k in LEARN) { const v = R.learn[k] || 0; R.learn[k] = k === hit ? Math.min(3, v + 1) : Math.max(0, v - 1) } return hit }
export const seasonOf = (n) => Math.min(2, Math.floor(n / 3)), rise = (R) => RISE + (R.late >= 3 ? 0.06 : 0)
// Where the sea will stand when the last night is over, bells aside.
export const lastTide = (R, S) => S.sea + (NIGHTS - 1 - Math.min(NIGHTS - 1, R.night)) * rise(R) + 6 * MOON
const salt = (R, s) => rng(R.seed + s * 977 + R.night * 7919)
const shore = (r, side) => { const t = 14 + r() * (N - 28); return [{ x: t, y: 9 }, { x: N - 10, y: t }, { x: t, y: N - 10 }, { x: 9, y: t }][side] }

export function newHome(seed, late = 0, way = 'tide') {
  const n = late >= 5 ? 7 : 10, R = { v: 3, way, seed: seed >>> 0, late, night: 0, light: n, max: n, deck: WAYS[way].deck.map((id) => ({ id, up: false })), relics: [], oil: 10, souls: 0, lost: 0, seen: [], free: { light: 1, house: 2 }, film: [], stage: 'found' }
  const r = rng(R.seed), n1 = noise(r), n2 = noise(r), S = blank(), shape = r.pick(['hill', 'twins', 'valley', 'mesa', 'spine', 'atoll']), rot = r() * 6.28, cs = Math.cos(rot), sn = Math.sin(rot); S.seed = R.seed; S.shape = shape; S.goal = 'home'; S.way = way; S.charge = CHARGE
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = x / (N - 1) * 2 - 1, Y = y / (N - 1) * 2 - 1, a = (X * cs - Y * sn) * 0.88, b = (X * sn + Y * cs) * 0.88, wob = (n1(x / 11, y / 11) - 0.5) * 0.24, e = Math.max(Math.abs(X), Math.abs(Y)), fall = clamp((0.96 - e) * 5, 0, 1)
    S.g[y * N + x] = Math.max(0.6, 1.6 + (SHAPES[shape](a + wob, b + wob * 0.8, 0) * 11.5 + (n2(x / 7, y / 7) - 0.5) * 2.4 + (n1(x / 3.2, y / 3.2) - 0.5) * 0.6) * fall)
  }
  for (let q = 0; q < 2; q++) for (let y = 1; y < N - 1; y++) for (let x = 1, i = y * N + 1; x < N - 1; x++, i++) S.g[i] = (S.g[i] * 4 + S.g[i - 1] + S.g[i + 1] + S.g[i - N] + S.g[i + N]) / 8
  for (let i = 0; i < M; i++) { S.w[i] = Math.max(0, SEA - S.g[i]); const h = S.g[i] - SEA; S.v[i] = h > 0.5 && h < 7 ? clamp((n1(i % N / 5 + 7, i / N / 5) - 0.3) * 1.9, 0, 1) : 0 }
  // the warm patch: low ground, away from the middle, marked from the first morning
  let best = null; for (let q = 0; q < 500; q++) { const x = 20 + r() * (N - 40), y = 20 + r() * (N - 40), h = ground(S, x, y), d = Math.hypot(x - N / 2, y - N / 2), v = Math.abs(h - 5.5) + Math.abs(d - 28) * 0.3 + r(); if (!best || v < best.v) best = { v, x: Math.round(x), y: Math.round(y) } }
  S.peak = { x: best.x, y: best.y }; R.fate = { crab: shore(r, Math.floor(r() * 4)) }
  S.name = r.pick(['Little', 'Old', 'Saint', 'Far', 'Lost', 'Widow’s', 'Low', 'Gull', 'Candle', 'Salt']) + ' ' + r.pick(['Orrin', 'Skerry', 'Marrow', 'Hythe', 'Ness', 'Tamsin', 'Holm', 'Wick', 'Pell', 'Anstey'])
  if (way === 'cinder') { swell(S, 4); for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const d = Math.hypot(x - S.peak.x, y - S.peak.y); if (d < 15) S.v[y * N + x] = 0; if (d < 7) S.r[y * N + x] = 1 } }
  settle(S); R.film.push(snap(S)); return { R, S }
}

// ---------- building ----------
export const costOf = (R, id) => (R.free[id] ? 0 : BUILDS[id].cost + (id === 'mend' ? Math.min(6, R.mends || 0) : 0)) // every mend uses up the good glass
const hurtOne = (S, x, y) => S.builds.filter((b) => b.hp > 0 && b.hp < b.max && Math.hypot(b.x - x, b.y - y) < 7).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]
export function cannot(R, S, id, x, y) { // why not here, in words, or null
  if (costOf(R, id) > R.oil) return `That takes ${costOf(R, id)} oil. You have ${R.oil}.`
  if (id === 'mend') return hurtOne(S, x, y) ? null : 'Nothing there needs mending.'
  if (x < 9 || y < 9 || x > N - 10 || y > N - 10) return 'Too close to the edge.'
  const h = ground(S, x, y); if (h < S.sea + 0.35 || S.w[Math.round(y) * N + Math.round(x)] > 0.2) return 'Too wet to build on.'
  if (Math.hypot(x - S.peak.x, y - S.peak.y) < 12) return 'The ground is warm here. Nobody will build on it.'
  if (BUILDS[id].work) return S.builds.some((b) => b.hp > 0 && Math.hypot(b.x - x, b.y - y) < 4) && id !== 'plant' ? 'Too close to a building.' : null
  if (Math.max(Math.abs(ground(S, x + 2, y) - ground(S, x - 2, y)), Math.abs(ground(S, x, y + 2) - ground(S, x, y - 2))) > 3.4) return 'Too steep.'
  if (S.builds.some((b) => b.hp > 0 && Math.hypot(b.x - x, b.y - y) < 5.5)) return 'Too close to another building.'
  return null
}
export function build(R, S, id, x, y) {
  if (cannot(R, S, id, x, y)) return false; R.oil -= costOf(R, id); if (R.free[id]) R.free[id]--
  if (id === 'mend') { const b = hurtOne(S, x, y); b.hp++; if (b.k === 'light') { R.light = b.hp; R.mends = (R.mends || 0) + 1 } return true }
  if (BUILDS[id].work) {
    const each = (r, f) => { for (let Y = Math.max(1, Math.ceil(y - r)); Y <= Math.min(N - 2, y + r); Y++) for (let X = Math.max(1, Math.ceil(x - r)); X <= Math.min(N - 2, x + r); X++) { const d = Math.hypot(X - x, Y - y) / r; if (d <= 1) f(Y * N + X, d) } }
    if (id === 'well') { S.springs.push({ x, y, p: 0.065 }); if (S.springs.length > 5) S.springs.shift() } if (id === 'levee') each(4, (i, d) => { S.g[i] += 3.2 * (1 - d * d); S.r[i] = 1; S.v[i] = 0 }); if (id === 'plant') each(6, (i) => { if (S.w[i] < 0.2) S.v[i] = 1 }); settle(S); return true
  }
  S.builds = S.builds.filter((b) => b.hp > 0 || Math.hypot(b.x - x, b.y - y) >= 5.5); const h = ground(S, x, y), hp = id === 'light' ? R.light : id === 'house' ? (R.late >= 4 ? 2 : 3) + (R.relics.includes('stonework') ? 1 : 0) : 2
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const d = Math.hypot(dx, dy), i = Math.round(y + dy) * N + Math.round(x + dx); if (d < 3) { S.g[i] += (h - S.g[i]) * (d < 1.6 ? 1 : 0.6); S.v[i] *= d < 2 ? 0.2 : 0.8 } }
  S.builds.push({ id: S.uid++, k: id, x, y, z: ground(S, x, y), hp, max: id === 'light' ? R.max : hp }); settle(S); return true
}
export const green = (S, b) => { let q = 0, n = 0; for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) { const x = Math.round(b.x + dx), y = Math.round(b.y + dy); if (Math.hypot(dx, dy) > 5 || x < 0 || y < 0 || x >= N || y >= N) continue; q += S.v[y * N + x]; n++ } return q / n > 0.33 }
const up = (S, k) => S.builds.filter((b) => b.k === k && b.hp > 0)
export const flame = (S) => 3 + (S.biome || 0) + [...up(S, 'wheel'), ...up(S, 'hive')].filter((b) => b.on).length + (S.gift || 0) + (S.kept || 0), cards = (S) => (S.turn === S.from ? 5 : 3) + (S.biome ? 1 : 0) + up(S, 'kiln').filter((b) => b.on).length
// What you do not play stays in your hand, and up to 2 unspent flame waits for next turn.
export const most = (R) => 6 + (R.relics.includes('lens') ? 1 : 0), keepUp = (R) => (R.relics.includes('jar') ? 5 : 2)
export function deal(R, S, held = []) {
  const r = rng(R.seed + S.turn * 131 + 7), has = (q) => R.relics.includes(q), h = held.map((c) => c.i); R.pile = (R.pile || []).filter((i) => i < R.deck.length && !h.includes(i)); let n = cards(S) + (has('lens') ? 1 : 0) + (has('loom') ? Math.min(3, S.combos || 0) : 0)
  while (n-- > 0) { if (!R.pile.length) { const left = R.deck.map((_, i) => i).filter((i) => !h.includes(i)); if (!left.length) break; R.pile = left.map((i) => [r(), i]).sort((a, b) => a[0] - b[0]).map((q) => q[1]) } h.push(R.pile.pop()) }
  if (S.turn === S.from && !held.length) { // every night opens with something that goes together
    const c = (i) => R.deck[i]; if (!h.some((a) => h.some((b) => a !== b && fits(c(a), c(b))))) { const q = R.pile.findIndex((i) => h.some((b) => fits(c(i), c(b)))); if (q >= 0) { const i = R.pile[q], keep = h.findIndex((b) => fits(c(i), c(b))), out = keep === 0 ? 1 : 0; R.pile[q] = h[out]; h[out] = i } }
  }
  return h.slice(-most(R)).map((i) => ({ ...R.deck[i], i }))
}
export function price(R, plays, cd) { const C = CARDS[cd.id], has = (q) => R?.relics.includes(q), n = plays.filter((p) => !CARDS[p.id].touch).length, none = (s) => !plays.some((p) => CARDS[p.id].shape === s); let k = flameOf(cd); if (C.touch) return 0; if (has('fuse') && n % 3 === 2) return 0; if (C.shape === 'line' && has('spade') && none('line')) k = Math.max(0, k - 1); if (C.shape === 'swipe' && has('kite') && none('swipe')) k = 0; return k }

// ---------- the nights ----------
export function night(R, S, kind, slot = 0) {
  const r = salt(R, 40 + slot * 3 + kind.length), n = R.night, sea = seasonOf(n), T = { crab: 5, peak: 5, moon: 6 }[kind] || 4, t0 = S.turn, script = [], hard = [0.9, 2][n] ?? 1.2 + n * 1.3 + (R.late >= 1 ? 1 : 0), put = (o) => script.push(o)
  const group = (t, budget, side, pool = [...POOL[sea], ...(n > 0 ? [['delver', COST.delver]] : []), ...(n > 2 ? [['mason', COST.mason]] : [])].filter(([k]) => n > 0 || k === 'wader' || k === 'swarm'), far = 0) => { const at = shore(r, side), n0 = script.length; let q = 0, swarmed = 0; while (budget >= 0.9 && q < (far ? 3 : 5)) { const l = pool.filter((p) => p[1] <= budget + 0.2 && !(p[0] === 'swarm' && (swarmed || far)) && !(n > 5 && budget > 4 && p[1] < 1.4)); if (!l.length) break; const [k, c] = r.pick(l); budget -= c; q++; if (k === 'ember') { sparks(t, 1); continue } if (k === 'swarm') { swarmed = 1; for (let z = 0; z < 5; z++) put({ k: 'spawn', kind: 'skitter', turn: t0 + t, x: clamp(at.x + (r() - 0.5) * 9, 4, N - 5), y: clamp(at.y + (r() - 0.5) * 9, 4, N - 5) }); continue } put({ k: 'spawn', kind: k, turn: t0 + t, x: clamp(at.x + (q > 1 ? (r() - 0.5) * 13 : 0), 4, N - 5), y: clamp(at.y + (q > 1 ? (r() - 0.5) * 13 : 0), 4, N - 5) }) }
    const l = script.slice(n0).filter((e) => e.kind !== 'ember'); if (n > 1 && l.length > 2) { const id = script.length + 1; for (const e of l) e.pack = id; l.reduce((a, e) => (FOES[e.kind].hp > FOES[a.kind].hp ? e : a)).lead = 1 }
    if (n > 3 && budget >= 2.4 && !far && kind !== 'moon') group(t, Math.min(budget, 7), (side + 2) % 4, pool, 1) } // somebody leads them
  const wave = (t, h, side) => put({ k: 'wave', turn: t0 + t, side, h: h + (R.late >= 2 ? 0.7 : 0) }), sides = [0, 1, 2, 3].map((s) => [r(), s]).sort((a, b) => a[0] - b[0]).map((q) => q[1]), [s1, s2] = sides
  const sparks = (t, c) => { for (let q = 0; q < c; q++) put({ k: 'spawn', kind: 'ember', turn: t0 + t, x: S.peak.x + (r() - 0.5) * 9, y: S.peak.y + (r() - 0.5) * 9 }) }
  // A night has a shape: hushes to get ready in, and crests to spend it all on.
  const beat = n ? r.pick([[1.5, 2.2, 0.7, 1.3, 1], [2.4, 1.3, 1.2, 0.8, 1], [0.8, 2.9, 0.6, 1.4, 1], [1.9, 1.8, 1, 1, 1]]) : [1, 1.25]
  if (kind === 'tide') for (let t = 0; t < T - 2; t++) group(t, (hard + 0.6) * beat[t] * 1.1, t % 2 ? s2 : s1)
  if (kind === 'wave') { wave(1, 1.8, s1); wave(2, 5.2 + n * 0.3, s1); if (n > 3) wave(2, 3.6 + n * 0.25, s2); for (const t of [0, 1]) group(t, hard * 0.65, s2) }
  if (kind === 'rain') { for (let t = 0; t < T - 2; t++) put({ k: 'rain', turn: t0 + t, p: 0.085 + n * 0.007 }); for (let t = 0; t < T - 2; t++) group(t, hard * 0.95 * beat[t], t % 2 ? s2 : s1, [['eel', 1.5], ['stilt', 1.6], ['wader', 1]]) }
  if (kind === 'hunt') for (const t of [0, T - 3]) for (const s of [s1, s2]) group(t, hard * 0.95 + t * 0.3, s, n < 2 ? [['stilt', 1.7], ['wader', 1]] : [['shell', 2.4], ['stilt', 1.7]])
  if (kind === 'burn') for (let t = 0; t < T - 2; t++) { if (beat[t]) sparks(t, 1 + Math.floor(hard * 0.4 * Math.min(1.3, beat[t]))); if (t === 1) group(t, hard * 0.7, s1); put({ k: 'erupt', turn: t0 + t, p: 0.9, for: 2.4 }) }
  if (kind === 'bells') { const far = (o) => S.builds.every((b) => Math.hypot(b.x - o.x, b.y - o.y) > 13), sh = [...Array(400)].map(() => ({ x: 10 + r() * (N - 20), y: 10 + r() * (N - 20) })).filter((o) => { const h = ground(S, o.x, o.y); return h < S.sea - 0.6 && h > S.sea - 3.4 && far(o) }); for (let q = 0; q < 2 && sh[q * 7]; q++) put({ k: 'spawn', kind: 'bell', turn: t0 + q, ...sh[q * 7] }); for (let t = 0; t < T - 2; t++) group(t, hard * 0.75 * beat[t], t % 2 ? s2 : s1) }
  if (kind === 'crab') { put({ k: 'spawn', kind: 'crab', turn: t0, ...R.fate.crab }); for (const t of [1, 3]) group(t, hard * 0.7, s1); wave(3, 3, s2) }
  if (kind === 'peak') for (let t = 0; t < T; t++) { put({ k: 'erupt', turn: t0 + t, p: 1.1 + t * 0.2, for: 2.6 + t * 0.2 }); if (t % 2 && t < T - 1) sparks(t, 2 + (t > 2)); if (t === 0 || t === 2) group(t, hard * 0.7, s1) }
  if (kind === 'moon') for (let t = 0; t < T; t++) { put({ k: 'rise', turn: t0 + t, d: MOON }); if (t % 2) wave(t, 3.6 + t * 0.3, sides[t % 4]); if (t < T - 1) group(t, (hard * 0.8 + t * 0.35) * (beat[t] * 0.6 + 0.4), sides[(t + 1) % 4]) }
  { // the hours: the sky does something of its own, seen coming, and yours to use
    const q = salt(R, 61 + slot * 5 + kind.length), l = ['bolt', 'star', 'blow', 'ebb', 'freeze'].filter((k) => !(k === 'freeze' && sea === 2) && !(kind === 'moon' && k === 'ebb') && !(kind === 'wave' && k === 'ebb')).map((k) => [q(), k]).sort((a, b) => a[0] - b[0]).map((z) => z[1]), when = T > 4 ? [[1, 3], [2, 3], [1, 2]] : [[1, 2], [2, 1], [1, 2]][Math.floor(q() * 3)]
    when.slice(n ? 0 : 1).forEach((t, z) => { const k = n ? l[z] : 'star'; if (!n) t = 1; if (t >= T - 1) return; if (k === 'blow') { const a = Math.floor(q() * 8) * 0.785; put({ k, turn: t0 + t, dx: Math.round(Math.cos(a) * 1000) / 1000, dy: Math.round(Math.sin(a) * 1000) / 1000 }) } else if (k === 'ebb') put({ k, turn: t0 + t, d: -2 }); else if (k === 'freeze') put({ k, turn: t0 + t }); else { const homes = S.builds.filter((b) => b.hp > 0); let at = null; for (let w = 0; w < 80 && !at; w++) { const b = q.pick(homes.length ? homes : [{ x: N / 2, y: N / 2 }]), a = shore(q, t % 2 ? s2 : s1), u = 0.25 + q() * 0.5, x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u; if (homes.every((h) => Math.hypot(h.x - x, h.y - y) > 9.5)) at = { x: Math.round(x), y: Math.round(y) } } if (at) put({ k, turn: t0 + t, ...at }) } })
  }
  { // something adrift, a gesture or two from the shore
    const q = salt(R, 91 + slot * 7 + kind.length), dry = (x, y) => x > 1 && y > 1 && x < N - 2 && y < N - 2 && ground(S, x, y) > S.sea + 0.2, ring = (x, y, d) => { for (let a = 0; a < 6.28; a += 0.4) if (dry(x + Math.cos(a) * d, y + Math.sin(a) * d)) return true; return false }
    for (let z = 0; z < (n < 1 ? 0 : n === 1 ? 1 : n > 5 ? 2 : 1); z++) { if (n > 1 && q() < (z ? 0.6 : 0.2)) continue; const k = n === 1 ? 'raft' : q.pick(['raft', 'raft', 'barrel', 'barrel', 'lantern']); for (let w = 0; w < 900; w++) { const x = 8 + q() * (N - 16), y = 8 + q() * (N - 16); if (Math.hypot(x - N / 2, y - N / 2) > (w < 250 ? 47 : 60) || ground(S, x, y) > S.sea - (w < 500 ? 1.2 : 0.7) || ring(x, y, 3.5) || (w < 500 && ring(x, y, w < 300 ? 6 : 5)) || !(ring(x, y, 10) || (w > 150 && ring(x, y, 13)) || (w > 500 && ring(x, y, 18)))) continue; put({ k: 'drift', kind: k, turn: t0 + z + (n > 1 && q() < 0.5 ? 1 : 0), x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 }); break } }
  }
  { const l = Object.entries(R.learn || {}).filter((q) => q[1] > 0), q = salt(R, 81); for (const [c, lv] of l) for (let z = 0; z < lv; z++) { const k = LEARN[c].send[z % 2]; if (k === 'ember') { sparks(z % 2, 2); continue } const at = shore(q, sides[z % 4]); put({ k: 'spawn', kind: k, turn: t0 + (z % 2), sent: 1, ...at }) } }
  if (R.back?.length) { const at = shore(salt(R, 71), Math.floor(salt(R, 72)() * 4)), q = salt(R, 73); for (const k of R.back) if (k === 'ember') sparks(0, 1); else put({ k: 'spawn', kind: k, turn: t0, back: 1, x: clamp(at.x + (q() - 0.5) * 16, 4, N - 5), y: clamp(at.y + (q() - 0.5) * 16, 4, N - 5) }) }
  if (R.way === 'cinder' && kind !== 'peak') for (let t = 0; t < T; t++) put({ k: 'ooze', turn: t0 + t, p: 1.9, for: 4 })
  else if (sea > 0 && kind !== 'peak' && kind !== 'burn') for (let t = 0; t < T; t++) put({ k: 'ooze', turn: t0 + t, p: 0.6, for: 1.8 })
  return { kind, turns: T, script }
}
export function choices(R, S) { // tonight's possible weathers. The great nights are not a choice
  if (BOSS[R.night]) return [night(R, S, BOSS[R.night])]; if (!R.night) return [night(R, S, 'tide')]
  const r = salt(R, 3), l = ['tide', 'wave', 'rain', 'hunt', ...(R.night > 2 ? ['burn'] : []), ...(R.night > 5 ? ['bells'] : [])].filter((k) => k !== R.last).map((k) => [r(), k]).sort((a, b) => a[0] - b[0]).slice(0, 3); return l.map((q, i) => night(R, S, q[1], i))
}
export function begin(R, S, o) { R.last = o.kind; Object.assign(S, { gift: 0, kept: 0, combos: 0, early: 0, adrift: [], saved: [], echo: [] }); Object.assign(S, { goal: ['crab', 'peak', 'moon'].includes(o.kind) ? o.kind : 'hold', from: S.turn, turns: S.turn + o.turns, script: o.script, over: null, doused: 0, dead: {}, relics: R.relics, way: R.way, rock: rocks(S), biome: seasonOf(R.night) }); const L = up(S, 'light')[0]; L.hp = R.light; L.max = R.max; R.roofs = up(S, 'house').length; return S }

// The sun comes up: the night's creatures go, lava sets, the sea creeps higher, green comes back.
export function dawn(R, S) {
  const L = up(S, 'light')[0], homes = up(S, 'house'), lost = Math.max(0, R.roofs - homes.length), kind = R.last, greens = homes.filter((b) => green(S, b)).length; R.light = L.hp; R.lost += lost
  const has = (q) => R.relics.includes(q), land = has('newland') ? clamp(Math.floor((rocks(S) - S.rock) / 25), 0, 10) : 0, mills = has('millrace') ? up(S, 'wheel').filter((b) => b.on) : []; for (const b of mills) b.hp = b.max; if (has('orchard')) for (const b of homes) if (green(S, b)) b.hp = Math.min(b.max, b.hp + 1)
  const early = Math.max(0, S.turns - S.turn) + (S.early || 0), oil = early * 2 + land + mills.length * 3 + homes.length * 2 + greens * (has('orchard') ? 3 : 1) + ({ wave: 6, burn: 8 }[kind] || 0); R.oil += oil; R.souls += homes.length * (kind === 'moon' ? 3 : 1); let heal = 0; if (!lost && R.relics.includes('choir')) heal++; if (BOSS[R.night]) heal += 3; const saved = (S.saved || []).map((o) => o.k); R.landed = (R.landed || 0) + saved.length; for (const k of saved) if (k === 'raft') { R.souls += 3; R.free.house++ } else if (k === 'barrel') R.oil += 6; else heal += 2
  const learnt = study(R, S); R.back = S.things.filter((t) => t.hp > 0 && !FOES[t.k].boss && t.k !== 'bell').map((t) => t.k).slice(0, 5); R.night++; const sea = seasonOf(R.night); S.things = []; S.adrift = []; S.saved = []; S.gift = S.kept = S.combos = 0; S.echo = []; S.script = []; S.sea = Math.round((S.sea + (kind === 'moon' ? 0 : rise(R))) * 1000) / 1000; S.goal = 'home'; S.over = null
  for (let i = 0; i < M; i++) { if (S.l[i] > 0) { S.g[i] += S.l[i]; S.r[i] = 1; S.l[i] = 0 } S.f[i] = S.fx[i] = S.fy[i] = 0; if (sea < 2 && S.c[i] > 0) { S.w[i] += S.c[i] * 0.9; S.c[i] = 0 } }
  if (R.night === 3) swell(S, R.way === 'cinder' ? 2.5 : 5.5); if (R.night === 5) swell(S, 3); tideIn(S)
  if (sea === 2) for (let i = 0; i < M; i++) if (S.w[i] > 0.1 && !S.salt[i]) { S.c[i] += S.w[i]; S.w[i] = 0 }
  const v0 = S.v.slice(); for (let y = 1; y < N - 1; y++) for (let x = 1, i = y * N + 1; x < N - 1; x++, i++) { const h = S.g[i] - S.sea; if (h < 0.4 || h > 8 || S.r[i] > 0.4 || S.w[i] > 0.15 || S.c[i] > 0.1) { if (h < 0.1) S.v[i] = 0; continue } const near = Math.max(v0[i - 1], v0[i + 1], v0[i - N], v0[i + N]); if (R.way !== 'green' || S.v[i] < THIN) S.v[i] = clamp(S.v[i] + (near > 0.25 ? [0.16, 0.08, 0.05][sea] : 0), 0, R.way === 'green' ? THIN : 1) }
  delete S.salt; for (const b of S.builds) { b.z = ground(S, b.x, b.y); b.vz = 0; b.top = null; b.wet = b.hot = b.fire = 0 } R.light = Math.min(R.max, R.light + heal); L.hp = R.light; settle(S); R.film.push(snap(S)); S.biome = sea
  return { kind, saved, learnt, early, homes: homes.length, lost, oil, heal, greens, cards: ['tide', 'wave', 'burn', 'bells', 'crab', 'peak'].includes(kind) ? offers(R, 3) : [], vows: kind === 'crab' ? WAYS[R.way].vows[0].slice() : kind === 'peak' ? WAYS[R.way].vows[1].slice() : [], land, relics: ['hunt', 'bells'].includes(kind) ? relics(R, 2).map((q) => q.id) : [], practise: kind === 'rain', charms: ['hunt', 'bells'].includes(kind) ? [] : charms(R, kind === 'rain' ? 3 : 2) }
}
// The open sea finds every low place it can reach from the rim.
function tideIn(S) { const seen = new Uint8Array(M), q = []; for (let i = 0; i < N; i++) q.push(i, (N - 1) * N + i, i * N, i * N + N - 1); while (q.length) { const i = q.pop(); if (seen[i] || S.g[i] + S.c[i] >= S.sea) continue; seen[i] = 1; S.w[i] = Math.max(S.w[i] < 0.3 ? 0 : Math.min(S.w[i], S.sea - S.g[i] - S.c[i] + 0.1), S.sea - S.g[i] - S.c[i]); const x = i % N; if (x) q.push(i - 1); if (x < N - 1) q.push(i + 1); if (i >= N) q.push(i - N); if (i < M - N) q.push(i + N) } S.salt = seen }
function swell(S, h) { const { x, y } = S.peak; let top = 0; for (let dy = -12; dy <= 12; dy++) for (let dx = -12; dx <= 12; dx++) { const d = Math.hypot(dx, dy), X = x + dx, Y = y + dy; if (d > 12 || X < 2 || Y < 2 || X > N - 3 || Y > N - 3) continue; const i = Y * N + X; S.g[i] += h * (1 - d / 12) ** 1.2; if (d < 8) { S.r[i] = Math.max(S.r[i], 0.8); S.v[i] = 0; S.c[i] = 0 } top = Math.max(top, S.g[i]) } for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) { const d = Math.hypot(dx, dy), i = (y + dy) * N + x + dx; if (d < 3) { S.g[i] = top - 2; S.w[i] = 0 } else if (d < 5) S.g[i] = Math.max(S.g[i], top - Math.abs(d - 3.8) * 0.8) } }

// ---------- a memory of the island, small enough to keep one for every dawn ----------
const H = N / 2, enc = (a) => { let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(s) }, dec = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
export function snap(S) { const a = new Uint8Array(H * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < H; x++) { const i = y * 2 * N + x * 2, o = (y * H + x) * 4; a[o] = clamp((S.g[i] + S.c[i]) * 12, 0, 255); a[o + 1] = S.w[i] > 0.06 ? clamp((S.g[i] + S.c[i] + S.w[i]) * 12, 1, 255) : 0; a[o + 2] = S.v[i] * 255; a[o + 3] = S.r[i] * 255 } return { d: enc(a), sea: S.sea, act: S.biome, b: S.builds.map((b) => [b.id, b.k, b.x, b.y, Math.round(b.z * 100) / 100, b.hp, 0]) } }
export function unsnap(m) {
  const a = dec(m.d), A = new Float32Array(M * 4), B = new Uint8Array(M * 4), C = new Uint8Array(M), at = (x, y, k) => a[(Math.min(H - 1, y) * H + Math.min(H - 1, x)) * 4 + k]
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x >> 1, Y = y >> 1, u = (x & 1) / 2, w = (y & 1) / 2, mix = (k) => (at(X, Y, k) * (1 - u) + at(X + 1, Y, k) * u) * (1 - w) + (at(X, Y + 1, k) * (1 - u) + at(X + 1, Y + 1, k) * u) * w, i = y * N + x, o = i * 4, g = mix(0) / 12, s = at(X, Y, 1) / 12; A[o] = g; A[o + 1] = s ? s : g - 0.6; B[o] = mix(2); B[o + 2] = B[o + 3] = 128; C[i] = mix(3) }
  return { t: 0, A, B, C, sea: m.sea, u: [], b: m.b, act: m.act }
}

// ---------- what you are offered ----------
// Mostly your own hand's gestures. Now and then something from elsewhere, at the chandler.
export const offers = (R, n = 3, s = 0, far = false) => {
  const r = salt(R, s), own = WAYS[R.way].own, many = (id) => R.deck.filter((c) => c.id === id).length, sort = (l) => l.map((id) => [r() + many(id) * 0.35, id]).sort((a, b) => a[0] - b[0]).map((q) => q[1]), a = sort(own), b = sort(COMMON.filter((id) => id !== 'ridge')), c = sort(Object.values(WAYS).flatMap((w) => w.own).filter((id, i, l) => !own.includes(id) && l.indexOf(id) === i))
  return [a[0], a[1], far ? c[0] : b[0], b[1], a[2]].slice(0, n + (R.relics.includes('logbook') ? 1 : 0)).map((id) => ({ id, up: r() < 0.06 + R.night * 0.03, ...(r() < 0.35 || R.relics.includes('satchel') ? { ch: r.pick(Object.keys(CHARMS)) } : {}) }))
}
// A charm is offered on one gesture you already know.
export const charms = (R, n = 3, s = 51) => { const r = salt(R, s), bare = R.deck.map((c, i) => [r(), i, c.id]).filter((q) => !R.deck[q[1]].ch).sort((a, b) => a[0] - b[0]).filter((q, i, l) => l.findIndex((z) => z[2] === q[2]) === i), l = Object.keys(CHARMS).map((k) => [r(), k]).sort((a, b) => a[0] - b[0]); return bare.slice(0, n).map((q, i) => ({ i: q[1], ch: l[i % l.length][1] })) }
export const relics = (R, n = 2, s = 5) => { const r = salt(R, s); return RELICS.filter((q) => !q.gone && !R.relics.includes(q.id) && (!q.way || q.way === R.way)).map((q) => [r(), q]).sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]) }
export const keepsake = (id) => RELICS.find((r) => r.id === id) || VOWS[id]
export const swear = (R, S, id) => { R.relics.push(id); if (id === 'stonework') for (const b of S.builds) if (b.k === 'house' && b.hp > 0) { b.hp++; b.max++ } }
const rocks = (S) => { let n = 0; for (let i = 0; i < M; i++) if (S.r[i] > 0.5 && S.g[i] > S.sea) n++; return n }
// Runs saved by older versions: no hands yet, or gestures that have since been cut.
export function adopt(R, S) {
  S.charge ??= CHARGE
  if (!R.way) { R.way = S.way = 'tide'; S.vents ||= [] } const cut = (c) => (NOW[c.id] ? { ...c, id: NOW[c.id], up: c.id === 'bulwark' || c.up, used: false } : c)
  if (![...R.deck, ...(S.hand || [])].some((c) => NOW[c.id])) { if (R.stock?.cards?.some((c) => NOW[c.id])) R.stock = null; if (R.pend?.cards) R.pend.cards = R.pend.cards.map(cut); return }
  R.deck = R.deck.map(cut); if (S.hand) S.hand = S.hand.map((c) => ({ ...cut(c), used: false })); R.plays = []; R.pile = []; R.stock = null; if (R.pend?.cards) R.pend.cards = R.pend.cards.map(cut)
}
export const charmed = (R, o) => { R.deck[o.i].ch = o.ch }
const heal = (R, n) => { R.light = Math.min(R.max, R.light + n) }, wound = (R, n) => { R.light = Math.max(1, R.light - n) }, plain = (R) => R.deck.findIndex((c) => !c.up)
export const STORIES = [
  { id: 'raft', title: 'A raft with a door for a sail', text: 'Six people and a goat. They ask if the light is real. One of them has to hold a hand up to it to be sure.', opts: [
    { t: 'Make room for them', sub: '+4 souls and a roof to place, but lose 1 light', do: (R) => { R.souls += 4; R.free.house++; wound(R, 1); return 'They start on the walls before they have slept. The goat eats a rope that turns out to matter. Nobody minds.' } }, { t: 'Give them oil and a heading', sub: 'Lose 5 oil, +5 souls', need: (R) => R.oil >= 5, do: (R) => { R.oil -= 5; R.souls += 5; return 'They wave until they are very small. Weeks later their light answers yours.' } }, { t: 'Trade for the door', sub: '+7 oil', do: (R) => { R.oil += 7; return 'It is a good door. They go off turning slowly, watching you.' } }] },
  { id: 'steeple', title: 'A steeple, and nothing else', text: 'You can see it at low water, out past the shallows. Somebody still rows out on Sundays to ring the bell. Today she has rowed here instead. She has very strong arms.', opts: [
    { t: 'Ring it with her', sub: 'Improve a random gesture', do: (R) => { const i = plain(R); if (i < 0) { heal(R, 2); return 'You ring until your shoulders shake. +2 light.' } R.deck[i].up = true; return `Something in your hands comes loose, in a good way. ${CARDS[R.deck[i].id].name} is stronger.` } }, { t: 'Ask what she knows about the moon', sub: '+1 light, for good', do: (R) => { R.max++; heal(R, 1); return '“She lost something small,” the woman says. “Long time ago. She keeps coming closer to look.”' } }] },
  { id: 'bottle', title: 'A bottle, addressed to you', text: 'Your name, in your handwriting. Inside is a drawing of this island, but smaller, with one house crossed out.', opts: [
    { t: 'Study it', sub: 'Gain a keepsake, lose 2 light', do: (R) => { wound(R, 2); const q = relics(R, 1, 9)[0]; if (q) R.relics.push(q.id); return `You do not sleep. By morning you have understood one thing. ${q ? q.name + ': ' + q.text : ''}` } }, { t: 'Burn it for the lamp', sub: '+3 light', do: (R) => { heal(R, 3); return 'It burns green. For a moment the light is brighter than you remember it.' } }] },
  { id: 'whale', title: 'Something very large, sleeping', text: 'It has come aground in the night, very gently. Its back has a small beach on it. There are footprints on the beach.', opts: [
    { t: 'Follow the footprints', sub: '+4 souls', do: (R) => { R.souls += 4; return 'A family, living on driftwood and manners. They pack in a minute. The whale slides off with the tide, and is polite about it.' } }, { t: 'Take lamp oil', sub: '+12 oil, lose 3 souls', do: (R) => { R.oil += 12; R.souls = Math.max(0, R.souls - 3); return 'It wakes. It is not angry, only surprised. Three people leave on the next boat and do not say why.' } }] },
  { id: 'keeper', title: 'Another keeper', text: 'He has walked along the sea floor, or says he has. “I put mine out,” he tells you. “It got calmer straight away. You think about that.”', opts: [
    { t: 'Sit with him a while', sub: 'Lose 1 light, +3 souls', do: (R) => { wound(R, 1); R.souls += 3; return 'Towards morning he asks if there is room. He has a cat you had not been told about, and counts it.' } }, { t: 'Take his spare lens', sub: 'Forget a plain gesture', do: (R) => { const i = R.deck.findIndex((c) => !c.up && c.id === 'trench'), j = i < 0 ? 0 : i, c = R.deck.splice(j, 1)[0]; return `He shows you how to hold it steady. You will not need ${CARDS[c.id].name} so often.` } }] },
  { id: 'market', title: 'A floating market', text: 'Forty boats tied together, bumping against your island. You can buy string, a wedding, or a map of how things were.', opts: [
    { t: 'Buy the map of how things were', sub: 'Lose 5 oil, +2 light for good', need: (R) => R.oil >= 5, do: (R) => { R.oil -= 5; R.max += 2; heal(R, 2); return 'There used to be roads. Everyone argues about them happily for days.' } }, { t: 'Sell stories about the light', sub: '+8 oil', do: (R) => { R.oil += 8; return 'By the third telling you are taller, and there are nine lighthouses, and you believe it a little.' } }] },
  { id: 'child', title: 'Drawings', text: 'One of the children has been drawing on the lighthouse wall: a round face, over and over, with a small round hole.', opts: [
    { t: 'Ask about the hole', sub: '+2 souls', do: (R) => { R.souls += 2; return '“That’s where ours fits,” she says, and points up at the lamp. Her aunts row over to see it, and stay.' } }, { t: 'Give her the lookout’s job', sub: 'A free new gesture', do: (R) => { const c = offers(R, 1, 11)[0]; R.deck.push(c); return `She is better at it than you were. She spots things you can use. You learn ${CARDS[c.id].name}.` } }] },
]
export const storyFor = (R) => { const l = STORIES.filter((s) => !R.seen.includes(s.id)); return l.length ? salt(R, 21).pick(l) : null }
export const FINALE = { title: 'She stops', text: 'The moon fills the whole sky. The sea stands still, all of it, leaning towards her. Your lamp is flickering in time with something. It was never a lamp. It is a small piece of her, and it is a long way from home.' }
export const ENDINGS = {
  back: { name: 'A second moon', opt: 'Let it go home', text: 'You open the glass. It goes up slowly, like something remembering how. The sea lets out its breath and slides down the hills, off the roads, out of the church. There are two moons now. Sailors say the small one follows them.' },
  dark: { name: 'The quiet', opt: 'Put it out', text: 'You close your hand. She looks for a while longer, and then she cannot find it, and goes. The water stops where it is. You have an island, and it is enough. Nobody asks what happened to the light. You wish somebody would.' },
  share: { name: 'The harbour', opt: 'Share it out', text: 'You light one candle from it, then another. Everyone who came here holds one. From up there it must look as though the whole dark coast is made of her. She does not take it back. She backs away a little, so as not to blow them out, and the tide goes with her. By spring there are streets.' },
}
export const COMMON_ALL = COMMON
export { CARDS, FOES, WAYS, VOWS }
