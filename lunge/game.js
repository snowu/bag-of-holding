import { $, fullCanvas, loop, rng, dailySeed, store, Particles, Shake, sfx, buzz, offline, installButton, ease, clamp } from '../shared/core.js'

offline('../')
installButton($('#install'))
const save = store('lunge')

// ---------- hex math (axial, pointy-top) ----------
const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]]
const key = (q, r) => q + ',' + r
const dist = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.q + a.r - b.q - b.r) + Math.abs(a.r - b.r)) / 2
const add = (a, d, k = 1) => ({ q: a.q + d[0] * k, r: a.r + d[1] * k })
function lineDir(a, b) {
  const n = dist(a, b); if (!n) return null
  for (const d of DIRS) if (a.q + d[0] * n === b.q && a.r + d[1] * n === b.r) return d
  return null
}
const SQ3 = Math.sqrt(3)

// ---------- content ----------
const R = 4
const TYPES = {
  foot: { name: 'Footman', color: '#ff4d5e', cd: 0, cost: 1, from: 1, tip: 'Hits you when adjacent.' },
  archer: { name: 'Archer', color: '#7bd66b', cd: 1, cost: 2, from: 2, tip: 'Shoots along straight lines, 2–5 tiles, if nothing is in the way. Reloads 1 turn.' },
  bomber: { name: 'Bomber', color: '#ffae3d', cd: 3, cost: 2, from: 3, tip: 'Lobs a bomb at you from 2–3 tiles. It blows up 2 turns later, radius 1. Hurts enemies too.' },
  wizard: { name: 'Wizard', color: '#c07bff', cd: 2, cost: 3, from: 4, tip: 'Beam along a straight line, 2–5 tiles. Recharges 2 turns.' },
}
const BLESSINGS = [
  { id: 'vital', name: 'Vitality', text: '+1 max heart and heal 1.', apply: (G) => { G.maxHp++; G.hp = Math.min(G.maxHp, G.hp + 1) } },
  { id: 'mend', name: 'Mending', text: 'Heal to full.', apply: (G) => { G.hp = G.maxHp }, ok: (G) => G.hp < G.maxHp },
  { id: 'spring', name: 'Spring Heels', text: 'Leap recharges 1 turn faster.', apply: (G) => { G.leapMax = Math.max(2, G.leapMax - 1) }, ok: (G) => G.leapMax > 2 },
  { id: 'bulwark', name: 'Bulwark', text: 'Bash recharges 1 turn faster.', apply: (G) => { G.bashMax = Math.max(1, G.bashMax - 1) }, ok: (G) => G.bashMax > 1 },
  { id: 'reach', name: 'Long Arm', text: 'Spear throw range +1.', apply: (G) => { G.throwRange++ }, ok: (G) => G.throwRange < 6 },
  { id: 'quake', name: 'Quake Landing', text: 'Leaping kills enemies you land next to, instead of stunning them.', apply: (G) => { G.up.quake = true }, ok: (G) => !G.up.quake },
  { id: 'recall', name: 'Recall', text: 'Your thrown spear flies back to your hand.', apply: (G) => { G.up.recall = true }, ok: (G) => !G.up.recall },
  { id: 'crush', name: 'Crushing Bash', text: 'Bashing an enemy into another kills both.', apply: (G) => { G.up.crush = true }, ok: (G) => !G.up.crush },
  { id: 'blood', name: 'Bloodlust', text: 'Every 6 kills heals 1 heart.', apply: (G) => { G.up.blood = true }, ok: (G) => !G.up.blood },
  { id: 'fuse', name: 'Blast Ward', text: 'Bombs no longer hurt you.', apply: (G) => { G.up.ward = true }, ok: (G) => !G.up.ward },
  { id: 'lunge2', name: 'Long Lunge', text: 'Lunge also strikes enemies 2 tiles beyond an empty gap.', apply: (G) => { G.up.lunge2 = true }, ok: (G) => !G.up.lunge2 },
]

// ---------- state ----------
let G = null
let busyUntil = 0
let now = 0
const parts = new Particles()
const shake = new Shake()
const fx = [] // timed visual effects: {t0, dur, draw(ctx,p)}
let flashMsg = null
let hpFlash = 0

function newRun(daily) {
  const seed = daily ? dailySeed(7) : (Math.random() * 2 ** 31) | 0
  G = { seed, daily, rand: rng(seed), depth: 0, hp: 3, maxHp: 3, kills: 0, turns: 0, leapCd: 0, bashCd: 0, leapMax: 5, bashMax: 4, throwRange: 3, up: {}, bloodCount: 0 }
  nextFloor()
}

