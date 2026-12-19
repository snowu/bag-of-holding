import { $, fullCanvas, loop, store, Particles, Shake, sfx, buzz, offline, installButton, clamp, Stick, tone } from '../shared/core.js'

offline('../')
installButton($('#install'))
const save = store('swarmfall')
const TAU = Math.PI * 2

// ---------- content ----------
const WEAPONS = {
  bolt: { name: 'Arc Bolt', color: '#7fe0ff', desc: ['Fires at the nearest foe.', '+damage', '+1 bolt', '+pierce', '+1 bolt, faster', 'MAX: 3 bolts, pierce 3'] },
  orbit: { name: 'Halo Blades', color: '#ffd34d', desc: ['Blades circle you.', '+1 blade', '+damage', '+1 blade, wider', '+speed', 'MAX: 6 blades'] },
  nova: { name: 'Nova', color: '#ff7ad9', desc: ['Pulse that blasts everything nearby.', '+radius', '+damage', 'faster', '+radius, +damage', 'MAX: huge, frequent'] },
  chain: { name: 'Stormchain', color: '#a8a0ff', desc: ['Lightning that jumps between foes.', '+2 jumps', '+damage', 'faster', '+3 jumps', 'MAX: forks twice'] },
  shards: { name: 'Shard Fan', color: '#8dff9a', desc: ['Spray of shards where you move.', '+2 shards', '+damage', '+pierce', '+2 shards', 'MAX: wide wall of glass'] },
  mines: { name: 'Ember Mines', color: '#ff9a3d', desc: ['Drops mines behind you.', '+damage', '+radius', 'faster', '+1 mine', 'MAX: carpet bombing'] },
}
const PASSIVES = {
  might: { name: 'Might', desc: '+12% damage', max: 5 },
  haste: { name: 'Haste', desc: '-8% weapon cooldowns', max: 5 },
  area: { name: 'Reach', desc: '+12% area and range', max: 5 },
  swift: { name: 'Swift', desc: '+8% move speed', max: 5 },
  magnet: { name: 'Magnet', desc: '+40% pickup radius', max: 4 },
  vigor: { name: 'Vigor', desc: '+25 max HP, heal 25', max: 5 },
  regen: { name: 'Regrowth', desc: '+0.6 HP per second', max: 5 },
  armor: { name: 'Plating', desc: '-1 damage from every hit', max: 5 },
  dash: { name: 'Blink', desc: 'Dash recharges 18% faster', max: 4 },
}
const HEROES = [
  { id: 'ranger', name: 'Ranger', weapon: 'bolt', hp: 100, speed: 1, note: 'Arc Bolt. Balanced.' },
  { id: 'warden', name: 'Warden', weapon: 'orbit', hp: 130, speed: 0.92, note: 'Halo Blades. Tough, slower.' },
  { id: 'storm', name: 'Stormcaller', weapon: 'chain', hp: 85, speed: 1.06, note: 'Stormchain. Fragile, fast.' },
  { id: 'sapper', name: 'Sapper', weapon: 'mines', hp: 110, speed: 1.0, note: 'Ember Mines. Kite them in.' },
]
const ETYPES = {
  grub: { r: 11, hp: 10, spd: 58, dmg: 8, xp: 1, color: '#9b6bff' },
  bat: { r: 8, hp: 6, spd: 118, dmg: 5, xp: 1, color: '#ff6b9b' },
  spitter: { r: 12, hp: 22, spd: 48, dmg: 6, xp: 2, color: '#6bff9b' },
  brute: { r: 19, hp: 80, spd: 42, dmg: 15, xp: 4, color: '#6b9bff' },
  charger: { r: 14, hp: 38, spd: 52, dmg: 14, xp: 3, color: '#ffbb5c' },
  boss: { r: 44, hp: 2400, spd: 52, dmg: 25, xp: 60, color: '#ff3355' },
}
const META = {
  vigor: { name: 'Thick Skin', desc: '+10 starting HP', max: 5 },
  power: { name: 'Sharpened', desc: '+6% damage', max: 5 },
  speed: { name: 'Light Boots', desc: '+4% move speed', max: 3 },
  greed: { name: 'Greed', desc: '+20% gold', max: 4 },
  reroll: { name: 'Second Thoughts', desc: '+1 level-up reroll per run', max: 3 },
  luck: { name: 'Lucky Charm', desc: 'Level-ups offer 4 choices', max: 1 },
}
const RUN_LEN = 600

// ---------- state ----------
let S = null // run
let V, zoom = 1
const parts = new Particles()
const shake = new Shake()
const stick = new Stick(54)
let paused = true, slow = 1, slowT = 0, hitstop = 0
let t = 0 // global time
V = fullCanvas($('#c'), (v) => { zoom = clamp(Math.min(v.w, v.h) / 430, 0.75, 2) })
const ctx = V.ctx

function newRun(hero) {
  const m = save.get('meta', {})
  S = {
    hero, time: 0, kills: 0, gold: 0, level: 1, xp: 0, next: 6,
    p: { x: 0, y: 0, vx: 0, vy: 0, r: 12, hp: hero.hp + (m.vigor || 0) * 10, maxHp: hero.hp + (m.vigor || 0) * 10, fx: 1, fy: 0, inv: 0, dashCd: 0, dashT: 0, dx: 0, dy: 0, perfectWin: 0 },
    weapons: {}, passives: {},
    enemies: [], shots: [], ebul: [], gems: [], mines: [], bolts: [], coins: [],
    spawnAcc: 0, nextElite: 50, bossAt: [300, RUN_LEN], bossesSpawned: 0, rerolls: m.reroll || 0,
    metaDmg: 1 + (m.power || 0) * 0.06, metaSpd: 1 + (m.speed || 0) * 0.04, greed: 1 + (m.greed || 0) * 0.2, choices: m.luck ? 4 : 3,
    over: false, won: false,
  }
  addWeapon(hero.weapon)
  paused = false
}
function addWeapon(id) { S.weapons[id] = { lvl: 1, cd: 0.3, ang: 0 } }
const P = (id) => S.passives[id] || 0
const dmgMul = () => S.metaDmg * (1 + P('might') * 0.12)
const cdMul = () => Math.pow(0.92, P('haste'))
const areaMul = () => 1 + P('area') * 0.12

