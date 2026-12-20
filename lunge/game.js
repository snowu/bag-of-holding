import { $, fullCanvas, loop, dailySeed, store, Particles, Shake, sfx, buzz, offline, installButton, ease, clamp } from '../shared/core.js'

offline('../')
installButton($('#install'))
const save = store('lunge')

// ---------- hex math (axial, pointy-top) ----------
const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]]
const key = (q, r) => q + ',' + r
const dist = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.q + a.r - b.q - b.r) + Math.abs(a.r - b.r)) / 2
const add = (a, d, k = 1) => ({ q: a.q + d[0] * k, r: a.r + d[1] * k })
const same = (a, b) => !!a && !!b && a.q === b.q && a.r === b.r
function lineDir(a, b) {
  const n = dist(a, b); if (!n) return null
  for (const d of DIRS) if (a.q + d[0] * n === b.q && a.r + d[1] * n === b.r) return d
  return null
}
const SQ3 = Math.sqrt(3)
const CENTER = { q: 0, r: 0 }

// ---------- seeded rng kept inside the run, so a run can be saved and resumed ----------
function rnd() {
  let t = (G.rs = (G.rs + 0x6d2b79f5) >>> 0)
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const pick = (a) => a[Math.floor(rnd() * a.length)]
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }

// ---------- content ----------
const R = 4
const TYPES = {
  foot: { name: 'Footman', color: '#ff4d5e', hp: 1, cd: 0, cost: 1, from: 1, tip: 'Hits you whenever it starts its turn next to you.' },
  archer: { name: 'Archer', color: '#7bd66b', hp: 1, cd: 1, cost: 2, from: 2, tip: 'Shoots along straight lines 2–5 tiles away when nothing is in the way. Reloads 1 turn.' },
  brute: { name: 'Brute', color: '#9fb0d6', hp: 2, cd: 0, cost: 2, from: 3, slow: true, tip: 'Takes 2 hits. Moves every other turn, hits when next to you. Lava still kills it outright.' },
  bomber: { name: 'Bomber', color: '#ffae3d', hp: 1, cd: 3, cost: 2, from: 3, tip: 'Lobs a bomb onto you from 2–3 tiles. It blows up 2 turns later, radius 1, hurting enemies too.' },
  wizard: { name: 'Wizard', color: '#c07bff', hp: 1, cd: 2, cost: 3, from: 4, tip: 'Beam along a straight line 2–5 tiles away. Recharges 2 turns.' },
  hound: { name: 'Hound', color: '#ff8fd0', hp: 1, cd: 2, cost: 2, from: 5, tip: 'When charged it pounces from 2 tiles away, then backs off to recharge.' },
  warlock: { name: 'Warlock', color: '#4fe3cf', hp: 1, cd: 4, cost: 3, from: 7, tip: 'Never attacks. Raises a footman every 4 turns. Kill it first.' },
  warden: { name: 'Warden', color: '#ffcf5a', hp: 4, cd: 2, cost: 0, from: 999, boss: true, tip: 'Boss. Cannot be pushed. Raises its hammer when you stand next to it, then slams every tile around it. A bash or a leap landing cancels the slam.' },
}
const BLESSINGS = [
  { id: 'vital', name: 'Vitality', cost: 5, text: '+1 max heart and heal 1.', apply: (G) => { G.maxHp++; G.hp = Math.min(G.maxHp, G.hp + 1) }, ok: (G) => G.maxHp < 6 },
  { id: 'spring', name: 'Spring Heels', cost: 4, text: 'Leap recharges 1 turn faster.', apply: (G) => { G.leapMax = Math.max(2, G.leapMax - 1) }, ok: (G) => G.leapMax > 2 },
  { id: 'bulwark', name: 'Bulwark', cost: 4, text: 'Bash recharges 1 turn faster.', apply: (G) => { G.bashMax = Math.max(1, G.bashMax - 1) }, ok: (G) => G.bashMax > 1 },
  { id: 'reach', name: 'Long Arm', cost: 3, text: 'Spear throw range +1.', apply: (G) => { G.throwRange++ }, ok: (G) => G.throwRange < 6 },
  { id: 'quake', name: 'Quake Landing', cost: 6, text: 'Leaping strikes every enemy you land next to, instead of stunning it.' },
  { id: 'recall', name: 'Recall', cost: 5, text: 'Your thrown spear flies back to your hand.' },
  { id: 'crush', name: 'Crushing Bash', cost: 5, text: 'Bashing an enemy into another strikes both.' },
  { id: 'blood', name: 'Bloodlust', cost: 5, text: 'Every 6 kills heals 1 heart.' },
  { id: 'ward', name: 'Blast Ward', cost: 3, text: 'Bombs no longer hurt you.' },
  { id: 'lunge2', name: 'Long Lunge', cost: 6, text: 'Lunge also reaches an enemy 2 tiles ahead across an empty tile.' },
  { id: 'whirl', name: 'Whirlwind', cost: 6, text: 'Waiting (tap yourself) stabs every enemy next to you.' },
  { id: 'momentum', name: 'Momentum', cost: 5, text: 'Every lunge kill takes 1 turn off Leap.' },
  { id: 'pierce', name: 'Piercing Throw', cost: 5, text: 'A thrown spear also strikes the enemy right behind its target.' },
  { id: 'aegis', name: 'Aegis', cost: 7, text: 'The first hit you take on each floor is blocked.' },
  { id: 'tithe', name: 'Tithe', cost: 3, text: 'Kills give +1 extra favor.' },
  { id: 'shock', name: 'Shockwave', cost: 5, text: 'Bash also stuns every other enemy next to you.' },
]
for (const b of BLESSINGS) if (!b.apply) { const id = b.id; b.apply = (G) => { G.up[id] = true }; b.ok = b.ok || ((G) => !G.up[id]) }
const OATHS = [
  { id: 'hoplite', name: 'Hoplite', text: '3 ♥ · spear, shield and leap in balance.', unlock: 0, apply() {} },
  { id: 'skirmisher', name: 'Skirmisher', text: '2 ♥ · leaps every 3 turns · throw range 4 · spear returns to hand.', unlock: 4, apply(G) { G.hp = G.maxHp = 2; G.leapMax = 3; G.throwRange = 4; G.up.recall = true } },
  { id: 'phalanx', name: 'Phalanx', text: '4 ♥ · bashes every 2 turns, crushing · leaps every 7.', unlock: 7, apply(G) { G.hp = G.maxHp = 4; G.bashMax = 2; G.leapMax = 7; G.up.crush = true } },
]
const ZONES = [
  { name: 'The Ossuary', a: '#2b2739', b: '#25212f', side: '#15121d', bg0: '#17132a', bg1: '#0b0a12' },
  { name: 'Drowned Mines', a: '#1f3238', b: '#1a2b30', side: '#0c181b', bg0: '#0f2228', bg1: '#060c0f' },
  { name: 'The Forge', a: '#3b2723', b: '#33211e', side: '#1a0e0c', bg0: '#2a120d', bg1: '#0f0605' },
  { name: 'Ember Deep', a: '#3d2c1a', b: '#352616', side: '#1b1007', bg0: '#33190a', bg1: '#120803' },
]
const zoneOf = (d) => ZONES[Math.floor((d - 1) / 3) % ZONES.length]
const MEND_COST = 3
// One optional goal per floor. kills: how a kill must happen; n: how many.
const BOUNTIES = [
  { id: 'lava', text: 'Bash an enemy into lava', reward: 3, how: ['lava'], n: 1 },
  { id: 'throw', text: 'Kill with a thrown spear', reward: 2, how: ['throw'], n: 1 },
  { id: 'lunge', text: 'Lunge-kill 3 enemies', reward: 3, how: ['lunge'], n: 3 },
  { id: 'combo', text: 'Kill 2 in a single move', reward: 3, combo: 2 },
  { id: 'grounded', text: 'Clear the floor without leaping', reward: 3, clear: true, noLeap: true },
  { id: 'swift', text: 'Clear the floor in {T} turns', reward: 4, clear: true, turns: true },
  { id: 'bomb', text: 'Let a bomb kill an enemy', reward: 3, how: ['bomb'], n: 1, need: 'bomber' },
  { id: 'calm', text: 'Clear the floor without bashing', reward: 3, clear: true, noBash: true },
]

// ---------- state ----------
let G = null
let SIM = null // set while simulating a move for the preview
let busyUntil = 0
let now = 0
let frozen = 0
const parts = new Particles()
const shake = new Shake()
const fx = [] // timed effects: {t0, dur, draw(ctx, p)} or {t0, fire()}
let flashMsg = null
let hpFlash = 0
let picking = false
let oathSel = save.get('oath', 'hoplite')

const later = (t, fire) => { if (!SIM) fx.push({ t0: now + t, dur: 0.01, fire }) }
const vfx = (o) => { if (!SIM) fx.push(o) }
const snd = (n) => { if (!SIM) sfx[n]() }
const setBusy = (t) => { if (!SIM) busyUntil = Math.max(busyUntil, now + t) }
const freeze = (t) => { frozen = Math.max(frozen, t) }

function newRun(daily, oathId) {
  const seed = daily ? dailySeed(7) : (Math.random() * 2 ** 31) | 0
  const oath = OATHS.find((o) => o.id === (daily ? 'hoplite' : oathId)) || OATHS[0]
  G = {
    seed, rs: seed >>> 0, daily, oath: oath.id, depth: 0, hp: 3, maxHp: 3, favor: 0, kills: 0, turns: 0,
    leapCd: 0, bashCd: 0, leapMax: 5, bashMax: 4, throwRange: 3, up: {}, bloodCount: 0, taken: [], nextId: 0, face: 2,
    stats: { bestCombo: 0, favorEarned: 0, lunges: 0, lava: 0, damage: 0, bosses: 0 },
  }
  oath.apply(G)
  nextFloor()
}

