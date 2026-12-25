// Lunge's rules, pure and JSON-only: the preview, the save file and the bot all
// use the same code as the real move. A turn: you act, declared blows land, then
// the organ you are in does what organs do, then every creature moves or declares
// its next blow. The floor has levels 0 to 2: one level is a step, two is a cliff.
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
  shell: { name: 'Shell', hp: 3, cost: 2.4, text: 'Armoured across its front. Get round it, or strike it once to knock the guard aside.' },
  blinker: { name: 'Blinker', hp: 2, cost: 2, text: 'Strikes from up to 3 tiles away, then vanishes to somewhere else.' },
  weaver: { name: 'Weaver', hp: 1, cost: 1.8, text: 'Throws webs. Tearing free takes a whole step.' },
  bloat: { name: 'Bloat', hp: 2, cost: 1.8, text: 'Drifts up to you, then bursts over every tile beside it. Killing it bursts it too.' },
  snip: { name: 'Snip', hp: 1, cost: 1.3, text: 'Hunts your thread, and cuts it wherever it steps on it.' },
  tongue: { name: 'Tongue', hp: 3, cost: 2.2, text: 'Licks down a line and drags you over to it.' },
  cyst: { name: 'Cyst', hp: 3, cost: 2.6, text: 'Moving blows slide off it. Fence it in to crush it, or stand and strike it by hand. Pulses every fourth turn.' },
  flea: { name: 'Flea', hp: 2, cost: 2.1, text: 'Springs up to 4 tiles onto wherever you are standing. Cliffs mean nothing to it.' },
  scab: { name: 'Scab', hp: 2, cost: 1.9, text: 'Grows a cliff out of a tile beside you. Be standing there and you ride up with it.' },
  molar: { name: 'Molar', hp: 4, cost: 2.8, text: 'Slow, with a very wide bite that knocks you back a tile.' },
  sac: { name: 'Sac', hp: 1, text: 'Not alive. Bursts when hit: 2 to everything beside it, and it wounds you.' },
  mote: { name: 'A lost thought', hp: 2, text: 'It runs from you. Corner it before it slips away.' },
  rival: { name: 'The Other Needle', hp: 26, boss: true, text: 'It fences you in with black thread. Step on that thread to cut it.' },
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
  { id: 'plunge', name: 'Dead Weight', text: 'Striking downhill deals 2 more, not 1.' },
  { id: 'goat', name: 'Goat Feet', text: 'You can climb cliffs.' },
  { id: 'fall', name: 'Long Way Down', text: 'Whatever you shove off a ledge takes 2 more.' },
  { id: 'whip', name: 'Whiplash', text: 'Reeling in deals 2 more to everything on the line, and stuns it.', th: 1 },
  { id: 'spool', name: 'Spare Spool', text: 'Reeling in costs no focus, once per chamber.', th: 1 },
  { id: 'root', name: 'Deep Roots', text: 'Gusts, acid and sparks do nothing to you.' },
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

