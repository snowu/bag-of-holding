// Lunge's rules, pure and JSON-only: the preview, the save file and the bot all
// use the same code as the real move. A turn: you act, declared blows land, then
// every creature moves or declares its next blow.
export const RAD = 4, W = 9, DEPTHS = 15
export const DIR = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]] // clockwise
export const key = (q, r) => (q + RAD) * W + r + RAD
export const cellOf = (k) => [Math.floor(k / W) - RAD, k % W - RAD]
export const inside = (q, r) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) <= RAD
export const dist = (a, b) => { const q = a.q - b.q, r = a.r - b.r; return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) }
export const CELLS = []; for (let q = -RAD; q <= RAD; q++) for (let r = -RAD; r <= RAD; r++) if (inside(q, r)) CELLS.push([q, r])
const rot = (d, n) => (d + n + 12) % 6

export const WEAPONS = {
  spear: { name: 'Spear', icon: '↟', step: 'Pierces the two tiles ahead of your step.', art: 'Lance', artText: 'Dash up to 3 tiles straight through everything, 2 damage each.', aim: 'dir', color: '#ffe0a3' },
  scythe: { name: 'Scythe', icon: '☽', step: 'Cuts the two tiles diagonal to your step.', art: 'Whirl', artText: 'Hit everything beside you for 2.', color: '#9fe8c9' },
  hammer: { name: 'Hammer', icon: '⚒', step: 'Shoves and stuns whatever is ahead. Slamming it into something deals 2 to both.', art: 'Quake', artText: 'Shove and stun everything within 2 tiles.', color: '#ffb08a' },
  fangs: { name: 'Fangs', icon: '⋎', step: 'Slip past: 2 damage to anything beside you both before and after.', art: 'Pounce', artText: 'Leap up to 3 tiles away and hit everything you land beside.', aim: 'cell', color: '#ff9fb8' },
  hook: { name: 'Hook', icon: 'ʖ', step: 'Hits the first thing behind you within 3 tiles and drags it close.', art: 'Grapple', artText: 'Fly to the first thing in a line and hit it for 3.', aim: 'dir', color: '#b9b4ff' },
  bow: { name: 'Bow', icon: '➶', step: 'Shoots the first thing 2 to 5 tiles ahead of your step.', art: 'Volley', artText: 'An arrow in all six directions, 2 damage each.', color: '#c9f08a' },
  twin: { name: 'Twinblade', icon: '⇅', step: 'Hits the tile ahead and the tile behind.', art: 'Blur', artText: 'Your next two steps take no time.', color: '#8fdcff' },
}
export const FOES = {
  grub: { name: 'Grub', hp: 1, cost: 1, text: 'Crawls up and bites the tile you are on.' },
  thorn: { name: 'Thorn', hp: 1, cost: 1.5, text: 'Strikes at exactly 2 tiles. Harmless up close.' },
  eel: { name: 'Eel', hp: 3, cost: 2.4, text: 'Lines you up, then charges the whole line, through anything.' },
  urchin: { name: 'Urchin', hp: 3, cost: 2, text: 'Spines go up every other turn. Touch it then and it stabs back.' },
  nest: { name: 'Nest', hp: 4, cost: 2.6, text: 'Hatches a grub every third turn.' },
  shell: { name: 'Shell', hp: 3, cost: 2.4, text: 'Armoured across its front. Get round it, or stun it.' },
  blinker: { name: 'Blinker', hp: 2, cost: 2, text: 'Strikes from up to 3 tiles away, then vanishes to somewhere else.' },
  weaver: { name: 'Weaver', hp: 1, cost: 1.8, text: 'Throws webs. Tearing free takes a whole step.' },
  bloat: { name: 'Bloat', hp: 2, cost: 1.8, text: 'Drifts up to you, then bursts over every tile beside it. Killing it bursts it too.' },
  snip: { name: 'Snip', hp: 1, cost: 1.3, text: 'Hunts your thread, and cuts it wherever it steps on it.' },
  tongue: { name: 'Tongue', hp: 3, cost: 2.2, text: 'Licks down a line and drags you over to it.' },
  cyst: { name: 'Cyst', hp: 3, cost: 2.6, text: 'Ordinary steps slide off it. Fence it in, or use an Art, a slam, a fall or a burst. Pulses every fourth turn.' },
  sac: { name: 'Sac', hp: 1, text: 'Not alive. Bursts when hit: 2 to everything beside it, and it wounds you.' },
  mote: { name: 'A lost thought', hp: 2, text: 'It runs from you. Corner it before it slips away.' },
  rival: { name: 'The Other Needle', hp: 24, boss: true, text: 'It fences you in with black thread. Step on that thread to cut it.' },
  worm: { name: 'The Borer', hp: 12, boss: true, text: 'Its head cannot be hurt, only stunned. Cut the body.' },
  eye: { name: 'The Dreaming Eye', hp: 16, boss: true, text: 'Never moves. Its gaze turns, then blooms, then finds you.' },
}
export const GRAFTS = [
  { id: 'reach', name: 'Long Bones', text: 'Spear and Twinblade reach one tile further.' },
  { id: 'crescent', name: 'Crescent', text: 'Scythe also cuts straight ahead.' },
  { id: 'heavy', name: 'Heavy Head', text: 'Hammer shoves 2 tiles and always deals 1.' },
  { id: 'venom', name: 'Venom', text: 'Fangs and arrows poison: 1 more damage a turn later.' },
  { id: 'chain', name: 'Long Chain', text: 'Hook reaches 5 tiles and stuns.' },
  { id: 'split', name: 'Needle Arrows', text: 'Arrows pierce, and work at any distance.' },
  { id: 'quick', name: 'Quick Hands', text: 'The first step after swapping weapons deals 1 more.' },
  { id: 'moment', name: 'Momentum', text: 'Stepping the same way twice running deals 1 more.' },
  { id: 'patience', name: 'Patience', text: 'After waiting, your next step deals 2 more.' },
  { id: 'harvest', name: 'Harvest', text: 'Killing 2 in one turn heals 1, once per chamber.' },
  { id: 'breath', name: 'Deep Breath', text: 'Enter every chamber with 2 more focus.' },
  { id: 'thrift', name: 'Thrift', text: 'Arts cost 1 less focus.' },
  { id: 'callus', name: 'Callus', text: 'The first wound in each chamber does nothing.' },
  { id: 'barbs', name: 'Barbs', text: 'Whatever wounds you takes 2.' },
  { id: 'cruel', name: 'Cruelty', text: 'Stunned creatures take 1 more.' },
  { id: 'silk', name: 'Silk Skin', text: 'Webs and spines mean nothing to you.' },
  { id: 'rush', name: 'Bloodrush', text: 'Kill 2 in one turn and the rest hesitate: nobody moves.' },
  { id: 'crash', name: 'Aftershock', text: 'Things that slam together take 1 more and are stunned.' },
  { id: 'long', name: 'Long Thread', text: 'Your thread is 4 tiles longer.', th: 1 },
  { id: 'barbed', name: 'Barbed Thread', text: 'Anything that walks onto your thread takes 1.', th: 1 },
  { id: 'taut', name: 'Taut', text: 'Pulling your thread tight deals 2 more.', th: 1 },
  { id: 'draw', name: 'Drawstring', text: 'Pulling your thread tight gives 3 focus, not 1.', th: 1 },
  { id: 'slip', name: 'Slipknot', text: 'You can fence in up to 20 tiles, not 12.', th: 1 },
  { id: 'fray', name: 'Loose Ends', text: 'Whatever a pull kills bursts: 2 to everything beside it. The burst cannot hurt you.', th: 1 },
  { id: 'cross', name: 'Herringbone', text: 'Cross-stitches deal 2 more, not 1.' },
  { id: 'marrow', name: 'Marrow', text: '2 more health, and heal 2.' },
]
// Torn out of a memory. Strong, and not free.
export const DARK = [
  { id: 'gut', name: 'Gutstring', text: 'Pulls deal 3 more. Your thread is 2 tiles shorter.' },
  { id: 'open', name: 'Open Wound', text: 'Every strike deals 1 more. The first wound in each chamber costs 2.' },
  { id: 'cold', name: 'Cold Hands', text: 'Arts cost 1 less focus. You have 1 less health.' },
  { id: 'crave', name: 'Craving', text: 'At 2 health or less, every kill that gives focus heals 1. Springs do nothing for you.' },
]
export const ROOMS = { suture: { name: 'Suture', color: '#ff5f8a', pay: 'graft and a heart' }, chase: { name: 'Lost thought', color: '#fff2a8', pay: 'two grafts' }, memory: { name: 'Memory', color: '#9fd0ff', pay: 'mend or tear' }, fight: { name: 'Fight', color: '#ff8a7a', pay: 'graft' }, elite: { name: 'Swarm', color: '#ffb04a', pay: 'better grafts' }, spring: { name: 'Spring', color: '#7fe0c0', pay: 'healing' }, armory: { name: 'Armoury', color: '#b9b4ff', pay: 'a weapon' }, boss: { name: 'Guardian', color: '#ff6ad0' } }