// ---------- spatial grid ----------
const CELL = 64
let grid = new Map()
function rebuildGrid() {
  grid = new Map()
  for (const e of S.enemies) {
    const k = ((e.x / CELL) | 0) + ',' + ((e.y / CELL) | 0)
    let a = grid.get(k); if (!a) grid.set(k, (a = [])); a.push(e)
  }
}
function near(x, y, r, fn) {
  const x0 = Math.floor((x - r) / CELL), x1 = Math.floor((x + r) / CELL), y0 = Math.floor((y - r) / CELL), y1 = Math.floor((y + r) / CELL)
  for (let gx = x0; gx <= x1; gx++) for (let gy = y0; gy <= y1; gy++) {
    const a = grid.get(gx + ',' + gy); if (!a) continue
    for (const e of a) if (!e.dead) fn(e)
  }
}
function nearest(x, y, maxR = 600, skip) {
  let best = null, bd = maxR * maxR
  for (const e of S.enemies) { if (e.dead || (skip && skip.has(e))) continue; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd) { bd = d; best = e } }
  return best
}

// ---------- spawning ----------
function spawn(type, x, y, elite = false) {
  const T = ETYPES[type]
  const scale = 1 + S.time / 110 + Math.max(0, S.time - 300) / 120
  const e = { type, x, y, vx: 0, vy: 0, r: T.r * (elite ? 1.6 : 1), hp: T.hp * scale * (elite ? 8 : 1), spd: T.spd * (elite ? 0.9 : 1), dmg: T.dmg * (1 + S.time / 400), xp: T.xp * (elite ? 10 : 1), color: T.color, elite, flash: 0, kx: 0, ky: 0, cd: 1 + Math.random() * 2, state: 0, st: 0, seed: Math.random() * 10, lastHit: {} }
  if (type === 'boss') e.hp = T.hp * (S.bossesSpawned === 0 ? 1 : 3.2)
  e.maxHp = e.hp
  S.enemies.push(e)
  return e
}
function edgePoint() {
  const a = Math.random() * TAU
  const R = Math.hypot(V.w, V.h) / 2 / zoom + 40
  return { x: S.p.x + Math.cos(a) * R, y: S.p.y + Math.sin(a) * R }
}
function director(dt) {
  const tm = S.time
  const rate = 0.9 + tm / 22 + Math.max(0, tm - 300) / 25
  S.spawnAcc += rate * dt
  const pool = [{ t: 'grub', w: 10 }]
  if (tm > 40) pool.push({ t: 'bat', w: 6 + tm / 30 })
  if (tm > 90) pool.push({ t: 'spitter', w: 3 + tm / 80 })
  if (tm > 130) pool.push({ t: 'brute', w: 2 + tm / 90 })
  if (tm > 180) pool.push({ t: 'charger', w: 2 + tm / 100 })
  const tot = pool.reduce((s, p) => s + p.w, 0)
  while (S.spawnAcc >= 1 && S.enemies.length < 380) {
    S.spawnAcc -= 1
    let x = Math.random() * tot, type = 'grub'
    for (const p of pool) { if ((x -= p.w) < 0) { type = p.t; break } }
    const pt = edgePoint(); spawn(type, pt.x, pt.y)
  }
  // ring swarm every 75s
  if (Math.floor(tm / 75) > Math.floor((tm - dt) / 75)) {
    const n = 26 + Math.floor(tm / 20)
    const R = Math.min(V.w, V.h) / 2 / zoom + 30
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU; spawn(tm > 200 ? 'bat' : 'grub', S.p.x + Math.cos(a) * R, S.p.y + Math.sin(a) * R) }
    banner('SURROUNDED', '#ff6b9b')
  }
  if (tm >= S.nextElite) { S.nextElite += 55; const pt = edgePoint(); spawn(tm > 200 ? 'brute' : 'spitter', pt.x, pt.y, true); banner('ELITE INBOUND', '#ffd34d') }
  if (S.bossesSpawned < S.bossAt.length && tm >= S.bossAt[S.bossesSpawned]) {
    const pt = edgePoint(); const b = spawn('boss', pt.x, pt.y); b.final = S.bossesSpawned === 1; S.bossesSpawned++
    banner(b.final ? 'THE MAW AWAKENS' : 'A HUNGER APPROACHES', '#ff3355'); sfx.boom(); shake.add(10)
  }
}