function nextFloor() {
  G.depth++
  const boss = G.depth % 6 === 0
  let tries = 0
  for (;;) {
    tries++
    const cells = new Map()
    for (let q = -R; q <= R; q++) for (let r = -R; r <= R; r++) if (Math.abs(q + r) <= R) cells.set(key(q, r), { q, r, type: 'floor' })
    const all = [...cells.values()]
    const lavaN = Math.floor(all.length * (boss ? 0.09 : Math.min(0.2, 0.07 + G.depth * 0.008)))
    shuffle(all)
    const start = pick(all.filter((c) => c.r === R || (c.r >= R - 1 && Math.abs(c.q + c.r) === R)))
    const top = all.filter((c) => c.r <= -R + 1 && dist(c, start) >= 2 * R - 1)
    const stairs = pick(top.length ? top : all.filter((c) => dist(c, start) >= R))
    let n = 0
    for (const c of all) {
      if (n >= lavaN) break
      if (dist(c, start) <= 1 || c === stairs || (boss && dist(c, CENTER) <= 1)) continue
      c.type = 'lava'; n++
    }
    stairs.type = boss ? 'sealed' : 'stairs'
    const seen = new Set([key(start.q, start.r)]); const qu = [start]
    while (qu.length) { const c = qu.shift(); for (const d of DIRS) { const k = key(c.q + d[0], c.r + d[1]); const nc = cells.get(k); if (nc && nc.type !== 'lava' && !seen.has(k)) { seen.add(k); qu.push(nc) } } }
    if (!seen.has(key(stairs.q, stairs.r)) && tries < 40) continue
    for (const c of all) if (c.type !== 'lava' && !seen.has(key(c.q, c.r))) c.type = 'lava'
    const free = all.filter((c) => c.type === 'floor' && dist(c, start) >= 2)
    if (G.depth > 1) { const alt = pick(free.filter((c) => dist(c, stairs) >= 2)); if (alt) alt.type = 'altar' }
    G.cells = cells
    G.player = { q: start.q, r: start.r, view: view(start.q, start.r) }
    G.spear = { held: true, q: 0, r: 0 }
    G.bombs = []
    G.enemies = []
    G.cleared = false
    G.boss = boss
    const spots = shuffle(all.filter((c) => c.type === 'floor' && dist(c, start) >= 3))
    let budget
    if (boss) {
      const at = spots.filter((c) => dist(c, start) >= 4).sort((a, b) => dist(a, CENTER) - dist(b, CENTER))[0] || spots[0]
      spots.splice(spots.indexOf(at), 1)
      const hp = 4 + (G.depth / 6 - 1) * 2
      G.enemies.push(makeEnemy('warden', at, { hp, maxHp: hp }))
      budget = Math.floor(G.depth / 3)
    } else budget = 2 + Math.floor(G.depth * 1.35)
    const pool = Object.entries(TYPES).filter(([, t]) => t.from <= G.depth && !t.boss)
    const capOf = { warlock: G.depth >= 10 ? 2 : 1, hound: 2, wizard: 3 }
    const count = {}
    while (budget > 0 && spots.length) {
      const opts = pool.filter(([type, t]) => t.cost <= budget && (count[type] || 0) < (capOf[type] ?? 9))
      if (!opts.length) break
      const [type, t] = pick(opts)
      budget -= t.cost; count[type] = (count[type] || 0) + 1
      G.enemies.push(makeEnemy(type, spots.pop()))
    }
    break
  }
  G.floorT0 = now
  G.floorTurn0 = G.turns
  G.bounty = null
  if (!boss && G.depth > 1) {
    const ok = BOUNTIES.filter((b) => !b.need || G.enemies.some((e) => e.type === b.need))
    const b = pick(ok)
    G.bounty = { id: b.id, reward: b.reward, n: 0, done: false, failed: false, limit: b.turns ? 3 + G.enemies.length * 2 : 0 }
  }
  G.hurtFloor = false
  G.aegis = !!G.up.aegis
  for (const e of G.enemies) e.born = now + 0.25 + dist(e, CENTER) * 0.04
  busyUntil = now + 0.6
  if (G.depth > 1) sfx.power()
  const z = zoneOf(G.depth), newZone = (G.depth - 1) % 3 === 0
  banner(boss ? `Depth ${G.depth}` : `Depth ${G.depth}`, boss ? 'THE WARDEN' : newZone ? z.name : '')
  persist()
}

const bountyDef = () => G.bounty && BOUNTIES.find((b) => b.id === G.bounty.id)
const bountyText = () => { const b = bountyDef(); return b ? b.text.replace('{T}', G.bounty.limit) : '' }
function bountyDone() {
  const B = G.bounty; if (!B || B.done || B.failed) return
  B.done = true; G.favor += B.reward; G.stats.favorEarned += B.reward; G.stats.bounties = (G.stats.bounties || 0) + 1
  later(0.15, () => { const pp = px(G.player.q, G.player.r); parts.text(pp.x, pp.y - 44, `BOUNTY +${B.reward}✦`, { color: '#ffd84a', size: 19, life: 1.1 }); sfx.win() })
}
function bountyFail() { const B = G.bounty; if (B && !B.done && !B.failed) { B.failed = true; later(0.05, () => sfx.block()) } }
function bountyKill(how) {
  const B = G.bounty, d = bountyDef(); if (!B || B.done || B.failed || !d.how) return
  if (d.how.includes(how) && ++B.n >= d.n) bountyDone()
}
function bountyClear() {
  const B = G.bounty, d = bountyDef(); if (!B || B.done || B.failed || !d.clear) return
  if (d.turns && G.turns - G.floorTurn0 > B.limit) return bountyFail()
  bountyDone()
}

function makeEnemy(type, c, extra = {}) {
  const t = TYPES[type]
  return { id: G.nextId++, type, q: c.q, r: c.r, hp: t.hp, maxHp: t.hp, cd: type === 'warlock' ? 3 : t.cd ? 1 : 0, stun: 0, charge: 0, slowT: 0, sum: 5, view: view(c.q, c.r), born: now, hitT: -9, ...extra }
}

// ---------- save / resume ----------
function persist() {
  if (!G || G.over) return
  const strip = (o) => { const { view, ...rest } = o; return rest }
  save.set('run', { ...G, cells: [...G.cells.values()], player: strip(G.player), enemies: G.enemies.map(strip) })
}
function resume() {
  const s = save.get('run', null)
  if (!s) return false
  G = { ...s, cells: new Map(s.cells.map((c) => [key(c.q, c.r), c])) }
  G.player.view = view(G.player.q, G.player.r)
  for (const e of G.enemies) { e.view = view(e.q, e.r); e.born = now; e.hitT = -9 }
  for (const b of G.bombs) b.shown = 0
  G.floorT0 = now; busyUntil = now + 0.5
  banner(`Depth ${G.depth}`, 'resumed')
  return true
}

// ---------- layout ----------
let V, size = 30, ox = 0, oy = 0
function layout(v) {
  const top = 96, bottom = 150
  size = Math.min(v.w / (SQ3 * (2 * R + 1.3)), (v.h - top - bottom) / (3 * R + 2.4))
  size = clamp(size, 14, 60)
  ox = v.w / 2; oy = top + (v.h - top - bottom) / 2
}
V = fullCanvas($('#c'), layout)
const ctx = V.ctx
const px = (q, r) => ({ x: ox + size * SQ3 * (q + r / 2), y: oy + size * 1.5 * r })
function view(q, r) { return { q, r, fq: q, fr: r, t0: 0, dur: 1, arc: 0 } }
function setView(ent, q, r, delay = 0, dur = 0.11, arc = 0) {
  if (SIM) return
  const v = ent.view
  const cur = viewPos(v)
  v.fq = cur.q; v.fr = cur.r; v.q = q; v.r = r; v.t0 = now + delay; v.dur = dur; v.arc = arc
  busyUntil = Math.max(busyUntil, now + delay + dur)
}
function viewPos(v) {
  const t = clamp((now - v.t0) / v.dur, 0, 1)
  const e = ease.outCubic(t)
  return { q: v.fq + (v.q - v.fq) * e, r: v.fr + (v.r - v.fr) * e, lift: v.arc * Math.sin(Math.PI * t) }
}
function pixelToHex(x, y) {
  const q = ((x - ox) * SQ3 / 3 - (y - oy) / 3) / size
  const r = ((y - oy) * 2 / 3) / size
  let rq = Math.round(q), rr = Math.round(r), rs = Math.round(-q - r)
  const dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs + q + r)
  if (dq > dr && dq > ds) rq = -rr - rs
  else if (dr > ds) rr = -rq - rs
  return { q: rq, r: rr }
}

// ---------- queries ----------
const cellAt = (c) => G.cells.get(key(c.q, c.r))
const enemyAt = (c) => G.enemies.find((e) => e.q === c.q && e.r === c.r)
const walkable = (c) => { const k = cellAt(c); return !!k && k.type !== 'lava' }
const bombAt = (c) => G.bombs.some((b) => b.q === c.q && b.r === c.r)
function clearBetween(a, b, ignore) {
  const d = lineDir(a, b), n = dist(a, b)
  for (let i = 1; i < n; i++) { const c = add(a, d, i); const e = enemyAt(c); if (e && e !== ignore) return false }
  return true
}
function pounceTile(e, c) {
  for (const d of DIRS) {
    const m = add(e, d)
    if (dist(m, c) === 1 && walkable(m) && !enemyAt(m) && !same(m, G.player)) return m
  }
  return null
}
function canAttackFrom(e, c) {
  const d = dist(e, c)
  switch (e.type) {
    case 'foot': case 'brute': return d === 1
    case 'archer': case 'wizard': return d >= 2 && d <= 5 && !!lineDir(e, c) && clearBetween(e, c, e)
    case 'bomber': return d >= 2 && d <= 3
    case 'hound': return d === 1 || (d === 2 && !!pounceTile(e, c))
    case 'warden': return d === 1
  }
  return false
}
// Will e hit tile c on the coming enemy turn, given the board as it stands?
function threatens(e, c) {
  if (e.stun > 0) return false
  switch (e.type) {
    case 'warden': return e.charge === 1 && dist(e, c) === 1
    case 'warlock': case 'bomber': return false
    case 'foot': case 'brute': return dist(e, c) === 1
  }
  return e.cd <= 1 && canAttackFrom(e, c)
}
const blasting = () => G.bombs.filter((b) => b.fuse === 1)
// enemies a ripe bomb will kill before they get to act
const doomed = () => { const bl = blasting(); return new Set(G.enemies.filter((e) => e.hp === 1 && bl.some((b) => dist(b, e) <= 1))) }
function threatMap() {
  const m = new Map(), dead = doomed(), bl = G.up.ward ? [] : blasting()
  for (const c of G.cells.values()) {
    if (c.type === 'lava') continue
    let n = 0
    for (const e of G.enemies) if (!dead.has(e) && threatens(e, c)) n++
    for (const b of bl) if (dist(b, c) <= 1) n++
    if (n) m.set(key(c.q, c.r), n)
  }
  return m
}
function aimLines(target) {
  const out = [], dead = doomed()
  for (const e of G.enemies) {
    if (dead.has(e) || !threatens(e, target)) continue
    if (e.type === 'archer' || e.type === 'wizard' || (e.type === 'hound' && dist(e, target) === 2)) out.push({ from: { q: e.q, r: e.r }, to: { q: target.q, r: target.r }, col: TYPES[e.type].color })
  }
  return out
}