export const clone = (s) => JSON.parse(JSON.stringify(s))
export function roll(s) { s.seed = (s.seed + 0x6d2b79f5) >>> 0; let t = s.seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const pick = (s, a) => a[Math.floor(roll(s) * a.length)]
const has = (s, g) => s.grafts.includes(g)
export const wall = (s, q, r) => !inside(q, r) || s.walls.includes(key(q, r)) || s.hole.includes(key(q, r))
export const pit = (s, q, r) => s.pits.includes(key(q, r))
export const threadMax = (s) => 9 + (has(s, 'long') ? 4 : 0) - (has(s, 'gut') ? 2 : 0) + (s.mended || 0)
export const foeAt = (s, q, r) => s.foes.find((f) => f.hp > 0 && ((f.q === q && f.r === r) || (f.body && f.body.some((b) => b[0] === q && b[1] === r))))
const free = (s, q, r) => !wall(s, q, r) && !pit(s, q, r) && !foeAt(s, q, r) && !(s.me.q === q && s.me.r === r)
export const artCost = (s) => Math.max(1, 3 - (has(s, 'thrift') ? 1 : 0) - (has(s, 'cold') ? 1 : 0))
export const alive = (s) => s.foes.filter((f) => f.hp > 0)

// Nightmare level n switches on the first n of these.
export const NIGHTS = ['Every chamber holds more of them.', 'Grubs give no focus.', 'Springs heal 2, not 3.', 'Bosses have half again the health.', 'You go in with 4 health.', 'Focus drains away between chambers.', 'One thing in every chamber has 2 more health.', 'Bosses leave you nothing to heal with.']
const nm = (s, n) => (s.night || 0) >= n
export const springHeal = (s) => (has(s, 'crave') ? 0 : nm(s, 3) ? 2 : 3)
export const bossHeal = (s) => (nm(s, 8) ? 0 : 2)
export function newRun(seed, weapons, night = 0) {
  const s = { v: 2, night, seed: seed >>> 0, depth: 0, turn: 0, me: { q: 0, r: 4, hp: 5, max: 5, focus: 0, w: weapons, i: 0 }, grafts: [], walls: [], webs: [], foes: [], marks: [], exits: [], nid: 1, kills: 0, room: 'fight', thread: [], hole: [], pits: [], flow: {}, stitch: [], mended: 0, torn: 0, seen: [], pulls: 0 }
  if (nm(s, 5)) s.me.hp = s.me.max = 4
  enter(s, 'fight'); return s
}
const POOL = [['grub', 'thorn'], ['grub', 'thorn', 'weaver', 'snip'], ['grub', 'thorn', 'eel', 'urchin', 'bloat'], ['grub', 'cyst', 'eel', 'nest', 'shell'], null, ['thorn', 'shell', 'urchin', 'weaver', 'snip', 'cyst'], ['eel', 'nest', 'blinker', 'grub', 'tongue'], ['shell', 'blinker', 'bloat', 'eel', 'tongue'], ['urchin', 'eel', 'cyst', 'snip', 'nest', 'blinker'], null, ['blinker', 'shell', 'tongue', 'thorn', 'bloat'], ['nest', 'urchin', 'weaver', 'cyst', 'eel'], ['shell', 'tongue', 'blinker', 'nest', 'thorn'], ['eel', 'blinker', 'cyst', 'shell', 'bloat', 'snip'], null]
// Chamber shapes: which tiles of the big hexagon are simply not there.
const SHAPES = [() => false, () => false, (q, r) => dist({ q, r }, { q: 0, r: 0 }) < 2, (q, r) => Math.abs(r) < 2 && (q + r / 2 < -2.6 || q + r / 2 > 2.6), (q, r) => q === 4 || q === -4 || (q === 3 && r === -3) || (q === -3 && r === 3), (q, r) => Math.abs(q + r / 2) > 3.1, (q, r) => (r === -2 || r === 1) && q + r / 2 < 1 && q + r / 2 > -2.5, (q, r) => r < -1 && Math.abs(q + r / 2) < 0.8 + (-r - 2) * 0.5]
const FAR = (s) => { const D = flow(s, s.me.q, s.me.r); return CELLS.filter(([q, r]) => D[key(q, r)] < 90).sort((a, b) => D[key(...b)] - D[key(...a)]) }
// A cyst must stand where one unbroken arc of thread can close it off.
const ringable = (s, [q, r]) => { const open = DIR.map(([x, y]) => !wall(s, q + x, r + y) && !pit(s, q + x, r + y)); return !DIR.some(([x, y]) => s.flow[key(q + x, r + y)] != null) && open.filter((o, i) => o && !open[(i + 5) % 6]).length <= 1 }
// Shortest walk from a to b, both ends included, that stays off the given tiles.
export function route(s, a, b, not) { const end = key(...b), from = { [key(...a)]: -1 }, Q = [a]; for (const k of not) if (k !== key(...a)) from[k] ??= -2; if (from[end] != null) return null; for (let i = 0; i < Q.length; i++) { const [q, r] = Q[i]; if (key(q, r) === end) { const out = []; for (let k = end; k !== -1; k = from[k]) out.push(k); return out } for (const [x, y] of DIR) { const k = key(q + x, r + y); if (wall(s, q + x, r + y) || pit(s, q + x, r + y) || from[k] != null) continue; from[k] = key(q, r); Q.push([q + x, r + y]) } } return null }
const joined = (s) => { const D = flow(s, s.me.q, s.me.r); return CELLS.every(([q, r]) => wall(s, q, r) || pit(s, q, r) || D[key(q, r)] < 90) }
const mkFoe = (s, k, at, o) => { const f = { id: s.nid++, k, q: at[0], r: at[1], hp: FOES[k].hp, max: FOES[k].hp, n: Math.floor(roll(s) * 3), face: 1, ...o }; s.foes.push(f); return f }
export function enter(s, room) {
  s.depth++; s.room = room; s.turn = 0; s.webs = []; s.marks = []; s.exits = []; s.foes = []; s.cleared = false; s.lost = false; s.stitch = []
  const m = s.me; m.q = 0; m.r = 4; m.focus = Math.min(6, Math.max(nm(s, 6) ? 0 : m.focus, has(s, 'breath') ? 2 : 0)); m.webbed = false; m.callus = has(s, 'callus'); m.raw = has(s, 'open'); m.harvest = has(s, 'harvest'); m.last = -1; m.charge = 0; m.swapped = false; m.blur = 0
  s.thread = [key(0, 4)]; const calm = room === 'spring' || room === 'armory' || room === 'memory', d = s.depth
  for (let tries = 0; ; tries++) {
    const plain = tries > 60; s.pits = []; s.flow = {}; s.walls = []; s.hole = []
    const shape = room === 'boss' || calm || d === 1 || plain ? SHAPES[0] : pick(s, SHAPES); s.hole = CELLS.filter(([q, r]) => shape(q, r) && dist({ q, r }, m) > 1).map((c) => key(...c))
    const ok = (q, r) => !wall(s, q, r) && !pit(s, q, r) && dist({ q, r }, m) >= 2 && !(room === 'boss' && dist({ q, r }, { q: 0, r: 0 }) < 2)
    const n = plain ? 0 : calm || room === 'boss' ? 3 : 2 + Math.floor(roll(s) * 4)
    for (let i = 0; i < n; i++) { const c = pick(s, CELLS); if (ok(...c)) s.walls.push(key(...c)) }
    if (!plain && d > 1 && !calm && roll(s) < 0.55) for (let i = 1 + Math.floor(roll(s) * 3); i > 0; i--) { const c = pick(s, CELLS); if (ok(...c)) s.pits.push(key(...c)) }
    if (!plain && d > 5 && !calm && room !== 'boss' && room !== 'suture' && roll(s) < 0.6) { let [q, r] = pick(s, CELLS); const dd = Math.floor(roll(s) * 6); for (let i = 0; i < 5 && ok(q, r); i++) { s.flow[key(q, r)] = dd; q += DIR[dd][0]; r += DIR[dd][1] } if (Object.keys(s.flow).length < 3) s.flow = {} }
    if (joined(s) || plain) break
  }
  const D = flow(s, 0, 4), spots = CELLS.filter(([q, r]) => D[key(q, r)] < 90 && dist({ q, r }, m) >= 3); const spot = () => spots.splice(Math.floor(roll(s) * spots.length), 1)[0], put = (k, at, o) => mkFoe(s, k, at, o)
  const fill = (b) => { const pool = POOL[(d - 1) % 15] || POOL[13]; while (b >= 1 && spots.length > 6 && s.foes.length < 10) { const o = pool.filter((k) => FOES[k].cost <= b + 0.4 && !(['nest', 'cyst', 'tongue'].includes(k) && s.foes.some((f) => f.k === k))); if (!o.length) break; const k = pick(s, o); b -= FOES[k].cost; if (k !== 'cyst') { put(k, spot()); continue } const i = spots.findIndex((c) => ringable(s, c)); if (i >= 0) put(k, spots.splice(i, 1)[0]) } }
  const budget = 2.9 + d * 1.05 + Math.max(0, d - 3) * 0.45 + (nm(s, 1) ? 1.5 : 0)
  if (room === 'boss') {
    const z = d / 5, kind = (z - 1) % 3, clear = (l) => { const ks = l.map((c) => key(...c)); s.walls = s.walls.filter((k) => !ks.includes(k)); s.pits = s.pits.filter((k) => !ks.includes(k)) }
    if (kind === 2) { const hp = Math.max(16, 21 + z + s.torn * 4 - s.mended * 2); put('eye', [0, 0], { hp, max: hp, n: 0 }); clear([[-3, -1], [3, -3]]); put('grub', [-3, -1]); put('thorn', [3, -3]) }
    else if (kind === 1) { clear([[0, -3]]); put('rival', [0, -3], { black: [key(0, -3)], n: 0, spin: 1 }) }
    else if (z === 1) { clear([[0, -3], [1, -4], [2, -4], [3, -4]]); put('worm', [0, -3], { body: [[1, -4], [2, -4], [3, -4]], n: 0, hp: 15, max: 15 }) }
    else { clear([[-3, -1], [-3, 0], [-4, 1], [3, -3], [4, -3], [4, -2]]); put('worm', [-3, -1], { body: [[-3, 0], [-4, 1]], n: 0, hp: 13, max: 13 }); put('worm', [3, -3], { body: [[4, -3], [4, -2]], n: 1, hp: 13, max: 13 }) }
  } else if (room === 'fight' || room === 'elite') { fill(budget + (room === 'elite' ? 2.5 : 0)); if (d > 1 && roll(s) < 0.6) for (let i = 1 + Math.floor(roll(s) * 2); i > 0 && spots.length > 6; i--) put('sac', spot(), { spawned: true }) }
  else if (room === 'chase') { const far = FAR(s)[0], i = spots.findIndex((c) => c[0] === far[0] && c[1] === far[1]); if (i >= 0) spots.splice(i, 1); put('mote', far, { hp: 2 + Math.floor(d / 6), max: 2 + Math.floor(d / 6) }); fill(budget * 0.4) }
  else if (room === 'suture') {
    // three stitches you can really run one thread through
    let best = null; for (let i = 0; i < 300; i++) { const c = [pick(s, spots), pick(s, spots), pick(s, spots)], one = route(s, c[0], c[1], []); if (!one || one.length < 3) continue; const two = route(s, c[1], c[2], one); if (!two || two.length < 3 || route(s, c[0], c[2], []).length < 3) continue; const n = one.length + two.length - 1, all = [...one, ...two]; if (![c[0], c[2]].some((e) => route(s, [m.q, m.r], e, all.filter((k) => k !== key(...e))))) continue; if (n < threadMax(s) - 1 && (!best || n > best.n)) best = { n, c } }
    s.stitch = (best ? best.c : spots.filter((c) => c[1] < 3).slice(0, 2)).map((c) => key(...c)); fill(budget * 0.45)
  } else s.cleared = true
  // A fierce one acts twice a turn.
  if (room === 'elite' || (room === 'fight' && d > 6 && roll(s) < 0.5)) { const c = s.foes.filter((f) => !['nest', 'cyst', 'sac', 'snip'].includes(f.k)); if (c.length) { const f = pick(s, c); f.fierce = true; f.hp++; f.max++ } }
  if (room === 'boss' && nm(s, 4)) for (const f of s.foes) if (FOES[f.k].boss) f.hp = f.max = Math.ceil(f.hp * 1.5)
  if (room !== 'boss' && nm(s, 7) && s.foes[0]) { s.foes[0].hp += 2; s.foes[0].max += 2 }
  if (s.cleared) openExits(s)
  for (const f of s.foes) f.face = dirTo(f, m)
  return s
}
export function openExits(s) {
  s.cleared = true; s.marks = []; s.webs = []; s.foes = []
  const next = s.depth + 1, far = FAR(s), at = []; for (const gap of [5, 4, 3]) for (const c of far) if (at.length < 3 && at.every((o) => dist({ q: o[0], r: o[1] }, { q: c[0], r: c[1] }) >= gap)) at.push(c); for (const c of far) if (at.length < 3 && !at.includes(c)) at.push(c)
  let kinds
  if (next % 5 === 0) kinds = ['boss']; else {
    const main = ['fight', 'elite', 'suture', 'chase'].filter((k) => k !== s.room || k === 'fight'), side = ['spring', 'armory'].filter((k) => k !== s.room && (k !== 'armory' || next > 2)); kinds = [next === 2 ? pick(s, ['suture', 'chase']) : pick(s, main)]
    kinds.push(next % 5 === 3 ? 'memory' : roll(s) < 0.55 ? pick(s, side) : pick(s, main.filter((k) => k !== kinds[0]))); if (next > 5 && roll(s) < 0.5) { const o = [...main, ...side].filter((k) => !kinds.includes(k)); kinds.push(pick(s, o)) }
  }
  s.exits = kinds.map((k, i) => ({ q: at[i][0], r: at[i][1], k }))
}
// Three tiny chambers that teach stepping, reading red, and the thread.
export const LESSONS = [
  { w: ['spear', 'scythe'], text: 'Your step is your strike. The spear stabs what is ahead of you. Tap a tile beside you and walk at the grub.', foes: [['grub', 0, -1]] },
  { w: ['scythe', 'hammer'], text: 'Red tiles get hit after your next move. Hold any tile to see what would happen, let go to do it, or slide away.', foes: [['grub', 0, 1], ['thorn', 1, -1]] },
  { w: ['spear', 'scythe'], text: 'Blades slide off a cyst. But you trail a thread. Close the gap round the cyst from one end to the other, and the thread pulls tight. Stepping back along it winds it in.', foes: [['cyst', 2, 0]], walls: [[2, -1], [3, -1], [3, 0]] },
]
export function lesson(i) { const l = LESSONS[i], s = newRun(7 + i, l.w); s.walls = (l.walls || []).map((c) => key(...c)); s.hole = []; s.pits = []; s.flow = {}; s.foes = []; for (const [k, q, r] of l.foes) mkFoe(s, k, [q, r], { n: 0 }); s.lesson = i + 1; return s }

const dirTo = (a, b) => { let best = 0, bd = 1e9; for (let d = 0; d < 6; d++) { const x = { q: a.q + DIR[d][0], r: a.r + DIR[d][1] }, dx = (x.q - b.q) + (x.r - b.r) / 2, dy = (x.r - b.r) * 0.866, v = dx * dx + dy * dy; if (v < bd) { bd = v; best = d } } return best }
export const lineDir = (a, b) => { const q = b.q - a.q, r = b.r - a.r, n = dist(a, b); if (!n) return -1; return DIR.findIndex(([x, y]) => x * n === q && y * n === r) }
function flow(s, q0, r0, big) { const D = new Array(W * W).fill(99), Q = [[q0, r0]]; D[key(q0, r0)] = 0; for (let i = 0; i < Q.length; i++) { const [q, r] = Q[i]; for (const [x, y] of DIR) { const a = q + x, b = r + y; if (wall(s, a, b) || pit(s, a, b) || D[key(a, b)] < 99) continue; D[key(a, b)] = D[key(q, r)] + 1; Q.push([a, b]) } } return D }

// ---------- damage ----------
function hurt(s, f, n, o, ev) { // o: {from:{q,r}, touch, push}
  if (!f || f.hp <= 0) return
  const m = s.me, w = s.hand
  if (f.k === 'cyst' && w && !o.blunt && !s.arting) { ev.push({ t: 'block', q: f.q, r: f.r }); return }
  if (f.k === 'worm' && o.at && o.at[0] === f.q && o.at[1] === f.r && !f.stun) { ev.push({ t: 'block', q: f.q, r: f.r }); return }
  if (f.k === 'shell' && o.from && !f.stun) { const d = dirTo(f, o.from), k = Math.min(rot(d, -f.face), rot(f.face, -d)); if (k <= 1) { ev.push({ t: 'block', q: f.q, r: f.r }); return } }
  if (f.k === 'urchin' && o.touch && f.up && !f.stun && !has(s, 'silk')) { ev.push({ t: 'spine', q: f.q, r: f.r }); wound(s, f, ev) }
  if (f.stun && has(s, 'cruel')) n++
  if (w && has(s, 'open')) n++
  // Cross-stitch: the other weapon finds the hole the last one made.
  if (w) { if (f.by && f.by !== w) { n += has(s, 'cross') ? 2 : 1; ev.push({ t: 'cross', q: f.q, r: f.r }) } f.by = w }
  f.hp -= n; ev.push({ t: 'hit', q: o.at ? o.at[0] : f.q, r: o.at ? o.at[1] : f.r, n, id: f.id })
  if (f.body && f.hp > 0) { const want = Math.max(1, Math.ceil(f.hp / 4)); while (f.body.length > want) { const b = f.body.pop(); ev.push({ t: 'chunk', q: b[0], r: b[1] }) } }
  if (f.hp <= 0) kill(s, f, ev, o.pull)
}
function kill(s, f, ev, pulled) {
  const m = s.me; f.hp = 0; s.marks = s.marks.filter((k) => k.f !== f.id)
  if (f.k !== 'sac') { s.kills++; s.turnKills = (s.turnKills || 0) + 1; if (!f.spawned && !(f.k === 'grub' && nm(s, 2))) { m.focus = Math.min(6, m.focus + 1); if (has(s, 'crave') && m.hp > 0 && m.hp <= 2) { m.hp++; ev.push({ t: 'heal', q: m.q, r: m.r }) } } }
  ev.push({ t: 'die', q: f.q, r: f.r, k: f.k, body: f.body })
  const fray = pulled && has(s, 'fray'); if (f.k === 'sac' || f.k === 'bloat' || fray) burst(s, f, ev, !fray)
}
function burst(s, f, ev, me) {
  const w = s.hand; s.hand = null; ev.push({ t: 'burst', q: f.q, r: f.r })
  for (const [x, y] of DIR) { const g = foeAt(s, f.q + x, f.r + y); if (g) hurt(s, g, 2, { at: [f.q + x, f.r + y], blunt: true }, ev) }
  if (me && dist(f, s.me) === 1) wound(s, null, ev); s.hand = w
}
// Bosses shake a stun off, and cannot be stunned again for a while.
const daze = (f) => { if (FOES[f.k].boss) { if (f.calm) return false; f.calm = 4 } f.stun = Math.max(f.stun || 0, 1); return true }
function wound(s, f, ev) {
  const m = s.me; if (m.hp <= 0) return
  if (m.callus) { m.callus = false; ev.push({ t: 'callus', q: m.q, r: m.r }); return }
  m.hp = Math.max(0, m.hp - (m.raw ? 2 : 1)); m.raw = false; ev.push({ t: 'wound', q: m.q, r: m.r }); if (f && has(s, 'barbs')) hurt(s, f, 2, {}, ev)
}
function push(s, f, d, n, ev) { // shove along d; slamming hurts both
  if (f.hp <= 0 || f.k === 'worm' || f.k === 'eye') { if (f.hp > 0 && f.k === 'worm') daze(f); return }
  if (daze(f)) s.marks = s.marks.filter((k) => k.f !== f.id); f.aim = false
  const q0 = f.q, r0 = f.r
  for (let i = 0; i < n; i++) {
    const q = f.q + DIR[d][0], r = f.r + DIR[d][1]
    if (free(s, q, r)) { f.q = q; f.r = r; continue }
    if (pit(s, q, r) && f.k !== 'rival') { ev.push({ t: 'push', id: f.id }); f.q = q; f.r = r; ev.push({ t: 'fall', q, r }); kill(s, f, ev); return }
    const o = foeAt(s, q, r), dm = 2 + (has(s, 'crash') ? 1 : 0); ev.push({ t: 'slam', q: f.q, r: f.r }); hurt(s, f, dm, { blunt: true }, ev); if (o) { hurt(s, o, dm, { at: [q, r], blunt: true }, ev); if (has(s, 'crash')) o.stun = 1 } break
  }
  if (f.q !== q0 || f.r !== r0) ev.push({ t: 'push', id: f.id })
}
// ---------- thread ----------
// The tiles a thread cuts off from the rest of the chamber, if they are few enough.
export function pocket(s, thread, max) {
  const seen = new Set(thread), regions = []; for (const [q, r] of CELLS) if (wall(s, q, r) || pit(s, q, r)) seen.add(key(q, r))
  for (const c of CELLS) { if (seen.has(key(...c))) continue; const l = [c]; seen.add(key(...c)); for (let i = 0; i < l.length; i++) for (const [x, y] of DIR) { const q = l[i][0] + x, r = l[i][1] + y; if (inside(q, r) && !seen.has(key(q, r))) { seen.add(key(q, r)); l.push([q, r]) } } regions.push(l) }
  regions.sort((a, b) => b.length - a.length); return regions.slice(1).filter((l) => l.length <= max).flat().map((c) => key(...c))
}
function lay(s, q, r, ev) {
  const k = key(q, r), i = s.thread.indexOf(k); if (i >= 0) s.thread.length = i + 1; else { s.thread.push(k); while (s.thread.length > threadMax(s)) s.thread.shift() }
  for (const f of s.foes) if (f.black && f.hp > 0) { const j = f.black.indexOf(k); if (j >= 0 && j < f.black.length - 1) { f.black = f.black.slice(j + 1); if (s.marks.some((o) => o.f === f.id && o.pocket)) f.aim = false; s.marks = s.marks.filter((o) => o.f !== f.id || !o.pocket); ev.push({ t: 'snip', q, r, black: true }) } }
  if (s.cleared || s.thread.length < 3) return
  const cells = pocket(s, s.thread, has(s, 'slip') ? 20 : 12); if (!cells.length) return
  const spotIn = (f, l) => [...(f.body || []), [f.q, f.r]].find((c) => l.includes(key(...c))), caught = alive(s).filter((f) => spotIn(f, cells)); if (!caught.some((f) => f.k !== 'sac')) return
  const line = s.thread, under = alive(s).filter((f) => !caught.includes(f) && spotIn(f, line)), n = 3 + (has(s, 'taut') ? 2 : 0) + (has(s, 'gut') ? 3 : 0), w = s.hand; s.hand = null
  s.thread = [k]; s.pulls++; ev.push({ t: 'pull', cells, line: [...line], q, r }); s.me.focus = Math.min(6, s.me.focus + (has(s, 'draw') ? 3 : 1))
  for (const [l, dm, where] of [[caught, n, cells], [under, 1, line]]) for (const f of l) { const at = spotIn(f, where); if (!at) continue; hurt(s, f, dm, { at, pull: true, blunt: true }, ev); if (f.hp > 0 && where === cells && daze(f)) { s.marks = s.marks.filter((o) => o.f !== f.id); f.aim = false } }
  s.hand = w
}
const line = (a, b) => { const n = dist(a, b), out = []; for (let i = 1; i <= n; i++) { const t = i / n, q = a.q + (b.q - a.q) * t + 1e-6, r = a.r + (b.r - a.r) * t + 2e-6; let x = Math.round(q), y = Math.round(r); const z = Math.round(-q - r), dx = Math.abs(x - q), dy = Math.abs(y - r), dz = Math.abs(z + q + r); if (dx > dy && dx > dz) x = -y - z; else if (dy > dz) y = -x - z; out.push([x, y]) } return out }
// Something has walked onto a tile that may have your thread on it.
function tread(s, f, ev) {
  const i = s.thread.indexOf(key(f.q, f.r)); if (i < 0 || f.hp <= 0) return
  if (f.k === 'snip' || f.k === 'rival') { s.thread = s.thread.slice(i + 1); ev.push({ t: 'snip', q: f.q, r: f.r }) }
  if (has(s, 'barbed')) hurt(s, f, 1, { blunt: true }, ev)
}
function drift(s, ev) {
  const m = s.me, to = (o) => { const d = s.flow[key(o.q, o.r)]; return d == null ? null : [o.q + DIR[d][0], o.r + DIR[d][1]] }
  const c = to(m); if (c && free(s, ...c)) { ev.push({ t: 'drift', q: m.q, r: m.r }); m.q = c[0]; m.r = c[1]; lay(s, m.q, m.r, ev) }
  for (const f of [...s.foes]) { if (f.hp <= 0 || f.body || f.k === 'eye') continue; const t = to(f); if (!t) continue; if (free(s, ...t)) { f.q = t[0]; f.r = t[1]; tread(s, f, ev) } else if (pit(s, ...t) && f.k !== 'rival') { f.q = t[0]; f.r = t[1]; ev.push({ t: 'fall', q: f.q, r: f.r }); kill(s, f, ev) } }
}
// What a step from A to B does with the weapon in hand.
function strike(s, A, B, d, w, bonus, ev) {
  const at = (o, dd, n = 1) => [o.q + DIR[dd][0] * n, o.r + DIR[dd][1] * n]
  const hit = (c, n, touch = true, from = B) => { const f = foeAt(s, ...c); if (f) { hurt(s, f, n + bonus, { from, touch, at: c }, ev); return f } }
  const back = rot(d, 3), reach = has(s, 'reach') ? 1 : 0; ev.push({ t: 'swing', w, d, q: B.q, r: B.r, aq: A.q, ar: A.r })
  if (w === 'spear') for (let i = 1; i <= 2 + reach; i++) { const c = at(B, d, i); if (wall(s, ...c)) break; hit(c, 1) }
  if (w === 'scythe') { hit(at(B, rot(d, 1)), 1); hit(at(B, rot(d, -1)), 1); if (has(s, 'crescent')) hit(at(B, d), 1) }
  if (w === 'hammer') { const f = foeAt(s, ...at(B, d)); if (f) { if (has(s, 'heavy') || bonus) hurt(s, f, bonus + (has(s, 'heavy') ? 1 : 0), { at: at(B, d) }, ev); push(s, f, d, has(s, 'heavy') ? 2 : 1, ev) } }
  if (w === 'fangs') for (const k of [1, -1]) { const f = hit(at(A, rot(d, k)), 2, true, A); if (f && has(s, 'venom')) f.venom = 1 }
  if (w === 'hook') for (let i = 1; i <= (has(s, 'chain') ? 5 : 3); i++) { const c = at(A, back, i); if (wall(s, ...c)) break; const f = foeAt(s, ...c); if (f) { hurt(s, f, 1 + bonus, { from: A, touch: false, at: c }, ev); if (f.hp > 0 && f.k !== 'worm' && f.k !== 'eye') { if (free(s, A.q, A.r)) { f.q = A.q; f.r = A.r; ev.push({ t: 'push', id: f.id }) } if (f.k !== 'rival') s.marks = s.marks.filter((k) => k.f !== f.id); f.aim = false; if (has(s, 'chain')) daze(f) } break } }
  if (w === 'bow') { const split = has(s, 'split'); for (let i = split ? 1 : 2, j = 1; j <= 6; j++) { const c = at(B, d, j); if (wall(s, ...c)) break; const f = foeAt(s, ...c); if (!f) continue; if (j < i) break; hurt(s, f, 1 + bonus, { from: B, touch: false, at: c }, ev); if (has(s, 'venom')) f.venom = 1; ev.push({ t: 'arrow', q: B.q, r: B.r, q2: c[0], r2: c[1] }); if (!split) break } }
  if (w === 'twin') for (const [o, dd] of [[B, d], [A, back]]) for (let i = 1; i <= 1 + reach; i++) { const c = at(o, dd, i); if (wall(s, ...c)) break; hit(c, 1) }
}
// Actions: {a:'step',d} {a:'wait'} {a:'swap'} {a:'art', d|q,r}. Returns events, or null if not allowed.
export function legal(s, x) {
  const m = s.me; if (m.hp <= 0) return false
  if (x.a === 'swap') return m.w.length > 1
  if (x.a === 'wait') return true
  if (x.a === 'step') return free(s, m.q + DIR[x.d][0], m.r + DIR[x.d][1])
  if (x.a !== 'art' || m.focus < artCost(s) || s.cleared) return false
  const w = m.w[m.i]
  if (w === 'spear') return !wall(s, m.q + DIR[x.d][0], m.r + DIR[x.d][1]) && lanceEnd(s, x.d) > 0
  if (w === 'hook') return grappleHit(s, x.d) != null
  if (w === 'fangs') return dist(m, x) >= 1 && dist(m, x) <= 3 && free(s, x.q, x.r)
  return true
}
function lanceEnd(s, d) { const m = s.me; let e = 0; for (let i = 1; i <= 3; i++) { const q = m.q + DIR[d][0] * i, r = m.r + DIR[d][1] * i; if (wall(s, q, r)) break; if (free(s, q, r)) e = i } return e }
function grappleHit(s, d) { const m = s.me; for (let i = 1; i <= 8; i++) { const q = m.q + DIR[d][0] * i, r = m.r + DIR[d][1] * i; if (wall(s, q, r)) return i > 1 ? { n: i - 1 } : null; const f = foeAt(s, q, r); if (f) return { n: i - 1, f, at: [q, r] } } return null }
export function act(s, x) {
  if (!legal(s, x)) return null
  const m = s.me, ev = []; s.turnKills = 0; s.hand = m.w[m.i]
  if (x.a === 'swap') { m.i = (m.i + 1) % m.w.length; m.swapped = true; s.hand = null; ev.push({ t: 'swap' }); return ev }
  const A = { q: m.q, r: m.r }; let quick = false
  if (x.a === 'wait') { m.charge = 1; m.last = -1; ev.push({ t: 'wait' }) }
  else if (x.a === 'step') {
    m.q += DIR[x.d][0]; m.r += DIR[x.d][1]; ev.push({ t: 'step', q: A.q, r: A.r })
    const out = s.exits.find((e) => e.q === m.q && e.r === m.r); if (out) { s.hand = null; ev.push({ t: 'exit', k: out.k }); return ev }
    if (m.webbed && !has(s, 'silk')) { m.webbed = false; m.last = -1; ev.push({ t: 'tear', q: A.q, r: A.r }) }
    else if (!s.cleared) { const bonus = (m.charge && has(s, 'patience') ? 2 : 0) + (m.swapped && has(s, 'quick') ? 1 : 0) + (m.last === x.d && has(s, 'moment') ? 1 : 0); strike(s, A, m, x.d, m.w[m.i], bonus, ev); m.last = x.d }
    lay(s, m.q, m.r, ev); m.charge = 0; m.swapped = false; if (m.blur > 0) { m.blur--; quick = true }
  } else {
    s.arting = true; m.focus -= artCost(s); const w = m.w[m.i]; ev.push({ t: 'art', w, q: m.q, r: m.r }); m.last = -1
    if (w === 'spear') { const e = lanceEnd(s, x.d); for (let i = 1; i <= 3; i++) { const c = [A.q + DIR[x.d][0] * i, A.r + DIR[x.d][1] * i]; if (wall(s, ...c)) break; const f = foeAt(s, ...c); if (f) hurt(s, f, 2, { at: c }, ev) } m.q += DIR[x.d][0] * e; m.r += DIR[x.d][1] * e; ev.push({ t: 'dash', q: A.q, r: A.r }) }
    if (w === 'scythe') for (const [q, r] of DIR) { const c = [m.q + q, m.r + r], f = foeAt(s, ...c); if (f) hurt(s, f, 2, { at: c }, ev) }
    if (w === 'hammer') { const l = alive(s).filter((f) => dist(f, m) <= 2).sort((a, b) => dist(b, m) - dist(a, m)); for (const f of l) push(s, f, dirTo(m, f), 1, ev) }
    if (w === 'fangs') { m.q = x.q; m.r = x.r; ev.push({ t: 'dash', q: A.q, r: A.r }); for (const [q, r] of DIR) { const c = [m.q + q, m.r + r], f = foeAt(s, ...c); if (f) hurt(s, f, 2, { at: c }, ev) } }
    if (w === 'hook') { const g = grappleHit(s, x.d); m.q += DIR[x.d][0] * g.n; m.r += DIR[x.d][1] * g.n; ev.push({ t: 'dash', q: A.q, r: A.r }); if (g.f) hurt(s, g.f, 3, { at: g.at }, ev) }
    if (w === 'bow') for (let d = 0; d < 6; d++) for (let i = 1; i <= 8; i++) { const c = [m.q + DIR[d][0] * i, m.r + DIR[d][1] * i]; if (wall(s, ...c)) break; const f = foeAt(s, ...c); if (f) { hurt(s, f, 2, { from: m, at: c }, ev); ev.push({ t: 'arrow', q: m.q, r: m.r, q2: c[0], r2: c[1] }); if (!has(s, 'split')) break } }
    if (w === 'twin') { m.blur = 2; quick = true }
    if (m.q !== A.q || m.r !== A.r) { for (const c of line(A, m)) if (!wall(s, ...c)) lay(s, ...c, ev); m.webbed = false }
  }
  s.hand = null; s.arting = false; const done = () => (s.room === 'suture' ? s.stitch.every((k) => s.thread.includes(k)) : s.room === 'chase' ? s.lost || !alive(s).some((f) => f.k === 'mote') : !alive(s).some((f) => !f.spawned))
  const sewn = !s.cleared && s.room === 'suture' && done()
  if (!s.cleared && !quick && !sewn) foesAct(s, ev)
  if (s.turnKills >= 2 && m.harvest && m.hp > 0 && m.hp < m.max) { m.harvest = false; m.hp++; ev.push({ t: 'heal', q: m.q, r: m.r }) }
  if (!s.cleared && m.hp > 0 && (sewn || done())) { for (const f of alive(s)) ev.push({ t: 'die', q: f.q, r: f.r, k: f.k }); if (s.room === 'suture') { ev.push({ t: 'sutured', cells: s.stitch }); s.stitch = [] } openExits(s); ev.push({ t: 'clear' }) }
  s.foes = s.foes.filter((f) => f.hp > 0); return ev
}
const line2 = ['eel', 'tongue']
function foesAct(s, ev) {
  const m = s.me; s.turn++; m.webbed = s.webs.includes(key(m.q, m.r)); if (m.webbed) s.webs = s.webs.filter((k) => k !== key(m.q, m.r))
  drift(s, ev)
  // 1. blows declared last turn
  const marks = s.marks; s.marks = []; const byFoe = new Map(); for (const k of marks) { if (!byFoe.has(k.f)) byFoe.set(k.f, []); byFoe.get(k.f).push(k) }
  for (const [id, ms] of byFoe) {
    const f = s.foes.find((g) => g.id === id); if (!f || f.hp <= 0 || f.stun) continue
    let struck = false
    for (const k of ms) {
      ev.push({ t: 'blow', q: k.q, r: k.r, k: f.k, web: k.web })
      if (k.web) { if (m.q === k.q && m.r === k.r) m.webbed = !has(s, 'silk'); else if (!wall(s, k.q, k.r)) s.webs.push(key(k.q, k.r)); continue }
      if (k.lick) { if (m.q === k.q && m.r === k.r) { const d = k.line, c = [f.q + DIR[d][0], f.r + DIR[d][1]]; if (free(s, ...c)) { ev.push({ t: 'lick', id: f.id, q: m.q, r: m.r }); const from = { q: m.q, r: m.r }; m.q = c[0]; m.r = c[1]; for (const c2 of line(from, m)) if (!wall(s, ...c2)) lay(s, ...c2, ev); break } } continue }
      if (m.q === k.q && m.r === k.r && !struck) { struck = true; wound(s, f, ev) }
      const g = foeAt(s, k.q, k.r); if (g && g !== f) hurt(s, g, 1, { at: [k.q, k.r] }, ev)
    }
    if (f.k === 'bloat' && f.hp > 0) { f.hp = 0; ev.push({ t: 'die', q: f.q, r: f.r, k: f.k }, { t: 'burst', q: f.q, r: f.r }); continue }
    if (f.k === 'rival' && ms[0].pocket) { f.black = [key(f.q, f.r)]; continue }
    if ((f.k === 'eel' || f.k === 'rival') && f.hp > 0) { let e = null; for (const k of ms) if (free(s, k.q, k.r)) e = k; if (e) { ev.push({ t: 'charge', id: f.id, q: f.q, r: f.r }); const from = { q: f.q, r: f.r }; f.q = e.q; f.r = e.r; if (f.k === 'rival') for (const c of line(from, f)) f.black.push(key(...c)); tread(s, f, ev) } }
    if (f.k === 'blinker' && f.hp > 0) { const c = CELLS.filter(([q, r]) => free(s, q, r) && dist({ q, r }, m) >= 2 && dist({ q, r }, m) <= 4); if (c.length) { ev.push({ t: 'blink', q: f.q, r: f.r }); const p = pick(s, c); f.q = p[0]; f.r = p[1] } }
    f.rest = f.k === 'eel' ? 1 : 0
  }
  for (const f of s.foes) if (f.venom && f.hp > 0) { f.venom = 0; hurt(s, f, 1, {}, ev) }
  if (m.hp <= 0) return
  if (has(s, 'rush') && s.turnKills >= 2) { ev.push({ t: 'awe' }); return }
  // Dawdle and the giant notices: grubs worth nothing start to seep in.
  if (s.turn >= 28 && s.turn % 4 === 0) { const c = CELLS.filter(([q, r]) => free(s, q, r) && dist({ q, r }, m) >= 2 && dist({ q, r }, m) <= 3); if (c.length) { const at = pick(s, c); s.foes.push({ id: s.nid++, k: 'grub', q: at[0], r: at[1], hp: 1, max: 1, n: 0, face: 1, spawned: true }); ev.push({ t: 'hatch', q: at[0], r: at[1], stir: true }) } }
  if (s.room === 'suture' && s.turn % 3 === 0 && alive(s).length < 7) { const c = CELLS.filter(([q, r]) => free(s, q, r) && dist({ q, r }, m) >= 3); if (c.length) { const at = pick(s, c); mkFoe(s, pick(s, ['grub', 'grub', 'thorn', 'snip']), at, { n: 0, spawned: true }); ev.push({ t: 'hatch', q: at[0], r: at[1] }) } }
  if (s.room === 'chase' && s.turn >= 18) { s.lost = true; const f = alive(s).find((g) => g.k === 'mote'); if (f) ev.push({ t: 'blink', q: f.q, r: f.r }); return }
  // 2. move, or declare
  const D = flow(s, m.q, m.r); const acts = s.foes.filter((f) => f.hp > 0).sort((a, b) => dist(a, m) - dist(b, m) || a.id - b.id); for (const f of [...acts]) if (f.fierce) acts.push(f)
  const once = new Set()
  for (const f of acts) {
    if (once.has(f.id) && (f.aim || f.stun || f.rest)) continue; const again = once.has(f.id); once.add(f.id)
    if (f.hp <= 0 || f.k === 'sac') continue; if (f.calm && !again) f.calm--; f.aim = false; if (f.stun) { f.stun--; continue } f.n++
    if (f.k === 'urchin') f.up = f.n % 2 === 0
    const d = dist(f, m), mark = (q, r, o) => { if (!wall(s, q, r)) s.marks.push({ q, r, f: f.id, ...o }) }, ld = lineDir(f, m)
    f.face = dirTo(f, m)
    if (f.k === 'nest') { if (f.n % 3 === 0 && s.foes.filter((g) => g.spawned && g.hp > 0 && g.k !== 'sac').length < 4) for (const [x, y] of DIR) if (free(s, f.q + x, f.r + y)) { s.foes.push({ id: s.nid++, k: 'grub', q: f.q + x, r: f.r + y, hp: 1, max: 1, n: 0, face: 1, spawned: true }); ev.push({ t: 'hatch', q: f.q + x, r: f.r + y }); break } continue }
    if (f.k === 'eye') { eye(s, f, mark); continue }
    if (f.k === 'rival') { rival(s, f, mark, ev); continue }
    if (f.k === 'cyst') { if (f.n % 4 === 0) { for (const [x, y] of DIR) mark(f.q + x, f.r + y); f.aim = true } continue }
    if (f.k === 'worm') { worm(s, f, D, mark, ev); continue }
    if (f.rest) { f.rest--; continue }
    let want = null, T = D // preferred distance, and from where
    if (f.k === 'mote') want = 30
    if (f.k === 'bloat') { if (d === 1) { mark(f.q, f.r); for (const [x, y] of DIR) mark(f.q + x, f.r + y); f.aim = true; continue } want = 1; if (f.n % 2) continue }
    if (f.k === 'snip') { const old = s.thread.slice(0, -2); if (old.length) { let g = null; for (const k of old) { const c = cellOf(k), n = dist(f, { q: c[0], r: c[1] }); if (free(s, ...c) && (!g || n < g.n)) g = { n, c } } if (g) { T = flow(s, ...g.c); want = 0 } } if (want == null) { if (d === 1) { mark(m.q, m.r); f.aim = true; continue } want = 1 } }
    if (f.k === 'tongue') { if (ld >= 0 && d > 1 && d <= 5 && f.n % 2) { let ok = true; for (let i = 1; i < d; i++) if (wall(s, f.q + DIR[ld][0] * i, f.r + DIR[ld][1] * i) || foeAt(s, f.q + DIR[ld][0] * i, f.r + DIR[ld][1] * i)) ok = false; if (ok) { for (let i = 2; i <= 5; i++) { const q = f.q + DIR[ld][0] * i, r = f.r + DIR[ld][1] * i; if (wall(s, q, r)) break; mark(q, r, { lick: true, line: ld }) } f.aim = true; f.face = ld; continue } } if (d === 1) { mark(m.q, m.r); f.aim = true; continue } want = 2 }
    if (['grub', 'urchin', 'shell'].includes(f.k)) { if (d === 1) { mark(m.q, m.r); f.aim = true; continue } want = 1; if (f.k === 'urchin' && f.n % 2) continue }
    if (f.k === 'thorn') { if (d === 2) { mark(m.q, m.r); f.aim = true; continue } want = 2 }
    if (f.k === 'blinker') { if (d <= 3 && f.n % 2) { mark(m.q, m.r); f.aim = true; continue } want = 3 }
    if (f.k === 'weaver') { if (d <= 4 && !m.webbed && f.n % 2) { mark(m.q, m.r, { web: true }); f.aim = true; continue } want = 3 }
    if (f.k === 'eel') { if (ld >= 0) { let ok = true; for (let i = 1; i < d; i++) if (wall(s, f.q + DIR[ld][0] * i, f.r + DIR[ld][1] * i)) ok = false; if (ok) { for (let i = 1; i <= 8; i++) { const q = f.q + DIR[ld][0] * i, r = f.r + DIR[ld][1] * i; if (wall(s, q, r)) break; mark(q, r, { line: ld }) } f.aim = true; f.face = ld; continue } } want = 2 }
    let best = null, bs = Math.abs(T[key(f.q, f.r)] - want) + (line2.includes(f.k) ? 1.5 : 0)
    for (const [x, y] of DIR) { const q = f.q + x, r = f.r + y; if (!free(s, q, r)) continue; const v = Math.abs(T[key(q, r)] - want) + (line2.includes(f.k) && lineDir({ q, r }, m) < 0 ? 1.5 : 0) + (s.marks.some((k) => k.q === q && k.r === r && !k.web) ? 0.6 : 0); if (v < bs) { bs = v; best = [q, r] } }
    if (best) { f.q = best[0]; f.r = best[1]; f.face = dirTo(f, m); tread(s, f, ev) }
  }
}
// The other needle: walks round you laying black thread, and pulls it tight when
// it has you fenced in. You get one move to leave, or to step on the thread.
const BLACK = 14, SNARE = 18
function rival(s, f, mark, ev) {
  const m = s.me, ld = lineDir(f, m), d0 = dist(f, m); if (f.rest) { f.rest--; return }
  if (f.n % 4 === 0 && ld >= 0 && d0 <= 4) { for (let i = 1; i <= 4; i++) { const q = f.q + DIR[ld][0] * i, r = f.r + DIR[ld][1] * i; if (wall(s, q, r)) break; mark(q, r, { line: ld }) } f.aim = true; f.face = ld; return }
  for (let n = f.hp <= f.max / 2 ? 3 : 2; n > 0; n--) {
    let best = null; for (let d = 0; d < 6; d++) {
      const q = f.q + DIR[d][0], r = f.r + DIR[d][1], k = key(q, r); if (!free(s, q, r)) continue
      const th = [...f.black.filter((o) => o !== k), k].slice(-BLACK), pk = pocket(s, th, SNARE), a = { q, r }; const got = pk.includes(key(m.q, m.r)) && DIR.some(([x, y]) => free(s, m.q + x, m.r + y) && !(m.q + x === q && m.r + y === r) && !pk.includes(key(m.q + x, m.r + y))) // never without a way out
      const cross = (f.q - m.q) * (r - m.r) - (f.r - m.r) * (q - m.q); const v = (got ? 60 : 0) - Math.abs(dist(a, m) - 2) * 4 + (Math.sign(cross) === f.spin ? 3 : 0) - (f.black.includes(k) ? 7 : 0) + (s.thread.includes(k) ? 2 : 0); if (!best || v > best.v) best = { v, q, r, th, pk: got ? pk : null }
    }
    if (!best) { f.black = [key(f.q, f.r)]; f.spin *= -1; break }
    f.q = best.q; f.r = best.r; f.black = best.th; f.face = dirTo(f, m); tread(s, f, ev)
    if (best.pk) { for (const k of best.pk) mark(...cellOf(k), { pocket: true }); f.aim = true; ev.push({ t: 'noose', q: f.q, r: f.r }); return }
  }
  if (dist(f, m) === 1) { mark(m.q, m.r); f.aim = true }
}
function eye(s, f, mark) {
  const p = f.n % 4, m = s.me; f.aim = true
  if (p === 0 || p === 1) for (const k of f.hp < f.max / 2 ? [0, 2, 4] : [0, 3]) { const d = rot(Math.floor(f.n / 2) + p, k); for (let i = 1; i <= 4; i++) mark(f.q + DIR[d][0] * i, f.r + DIR[d][1] * i) }
  else if (p === 2) { for (const [q, r] of CELLS) if (dist({ q, r }, f) === (f.hp < f.max / 2 ? 2 : 1)) mark(q, r) }
  else { mark(m.q, m.r); for (const [x, y] of DIR) if (inside(m.q + x, m.r + y)) mark(m.q + x, m.r + y); if (s.foes.filter((g) => g.hp > 0 && g.k !== 'eye').length < 3) { const c = CELLS.filter(([q, r]) => free(s, q, r) && dist({ q, r }, m) >= 3); const at = pick(s, c); s.foes.push({ id: s.nid++, k: pick(s, ['grub', 'thorn', 'weaver']), q: at[0], r: at[1], hp: 1, max: 1, n: 0, face: 1, spawned: true }) } }
}
function worm(s, f, D, mark, ev) {
  const m = s.me, d = dirTo(f, m)
  if (dist(f, m) <= 2 && !f.bit) { for (const k of [0, 1, -1]) mark(f.q + DIR[rot(d, k)][0], f.r + DIR[rot(d, k)][1]); mark(f.q + DIR[d][0] * 2, f.r + DIR[d][1] * 2); f.aim = true; f.face = d; f.bit = 1; return }
  f.bit = 0
  for (let n = 0; n < 2; n++) {
    if (dist(f, m) <= 1) break; let best = null, bs = 99
    for (const [x, y] of DIR) { const q = f.q + x, r = f.r + y; if (!free(s, q, r)) continue; const v = D[key(q, r)]; if (v < bs) { bs = v; best = [q, r] } }
    if (!best) { f.body.reverse(); const t = f.body.shift(); f.body.push([f.q, f.r]); f.q = t[0]; f.r = t[1]; break }
    f.body.unshift([f.q, f.r]); f.body.pop(); f.q = best[0]; f.r = best[1]; tread(s, f, ev)
  }
  f.face = dirTo(f, m); ev.push({ t: 'crawl' })
}
export function graftOffers(s, n) { const pool = GRAFTS.filter((g) => !s.grafts.includes(g.id) && ({ reach: ['spear', 'twin'], crescent: ['scythe'], heavy: ['hammer'], venom: ['fangs', 'bow'], chain: ['hook'], split: ['bow'] }[g.id] || s.me.w).some((w) => s.me.w.includes(w))); const out = []; while (out.length < n && pool.length) out.push(pool.splice(Math.floor(roll(s) * pool.length), 1)[0]); return out }
export function darkOffers(s) { return DARK.filter((g) => !s.grafts.includes(g.id)).sort((a, b) => ((s.seed >>> a.id.length) & 7) - ((s.seed >>> b.id.length) & 7)).slice(0, 2) }
export function mend(s) { s.mended++; s.me.hp = Math.max(1, s.me.hp - 1) }
export function tear(s, id) { s.torn++; if (id) addGraft(s, id) }
export function addGraft(s, id) { s.grafts.push(id); if (id === 'cold') { s.me.max--; s.me.hp = Math.min(s.me.hp, s.me.max) } if (id === 'marrow') { s.me.max += 2; s.me.hp = Math.min(s.me.max, s.me.hp + 2) } }
export function actions(s) { const m = s.me, out = [{ a: 'wait' }]; for (let d = 0; d < 6; d++) out.push({ a: 'step', d }); if (m.focus >= artCost(s)) { const aim = WEAPONS[m.w[m.i]].aim; if (aim === 'dir') for (let d = 0; d < 6; d++) out.push({ a: 'art', d }); else if (aim === 'cell') for (const [q, r] of CELLS) out.push({ a: 'art', q, r }); else out.push({ a: 'art' }) } return out.filter((x) => legal(s, x)) }