// ---------- damage ----------
function hit(e, dmg, kx = 0, ky = 0, color) {
  if (e.dead) return
  dmg *= dmgMul()
  e.hp -= dmg; e.flash = 0.1
  const kb = e.type === 'boss' ? 0.1 : e.elite ? 0.4 : 1
  e.kx += kx * kb; e.ky += ky * kb
  if (Math.random() < 0.35 || dmg > 25) parts.text(e.x + (Math.random() - 0.5) * 10, e.y - e.r, Math.round(dmg), { color: dmg > 40 ? '#ffd34d' : '#fff', size: dmg > 40 ? 15 : 11, life: 0.5, vy: -60 })
  if (e.hp <= 0) die(e)
}
function die(e) {
  e.dead = true; S.kills++
  parts.burst(e.x, e.y, e.type === 'boss' ? 60 : e.elite ? 30 : 8, { color: [e.color, '#fff'], speed: e.type === 'boss' ? 400 : 160, life: 0.45, size: e.r / 3 })
  if (e.elite || e.type === 'boss') { shake.add(e.type === 'boss' ? 20 : 8); sfx.boom(); buzz(60); hitstop = 0.08 }
  else if (Math.random() < 0.3) sfx.kill()
  const val = e.xp
  if (val >= 10) { for (let i = 0; i < Math.min(12, val / 5); i++) S.gems.push({ x: e.x + (Math.random() - 0.5) * 40, y: e.y + (Math.random() - 0.5) * 40, v: val / Math.min(12, val / 5) }) }
  else S.gems.push({ x: e.x, y: e.y, v: val })
  if (e.elite || e.type === 'boss') S.coins.push({ x: e.x, y: e.y, v: e.type === 'boss' ? 60 : 15, chest: true })
  else if (Math.random() < 0.03) S.coins.push({ x: e.x, y: e.y, v: 1 })
  if (e.type === 'boss' && e.final) { S.won = true; setTimeout(() => endRun(true), 900) }
}
function hurtPlayer(dmg, from) {
  const p = S.p
  if (p.inv > 0 || S.over) return
  if (p.dashT > 0) { // dashing through danger = perfect dodge
    if (p.perfectWin > 0) perfect()
    return
  }
  dmg = Math.max(1, dmg - P('armor'))
  p.hp -= dmg; p.inv = 0.6
  shake.add(8); sfx.hurt(); buzz(50)
  parts.burst(p.x, p.y, 14, { color: ['#ff3355', '#fff'], speed: 220, life: 0.4 })
  if (p.hp <= 0) { p.hp = 0; endRun(false) }
}
function perfect() {
  const p = S.p
  p.perfectWin = 0; p.inv = Math.max(p.inv, 0.7); p.dashCd = 0
  slow = 0.25; slowT = 0.55
  sfx.parry(); buzz(30)
  parts.ring(p.x, p.y, { color: '#7fe0ff', size: 170 * areaMul(), width: 8, life: 0.45 })
  parts.text(p.x, p.y - 30, 'PERFECT', { color: '#7fe0ff', size: 20 })
  near(p.x, p.y, 170 * areaMul(), (e) => { const d = Math.hypot(e.x - p.x, e.y - p.y) || 1; if (d < 170 * areaMul()) hit(e, 40 + S.level * 3, (e.x - p.x) / d * 500, (e.y - p.y) / d * 500) })
  S.ebul = S.ebul.filter((b) => Math.hypot(b.x - p.x, b.y - p.y) > 170 * areaMul())
}

// ---------- weapons ----------
function fireWeapons(dt) {
  const p = S.p
  for (const [id, w] of Object.entries(S.weapons)) {
    const L = w.lvl
    if (id === 'orbit') {
      const n = [2, 3, 3, 4, 4, 6][L - 1], rad = (L >= 4 ? 78 : 62) * areaMul(), spd = L >= 5 ? 4.4 : 3.2
      w.ang += spd * dt
      w.pos = []
      for (let i = 0; i < n; i++) {
        const a = w.ang + (i / n) * TAU, x = p.x + Math.cos(a) * rad, y = p.y + Math.sin(a) * rad
        w.pos.push({ x, y })
        near(x, y, 16, (e) => {
          if (Math.hypot(e.x - x, e.y - y) > e.r + 12) return
          if (t - (e.lastHit.orbit || -9) < 0.35) return
          e.lastHit.orbit = t
          hit(e, [9, 9, 13, 13, 17, 22][L - 1], Math.cos(a + 1.5) * 200, Math.sin(a + 1.5) * 200)
          sfx.swing()
        })
      }
      continue
    }
    w.cd -= dt
    if (w.cd > 0) continue
    if (id === 'bolt') {
      const n = [1, 1, 2, 2, 3, 3][L - 1], pierce = [0, 0, 0, 1, 1, 3][L - 1], dmg = [11, 15, 15, 18, 21, 26][L - 1]
      const used = new Set()
      for (let i = 0; i < n; i++) {
        const e = nearest(p.x, p.y, 520 * areaMul(), used); if (!e) break
        used.add(e)
        const d = Math.hypot(e.x - p.x, e.y - p.y) || 1
        S.shots.push({ x: p.x, y: p.y, vx: (e.x - p.x) / d * 520, vy: (e.y - p.y) / d * 520, r: 5, dmg, pierce, life: 1.1, hits: new Set(), color: WEAPONS.bolt.color, kind: 'bolt' })
      }
      if (used.size) tone({ type: 'square', f: 900, f2: 1400, d: 0.04, v: 0.05 })
      w.cd = (L >= 5 ? 0.55 : 0.8) * cdMul()
    } else if (id === 'nova') {
      const rad = [90, 110, 110, 110, 135, 170][L - 1] * areaMul(), dmg = [16, 16, 24, 24, 32, 42][L - 1]
      parts.ring(p.x, p.y, { color: WEAPONS.nova.color, size: rad, width: 10, life: 0.35 })
      near(p.x, p.y, rad, (e) => { const d = Math.hypot(e.x - p.x, e.y - p.y) || 1; if (d < rad + e.r) hit(e, dmg, (e.x - p.x) / d * 420, (e.y - p.y) / d * 420) })
      tone({ type: 'sine', f: 200, f2: 60, d: 0.25, v: 0.15 }); shake.add(2)
      w.cd = [3, 3, 3, 2.3, 2.3, 1.6][L - 1] * cdMul()
    } else if (id === 'chain') {
      const jumps = [3, 5, 5, 5, 8, 8][L - 1], dmg = [13, 13, 19, 19, 22, 26][L - 1], forks = L >= 6 ? 2 : 1
      for (let f = 0; f < forks; f++) {
        let from = { x: p.x, y: p.y }, used = new Set()
        let e = nearest(p.x, p.y, 380 * areaMul(), used)
        const pts = [from]
        for (let j = 0; j < jumps && e; j++) {
          used.add(e); pts.push({ x: e.x, y: e.y }); hit(e, dmg, 0, 0)
          e = nearest(e.x, e.y, 170 * areaMul(), used)
        }
        if (pts.length > 1) S.bolts.push({ pts, life: 0.18 })
      }
      sfx.zap()
      w.cd = [1.4, 1.4, 1.4, 1.0, 1.0, 0.8][L - 1] * cdMul()
    } else if (id === 'shards') {
      const n = [3, 5, 5, 5, 7, 9][L - 1], dmg = [8, 8, 12, 12, 14, 16][L - 1], pierce = [1, 1, 1, 3, 3, 4][L - 1]
      const a0 = Math.atan2(p.fy, p.fx), spread = 0.9 + n * 0.04
      for (let i = 0; i < n; i++) {
        const a = a0 + (n === 1 ? 0 : (i / (n - 1) - 0.5) * spread)
        S.shots.push({ x: p.x, y: p.y, vx: Math.cos(a) * 470, vy: Math.sin(a) * 470, r: 4, dmg, pierce, life: 0.45 * areaMul(), hits: new Set(), color: WEAPONS.shards.color, kind: 'shard' })
      }
      tone({ noise: true, f: 5000, d: 0.05, v: 0.06, filter: 'highpass' })
      w.cd = 1.05 * cdMul()
    } else if (id === 'mines') {
      const n = [1, 1, 1, 1, 2, 3][L - 1]
      for (let i = 0; i < n; i++) S.mines.push({ x: p.x - p.fx * 20 + (Math.random() - 0.5) * 30 * i, y: p.y - p.fy * 20 + (Math.random() - 0.5) * 30 * i, arm: 0.4, life: 5, r: [65, 65, 65, 82, 82, 100][L - 1] * areaMul(), dmg: [30, 42, 42, 50, 58, 70][L - 1] })
      w.cd = [1.6, 1.6, 1.6, 1.15, 1.15, 0.9][L - 1] * cdMul()
    }
  }
}