function nextFloor() {
  G.depth++
  const rand = G.rand
  let tries = 0
  for (;;) {
    tries++
    const cells = new Map()
    for (let q = -R; q <= R; q++) for (let r = -R; r <= R; r++) if (Math.abs(q + r) <= R) cells.set(key(q, r), { q, r, type: 'floor' })
    const all = [...cells.values()]
    const lavaN = Math.floor(all.length * Math.min(0.2, 0.07 + G.depth * 0.008))
    rand.shuffle(all)
    // start on the bottom rim, stairs on the top rim
    const start = rand.pick(all.filter((c) => c.r === R || (c.r >= R - 1 && Math.abs(c.q + c.r) === R)))
    const top = all.filter((c) => c.r <= -R + 1 && dist(c, start) >= 2 * R - 1)
    const stairs = rand.pick(top.length ? top : all.filter((c) => dist(c, start) >= R))
    let n = 0
    for (const c of all) {
      if (n >= lavaN) break
      if (dist(c, start) <= 1 || c === stairs) continue
      c.type = 'lava'; n++
    }
    stairs.type = 'stairs'
    // connectivity
    const seen = new Set([key(start.q, start.r)]); const qu = [start]
    while (qu.length) { const c = qu.shift(); for (const d of DIRS) { const k = key(c.q + d[0], c.r + d[1]); const nc = cells.get(k); if (nc && nc.type !== 'lava' && !seen.has(k)) { seen.add(k); qu.push(nc) } } }
    if (!seen.has(key(stairs.q, stairs.r)) && tries < 40) continue
    for (const c of all) if (c.type !== 'lava' && !seen.has(key(c.q, c.r))) c.type = 'lava'
    const free = all.filter((c) => c.type === 'floor' && dist(c, start) >= 2)
    if (G.depth > 1) { const alt = rand.pick(free.filter((c) => dist(c, start) >= 2 && dist(c, stairs) >= 2)); if (alt) alt.type = 'altar' }
    G.cells = cells
    G.player = { q: start.q, r: start.r, view: view(start.q, start.r) }
    G.spear = { held: true, q: 0, r: 0 }
    G.bombs = []
    G.enemies = []
    G.altarUsed = false
    G.cleared = false
    let budget = 2 + Math.floor(G.depth * 1.35)
    const pool = Object.entries(TYPES).filter(([, t]) => t.from <= G.depth)
    const spots = rand.shuffle(all.filter((c) => c.type === 'floor' && dist(c, start) >= 3))
    let id = 0
    while (budget > 0 && spots.length) {
      const [type, t] = rand.pick(pool)
      if (t.cost > budget) { if (budget >= 1) { const c = spots.pop(); G.enemies.push(enemy('foot', c, id++)) } break }
      const c = spots.pop(); budget -= t.cost
      G.enemies.push(enemy(type, c, id++))
    }
    break
  }
  if (G.depth > 1) sfx.power()
  banner(G.depth === 1 ? 'Depth 1' : `Depth ${G.depth}`)
}

function enemy(type, c, id) {
  return { id, type, q: c.q, r: c.r, cd: TYPES[type].cd ? 1 : 0, stun: 0, view: view(c.q, c.r), born: now }
}