// ---------- planning: what would tapping this tile do? ----------
function planFor(c) {
  if (!G || !cellAt(c)) return null
  const p = G.player, d = dist(p, c), e = enemyAt(c)
  if (d === 0) return { kind: 'wait', c }
  if (e) {
    const info = `${TYPES[e.type].name}: ${TYPES[e.type].tip}`
    if (d === 1) return G.bashCd === 0 ? { kind: 'bash', c } : { kind: 'no', c, msg: `Shield recharging (${G.bashCd}) · ${info}`, e }
    if (G.spear.held && lineDir(p, c) && d <= G.throwRange && clearBetween(p, c)) return { kind: 'throw', c }
    return { kind: 'info', c, msg: info, e }
  }
  const cell = cellAt(c)
  if (cell.type === 'lava') return { kind: 'no', c, msg: 'Lava. Bash enemies into it!' }
  if (d === 1) return { kind: 'move', c }
  if (d === 2) return G.leapCd === 0 ? { kind: 'leap', c } : { kind: 'no', c, msg: `Leap recharging (${G.leapCd})` }
  return { kind: 'no', c, msg: cell.type === 'stairs' ? 'Stairs down. Walk there.' : '' }
}
const ACTIVE = new Set(['wait', 'bash', 'throw', 'move', 'leap'])

// Play the action on a copy of the board and report exactly what happens.
function simulate(plan) {
  if (!plan || !ACTIVE.has(plan.kind)) return null
  const real = G
  const rec = { kills: new Set(), hits: new Map(), stuns: new Set(), pushes: new Map(), lunge: false, stab: false, hows: [] }
  G = { ...real, player: { ...real.player }, spear: { ...real.spear }, up: real.up, stats: { ...real.stats }, bombs: real.bombs.map((b) => ({ ...b })), enemies: real.enemies.map((e) => ({ ...e, src: e })) }
  SIM = rec
  try {
    perform(plan)
    const p = G.player, cell = cellAt(p)
    rec.dest = { q: p.q, r: p.r }
    rec.descend = cell.type === 'stairs'
    rec.threats = threatMap()
    rec.aims = rec.descend ? [] : aimLines(p)
    rec.danger = rec.descend ? 0 : rec.threats.get(key(p.q, p.r)) || 0
    rec.eff = Math.max(0, rec.danger - (G.aegis ? 1 : 0))
    rec.spear = { ...G.spear }
    rec.enemyPos = new Map(G.enemies.map((e) => [e.src, { q: e.q, r: e.r }]))
  } finally { G = real; SIM = null }
  rec.label = describe(plan, rec)
  return rec
}
function describe(plan, pv) {
  const name = { wait: 'Wait', bash: 'Bash', throw: 'Throw', leap: 'Leap', move: pv.lunge ? 'Lunge' : pv.stab ? 'Stab' : 'Step' }[plan.kind]
  const bits = []
  if (pv.kills.size) bits.push(`✝ ${[...pv.kills].map((e) => TYPES[e.type].name).join(', ')}`)
  if (pv.hits.size) bits.push(`◆ cracks ${[...pv.hits.keys()].map((e) => TYPES[e.type].name).join(', ')}`)
  const st = [...pv.stuns].filter((e) => !pv.kills.has(e)).length
  if (st) bits.push(`✶ stuns ${st}`)
  if (pv.descend) bits.push('↓ descend')
  const B = G.bounty, d = bountyDef()
  if (B && !B.done && !B.failed) {
    const hit = d.how ? B.n + pv.hows.filter((h) => d.how.includes(h)).length >= d.n : d.combo ? pv.kills.size >= d.combo : false
    if (hit) bits.push('◇ completes bounty')
    if ((d.noLeap && plan.kind === 'leap') || (d.noBash && plan.kind === 'bash')) bits.push('◇ fails bounty')
  }
  return { name, bits: bits.join(' · ') || (plan.kind === 'wait' ? 'hold your ground' : ''), danger: pv.eff, blocked: pv.danger - pv.eff }
}

// ---------- player actions ----------
function perform(plan) {
  G.actKills = 0
  const e = enemyAt(plan.c)
  switch (plan.kind) {
    case 'wait': waitTurn(); break
    case 'move': move(plan.c); break
    case 'leap': leap(plan.c); break
    case 'bash': bash(e); break
    case 'throw': throwSpear(e); break
  }
}

let lastAct = null
function commit(plan) {
  pinned = null
  const before = [...G.enemies]
  perform(plan)
  lastAct = { gone: before.filter((e) => !G.enemies.includes(e)).map((e) => e.id), pos: { q: G.player.q, r: G.player.r } }
  const k = G.actKills
  if (k >= 2) {
    G.favor += k - 1; G.stats.favorEarned += k - 1
    const c = G.player
    later(0.12, () => { const pp = px(c.q, c.r); parts.text(pp.x, pp.y - 34, `${k}× COMBO +${k - 1}✦`, { color: '#ffd84a', size: 18 }); sfx.coin() })
  }
  G.stats.bestCombo = Math.max(G.stats.bestCombo, k)
  const bd = bountyDef()
  if (bd && bd.combo && k >= bd.combo) bountyDone()
  if (bd && bd.noLeap && plan.kind === 'leap') bountyFail()
  if (bd && bd.noBash && plan.kind === 'bash') bountyFail()
  if (plan.kind === 'move' || plan.kind === 'leap') {
    const cell = cellAt(G.player)
    if (cell.type === 'stairs') { setBusy(0.4); later(0.36, descend); return }
    if (cell.type === 'altar') { cell.type = 'floor'; setBusy(0.25); later(0.2, () => openAltar(() => endTurn())); return }
  }
  endTurn()
}

function strike(e, delay = 0, how = 'stab') {
  if (!G.enemies.includes(e)) return
  e.hp--
  if (e.hp <= 0) return kill(e, delay, how)
  if (SIM) { SIM.hits.set(e.src, (SIM.hits.get(e.src) || 0) + 1); return }
  const p = px(e.q, e.r)
  later(delay, () => { e.hitT = now; parts.burst(p.x, p.y, 12, { color: ['#fff', TYPES[e.type].color], speed: 190, life: 0.35 }); parts.text(p.x, p.y - 26, 'CRACK', { color: '#cfe8ff', size: 13 }); shake.add(5); sfx.hit(); buzz(12); freeze(0.05) })
}

function kill(e, delay = 0, how = 'stab') {
  if (!G.enemies.includes(e)) return
  G.enemies = G.enemies.filter((x) => x !== e)
  G.kills++; G.actKills = (G.actKills || 0) + 1
  const gain = e.raised ? 0 : 1 + (G.up.tithe ? 1 : 0) // raised dead are not worth farming
  G.favor += gain; G.stats.favorEarned += gain
  if (how === 'lava') G.stats.lava++
  if (how === 'lunge') { G.stats.lunges++; if (G.up.momentum && G.leapCd > 0) G.leapCd-- }
  if (G.up.blood) { G.bloodCount++; if (G.bloodCount % 6 === 0 && G.hp < G.maxHp) { G.hp++; later(delay, () => { const pp = px(G.player.q, G.player.r); parts.text(pp.x, pp.y - 20, '+1 ♥', { color: '#ff7a9a' }) }) } }
  if (SIM) { SIM.kills.add(e.src); SIM.hows.push(how); return }
  bountyKill(how)
  const boss = TYPES[e.type].boss
  if (boss) {
    G.stats.bosses++
    for (const c of G.cells.values()) if (c.type === 'sealed') c.type = 'stairs'
  }
  const p = px(e.q, e.r), col = TYPES[e.type].color
  later(delay, () => {
    parts.burst(p.x, p.y, boss ? 60 : 20, { color: [col, '#fff'], speed: boss ? 340 : 230, life: boss ? 0.9 : 0.5, size: 4 })
    parts.ring(p.x, p.y, { color: col, size: size * (boss ? 3 : 1.25) })
    if (gain) parts.text(p.x, p.y - 12, `+${gain}✦`, { color: '#ffd84a', size: 13, vy: -70 })
    shake.add(boss ? 18 : 6); sfx.kill(); buzz(boss ? 120 : 18); freeze(boss ? 0.25 : 0.06)
    if (boss) { sfx.win(); banner('WARDEN FELLED', 'the stairs open') }
  })
  vfx({ t0: now + delay, dur: 0.28, draw(c, t) { c.save(); c.globalAlpha = 1 - t; c.translate(p.x, p.y - t * 10); c.rotate(t * 0.6); c.scale(1 + t * 0.4, 1 - t * 0.7); enemyShape(c, e, size * 0.42, '#fff'); c.restore() } })
}

function stun(e, n) { e.stun = Math.max(e.stun, n); e.charge = 0; if (SIM) SIM.stuns.add(e.src) }

function pickupSpear() {
  const p = G.player
  if (!G.spear.held && p.q === G.spear.q && p.r === G.spear.r) { G.spear.held = true; snd('pickup') }
}

function waitTurn() {
  snd('click')
  if (G.up.whirl && G.spear.held) {
    const p = G.player
    for (const e of [...G.enemies]) if (dist(e, p) === 1) { stabFx(p, e); strike(e, 0.06, 'whirl'); if (SIM) SIM.stab = true }
    const pp = px(p.q, p.r)
    vfx({ t0: now, dur: 0.22, draw(c, t) { c.strokeStyle = `rgba(232,217,176,${1 - t})`; c.lineWidth = 5; c.beginPath(); c.arc(pp.x, pp.y, size * (0.6 + t * 0.8), t * 6, t * 6 + 4.5); c.stroke() } })
  }
}