// ---------- update ----------
function update(dtReal) {
  t += dtReal
  parts.update(dtReal); shake.update(dtReal)
  if (paused || !S) return
  if (hitstop > 0) { hitstop -= dtReal; return }
  if (slowT > 0) { slowT -= dtReal; if (slowT <= 0) slow = 1 }
  const dt = dtReal * slow
  S.time += dt
  const p = S.p
  // input
  let ix = stick.dx, iy = stick.dy
  if (keys.size) { ix = (keys.has('d') || keys.has('arrowright')) - (keys.has('a') || keys.has('arrowleft')); iy = (keys.has('s') || keys.has('arrowdown')) - (keys.has('w') || keys.has('arrowup')) }
  const il = Math.hypot(ix, iy)
  if (il > 1) { ix /= il; iy /= il }
  if (il > 0.1) { p.fx = ix / Math.max(il, 0.001); p.fy = iy / Math.max(il, 0.001); const l = Math.hypot(p.fx, p.fy); p.fx /= l; p.fy /= l }
  const speed = 150 * S.hero.speed * S.metaSpd * (1 + P('swift') * 0.08)
  if (p.dashT > 0) {
    p.dashT -= dt; p.perfectWin -= dt
    p.x += p.dx * dt; p.y += p.dy * dt
    if (Math.random() < 0.8) parts.burst(p.x, p.y, 1, { color: '#7fe0ff', speed: 20, life: 0.25, size: 6 })
  } else {
    p.vx += (ix * speed - p.vx) * Math.min(1, dt * 14)
    p.vy += (iy * speed - p.vy) * Math.min(1, dt * 14)
    p.x += p.vx * dt; p.y += p.vy * dt
  }
  p.dashCd -= dt; p.inv -= dt
  p.hp = Math.min(p.maxHp, p.hp + P('regen') * 0.6 * dt)

  director(dt)
  rebuildGrid()
  fireWeapons(dt)

  // enemies
  for (const e of S.enemies) {
    if (e.dead) continue
    e.flash -= dt
    let dx = p.x - e.x, dy = p.y - e.y
    const d = Math.hypot(dx, dy) || 1
    dx /= d; dy /= d
    let mx = dx, my = dy, spd = e.spd
    if (e.type === 'bat') { const w = Math.sin(t * 5 + e.seed) * 0.6; mx = dx - dy * w; my = dy + dx * w }
    if (e.type === 'spitter') {
      if (d < 190) { mx = -dx; my = -dy } else if (d < 260) { mx = -dy; my = dx }
      e.cd -= dt
      if (e.cd <= 0 && d < 380) { e.cd = e.elite ? 1.2 : 2.6; const n = e.elite ? 5 : 1; for (let i = 0; i < n; i++) { const a = Math.atan2(dy, dx) + (i - (n - 1) / 2) * 0.25; S.ebul.push({ x: e.x, y: e.y, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, r: 6, life: 4, dmg: e.dmg }) } tone({ type: 'triangle', f: 500, f2: 250, d: 0.08, v: 0.05 }) }
    }
    if (e.type === 'charger') {
      if (e.state === 0) { if (d < 240) { e.state = 1; e.st = 0.65; e.ax = dx; e.ay = dy } }
      else if (e.state === 1) { spd = 0; e.st -= dt; if (e.st <= 0) { e.state = 2; e.st = 0.45 } }
      else if (e.state === 2) { mx = e.ax; my = e.ay; spd = 420; e.st -= dt; if (e.st <= 0) { e.state = 3; e.st = 1.2 } }
      else { spd *= 0.5; e.st -= dt; if (e.st <= 0) e.state = 0 }
    }
    if (e.type === 'boss') {
      e.cd -= dt
      if (e.cd <= 0) {
        e.state = (e.state + 1) % 3
        if (e.state === 0) { const n = e.final ? 28 : 18; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + t; S.ebul.push({ x: e.x, y: e.y, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, r: 8, life: 5, dmg: 14 }) } sfx.boom() }
        else if (e.state === 1) { for (let i = 0; i < (e.final ? 10 : 6); i++) spawn('bat', e.x + (Math.random() - 0.5) * 80, e.y + (Math.random() - 0.5) * 80) }
        else { for (let i = 0; i < 5; i++) { const a = Math.atan2(dy, dx) + (i - 2) * 0.18; S.ebul.push({ x: e.x, y: e.y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, r: 9, life: 4, dmg: 16 }) } }
        e.cd = e.final ? 1.6 : 2.3
      }
    }
    e.vx = mx * spd + e.kx; e.vy = my * spd + e.ky
    e.kx *= Math.exp(-dt * 9); e.ky *= Math.exp(-dt * 9)
    e.x += e.vx * dt; e.y += e.vy * dt
    // separation
    near(e.x, e.y, e.r * 2, (o) => {
      if (o === e) return
      const ox = e.x - o.x, oy = e.y - o.y, dd = Math.hypot(ox, oy), min = e.r + o.r
      if (dd > 0 && dd < min) { const push = (min - dd) * 0.3; e.x += ox / dd * push; e.y += oy / dd * push }
    })
    if (d < e.r + p.r) {
      if (p.dashT > 0 && p.perfectWin > 0) perfect()
      else hurtPlayer(e.dmg)
    }
    // telegraph perfect window: an enemy about to touch you
    if (d > 300 + Math.max(V.w, V.h) / zoom) { const pt = edgePoint(); e.x = pt.x; e.y = pt.y } // recycle stragglers
  }
  S.enemies = S.enemies.filter((e) => !e.dead)

  // player shots
  for (const s of S.shots) {
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt
    near(s.x, s.y, 30, (e) => {
      if (s.life <= 0 || s.hits.has(e)) return
      if (Math.hypot(e.x - s.x, e.y - s.y) < e.r + s.r) {
        s.hits.add(e); hit(e, s.dmg, s.vx * 0.35, s.vy * 0.35)
        parts.burst(s.x, s.y, 3, { color: s.color, speed: 90, life: 0.2 })
        if (s.pierce-- <= 0) s.life = 0
      }
    })
  }
  S.shots = S.shots.filter((s) => s.life > 0)
  // enemy bullets
  for (const b of S.ebul) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt
    if (Math.hypot(b.x - p.x, b.y - p.y) < b.r + p.r * 0.7) {
      if (p.dashT > 0 && p.perfectWin > 0) { perfect(); b.life = 0 }
      else if (p.dashT <= 0 && p.inv <= 0) { hurtPlayer(b.dmg); b.life = 0 }
    }
  }
  S.ebul = S.ebul.filter((b) => b.life > 0)
  // mines
  for (const m of S.mines) {
    m.arm -= dt; m.life -= dt
    let boom = m.life <= 0
    if (m.arm <= 0 && !boom) near(m.x, m.y, 26, (e) => { if (Math.hypot(e.x - m.x, e.y - m.y) < e.r + 14) boom = true })
    if (boom) {
      m.life = -1
      parts.burst(m.x, m.y, 18, { color: ['#ff9a3d', '#ffd34d', '#fff'], speed: 240, life: 0.35, size: 5 })
      parts.ring(m.x, m.y, { color: '#ff9a3d', size: m.r, width: 6, life: 0.3 })
      near(m.x, m.y, m.r, (e) => { const d = Math.hypot(e.x - m.x, e.y - m.y) || 1; if (d < m.r + e.r) hit(e, m.dmg, (e.x - m.x) / d * 380, (e.y - m.y) / d * 380) })
      shake.add(3); tone({ noise: true, f: 900, f2: 80, d: 0.25, v: 0.15 })
    }
  }
  S.mines = S.mines.filter((m) => m.life > 0)
  for (const b of S.bolts) b.life -= dt
  S.bolts = S.bolts.filter((b) => b.life > 0)

  // pickups
  const mag = 70 * (1 + P('magnet') * 0.4)
  for (const g of S.gems) {
    const dx = p.x - g.x, dy = p.y - g.y, d = Math.hypot(dx, dy)
    if (g.pull || d < mag) { g.pull = true; const sp = 520 * dt; g.x += dx / d * Math.min(sp, d); g.y += dy / d * Math.min(sp, d) }
    if (d < 16) { g.taken = true; gainXp(g.v) }
  }
  S.gems = S.gems.filter((g) => !g.taken)
  if (S.gems.length > 400) { const g = S.gems.shift(); S.gems[0].v += g.v }
  for (const c of S.coins) {
    const dx = p.x - c.x, dy = p.y - c.y, d = Math.hypot(dx, dy)
    if (d < mag * 1.3) { c.x += dx / d * 400 * dt; c.y += dy / d * 400 * dt }
    if (d < 18) {
      c.taken = true; S.gold += Math.round(c.v * S.greed); sfx.coin()
      if (c.chest) { parts.text(p.x, p.y - 30, 'CHEST!', { color: '#ffd34d', size: 18 }); queuedLevels++ }
    }
  }
  S.coins = S.coins.filter((c) => !c.taken)
  if (queuedLevels > 0 && !paused) { queuedLevels--; levelUp(true) }
  if (S.time >= RUN_LEN && S.bossesSpawned < 2) S.bossAt[1] = S.time
}
let queuedLevels = 0
function gainXp(v) {
  S.xp += v
  if (Math.random() < 0.3) tone({ type: 'sine', f: 1200 + Math.random() * 400, d: 0.04, v: 0.04 })
  while (S.xp >= S.next) { S.xp -= S.next; S.level++; S.next = Math.floor(6 + S.level * 4.2 + Math.pow(S.level, 1.6)); queuedLevels++ }
}