// ---------- layout ----------
let V, size = 30, ox = 0, oy = 0
function layout(v) {
  const top = 74, bottom = 120
  size = Math.min(v.w / (SQ3 * (2 * R + 1.3)), (v.h - top - bottom) / (3 * R + 2.4))
  size = clamp(size, 14, 60)
  ox = v.w / 2; oy = top + (v.h - top - bottom) / 2
}
V = fullCanvas($('#c'), layout)
const ctx = V.ctx
const px = (q, r) => ({ x: ox + size * SQ3 * (q + r / 2), y: oy + size * 1.5 * r })
function view(q, r) { const p = px(q, r); return { q, r, fq: q, fr: r, t0: 0, dur: 1, arc: 0 } }
function setView(ent, q, r, delay = 0, dur = 0.11, arc = 0) {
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
const walkable = (c) => { const k = cellAt(c); return k && k.type !== 'lava' }
function clearBetween(a, b, ignore) {
  const d = lineDir(a, b), n = dist(a, b)
  for (let i = 1; i < n; i++) { const c = add(a, d, i); const e = enemyAt(c); if (e && e !== ignore) return false }
  return true
}
function canAttackFrom(e, c) {
  const d = dist(e, c)
  if (e.type === 'foot') return d === 1
  if (e.type === 'archer' || e.type === 'wizard') return d >= 2 && d <= 5 && !!lineDir(e, c) && clearBetween(e, c, e)
  if (e.type === 'bomber') return d >= 2 && d <= 3
  return false
}
function threatMap() {
  const m = new Map()
  for (const c of G.cells.values()) {
    if (c.type === 'lava') continue
    let n = 0
    for (const e of G.enemies) if (e.stun === 0 && e.cd <= 1 && e.type !== 'bomber' && canAttackFrom(e, c)) n++
    for (const b of G.bombs) if (b.fuse === 1 && dist(b, c) <= 1 && !G.up.ward) n++
    if (n) m.set(key(c.q, c.r), n)
  }
  return m
}

// ---------- player actions ----------
function onTap(x, y) {
  if (!G || G.over || picking || now < busyUntil) return
  const c = pixelToHex(x, y)
  if (!cellAt(c)) return
  const p = G.player, d = dist(p, c), e = enemyAt(c)
  if (d === 0) { sfx.click(); endTurn(); return }
  if (e) {
    if (d === 1) {
      if (G.bashCd === 0) return bash(e)
      return toast(`Shield recharging (${G.bashCd})`)
    }
    if (G.spear.held && lineDir(p, c) && d <= G.throwRange && clearBetween(p, c)) return throwSpear(e)
    if (!G.spear.held) return toast('Spear is on the floor, go pick it up')
    return toast(TYPES[e.type].name + ': ' + TYPES[e.type].tip)
  }
  if (!walkable(c)) return toast(cellAt(c).type === 'lava' ? 'Lava. Bash enemies into it!' : '')
  if (d === 1) return move(c)
  if (d === 2) {
    if (G.leapCd === 0) return leap(c)
    return toast(`Leap recharging (${G.leapCd})`)
  }
}

function kill(e, delay = 0, how = 'stab') {
  G.enemies = G.enemies.filter((x) => x !== e)
  G.kills++
  const p = px(e.q, e.r), col = TYPES[e.type].color
  fx.push({ t0: now + delay, dur: 0.01, fire() { parts.burst(p.x, p.y, 18, { color: [col, '#fff'], speed: 220, life: 0.5, size: 4 }); parts.ring(p.x, p.y, { color: col, size: size * 1.2 }); shake.add(5); sfx.kill(); buzz(15) } })
  if (G.up.blood) { G.bloodCount++; if (G.bloodCount % 6 === 0 && G.hp < G.maxHp) { G.hp++; fx.push({ t0: now + delay, dur: 0.01, fire() { const pp = px(G.player.q, G.player.r); parts.text(pp.x, pp.y - 20, '+1 ♥', { color: '#ff7a9a' }) } }) } }
}

function move(c) {
  const p = G.player, from = { q: p.q, r: p.r }, d = lineDir(from, c)
  const before = G.enemies.filter((e) => dist(e, from) === 1)
  p.q = c.q; p.r = c.r
  setView(p, c.q, c.r, 0, 0.1)
  sfx.step()
  let k = 0
  if (G.spear.held) {
    // lunge: stepping toward an enemy straight ahead
    let tgt = enemyAt(add(c, d))
    if (!tgt && G.up.lunge2 && walkable(add(c, d))) tgt = enemyAt(add(c, d, 2))
    if (tgt && !before.includes(tgt)) {
      lungeFx(c, tgt); kill(tgt, 0.08, 'lunge'); k++
    }
    for (const e of before) if (G.enemies.includes(e) && dist(e, c) === 1) { stabFx(c, e); kill(e, 0.08); k++ }
  }
  if (k >= 2) fx.push({ t0: now + 0.1, dur: 0.01, fire() { const pp = px(c.q, c.r); parts.text(pp.x, pp.y - 30, k + 'x COMBO', { color: '#ffd84a', size: 18 }) } })
  afterMove()
}

function leap(c) {
  const p = G.player
  p.q = c.q; p.r = c.r
  setView(p, c.q, c.r, 0, 0.22, size * 1.1)
  sfx.dash()
  G.leapCd = G.leapMax + 1
  fx.push({ t0: now + 0.22, dur: 0.01, fire() {
    const pp = px(c.q, c.r); parts.ring(pp.x, pp.y, { color: '#8fd3ff', size: size * 2.2, width: 4 }); shake.add(6); sfx.hit()
  } })
  for (const e of [...G.enemies]) if (dist(e, c) === 1) {
    if (G.up.quake) kill(e, 0.24)
    else { e.stun = Math.max(e.stun, 1) }
  }
  afterMove()
}

function bash(e) {
  const p = G.player, d = lineDir(p, e)
  G.bashCd = G.bashMax + 1
  sfx.block(); buzz(20)
  const to = add(e, d), cell = cellAt(to), other = enemyAt(to)
  const pp = px(p.q, p.r), ep = px(e.q, e.r)
  parts.burst((pp.x + ep.x) / 2, (pp.y + ep.y) / 2, 10, { color: '#cfe8ff', speed: 160, life: 0.3 })
  shake.add(4)
  if (!cell) { e.stun = 2; bounce(e, d) }
  else if (cell.type === 'lava') {
    e.q = to.q; e.r = to.r; setView(e, to.q, to.r, 0, 0.12)
    kill(e, 0.12, 'lava')
    fx.push({ t0: now + 0.12, dur: 0.01, fire() { const lp = px(to.q, to.r); parts.burst(lp.x, lp.y, 20, { color: ['#ff6a00', '#ffd000'], speed: 140, grav: -200, life: 0.7 }); parts.text(lp.x, lp.y - 20, 'SIZZLE', { color: '#ffae3d' }) } })
  } else if (other) {
    if (G.up.crush) { kill(e, 0.05); kill(other, 0.1) }
    else { e.stun = 2; other.stun = 2; bounce(e, d) }
  } else {
    e.q = to.q; e.r = to.r; e.stun = Math.max(e.stun, 1); setView(e, to.q, to.r, 0, 0.12)
  }
  endTurn()
}
function bounce(e, d) {
  const v = e.view
  v.fq = e.q + d[0] * 0.35; v.fr = e.r + d[1] * 0.35; v.q = e.q; v.r = e.r; v.t0 = now; v.dur = 0.15; v.arc = 0
}

function throwSpear(e) {
  const p = G.player
  const a = px(p.q, p.r), b = px(e.q, e.r)
  sfx.swing()
  fx.push({ t0: now, dur: 0.12, draw(c, t) { const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t; spearLine(c, x - (b.x - a.x) * 0.15, y - (b.y - a.y) * 0.15, x, y) } })
  kill(e, 0.12)
  busyUntil = Math.max(busyUntil, now + 0.14)
  if (G.up.recall) { G.spear.held = true; fx.push({ t0: now + 0.14, dur: 0.14, draw(c, t) { const x = b.x + (a.x - b.x) * t, y = b.y + (a.y - b.y) * t; spearLine(c, x, y, x + (b.x - a.x) * 0.15, y + (b.y - a.y) * 0.15) } }) }
  else { G.spear.held = false; G.spear.q = e.q; G.spear.r = e.r }
  endTurn()
}

function lungeFx(c, e) {
  const a = px(c.q, c.r), b = px(e.q, e.r)
  fx.push({ t0: now + 0.05, dur: 0.12, draw(cx, t) { cx.strokeStyle = `rgba(255,255,255,${1 - t})`; cx.lineWidth = 6 * (1 - t); cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke() } })
  parts.text(b.x, b.y - 24, 'LUNGE', { color: '#8fd3ff', size: 14 })
}
function stabFx(c, e) {
  const a = px(c.q, c.r), b = px(e.q, e.r)
  fx.push({ t0: now + 0.05, dur: 0.1, draw(cx, t) { cx.strokeStyle = `rgba(255,240,200,${1 - t})`; cx.lineWidth = 5; cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(a.x + (b.x - a.x) * (0.4 + 0.6 * t), a.y + (b.y - a.y) * (0.4 + 0.6 * t)); cx.stroke() } })
}

function afterMove() {
  const p = G.player, c = cellAt(p)
  if (!G.spear.held && p.q === G.spear.q && p.r === G.spear.r) { G.spear.held = true; sfx.pickup() }
  if (c.type === 'stairs') {
    busyUntil = now + 0.35
    setTimeout(() => descend(), 330)
    return
  }
  if (c.type === 'altar' && !G.altarUsed) { G.altarUsed = true; c.type = 'floor'; setTimeout(() => openAltar(() => endTurn()), 150); return }
  endTurn()
}

function descend() {
  if (G.enemies.length === 0) { /* already rewarded */ }
  save.set('best', Math.max(save.get('best', 0), G.depth))
  if (G.depth === 12 && !G.won) { G.won = true; save.set('wins', save.get('wins', 0) + 1); sfx.win(); showWin(); return }
  nextFloor()
}

// ---------- enemy phase ----------
function endTurn() {
  G.turns++
  const start = Math.max(busyUntil, now) - now + 0.04
  let t = start
  // bombs tick
  for (const b of [...G.bombs]) {
    b.fuse--
    if (b.fuse <= 0) {
      G.bombs = G.bombs.filter((x) => x !== b)
      const bp = px(b.q, b.r)
      fx.push({ t0: now + t, dur: 0.01, fire() { parts.burst(bp.x, bp.y, 30, { color: ['#ffae3d', '#ff4d1a', '#fff3b0'], speed: 260, life: 0.5, size: 5 }); parts.ring(bp.x, bp.y, { color: '#ffae3d', size: size * 2.6, width: 6 }); shake.add(10); sfx.boom(); buzz(40) } })
      if (dist(b, G.player) <= 1 && !G.up.ward) hurt(t, 'bomb')
      for (const e of [...G.enemies]) if (dist(e, b) <= 1) kill(e, t)
      t += 0.08
    }
  }
  const order = [...G.enemies].sort((a, b) => dist(a, G.player) - dist(b, G.player))
  for (const e of order) {
    if (!G.enemies.includes(e)) continue
    if (e.stun > 0) { e.stun--; continue }
    if (e.cd > 0) e.cd--
    const p = G.player
    if (e.cd === 0 && canAttackFrom(e, p) && !(e.type === 'bomber' && G.bombs.some((b) => b.q === p.q && b.r === p.r))) {
      attack(e, t); e.cd = TYPES[e.type].cd + (TYPES[e.type].cd ? 1 : 0); t += 0.12
    } else {
      const to = stepFor(e)
      if (to) { e.q = to.q; e.r = to.r; setView(e, to.q, to.r, t, 0.1) ; t += 0.03 }
    }
  }
  busyUntil = Math.max(busyUntil, now + t + 0.05)
  if (G.leapCd > 0) G.leapCd--
  if (G.bashCd > 0) G.bashCd--
  if (!G.cleared && G.enemies.length === 0) {
    G.cleared = true
    const heal = G.hp < G.maxHp
    if (heal) G.hp++
    fx.push({ t0: now + t, dur: 0.01, fire() { const pp = px(G.player.q, G.player.r); parts.text(pp.x, pp.y - 30, heal ? 'CLEARED +1 ♥' : 'CLEARED', { color: '#7dffb0', size: 18 }); sfx.coin() } })
  }
}

function attack(e, t) {
  const a = px(e.q, e.r), p = G.player, b = px(p.q, p.r), col = TYPES[e.type].color
  if (e.type === 'foot') {
    const d = lineDir(e, p)
    const v = e.view
    fx.push({ t0: now + t, dur: 0.01, fire() { v.fq = e.q + d[0] * 0.45; v.fr = e.r + d[1] * 0.45; v.q = e.q; v.r = e.r; v.t0 = now; v.dur = 0.16; v.arc = 0; sfx.swing() } })
    hurt(t + 0.06)
  } else if (e.type === 'archer') {
    fx.push({ t0: now + t, dur: 0.12, draw(c, k) { const x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k; c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.moveTo(x - (b.x - a.x) * 0.12, y - (b.y - a.y) * 0.12); c.lineTo(x, y); c.stroke() } })
    fx.push({ t0: now + t, dur: 0.01, fire() { sfx.swing() } })
    hurt(t + 0.12)
  } else if (e.type === 'wizard') {
    fx.push({ t0: now + t, dur: 0.3, draw(c, k) { c.strokeStyle = col; c.globalAlpha = 1 - k; c.lineWidth = 10 * (1 - k) + 2; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); c.globalAlpha = 1 } })
    fx.push({ t0: now + t, dur: 0.01, fire() { sfx.zap() } })
    hurt(t + 0.05)
  } else if (e.type === 'bomber') {
    const target = { q: p.q, r: p.r }
    fx.push({ t0: now + t, dur: 0.3, draw(c, k) { const x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k - Math.sin(Math.PI * k) * size * 2; c.fillStyle = '#222'; c.beginPath(); c.arc(x, y, size * 0.25, 0, 7); c.fill(); c.strokeStyle = '#ffae3d'; c.lineWidth = 2; c.stroke() } })
    const bomb = { q: target.q, r: target.r, fuse: 2, shown: now + t + 0.3 }
    G.bombs.push(bomb)
  }
}