function move(c) {
  const p = G.player, from = { q: p.q, r: p.r }, d = lineDir(from, c)
  const before = G.enemies.filter((e) => dist(e, from) === 1)
  p.q = c.q; p.r = c.r
  G.face = DIRS.indexOf(d)
  setView(p, c.q, c.r, 0, 0.1)
  snd('step')
  if (G.spear.held) {
    let tgt = enemyAt(add(c, d))
    if (!tgt && G.up.lunge2 && walkable(add(c, d))) tgt = enemyAt(add(c, d, 2))
    if (tgt && !before.includes(tgt)) { lungeFx(c, tgt); strike(tgt, 0.08, 'lunge'); if (SIM) SIM.lunge = true }
    for (const e of before) if (G.enemies.includes(e) && dist(e, c) === 1) { stabFx(c, e); strike(e, 0.08, 'stab'); if (SIM) SIM.stab = true }
  }
  pickupSpear()
}

function leap(c) {
  const p = G.player
  const from = px(p.q, p.r)
  p.q = c.q; p.r = c.r
  setView(p, c.q, c.r, 0, 0.22, size * 1.1)
  snd('dash')
  G.leapCd = G.leapMax + 1
  vfx({ t0: now, dur: 0.3, draw(cx, t) { const to = px(c.q, c.r); cx.strokeStyle = `rgba(143,211,255,${0.5 * (1 - t)})`; cx.lineWidth = size * 0.5 * (1 - t); cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(from.x, from.y); cx.quadraticCurveTo((from.x + to.x) / 2, (from.y + to.y) / 2 - size * 1.6, to.x, to.y); cx.stroke() } })
  later(0.22, () => { const pp = px(c.q, c.r); parts.ring(pp.x, pp.y, { color: '#8fd3ff', size: size * 2.2, width: 4 }); parts.burst(pp.x, pp.y + size * 0.3, 14, { color: '#8fd3ff', speed: 160, life: 0.35 }); shake.add(7); sfx.hit(); buzz(20) })
  for (const e of [...G.enemies]) if (dist(e, c) === 1) {
    if (G.up.quake) strike(e, 0.24, 'quake')
    else stun(e, 1)
  }
  pickupSpear()
}

function bash(e) {
  const p = G.player, d = lineDir(p, e)
  G.face = DIRS.indexOf(d)
  G.bashCd = G.bashMax + 1
  snd('block')
  const pp = px(p.q, p.r), ep = px(e.q, e.r)
  later(0, () => { parts.burst((pp.x + ep.x) / 2, (pp.y + ep.y) / 2, 12, { color: '#cfe8ff', speed: 170, life: 0.3 }); shake.add(5); buzz(20) })
  // the player shoves forward and back
  if (!SIM) { const v = p.view; v.fq = p.q + d[0] * 0.3; v.fr = p.r + d[1] * 0.3; v.q = p.q; v.r = p.r; v.t0 = now; v.dur = 0.14; v.arc = 0 }
  if (G.up.shock) for (const o of [...G.enemies]) if (o !== e && dist(o, p) === 1) stun(o, 1)
  if (TYPES[e.type].boss) {
    stun(e, 1); bounce(e, d)
    later(0.02, () => { parts.text(ep.x, ep.y - 30, 'CLANG', { color: '#ffcf5a', size: 16 }); sfx.parry() })
    return
  }
  const to = add(e, d), cell = cellAt(to), other = enemyAt(to)
  if (!cell) { stun(e, 2); bounce(e, d) }
  else if (cell.type === 'lava') {
    e.q = to.q; e.r = to.r; setView(e, to.q, to.r, 0, 0.12)
    if (SIM) SIM.pushes.set(e.src, to)
    kill(e, 0.12, 'lava')
    later(0.12, () => { const lp = px(to.q, to.r); parts.burst(lp.x, lp.y, 22, { color: ['#ff6a00', '#ffd000'], speed: 150, grav: -200, life: 0.7 }); parts.text(lp.x, lp.y - 22, 'SIZZLE', { color: '#ffae3d' }) })
  } else if (other) {
    if (G.up.crush) {
      strike(e, 0.05, 'crush'); strike(other, 0.1, 'crush')
      for (const x of [e, other]) if (G.enemies.includes(x)) stun(x, 2)
      bounce(e, d)
    } else { stun(e, 2); stun(other, 2); bounce(e, d) }
  } else {
    e.q = to.q; e.r = to.r; stun(e, 1); setView(e, to.q, to.r, 0, 0.12)
    if (SIM) SIM.pushes.set(e.src, to)
  }
}
function bounce(e, d) {
  if (SIM) return
  const v = e.view
  v.fq = e.q + d[0] * 0.35; v.fr = e.r + d[1] * 0.35; v.q = e.q; v.r = e.r; v.t0 = now; v.dur = 0.15; v.arc = 0
}

function throwSpear(e) {
  const p = G.player, d = lineDir(p, e)
  G.face = DIRS.indexOf(d)
  const a = px(p.q, p.r), b = px(e.q, e.r)
  snd('swing')
  vfx({ t0: now, dur: 0.12, draw(c, t) { const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t; spearLine(c, x - (b.x - a.x) * 0.15, y - (b.y - a.y) * 0.15, x, y) } })
  const pos = { q: e.q, r: e.r }
  strike(e, 0.12, 'throw')
  let land = pos
  if (G.enemies.includes(e)) land = add(pos, d, -1)
  else if (G.up.pierce) {
    const behind = enemyAt(add(pos, d))
    if (behind) { strike(behind, 0.16, 'throw'); if (!G.enemies.includes(behind)) land = add(pos, d) }
  }
  setBusy(0.16)
  if (G.up.recall) {
    G.spear.held = true
    vfx({ t0: now + 0.14, dur: 0.14, draw(c, t) { const x = b.x + (a.x - b.x) * t, y = b.y + (a.y - b.y) * t; spearLine(c, x, y, x + (b.x - a.x) * 0.15, y + (b.y - a.y) * 0.15) } })
  } else { G.spear.held = false; G.spear.q = land.q; G.spear.r = land.r }
}

function lungeFx(c, e) {
  const a = px(c.q, c.r), b = px(e.q, e.r)
  vfx({ t0: now + 0.05, dur: 0.14, draw(cx, t) { cx.strokeStyle = `rgba(255,255,255,${1 - t})`; cx.lineWidth = 7 * (1 - t); cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x + (b.x - a.x) * 0.3, b.y + (b.y - a.y) * 0.3); cx.stroke() } })
  later(0.06, () => parts.text(b.x, b.y - 24, 'LUNGE', { color: '#8fd3ff', size: 14 }))
}
function stabFx(c, e) {
  const a = px(c.q, c.r), b = px(e.q, e.r)
  vfx({ t0: now + 0.05, dur: 0.1, draw(cx, t) { cx.strokeStyle = `rgba(255,240,200,${1 - t})`; cx.lineWidth = 5; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(a.x + (b.x - a.x) * (0.4 + 0.6 * t), a.y + (b.y - a.y) * (0.4 + 0.6 * t)); cx.stroke() } })
}

function descend() {
  if (!G.hurtFloor && G.depth > 0) {
    G.favor += 2; G.stats.favorEarned += 2
    toast('Flawless floor · +2✦')
  }
  bumpBest()
  if (G.depth === 12 && !G.won) { G.won = true; save.set('wins', save.get('wins', 0) + 1); sfx.win(); save.del('run'); showWin(); return }
  nextFloor()
}

// ---------- enemy phase ----------
function endTurn() {
  G.turns++
  let t = Math.max(busyUntil, now) - now + 0.05
  const p = G.player
  for (const b of [...G.bombs]) {
    b.fuse--
    if (b.fuse > 0) continue
    G.bombs = G.bombs.filter((x) => x !== b)
    const bp = px(b.q, b.r)
    later(t, () => { parts.burst(bp.x, bp.y, 30, { color: ['#ffae3d', '#ff4d1a', '#fff3b0'], speed: 260, life: 0.5, size: 5 }); parts.ring(bp.x, bp.y, { color: '#ffae3d', size: size * 2.6, width: 6 }); shake.add(10); sfx.boom(); buzz(40) })
    if (dist(b, p) <= 1 && !G.up.ward) hurt(t)
    for (const e of [...G.enemies]) if (dist(e, b) <= 1) strike(e, t, 'bomb')
    t += 0.1
  }
  // every attack is decided against the board as it stands now, which is what the red tiles showed
  const hitters = new Set(G.enemies.filter((e) => threatens(e, p)))
  const order = [...G.enemies].sort((a, b) => dist(a, p) - dist(b, p))
  for (const e of order) {
    if (!G.enemies.includes(e) || G.over) continue
    if (e.stun > 0) { e.stun--; continue }
    if (e.cd > 0) e.cd--
    t = act(e, hitters.has(e), t)
  }
  setBusy(t + 0.05)
  if (G.leapCd > 0) G.leapCd--
  if (G.bashCd > 0) G.bashCd--
  { const B = G.bounty; if (B && B.limit && !B.done && G.turns - G.floorTurn0 > B.limit && G.enemies.length) bountyFail() }
  if (!G.cleared && G.enemies.length === 0 && !G.over) {
    G.cleared = true
    const heal = G.hp < G.maxHp
    if (heal) G.hp++
    G.favor += 2; G.stats.favorEarned += 2
    bountyClear()
    later(t, () => { const pp = px(G.player.q, G.player.r); parts.text(pp.x, pp.y - 30, heal ? 'CLEARED +1 ♥ +2✦' : 'CLEARED +2✦', { color: '#7dffb0', size: 17 }); sfx.coin() })
  }
  persist()
}

const cdAfter = (e) => TYPES[e.type].cd + (TYPES[e.type].cd ? 1 : 0)
function act(e, hits, t) {
  const p = G.player
  if (hits) { attack(e, t); e.cd = cdAfter(e); return t + 0.14 }
  switch (e.type) {
    case 'warden':
      if (e.cd === 0 && dist(e, p) === 1) {
        e.charge = 1
        later(t, () => { const ep = px(e.q, e.r); parts.text(ep.x, ep.y - size, '!!', { color: '#ff5050', size: 22 }); sfx.block(); shake.add(3) })
        return t + 0.12
      }
      if (G.depth >= 12 && --e.sum <= 0 && summon(e, t)) { e.sum = 5; return t + 0.12 }
      break
    case 'warlock':
      if (e.cd === 0) { e.cd = summon(e, t) ? 4 : 1; return t + 0.12 }
      break
    case 'bomber':
      if (e.cd === 0 && canAttackFrom(e, p) && !bombAt(p)) { lob(e, t); e.cd = cdAfter(e); return t + 0.14 }
      break
    case 'brute':
      e.slowT ^= 1
      if (e.slowT) return t
      break
  }
  const to = stepFor(e)
  if (to) { e.q = to.q; e.r = to.r; setView(e, to.q, to.r, t, 0.1); t += 0.03 }
  return t
}