// ---------- level up ----------
function options() {
  const opts = []
  const wcount = Object.keys(S.weapons).length, pcount = Object.keys(S.passives).length
  for (const [id, w] of Object.entries(S.weapons)) if (w.lvl < 6) opts.push({ kind: 'w', id, label: `${WEAPONS[id].name} ${w.lvl + 1}`, text: WEAPONS[id].desc[w.lvl], color: WEAPONS[id].color, w: 3 })
  if (wcount < 4) for (const id of Object.keys(WEAPONS)) if (!S.weapons[id]) opts.push({ kind: 'w', id, label: `NEW: ${WEAPONS[id].name}`, text: WEAPONS[id].desc[0], color: WEAPONS[id].color, w: 2 })
  for (const [id, pv] of Object.entries(PASSIVES)) {
    const l = P(id); if (l >= pv.max) continue
    if (!l && pcount >= 5) continue
    opts.push({ kind: 'p', id, label: `${pv.name} ${l + 1}`, text: pv.desc, color: '#ddd', w: 2 })
  }
  const out = []
  while (out.length < S.choices && opts.length) {
    const tot = opts.reduce((s, o) => s + o.w, 0); let x = Math.random() * tot
    const i = opts.findIndex((o) => (x -= o.w) < 0)
    out.push(opts.splice(i < 0 ? 0 : i, 1)[0])
  }
  if (!out.length) out.push({ kind: 'heal', label: 'Feast', text: 'Heal 40 HP and +25 gold', color: '#7dffb0' })
  return out
}
function levelUp(chest) {
  paused = true
  stick.end()
  sfx.power()
  $('#lvl-title').textContent = chest ? 'Treasure!' : `Level ${S.level}`
  const box = $('#lvl-choices'); box.innerHTML = ''
  for (const o of options()) {
    const b = document.createElement('button')
    b.className = 'choice'
    b.innerHTML = `<b style="color:${o.color}">${o.label}</b>${o.text}`
    b.onclick = () => {
      if (o.kind === 'w') { if (S.weapons[o.id]) S.weapons[o.id].lvl++; else addWeapon(o.id) }
      else if (o.kind === 'p') { S.passives[o.id] = P(o.id) + 1; if (o.id === 'vigor') { S.p.maxHp += 25; S.p.hp += 25 } }
      else { S.p.hp = Math.min(S.p.maxHp, S.p.hp + 40); S.gold += 25 }
      sfx.pickup(); $('#levelup').hidden = true; paused = false
      S.p.inv = Math.max(S.p.inv, 0.5)
    }
    box.appendChild(b)
  }
  $('#reroll').hidden = S.rerolls <= 0
  $('#reroll').textContent = `Reroll (${S.rerolls})`
  $('#levelup').hidden = false
}
$('#reroll').onclick = () => { if (S.rerolls > 0) { S.rerolls--; $('#levelup').hidden = true; levelUp(false) } }