function hurt(t, why) {
  G.hp--
  const dead = G.hp <= 0
  fx.push({ t0: now + t, dur: 0.01, fire() {
    const pp = px(G.player.q, G.player.r)
    parts.burst(pp.x, pp.y, 16, { color: ['#ff3355', '#fff'], speed: 200, life: 0.4 })
    shake.add(12); hpFlash = 1; sfx.hurt(); buzz(80)
    if (dead) gameOver()
  } })
  if (dead) { G.over = true; busyUntil = now + 10 }
}

function stepFor(e) {
  const p = G.player
  const opts = [{ q: e.q, r: e.r }]
  for (const d of DIRS) {
    const c = add(e, d)
    if (!walkable(c) || enemyAt(c) || (c.q === p.q && c.r === p.r)) continue
    if (cellAt(c).type === 'stairs') continue
    opts.push(c)
  }
  const score = (c) => {
    const d = dist(c, p)
    if (e.type === 'foot') return d
    if (e.type === 'archer' || e.type === 'wizard') {
      const lined = d >= 2 && d <= 5 && lineDir(c, p) && clearBetween(c, p, e)
      return (lined ? 0 : 6) + Math.abs(d - 3) + (d <= 1 ? 8 : 0)
    }
    if (e.type === 'bomber') return Math.abs(d - 3) + (d <= 1 ? 6 : 0)
    return d
  }
  let best = null, bs = Infinity
  for (const c of opts) { const s = score(c) + G.rand.next() * 0.3; if (s < bs) { bs = s; best = c } }
  if (!best || (best.q === e.q && best.r === e.r)) return null
  return best
}