function summon(e, t) {
  if (G.enemies.length >= 14) return false
  const p = G.player
  const opts = DIRS.map((d) => add(e, d)).filter((c) => walkable(c) && !enemyAt(c) && !same(c, p) && !['stairs', 'sealed', 'altar'].includes(cellAt(c).type))
  if (!opts.length) return false
  opts.sort((a, b) => (dist(a, p) <= 1) - (dist(b, p) <= 1))
  const c = opts[0]
  const m = makeEnemy('foot', c, { stun: 1, born: now + t, raised: true })
  G.enemies.push(m)
  later(t, () => { const a = px(e.q, e.r), b = px(c.q, c.r); parts.ring(b.x, b.y, { color: TYPES[e.type].color, size: size * 1.4, width: 4 }); parts.burst(a.x, a.y, 12, { color: TYPES[e.type].color, speed: 120, life: 0.4 }); sfx.zap() })
  return true
}

function lob(e, t) {
  const p = G.player, a = px(e.q, e.r), b = px(p.q, p.r)
  vfx({ t0: now + t, dur: 0.3, draw(c, k) { const x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k - Math.sin(Math.PI * k) * size * 2; c.fillStyle = '#222'; c.beginPath(); c.arc(x, y, size * 0.25, 0, 7); c.fill(); c.strokeStyle = '#ffae3d'; c.lineWidth = 2; c.stroke() } })
  G.bombs.push({ q: p.q, r: p.r, fuse: 2, shown: now + t + 0.3 })
}

function attack(e, t) {
  const p = G.player, col = TYPES[e.type].color
  const a = px(e.q, e.r), b = px(p.q, p.r)
  const nudge = (d) => later(t, () => { const v = e.view; v.fq = e.q + d[0] * 0.45; v.fr = e.r + d[1] * 0.45; v.q = e.q; v.r = e.r; v.t0 = now; v.dur = 0.16; v.arc = 0; sfx.swing() })
  switch (e.type) {
    case 'foot': case 'brute': nudge(lineDir(e, p)); hurt(t + 0.06); break
    case 'archer':
      vfx({ t0: now + t, dur: 0.12, draw(c, k) { const x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k; c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.moveTo(x - (b.x - a.x) * 0.12, y - (b.y - a.y) * 0.12); c.lineTo(x, y); c.stroke() } })
      later(t, () => sfx.swing()); hurt(t + 0.12); break
    case 'wizard':
      vfx({ t0: now + t, dur: 0.3, draw(c, k) { c.strokeStyle = col; c.globalAlpha = 1 - k; c.lineWidth = 10 * (1 - k) + 2; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); c.globalAlpha = 1 } })
      later(t, () => sfx.zap()); hurt(t + 0.05); break
    case 'hound': {
      if (dist(e, p) === 2) {
        const m = pounceTile(e, p)
        if (m) { e.q = m.q; e.r = m.r; setView(e, m.q, m.r, t, 0.14, size * 0.6); t += 0.12 }
      }
      if (dist(e, p) <= 1) { nudge(lineDir(e, p)); hurt(t + 0.06) }
      break
    }
    case 'warden': {
      e.charge = 0
      later(t, () => { parts.ring(a.x, a.y, { color: '#ffcf5a', size: size * 2.8, width: 8 }); parts.burst(a.x, a.y, 30, { color: ['#ffcf5a', '#fff'], speed: 260, life: 0.45 }); shake.add(14); sfx.boom(); buzz(60) })
      hurt(t + 0.04)
      for (const o of [...G.enemies]) if (o !== e && dist(o, e) === 1) strike(o, t + 0.04, 'slam')
      break
    }
  }
}

function hurt(t) {
  if (G.over) return
  if (G.aegis) {
    G.aegis = false
    later(t, () => { const pp = px(G.player.q, G.player.r); parts.ring(pp.x, pp.y, { color: '#ffe9a0', size: size * 1.3, width: 5 }); parts.text(pp.x, pp.y - 26, 'AEGIS', { color: '#ffe9a0', size: 15 }); sfx.parry() })
    return
  }
  G.hp--; G.hurtFloor = true; G.stats.damage++
  const dead = G.hp <= 0
  later(t, () => {
    const pp = px(G.player.q, G.player.r)
    parts.burst(pp.x, pp.y, 16, { color: ['#ff3355', '#fff'], speed: 200, life: 0.4 })
    shake.add(12); hpFlash = 1; sfx.hurt(); buzz(80); freeze(0.08)
    if (dead) gameOver()
  })
  if (dead) { G.over = true; busyUntil = now + 10; save.del('run') }
}

function stepFor(e) {
  const p = G.player
  const opts = [{ q: e.q, r: e.r }]
  for (const d of DIRS) {
    const c = add(e, d)
    if (!walkable(c) || enemyAt(c) || same(c, p)) continue
    const ty = cellAt(c).type
    if (ty === 'stairs' || ty === 'sealed') continue
    opts.push(c)
  }
  const score = (c) => {
    const d = dist(c, p)
    switch (e.type) {
      case 'archer': case 'wizard': {
        const lined = d >= 2 && d <= 5 && lineDir(c, p) && clearBetween(c, p, e)
        return (lined ? 0 : 6) + Math.abs(d - 3) + (d <= 1 ? 8 : 0)
      }
      case 'bomber': return Math.abs(d - 3) + (d <= 1 ? 6 : 0)
      case 'hound': return Math.abs(d - 2) + (d <= 1 ? 3 : 0)
      case 'warlock': return Math.abs(d - 4) + (d <= 2 ? 5 : 0)
    }
    return d
  }
  let best = null, bs = Infinity
  for (const c of opts) { const s = score(c) + rnd() * 0.3; if (s < bs) { bs = s; best = c } }
  if (!best || same(best, e)) return null
  return best
}

// ---------- overlays ----------
function openAltar(done) {
  picking = true
  const offers = shuffle(BLESSINGS.filter((b) => b.ok(G))).slice(0, 3)
  const bought = new Set()
  sfx.power()
  const render = () => {
    $('#altar-favor').textContent = `You have ${G.favor} ✦ favor · ${G.hp}/${G.maxHp} ♥`
    const box = $('#altar-choices'); box.innerHTML = ''
    const row = (title, cost, text, can, buy) => {
      const el = document.createElement('button')
      el.className = 'choice'; el.disabled = !can
      el.innerHTML = `<b>${title}<span class="cost">${cost}✦</span></b>${text}`
      el.onclick = () => { buy(); sfx.coin(); render() }
      box.appendChild(el)
    }
    for (const b of offers) {
      if (bought.has(b)) { const el = document.createElement('div'); el.className = 'choice taken'; el.innerHTML = `<b>${b.name} ✓</b>${b.text}`; box.appendChild(el); continue }
      row(b.name, b.cost, b.text, G.favor >= b.cost, () => { G.favor -= b.cost; b.apply(G); G.taken.push(b.name); bought.add(b) })
    }
    row('Mend', MEND_COST, 'Heal 1 heart. Can be bought again.', G.favor >= MEND_COST && G.hp < G.maxHp, () => { G.favor -= MEND_COST; G.hp++ })
  }
  altarApi = { offers, buy(i) { const b = offers[i]; if (b && !bought.has(b) && G.favor >= b.cost) { G.favor -= b.cost; b.apply(G); G.taken.push(b.name); bought.add(b); render(); return true } return false }, leave }
  function leave() { $('#altar').hidden = true; picking = false; altarApi = null; done() }
  $('#altar-leave').onclick = () => { sfx.click(); leave() }
  render()
  $('#altar').hidden = false
}
let altarApi = null

const scoreOf = () => G.depth * 100 + G.kills * 10 + G.stats.bosses * 500 + (G.won ? 1000 : 0)
function bumpBest() {
  save.set('best', Math.max(save.get('best', 0), G.depth))
  const k = 'score-' + (G.daily ? 'daily-' + G.seed : G.oath)
  save.set(k, Math.max(save.get(k, 0), scoreOf()))
}
function gameOver() {
  sfx.lose()
  const prevBest = save.get('best', 0)
  bumpBest()
  if (G.daily) save.set('daily-' + G.seed, Math.max(save.get('daily-' + G.seed, 0), G.depth))
  const unlocked = OATHS.filter((o) => o.unlock > prevBest && o.unlock <= save.get('best', 0))
  setTimeout(() => {
    const oath = OATHS.find((o) => o.id === G.oath)
    $('#over-text').textContent = `${oath.name} fell on depth ${G.depth}${G.daily ? ' · daily dive' : ''}`
    fillStats($('#over-stats'))
    const k = 'score-' + (G.daily ? 'daily-' + G.seed : G.oath)
    $('#over-best').textContent = `Score ${scoreOf()} · best ${save.get(k, 0)} · deepest ever ${save.get('best', 0)}`
    $('#over-unlock').textContent = unlocked.map((o) => `New oath unlocked: ${o.name}!`).join(' ')
    $('#over').hidden = false
  }, 750)
}
function fillStats(el) {
  const s = G.stats
  const rows = [['Depth', G.depth], ['Kills', G.kills], ['Bounties', s.bounties || 0], ['Best combo', s.bestCombo + '×'], ['Lava kills', s.lava], ['Lunge kills', s.lunges], ['Favor earned', s.favorEarned + '✦'], ['Hits taken', s.damage], ['Turns', G.turns]]
  el.innerHTML = rows.map(([a, b]) => `<span>${a}</span><b>${b}</b>`).join('') + (G.taken.length ? `<span class="wide">${G.taken.join(' · ')}</span>` : '')
}
function showWin() {
  $('#win-text').textContent = `You carried the spear to the Ember. ${G.kills} kills in ${G.turns} turns. The dark goes deeper — keep diving for a record?`
  fillStats($('#win-stats'))
  $('#win').hidden = false
}
function toast(s) { if (s) flashMsg = { s, t: now } }
let bannerMsg = null
function banner(s, sub = '') { bannerMsg = { s, sub, t: now } }