function dash() {
  const p = S.p
  if (!S || paused || p.dashCd > 0 || p.dashT > 0) return
  const sp = 620
  p.dx = p.fx * sp; p.dy = p.fy * sp
  p.dashT = 0.16; p.perfectWin = 0.16
  p.dashCd = 1.1 * Math.pow(0.82, P('dash'))
  sfx.dash()
  parts.burst(p.x, p.y, 8, { color: '#7fe0ff', speed: 120, life: 0.25 })
}

function endRun(won) {
  if (S.over) return
  S.over = true; paused = true
  const total = save.get('gold', 0) + S.gold
  save.set('gold', total)
  const best = save.get('best', 0)
  if (S.time > best) save.set('best', Math.floor(S.time))
  if (won) save.set('wins', save.get('wins', 0) + 1)
  won ? sfx.win() : sfx.lose()
  setTimeout(() => {
    $('#over-title').textContent = won ? 'THE MAW FALLS' : 'OVERRUN'
    $('#over-text').textContent = `${fmt(S.time)} survived · level ${S.level} · ${S.kills} kills · +${S.gold} gold`
    $('#over').hidden = false
  }, won ? 300 : 800)
}
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

// ---------- render ----------
let bannerMsg = null
function banner(s, color) { bannerMsg = { s, color, t } }
function render() {
  const c = ctx
  c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0)
  c.fillStyle = '#0d0b14'; c.fillRect(0, 0, V.w, V.h)
  if (!S) { drawTitleBg(c); return }
  const p = S.p
  c.save()
  c.translate(V.w / 2 + shake.x, V.h / 2 + shake.y); c.scale(zoom, zoom); c.translate(-p.x, -p.y)
  // ground
  const gs = 48, x0 = Math.floor((p.x - V.w / 2 / zoom) / gs) * gs, y0 = Math.floor((p.y - V.h / 2 / zoom) / gs) * gs
  for (let x = x0; x < p.x + V.w / 2 / zoom + gs; x += gs) for (let y = y0; y < p.y + V.h / 2 / zoom + gs; y += gs) {
    const h = (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1
    c.fillStyle = h > 0.85 ? '#1a1626' : '#15121f'
    c.fillRect(x + 22, y + 22, 3, 3)
    if (h > 0.97) { c.fillStyle = '#211c30'; c.fillRect(x + 8, y + 30, 10, 3) }
  }
  // mines
  for (const m of S.mines) { c.fillStyle = m.arm > 0 ? '#664020' : (Math.sin(t * 20) > 0 ? '#ff9a3d' : '#a85a18'); c.beginPath(); c.arc(m.x, m.y, 6, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,154,61,.15)'; c.lineWidth = 1; c.beginPath(); c.arc(m.x, m.y, m.r, 0, TAU); c.stroke() }
  // gems
  for (const g of S.gems) { const s = g.v >= 10 ? 7 : g.v >= 3 ? 5 : 4; c.fillStyle = g.v >= 10 ? '#ff7ad9' : g.v >= 3 ? '#7fe0ff' : '#6bff9b'; c.beginPath(); c.moveTo(g.x, g.y - s); c.lineTo(g.x + s * 0.7, g.y); c.lineTo(g.x, g.y + s); c.lineTo(g.x - s * 0.7, g.y); c.fill() }
  for (const co of S.coins) { if (co.chest) { c.fillStyle = '#ffd34d'; c.fillRect(co.x - 10, co.y - 7, 20, 14); c.fillStyle = '#8a5a00'; c.fillRect(co.x - 10, co.y - 2, 20, 3) } else { c.fillStyle = '#ffd34d'; c.beginPath(); c.arc(co.x, co.y, 5, 0, TAU); c.fill() } }
  // enemies
  for (const e of S.enemies) {
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(e.x, e.y + e.r * 0.8, e.r, e.r * 0.35, 0, 0, TAU); c.fill()
    if (e.type === 'charger' && e.state === 1) { c.strokeStyle = `rgba(255,187,92,${0.3 + 0.3 * Math.sin(t * 30)})`; c.lineWidth = e.r * 1.6; c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(e.x + e.ax * 190, e.y + e.ay * 190); c.stroke() }
    const wob = 1 + Math.sin(t * 8 + e.seed) * 0.06
    c.fillStyle = e.flash > 0 ? '#fff' : e.color
    c.beginPath()
    if (e.type === 'bat') { c.moveTo(e.x - e.r * 1.6, e.y - e.r * 0.4 * Math.sin(t * 20 + e.seed)); c.lineTo(e.x, e.y - e.r); c.lineTo(e.x + e.r * 1.6, e.y - e.r * 0.4 * Math.sin(t * 20 + e.seed)); c.lineTo(e.x, e.y + e.r * 0.8) }
    else if (e.type === 'brute') { c.rect(e.x - e.r, e.y - e.r * wob, e.r * 2, e.r * 2 * wob) }
    else if (e.type === 'spitter') { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2; c.lineTo(e.x + Math.cos(a) * e.r * 1.1, e.y + Math.sin(a) * e.r * 1.1) } }
    else if (e.type === 'boss') { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * 0.5; const rr = e.r * (i % 2 ? 0.8 : 1.15); c.lineTo(e.x + Math.cos(a) * rr, e.y + Math.sin(a) * rr) } }
    else c.ellipse(e.x, e.y, e.r * wob, e.r / wob, 0, 0, TAU)
    c.closePath(); c.fill()
    if (e.elite) { c.strokeStyle = '#ffd34d'; c.lineWidth = 3; c.stroke() }
    const ang = Math.atan2(p.y - e.y, p.x - e.x)
    c.fillStyle = e.type === 'boss' ? '#ffd34d' : '#120f1a'
    const er = Math.max(2, e.r * 0.16)
    for (const s of [-1, 1]) { c.beginPath(); c.arc(e.x + Math.cos(ang + s * 0.5) * e.r * 0.5, e.y + Math.sin(ang + s * 0.5) * e.r * 0.5, er, 0, TAU); c.fill() }
    if (e.type === 'boss' || e.elite) { const w = e.r * 2; c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(e.x - w / 2, e.y - e.r - 12, w, 5); c.fillStyle = '#ff3355'; c.fillRect(e.x - w / 2, e.y - e.r - 12, w * Math.max(0, e.hp / e.maxHp), 5) }
  }
  // shots
  for (const s of S.shots) {
    c.strokeStyle = s.color; c.lineWidth = s.r * 1.4; c.lineCap = 'round'
    c.beginPath(); c.moveTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03); c.lineTo(s.x, s.y); c.stroke()
  }
  for (const b of S.ebul) { c.fillStyle = '#ff4d6d'; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); c.fillStyle = '#ffd0d8'; c.beginPath(); c.arc(b.x, b.y, b.r * 0.45, 0, TAU); c.fill() }
  for (const b of S.bolts) {
    c.strokeStyle = `rgba(200,190,255,${b.life / 0.18})`; c.lineWidth = 3
    c.beginPath(); b.pts.forEach((pt, i) => { const jx = i ? (Math.random() - 0.5) * 10 : 0, jy = i ? (Math.random() - 0.5) * 10 : 0; i ? c.lineTo(pt.x + jx, pt.y + jy) : c.moveTo(pt.x, pt.y) }); c.stroke()
  }
  // orbit blades
  const ob = S.weapons.orbit
  if (ob && ob.pos) for (const q of ob.pos) { c.save(); c.translate(q.x, q.y); c.rotate(t * 12); c.fillStyle = '#ffd34d'; c.beginPath(); c.moveTo(0, -11); c.lineTo(4, 0); c.lineTo(0, 11); c.lineTo(-4, 0); c.fill(); c.restore() }
  // player
  const blink = p.inv > 0 && p.dashT <= 0 && Math.sin(t * 40) > 0
  c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(p.x, p.y + 11, 12, 4, 0, 0, TAU); c.fill()
  if (!blink) {
    if (p.dashT > 0) { c.fillStyle = 'rgba(127,224,255,.3)'; c.beginPath(); c.arc(p.x - p.dx * 0.03, p.y - p.dy * 0.03, p.r, 0, TAU); c.fill() }
    c.fillStyle = p.dashT > 0 ? '#bff2ff' : '#f2f0ff'
    c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill()
    c.fillStyle = '#7fe0ff'; c.beginPath(); c.arc(p.x + p.fx * 6, p.y + p.fy * 6, 4, 0, TAU); c.fill()
  }
  // hp bar
  c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(p.x - 18, p.y + 18, 36, 4)
  c.fillStyle = p.hp / p.maxHp < 0.3 ? '#ff3355' : '#6bff9b'; c.fillRect(p.x - 18, p.y + 18, 36 * p.hp / p.maxHp, 4)
  parts.draw(c)
  c.restore()
  // slow-mo tint
  if (slow < 1) { c.fillStyle = 'rgba(127,224,255,.08)'; c.fillRect(0, 0, V.w, V.h) }
  if (p.hp / p.maxHp < 0.3) { c.fillStyle = `rgba(255,30,60,${0.08 + 0.05 * Math.sin(t * 6)})`; c.fillRect(0, 0, V.w, V.h) }
  stick.draw(c)
  drawHud(c)
}
function drawHud(c) {
  const top = 8
  c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(0, 0, V.w, 6)
  c.fillStyle = '#7fe0ff'; c.fillRect(0, 0, V.w * S.xp / S.next, 6)
  c.textAlign = 'center'; c.textBaseline = 'top'
  c.fillStyle = '#fff'; c.font = 'bold 22px system-ui'
  const left = Math.max(0, RUN_LEN - S.time)
  c.fillText(S.bossesSpawned >= 2 ? 'KILL THE MAW' : fmt(S.time), V.w / 2, top + 10)
  c.font = '12px system-ui'; c.fillStyle = '#9a94b3'
  c.fillText(`LV ${S.level} · ${S.kills} kills · ${S.gold}g`, V.w / 2, top + 36)
  // weapon icons
  let x = 52
  for (const [id, w] of Object.entries(S.weapons)) {
    c.fillStyle = WEAPONS[id].color; c.fillRect(x, top + 12, 6, 6 + w.lvl * 3)
    x += 10
  }
  // dash
  const p = S.p, dx = V.w - 52, dy = V.h - 60, ready = p.dashCd <= 0
  c.strokeStyle = ready ? '#7fe0ff' : 'rgba(127,224,255,.3)'; c.lineWidth = 4
  c.beginPath(); c.arc(dx, dy, 26, -Math.PI / 2, -Math.PI / 2 + TAU * (ready ? 1 : 1 - p.dashCd / (1.1 * Math.pow(0.82, P('dash'))))); c.stroke()
  c.fillStyle = ready ? '#7fe0ff' : '#557'; c.font = 'bold 11px system-ui'; c.textBaseline = 'middle'; c.fillText('DASH', dx, dy)
  if (bannerMsg && t - bannerMsg.t < 2) {
    const k = (t - bannerMsg.t) / 2
    c.globalAlpha = k < 0.1 ? k * 10 : 1 - Math.max(0, (k - 0.7) / 0.3)
    c.fillStyle = bannerMsg.color; c.font = 'bold 28px system-ui'; c.fillText(bannerMsg.s, V.w / 2, V.h * 0.28)
    c.globalAlpha = 1
  }
  if (S.time < 6) { c.fillStyle = 'rgba(255,255,255,.6)'; c.font = '14px system-ui'; c.fillText('Drag anywhere to move · quick tap to dash', V.w / 2, V.h - 40); c.fillText('Dash THROUGH an attack at the last moment for a PERFECT', V.w / 2, V.h - 20) }
}
function drawTitleBg(c) {
  for (let i = 0; i < 40; i++) { const a = i * 2.4 + t * 0.1, r = 80 + (i * 37) % 300; c.fillStyle = Object.values(ETYPES)[i % 5].color + '55'; c.beginPath(); c.arc(V.w / 2 + Math.cos(a) * r, V.h / 2 + Math.sin(a) * r, 6 + (i % 4) * 3, 0, TAU); c.fill() }
}
loop(update, render)