// ---------- overlays ----------
let picking = false
function openAltar(done) {
  picking = true
  const pool = G.rand.shuffle(BLESSINGS.filter((b) => !b.ok || b.ok(G))).slice(0, 3)
  const box = $('#altar-choices'); box.innerHTML = ''
  sfx.power()
  for (const b of pool) {
    const el = document.createElement('button')
    el.className = 'choice'; el.innerHTML = `<b>${b.name}</b>${b.text}`
    el.onclick = () => { b.apply(G); sfx.pickup(); $('#altar').hidden = true; picking = false; done() }
    box.appendChild(el)
  }
  $('#altar').hidden = false
}
function gameOver() {
  sfx.lose()
  save.set('best', Math.max(save.get('best', 0), G.depth))
  if (G.daily) save.set('daily-' + G.seed, Math.max(save.get('daily-' + G.seed, 0), G.depth))
  setTimeout(() => {
    $('#over-text').textContent = `Fell on depth ${G.depth} · ${G.kills} kills · ${G.turns} turns`
    $('#over-best').textContent = `Best depth: ${save.get('best', 0)}`
    $('#over').hidden = false
  }, 700)
}
function showWin() {
  $('#win-text').textContent = `You reached the Ember at depth 12 · ${G.kills} kills · ${G.turns} turns. Keep diving for a deeper record?`
  $('#win').hidden = false
}
function toast(s) { if (s) flashMsg = { s, t: now } }
let bannerMsg = null
function banner(s) { bannerMsg = { s, t: now } }