// ---------- drawing ----------
function hexPath(c, x, y, s) {
  c.beginPath()
  for (let i = 0; i < 6; i++) { const a = Math.PI / 180 * (60 * i - 30); const X = x + s * Math.cos(a), Y = y + s * Math.sin(a); i ? c.lineTo(X, Y) : c.moveTo(X, Y) }
  c.closePath()
}
function spearLine(c, x1, y1, x2, y2) {
  c.strokeStyle = '#e8d9b0'; c.lineWidth = 3; c.lineCap = 'round'
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke()
  const a = Math.atan2(y2 - y1, x2 - x1)
  c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x2 + Math.cos(a) * 6, y2 + Math.sin(a) * 6); c.lineTo(x2 + Math.cos(a + 2.4) * 5, y2 + Math.sin(a + 2.4) * 5); c.lineTo(x2 + Math.cos(a - 2.4) * 5, y2 + Math.sin(a - 2.4) * 5); c.closePath(); c.fill()
}
const shown = () => (hold && hold.pv ? hold : pinned && pinned.pv ? pinned : null)

function draw() {
  const c = ctx
  c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0)
  const z = G ? zoneOf(G.depth) : ZONES[0]
  const g = c.createRadialGradient(V.w / 2, V.h * 0.45, 10, V.w / 2, V.h * 0.45, Math.max(V.w, V.h) * 0.8)
  g.addColorStop(0, z.bg0); g.addColorStop(1, z.bg1)
  c.fillStyle = g; c.fillRect(0, 0, V.w, V.h)
  if (!G) return
  c.save(); c.translate(shake.x, shake.y)
  const H = shown()
  const pv = H ? H.pv : null
  const ready = now >= busyUntil && !G.over && !picking
  const threats = G.over || !ready ? new Map() : pv ? pv.threats : threatMap()
  const p = G.player
  // tiles: sides first so tops overlap cleanly
  const drop = (cell) => { const k = clamp((now - G.floorT0 - dist(cell, CENTER) * 0.04) / 0.3, 0, 1); return { k, y: (1 - ease.outBack(k)) * -size * 1.2 } }
  for (const cell of G.cells.values()) {
    if (cell.type === 'lava') continue
    const { k, y: dy } = drop(cell); if (!k) continue
    const { x, y } = px(cell.q, cell.r)
    c.globalAlpha = k; c.fillStyle = z.side; hexPath(c, x, y + dy + size * 0.18, size * 0.95); c.fill()
  }
  c.globalAlpha = 1
  for (const cell of G.cells.values()) {
    const { k, y: dy } = drop(cell); if (!k) continue
    const { x, y: y0 } = px(cell.q, cell.r)
    const y = y0 + dy
    c.globalAlpha = k
    hexPath(c, x, y, size * 0.95)
    if (cell.type === 'lava') {
      const gl = 0.5 + 0.5 * Math.sin(now * 2 + cell.q * 1.3 + cell.r * 0.7)
      c.fillStyle = `rgb(${150 + gl * 60},${40 + gl * 30},20)`; c.fill()
      c.fillStyle = `rgba(255,200,60,${0.25 + gl * 0.2})`; c.beginPath(); c.arc(x + Math.sin(now + cell.q) * size * 0.2, y + Math.cos(now * 1.3 + cell.r) * size * 0.2, size * 0.18, 0, 7); c.fill()
      c.globalAlpha = 1
      continue
    }
    const th = threats.get(key(cell.q, cell.r))
    c.fillStyle = (cell.q + cell.r * 2) % 3 === 0 ? z.a : z.b
    c.fill()
    c.strokeStyle = 'rgba(255,255,255,.04)'; c.lineWidth = 1; c.stroke()
    if (th) { c.fillStyle = `rgba(255,50,80,${0.17 + 0.08 * Math.sin(now * 5) + 0.08 * th})`; hexPath(c, x, y, size * 0.95); c.fill() }
    if (ready && !H) {
      const d = dist(cell, p)
      if (d === 1 && !enemyAt(cell)) { c.strokeStyle = 'rgba(140,200,255,.32)'; c.lineWidth = 2; hexPath(c, x, y, size * 0.8); c.stroke() }
      else if (d === 2 && G.leapCd === 0 && !enemyAt(cell)) { c.strokeStyle = 'rgba(140,200,255,.12)'; c.setLineDash([3, 4]); c.lineWidth = 1.5; hexPath(c, x, y, size * 0.75); c.stroke(); c.setLineDash([]) }
    }
    if (cell.type === 'stairs') {
      c.fillStyle = '#0a0910'; hexPath(c, x, y, size * 0.7); c.fill()
      for (let i = 0; i < 3; i++) { c.fillStyle = `rgba(160,220,255,${0.55 - i * 0.14})`; c.fillRect(x - size * 0.45 + i * size * 0.1, y - size * 0.3 + i * size * 0.22, size * 0.9 - i * size * 0.2, size * 0.12) }
    }
    if (cell.type === 'sealed') {
      c.fillStyle = '#0a0910'; hexPath(c, x, y, size * 0.7); c.fill()
      c.strokeStyle = `rgba(255,207,90,${0.4 + 0.2 * Math.sin(now * 3)})`; c.lineWidth = 2; hexPath(c, x, y, size * 0.55); c.stroke()
      c.beginPath(); c.moveTo(x - size * 0.3, y - size * 0.3); c.lineTo(x + size * 0.3, y + size * 0.3); c.moveTo(x + size * 0.3, y - size * 0.3); c.lineTo(x - size * 0.3, y + size * 0.3); c.stroke()
    }
    if (cell.type === 'altar') {
      const gl = 0.6 + 0.4 * Math.sin(now * 3)
      c.fillStyle = `rgba(255,216,74,${0.2 * gl})`; c.beginPath(); c.arc(x, y, size * 0.75, 0, 7); c.fill()
      c.fillStyle = '#ffd84a'; c.beginPath(); c.moveTo(x, y - size * 0.45); c.lineTo(x + size * 0.3, y); c.lineTo(x, y + size * 0.45); c.lineTo(x - size * 0.3, y); c.closePath(); c.fill()
    }
    if (th && ready) { c.fillStyle = 'rgba(255,110,125,.85)'; c.font = `bold ${Math.round(size * 0.36)}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!'.repeat(Math.min(th, 3)), x, y + size * 0.55) }
    c.globalAlpha = 1
  }
  // the tile being previewed
  if (H && H.c) {
    const { x, y } = px(H.c.q, H.c.r)
    c.strokeStyle = H.pv.eff ? '#ff6b7d' : '#8fd3ff'; c.lineWidth = 3; hexPath(c, x, y, size * 0.9); c.stroke()
  }
  // bombs
  for (const b of G.bombs) {
    if (now < b.shown) continue
    const { x, y } = px(b.q, b.r)
    if (b.fuse === 1) for (const d of [[0, 0], ...DIRS]) { const q = b.q + d[0], r = b.r + d[1]; if (!G.cells.get(key(q, r))) continue; const pp = px(q, r); c.fillStyle = `rgba(255,150,40,${0.15 + 0.12 * Math.sin(now * 12)})`; hexPath(c, pp.x, pp.y, size * 0.9); c.fill() }
    c.fillStyle = '#18161f'; c.beginPath(); c.arc(x, y, size * 0.32, 0, 7); c.fill()
    c.strokeStyle = b.fuse === 1 ? '#ff5533' : '#ffae3d'; c.lineWidth = 2.5; c.stroke()
    c.fillStyle = '#fff'; c.font = `bold ${Math.round(size * 0.35)}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(b.fuse, x, y + 1)
  }
  // spear on the floor
  const sp = pv ? pv.spear : G.spear
  if (!sp.held && (pv || ready || !G.spear.held)) { const { x, y } = px(sp.q, sp.r); const bob = Math.sin(now * 4) * 2; c.globalAlpha = pv && G.spear.held ? 0.5 : 1; spearLine(c, x - size * 0.4, y + size * 0.3 + bob, x + size * 0.4, y - size * 0.3 + bob); c.globalAlpha = 1 }
  // aim lines of ranged attackers
  if (ready) {
    const aims = pv ? pv.aims : aimLines(p)
    c.setLineDash([6, 6]); c.lineDashOffset = -now * 30
    for (const a of aims) { const A = px(a.from.q, a.from.r), B = px(a.to.q, a.to.r); c.strokeStyle = a.col; c.globalAlpha = 0.55; c.lineWidth = 2; c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(B.x, B.y); c.stroke() }
    c.setLineDash([]); c.globalAlpha = 1
  }
  for (const e of G.enemies) drawEnemy(c, e, ready, pv)
  drawPlayer(c, pv)
  for (const f of fx) if (f.draw && now >= f.t0 && now <= f.t0 + f.dur) f.draw(c, (now - f.t0) / f.dur)
  parts.draw(c)
  c.restore()
  drawHud(c, H, ready)
}

function enemyShape(c, e, s, fill) {
  c.fillStyle = fill
  c.beginPath()
  switch (e.type) {
    case 'foot': c.rect(-s * 0.75, -s * 0.75, s * 1.5, s * 1.5); break
    case 'brute': c.rect(-s * 0.95, -s * 0.85, s * 1.9, s * 1.7); break
    case 'archer': c.moveTo(0, -s); c.lineTo(s * 0.9, s * 0.75); c.lineTo(-s * 0.9, s * 0.75); c.closePath(); break
    case 'wizard': c.moveTo(0, -s * 1.1); c.lineTo(s * 0.8, 0); c.lineTo(0, s * 1.0); c.lineTo(-s * 0.8, 0); c.closePath(); break
    case 'hound': c.moveTo(-s * 0.9, s * 0.6); c.lineTo(-s * 0.7, -s * 0.9); c.lineTo(-s * 0.2, -s * 0.4); c.lineTo(s * 0.2, -s * 0.4); c.lineTo(s * 0.7, -s * 0.9); c.lineTo(s * 0.9, s * 0.6); c.closePath(); break
    case 'warlock': for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + now * 0.8; const rr = i % 2 ? s * 0.55 : s * 1.0; i ? c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr) } c.closePath(); break
    case 'warden': for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i - Math.PI / 6; i ? c.lineTo(Math.cos(a) * s * 1.35, Math.sin(a) * s * 1.35) : c.moveTo(Math.cos(a) * s * 1.35, Math.sin(a) * s * 1.35) } c.closePath(); break
    default: c.arc(0, 0, s * 0.85, 0, 7)
  }
  c.fill()
}