// ---------- input ----------
const keys = new Set()
window.addEventListener('keydown', (e) => { const k = e.key.toLowerCase(); if (k === ' ') dash(); else keys.add(k) })
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()))
const cv = $('#c')
const downs = new Map()
cv.addEventListener('pointerdown', (e) => {
  downs.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now() })
  if (Math.hypot(e.clientX - (V.w - 52), e.clientY - (V.h - 60)) < 40) { dash(); downs.get(e.pointerId).btn = true; return }
  if (stick.id == null) stick.start(e.pointerId, e.clientX, e.clientY)
  else dash() // second finger
})
cv.addEventListener('pointermove', (e) => { if (e.pointerId === stick.id) stick.move(e.clientX, e.clientY) })
const up = (e) => {
  const d = downs.get(e.pointerId); downs.delete(e.pointerId)
  if (e.pointerId === stick.id) {
    stick.end()
    if (d && !d.btn && performance.now() - d.t < 170 && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 14) dash()
  }
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up)

// ---------- menus ----------
function showTitle() {
  S = null; paused = true
  const gold = save.get('gold', 0)
  $('#title-stats').textContent = `Best ${fmt(save.get('best', 0))} · Maw slain ${save.get('wins', 0)}× · ${gold} gold`
  const box = $('#heroes'); box.innerHTML = ''
  for (const h of HEROES) {
    const b = document.createElement('button'); b.className = 'choice'
    b.innerHTML = `<b>${h.name}</b>${h.note} ${h.hp} HP`
    b.onclick = () => { $('#title').hidden = true; newRun(h) }
    box.appendChild(b)
  }
  $('#title').hidden = false
}
function showShop() {
  const m = save.get('meta', {})
  let gold = save.get('gold', 0)
  $('#shop-gold').textContent = `${gold} gold`
  const box = $('#shop-items'); box.innerHTML = ''
  for (const [id, it] of Object.entries(META)) {
    const l = m[id] || 0, cost = 40 * (l + 1) * (id === 'luck' ? 5 : 1)
    const b = document.createElement('button'); b.className = 'choice'
    b.disabled = l >= it.max || gold < cost
    b.innerHTML = `<b>${it.name} ${'●'.repeat(l)}${'○'.repeat(it.max - l)}</b>${it.desc} — ${l >= it.max ? 'maxed' : cost + ' gold'}`
    b.onclick = () => { m[id] = l + 1; save.set('meta', m); save.set('gold', gold - cost); sfx.coin(); showShop() }
    box.appendChild(b)
  }
  $('#shop').hidden = false
}
$('#shop-btn').onclick = () => { $('#title').hidden = true; showShop() }
$('#shop-close').onclick = () => { $('#shop').hidden = true; showTitle() }
$('#again').onclick = () => { $('#over').hidden = true; showTitle() }
$('#pause').onclick = () => {
  if (!S || S.over || !$('#levelup').hidden) return
  paused = true; stick.end()
  $('#pause-build').innerHTML = Object.entries(S.weapons).map(([id, w]) => `<span style="color:${WEAPONS[id].color}">${WEAPONS[id].name} ${w.lvl}</span>`).join(' · ') + '<br>' + Object.entries(S.passives).map(([id, l]) => `${PASSIVES[id].name} ${l}`).join(' · ')
  $('#paused').hidden = false
}
$('#resume').onclick = () => { $('#paused').hidden = true; paused = false }
$('#quit').onclick = () => { $('#paused').hidden = true; endRun(false) }
$('#mute').onclick = (e) => { e.currentTarget.textContent = sfx.toggle() ? '🔇' : '🔊' }
$('#mute').textContent = sfx.muted ? '🔇' : '🔊'
document.addEventListener('visibilitychange', () => { if (document.hidden && S && !paused && !S.over) $('#pause').click() })
const _origLevelUp = levelUp
showTitle()
// debug hook for smoke tests
window.__sf = () => S