// Every organ keeps time. n: how often it moves; the turn before, you are shown.
export const ORGANS = {
  skin: { name: 'Skin', n: 0, text: 'Low hills. Strike downhill and you hit harder. So do they.' },
  bone: { name: 'Bone', n: 0, text: 'Cliffs two levels high. Nobody walks up one. Everything can be shoved off one.' },
  lung: { name: 'Lung', n: 4, text: 'Every fourth turn a breath shoves everything one tile. Higher ground upwind is shelter.' },
  gut: { name: 'Gut', n: 5, text: 'Every fifth turn the acid rises over the lowest floor. Be up on something.' },
  heart: { name: 'Heart', n: 3, text: 'Every third turn the bright muscle beats: what is up drops, what is down rises.' },
  nerve: { name: 'Nerve', n: 4, text: 'Every fourth turn the nodes spark. Run your thread over one and it shocks everything beside the thread, not you.' },
  dream: { name: 'Dream', n: 5, text: 'Every fifth turn the hills turn a sixth of the way round the room.' },
}
const ZONE_ORGANS = [['skin', 'bone', 'skin'], ['lung', 'gut', 'heart'], ['nerve', 'dream', 'bone', 'heart']]
export const clone = (s) => JSON.parse(JSON.stringify(s))
export function roll(s) { s.seed = (s.seed + 0x6d2b79f5) >>> 0; let t = s.seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const pick = (s, a) => a[Math.floor(roll(s) * a.length)]
const has = (s, g) => s.grafts.includes(g)
export const wall = (s, q, r) => !inside(q, r) || s.walls.includes(key(q, r)) || s.hole.includes(key(q, r))
export const pit = (s, q, r) => s.pits.includes(key(q, r))
export const threadMax = (s) => 9 + (has(s, 'long') ? 4 : 0) - (has(s, 'gut') ? 2 : 0) + (s.mended || 0)
export const foeAt = (s, q, r) => s.foes.find((f) => f.hp > 0 && ((f.q === q && f.r === r) || (f.body && f.body.some((b) => b[0] === q && b[1] === r))))
export const lvl = (s, q, r) => (s.h && s.h[key(q, r)]) || 0
const climb = (s) => (has(s, 'goat') ? 2 : 1)
const steep = (s, h0, q, r) => wall(s, q, r) || lvl(s, q, r) - h0 >= 2 // stops arrows, charges and spears
const free = (s, q, r) => !wall(s, q, r) && !pit(s, q, r) && !foeAt(s, q, r) && !(s.me.q === q && s.me.r === r)
export const artCost = (s) => Math.max(1, 3 - (has(s, 'thrift') ? 1 : 0) - (has(s, 'cold') ? 1 : 0))
export const alive = (s) => s.foes.filter((f) => f.hp > 0)

// Nightmare level n switches on the first n of these.
export const NIGHTS = ['Every chamber holds more of them.', 'Grubs give no focus.', 'Springs heal 2, not 3.', 'Bosses have half again the health.', 'You go in with 5 health.', 'Focus drains away between chambers.', 'One thing in every chamber has 2 more health.', 'Bosses leave you nothing to heal with.']
const nm = (s, n) => (s.night || 0) >= n
export const springHeal = (s) => (has(s, 'crave') ? 0 : nm(s, 3) ? 2 : 3)
export const bossHeal = (s) => (nm(s, 8) ? 0 : 2)
export function newRun(seed, weapons, night = 0) {
  const s = { v: 3, night, seed: seed >>> 0, depth: 0, turn: 0, me: { q: 0, r: 4, hp: 6, max: 6, focus: 0, w: weapons, i: 0 }, grafts: [], walls: [], webs: [], foes: [], marks: [], nid: 1, kills: 0, room: 'fight', thread: [], hole: [], pits: [], flow: {}, h: [], organ: 'skin', nodes: [], mus: [], wind: 0, stitch: [], mended: 0, torn: 0, seen: [], met: [], flags: [], pulls: 0, path: [], lane: -1 }
  if (nm(s, 5)) s.me.hp = s.me.max = 5
  s.map = makeMap(s); return s
}
// Fifteen rows of three, a guardian on every fifth. Each node leads to its
// neighbours in the next row; every row between has something other than a fight.
export function makeMap(s) {
  const map = []
  for (let d = 1; d <= DEPTHS; d++) {
    const z = Math.floor((d - 1) / 5), i = d % 5, organ = () => pick(s, ZONE_ORGANS[z])
    if (!i) { map.push([{ k: 'boss', o: ['skin', 'skin', 'dream'][z], to: [0, 1, 2] }]); continue }
    let ks = i === 1 ? ['fight', d === 1 ? 'fight' : 'elite', 'fight'] : i === 2 ? ['suture', 'chase', 'stranger'] : i === 3 ? ['memory', 'elite', pick(s, ['fight', 'suture', 'chase'])] : ['spring', pick(s, ['elite', 'fight']), pick(s, ['armory', 'stranger'])]
    for (let j = 2; j > 0; j--) { const k = Math.floor(roll(s) * (j + 1)); [ks[j], ks[k]] = [ks[k], ks[j]] }
    map.push(ks.map((k, j) => { const to = d % 5 === 4 ? [0] : [j, ...(j < 2 && (j === 0 || roll(s) < 0.6) ? [j + 1] : []), ...(j > 0 && (j === 2 || roll(s) < 0.6) ? [j - 1] : [])]; return { k, o: organ(), to } }))
  }
  return map
}
export const ways = (s) => { const row = s.depth ? s.map[s.depth - 1] : null; if (s.depth >= DEPTHS) return []; return row ? row[s.lane].to.filter((j) => s.map[s.depth][j]) : [0, 1, 2] }
export function travel(s, lane) { const n = s.map[s.depth][lane]; s.lane = lane; s.path.push(lane); s.taken = false; return enter(s, n.k, n.o) }
const POOL = [['grub', 'thorn'], ['grub', 'thorn', 'weaver', 'snip', 'flea'], ['grub', 'thorn', 'eel', 'urchin', 'bloat', 'flea'], ['grub', 'cyst', 'eel', 'nest', 'shell', 'scab'], null, ['thorn', 'shell', 'urchin', 'weaver', 'snip', 'cyst', 'molar'], ['eel', 'nest', 'blinker', 'grub', 'tongue', 'flea'], ['shell', 'blinker', 'bloat', 'eel', 'tongue', 'scab'], ['urchin', 'eel', 'cyst', 'snip', 'nest', 'molar', 'flea'], null, ['blinker', 'shell', 'tongue', 'thorn', 'bloat', 'flea', 'molar'], ['nest', 'urchin', 'weaver', 'cyst', 'eel', 'scab'], ['shell', 'tongue', 'blinker', 'nest', 'thorn', 'molar', 'flea'], ['eel', 'blinker', 'cyst', 'shell', 'bloat', 'snip', 'molar', 'flea'], null]
// Chamber shapes: which tiles of the big hexagon are simply not there.
const SHAPES = [() => false, () => false, (q, r) => dist({ q, r }, { q: 0, r: 0 }) < 2, (q, r) => Math.abs(r) < 2 && (q + r / 2 < -2.6 || q + r / 2 > 2.6), (q, r) => q === 4 || q === -4 || (q === 3 && r === -3) || (q === -3 && r === 3), (q, r) => Math.abs(q + r / 2) > 3.1, (q, r) => (r === -2 || r === 1) && q + r / 2 < 1 && q + r / 2 > -2.5, (q, r) => r < -1 && Math.abs(q + r / 2) < 0.8 + (-r - 2) * 0.5]
const FAR = (s) => { const D = flow(s, s.me.q, s.me.r, 1); return CELLS.filter(([q, r]) => D[key(q, r)] < 90).sort((a, b) => D[key(...b)] - D[key(...a)]) }
// A cyst must stand where one unbroken arc of thread can close it off.
const ringable = (s, [q, r]) => { const hs = DIR.filter(([x, y]) => !wall(s, q + x, r + y) && !pit(s, q + x, r + y)).map(([x, y]) => lvl(s, q + x, r + y)); if (Math.max(...hs) - Math.min(...hs) > 1 || DIR.some(([x, y]) => s.mus.includes(key(q + x, r + y))) || s.organ === 'dream') return false; const open = DIR.map(([x, y]) => !wall(s, q + x, r + y) && !pit(s, q + x, r + y)); return !DIR.some(([x, y]) => s.flow[key(q + x, r + y)] != null) && open.filter((o, i) => o && !open[(i + 5) % 6]).length <= 1 }
// Shortest walk from a to b, both ends included, that stays off the given tiles.
export function route(s, a, b, not) { const end = key(...b), from = { [key(...a)]: -1 }, Q = [a]; for (const k of not) if (k !== key(...a)) from[k] ??= -2; if (from[end] != null) return null; for (let i = 0; i < Q.length; i++) { const [q, r] = Q[i]; if (key(q, r) === end) { const out = []; for (let k = end; k !== -1; k = from[k]) out.push(k); return out } for (const [x, y] of DIR) { const k = key(q + x, r + y); if (wall(s, q + x, r + y) || pit(s, q + x, r + y) || from[k] != null || lvl(s, q + x, r + y) - lvl(s, q, r) > 1) continue; from[k] = key(q, r); Q.push([q + x, r + y]) } } return null }
const joined = (s) => { const D = flow(s, s.me.q, s.me.r, 1), E = flow(s, s.me.q, s.me.r); return CELLS.every(([q, r]) => wall(s, q, r) || pit(s, q, r) || (D[key(q, r)] < 90 && E[key(q, r)] < 90)) }
// The floor of each organ. Hills slope one level a tile; bone has its slopes cut away.
function terrain(s, room, d) {
  s.h = new Array(W * W).fill(0); s.mus = []; s.nodes = []; s.wind = Math.floor(roll(s) * 6)
  const o = s.organ, m = s.me, calm = room === 'spring' || room === 'armory' || room === 'memory' || room === 'stranger', soft = calm || room === 'suture' || room === 'boss'
  const hill = (n, top) => { for (let i = 0; i < n; i++) { const [q, r] = pick(s, CELLS), t = soft ? 1 : top; for (const [a, b] of CELLS) { const v = t - Math.max(0, dist({ q, r }, { q: a, r: b }) - (roll(s) < 0.35 ? 1 : 0)); if (v > s.h[key(a, b)]) s.h[key(a, b)] = v } } }
  if (d === 1) hill(2, 1); else if (o === 'bone') { hill(3, 2); if (!soft) for (const [q, r] of CELLS) if (lvl(s, q, r) === 1 && roll(s) < 0.45) s.h[key(q, r)] = 0 } else if (o === 'gut') hill(5, 2); else if (o === 'dream') { hill(3, 1); hill(1, 2) } else hill(o === 'heart' ? 2 : 3, o === 'lung' ? 2 : 1)
  if (o === 'heart' && !calm) { const at = pick(s, CELLS.filter(([q, r]) => dist({ q, r }, m) > 2)), up = roll(s) < 0.5; for (const c of [at, [-at[0], -at[1]]]) for (const [q, r] of CELLS) if (dist({ q, r }, { q: c[0], r: c[1] }) <= 1 && dist({ q, r }, m) > 1 && !wall(s, q, r) && !pit(s, q, r) && !s.mus.includes(key(q, r)) && s.mus.length < 11) { s.mus.push(key(q, r)); s.h[key(q, r)] = (c === at) === up ? (soft ? 1 : 2) : 0 } }
  if (o === 'nerve' && !calm) for (let i = 0; i < 40 && s.nodes.length < 4; i++) { const [q, r] = pick(s, CELLS); if (!wall(s, q, r) && !pit(s, q, r) && dist({ q, r }, m) > 1 && s.nodes.every((k) => { const c = cellOf(k); return dist({ q, r }, { q: c[0], r: c[1] }) > 2 })) s.nodes.push(key(q, r)) }
  for (const k of [...s.pits]) s.h[k] = 0
}
const beatOf = (s) => { for (const k of s.mus) s.h[k] = (s.room === 'suture' ? 1 : 2) - Math.min(2, s.h[k]) } // up goes down, down goes up
const spin = (s) => { const h = [...s.h]; for (const [q, r] of CELLS) s.h[key(-r, q + r)] = h[key(q, r)]; for (const k of s.pits) s.h[k] = 0 }
// Would every tile still be reachable, whatever the organ does next?
function sound(s) { if (!joined(s)) return false; const h = [...s.h]; let ok = true; if (s.organ === 'heart') { beatOf(s); ok = joined(s) } if (s.organ === 'dream') for (let i = 0; i < 5 && ok; i++) { spin(s); ok = joined(s) } s.h = h; return ok }
export const pulsed = (s) => ORGANS[s.organ]?.n && s.room !== 'boss' && !s.lesson
// What the organ is about to do, if you act now. The UI draws it, creatures dodge it.
export function omen(s, ahead = 1) { const n = ORGANS[s.organ].n; return !s.cleared && pulsed(s) && (s.turn + ahead) % n === 0 ? s.organ : null }
export const countdown = (s) => (pulsed(s) ? ORGANS[s.organ].n - (s.turn % ORGANS[s.organ].n) : 0)
// Turns until she squeezes, or 0 while that is a long way off. Reads 5 on the turn it has just happened.
export function squeeze(s) { if (s.lesson || s.cleared) return 0; const from = s.room === 'boss' ? 80 : 45, n = from - s.turn; return n > 10 ? 0 : n > 0 ? n : 5 - (-n % 5) }
export const windDir = (s) => (Math.floor(s.turn / 4) % 2 ? rot(s.wind, 3) : s.wind)
const sheltered = (s, q, r, d) => lvl(s, q - DIR[d][0], r - DIR[d][1]) > lvl(s, q, r) || wall(s, q - DIR[d][0], r - DIR[d][1])
export const inHarm = (s, q, r, o) => (o === 'gut' && lvl(s, q, r) === 0 && !wall(s, q, r) && !pit(s, q, r)) || (o === 'nerve' && s.nodes.includes(key(q, r)))
const mkFoe = (s, k, at, o) => { const f = { id: s.nid++, k, q: at[0], r: at[1], hp: FOES[k].hp, max: FOES[k].hp, n: Math.floor(roll(s) * 3), face: 1, ...o }; s.foes.push(f); return f }
export function enter(s, room, organ = 'skin') {
  s.depth++; s.room = room; s.organ = organ; s.spool = has(s, 'spool'); s.turn = 0; s.webs = []; s.marks = []; s.foes = []; s.cleared = false; s.lost = false; s.stitch = []
  const m = s.me; m.q = 0; m.r = 4; m.focus = Math.min(6, Math.max(nm(s, 6) ? 0 : m.focus, has(s, 'breath') ? 2 : 0)); m.webbed = false; m.callus = has(s, 'callus'); m.raw = has(s, 'open'); m.harvest = has(s, 'harvest'); m.last = -1; m.charge = 0; m.swapped = false; m.blur = 0
  s.thread = [key(0, 4)]; const calm = ['spring', 'armory', 'memory', 'stranger'].includes(room), d = s.depth
  for (let tries = 0; ; tries++) {
    const plain = tries > 60; s.pits = []; s.flow = {}; s.walls = []; s.hole = []
    const shape = room === 'boss' || calm || d === 1 || plain ? SHAPES[0] : pick(s, SHAPES); s.hole = CELLS.filter(([q, r]) => shape(q, r) && dist({ q, r }, m) > 1).map((c) => key(...c))
    const ok = (q, r) => !wall(s, q, r) && !pit(s, q, r) && dist({ q, r }, m) >= 2 && !(room === 'boss' && dist({ q, r }, { q: 0, r: 0 }) < 2)
    const n = plain ? 0 : calm || room === 'boss' ? 3 : 2 + Math.floor(roll(s) * 4)
    for (let i = 0; i < n; i++) { const c = pick(s, CELLS); if (ok(...c)) s.walls.push(key(...c)) }
    if (!plain && d > 1 && !calm && roll(s) < 0.55) for (let i = 1 + Math.floor(roll(s) * 3); i > 0; i--) { const c = pick(s, CELLS); if (ok(...c)) s.pits.push(key(...c)) }
    if (!plain && d > 5 && !calm && room !== 'boss' && room !== 'suture' && roll(s) < 0.6) { let [q, r] = pick(s, CELLS); const dd = Math.floor(roll(s) * 6); for (let i = 0; i < 5 && ok(q, r); i++) { s.flow[key(q, r)] = dd; q += DIR[dd][0]; r += DIR[dd][1] } if (Object.keys(s.flow).length < 3) s.flow = {} }
    terrain(s, room, d); if (plain) { s.h.fill(0); s.mus = [] } if (sound(s) || plain) break
  }
  const D = flow(s, 0, 4, 1), spots = CELLS.filter(([q, r]) => D[key(q, r)] < 90 && dist({ q, r }, m) >= 3); const spot = () => spots.splice(Math.floor(roll(s) * spots.length), 1)[0], put = (k, at, o) => mkFoe(s, k, at, o)
  const fill = (b) => { const pool = POOL[(d - 1) % 15] || POOL[13]; while (b >= 1 && spots.length > 6 && s.foes.length < 10) { const o = pool.filter((k) => FOES[k].cost <= b + 0.4 && !(['nest', 'cyst', 'tongue'].includes(k) && s.foes.some((f) => f.k === k))); if (!o.length) break; const k = pick(s, o); b -= FOES[k].cost; if (k !== 'cyst') { put(k, spot()); continue } const i = spots.findIndex((c) => ringable(s, c)); if (i >= 0) put(k, spots.splice(i, 1)[0]) } }
  const budget = 3.4 + d * 1.3 + Math.max(0, d - 3) * 0.5 + (nm(s, 1) ? 1.5 : 0)
  if (room === 'boss') {
    const z = d / 5, kind = (z - 1) % 3, clear = (l) => { const ks = l.map((c) => key(...c)); s.walls = s.walls.filter((k) => !ks.includes(k)); s.pits = s.pits.filter((k) => !ks.includes(k)) }
    if (kind === 2) { const hp = Math.max(18, 23 + z + s.torn * 4 - s.mended * 2); put('eye', [0, 0], { hp, max: hp, n: 0 }); clear([[-3, -1], [3, -3]]); put('grub', [-3, -1]); put('thorn', [3, -3]) }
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
  for (let i = (room === 'elite' ? 1 : 0) + (['fight', 'elite'].includes(room) ? Math.floor(d / 6 + roll(s) * 0.8) : 0); i > 0; i--) { const c = s.foes.filter((f) => !f.fierce && !['nest', 'cyst', 'sac', 'snip'].includes(f.k)); if (c.length) { const f = pick(s, c); f.fierce = true; f.hp++; f.max++ } }
  if (room === 'boss' && nm(s, 4)) for (const f of s.foes) if (FOES[f.k].boss) f.hp = f.max = Math.ceil(f.hp * 1.5)
  if (room !== 'boss' && nm(s, 7) && s.foes[0]) { s.foes[0].hp += 2; s.foes[0].max += 2 }
  if (s.cleared) openExits(s)
  for (const f of s.foes) f.face = dirTo(f, m)
  return s
}
export function openExits(s) { s.cleared = true; s.marks = []; s.webs = []; s.foes = [] }
// Three tiny chambers that teach stepping, reading red, and the thread.
export const LESSONS = [
  { w: ['spear', 'scythe'], text: 'Your step is your strike. The spear stabs what is ahead of you as you move. If something is right beside you, tap it to strike where you stand.', foes: [['grub', 0, -1]] },
  { w: ['scythe', 'hammer'], text: 'Red tiles get hit after your next move. Hold any tile to see what would happen, let go to do it, or slide away.', foes: [['grub', 0, 1], ['thorn', 1, -1]] },
  { w: ['spear', 'twin'], text: 'Higher ground hits harder, both ways. Get up on the hill, then strike down at it.', foes: [['shell', 0, -2]], up: [[0, 1], [0, 0], [1, 0], [-1, 1], [1, -1]] },
  { w: ['spear', 'scythe'], text: 'Moving blows slide off a cyst, and chipping at it by hand is slow. But you trail a thread. Close the gap round the cyst from one end to the other, and the thread pulls tight. Stepping back along it winds it in.', foes: [['cyst', 2, 0]], walls: [[2, -1], [3, -1], [3, 0]] },
]
export function lesson(i) { const l = LESSONS[i], s = newRun(7 + i, l.w); enter(s, 'fight'); s.h = new Array(W * W).fill(0); for (const c of l.up || []) s.h[key(...c)] = 1; s.walls = (l.walls || []).map((c) => key(...c)); s.hole = []; s.pits = []; s.flow = {}; s.foes = []; for (const [k, q, r] of l.foes) mkFoe(s, k, [q, r], { n: 0 }); s.lesson = i + 1; return s }

const dirTo = (a, b) => { let best = 0, bd = 1e9; for (let d = 0; d < 6; d++) { const x = { q: a.q + DIR[d][0], r: a.r + DIR[d][1] }, dx = (x.q - b.q) + (x.r - b.r) / 2, dy = (x.r - b.r) * 0.866, v = dx * dx + dy * dy; if (v < bd) { bd = v; best = d } } return best }
export const lineDir = (a, b) => { const q = b.q - a.q, r = b.r - a.r, n = dist(a, b); if (!n) return -1; return DIR.findIndex(([x, y]) => x * n === q && y * n === r) }
function flow(s, q0, r0, out) { const D = new Array(W * W).fill(99), Q = [[q0, r0]]; D[key(q0, r0)] = 0; for (let i = 0; i < Q.length; i++) { const [q, r] = Q[i]; for (const [x, y] of DIR) { const a = q + x, b = r + y; if (wall(s, a, b) || pit(s, a, b) || D[key(a, b)] < 99) continue; const up = lvl(s, a, b) - lvl(s, q, r); if ((out ? up : -up) > 1) continue; D[key(a, b)] = D[key(q, r)] + 1; Q.push([a, b]) } } return D }

// ---------- damage ----------
function hurt(s, f, n, o, ev) { // o: {from:{q,r}, touch, push}
  if (!f || f.hp <= 0) return
  const m = s.me, w = s.hand
  if (f.k === 'cyst' && s.turn < 40 && w && !o.blunt && !s.arting && !s.jab) { ev.push({ t: 'block', q: f.q, r: f.r }); return }
  if (f.k === 'worm' && o.at && o.at[0] === f.q && o.at[1] === f.r && !f.stun) { ev.push({ t: 'block', q: f.q, r: f.r }); return }
  if (f.k === 'shell' && o.from && !f.stun) { const d = dirTo(f, o.from), k = Math.min(rot(d, -f.face), rot(f.face, -d)); if (k <= 1) { ev.push({ t: 'block', q: f.q, r: f.r }); return } }
  if (f.k === 'urchin' && o.touch && f.up && !f.stun && !has(s, 'silk')) { ev.push({ t: 'spine', q: f.q, r: f.r }); wound(s, f, ev) }
  if (w && o.from) { const at = o.at || [f.q, f.r]; if (lvl(s, o.from.q, o.from.r) > lvl(s, ...at)) { n += has(s, 'plunge') ? 2 : 1; ev.push({ t: 'high', q: at[0], r: at[1] }) } }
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
function wound(s, f, ev, n = 1) {
  const m = s.me; if (m.hp <= 0) return
  if (m.callus) { m.callus = false; ev.push({ t: 'callus', q: m.q, r: m.r }); return }
  n += m.raw ? 1 : 0; m.hp = Math.max(0, m.hp - n); m.raw = false; ev.push({ t: 'wound', q: m.q, r: m.r, n }); if (f && has(s, 'barbs')) hurt(s, f, 2, {}, ev)
}
function push(s, f, d, n, ev) { // shove along d; slamming hurts both
  if (f.hp <= 0 || f.k === 'worm' || f.k === 'eye') { if (f.hp > 0 && f.k === 'worm') daze(f); return }
  if (daze(f)) s.marks = s.marks.filter((k) => k.f !== f.id); f.aim = false
  const q0 = f.q, r0 = f.r
  for (let i = 0; i < n; i++) {
    const q = f.q + DIR[d][0], r = f.r + DIR[d][1]
    const up = lvl(s, q, r) - lvl(s, f.q, f.r)
    if (free(s, q, r) && up <= 0) { f.q = q; f.r = r; if (up < 0) { ev.push({ t: 'push', id: f.id }, { t: 'drop', q, r }); hurt(s, f, -up + (has(s, 'fall') ? 2 : 0), { blunt: true }, ev); if (f.hp <= 0) return } continue }
    if (pit(s, q, r) && f.k !== 'rival') { ev.push({ t: 'push', id: f.id }); f.q = q; f.r = r; ev.push({ t: 'fall', q, r }); kill(s, f, ev); return }
    const o = up <= 0 && foeAt(s, q, r), dm = 2 + (has(s, 'crash') ? 1 : 0); ev.push({ t: 'slam', q: f.q, r: f.r }); hurt(s, f, dm, { blunt: true }, ev); if (o) { hurt(s, o, dm, { at: [q, r], blunt: true }, ev); if (has(s, 'crash')) o.stun = 1 } break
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
  seam(s, line, ev)
  for (const [l, dm, where] of [[caught, n, cells], [under, 1, line]]) for (const f of l) { const at = spotIn(f, where); if (!at) continue; hurt(s, f, dm, { at, pull: true, blunt: true }, ev); if (f.hp > 0 && where === cells && daze(f)) { s.marks = s.marks.filter((o) => o.f !== f.id); f.aim = false } }
  s.hand = w
}
// Pulled tight, the flesh puckers: the seam stands one level prouder than it did.
function seam(s, tiles, ev) { const up = []; for (const k of tiles) { const was = s.h[k] || 0; if (was > 1 || s.pits.includes(k) || s.mus.includes(k)) continue; s.h[k] = was + 1; if (was && !sound(s)) s.h[k] = was; else up.push(k) } if (up.length) ev.push({ t: 'seam', cells: up }) }
const line = (a, b) => { const n = dist(a, b), out = []; for (let i = 1; i <= n; i++) { const t = i / n, q = a.q + (b.q - a.q) * t + 1e-6, r = a.r + (b.r - a.r) * t + 2e-6; let x = Math.round(q), y = Math.round(r); const z = Math.round(-q - r), dx = Math.abs(x - q), dy = Math.abs(y - r), dz = Math.abs(z + q + r); if (dx > dy && dx > dz) x = -y - z; else if (dy > dz) y = -x - z; out.push([x, y]) } return out }
// Something has walked onto a tile that may have your thread on it.
function tread(s, f, ev) {
  const i = s.thread.indexOf(key(f.q, f.r)); if (i < 0 || f.hp <= 0) return
  if (f.k === 'snip' || f.k === 'rival') { s.thread = s.thread.slice(i + 1); ev.push({ t: 'snip', q: f.q, r: f.r }) }
  if (has(s, 'barbed')) hurt(s, f, 1, { blunt: true }, ev)
}
function drift(s, ev) {
  const m = s.me, to = (o) => { const d = s.flow[key(o.q, o.r)]; return d == null ? null : [o.q + DIR[d][0], o.r + DIR[d][1]] }
  const c = to(m); if (c && free(s, ...c) && lvl(s, ...c) - lvl(s, m.q, m.r) < 2) { ev.push({ t: 'drift', q: m.q, r: m.r }); m.q = c[0]; m.r = c[1]; lay(s, m.q, m.r, ev) }
  for (const f of [...s.foes]) { if (f.hp <= 0 || f.body || f.k === 'eye') continue; const t = to(f); if (!t) continue; if (free(s, ...t) && lvl(s, ...t) - lvl(s, f.q, f.r) < 2) { f.q = t[0]; f.r = t[1]; tread(s, f, ev) } else if (pit(s, ...t) && f.k !== 'rival') { f.q = t[0]; f.r = t[1]; ev.push({ t: 'fall', q: f.q, r: f.r }); kill(s, f, ev) } }
}
// The organ moves. Everything here was shown a turn ahead.
function pulse(s, o, ev) {
  const m = s.me, safe = has(s, 'root'), heavy = (f) => f.body || ['eye', 'nest', 'cyst', 'rival'].includes(f.k)
  if (o === 'lung') {
    const d = rot(windDir({ ...s, turn: s.turn - 1 }), 0), [x, y] = DIR[d]; ev.push({ t: 'gust', d }); const down = (a) => a.q * x + a.r * y + (a.q * y + a.r * x) / 2
    for (const a of [...alive(s).filter((f) => !heavy(f)), ...(safe ? [] : [m])].sort((p, q) => down(q) - down(p))) {
      if (a.hp <= 0 || sheltered(s, a.q, a.r, d)) continue; const q = a.q + x, r = a.r + y
      if (free(s, q, r) && lvl(s, q, r) - lvl(s, a.q, a.r) < 2) { if (a === m) { ev.push({ t: 'drift', q: m.q, r: m.r }); m.q = q; m.r = r; lay(s, q, r, ev) } else { a.q = q; a.r = r; ev.push({ t: 'push', id: a.id }); tread(s, a, ev) } }
      else if (pit(s, q, r)) { if (a === m) wound(s, null, ev); else { a.q = q; a.r = r; ev.push({ t: 'fall', q, r }); kill(s, a, ev) } }
    }
  }
  if (o === 'gut') { ev.push({ t: 'acid' }); for (const f of alive(s)) if (inHarm(s, f.q, f.r, o)) hurt(s, f, 1, { blunt: true }, ev); if (!safe && inHarm(s, m.q, m.r, o)) wound(s, null, ev) }
  if (o === 'heart') { beatOf(s); ev.push({ t: 'thump' }) }
  if (o === 'dream') { spin(s); ev.push({ t: 'turnhills' }) }
  if (o === 'nerve') {
    ev.push({ t: 'spark', cells: [...s.nodes] }); const live = s.thread.length > 1 && s.nodes.some((k) => s.thread.includes(k)), near = live ? alive(s).filter((f) => s.thread.some((k) => { const c = cellOf(k); return [[f.q, f.r], ...(f.body || [])].some((b) => dist({ q: b[0], r: b[1] }, { q: c[0], r: c[1] }) <= 1) })) : []
    if (live) { ev.push({ t: 'live', line: [...s.thread] }); s.thread = [key(m.q, m.r)] } for (const f of alive(s)) if (near.includes(f) || inHarm(s, f.q, f.r, o)) { hurt(s, f, near.includes(f) ? 2 : 1, { blunt: true }, ev); if (f.hp > 0) daze(f) } if (!safe && !live && inHarm(s, m.q, m.r, o)) wound(s, null, ev)
  }
}
// What a step from A to B does with the weapon in hand.
function strike(s, A, B, d, w, bonus, ev) {
  const at = (o, dd, n = 1) => [o.q + DIR[dd][0] * n, o.r + DIR[dd][1] * n]
  const hit = (c, n, touch = true, from = B) => { const f = foeAt(s, ...c); if (f) { hurt(s, f, n + bonus, { from, touch, at: c }, ev); return f } }
  const back = rot(d, 3), reach = has(s, 'reach') ? 1 : 0; ev.push({ t: 'swing', w, d, q: B.q, r: B.r, aq: A.q, ar: A.r })
  if (w === 'spear') for (let i = 1; i <= 2 + reach; i++) { const c = at(B, d, i); if (i > 1 ? steep(s, lvl(s, B.q, B.r), ...c) : wall(s, ...c)) break; hit(c, 1) }
  if (w === 'scythe') { hit(at(B, rot(d, 1)), 1); hit(at(B, rot(d, -1)), 1); if (has(s, 'crescent')) hit(at(B, d), 1) }
  if (w === 'hammer') { const f = foeAt(s, ...at(B, d)); if (f) { if (has(s, 'heavy') || bonus) hurt(s, f, bonus + (has(s, 'heavy') ? 1 : 0), { at: at(B, d) }, ev); push(s, f, d, has(s, 'heavy') ? 2 : 1, ev) } }
  if (w === 'fangs') for (const k of [1, -1]) { const f = hit(at(A, rot(d, k)), 2, true, A); if (f && has(s, 'venom')) f.venom = 1 }
  if (w === 'hook') for (let i = 1; i <= (has(s, 'chain') ? 5 : 3); i++) { const c = at(A, back, i); if (steep(s, lvl(s, A.q, A.r), ...c)) break; const f = foeAt(s, ...c); if (f) { hurt(s, f, 1 + bonus, { from: A, touch: false, at: c }, ev); if (f.hp > 0 && f.k !== 'worm' && f.k !== 'eye') { if (free(s, A.q, A.r)) { f.q = A.q; f.r = A.r; ev.push({ t: 'push', id: f.id }) } if (f.k !== 'rival') s.marks = s.marks.filter((k) => k.f !== f.id); f.aim = false; if (has(s, 'chain')) daze(f) } break } }
  if (w === 'bow') { const split = has(s, 'split'); for (let i = split ? 1 : 2, j = 1; j <= 6; j++) { const c = at(B, d, j); if (steep(s, lvl(s, B.q, B.r), ...c)) break; const f = foeAt(s, ...c); if (!f) continue; if (j < i) break; hurt(s, f, 1 + bonus, { from: B, touch: false, at: c }, ev); if (has(s, 'venom')) f.venom = 1; ev.push({ t: 'arrow', q: B.q, r: B.r, q2: c[0], r2: c[1] }); if (!split) break } }
  if (w === 'twin') for (const [o, dd] of [[B, d], [A, back]]) for (let i = 1; i <= 1 + reach; i++) { const c = at(o, dd, i); if (wall(s, ...c)) break; hit(c, 1) }
}
// Striking what is right in front of you, without moving. Weaker than stepping well, but it always works.
function jab(s, d, ev) {
  const m = s.me, w = m.w[m.i], c = [m.q + DIR[d][0], m.r + DIR[d][1]], f = foeAt(s, ...c), guard = f.k === 'shell' && !f.stun, bonus = (m.charge && has(s, 'patience') ? 2 : 0) + (m.swapped && has(s, 'quick') ? 1 : 0)
  if (w === 'spear' || w === 'twin') strike(s, m, m, d, w, bonus, ev)
  else { ev.push({ t: 'swing', w, d, q: m.q, r: m.r, aq: m.q, ar: m.r }); hurt(s, f, 1 + bonus, { from: { q: m.q, r: m.r }, touch: w !== 'bow', at: c }, ev); if (w === 'hammer') push(s, f, d, 1, ev) }
  if (guard && f.hp > 0) { f.stun = 2; s.marks = s.marks.filter((k) => k.f !== f.id); f.aim = false }
}
// Actions: {a:'hit',d} {a:'step',d} {a:'wait'} {a:'swap'} {a:'art', d|q,r}. Returns events, or null if not allowed.
export function legal(s, x) {
  const m = s.me; if (m.hp <= 0) return false
  if (x.a === 'swap') return m.w.length > 1
  if (x.a === 'wait') return true
  if (x.a === 'reel') return !s.cleared && s.thread.length > 2 && (m.focus > 0 || s.spool) && free(s, ...cellOf(s.thread[0]))
  if (x.a === 'hit') return !s.cleared && !!foeAt(s, m.q + DIR[x.d][0], m.r + DIR[x.d][1]) && !steep(s, lvl(s, m.q, m.r), m.q + DIR[x.d][0], m.r + DIR[x.d][1])
  if (x.a === 'step') return free(s, m.q + DIR[x.d][0], m.r + DIR[x.d][1]) && lvl(s, m.q + DIR[x.d][0], m.r + DIR[x.d][1]) - lvl(s, m.q, m.r) <= climb(s)
  if (x.a !== 'art' || m.focus < artCost(s) || s.cleared) return false
  const w = m.w[m.i]
  if (w === 'spear') return !wall(s, m.q + DIR[x.d][0], m.r + DIR[x.d][1]) && lanceEnd(s, x.d) > 0
  if (w === 'hook') return grappleHit(s, x.d) != null
  if (w === 'fangs') return dist(m, x) >= 1 && dist(m, x) <= 3 && free(s, x.q, x.r)
  return true
}
function lanceEnd(s, d) { const m = s.me; let e = 0; for (let i = 1; i <= 3; i++) { const q = m.q + DIR[d][0] * i, r = m.r + DIR[d][1] * i; if (steep(s, lvl(s, m.q, m.r), q, r)) break; if (free(s, q, r)) e = i } return e }
function grappleHit(s, d) { const m = s.me; for (let i = 1; i <= 8; i++) { const q = m.q + DIR[d][0] * i, r = m.r + DIR[d][1] * i; if (steep(s, lvl(s, m.q, m.r), q, r)) return i > 1 && !pit(s, q - DIR[d][0], r - DIR[d][1]) ? { n: i - 1 } : null; const f = foeAt(s, q, r); if (f) return pit(s, q - DIR[d][0], r - DIR[d][1]) ? null : { n: i - 1, f, at: [q, r] } } return null }
export function act(s, x) {
  if (!legal(s, x)) return null
  const m = s.me, ev = []; s.turnKills = 0; s.hand = m.w[m.i]
  if (x.a === 'swap') { m.i = (m.i + 1) % m.w.length; m.swapped = true; s.hand = null; ev.push({ t: 'swap' }); return ev }
  const A = { q: m.q, r: m.r }; let quick = false
  if (x.a === 'wait') { m.charge = 1; m.last = -1; ev.push({ t: 'wait' }) }
  else if (x.a === 'hit') { s.jab = true; jab(s, x.d, ev); s.jab = false; m.last = -1; m.charge = 0; m.swapped = false }
  else if (x.a === 'step') {
    m.q += DIR[x.d][0]; m.r += DIR[x.d][1]; ev.push({ t: 'step', q: A.q, r: A.r })
    if (m.webbed && !has(s, 'silk')) { m.webbed = false; m.last = -1; ev.push({ t: 'tear', q: A.q, r: A.r }) }
    else if (!s.cleared) { const bonus = (m.charge && has(s, 'patience') ? 2 : 0) + (m.swapped && has(s, 'quick') ? 1 : 0) + (m.last === x.d && has(s, 'moment') ? 1 : 0); strike(s, A, m, x.d, m.w[m.i], bonus, ev); m.last = x.d }
    lay(s, m.q, m.r, ev); m.charge = 0; m.swapped = false; if (m.blur > 0) { m.blur--; quick = true }
  } else if (x.a === 'reel') {
    if (s.spool) s.spool = false; else m.focus--; s.hand = null; m.last = -1; m.webbed = false; const l = [...s.thread], to = cellOf(l[0]); ev.push({ t: 'reel', q: A.q, r: A.r, line: l })
    for (const f of alive(s)) { const at = [[f.q, f.r], ...(f.body || [])].find((c) => l.includes(key(...c))); if (!at) continue; hurt(s, f, 1 + (has(s, 'whip') ? 2 : 0), { at, blunt: true }, ev); if (f.hp > 0 && has(s, 'whip') && daze(f)) { s.marks = s.marks.filter((o) => o.f !== f.id); f.aim = false } }
    m.q = to[0]; m.r = to[1]; s.thread = [l[0]]
  } else {
    s.arting = true; m.focus -= artCost(s); const w = m.w[m.i]; ev.push({ t: 'art', w, q: m.q, r: m.r }); m.last = -1
    if (w === 'spear') { const e = lanceEnd(s, x.d); for (let i = 1; i <= 3; i++) { const c = [A.q + DIR[x.d][0] * i, A.r + DIR[x.d][1] * i]; if (steep(s, lvl(s, A.q, A.r), ...c)) break; const f = foeAt(s, ...c); if (f) hurt(s, f, 2, { at: c }, ev) } m.q += DIR[x.d][0] * e; m.r += DIR[x.d][1] * e; ev.push({ t: 'dash', q: A.q, r: A.r }) }
    if (w === 'scythe') for (const [q, r] of DIR) { const c = [m.q + q, m.r + r], f = foeAt(s, ...c); if (f) hurt(s, f, 2, { at: c }, ev) }
    if (w === 'hammer') { const l = alive(s).filter((f) => dist(f, m) <= 2).sort((a, b) => dist(b, m) - dist(a, m)); for (const f of l) push(s, f, dirTo(m, f), 1, ev) }
    if (w === 'fangs') { m.q = x.q; m.r = x.r; ev.push({ t: 'dash', q: A.q, r: A.r }); for (const [q, r] of DIR) { const c = [m.q + q, m.r + r], f = foeAt(s, ...c); if (f) hurt(s, f, 2, { at: c }, ev) } }
    if (w === 'hook') { const g = grappleHit(s, x.d); m.q += DIR[x.d][0] * g.n; m.r += DIR[x.d][1] * g.n; ev.push({ t: 'dash', q: A.q, r: A.r }); if (g.f) hurt(s, g.f, 3, { at: g.at }, ev) }
    if (w === 'bow') for (let d = 0; d < 6; d++) for (let i = 1; i <= 8; i++) { const c = [m.q + DIR[d][0] * i, m.r + DIR[d][1] * i]; if (steep(s, lvl(s, m.q, m.r), ...c)) break; const f = foeAt(s, ...c); if (f) { hurt(s, f, 2, { from: m, at: c }, ev); ev.push({ t: 'arrow', q: m.q, r: m.r, q2: c[0], r2: c[1] }); if (!has(s, 'split')) break } }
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
// The page asks for stills between the stages of a turn, so it can show who did what when.
export const film = { on: false }
const still = (s, ev, k) => { if (film.on) ev.push({ t: 'still', k, q: null, me: { q: s.me.q, r: s.me.r }, h: [...s.h], thread: [...s.thread], foes: s.foes.map((f) => ({ id: f.id, k: f.k, q: f.q, r: f.r, hp: f.hp, max: f.max, face: f.face, stun: f.stun, up: f.up, body: f.body && f.body.map((b) => [...b]), black: f.black && [...f.black], fierce: f.fierce })) }) }
const line2 = ['eel', 'tongue']
function foesAct(s, ev) {
  const m = s.me; still(s, ev, 'me'); s.turn++; m.webbed = s.webs.includes(key(m.q, m.r)); if (m.webbed) s.webs = s.webs.filter((k) => k !== key(m.q, m.r))
  drift(s, ev)
  // 1. blows declared last turn
  const marks = s.marks; s.marks = []; const byFoe = new Map(); for (const k of marks) { if (!byFoe.has(k.f)) byFoe.set(k.f, []); byFoe.get(k.f).push(k) }
  for (const [id, ms] of byFoe) {
    const f = s.foes.find((g) => g.id === id); if (!f || f.hp <= 0 || f.stun) continue
    let struck = false
    for (const k of ms) {
      ev.push({ t: 'blow', q: k.q, r: k.r, k: f.k, web: k.web })
      if (k.grow) { const at = key(k.q, k.r), was = s.h[at] || 0; if (!wall(s, k.q, k.r) && !pit(s, k.q, k.r) && !s.mus.includes(at)) { s.h[at] = 2; if (!sound(s)) s.h[at] = Math.min(2, was + 1); if (!sound(s)) s.h[at] = was; else ev.push({ t: 'seam', cells: [at] }) } continue }
      if (k.web) { if (m.q === k.q && m.r === k.r) m.webbed = !has(s, 'silk'); else if (!wall(s, k.q, k.r)) s.webs.push(key(k.q, k.r)); continue }
      if (k.lick) { if (m.q === k.q && m.r === k.r) { const d = k.line, c = [f.q + DIR[d][0], f.r + DIR[d][1]]; if (free(s, ...c)) { ev.push({ t: 'lick', id: f.id, q: m.q, r: m.r }); const from = { q: m.q, r: m.r }; m.q = c[0]; m.r = c[1]; for (const c2 of line(from, m)) if (!wall(s, ...c2)) lay(s, ...c2, ev); break } } continue }
      if (m.q === k.q && m.r === k.r && !struck) {
        struck = true; wound(s, f, ev, k.pocket || f.k === 'eye' ? 1 : lvl(s, f.q, f.r) > lvl(s, m.q, m.r) ? 2 : 1)
        if (k.knock != null && m.hp > 0) { const c = [m.q + DIR[k.knock][0], m.r + DIR[k.knock][1]]; if (free(s, ...c) && lvl(s, ...c) - lvl(s, m.q, m.r) < 1) { ev.push({ t: 'drift', q: m.q, r: m.r }); m.q = c[0]; m.r = c[1]; lay(s, ...c, ev); break } }
      }
      const g = foeAt(s, k.q, k.r); if (g && g !== f) hurt(s, g, 1, { at: [k.q, k.r] }, ev)
    }
    if (f.k === 'bloat' && f.hp > 0) { f.hp = 0; ev.push({ t: 'die', q: f.q, r: f.r, k: f.k }, { t: 'burst', q: f.q, r: f.r }); continue }
    if (f.k === 'rival' && ms[0].pocket) { f.black = [key(f.q, f.r)]; continue }
    if ((f.k === 'eel' || f.k === 'rival') && f.hp > 0) { let e = null; for (const k of ms) if (free(s, k.q, k.r)) e = k; if (e) { ev.push({ t: 'charge', id: f.id, q: f.q, r: f.r }); const from = { q: f.q, r: f.r }; f.q = e.q; f.r = e.r; if (f.k === 'rival') for (const c of line(from, f)) f.black.push(key(...c)); tread(s, f, ev) } }
    if (f.k === 'blinker' && f.hp > 0) { const c = CELLS.filter(([q, r]) => free(s, q, r) && dist({ q, r }, m) >= 2 && dist({ q, r }, m) <= 4); if (c.length) { ev.push({ t: 'blink', q: f.q, r: f.r }); const p = pick(s, c); f.q = p[0]; f.r = p[1] } }
    if (f.k === 'flea' && f.hp > 0) { const to = ms[0], c = [[to.q, to.r], ...DIR.map(([x, y]) => [to.q + x, to.r + y])].find((o) => free(s, ...o)); if (c) { ev.push({ t: 'charge', id: f.id, q: f.q, r: f.r }); f.q = c[0]; f.r = c[1]; tread(s, f, ev) } }
    f.rest = ['eel', 'flea', 'molar'].includes(f.k) ? 1 : 0
  }
  for (const f of s.foes) if (f.venom && f.hp > 0) { f.venom = 0; hurt(s, f, 1, {}, ev) }
  still(s, ev, 'blows'); if (m.hp <= 0) return
  if (pulsed(s) && s.turn % ORGANS[s.organ].n === 0) { pulse(s, s.organ, ev); still(s, ev, 'pulse'); if (m.hp <= 0) return }
  if (has(s, 'rush') && s.turnKills >= 2) { ev.push({ t: 'awe' }); return }
  // Nobody gets to dance on the spot for ever: past a point she simply closes her fist.
  if (squeeze(s) === 5) { ev.push({ t: 'squeeze' }); wound(s, null, ev); if (m.hp <= 0) return }
  // Dawdle and the giant notices: grubs worth nothing start to seep in.
  if (s.turn >= 28 && s.turn % 4 === 0) { const c = CELLS.filter(([q, r]) => free(s, q, r) && dist({ q, r }, m) >= 2 && dist({ q, r }, m) <= 3); if (c.length) { const at = pick(s, c); s.foes.push({ id: s.nid++, k: 'grub', q: at[0], r: at[1], hp: 1, max: 1, n: 0, face: 1, spawned: true }); ev.push({ t: 'hatch', q: at[0], r: at[1], stir: true }) } }
  if (s.room === 'suture' && s.turn % 3 === 0 && alive(s).length < 7) { const c = CELLS.filter(([q, r]) => free(s, q, r) && dist({ q, r }, m) >= 3); if (c.length) { const at = pick(s, c); mkFoe(s, pick(s, ['grub', 'grub', 'thorn', 'snip']), at, { n: 0, spawned: true }); ev.push({ t: 'hatch', q: at[0], r: at[1] }) } }
  if (s.room === 'chase' && s.turn >= 18) { s.lost = true; const f = alive(s).find((g) => g.k === 'mote'); if (f) ev.push({ t: 'blink', q: f.q, r: f.r }); return }
  // 2. move, or declare
  const D = flow(s, m.q, m.r); const acts = s.foes.filter((f) => f.hp > 0).sort((a, b) => dist(a, m) - dist(b, m) || a.id - b.id); for (const f of [...acts]) if (f.fierce) acts.push(f)
  const once = new Set(), next = omen(s), gale = next === 'lung' ? windDir(s) : -1
  // A pack does not all bite the same tile: once somebody has you covered, the rest
  // cover your best way out. Deeper in, every bite covers one, and past depth 5
  // nobody promises to leave you a gap.
  const open = () => [...DIR.map(([x, y]) => [m.q + x, m.r + y]).filter(([q, r]) => free(s, q, r) && lvl(s, q, r) - lvl(s, m.q, m.r) <= climb(s)), [m.q, m.r]]
  const hot = (q, r) => s.marks.some((k) => k.q === q && k.r === r && !k.web && !k.grow), exits = () => open().filter((c) => !hot(...c))
  const bite = (f, near, far, o) => {
    const put = ([q, r]) => s.marks.push({ q, r, f: f.id, ...o }), spare = s.lesson || s.depth < 2 ? 9 : s.depth < 6 ? 1 : 0; let n = s.lesson || s.depth < 2 ? 0 : s.depth < 6 ? 0 : s.depth < 11 ? 1 : 2, first = null
    if (!hot(m.q, m.r) || spare > 8) { put([m.q, m.r]); first = m } else n++
    for (; n > 0; n--) {
      const left = exits(); if (left.length <= spare) break
      const c = left.filter(([q, r]) => { const z = dist(f, { q, r }); return z >= near && z <= far }).map((e) => ({ e, v: lvl(s, ...e) * 2 - alive(s).filter((g) => dist(g, { q: e[0], r: e[1] }) === 1).length })).sort((a, b) => b.v - a.v || key(...a.e) - key(...b.e))
      if (!c.length) break; put(c[0].e); first ||= { q: c[0].e[0], r: c[0].e[1] }; f.cut = true
    }
    if (!first) put([m.q, m.r]); f.aim = true; f.face = dirTo(f, first || m)
  }
  for (const f of acts) {
    if (once.has(f.id) && (f.aim || f.stun || f.rest)) continue; const again = once.has(f.id); once.add(f.id)
    if (f.hp <= 0 || f.k === 'sac') continue; if (f.calm && !again) f.calm--; f.aim = f.cut = false; if (f.stun) { f.stun--; continue } f.n++
    if (f.k === 'urchin') f.up = f.n % 2 === 0
    const d = dist(f, m), mark = (q, r, o) => { if (!wall(s, q, r)) s.marks.push({ q, r, f: f.id, ...o }) }, ld = lineDir(f, m)
    f.face = dirTo(f, m)
    if (f.k === 'nest') { if (f.n % 3 === 0 && s.foes.filter((g) => g.spawned && g.hp > 0 && g.k !== 'sac').length < 4) for (const [x, y] of DIR) if (free(s, f.q + x, f.r + y)) { s.foes.push({ id: s.nid++, k: 'grub', q: f.q + x, r: f.r + y, hp: 1, max: 1, n: 0, face: 1, spawned: true }); ev.push({ t: 'hatch', q: f.q + x, r: f.r + y }); break } continue }
    if (f.k === 'eye') { eye(s, f, mark); continue }
    if (f.k === 'rival') { rival(s, f, mark, ev, bite); continue }
    if (f.k === 'cyst') { if (f.n % 4 === 0) { for (const [x, y] of DIR) mark(f.q + x, f.r + y); f.aim = true } continue }
    if (f.k === 'worm') { worm(s, f, D, mark, ev); continue }
    if (f.rest) { f.rest--; continue }
    let want = null, T = D // preferred distance, and from where
    if (f.k === 'mote') want = 30
    if (f.k === 'bloat') { if (d === 1) { mark(f.q, f.r); for (const [x, y] of DIR) mark(f.q + x, f.r + y); f.aim = true; continue } want = 1; if (f.n % 2) continue }
    if (f.k === 'snip') { const old = s.thread.slice(0, -2); if (old.length) { let g = null; for (const k of old) { const c = cellOf(k), n = dist(f, { q: c[0], r: c[1] }); if (free(s, ...c) && (!g || n < g.n)) g = { n, c } } if (g) { T = flow(s, ...g.c); want = 0 } } if (want == null) { if (d === 1) { bite(f, 1, 1); continue } want = 1 } }
    if (f.k === 'tongue') { if (ld >= 0 && d > 1 && d <= 5 && f.n % 2) { let ok = true; for (let i = 1; i < d; i++) if (steep(s, lvl(s, f.q, f.r), f.q + DIR[ld][0] * i, f.r + DIR[ld][1] * i) || foeAt(s, f.q + DIR[ld][0] * i, f.r + DIR[ld][1] * i)) ok = false; if (ok) { for (let i = 2; i <= 5; i++) { const q = f.q + DIR[ld][0] * i, r = f.r + DIR[ld][1] * i; if (wall(s, q, r)) break; mark(q, r, { lick: true, line: ld }) } f.aim = true; f.face = ld; continue } } if (d === 1) { bite(f, 1, 1); continue } want = 2 }
    if (['grub', 'urchin', 'shell'].includes(f.k)) { if (d === 1) { bite(f, 1, 1); continue } want = 1; if (f.k === 'urchin' && f.n % 2) continue }
    if (f.k === 'molar') { if (d === 1) { const k = dirTo(f, m); for (const t of [k, rot(k, 1), rot(k, -1)]) mark(f.q + DIR[t][0], f.r + DIR[t][1], { knock: t }); f.aim = true; f.face = k; continue } want = 1; if (f.n % 2) continue }
    if (f.k === 'flea') { if (d >= 2 && d <= 4) { bite(f, 2, 4); continue } want = 3 }
    if (f.k === 'scab') { if (f.n % 2 && d <= 5) { const c = exits().filter(([q, r]) => !(q === m.q && r === m.r) && lvl(s, q, r) < 2 && !s.mus.includes(key(q, r)) && !foeAt(s, q, r)); if (c.length) { const g = pick(s, c); mark(g[0], g[1], { grow: true }); f.aim = true; continue } } want = 3 }
    if (f.k === 'thorn') { if (d === 2) { bite(f, 2, 2); continue } want = 2 }
    if (f.k === 'blinker') { if (d <= 3 && f.n % 2) { bite(f, 1, 3); continue } want = 3 }
    if (f.k === 'weaver') { if (d <= 4 && !m.webbed && f.n % 2) { mark(m.q, m.r, { web: true }); f.aim = true; continue } want = 3 }
    if (f.k === 'eel') { if (ld >= 0) { let ok = true; for (let i = 1; i < d; i++) if (steep(s, lvl(s, f.q, f.r), f.q + DIR[ld][0] * i, f.r + DIR[ld][1] * i)) ok = false; if (ok) { for (let i = 1; i <= 8; i++) { const q = f.q + DIR[ld][0] * i, r = f.r + DIR[ld][1] * i; if (steep(s, lvl(s, f.q, f.r), q, r)) break; mark(q, r, { line: ld }) } f.aim = true; f.face = ld; continue } } want = 2 }
    // Where to stand: the right distance, then out of harm, up high, spread out, and not half inside your noose.
    const wise = s.depth > 3 && f.k !== 'grub', ranged = ['thorn', 'blinker', 'weaver', 'eel', 'tongue', 'flea', 'scab'].includes(f.k)
    const rate = (q, r) => {
      let v = Math.abs(T[key(q, r)] - want) + (line2.includes(f.k) && lineDir({ q, r }, m) < 0 ? 1.5 : 0) + (s.marks.some((k) => k.q === q && k.r === r && !k.web) ? 0.6 : 0) - lvl(s, q, r) * (ranged ? 0.45 : 0.25)
      if (next && inHarm(s, q, r, next)) v += 1.8; if (gale >= 0 && !sheltered(s, q, r, gale) && pit(s, q + DIR[gale][0], r + DIR[gale][1])) v += 4
      if (f.k !== 'mote') v += 0.2 * s.foes.filter((g) => g !== f && g.hp > 0 && dist(g, { q, r }) === 1).length
      if (wise && DIR.filter(([x, y]) => wall(s, q + x, r + y) || pit(s, q + x, r + y) || s.thread.includes(key(q + x, r + y))).length > 3) v += 1.1
      return v
    }
    let best = null, bs = rate(f.q, f.r)
    for (const [x, y] of DIR) { const q = f.q + x, r = f.r + y; if (!free(s, q, r) || lvl(s, q, r) - lvl(s, f.q, f.r) > 1) continue; const v = rate(q, r); if (v < bs) { bs = v; best = [q, r] } }
    if (best) { f.q = best[0]; f.r = best[1]; f.face = dirTo(f, m); tread(s, f, ev) }
  }
}
// The other needle: walks round you laying black thread, and pulls it tight when
// it has you fenced in. You get one move to leave, or to step on the thread.
const BLACK = 14, SNARE = 18
function rival(s, f, mark, ev, bite) {
  const m = s.me, ld = lineDir(f, m), d0 = dist(f, m); if (f.rest) { f.rest--; return }
  if (f.n % 3 === 0 && ld >= 0 && d0 <= 4) { for (let i = 1; i <= 4; i++) { const q = f.q + DIR[ld][0] * i, r = f.r + DIR[ld][1] * i; if (wall(s, q, r)) break; mark(q, r, { line: ld }) } f.aim = true; f.face = ld; return }
  for (let n = f.hp <= f.max / 2 ? 4 : 3; n > 0; n--) {
    let best = null; for (let d = 0; d < 6; d++) {
      const q = f.q + DIR[d][0], r = f.r + DIR[d][1], k = key(q, r); if (!free(s, q, r)) continue
      const th = [...f.black.filter((o) => o !== k), k].slice(-BLACK), pk = pocket(s, th, SNARE), a = { q, r }; const got = pk.includes(key(m.q, m.r)) && DIR.some(([x, y]) => free(s, m.q + x, m.r + y) && !(m.q + x === q && m.r + y === r) && !pk.includes(key(m.q + x, m.r + y))) // never without a way out
      const cross = (f.q - m.q) * (r - m.r) - (f.r - m.r) * (q - m.q); const v = (got ? 60 : 0) - Math.abs(dist(a, m) - 2) * 4 + (Math.sign(cross) === f.spin ? 3 : 0) - (f.black.includes(k) ? 7 : 0) + (s.thread.includes(k) ? 2 : 0); if (!best || v > best.v) best = { v, q, r, th, pk: got ? pk : null }
    }
    if (!best) { f.black = [key(f.q, f.r)]; f.spin *= -1; break }
    f.q = best.q; f.r = best.r; f.black = best.th; f.face = dirTo(f, m); tread(s, f, ev)
    if (best.pk) { for (const k of best.pk) mark(...cellOf(k), { pocket: true }); f.aim = true; ev.push({ t: 'noose', q: f.q, r: f.r }); return }
  }
  if (dist(f, m) <= 2) bite(f, 1, 2)
}
function eye(s, f, mark) {
  const p = f.n % 4, m = s.me; f.aim = true
  if (p === 0 || p === 1) for (const k of f.hp < f.max / 2 ? [0, 2, 4] : [0, 3]) { const d = rot(Math.floor(f.n / 2) + p, k); for (let i = 1; i <= 4; i++) mark(f.q + DIR[d][0] * i, f.r + DIR[d][1] * i) }
  else if (p === 2) { for (const [q, r] of CELLS) if (dist({ q, r }, f) === (f.hp < f.max / 2 ? 2 : 1)) mark(q, r) }
  else { mark(m.q, m.r); const g = f.n % 6, two = f.hp >= f.max * 0.9; DIR.forEach(([x, y], i) => { if (i !== g && !(two && i === rot(g, 3)) && inside(m.q + x, m.r + y)) mark(m.q + x, m.r + y) }); if (s.foes.filter((g) => g.hp > 0 && g.k !== 'eye').length < 3) { const c = CELLS.filter(([q, r]) => free(s, q, r) && dist({ q, r }, m) >= 3); const at = pick(s, c); s.foes.push({ id: s.nid++, k: pick(s, ['grub', 'thorn', 'weaver']), q: at[0], r: at[1], hp: 1, max: 1, n: 0, face: 1, spawned: true }) } }
}
function worm(s, f, D, mark, ev) {
  const m = s.me, d = dirTo(f, m)
  if (dist(f, m) <= 2 && !f.bit) { for (const k of [0, 1, -1]) mark(f.q + DIR[rot(d, k)][0], f.r + DIR[rot(d, k)][1]); mark(f.q + DIR[d][0] * 2, f.r + DIR[d][1] * 2); f.aim = true; f.face = d; f.bit = 1; return }
  f.bit = 0
  for (let n = 0; n < 2; n++) {
    if (dist(f, m) <= 1) break; let best = null, bs = 99
    for (const [x, y] of DIR) { const q = f.q + x, r = f.r + y; if (!free(s, q, r)) continue; const v = D[key(q, r)]; if (v < bs) { bs = v; best = [q, r] } }
    if (!best) { f.body.reverse(); const t = f.body.shift(); f.body.push([f.q, f.r]); f.q = t[0]; f.r = t[1]; break }
    f.body.unshift([f.q, f.r]); f.body.pop(); f.q = best[0]; f.r = best[1]; if (lvl(s, f.q, f.r)) { s.h[key(f.q, f.r)] = 0; ev.push({ t: 'seam', cells: [key(f.q, f.r)], down: true }) } tread(s, f, ev)
  }
  f.face = dirTo(f, m); ev.push({ t: 'crawl' })
}
export function graftOffers(s, n) { const pool = GRAFTS.filter((g) => !s.grafts.includes(g.id) && ({ reach: ['spear', 'twin'], crescent: ['scythe'], heavy: ['hammer'], venom: ['fangs', 'bow'], chain: ['hook'], split: ['bow'] }[g.id] || s.me.w).some((w) => s.me.w.includes(w))); const out = []; while (out.length < n && pool.length) out.push(pool.splice(Math.floor(roll(s) * pool.length), 1)[0]); return out }
export function darkOffers(s) { return DARK.filter((g) => !s.grafts.includes(g.id)).sort((a, b) => ((s.seed >>> a.id.length) & 7) - ((s.seed >>> b.id.length) & 7)).slice(0, 2) }
export function mend(s) { s.mended++; s.me.hp = Math.max(1, s.me.hp - 1) }
export function tear(s, id) { s.torn++; if (id) addGraft(s, id) }
export function addGraft(s, id) { s.grafts.push(id); if (id === 'cold') { s.me.max--; s.me.hp = Math.min(s.me.hp, s.me.max) } if (id === 'marrow') { s.me.max += 2; s.me.hp = Math.min(s.me.max, s.me.hp + 2) } }
export function actions(s) { const m = s.me, out = [{ a: 'wait' }, { a: 'reel' }]; for (let d = 0; d < 6; d++) out.push({ a: 'step', d }, { a: 'hit', d }); if (m.focus >= artCost(s)) { const aim = WEAPONS[m.w[m.i]].aim; if (aim === 'dir') for (let d = 0; d < 6; d++) out.push({ a: 'art', d }); else if (aim === 'cell') for (const [q, r] of CELLS) out.push({ a: 'art', q, r }); else out.push({ a: 'art' }) } return out.filter((x) => legal(s, x)) }

// What a stranger's bargain does, one word at a time: the page and the bot share it.
export function deal(s, words) {
  const m = s.me, owed = []
  for (const w of words.split(' ')) {
    const [k, v] = w.split(':'), n = +v || 1
    if (k === 'heal') m.hp = Math.min(m.max, m.hp + n); if (k === 'pay') m.hp = Math.max(1, m.hp - n); if (k === 'max') { m.max += n; m.hp += n }
    if (k === 'focus') m.focus = Math.min(6, m.focus + n); if (k === 'mended') s.mended++; if (k === 'torn') s.torn++; if (k === 'flag') s.flags.push(v)
    if (k === 'graft' || k === 'dark' || k === 'weapon') for (let i = 0; i < n; i++) owed.push(k); if (k === 'lose' && s.grafts.length) s.grafts.splice(Math.floor(roll(s) * s.grafts.length), 1)
  }
  return owed
}