function drawEnemy(c, e, ready, pv) {
  const vp = viewPos(e.view), { x, y: y0 } = px(vp.q, vp.r)
  const t = TYPES[e.type], s = size * 0.42
  const spawn = clamp((now - e.born) / 0.3, 0, 1)
  if (spawn <= 0) return
  const dies = pv && pv.kills.has(e), cracks = pv && pv.hits.get(e), stuns = pv && pv.stuns.has(e) && !dies
  const jit = dies ? Math.sin(now * 40) * 1.5 : 0
  const y = y0 - vp.lift + Math.sin(now * 3 + e.id) * 1.2
  c.save(); c.translate(x + jit, y); c.scale(ease.outBack(spawn), ease.outBack(spawn))
  c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(0, s * 0.9, s * 0.9, s * 0.3, 0, 0, 7); c.fill()
  if (e.type === 'warden' && e.charge) { c.translate(0, -2 - Math.abs(Math.sin(now * 14)) * 2) }
  if (e.raised) c.globalAlpha = 0.8
  enemyShape(c, e, s, e.stun ? '#777' : t.color)
  c.lineWidth = 2; c.strokeStyle = e.raised ? '#4fe3cf' : 'rgba(0,0,0,.45)'; c.stroke(); c.globalAlpha = 1
  if (now - e.hitT < 0.12) { c.globalAlpha = 0.85; enemyShape(c, e, s, '#fff'); c.globalAlpha = 1 }
  if (e.maxHp > 1 && e.hp < e.maxHp) { c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-s * 0.5, -s * 0.6); c.lineTo(-s * 0.1, -s * 0.1); c.lineTo(-s * 0.3, s * 0.2); c.lineTo(s * 0.2, s * 0.6); c.stroke() }
  // eyes look at the player
  const pp = G.player, ang = Math.atan2((pp.r - e.r) * 1.5, (pp.q + pp.r / 2) - (e.q + e.r / 2) + 0.0001)
  c.fillStyle = e.type === 'warden' && e.charge ? '#ff2020' : '#111'
  for (const sx of [-0.28, 0.28]) { c.beginPath(); c.arc(sx * s + Math.cos(ang) * 2, -s * 0.1 + Math.sin(ang) * 2, s * 0.13, 0, 7); c.fill() }
  if (e.type === 'warden') { // hammer, raised when charging
    c.save(); c.rotate(e.charge ? -0.9 : 0.5); c.fillStyle = '#5a4a2a'; c.fillRect(s * 0.9, -s * 1.6, s * 0.18, s * 1.6); c.fillStyle = '#cfc6b0'; c.fillRect(s * 0.6, -s * 1.9, s * 0.8, s * 0.45); c.restore()
  }
  c.restore()
  // status above head
  const top = y - s * (e.type === 'warden' ? 1.9 : 1.45)
  c.textAlign = 'center'; c.textBaseline = 'middle'
  if (e.maxHp > 1) for (let i = 0; i < e.maxHp; i++) { const w = 7, gx = x - (e.maxHp * (w + 2)) / 2 + i * (w + 2); c.fillStyle = i < e.hp ? (cracks && i >= e.hp - cracks ? `rgba(255,255,255,${0.4 + 0.4 * Math.sin(now * 12)})` : '#ff5a6e') : 'rgba(255,255,255,.18)'; c.fillRect(gx, top + 8, w, 4) }
  if (e.stun) { c.fillStyle = '#ffe66b'; c.font = `bold ${Math.round(size * 0.35)}px system-ui`; c.fillText('✶'.repeat(e.stun), x, top) }
  else if (e.type === 'warlock' || (e.type === 'warden' && G.depth >= 12)) {
    const n = e.type === 'warlock' ? e.cd : e.sum
    c.fillStyle = n <= 1 ? '#ff6b7d' : t.color; c.font = `bold ${Math.round(size * 0.34)}px system-ui`; c.fillText(n <= 1 ? '☠ next' : `☠ ${n}`, x, top)
  } else if (t.cd && e.type !== 'warden') {
    const n = cdAfter(e)
    for (let i = 0; i < n - 1; i++) { c.fillStyle = e.cd > i + 1 ? 'rgba(255,255,255,.2)' : t.color; c.fillRect(x - (n - 1) * 4 + i * 8, top, 6, 3) }
    if (e.cd <= 1 && !e.stun && ready) { c.strokeStyle = t.color; c.globalAlpha = 0.4 + 0.3 * Math.sin(now * 6); c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, s * 1.35, 0, 7); c.stroke(); c.globalAlpha = 1 }
  }
  // preview markers
  if (pv) {
    const to = pv.pushes.get(e)
    if (to) {
      const b = px(to.q, to.r)
      c.strokeStyle = '#cfe8ff'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(b.x, b.y); c.stroke()
      c.globalAlpha = 0.45; c.save(); c.translate(b.x, b.y); enemyShape(c, e, s, t.color); c.restore(); c.globalAlpha = 1
    }
    const at = to ? px(to.q, to.r) : { x, y }
    if (dies) {
      c.strokeStyle = '#ff3b55'; c.lineWidth = 4; c.lineCap = 'round'; const k = s * 0.8
      c.beginPath(); c.moveTo(at.x - k, at.y - k); c.lineTo(at.x + k, at.y + k); c.moveTo(at.x + k, at.y - k); c.lineTo(at.x - k, at.y + k); c.stroke()
    } else if (cracks) { c.fillStyle = '#fff'; c.font = `bold ${Math.round(size * 0.4)}px system-ui`; c.fillText(`−${cracks}`, at.x + s * 1.1, at.y - s * 0.8) }
    if (stuns && !e.stun) { c.fillStyle = '#ffe66b'; c.font = `bold ${Math.round(size * 0.4)}px system-ui`; c.fillText('✶', at.x, at.y - s * 1.5) }
  }
}

function drawPlayer(c, pv) {
  const p = G.player, vp = viewPos(p.view), { x, y: y0 } = px(vp.q, vp.r)
  const s = size * 0.45
  const y = y0 - vp.lift
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x, y0 + s * 0.9, s * 0.9 * (1 - vp.lift / (size * 3)), s * 0.3, 0, 0, 7); c.fill()
  body(c, x, y, s, 1)
  if (pv && !same(pv.dest, p)) {
    const d = px(pv.dest.q, pv.dest.r)
    c.globalAlpha = 0.45 + 0.15 * Math.sin(now * 8); body(c, d.x, d.y, s, 0); c.globalAlpha = 1
  }
  if (pv) {
    const d = px(pv.dest.q, pv.dest.r)
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `bold ${Math.round(size * 0.42)}px system-ui`
    const msg = pv.eff ? `−${pv.eff} ♥` : pv.danger ? 'AEGIS' : pv.descend ? '↓' : ''
    if (msg) { c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.75)'; c.strokeText(msg, d.x, d.y - s * 2.1); c.fillStyle = pv.eff ? '#ff6b7d' : '#ffe9a0'; c.fillText(msg, d.x, d.y - s * 2.1) }
  }
}
function body(c, x, y, s, solid) {
  const sq = 1 + Math.sin(now * 4) * 0.03
  c.save(); c.translate(x, y); c.scale(1 / sq, sq)
  c.fillStyle = '#4fb3ff'; c.beginPath(); c.arc(0, 0, s, 0, 7); c.fill()
  c.lineWidth = 2.5; c.strokeStyle = G.aegis ? '#ffe9a0' : '#d6f0ff'; c.stroke()
  c.fillStyle = G.bashCd === 0 ? '#cfe8ff' : '#56657a'
  c.beginPath(); c.arc(-s * 0.8, s * 0.15, s * 0.42, 0, 7); c.fill()
  c.restore()
  if (G.spear.held && solid) {
    const d = DIRS[G.face] || DIRS[2], dx = SQ3 * (d[0] + d[1] / 2), dy = 1.5 * d[1], l = Math.hypot(dx, dy)
    const ux = dx / l, uy = dy / l
    spearLine(c, x - ux * s * 0.6 + s * 0.4, y - uy * s * 0.6 + s * 0.3, x + ux * s * 1.5 + s * 0.4, y + uy * s * 1.5 + s * 0.3)
  }
}