// ---------- drawing ----------
function hexPath(c, x, y, s) {
  c.beginPath()
  for (let i = 0; i < 6; i++) { const a = Math.PI / 180 * (60 * i - 30); const X = x + s * Math.cos(a), Y = y + s * Math.sin(a); i ? c.lineTo(X, Y) : c.moveTo(X, Y) }
  c.closePath()
}
function spearLine(c, x1, y1, x2, y2) {
  c.strokeStyle = '#e8d9b0'; c.lineWidth = 3; c.lineCap = 'round'
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke()
  c.fillStyle = '#fff'; c.beginPath(); c.arc(x2, y2, 3, 0, 7); c.fill()
}

function draw() {
  const c = ctx
  c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0)
  c.fillStyle = '#0e0c16'; c.fillRect(0, 0, V.w, V.h)
  if (!G) return
  c.save(); c.translate(shake.x, shake.y)
  const threats = G.over ? new Map() : threatMap()
  const p = G.player
  const ready = now >= busyUntil && !G.over && !picking
  // tiles
  for (const cell of G.cells.values()) {
    const { x, y } = px(cell.q, cell.r)
    hexPath(c, x, y, size * 0.95)
    if (cell.type === 'lava') {
      const g = 0.5 + 0.5 * Math.sin(now * 2 + cell.q * 1.3 + cell.r * 0.7)
      c.fillStyle = `rgb(${150 + g * 60},${40 + g * 30},20)`; c.fill()
      c.fillStyle = `rgba(255,200,60,${0.25 + g * 0.2})`; c.beginPath(); c.arc(x + Math.sin(now + cell.q) * size * 0.2, y + Math.cos(now * 1.3 + cell.r) * size * 0.2, size * 0.18, 0, 7); c.fill()
      continue
    }
    const k = key(cell.q, cell.r)
    const th = threats.get(k)
    c.fillStyle = (cell.q + cell.r * 2) % 3 === 0 ? '#2a2638' : '#24212f'
    c.fill()
    if (th) { c.fillStyle = `rgba(255,50,80,${0.16 + 0.1 * Math.sin(now * 5) + 0.08 * th})`; c.fill() }
    // move hints
    if (ready) {
      const d = dist(cell, p)
      if (d === 1 && !enemyAt(cell)) { c.strokeStyle = 'rgba(140,200,255,.35)'; c.lineWidth = 2; hexPath(c, x, y, size * 0.8); c.stroke() }
      else if (d === 2 && G.leapCd === 0 && !enemyAt(cell)) { c.strokeStyle = 'rgba(140,200,255,.12)'; c.setLineDash([3, 4]); c.lineWidth = 1.5; hexPath(c, x, y, size * 0.75); c.stroke(); c.setLineDash([]) }
    }
    if (cell.type === 'stairs') {
      c.fillStyle = '#0a0910'; hexPath(c, x, y, size * 0.7); c.fill()
      for (let i = 0; i < 3; i++) { c.fillStyle = `rgba(160,220,255,${0.5 - i * 0.14})`; c.fillRect(x - size * 0.45 + i * size * 0.1, y - size * 0.3 + i * size * 0.22, size * 0.9 - i * size * 0.2, size * 0.12) }
    }
    if (cell.type === 'altar') {
      const g = 0.6 + 0.4 * Math.sin(now * 3)
      c.fillStyle = `rgba(255,216,74,${0.2 * g})`; c.beginPath(); c.arc(x, y, size * 0.75, 0, 7); c.fill()
      c.fillStyle = '#ffd84a'; c.beginPath(); c.moveTo(x, y - size * 0.45); c.lineTo(x + size * 0.3, y); c.lineTo(x, y + size * 0.45); c.lineTo(x - size * 0.3, y); c.closePath(); c.fill()
    }
    if (th && ready) { c.fillStyle = 'rgba(255,90,110,.8)'; c.font = `bold ${Math.round(size * 0.38)}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!'.repeat(Math.min(th, 3)), x, y + size * 0.52) }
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
  // spear on floor
  if (!G.spear.held) { const { x, y } = px(G.spear.q, G.spear.r); const bob = Math.sin(now * 4) * 2; spearLine(c, x - size * 0.4, y + size * 0.3 + bob, x + size * 0.4, y - size * 0.3 + bob) }
  // enemies
  for (const e of G.enemies) drawEnemy(c, e, ready)
  // player
  drawPlayer(c)
  for (const f of fx) if (f.draw && now >= f.t0 && now <= f.t0 + f.dur) f.draw(c, (now - f.t0) / f.dur)
  parts.draw(c)
  c.restore()
  drawHud(c)
}

function drawEnemy(c, e, ready) {
  const vp = viewPos(e.view), { x, y: y0 } = px(vp.q, vp.r)
  const t = TYPES[e.type], s = size * 0.42
  const spawn = clamp((now - e.born) / 0.3, 0, 1)
  const y = y0 - vp.lift + Math.sin(now * 3 + e.id) * 1.2
  c.save(); c.translate(x, y); c.scale(ease.outBack(spawn), ease.outBack(spawn))
  c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(0, s * 0.9, s * 0.9, s * 0.3, 0, 0, 7); c.fill()
  const ready2 = e.cd <= 1 && e.stun === 0
  c.fillStyle = e.stun ? '#777' : t.color
  c.beginPath()
  if (e.type === 'foot') { c.rect(-s * 0.75, -s * 0.75, s * 1.5, s * 1.5) }
  else if (e.type === 'archer') { c.moveTo(0, -s); c.lineTo(s * 0.9, s * 0.75); c.lineTo(-s * 0.9, s * 0.75); c.closePath() }
  else if (e.type === 'wizard') { c.moveTo(0, -s * 1.1); c.lineTo(s * 0.8, 0); c.lineTo(0, s * 1.0); c.lineTo(-s * 0.8, 0); c.closePath() }
  else { c.arc(0, 0, s * 0.85, 0, 7) }
  c.fill()
  c.lineWidth = 2; c.strokeStyle = 'rgba(0,0,0,.45)'; c.stroke()
  // eyes look at player
  const pp = G.player, ang = Math.atan2((pp.r - e.r) * 1.5, (pp.q + pp.r / 2) - (e.q + e.r / 2) + 0.0001)
  c.fillStyle = '#111'
  for (const sx of [-0.28, 0.28]) { c.beginPath(); c.arc(sx * s + Math.cos(ang) * 2, -s * 0.1 + Math.sin(ang) * 2, s * 0.13, 0, 7); c.fill() }
  c.restore()
  // status
  if (e.stun) { c.fillStyle = '#ffe66b'; c.font = `bold ${Math.round(size * 0.35)}px system-ui`; c.textAlign = 'center'; c.fillText('✶'.repeat(e.stun), x, y - s * 1.35) }
  else if (TYPES[e.type].cd) {
    const n = TYPES[e.type].cd + 1
    for (let i = 0; i < n - 1; i++) { c.fillStyle = e.cd > i + 1 ? 'rgba(255,255,255,.2)' : t.color; c.fillRect(x - (n - 1) * 4 + i * 8, y - s * 1.45, 6, 3) }
    if (ready2 && ready) { c.strokeStyle = t.color; c.globalAlpha = 0.4 + 0.3 * Math.sin(now * 6); c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, s * 1.35, 0, 7); c.stroke(); c.globalAlpha = 1 }
  }
}

function drawPlayer(c) {
  const p = G.player, vp = viewPos(p.view), { x, y: y0 } = px(vp.q, vp.r)
  const s = size * 0.45
  const y = y0 - vp.lift
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x, y0 + s * 0.9, s * 0.9 * (1 - vp.lift / (size * 3)), s * 0.3, 0, 0, 7); c.fill()
  const sq = 1 + Math.sin(now * 4) * 0.03
  c.save(); c.translate(x, y); c.scale(1 / sq, sq)
  c.fillStyle = '#4fb3ff'; c.beginPath(); c.arc(0, 0, s, 0, 7); c.fill()
  c.lineWidth = 2.5; c.strokeStyle = '#d6f0ff'; c.stroke()
  // shield
  c.fillStyle = G.bashCd === 0 ? '#cfe8ff' : '#56657a'
  c.beginPath(); c.arc(-s * 0.8, s * 0.15, s * 0.42, 0, 7); c.fill()
  c.restore()
  if (G.spear.held) spearLine(c, x + s * 0.5, y + s * 0.7, x + s * 1.1, y - s * 1.1)
}

function drawHud(c) {
  const top = Math.max(10, (window.visualViewport ? 0 : 0) + 12)
  c.textBaseline = 'middle'
  // hearts
  for (let i = 0; i < G.maxHp; i++) {
    const x = 60 + i * 28, y = top + 22
    c.fillStyle = i < G.hp ? (hpFlash > 0 && i === G.hp ? '#fff' : '#ff4d6d') : 'rgba(255,255,255,.15)'
    heart(c, x, y, 11)
  }
  c.fillStyle = '#fff'; c.font = 'bold 18px system-ui'; c.textAlign = 'right'
  c.fillText(`Depth ${G.depth}`, V.w - 56, top + 22)
  c.font = '13px system-ui'; c.fillStyle = '#9a96b0'
  c.fillText(`${G.kills} kills${G.daily ? ' · daily' : ''}`, V.w - 56, top + 44)
  // abilities
  const by = V.h - 70 - Math.max(0, 0)
  const ab = [
    { n: 'Spear', s: G.spear.held ? 'ready' : 'on floor', on: G.spear.held, col: '#e8d9b0' },
    { n: 'Leap', s: G.leapCd ? G.leapCd + ' turns' : 'ready', on: !G.leapCd, col: '#8fd3ff' },
    { n: 'Bash', s: G.bashCd ? G.bashCd + ' turns' : 'ready', on: !G.bashCd, col: '#cfe8ff' },
  ]
  const w = Math.min(110, (V.w - 40) / 3)
  ab.forEach((a, i) => {
    const x = V.w / 2 + (i - 1) * (w + 8)
    c.fillStyle = a.on ? 'rgba(255,255,255,.1)' : 'rgba(255,255,255,.04)'
    c.beginPath(); c.roundRect ? c.roundRect(x - w / 2, by, w, 48, 10) : c.rect(x - w / 2, by, w, 48); c.fill()
    c.textAlign = 'center'
    c.fillStyle = a.on ? a.col : '#666'; c.font = 'bold 15px system-ui'; c.fillText(a.n, x, by + 17)
    c.fillStyle = a.on ? '#cfc' : '#888'; c.font = '12px system-ui'; c.fillText(a.s, x, by + 35)
  })
  c.fillStyle = '#6f6a88'; c.font = '12px system-ui'; c.textAlign = 'center'
  c.fillText('Tap yourself to wait · red tiles get hit next turn', V.w / 2, by - 14)
  if (flashMsg && now - flashMsg.t < 2) {
    c.globalAlpha = clamp(2 - (now - flashMsg.t), 0, 1)
    c.fillStyle = 'rgba(0,0,0,.7)'; const tw = Math.min(V.w - 20, c.measureText(flashMsg.s).width + 30)
    c.font = '14px system-ui'
    c.fillRect(V.w / 2 - tw / 2, by - 56, tw, 28)
    c.fillStyle = '#fff'; c.fillText(flashMsg.s, V.w / 2, by - 42)
    c.globalAlpha = 1
  }
  if (bannerMsg && now - bannerMsg.t < 1.4) {
    const t = (now - bannerMsg.t) / 1.4
    c.globalAlpha = t < 0.2 ? t * 5 : 1 - Math.max(0, (t - 0.6) / 0.4)
    c.fillStyle = '#fff'; c.font = 'bold 40px system-ui'; c.textAlign = 'center'
    c.fillText(bannerMsg.s, V.w / 2, oy - size * 1.5 * R - 10 + (1 - ease.outCubic(Math.min(1, t * 3))) * 20)
    c.globalAlpha = 1
  }
}
function heart(c, x, y, r) {
  c.beginPath(); c.moveTo(x, y + r * 0.9)
  c.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.3, x, y - r * 0.4)
  c.bezierCurveTo(x + r * 0.6, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); c.fill()
}

// ---------- loop & input ----------
loop((dt) => {
  now += dt
  parts.update(dt); shake.update(dt)
  if (hpFlash > 0) hpFlash -= dt * 3
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i]
    if (f.fire && !f.fired && now >= f.t0) { f.fired = true; f.fire() }
    if (now > f.t0 + f.dur + 0.05 && (!f.fire || f.fired)) fx.splice(i, 1)
  }
}, draw)

$('#c').addEventListener('pointerdown', (e) => onTap(e.clientX, e.clientY))
window.addEventListener('keydown', (e) => { if (e.key === ' ' && G && !G.over) endTurnSafe() })
function endTurnSafe() { if (now >= busyUntil && !picking) endTurn() }

function start(daily) {
  for (const id of ['title', 'over', 'win', 'help']) $('#' + id).hidden = true
  newRun(daily)
}
$('#play').onclick = () => start(false)
$('#daily').onclick = () => start(true)
$('#again').onclick = () => start(false)
$('#to-title').onclick = () => { $('#over').hidden = true; showTitle() }
$('#continue').onclick = () => { $('#win').hidden = true; nextFloor() }
$('#how').onclick = () => { $('#help').hidden = false }
$('#help-close').onclick = () => { $('#help').hidden = true }
$('#mute').onclick = (e) => { e.currentTarget.textContent = sfx.toggle() ? '🔇' : '🔊' }
$('#mute').textContent = sfx.muted ? '🔇' : '🔊'
function showTitle() {
  $('#best').textContent = `Best depth ${save.get('best', 0)} · Ember reached ${save.get('wins', 0)}×`
  const dd = save.get('daily-' + dailySeed(7), 0)
  $('#daily').textContent = dd ? `Daily dive (best ${dd})` : 'Daily dive'
  $('#title').hidden = false
}
showTitle()
