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
  eel: { name: 'Eel', hp: 2, cost: 2.4, text: 'Lines you up, then charges the whole line, through anything.' },
  urchin: { name: 'Urchin', hp: 2, cost: 2, text: 'Spines go up every other turn. Touch it then and it stabs back.' },
  nest: { name: 'Nest', hp: 3, cost: 2.6, text: 'Hatches a grub every third turn.' },
  shell: { name: 'Shell', hp: 2, cost: 2.4, text: 'Armoured across its front. Get round it, or stun it.' },
  blinker: { name: 'Blinker', hp: 1, cost: 2, text: 'Strikes from up to 3 tiles away, then vanishes to somewhere else.' },
  weaver: { name: 'Weaver', hp: 1, cost: 1.8, text: 'Throws webs. Tearing free takes a whole step.' },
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
  { id: 'marrow', name: 'Marrow', text: '2 more health, and heal 2.' },
]
export const ROOMS = { fight: { name: 'Fight', color: '#ff8a7a' }, elite: { name: 'Swarm', color: '#ffb04a' }, spring: { name: 'Spring', color: '#7fe0c0' }, armory: { name: 'Armoury', color: '#b9b4ff' }, boss: { name: 'Guardian', color: '#ff6ad0' } }

export const clone = (s) => JSON.parse(JSON.stringify(s))
export function roll(s) { s.seed = (s.seed + 0x6d2b79f5) >>> 0; let t = s.seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const pick = (s, a) => a[Math.floor(roll(s) * a.length)]
const has = (s, g) => s.grafts.includes(g)
export const wall = (s, q, r) => !inside(q, r) || s.walls.includes(key(q, r))
export const foeAt = (s, q, r) => s.foes.find((f) => f.hp > 0 && ((f.q === q && f.r === r) || (f.body && f.body.some((b) => b[0] === q && b[1] === r))))
const free = (s, q, r) => !wall(s, q, r) && !foeAt(s, q, r) && !(s.me.q === q && s.me.r === r)
export const artCost = (s) => (has(s, 'thrift') ? 2 : 3)
export const alive = (s) => s.foes.filter((f) => f.hp > 0)

// Nightmare level n switches on the first n of these.
export const NIGHTS = ['Every chamber holds more of them.', 'Grubs give no focus.', 'Springs heal 2, not 3.', 'Bosses have half again the health.', 'You go in with 4 health.', 'Focus drains away between chambers.', 'One thing in every chamber has 2 more health.', 'Bosses leave you nothing to heal with.']
const nm = (s, n) => (s.night || 0) >= n
export const springHeal = (s) => (nm(s, 3) ? 2 : 3)
export const bossHeal = (s) => (nm(s, 8) ? 0 : 2)
export function newRun(seed, weapons, night = 0) {
  const s = { v: 1, night, seed: seed >>> 0, depth: 0, turn: 0, me: { q: 0, r: 4, hp: 5, max: 5, focus: 0, w: weapons, i: 0 }, grafts: [], walls: [], webs: [], foes: [], marks: [], exits: [], nid: 1, kills: 0, room: 'fight', trail: [] }
  if (nm(s, 5)) s.me.hp = s.me.max = 4
  enter(s, 'fight'); return s
}
const POOL = [['grub', 'thorn'], ['grub', 'thorn', 'weaver'], ['grub', 'thorn', 'eel', 'urchin'], ['grub', 'thorn', 'eel', 'nest', 'shell'], null, ['thorn', 'shell', 'urchin', 'weaver', 'grub'], ['eel', 'nest', 'blinker', 'grub'], ['shell', 'blinker', 'thorn', 'eel'], ['urchin', 'eel', 'weaver', 'nest', 'blinker'], null, ['blinker', 'shell', 'eel', 'thorn'], ['nest', 'urchin', 'weaver', 'blinker', 'eel'], ['shell', 'eel', 'blinker', 'nest', 'thorn'], ['eel', 'blinker', 'urchin', 'shell', 'weaver'], null]
export function enter(s, room) {
  s.depth++; s.room = room; s.turn = 0; s.webs = []; s.marks = []; s.exits = []; s.foes = []; s.cleared = false; s.trail = []
  const m = s.me; m.q = 0; m.r = 4; m.focus = Math.min(6, Math.max(nm(s, 6) ? 0 : m.focus, has(s, 'breath') ? 2 : 0)); m.webbed = false; m.callus = has(s, 'callus'); m.harvest = has(s, 'harvest'); m.last = -1; m.charge = 0; m.swapped = false; m.blur = 0
  for (let tries = 0; ; tries++) {
    s.walls = []; const n = room === 'boss' ? 4 : room === 'spring' || room === 'armory' ? 3 : 4 + Math.floor(roll(s) * 6)
    for (let i = 0; i < n; i++) { const [q, r] = pick(s, CELLS); if (dist({ q, r }, m) < 2 || (room === 'boss' && dist({ q, r }, { q: 0, r: 0 }) < 2)) continue; s.walls.push(key(q, r)) }
    s.walls = [...new Set(s.walls)]; const D = flow(s, m.q, m.r); if (CELLS.every(([q, r]) => wall(s, q, r) || D[key(q, r)] < 90) || tries > 60) break
  }
  const spots = CELLS.filter(([q, r]) => !wall(s, q, r) && dist({ q, r }, m) >= 4)
  const spot = () => spots.splice(Math.floor(roll(s) * spots.length), 1)[0]
  const put = (k, at, o) => { const f = { id: s.nid++, k, q: at[0], r: at[1], hp: FOES[k].hp, max: FOES[k].hp, n: Math.floor(roll(s) * 3), face: 1, ...o }; s.foes.push(f); return f }
  if (room === 'boss') {
    const z = s.depth / 5
    if (z % 3 === 0) { put('eye', [0, 0], { hp: 14 + z * 2, max: 14 + z * 2, n: 0 }); put('grub', [-3, -1]); put('thorn', [3, -3]) }
    else if (z % 3 === 1) { put('worm', [0, -3], { body: [[1, -4], [2, -4], [3, -4]], n: 0, hp: 9, max: 9 }); s.walls = s.walls.filter((k) => ![[0, -3], [1, -4], [2, -4], [3, -4]].some(([q, r]) => key(q, r) === k)) }
    else { put('worm', [-3, -1], { body: [[-3, 0], [-4, 1]], n: 0, hp: 9, max: 9 }); put('worm', [3, -3], { body: [[4, -3], [4, -2]], n: 1, hp: 9, max: 9 }); s.walls = s.walls.filter((k) => ![[-3, -1], [-3, 0], [-4, 1], [3, -3], [4, -3], [4, -2]].some(([q, r]) => key(q, r) === k)) }
  } else if (room === 'fight' || room === 'elite') {
    const d = s.depth; let b = 2.2 + d * 0.62 + Math.max(0, d - 3) * 0.32 + (nm(s, 1) ? 1.5 : 0) + (room === 'elite' ? 2.5 : 0); const pool = POOL[(d - 1) % 15] || POOL[13]
    while (b >= 1 && spots.length > 4 && s.foes.length < 9) { const o = pool.filter((k) => FOES[k].cost <= b + 0.4 && !(k === 'nest' && s.foes.some((f) => f.k === 'nest'))); if (!o.length) break; const k = pick(s, o); b -= FOES[k].cost; put(k, spot()) }
  } else s.cleared = true
  if (room === 'boss' && nm(s, 4)) for (const f of s.foes) if (FOES[f.k].boss) f.hp = f.max = Math.ceil(f.hp * 1.5)
  if (room !== 'boss' && nm(s, 7) && s.foes[0]) { s.foes[0].hp += 2; s.foes[0].max += 2 }
  if (s.cleared) openExits(s)
  for (const f of s.foes) f.face = dirTo(f, m)
  return s
}
export function openExits(s) {
  s.cleared = true; s.marks = []; s.webs = []; s.foes = []
  const next = s.depth + 1
  const at = [[-2, -2], [2, -4], [0, -4], [-4, 0], [4, -4]].filter(([q, r]) => !(s.me.q === q && s.me.r === r)); s.walls = s.walls.filter((k) => !at.some(([q, r]) => key(q, r) === k))
  let kinds
  if (next % 5 === 0) kinds = ['boss']; else { const o = ['fight', 'elite']; if (s.room !== 'spring') o.push('spring'); if (s.room !== 'armory' && next > 2) o.push('armory'); const a = pick(s, o); kinds = [a, pick(s, o.filter((x) => x !== a))]; if (!kinds.includes('fight') && !kinds.includes('elite')) kinds[1] = 'fight' }
  s.exits = kinds.map((k, i) => ({ q: at[i][0], r: at[i][1], k }))
}
const dirTo = (a, b) => { let best = 0, bd = 1e9; for (let d = 0; d < 6; d++) { const x = { q: a.q + DIR[d][0], r: a.r + DIR[d][1] }, dx = (x.q - b.q) + (x.r - b.r) / 2, dy = (x.r - b.r) * 0.866, v = dx * dx + dy * dy; if (v < bd) { bd = v; best = d } } return best }
export const lineDir = (a, b) => { const q = b.q - a.q, r = b.r - a.r, n = dist(a, b); if (!n) return -1; return DIR.findIndex(([x, y]) => x * n === q && y * n === r) }
function flow(s, q0, r0, big) { const D = new Array(W * W).fill(99), Q = [[q0, r0]]; D[key(q0, r0)] = 0; for (let i = 0; i < Q.length; i++) { const [q, r] = Q[i]; for (const [x, y] of DIR) { const a = q + x, b = r + y; if (wall(s, a, b) || D[key(a, b)] < 99) continue; D[key(a, b)] = D[key(q, r)] + 1; Q.push([a, b]) } } return D }

// ---------- damage ----------
function hurt(s, f, n, o, ev) { // o: {from:{q,r}, touch, push}
  if (!f || f.hp <= 0) return
  const m = s.me
  if (f.k === 'worm' && o.at && o.at[0] === f.q && o.at[1] === f.r && !f.stun) { ev.push({ t: 'block', q: f.q, r: f.r }); return }
  if (f.k === 'shell' && o.from && !f.stun) { const d = dirTo(f, o.from), k = Math.min(rot(d, -f.face), rot(f.face, -d)); if (k <= 1) { ev.push({ t: 'block', q: f.q, r: f.r }); return } }
  if (f.k === 'urchin' && o.touch && f.up && !f.stun && !has(s, 'silk')) { ev.push({ t: 'spine', q: f.q, r: f.r }); wound(s, f, ev) }
  if (f.stun && has(s, 'cruel')) n++
  f.hp -= n; ev.push({ t: 'hit', q: o.at ? o.at[0] : f.q, r: o.at ? o.at[1] : f.r, n, id: f.id })
  if (f.body && f.hp > 0) { const want = Math.max(1, Math.ceil(f.hp / 4)); while (f.body.length > want) { const b = f.body.pop(); ev.push({ t: 'chunk', q: b[0], r: b[1] }) } }
  if (f.hp <= 0) { f.hp = 0; s.kills++; s.turnKills = (s.turnKills || 0) + 1; if (!f.spawned && !(f.k === 'grub' && nm(s, 2))) m.focus = Math.min(6, m.focus + 1); s.marks = s.marks.filter((k) => k.f !== f.id); ev.push({ t: 'die', q: f.q, r: f.r, k: f.k, body: f.body }) }
}
function wound(s, f, ev) {
  const m = s.me; if (m.hp <= 0) return
  if (m.callus) { m.callus = false; ev.push({ t: 'callus', q: m.q, r: m.r }); return }
  m.hp--; ev.push({ t: 'wound', q: m.q, r: m.r }); if (f && has(s, 'barbs')) hurt(s, f, 2, {}, ev)
}
function push(s, f, d, n, ev) { // shove along d; slamming hurts both
  if (f.hp <= 0 || f.k === 'worm' || f.k === 'eye') { if (f.k === 'worm') f.stun = 1; return }
  f.stun = Math.max(f.stun || 0, 1); s.marks = s.marks.filter((k) => k.f !== f.id); f.aim = false
  const q0 = f.q, r0 = f.r
  for (let i = 0; i < n; i++) {
    const q = f.q + DIR[d][0], r = f.r + DIR[d][1]
    if (free(s, q, r)) { f.q = q; f.r = r; continue }
    const o = foeAt(s, q, r), dm = 2 + (has(s, 'crash') ? 1 : 0); ev.push({ t: 'slam', q: f.q, r: f.r }); hurt(s, f, dm, {}, ev); if (o) { hurt(s, o, dm, { at: [q, r] }, ev); if (has(s, 'crash')) o.stun = 1 } break
  }
  if (f.q !== q0 || f.r !== r0) ev.push({ t: 'push', id: f.id })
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
  if (w === 'hook') for (let i = 1; i <= (has(s, 'chain') ? 5 : 3); i++) { const c = at(A, back, i); if (wall(s, ...c)) break; const f = foeAt(s, ...c); if (f) { hurt(s, f, 1 + bonus, { from: A, touch: false, at: c }, ev); if (f.hp > 0 && f.k !== 'worm' && f.k !== 'eye') { if (free(s, A.q, A.r)) { f.q = A.q; f.r = A.r; ev.push({ t: 'push', id: f.id }) } s.marks = s.marks.filter((k) => k.f !== f.id); f.aim = false; if (has(s, 'chain')) f.stun = 1 } break } }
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
  const m = s.me, ev = []; s.turnKills = 0
  if (x.a === 'swap') { m.i = (m.i + 1) % m.w.length; m.swapped = true; ev.push({ t: 'swap' }); return ev }
  const A = { q: m.q, r: m.r }; let quick = false
  if (x.a === 'wait') { m.charge = 1; m.last = -1; ev.push({ t: 'wait' }) }
  else if (x.a === 'step') {
    m.q += DIR[x.d][0]; m.r += DIR[x.d][1]; ev.push({ t: 'step', q: A.q, r: A.r }); s.trail.push(key(A.q, A.r)); if (s.trail.length > 14) s.trail.shift()
    const out = s.exits.find((e) => e.q === m.q && e.r === m.r); if (out) { ev.push({ t: 'exit', k: out.k }); return ev }
    if (m.webbed && !has(s, 'silk')) { m.webbed = false; m.last = -1; ev.push({ t: 'tear', q: A.q, r: A.r }) }
    else if (!s.cleared) { const bonus = (m.charge && has(s, 'patience') ? 2 : 0) + (m.swapped && has(s, 'quick') ? 1 : 0) + (m.last === x.d && has(s, 'moment') ? 1 : 0); strike(s, A, m, x.d, m.w[m.i], bonus, ev); m.last = x.d }
    m.charge = 0; m.swapped = false; if (m.blur > 0) { m.blur--; quick = true }
  } else {
    m.focus -= artCost(s); const w = m.w[m.i]; ev.push({ t: 'art', w, q: m.q, r: m.r }); m.last = -1
    if (w === 'spear') { const e = lanceEnd(s, x.d); for (let i = 1; i <= 3; i++) { const c = [A.q + DIR[x.d][0] * i, A.r + DIR[x.d][1] * i]; if (wall(s, ...c)) break; const f = foeAt(s, ...c); if (f) hurt(s, f, 2, { at: c }, ev) } m.q += DIR[x.d][0] * e; m.r += DIR[x.d][1] * e; ev.push({ t: 'dash', q: A.q, r: A.r }) }
    if (w === 'scythe') for (const [q, r] of DIR) { const c = [m.q + q, m.r + r], f = foeAt(s, ...c); if (f) hurt(s, f, 2, { at: c }, ev) }
    if (w === 'hammer') { const l = alive(s).filter((f) => dist(f, m) <= 2).sort((a, b) => dist(b, m) - dist(a, m)); for (const f of l) push(s, f, dirTo(m, f), 1, ev) }
    if (w === 'fangs') { m.q = x.q; m.r = x.r; ev.push({ t: 'dash', q: A.q, r: A.r }); for (const [q, r] of DIR) { const c = [m.q + q, m.r + r], f = foeAt(s, ...c); if (f) hurt(s, f, 2, { at: c }, ev) } }
    if (w === 'hook') { const g = grappleHit(s, x.d); m.q += DIR[x.d][0] * g.n; m.r += DIR[x.d][1] * g.n; ev.push({ t: 'dash', q: A.q, r: A.r }); if (g.f) hurt(s, g.f, 3, { at: g.at }, ev) }
    if (w === 'bow') for (let d = 0; d < 6; d++) for (let i = 1; i <= 8; i++) { const c = [m.q + DIR[d][0] * i, m.r + DIR[d][1] * i]; if (wall(s, ...c)) break; const f = foeAt(s, ...c); if (f) { hurt(s, f, 2, { from: m, at: c }, ev); ev.push({ t: 'arrow', q: m.q, r: m.r, q2: c[0], r2: c[1] }); if (!has(s, 'split')) break } }
    if (w === 'twin') { m.blur = 2; quick = true }
    if (m.q !== A.q || m.r !== A.r) { s.trail.push(key(A.q, A.r)); m.webbed = false }
  }
  if (!s.cleared && !quick) foesAct(s, ev)
  if (s.turnKills >= 2 && m.harvest && m.hp > 0 && m.hp < m.max) { m.harvest = false; m.hp++; ev.push({ t: 'heal', q: m.q, r: m.r }) }
  if (!s.cleared && m.hp > 0 && !alive(s).some((f) => !f.spawned)) { for (const f of alive(s)) ev.push({ t: 'die', q: f.q, r: f.r, k: f.k }); openExits(s); ev.push({ t: 'clear' }) }
  s.foes = s.foes.filter((f) => f.hp > 0); return ev
}
function foesAct(s, ev) {
  const m = s.me; s.turn++; m.webbed = s.webs.includes(key(m.q, m.r)); if (m.webbed) s.webs = s.webs.filter((k) => k !== key(m.q, m.r))
  // 1. blows declared last turn
  const marks = s.marks; s.marks = []; const byFoe = new Map(); for (const k of marks) { if (!byFoe.has(k.f)) byFoe.set(k.f, []); byFoe.get(k.f).push(k) }
  for (const [id, ms] of byFoe) {
    const f = s.foes.find((g) => g.id === id); if (!f || f.hp <= 0 || f.stun) continue
    let struck = false
    for (const k of ms) {
      ev.push({ t: 'blow', q: k.q, r: k.r, k: f.k, web: k.web })
      if (k.web) { if (m.q === k.q && m.r === k.r) m.webbed = !has(s, 'silk'); else if (!wall(s, k.q, k.r)) s.webs.push(key(k.q, k.r)); continue }
      if (m.q === k.q && m.r === k.r && !struck) { struck = true; wound(s, f, ev) }
      const g = foeAt(s, k.q, k.r); if (g && g !== f) hurt(s, g, 1, { at: [k.q, k.r] }, ev)
    }
    if (f.k === 'eel' && f.hp > 0) { let e = null; for (const k of ms) if (free(s, k.q, k.r)) e = k; if (e) { ev.push({ t: 'charge', id: f.id, q: f.q, r: f.r }); f.q = e.q; f.r = e.r } }
    if (f.k === 'blinker' && f.hp > 0) { const c = CELLS.filter(([q, r]) => free(s, q, r) && dist({ q, r }, m) >= 2 && dist({ q, r }, m) <= 4); if (c.length) { ev.push({ t: 'blink', q: f.q, r: f.r }); const p = pick(s, c); f.q = p[0]; f.r = p[1] } }
    f.rest = f.k === 'eel' ? 1 : 0
  }
  for (const f of s.foes) if (f.venom && f.hp > 0) { f.venom = 0; hurt(s, f, 1, {}, ev) }
  if (m.hp <= 0) return
  if (has(s, 'rush') && s.turnKills >= 2) { ev.push({ t: 'awe' }); return }
  // Dawdle and the giant notices: grubs worth nothing start to seep in.
  if (s.turn >= 28 && s.turn % 4 === 0) { const c = CELLS.filter(([q, r]) => free(s, q, r) && dist({ q, r }, m) >= 2 && dist({ q, r }, m) <= 3); if (c.length) { const at = pick(s, c); s.foes.push({ id: s.nid++, k: 'grub', q: at[0], r: at[1], hp: 1, max: 1, n: 0, face: 1, spawned: true }); ev.push({ t: 'hatch', q: at[0], r: at[1], stir: true }) } }
  // 2. move, or declare
  const D = flow(s, m.q, m.r); const acts = s.foes.filter((f) => f.hp > 0).sort((a, b) => dist(a, m) - dist(b, m) || a.id - b.id)
  for (const f of acts) {
    f.aim = false; if (f.stun) { f.stun--; continue } f.n++
    if (f.k === 'urchin') f.up = f.n % 2 === 0
    const d = dist(f, m), mark = (q, r, o) => { if (!wall(s, q, r)) s.marks.push({ q, r, f: f.id, ...o }) }, ld = lineDir(f, m)
    f.face = dirTo(f, m)
    if (f.k === 'nest') { if (f.n % 3 === 0 && s.foes.filter((g) => g.spawned && g.hp > 0).length < 4) for (const [x, y] of DIR) if (free(s, f.q + x, f.r + y)) { s.foes.push({ id: s.nid++, k: 'grub', q: f.q + x, r: f.r + y, hp: 1, max: 1, n: 0, face: 1, spawned: true }); ev.push({ t: 'hatch', q: f.q + x, r: f.r + y }); break } continue }
    if (f.k === 'eye') { eye(s, f, mark); continue }
    if (f.k === 'worm') { worm(s, f, D, mark, ev); continue }
    if (f.rest) { f.rest--; continue }
    let want = null // preferred distance
    if (['grub', 'urchin', 'shell'].includes(f.k)) { if (d === 1) { mark(m.q, m.r); f.aim = true; continue } want = 1; if (f.k === 'urchin' && f.n % 2) continue }
    if (f.k === 'thorn') { if (d === 2) { mark(m.q, m.r); f.aim = true; continue } want = 2 }
    if (f.k === 'blinker') { if (d <= 3 && f.n % 2) { mark(m.q, m.r); f.aim = true; continue } want = 3 }
    if (f.k === 'weaver') { if (d <= 4 && !m.webbed && f.n % 2) { mark(m.q, m.r, { web: true }); f.aim = true; continue } want = 3 }
    if (f.k === 'eel') { if (ld >= 0) { let ok = true; for (let i = 1; i < d; i++) if (wall(s, f.q + DIR[ld][0] * i, f.r + DIR[ld][1] * i)) ok = false; if (ok) { for (let i = 1; i <= 8; i++) { const q = f.q + DIR[ld][0] * i, r = f.r + DIR[ld][1] * i; if (wall(s, q, r)) break; mark(q, r, { line: ld }) } f.aim = true; f.face = ld; continue } } want = 2 }
    let best = null, bs = Math.abs(D[key(f.q, f.r)] - want) + (f.k === 'eel' ? 1.5 : 0)
    for (const [x, y] of DIR) { const q = f.q + x, r = f.r + y; if (!free(s, q, r)) continue; const v = Math.abs(D[key(q, r)] - want) + (f.k === 'eel' && lineDir({ q, r }, m) < 0 ? 1.5 : 0) + (s.marks.some((k) => k.q === q && k.r === r && !k.web) ? 0.6 : 0); if (v < bs) { bs = v; best = [q, r] } }
    if (best) { f.q = best[0]; f.r = best[1]; f.face = dirTo(f, m) }
  }
}
function eye(s, f, mark) {
  const p = f.n % 4, m = s.me; f.aim = true
  if (p === 0 || p === 1) for (const k of f.hp < f.max / 2 ? [0, 2, 4] : [0, 3]) { const d = rot(Math.floor(f.n / 2) + p, k); for (let i = 1; i <= 4; i++) mark(f.q + DIR[d][0] * i, f.r + DIR[d][1] * i) }
  else if (p === 2) { for (const [q, r] of CELLS) if (dist({ q, r }, f) === (f.hp < f.max / 2 ? 2 : 1)) mark(q, r) }
  else { mark(m.q, m.r); for (const [x, y] of DIR) if (inside(m.q + x, m.r + y)) mark(m.q + x, m.r + y); if (s.foes.filter((g) => g.hp > 0 && g.k !== 'eye').length < 3) { const c = CELLS.filter(([q, r]) => free(s, q, r) && dist({ q, r }, m) >= 3); const at = pick(s, c); s.foes.push({ id: s.nid++, k: pick(s, ['grub', 'thorn', 'weaver']), q: at[0], r: at[1], hp: 1, max: 1, n: 0, face: 1, spawned: false }) } }
}
function worm(s, f, D, mark, ev) {
  const m = s.me, d = dirTo(f, m)
  if (dist(f, m) <= 2 && !f.bit) { for (const k of [0, 1, -1]) mark(f.q + DIR[rot(d, k)][0], f.r + DIR[rot(d, k)][1]); mark(f.q + DIR[d][0] * 2, f.r + DIR[d][1] * 2); f.aim = true; f.face = d; f.bit = 1; return }
  f.bit = 0
  for (let n = 0; n < 2; n++) {
    if (dist(f, m) <= 1) break; let best = null, bs = 99
    for (const [x, y] of DIR) { const q = f.q + x, r = f.r + y; if (!free(s, q, r)) continue; const v = D[key(q, r)]; if (v < bs) { bs = v; best = [q, r] } }
    if (!best) { f.body.reverse(); const t = f.body.shift(); f.body.push([f.q, f.r]); f.q = t[0]; f.r = t[1]; break }
    f.body.unshift([f.q, f.r]); f.body.pop(); f.q = best[0]; f.r = best[1]
  }
  f.face = dirTo(f, m); ev.push({ t: 'crawl' })
}
export function graftOffers(s, n) { const pool = GRAFTS.filter((g) => !s.grafts.includes(g.id) && ({ reach: ['spear', 'twin'], crescent: ['scythe'], heavy: ['hammer'], venom: ['fangs', 'bow'], chain: ['hook'], split: ['bow'] }[g.id] || s.me.w).some((w) => s.me.w.includes(w))); const out = []; while (out.length < n && pool.length) out.push(pool.splice(Math.floor(roll(s) * pool.length), 1)[0]); return out }
export function addGraft(s, id) { s.grafts.push(id); if (id === 'marrow') { s.me.max += 2; s.me.hp = Math.min(s.me.max, s.me.hp + 2) } }
export function actions(s) { const m = s.me, out = [{ a: 'wait' }]; for (let d = 0; d < 6; d++) out.push({ a: 'step', d }); if (m.focus >= artCost(s)) { const aim = WEAPONS[m.w[m.i]].aim; if (aim === 'dir') for (let d = 0; d < 6; d++) out.push({ a: 'art', d }); else if (aim === 'cell') for (const [q, r] of CELLS) out.push({ a: 'art', q, r }); else out.push({ a: 'art' }) } return out.filter((x) => legal(s, x)) }