function drawHud(c, H, ready) {
  const top = 12
  c.textBaseline = 'middle'
  for (let i = 0; i < G.maxHp; i++) {
    const x = 60 + i * 26, y = top + 20
    c.fillStyle = i < G.hp ? (hpFlash > 0 && i === G.hp ? '#fff' : '#ff4d6d') : 'rgba(255,255,255,.15)'
    heart(c, x, y, 10)
  }
  c.textAlign = 'left'; c.font = 'bold 15px system-ui'; c.fillStyle = '#ffd84a'
  c.fillText(`✦ ${G.favor}`, 50, top + 44)
  if (G.aegis) { c.fillStyle = '#ffe9a0'; c.font = '12px system-ui'; c.fillText('aegis', 100, top + 44) }
  c.fillStyle = '#fff'; c.font = 'bold 18px system-ui'; c.textAlign = 'right'
  c.fillText(`Depth ${G.depth}`, V.w - 52, top + 20)
  c.font = '12px system-ui'; c.fillStyle = '#9a96b0'
  c.fillText(`${zoneOf(G.depth).name}${G.daily ? ' · daily' : ''}`, V.w - 52, top + 40)
  c.fillText(`${G.kills} kills`, V.w - 52, top + 56)
  if (G.bounty) {
    const B = G.bounty
    let t = `◇ ${bountyText()} · +${B.reward}✦`
    if (B.limit && !B.done && !B.failed) t += ` (${Math.max(0, B.limit - (G.turns - G.floorTurn0))} left)`
    if (bountyDef().n > 1 && !B.done) t += ` ${B.n}/${bountyDef().n}`
    c.textAlign = 'center'; c.font = 'bold 12px system-ui'
    c.fillStyle = B.done ? '#7dffb0' : B.failed ? '#6a6680' : '#ffd84a'
    c.fillText(fit(c, B.done ? '✓ ' + t.slice(2) : B.failed ? '✗ ' + t.slice(2) : t, V.w - 40), V.w / 2, top + 76)
    if (B.failed) { const w = Math.min(c.measureText(t).width, V.w - 40); c.fillRect(V.w / 2 - w / 2, top + 76, w, 1) }
  }
  // abilities
  const by = V.h - 66
  const ab = [
    { n: 'Spear', s: G.spear.held ? `throw ${G.throwRange}` : 'on floor', on: G.spear.held, col: '#e8d9b0' },
    { n: 'Leap', s: G.leapCd ? `${G.leapCd} turns` : 'ready', on: !G.leapCd, col: '#8fd3ff' },
    { n: 'Bash', s: G.bashCd ? `${G.bashCd} turns` : 'ready', on: !G.bashCd, col: '#cfe8ff' },
  ]
  const w = Math.min(110, (V.w - 40) / 3)
  ab.forEach((a, i) => {
    const x = V.w / 2 + (i - 1) * (w + 8)
    c.fillStyle = a.on ? 'rgba(255,255,255,.1)' : 'rgba(255,255,255,.04)'
    c.beginPath(); c.roundRect ? c.roundRect(x - w / 2, by, w, 46, 10) : c.rect(x - w / 2, by, w, 46); c.fill()
    c.textAlign = 'center'
    c.fillStyle = a.on ? a.col : '#666'; c.font = 'bold 15px system-ui'; c.fillText(a.n, x, by + 16)
    c.fillStyle = a.on ? '#cfc' : '#888'; c.font = '12px system-ui'; c.fillText(a.s, x, by + 33)
  })
  // the preview panel: what the held tile will do
  const py = by - 40
  c.textAlign = 'center'
  if (H && H.pv) {
    const L = H.pv.label
    const pw = Math.min(V.w - 20, 420)
    c.fillStyle = 'rgba(10,9,16,.85)'; c.beginPath(); c.roundRect ? c.roundRect(V.w / 2 - pw / 2, py - 24, pw, 50, 12) : c.rect(V.w / 2 - pw / 2, py - 24, pw, 50); c.fill()
    c.strokeStyle = L.danger ? 'rgba(255,90,110,.7)' : 'rgba(143,211,255,.4)'; c.lineWidth = 1.5; c.stroke()
    c.font = 'bold 15px system-ui'; c.fillStyle = '#fff'
    const risk = L.danger ? `  ⚠ −${L.danger}♥` : L.blocked ? '  aegis blocks' : '  ✓ safe'
    c.fillText(L.name, V.w / 2 - c.measureText(risk).width / 2, py - 9)
    c.fillStyle = L.danger ? '#ff6b7d' : '#7dffb0'; c.fillText(risk, V.w / 2 + c.measureText(L.name).width / 2, py - 9)
    c.font = '13px system-ui'; c.fillStyle = '#cfc8e8'; c.fillText(fit(c, L.bits, pw - 16), V.w / 2, py + 12)
    if (H === pinned) { c.fillStyle = '#ffb3be'; c.font = '12px system-ui'; c.fillText('Tap the tile again to commit · tap elsewhere to cancel', V.w / 2, py - 36) }
  } else if (hold && hold.plan && hold.plan.msg) {
    c.fillStyle = '#cfc8e8'; c.font = '13px system-ui'; c.fillText(fit(c, hold.plan.msg, V.w - 24), V.w / 2, py)
  } else if (flashMsg && now - flashMsg.t < 2.4) {
    c.globalAlpha = clamp(2.4 - (now - flashMsg.t), 0, 1)
    c.font = '14px system-ui'
    const tw = Math.min(V.w - 20, c.measureText(flashMsg.s).width + 30)
    c.fillStyle = 'rgba(0,0,0,.75)'; c.fillRect(V.w / 2 - tw / 2, py - 15, tw, 30)
    c.fillStyle = '#fff'; c.fillText(fit(c, flashMsg.s, tw - 12), V.w / 2, py)
    c.globalAlpha = 1
  } else if (ready) {
    c.fillStyle = '#6f6a88'; c.font = '12px system-ui'
    c.fillText('Hold a tile to preview · tap yourself to wait', V.w / 2, py)
  }
  if (bannerMsg && now - bannerMsg.t < 1.8) {
    const t = (now - bannerMsg.t) / 1.8
    c.globalAlpha = t < 0.15 ? t / 0.15 : 1 - Math.max(0, (t - 0.65) / 0.35)
    const by2 = oy - size * 1.5 * R - 18 + (1 - ease.outCubic(Math.min(1, t * 3))) * 20
    c.fillStyle = '#fff'; c.font = 'bold 36px system-ui'; c.textAlign = 'center'
    c.lineWidth = 6; c.strokeStyle = 'rgba(0,0,0,.6)'; c.strokeText(bannerMsg.s, V.w / 2, by2); c.fillText(bannerMsg.s, V.w / 2, by2)
    if (bannerMsg.sub) { c.font = 'bold 15px system-ui'; c.fillStyle = '#ffd84a'; c.strokeText(bannerMsg.sub, V.w / 2, by2 + 28); c.fillText(bannerMsg.sub, V.w / 2, by2 + 28) }
    c.globalAlpha = 1
  }
}
function fit(c, s, w) {
  if (c.measureText(s).width <= w) return s
  while (s.length > 4 && c.measureText(s + '…').width > w) s = s.slice(0, -1)
  return s + '…'
}
function heart(c, x, y, r) {
  c.beginPath(); c.moveTo(x, y + r * 0.9)
  c.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.3, x, y - r * 0.4)
  c.bezierCurveTo(x + r * 0.6, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); c.fill()
}

// ---------- loop & input ----------
function update(dt) {
  if (frozen > 0) { frozen -= dt; return }
  now += dt
  parts.update(dt); shake.update(dt)
  if (hpFlash > 0) hpFlash -= dt * 3
  for (let i = 0; i < fx.length; i++) { const f = fx[i]; if (f.fire && !f.fired && now >= f.t0) { f.fired = true; f.fire() } }
  for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; if (now > f.t0 + f.dur + 0.05 && (!f.fire || f.fired)) fx.splice(i, 1) }
}
loop(update, draw)

// Press shows what a tile would do; slide to look at others; release commits, or release off the board to cancel.
// A quick tap that would cost a heart is held for a second tap instead.
let hold = null, pinned = null
const isReady = () => G && !G.over && !picking && now >= busyUntil
function aim(x, y) {
  const c = pixelToHex(x, y)
  if (!cellAt(c)) { hold.c = null; hold.plan = null; hold.pv = null; return }
  if (same(c, hold.c)) return
  hold.c = c; hold.plan = planFor(c); hold.pv = simulate(hold.plan)
  if (hold.moved) buzz(4)
}
const cv = $('#c')
cv.addEventListener('pointerdown', (e) => {
  if (!isReady()) return
  hold = { id: e.pointerId, t0: performance.now(), c: null, moved: false }
  aim(e.clientX, e.clientY)
})
cv.addEventListener('pointermove', (e) => { if (hold && e.pointerId === hold.id) { hold.moved = true; aim(e.clientX, e.clientY) } })
cv.addEventListener('pointerup', (e) => { if (hold && e.pointerId === hold.id) release() })
cv.addEventListener('pointercancel', () => { hold = null })
function release() {
  const h = hold; hold = null
  if (!h.c || !h.plan || !isReady()) { pinned = null; return }
  const p = h.plan
  if (!ACTIVE.has(p.kind)) { toast(p.msg); pinned = null; return }
  const quick = performance.now() - h.t0 < 280
  if (h.pv && h.pv.eff > 0 && quick && !(pinned && same(pinned.c, h.c))) { pinned = h; sfx.click(); buzz(15); return }
  commit(p)
}
window.addEventListener('keydown', (e) => { if (e.key === ' ' && isReady()) { e.preventDefault(); commit({ kind: 'wait', c: { q: G.player.q, r: G.player.r } }) } })

function start(daily, continuing) {
  for (const id of ['title', 'over', 'win', 'help']) $('#' + id).hidden = true
  hold = null; pinned = null; picking = false
  if (continuing && resume()) return
  save.del('run')
  newRun(daily, oathSel)
}
$('#play').onclick = () => start(false)
$('#daily').onclick = () => start(true)
$('#continue-run').onclick = () => start(false, true)
$('#again').onclick = () => start(G && G.daily)
$('#to-title').onclick = () => { $('#over').hidden = true; showTitle() }
$('#continue').onclick = () => { $('#win').hidden = true; nextFloor() }
$('#how').onclick = () => { $('#help').hidden = false }
$('#help-close').onclick = () => { $('#help').hidden = true }
$('#mute').onclick = (e) => { e.currentTarget.textContent = sfx.toggle() ? '🔇' : '🔊' }
$('#mute').textContent = sfx.muted ? '🔇' : '🔊'
function showTitle() {
  const best = save.get('best', 0)
  $('#best').textContent = best ? `Deepest ${best} · Ember reached ${save.get('wins', 0)}×` : ''
  const dd = save.get('daily-' + dailySeed(7), 0)
  $('#daily').textContent = dd ? `Daily dive (today's best: depth ${dd})` : 'Daily dive'
  const run = save.get('run', null)
  $('#continue-run').hidden = !run
  if (run) $('#continue-run').textContent = `Continue · ${OATHS.find((o) => o.id === run.oath)?.name || ''} on depth ${run.depth}`
  const box = $('#oaths'); box.innerHTML = ''
  if (!OATHS.some((o) => o.id === oathSel && o.unlock <= best)) oathSel = 'hoplite'
  for (const o of OATHS) {
    const el = document.createElement('button')
    const locked = o.unlock > best
    el.className = 'oath' + (o.id === oathSel ? ' sel' : '')
    el.disabled = locked
    el.innerHTML = `<b>${o.name}</b><span>${locked ? `Reach depth ${o.unlock} to unlock` : o.text}</span><i>${locked ? '' : 'best ' + save.get('score-' + o.id, 0)}</i>`
    el.onclick = () => { oathSel = o.id; save.set('oath', o.id); sfx.click(); showTitle() }
    box.appendChild(el)
  }
  $('#title').hidden = false
}
showTitle()

// test hooks for tools/lunge-bot.mjs
window.__lunge = {
  get G() { return G }, get busy() { return !isReady() }, get picking() { return picking }, get altar() { return altarApi },
  px, nextFloor, planFor, simulate, commit, get last() { return lastAct }, tick(s) { for (let i = 0; i < s * 60; i++) update(1 / 60) }, start, threatMap, TYPES,
}
