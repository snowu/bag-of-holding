import { $, fullCanvas, loop, dailySeed, store, Particles, Shake, sfx, tone, buzz, offline, installButton, clamp, ease } from '../shared/core.js'
import { makeMap, renderMap } from '../shared/map.js'

offline('../')
installButton($('#install'))
const save = store('carom')

// ============================================================================
// Carom: billiards where you are the cue ball and the monsters are balls too.
// The table is W x H units. Everything that moves is a ball in B.balls; B.me is
// yours. Physics runs in fixed substeps so the aim preview, the bot and the real
// shot agree exactly.
// ============================================================================
const W = 100, H = 150, SUB = 1 / 240
const FRICTION = 42, DRAG = 0.28, STOP = 2.2, MAXV = 210
const TAU = Math.PI * 2
const hyp = Math.hypot

const HEROES = [
  { id: 'ivory', name: 'Ivory', unlock: 0, hp: 12, color: '#f5efdf', skill: 'Bite', text: 'Tap while rolling: snap toward your finger with a burst of speed.' },
  { id: 'anvil', name: 'Anvil', unlock: 5, hp: 14, color: '#aeb9c9', skill: 'Slam', text: 'Tap while rolling: stop dead and blast everything nearby. Heavier.' },
  { id: 'prism', name: 'Prism', unlock: 9, hp: 10, color: '#8fe8ff', skill: 'Split', text: 'Tap while rolling: two ghost balls fork off and finish the shot with you.' },
]
const FOES = {
  bully: { name: 'Bully', c: '#e2574c', r: 5.6, hp: 4, tip: 'Rolls straight at you, as far as its ring.', act: 'charge', v: 88, dmg: 2 },
  imp: { name: 'Imp', c: '#f08a4b', r: 4.1, hp: 2, tip: 'Small and quick. Rolls at you.', act: 'charge', v: 92, dmg: 1 },
  spit: { name: 'Spitter', c: '#7cc36a', r: 5, hp: 3, tip: 'Spits in a straight line. Hide behind another ball.', act: 'spit', dmg: 2 },
  fuse: { name: 'Fuse', c: '#33313f', r: 5.2, hp: 4, tip: 'Counts down, then blows up everything around it — friends too.', act: 'fuse', dmg: 4 },
  jelly: { name: 'Jelly', c: '#c86bd8', r: 6.6, hp: 6, tip: 'A solid hit splits it in two.', act: 'charge', v: 68, dmg: 1 },
  dough: { name: 'Dough', c: '#e6c08a', r: 4.6, hp: 4, tip: 'Swells every turn. Once huge, it rolls.', act: 'grow', dmg: 3 },
  nurse: { name: 'Nurse', c: '#f4f1f5', r: 5, hp: 3, tip: 'Heals the most wounded ball.', act: 'heal' },
  shell: { name: 'Shell', c: '#4c86c9', r: 6, hp: 4, tip: 'Armoured on the side facing you. Bank in from behind.', act: 'charge', v: 80, dmg: 2, shield: true },
  lode: { name: 'Lode', c: '#5a5fd0', r: 5.8, hp: 5, tip: 'Bends your path toward it while you roll.', act: 'charge', v: 58, dmg: 2, pull: true },
  wisp: { name: 'Wisp', c: '#9ff3e2', r: 5, hp: 3, tip: 'Only solid every other turn.', act: 'charge', v: 96, dmg: 2, phase: true },
  eight: { name: 'The Eight', c: '#15131c', r: 8.6, hp: 18, boss: true, tip: 'Only bank shots hurt it: touch a cushion first.', act: 'charge', v: 112, dmg: 3, bankOnly: true },
  queen: { name: 'Queen Jelly', c: '#d44fb0', r: 10.5, hp: 26, boss: true, tip: 'Sheds a jelly each time she is hurt badly.', act: 'charge', v: 84, dmg: 3 },
  house: { name: 'The House', c: '#d9a72e', r: 10, hp: 34, boss: true, tip: 'Always wins. Armoured, calls for help, and moves the pockets.', act: 'house', dmg: 3, shield: true, heavy: 5 },
}
const RELICS = [
  { id: 'chalk', i: '🟦', name: 'Blue Chalk', text: 'First hit of every shot deals +1.' },
  { id: 'rail', i: '🛤️', name: 'Rail Runner', text: 'Cushions speed you up instead of slowing you.' },
  { id: 'hot', i: '🔥', name: 'Hot Rails', text: 'Heat can reach 5 instead of 3.' },
  { id: 'keg', i: '💥', name: 'Powder Keg', text: 'Your third cushion in a shot sets off a blast around you.' },
  { id: 'static', i: '⚡', name: 'Static', text: 'Your hits arc 1 damage to the nearest other enemy.' },
  { id: 'comet', i: '☄️', name: 'Comet Tail', text: 'Enemies knocked into each other take +1.' },
  { id: 'core', i: '⚫', name: 'Heavy Core', text: 'You weigh far more: enemies fly further.' },
  { id: 'feather', i: '🪶', name: 'Feather Cue', text: 'Shots are 20% faster.' },
  { id: 'felt', i: '🩸', name: 'Thirsty Felt', text: 'Potting an enemy heals 1.' },
  { id: 'change', i: '🪙', name: 'Pocket Change', text: 'Potting pays 5 extra chalk.' },
  { id: 'wide', i: '🕳️', name: 'Wide Pockets', text: 'Pockets swallow enemies from further out.' },
  { id: 'ring', i: '🛟', name: 'Life Ring', text: 'The first time you fall in each fight is free.' },
  { id: 'spike', i: '🦔', name: 'Spiked Shell', text: 'Enemies that ram you take 2.' },
  { id: 'padding', i: '🧥', name: 'Padding', text: 'Start each fight with 3 shield.' },
  { id: 'twice', i: '✌️', name: 'Double Time', text: 'Use your skill twice per shot.' },
  { id: 'eye', i: '👁️', name: 'Third Eye', text: 'The aim line sees two more bounces.' },
  { id: 'frost', i: '❄️', name: 'Frost Tip', text: 'The first enemy you hit each shot skips its turn.' },
  { id: 'splinter', i: '✴️', name: 'Splinter', text: 'Enemies that die on the table burst, hurting neighbours for 2.' },
  { id: 'cull', i: '🪓', name: 'Cull', text: 'Anything left on 1 health dies.' },
  { id: 'encore', i: '🎩', name: 'Encore', text: 'A shot with 5 or more hits heals 2.' },
  { id: 'home', i: '🧲', name: 'Magnet Cue', text: 'You curve gently toward the nearest enemy.' },
  { id: 'glass', i: '🥃', name: 'Glass Ball', text: 'All your hits deal +1. Falling in costs 2 more.' },
  { id: 'trick', i: '🃏', name: 'Trick Shot', text: 'If you banked first, every enemy you hit skips its turn.' },
  { id: 'bounce', i: '🎪', name: 'Bumper Crop', text: 'Two extra bumpers on every table, and bumpers add heat.' },
]
// How far a charge of speed v still hurts. Drawn as a ring, so where you stop is a choice.
function reach(v) { let d = 0; while (v > 18) { d += v / 120; v -= (FRICTION + v * DRAG) / 120 } return d }
const reachOf = (e) => { const d = FOES[e.foe]; if (d.act === 'charge' || (d.act === 'grow' && e.r >= 8)) return reach(d.v || 80) + 5 + e.r; return d.act === 'fuse' && e.count <= 1 ? 33 : d.act === 'house' && B.turn % 3 === 2 ? reach(120) + 15 : 0 }
const relic = (id) => RELICS.find((r) => r.id === id)
const KINDS = {
  fight: { icon: '🎱', name: 'Fight', color: '#e2574c' }, elite: { icon: '💀', name: 'Hustler', color: '#ff9f43' },
  shop: { icon: '🪙', name: 'Shop', color: '#ffd76a' }, rest: { icon: '🍹', name: 'Bar', color: '#7bd66b' },
  trick: { icon: '🎯', name: 'Trick shot', color: '#8fe8ff' }, boss: { icon: '👑', name: 'Boss', color: '#d44fb0' },
}
const ACTS = [
  { name: 'The Back Room', felt: '#14544c', felt2: '#0c3934', rail: '#4a2419', glow: '#ffd9a0', boss: 'eight', pool: ['bully', 'imp', 'spit', 'fuse', 'dough'] },
  { name: 'The Velvet Lounge', felt: '#54204b', felt2: '#371432', rail: '#241a36', glow: '#ffa6e8', boss: 'queen', pool: ['bully', 'spit', 'jelly', 'nurse', 'shell', 'lode', 'fuse'] },
  { name: 'The High Table', felt: '#1c2b5c', felt2: '#101a3d', rail: '#5a4214', glow: '#ffe28a', boss: 'house', pool: ['shell', 'wisp', 'lode', 'jelly', 'spit', 'nurse', 'fuse', 'bully'] },
]

// ---------- state ----------
let G = null, B = null, SIM = false
let now = 0, frozen = 0, slow = 1, msg = null, picked = null
const parts = new Particles(), shake = new Shake()
const has = (id) => G.relics.includes(id)
function rnd() { let t = (G.rs = (G.rs + 0x6d2b79f5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const pick = (a) => a[Math.floor(rnd() * a.length)]
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
const heroDef = () => HEROES.find((h) => h.id === G.hero)
let hero = save.get('hero', 'ivory')

function newRun(daily) {
  const seed = daily ? dailySeed(23) : (Math.random() * 2 ** 31) | 0
  G = { rs: seed >>> 0, seed, daily, hero: daily ? 'ivory' : hero, act: 0, relics: [], chalk: 20, floor: 0, stats: { shots: 0, pots: 0, best: 0, dmg: 0 }, at: { layer: -1, i: 0 }, path: [] }
  G.hp = G.maxHp = heroDef().hp
  G.map = actMap()
  showMap()
}
function actMap() {
  return makeMap(rnd, 6, (l, n) => l === n - 1 ? 'boss' : l === 0 ? 'fight' : l === n - 2 ? (rnd() < 0.6 ? 'rest' : 'shop') : l === 2 ? pick(['trick', 'elite', 'shop']) : pick(['fight', 'fight', 'elite', 'trick', 'fight']))
}
const persist = () => save.set('run', G)

// ---------- table setup ----------
const POCKETS = {
  six: [[5, 5], [95, 5], [3, 75], [97, 75], [5, 145], [95, 145]],
  four: [[5, 5], [95, 5], [5, 145], [95, 145]],
  mid: [[50, 4], [3, 60], [97, 60], [50, 146]],
  inner: [[28, 50], [72, 50], [50, 100]],
}
function ball(o) { return { x: 0, y: 0, vx: 0, vy: 0, r: 5, m: 1, hp: 1, max: 1, t: 0, seen: 0, hitT: -9, roll: 0, ...o } }
function foe(type, x, y, lvl = 0) {
  const d = FOES[type], hp = d.hp + (d.boss ? 0 : lvl)
  return ball({ foe: type, x, y, r: d.r, m: d.heavy || (d.r / 5) ** 2, hp, max: hp, count: 3, solid: true, shieldA: Math.PI / 2, id: B.nid++, bornT: now + B.nid * 0.05, phaseHp: hp })
}
function freeSpot(r, y0, y1) {
  for (let k = 0; k < 300; k++) {
    const x = 10 + rnd() * 80, y = y0 + rnd() * (y1 - y0)
    if (B.balls.every((b) => hyp(b.x - x, b.y - y) > b.r + r + 3) && B.pockets.every((p) => hyp(p.x - x, p.y - y) > p.r + r + 4) && B.bumpers.every((p) => hyp(p.x - x, p.y - y) > p.r + r + 3)) return [x, y]
  }
  return [20 + rnd() * 60, y0 + 5]
}
function setup(kind) {
  const act = G.act, layout = kind === 'boss' ? 'four' : pick(['six', 'six', 'four', 'mid', act ? 'inner' : 'six'])
  B = { kind, turn: 0, phase: 'aim', balls: [], bumpers: [], patches: [], shots: [], nid: 1, combo: 0, heat: 0, rails: 0, skill: 0, fell: 0, shield: has('padding') ? 3 : 0, queue: [], wait: 0, bornT: now, fx: [], pockets: POCKETS[layout].map(([x, y]) => ({ x, y, r: 6.6 })) }
  B.me = ball({ me: true, x: 50, y: 122, r: 5, m: G.hero === 'anvil' ? 1.7 : 1.15 })
  if (has('core')) B.me.m *= 1.8
  B.balls.push(B.me)
  const nb = (kind === 'trick' ? 1 : Math.floor(rnd() * 3)) + (has('bounce') ? 2 : 0)
  for (let i = 0; i < nb; i++) { const [x, y] = freeSpot(6, 45, 105); B.bumpers.push({ x, y, r: 4.6, hitT: -9 }) }
  if (kind !== 'trick' && rnd() < 0.45) B.patches.push({ kind: pick(act ? ['ice', 'sand', 'boost'] : ['ice', 'sand']), x: 25 + rnd() * 50, y: 45 + rnd() * 55, r: 14, a: rnd() * TAU })
  const lvl = act * 2 + (kind === 'elite' ? 1 : 0)
  if (kind === 'boss') {
    B.balls.push(foe(ACTS[act].boss, 50, 40))
    for (const t of act ? ['bully', 'spit'] : ['imp', 'imp']) B.balls.push(foe(t, ...freeSpot(6, 15, 75), lvl))
  } else if (kind === 'trick') {
    B.tries = 2
    for (let i = 0; i < 3; i++) { const [x, y] = freeSpot(5, 20, 85); B.balls.push(ball({ coin: true, x, y, r: 4.6, id: B.nid++, hp: 1, max: 1 })) }
  } else {
    let budget = 5 + act * 4 + Math.max(0, G.at.layer) * 1.5 + (kind === 'elite' ? 4 : 0), n = 0
    const cost = { bully: 3, imp: 1.5, spit: 2.5, fuse: 2.5, jelly: 3, dough: 2, nurse: 2.5, shell: 3.5, lode: 3, wisp: 3 }
    const used = {}
    while (budget > 1.4 && n < 7) {
      const opts = ACTS[act].pool.concat('imp').filter((t) => cost[t] <= budget + 0.5 && (used[t] || 0) < (t === 'nurse' ? 1 : 2))
      if (!opts.length) break
      const t = pick(opts); used[t] = (used[t] || 0) + 1; budget -= cost[t]; n++
      B.balls.push(foe(t, ...freeSpot(FOES[t].r, 14, 88), lvl))
    }
  }
  startTurn()
}
const foes = () => B.balls.filter((b) => b.foe)
function startTurn() {
  B.turn++; B.phase = 'aim'; B.combo = B.heat = B.rails = 0; B.hits = 0
  B.skill = has('twice') ? 2 : 1
  for (const e of foes()) { if (FOES[e.foe].phase) e.solid = B.turn % 2 === 1; e.frozen = false; e.fresh = false }
}

// ---------- physics ----------
function pocketR(p, b) { return b.me ? p.r - 1.2 : p.r - 0.6 + (has('wide') ? 2 : 0) }
function step(dt) {
  const me = B.me
  for (const b of B.balls) {
    let v = hyp(b.vx, b.vy)
    if (b.me && B.phase === 'roll' && v > 8) {
      for (const e of B.balls) if (e.foe && FOES[e.foe].pull) { const dx = e.x - b.x, dy = e.y - b.y, d = Math.max(8, hyp(dx, dy)); const f = 2600 / (d * d) * 8 * dt; b.vx += dx / d * f; b.vy += dy / d * f }
      if (has('home')) { let n = null, nd = 40; for (const e of B.balls) if (e.foe && e.solid) { const d = hyp(e.x - b.x, e.y - b.y); if (d < nd) { nd = d; n = e } } if (n) { b.vx += (n.x - b.x) / nd * 70 * dt; b.vy += (n.y - b.y) / nd * 70 * dt } }
      v = hyp(b.vx, b.vy)
    }
    if (v > 0) {
      let fr = FRICTION
      for (const p of B.patches) if (hyp(p.x - b.x, p.y - b.y) < p.r) { if (p.kind === 'ice') fr = 6; else if (p.kind === 'sand') fr = 170; else { b.vx += Math.cos(p.a) * 200 * dt; b.vy += Math.sin(p.a) * 200 * dt } }
      v = hyp(b.vx, b.vy)
      const nv = Math.max(0, v - (fr + v * DRAG) * dt)
      if (nv < STOP) { b.vx = b.vy = 0 } else { b.vx *= nv / v; b.vy *= nv / v }
      b.x += b.vx * dt; b.y += b.vy * dt; b.roll += nv * dt / b.r
      // cushions
      const bx = b.x < b.r ? 1 : b.x > W - b.r ? -1 : 0, by = b.y < b.r ? 1 : b.y > H - b.r ? -1 : 0
      if ((bx && b.vx * bx < 0) || (by && b.vy * by < 0)) {
        const sp = hyp(b.vx, b.vy), k = b.me && has('rail') ? 1.06 : 0.9
        if (bx && b.vx * bx < 0) b.vx = -b.vx * k
        if (by && b.vy * by < 0) b.vy = -b.vy * k
        if (b.me && B.phase === 'roll') railed(b, sp)
        else if (!SIM && sp > 20) thock(sp)
      }
      b.x = clamp(b.x, b.r, W - b.r); b.y = clamp(b.y, b.r, H - b.r)
      for (const p of B.bumpers) {
        const dx = b.x - p.x, dy = b.y - p.y, d = hyp(dx, dy)
        if (d < b.r + p.r && d > 0) {
          const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny
          b.x = p.x + nx * (b.r + p.r); b.y = p.y + ny * (b.r + p.r)
          if (vn < 0) { const out = Math.max(-vn * 1.05, 85); b.vx += (out - vn) * nx; b.vy += (out - vn) * ny; const s = hyp(b.vx, b.vy); if (s > 230) { b.vx *= 230 / s; b.vy *= 230 / s } p.hitT = now
            if (!SIM) { sfx.coin(); parts.ring(...P(p.x, p.y), { color: '#fff', size: 9 * S }); }
            if (b.me && has('bounce') && B.phase === 'roll') B.heat = Math.min(heatCap(), B.heat + 1) }
        }
      }
    }
  }
  // ball on ball
  for (let i = 0; i < B.balls.length; i++) for (let j = i + 1; j < B.balls.length; j++) {
    const a = B.balls[i], b = B.balls[j]
    if (!a.vx && !a.vy && !b.vx && !b.vy) continue
    if (a.solid === false || b.solid === false || (a.ghost && b.me) || (b.ghost && a.me) || (a.ghost && b.ghost)) continue
    const dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r
    if (dx * dx + dy * dy >= rr * rr) continue
    const d = hyp(dx, dy) || 0.01, nx = dx / d, ny = dy / d
    const over = rr - d, tm = a.m + b.m
    a.x -= nx * over * b.m / tm; a.y -= ny * over * b.m / tm; b.x += nx * over * a.m / tm; b.y += ny * over * a.m / tm
    const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny
    if (vn <= 0) continue
    const J = 1.94 * vn / (1 / a.m + 1 / b.m)
    a.vx -= J / a.m * nx; a.vy -= J / a.m * ny; b.vx += J / b.m * nx; b.vy += J / b.m * ny
    collide(a, b, vn, nx, ny)
  }
  // pockets
  for (const b of [...B.balls]) for (const p of B.pockets) if (hyp(b.x - p.x, b.y - p.y) < pocketR(p, b)) {
    if (b.foe && FOES[b.foe].boss) { continue }
    sink(b, p); break
  }
}
const heatCap = () => (has('hot') ? 5 : 3)
function railed(b, sp) {
  B.rails++
  if (B.heat < heatCap()) B.heat++
  if (!SIM) { thock(sp); B.fx.push({ k: 'rail', x: b.x, y: b.y, t: now }); buzz(6) }
  if (B.rails === 3 && has('keg')) blast(b.x, b.y, 24, 2, 120, b)
}
const strong = (v) => (v > 120 ? 3 : v > 62 ? 2 : v > 14 ? 1 : 0)
function collide(a, b, v, nx, ny) {
  if (!SIM && v > 6) { clack(v); parts.burst(...P((a.x + b.x) / 2, (a.y + b.y) / 2), Math.min(14, v / 10), { color: '#fff', speed: v * 1.6, life: 0.25, size: 2.5 }) }
  const mine = (o) => o.me || o.ghost
  if (B.phase === 'roll') {
    if (mine(a) || mine(b)) {
      const e = mine(a) ? b : a, s = mine(a) ? a : b
      if (e.coin) { if (!SIM) sfx.coin(); return }
      if (!e.foe) return
      let d = strong(v); if (!d) return
      const ang = Math.atan2(s.y - e.y, s.x - e.x)
      d += B.heat + (has('glass') ? 1 : 0)
      if (B.hits === 0) { if (has('chalk')) d++; if (has('frost')) e.frozen = true }
      if (has('trick') && B.rails) e.frozen = true
      B.hits++
      hurtFoe(e, d, ang, true)
      if (has('static')) { let n = null, nd = 36; for (const o of foes()) if (o !== e) { const q = hyp(o.x - e.x, o.y - e.y); if (q < nd) { nd = q; n = o } } if (n) { if (!SIM) B.fx.push({ k: 'arc', x: e.x, y: e.y, x2: n.x, y2: n.y, t: now }); hurtFoe(n, 1, null, false) } }
    } else if (a.foe && b.foe && v > 18) {
      const d = 1 + (has('comet') ? 1 : 0)
      hurtFoe(a, d, null, false); hurtFoe(b, d, null, false)
    }
  } else if (B.phase === 'foes') {
    const m = a.me ? a : b.me ? b : null, o = m === a ? b : a
    if (m && o.foe && o.charging && v > 18) { o.charging = false; hurtMe(FOES[o.foe].dmg, o); if (has('spike')) hurtFoe(o, 2, null, false) }
    else if (!m && a.foe && b.foe && v > 26) { const vic = a.charging ? b : a; hurtFoe(vic, 1, null, false) }
  }
}
function shieldBlocks(e, ang) {
  if (!FOES[e.foe].shield || ang == null || e.frozen) return false
  let d = Math.abs(ang - e.shieldA) % TAU; if (d > Math.PI) d = TAU - d
  return d < 1.15
}
function hurtFoe(e, d, ang, byMe) {
  if (e.dead || !e.solid) return
  const def = FOES[e.foe]
  if (def.bankOnly && !(byMe && B.rails)) { if (!SIM) { pop(e, 'bank it', '#aaa'); sfx.block() } return }
  if (shieldBlocks(e, ang)) { if (!SIM) { pop(e, 'blocked', '#9fd0ff'); sfx.block() } return }
  e.hp -= d; B.combo++
  if (has('cull') && e.hp === 1) e.hp = 0
  if (!SIM) {
    e.hitT = now; G.stats.dmg += d
    pop(e, d, d >= 5 ? '#ff5a3c' : d >= 3 ? '#ffc14a' : '#fff', 15 + Math.min(16, d * 2.4)); shake.add(2 + d); buzz(6 + d * 3)
    tone({ type: 'triangle', f: 260 * Math.pow(1.122, [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][Math.min(10, B.combo - 1)]), d: 0.18, v: 0.16 })
    if (d >= 4) frozen = 0.05
  }
  if (e.hp <= 0) return die(e)
  if (e.foe === 'jelly' && d >= 2 && e.r > 4.2) split(e, 'jelly')
  if (e.foe === 'queen' && e.phaseHp - e.hp >= 6) { e.phaseHp = e.hp; const q = foe('jelly', clamp(e.x + 12, 8, 92), clamp(e.y + 8, 8, 142)); q.vx = 40; q.vy = 30; q.fresh = true; B.balls.push(q) }
}
function split(e) {
  const hp = Math.max(1, Math.ceil(e.hp / 2)); e.hp = hp; e.max = hp; e.r *= 0.78; e.m = (e.r / 5) ** 2
  const c = { ...e, id: B.nid++, x: clamp(e.x + e.r, 6, 94), vx: -e.vy + 25, vy: e.vx, fresh: true }
  B.balls.push(c)
}
function die(e, pot) {
  e.dead = true; B.balls = B.balls.filter((b) => b !== e)
  if (!SIM) { parts.burst(...P(e.x, e.y), 26, { color: [FOES[e.foe].c, '#fff'], speed: 260, life: 0.55, size: 4 }); parts.ring(...P(e.x, e.y), { color: FOES[e.foe].c, size: 14 * S }); sfx.kill(); shake.add(6); frozen = 0.05 }
  if (e.foe === 'fuse' && !pot && B.phase === 'roll') blast(e.x, e.y, 24, 3, 140, null, true)
  if (has('splinter') && !pot) blast(e.x, e.y, 20, 2, 60, null, true)
  if (e.foe && FOES[e.foe].boss) for (const o of foes()) die(o, true)
}
function sink(b, p) {
  if (b.me) {
    b.vx = b.vy = 0
    const free = has('ring') && !B.fell; B.fell++
    const s = freeSpot(5, 110, 138); b.x = s[0]; b.y = s[1]; b.hitT = now
    if (!SIM) { B.fx.push({ k: 'sink', x: p.x, y: p.y, t: now, c: '#fff' }); sfx.lose() }
    if (free) { if (!SIM) pop(b, 'life ring', '#8fe8ff') } else hurtMe(2 + (has('glass') ? 2 : 0), null, true)
    return
  }
  if (b.ghost) { B.balls = B.balls.filter((o) => o !== b); return }
  if (!SIM) { B.fx.push({ k: 'sink', x: p.x, y: p.y, t: now, c: b.foe ? FOES[b.foe].c : '#ffd76a' }); sfx.boom(); buzz(35); shake.add(7); pop(p, 'POTTED', '#ffd76a', 20); frozen = 0.08; G.stats.pots++; G.chalk += 3 + (has('change') ? 5 : 0); if (has('felt')) heal(1) }
  if (b.coin) { b.dead = true; B.balls = B.balls.filter((o) => o !== b); B.combo++; return }
  B.combo++; B.potted = (B.potted || 0) + 1
  b.x = p.x; b.y = p.y; die(b, true)
}
function blast(x, y, r, dmg, push, skip, spare) {
  if (!SIM) { parts.ring(...P(x, y), { color: '#ffb35a', size: r * S, width: 8 }); parts.burst(...P(x, y), 30, { color: ['#ffb35a', '#ff5a3c', '#fff'], speed: 320, life: 0.5, size: 5 }); sfx.boom(); shake.add(12); buzz(50) }
  for (const b of [...B.balls]) {
    if (b === skip || b.ghost) continue
    const dx = b.x - x, dy = b.y - y, d = hyp(dx, dy) || 1
    if (d > r + b.r) continue
    b.vx += dx / d * push / b.m; b.vy += dy / d * push / b.m
    if (b.foe) hurtFoe(b, dmg, null, false); else if (b.me && !spare) hurtMe(dmg)
  }
}
function heal(n) { if (SIM) return; const h = Math.min(n, G.maxHp - G.hp); if (h > 0) { G.hp += h; pop(B.me, '+' + h + '♥', '#ff8aa5') } }
function hurtMe(n, by, fall) {
  if (SIM) { B.took = (B.took || 0) + n; return }
  const s = Math.min(B.shield, n); B.shield -= s; n -= s
  G.hp -= n; B.me.hitT = now
  pop(B.me, n ? '-' + n + (fall ? ' fell in' : '') : 'padded', n ? '#ff5a6e' : '#9fd0ff', 20)
  if (n) { sfx.hurt(); shake.add(12); buzz(80); frozen = 0.08 }
  if (G.hp <= 0 && !B.over) { G.hp = 0; B.over = 'lost'; B.overT = now }
}
const moving = () => B.balls.some((b) => b.vx || b.vy)

// ---------- player ----------
function shoot(ang, pow) {
  const v = MAXV * clamp(pow, 0.12, 1) * (has('feather') ? 1.2 : 1)
  B.me.vx = Math.cos(ang) * v; B.me.vy = Math.sin(ang) * v
  B.phase = 'roll'; B.rollT = 0; B.potted = 0
  if (!SIM) { G.stats.shots++; tone({ noise: true, f: 1800, f2: 500, d: 0.09, v: 0.4 }); tone({ type: 'sine', f: 180, f2: 90, d: 0.1, v: 0.3 }); buzz(18) }
}
function useSkill(x, y) {
  if (B.phase !== 'roll' || B.skill <= 0) return false
  const m = B.me, v = hyp(m.vx, m.vy)
  if (v < 6) return false
  B.skill--
  if (G.hero === 'ivory') { const a = Math.atan2(y - m.y, x - m.x), nv = Math.max(v * 1.05, 115); m.vx = Math.cos(a) * nv; m.vy = Math.sin(a) * nv; if (!SIM) { sfx.dash(); parts.ring(...P(m.x, m.y), { color: '#fff', size: 12 * S }) } }
  else if (G.hero === 'anvil') { m.vx = m.vy = 0; blast(m.x, m.y, 25, 2 + B.heat, 150, m) }
  else { for (const s of [-0.5, 0.5]) { const a = Math.atan2(m.vy, m.vx) + s; B.balls.push(ball({ ghost: true, x: m.x, y: m.y, r: 4, m: 0.9, vx: Math.cos(a) * Math.max(v, 110), vy: Math.sin(a) * Math.max(v, 110), id: B.nid++ })) } if (!SIM) sfx.zap() }
  if (!SIM) { slow = 0.35; buzz(20) }
  return true
}

// ---------- turn flow ----------
function endShot() {
  B.balls = B.balls.filter((b) => !b.ghost)
  if (!SIM) {
    G.stats.best = Math.max(G.stats.best, B.combo)
    if (B.combo >= 3) { G.chalk += B.combo - 2; say(`${B.combo} HIT SHOT  +${B.combo - 2} chalk`, B.combo >= 6 ? '#ff7a4a' : '#ffd76a') }
    if (B.combo >= 5 && has('encore')) heal(2)
  }
  if (B.kind === 'trick') { B.tries--; const left = B.balls.filter((b) => b.coin).length; if (!left || !B.tries) { B.over = left ? 'dud' : 'won'; B.overT = now } else startTurn(); return }
  if (!foes().length) { B.over = B.over || 'won'; B.overT = now; return }
  if (B.over) return
  B.phase = 'foes'; B.queue = foes().filter((e) => !e.fresh).map((e) => e.id); B.wait = 0.25
  for (const e of foes()) { e.shieldA = Math.atan2(B.me.y - e.y, B.me.x - e.x); e.charging = false }
}
function foeAct(e) {
  const d = FOES[e.foe], me = B.me, dx = me.x - e.x, dy = me.y - e.y, D = hyp(dx, dy)
  if (e.frozen) { if (!SIM) pop(e, 'frozen', '#aee6ff'); return 0.3 }
  let act = d.act
  if (act === 'grow') { if (e.r < 8) { e.r += 1; e.hp += 2; e.max = Math.max(e.max, e.hp); e.m = (e.r / 5) ** 2; if (!SIM) { pop(e, 'swells', d.c); tone({ type: 'sine', f: 120, f2: 240, d: 0.2, v: 0.2 }) } return 0.35 } act = 'charge' }
  if (act === 'house') {
    if (B.turn % 3 === 0) { const f = foe(pick(['imp', 'bully', 'wisp']), ...freeSpot(5, 15, 90)); f.fresh = true; B.balls.push(f); if (!SIM) { sfx.power(); pop(e, 'HOUSE RULES', '#ffd76a') } return 0.5 }
    if (B.turn % 3 === 1) { const l = pick(['six', 'four', 'mid', 'inner']); B.pockets = POCKETS[l].map(([x, y]) => ({ x, y, r: 6.6 })).filter((p) => hyp(p.x - me.x, p.y - me.y) > 14); if (!SIM) { sfx.boom(); pop(e, 'pockets move', '#ffd76a'); shake.add(8) } return 0.5 }
    act = 'charge'
  }
  if (act === 'charge') { if (e.solid === false) return 0.05; const v = d.v || (e.foe === 'house' ? 120 : 80); e.vx = dx / D * v; e.vy = dy / D * v; e.charging = true; if (!SIM) sfx.swing(); return 0.2 }
  if (act === 'spit') { B.shots.push({ x: e.x, y: e.y, vx: dx / D * 130, vy: dy / D * 130, by: e.id, dmg: d.dmg, life: 2 }); if (!SIM) sfx.zap(); return 0.2 }
  if (act === 'fuse') { e.count--; if (e.count <= 0) { die(e, true); blast(e.x, e.y, 28, d.dmg, 150); return 0.5 } if (!SIM) { pop(e, 'tick', '#ffb35a'); sfx.click() } return 0.3 }
  if (act === 'heal') { const w = foes().filter((o) => o !== e && o.hp < o.max).sort((a, b) => (a.hp - a.max) - (b.hp - b.max))[0]; if (w) { w.hp = Math.min(w.max, w.hp + 2); if (!SIM) { pop(w, '+2', '#8ff0a8'); B.fx.push({ k: 'arc', x: e.x, y: e.y, x2: w.x, y2: w.y, t: now, c: '#8ff0a8' }); sfx.pickup() } return 0.35 } e.vx = -dx / D * 40; e.vy = -dy / D * 40; return 0.2 }
  return 0.1
}
function stepShots(dt) {
  for (const s of [...B.shots]) {
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt
    let gone = s.life <= 0 || s.x < 0 || s.x > W || s.y < 0 || s.y > H || B.bumpers.some((p) => hyp(p.x - s.x, p.y - s.y) < p.r)
    for (const b of B.balls) if (!gone && b.id !== s.by && b.solid !== false && hyp(b.x - s.x, b.y - s.y) < b.r + 1.4) { gone = true; if (b.me) hurtMe(s.dmg); else if (b.foe) hurtFoe(b, 1, null, false) }
    if (gone) { B.shots = B.shots.filter((o) => o !== s); if (!SIM) parts.burst(...P(s.x, s.y), 8, { color: '#a6f07c', speed: 130, life: 0.3 }) }
  }
}
function tickBattle(dt) {
  if (B.over) { for (let i = 0; i < 4; i++) step(dt / 4); return }
  if (B.phase === 'roll') { for (let t = 0; t < dt - 1e-9; t += SUB) step(SUB); B.rollT += dt; if (!moving() || B.rollT > 14) endShot() }
  else if (B.phase === 'foes') {
    for (let t = 0; t < dt - 1e-9; t += SUB) { step(SUB); stepShots(SUB) }
    if (B.over) return
    B.wait -= dt
    if (moving() || B.shots.length || B.wait > 0) return
    if (!foes().length) { B.over = 'won'; B.overT = now; return }
    const id = B.queue.shift()
    if (id == null) { startTurn(); return }
    for (const e of foes()) e.charging = false
    const e = foes().find((f) => f.id === id)
    B.wait = e ? foeAct(e) : 0
  }
}

// Clone the table and run a shot silently. Used by the bot in tools/.
function simShot(ang, pow, skill) {
  const keep = B, rs = G.rs
  const cl = (o) => ({ ...o })
  B = { ...keep, balls: keep.balls.map(cl), pockets: keep.pockets, bumpers: keep.bumpers.map(cl), shots: [], fx: [], took: 0 }
  B.me = B.balls.find((b) => b.me); SIM = true
  const hp0 = foes().reduce((s, e) => s + e.hp, 0), n0 = foes().length + B.balls.filter((b) => b.coin).length
  shoot(ang, pow)
  let t = 0
  while (B.phase === 'roll' && t < 10) { step(SUB * 2); t += SUB * 2; if (skill && t >= skill.t) { useSkill(skill.x, skill.y); skill = null } if (!moving()) break }
  const out = { dmg: hp0 - foes().reduce((s, e) => s + e.hp, 0), kills: n0 - foes().length - B.balls.filter((b) => b.coin).length, took: B.took, x: B.me.x, y: B.me.y, left: foes().map((e) => ({ x: e.x, y: e.y, reach: reachOf(e) })) }
  B = keep; G.rs = rs; SIM = false
  return out
}
// Where the ball will go: up to n bounces or the first enemy it touches.
function preview(ang, pow) {
  const m = B.me, v0 = MAXV * clamp(pow, 0.12, 1) * (has('feather') ? 1.2 : 1)
  const keep = B, n = 1 + (has('eye') ? 2 : 0)
  const g = { ...m, vx: Math.cos(ang) * v0, vy: Math.sin(ang) * v0 }
  B = { ...keep, balls: [g, ...keep.balls.filter((b) => b.foe && FOES[b.foe].pull).map((b) => ({ ...b, solid: false }))], me: g, phase: 'roll', fx: [], bumpers: keep.bumpers.map((b) => ({ ...b })), rails: 0, pockets: [] }
  SIM = true
  const pts = [[g.x, g.y]]; let hit = null, i = 0
  while (i++ < 1600) {
    const r0 = B.rails, s0 = B.bumpers.some((p) => p.hitT === now)
    step(SUB)
    if (B.rails > r0) { pts.push([g.x, g.y]); if (B.rails > n) break }
    if (i % 8 === 0) pts.push([g.x, g.y])
    if (keep.pockets.some((p) => hyp(p.x - g.x, p.y - g.y) < pocketR(p, g))) { hit = { pocket: true, x: g.x, y: g.y }; break }
    const e = keep.balls.find((b) => !b.me && b.solid !== false && hyp(b.x - g.x, b.y - g.y) < b.r + g.r)
    if (e) { hit = { e, x: g.x, y: g.y, a: Math.atan2(e.y - g.y, e.x - g.x), vx: g.vx, vy: g.vy, heat: B.heat }; break }
    if (!g.vx && !g.vy) break
    if (s0) break
  }
  B = keep; SIM = false
  return { pts, hit, end: [g.x, g.y] }
}

// ---------- layout & drawing ----------
let V, S = 3, ox = 0, oy = 0
V = fullCanvas($('#c'), (v) => { S = Math.min((v.w - 34) / W, (v.h - 190) / H); ox = (v.w - W * S) / 2; oy = 92 + Math.max(0, (v.h - 190 - H * S) / 2) })
const ctx = V.ctx
const P = (x, y) => [ox + x * S, oy + y * S]
const toTable = (x, y) => [(x - ox) / S, (y - oy) / S]
function pop(o, s, color, size = 15) { const [x, y] = P(o.x, o.y); parts.text(x + (Math.random() - 0.5) * 14, y - 18, String(s), { color, size, life: 0.9 }) }
function say(s, c = '#fff') { msg = { s, c, t: now } }
function clack(v) { const k = clamp(v / 160, 0.08, 1); tone({ noise: true, f: 5200, f2: 1800, d: 0.04, v: 0.35 * k, filter: 'bandpass', q: 1.5 }); tone({ type: 'sine', f: 1500 + Math.random() * 300, f2: 700, d: 0.05, v: 0.25 * k }) }
function thock(v) { const k = clamp(v / 160, 0.05, 1); tone({ type: 'sine', f: 150, f2: 70, d: 0.09, v: 0.35 * k }); tone({ noise: true, f: 700, d: 0.05, v: 0.18 * k }) }
const trail = []

function draw() {
  const c = ctx, A = ACTS[G ? G.act : 0]
  c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0)
  c.fillStyle = '#0b0807'; c.fillRect(0, 0, V.w, V.h)
  const lamp = c.createRadialGradient(V.w / 2, V.h * 0.45, 20, V.w / 2, V.h * 0.45, V.h * 0.75)
  lamp.addColorStop(0, A.glow + '2e'); lamp.addColorStop(1, 'transparent'); c.fillStyle = lamp; c.fillRect(0, 0, V.w, V.h)
  if (!B) { titleArt(c); return }
  c.save(); c.translate(shake.x, shake.y)
  const [x0, y0] = P(0, 0), w = W * S, h = H * S, rim = 13
  c.fillStyle = 'rgba(0,0,0,.55)'; rr(c, x0 - rim + 3, y0 - rim + 9, w + rim * 2, h + rim * 2, 16); c.fill()
  const wood = c.createLinearGradient(x0 - rim, 0, x0 + w + rim, 0); wood.addColorStop(0, shade(A.rail, 1.35)); wood.addColorStop(0.5, A.rail); wood.addColorStop(1, shade(A.rail, 0.7))
  c.fillStyle = wood; rr(c, x0 - rim, y0 - rim, w + rim * 2, h + rim * 2, 16); c.fill()
  c.strokeStyle = 'rgba(255,220,150,.25)'; c.lineWidth = 1; c.stroke()
  c.fillStyle = '#ffe2a8'
  for (let i = 1; i < 6; i++) { for (const sx of [x0 - rim / 2, x0 + w + rim / 2]) dia(c, sx, y0 + h * i / 6); if (i < 4) for (const sy of [y0 - rim / 2, y0 + h + rim / 2]) dia(c, x0 + w * i / 4, sy) }
  const felt = c.createRadialGradient(x0 + w / 2, y0 + h * 0.42, 10, x0 + w / 2, y0 + h * 0.42, h * 0.7)
  felt.addColorStop(0, shade(A.felt, 1.25)); felt.addColorStop(0.6, A.felt); felt.addColorStop(1, A.felt2)
  c.fillStyle = felt; c.fillRect(x0, y0, w, h)
  c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 4; c.strokeRect(x0 + 1, y0 + 1, w - 2, h - 2)
  c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(...P(0, 105)); c.lineTo(...P(W, 105)); c.stroke(); c.beginPath(); c.arc(...P(50, 105), 14 * S, 0, Math.PI); c.stroke()
  for (const p of B.patches) {
    const [x, y] = P(p.x, p.y); c.save(); c.translate(x, y)
    c.fillStyle = p.kind === 'ice' ? 'rgba(170,230,255,.22)' : p.kind === 'sand' ? 'rgba(220,180,110,.28)' : 'rgba(255,120,220,.16)'
    c.beginPath(); c.arc(0, 0, p.r * S, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.18)'; c.setLineDash([4, 5]); c.stroke(); c.setLineDash([])
    if (p.kind === 'boost') { c.rotate(p.a); c.strokeStyle = 'rgba(255,170,240,.6)'; c.lineWidth = 3; for (let i = -1; i < 2; i++) { const k = ((now * 1.6 + i / 3) % 1) * 2 - 1; const X = k * p.r * S * 0.7; c.globalAlpha = 1 - Math.abs(k); c.beginPath(); c.moveTo(X - 5, -9); c.lineTo(X + 5, 0); c.lineTo(X - 5, 9); c.stroke() } }
    c.restore(); c.fillStyle = 'rgba(255,255,255,.3)'; c.font = '600 10px system-ui'; c.textAlign = 'center'; c.fillText(p.kind, x, y + p.r * S - 6)
  }
  for (const p of B.pockets) {
    const [x, y] = P(p.x, p.y), r = p.r * S
    const g = c.createRadialGradient(x, y, r * 0.2, x, y, r); g.addColorStop(0, '#000'); g.addColorStop(0.8, '#050304'); g.addColorStop(1, 'rgba(0,0,0,.5)')
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,215,140,.35)'; c.lineWidth = 2; c.stroke()
  }
  for (const p of B.bumpers) {
    const [x, y] = P(p.x, p.y), k = clamp(1 - (now - p.hitT) * 5, 0, 1), r = p.r * S * (1 + k * 0.3)
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(x + 2, y + 4, r, 0, TAU); c.fill()
    c.fillStyle = '#e8505b'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.fillStyle = k ? '#fff' : '#ffd9a0'; c.beginPath(); c.arc(x, y, r * 0.55, 0, TAU); c.fill()
  }
  const aiming = aim && B.phase === 'aim' && aim.pow > 0.1
  // how far each charger reaches: stop outside the rings and they fall short
  if (B.phase === 'aim' && !B.over) for (const e of foes()) if (picked === e || aiming) {
    const R = reachOf(e); if (!R || e.solid === false) continue
    c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip(); c.beginPath(); c.arc(...P(e.x, e.y), R * S, 0, TAU)
    c.fillStyle = picked === e ? 'rgba(255,90,70,.12)' : 'rgba(255,90,70,.045)'; c.fill(); c.strokeStyle = 'rgba(255,130,100,.4)'; c.setLineDash([3, 6]); c.lineWidth = 1.5; c.stroke(); c.setLineDash([]); c.restore()
  }
  if (aiming) drawAim(c)
  // trail
  for (let i = 1; i < trail.length; i++) { const a = trail[i - 1], b = trail[i]; if (a.id !== b.id) continue; const k = 1 - (now - b.t) / 0.35; if (k <= 0) continue; c.strokeStyle = b.h ? `rgba(255,${190 - b.h * 35},70,${k * 0.6})` : `rgba(255,255,255,${k * 0.28})`; c.lineWidth = b.r * S * 1.5 * k; c.lineCap = 'round'; c.beginPath(); c.moveTo(...P(a.x, a.y)); c.lineTo(...P(b.x, b.y)); c.stroke() }
  for (const s of B.shots) { const [x, y] = P(s.x, s.y); c.fillStyle = '#a6f07c'; c.beginPath(); c.arc(x, y, 1.5 * S, 0, TAU); c.fill() }
  for (const b of B.balls) drawBall(c, b)
  for (const f of B.fx) {
    const t = now - f.t; if (t > 0.4) continue
    if (f.k === 'arc') { const [x, y] = P(f.x, f.y), [X, Y] = P(f.x2, f.y2); c.strokeStyle = f.c || '#aee6ff'; c.globalAlpha = 1 - t / 0.4; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); for (let i = 1; i < 5; i++) c.lineTo(x + (X - x) * i / 5 + (Math.random() - 0.5) * 12, y + (Y - y) * i / 5 + (Math.random() - 0.5) * 12); c.lineTo(X, Y); c.stroke(); c.globalAlpha = 1 }
    if (f.k === 'rail') { const [x, y] = P(f.x, f.y); c.strokeStyle = `rgba(255,200,90,${1 - t / 0.4})`; c.lineWidth = 3; c.beginPath(); c.arc(x, y, (6 + t * 40) * S * 0.4, 0, TAU); c.stroke() }
    if (f.k === 'sink') { const [x, y] = P(f.x, f.y); c.fillStyle = f.c; c.globalAlpha = 1 - t / 0.4; c.beginPath(); c.arc(x, y, 5 * S * (1 - t / 0.4), 0, TAU); c.fill(); c.globalAlpha = 1 }
  }
  parts.draw(c)
  c.restore()
  hud(c, A)
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r) }
function dia(c, x, y) { c.beginPath(); c.moveTo(x, y - 3); c.lineTo(x + 2.4, y); c.lineTo(x, y + 3); c.lineTo(x - 2.4, y); c.fill() }
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.min(255, Math.round(v * k))).join(',')})` }
function drawAim(c) {
  const pv = aim.pv || (aim.pv = preview(aim.ang, aim.pow))
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2; c.setLineDash([2, 7]); c.lineCap = 'round'; c.beginPath()
  pv.pts.forEach((p, i) => { const q = P(...p); i ? c.lineTo(...q) : c.moveTo(...q) }); c.lineTo(...P(...pv.end)); c.stroke(); c.setLineDash([])
  const [x, y] = P(...pv.end)
  c.strokeStyle = pv.hit?.pocket ? '#ff5a6e' : '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, B.me.r * S, 0, TAU); c.stroke()
  if (pv.hit?.pocket) { c.fillStyle = '#ff5a6e'; c.font = 'bold 13px system-ui'; c.textAlign = 'center'; c.fillText('you fall in!', x, y - 22) }
  if (pv.hit?.e) {
    const h = pv.hit, [ex, ey] = P(h.e.x, h.e.y), L = 13 * S
    c.strokeStyle = '#ffd76a'; c.lineWidth = 3; c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex + Math.cos(h.a) * L, ey + Math.sin(h.a) * L); c.stroke()
    const side = Math.sign(h.vx * -Math.sin(h.a) + h.vy * Math.cos(h.a)) || 1, ta = h.a + side * Math.PI / 2
    c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ta) * L * 0.7, y + Math.sin(ta) * L * 0.7); c.stroke()
    if (h.e.foe && shieldBlocks(h.e, Math.atan2(-Math.sin(h.a), -Math.cos(h.a)))) { c.fillStyle = '#9fd0ff'; c.font = 'bold 13px system-ui'; c.textAlign = 'center'; c.fillText('armoured side', ex, ey - 26) }
    else if (h.heat) { c.fillStyle = '#ffc14a'; c.font = 'bold 13px system-ui'; c.textAlign = 'center'; c.fillText(`bank +${h.heat}`, ex, ey - 26) }
  }
  // the cue
  const [mx, my] = P(B.me.x, B.me.y), back = B.me.r * S + 6 + aim.pow * 60, ca = Math.cos(aim.ang), sa = Math.sin(aim.ang)
  c.strokeStyle = '#1d120c'; c.lineWidth = 7; c.beginPath(); c.moveTo(mx - ca * back, my - sa * back); c.lineTo(mx - ca * (back + 150), my - sa * (back + 150)); c.stroke()
  c.strokeStyle = '#e4b878'; c.lineWidth = 4.5; c.stroke()
  c.strokeStyle = '#5ab0ff'; c.beginPath(); c.moveTo(mx - ca * back, my - sa * back); c.lineTo(mx - ca * (back + 6), my - sa * (back + 6)); c.stroke()
}
function drawBall(c, b) {
  const born = b.bornT ? clamp((now - b.bornT) / 0.3, 0, 1) : 1; if (!born) return
  const [x, y] = P(b.x, b.y), r = b.r * S * ease.outBack(born), def = b.foe && FOES[b.foe]
  const col = b.me ? heroDef().color : b.ghost ? '#8fe8ff' : b.coin ? '#ffd76a' : def.c
  c.globalAlpha = b.ghost ? 0.6 : b.solid === false ? 0.3 : 1
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x + 3, y + r * 0.35 + 3, r, r * 0.9, 0, 0, TAU); c.fill()
  if (b.me && B.heat) { const g = c.createRadialGradient(x, y, r * 0.6, x, y, r * (1.5 + B.heat * 0.2)); g.addColorStop(0, `rgba(255,${180 - B.heat * 25},50,.8)`); g.addColorStop(1, 'rgba(255,80,20,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * (1.5 + B.heat * 0.2), 0, TAU); c.fill() }
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r)
  g.addColorStop(0, now - b.hitT < 0.1 ? '#fff' : shade(col, 1.5)); g.addColorStop(0.45, now - b.hitT < 0.1 ? '#fff' : col); g.addColorStop(1, shade(col, 0.55))
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill()
  if (b.coin) { c.fillStyle = '#8a5a10'; c.font = `bold ${r * 1.2}px Georgia`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('★', x, y + 1) }
  if (b.foe || b.me) {
    // eyes: watch you, or watch the way you are aiming
    const ta = b.me ? (aim && aim.pow ? aim.ang : hyp(b.vx, b.vy) > 5 ? Math.atan2(b.vy, b.vx) : -Math.PI / 2) : Math.atan2(B.me.y - b.y, B.me.x - b.x)
    const ex = Math.cos(ta) * r * 0.22, ey = Math.sin(ta) * r * 0.22, dark = b.foe === 'eight' || b.foe === 'fuse'
    const blink = Math.sin(now * 0.9 + (b.id || 0) * 2) > 0.985 ? 0.15 : 1
    for (const s of [-1, 1]) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x + s * r * 0.33 + ex * 0.6, y - r * 0.05 + ey * 0.6, r * 0.24, r * 0.29 * blink, 0, 0, TAU); c.fill(); c.fillStyle = dark ? '#c22' : '#17121c'; c.beginPath(); c.arc(x + s * r * 0.33 + ex, y - r * 0.05 + ey, r * 0.13 * blink, 0, TAU); c.fill() }
    if (b.foe && !['nurse', 'dough'].includes(b.foe)) { c.strokeStyle = shade(col, 0.35); c.lineWidth = Math.max(2, r * 0.13); c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * r * 0.6, y - r * 0.52); c.lineTo(x + s * r * 0.15, y - r * 0.32); c.stroke() } }
  }
  c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(x - r * 0.35, y - r * 0.55, r * 0.25, r * 0.13, -0.6, 0, TAU); c.fill()
  if (def) {
    if (def.shield) { c.strokeStyle = '#d5ecff'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, r + 4, b.shieldA - 1.1, b.shieldA + 1.1); c.stroke() }
    if (def.pull) { c.strokeStyle = 'rgba(150,160,255,.35)'; c.lineWidth = 1.5; for (let i = 0; i < 2; i++) { c.beginPath(); c.arc(x, y, r + 26 * (1 - ((now * 0.8 + i / 2) % 1)), 0, TAU); c.stroke() } }
    c.globalAlpha = 1
    // health pill
    c.font = 'bold 12px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'
    const ty = y + r + 8; c.fillStyle = 'rgba(8,5,10,.8)'; rr(c, x - 11, ty - 7, 22, 14, 7); c.fill(); c.fillStyle = b.hp < b.max ? '#ff9aa6' : '#fff'; c.fillText(b.hp, x, ty + 0.5)
    if (b.foe === 'fuse') { c.fillStyle = b.count <= 1 ? '#ff5a3c' : '#ffc14a'; c.font = 'bold 15px system-ui'; c.fillText('💣' + b.count, x, y - r - 9) }
    if (b.frozen) { c.fillStyle = 'rgba(170,230,255,.45)'; c.beginPath(); c.arc(x, y, r + 1, 0, TAU); c.fill() }
  }
  c.globalAlpha = 1
}
function hud(c, A) {
  c.textBaseline = 'middle'; c.textAlign = 'left'
  const y = 28
  c.fillStyle = 'rgba(255,255,255,.12)'; rr(c, 52, y - 9, 130, 18, 9); c.fill()
  c.fillStyle = '#ff5a6e'; if (G.hp > 0) { rr(c, 52, y - 9, Math.max(18, 130 * G.hp / G.maxHp), 18, 9); c.fill() }
  c.fillStyle = '#fff'; c.font = 'bold 12px system-ui'; c.fillText(`♥ ${G.hp} / ${G.maxHp}${B.shield ? `  +${B.shield}` : ''}`, 62, y + 1)
  c.font = 'bold 14px system-ui'; c.fillStyle = '#9fd0ff'; c.fillText(`◆ ${G.chalk}`, 194, y)
  c.textAlign = 'right'; c.font = '12px system-ui'; c.fillStyle = 'rgba(255,255,255,.55)'; c.fillText(B.kind === 'trick' ? `Trick shot · ${B.tries} left` : `${KINDS[B.kind].name} · turn ${B.turn}`, V.w - 52, y)
  c.textAlign = 'left'; c.font = '16px system-ui'; G.relics.slice(-14).forEach((id, i) => c.fillText(relic(id).i, 14 + i * 25, 58))
  // bottom line
  const by = V.h - 44, h = heroDef(); c.textAlign = 'center'
  if (picked && B.phase === 'aim' && !aim) { const d = FOES[picked.foe]; c.fillStyle = shade(d.c === '#15131c' || d.c === '#33313f' ? '#9a93ad' : d.c, 1.25); c.font = 'bold 15px system-ui'; c.fillText(d.name + (d.dmg ? ` · hits for ${d.dmg}` : ''), V.w / 2, by - 8); c.fillStyle = '#ddd'; c.font = '13px system-ui'; c.fillText(d.tip, V.w / 2, by + 12) }
  else if (B.phase === 'roll') { c.fillStyle = B.skill ? '#fff' : 'rgba(255,255,255,.3)'; c.font = 'bold 15px system-ui'; c.fillText(B.skill ? `TAP → ${h.skill}` : `${h.skill} used`, V.w / 2, by); if (B.combo > 1) { c.font = `900 ${26 + Math.min(20, B.combo * 2)}px system-ui`; c.fillStyle = '#ffd76a'; c.globalAlpha = 0.9; c.fillText(`${B.combo}×`, V.w / 2, oy - 24 < 74 ? 78 : oy - 24); c.globalAlpha = 1 } }
  else if (B.phase === 'aim' && !B.over) { c.fillStyle = 'rgba(255,255,255,.5)'; c.font = '13px system-ui'; c.fillText(aim ? 'Release to shoot · drag back to the ball to cancel' : B.kind === 'trick' ? 'Pot all three stars in two shots' : 'Pull back anywhere to aim · tap a monster to read it', V.w / 2, by) }
  if (msg && now - msg.t < 1.5) { const t = now - msg.t; c.globalAlpha = t < 1 ? 1 : (1.5 - t) * 2; c.font = `900 ${22 + 8 * Math.max(0, 1 - t * 5)}px system-ui`; c.lineWidth = 6; c.strokeStyle = 'rgba(0,0,0,.6)'; c.strokeText(msg.s, V.w / 2, V.h * 0.42); c.fillStyle = msg.c; c.fillText(msg.s, V.w / 2, V.h * 0.42); c.globalAlpha = 1 }
}
function titleArt(c) {
  const cols = ['#e2574c', '#4c86c9', '#c86bd8', '#ffd76a', '#7cc36a', '#f5efdf', '#15131c']
  for (let i = 0; i < 16; i++) {
    const t = now * (0.06 + (i % 5) * 0.012) + i * 0.37, x = (Math.sin(t * 2.1 + i) * 0.5 + 0.5) * V.w, y = (Math.cos(t * 1.7 + i * 2) * 0.5 + 0.5) * V.h, r = 16 + (i % 4) * 7, col = cols[i % cols.length]
    const g = c.createRadialGradient(x - r * 0.3, y - r * 0.4, 1, x, y, r); g.addColorStop(0, shade(col, 1.5)); g.addColorStop(0.5, col); g.addColorStop(1, shade(col, 0.4)); c.globalAlpha = 0.5; c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalAlpha = 1
  }
}

// ---------- loop ----------
function update(dt) {
  parts.update(dt); shake.update(dt)
  if (frozen > 0) { frozen -= dt; return }
  slow += (1 - slow) * Math.min(1, dt * 3.5)
  const d = dt * slow; now += dt
  if (!B) return
  tickBattle(d)
  for (const b of B.balls) if ((b.me || b.ghost) && (b.vx || b.vy)) trail.push({ x: b.x, y: b.y, t: now, r: b.r, h: b.me ? B.heat : 0, id: b.id || 0 })
  trail.sort((a, b) => a.id - b.id || a.t - b.t)
  while (trail.length && trail.length > 160) trail.splice(0, 40)
  for (let i = trail.length - 1; i >= 0; i--) if (now - trail[i].t > 0.4) trail.splice(i, 1)
  B.fx = B.fx.filter((f) => now - f.t < 0.5)
  if (B.over && now - B.overT > 1.1 && !B.done) { B.done = true; finish() }
}
loop(update, draw)

// ---------- input: slingshot anywhere ----------
let aim = null
const cv = $('#c')
cv.addEventListener('pointerdown', (e) => {
  if (!B || B.over) return
  if (B.phase === 'roll') { useSkill(...toTable(e.clientX, e.clientY)); return }
  if (B.phase !== 'aim') return
  aim = { id: e.pointerId, x: e.clientX, y: e.clientY, pow: 0, ang: 0 }
})
cv.addEventListener('pointermove', (e) => {
  if (!aim || e.pointerId !== aim.id) return
  const dx = aim.x - e.clientX, dy = aim.y - e.clientY, L = hyp(dx, dy)
  aim.pow = L < 14 ? 0 : clamp((L - 14) / 130, 0.02, 1); aim.ang = Math.atan2(dy, dx); aim.pv = null
})
cv.addEventListener('pointerup', (e) => {
  if (!aim || e.pointerId !== aim.id) return
  const a = aim; aim = null
  if (a.pow > 0.1) { picked = null; shoot(a.ang, a.pow) } else { const [x, y] = toTable(e.clientX, e.clientY); picked = foes().find((f) => hyp(f.x - x, f.y - y) < f.r + 4) || null }
})
cv.addEventListener('pointercancel', () => { aim = null })

// ---------- flow ----------
const hideAll = () => { for (const o of document.querySelectorAll('.overlay')) o.hidden = true }
function showMap() {
  B = null; persist(); hideAll()
  $('#map-title').textContent = ACTS[G.act].name
  $('#map-sub').textContent = `Table ${G.act + 1} of 3 · ♥ ${G.hp}/${G.maxHp} · ◆ ${G.chalk} chalk`
  $('#map-relics').innerHTML = G.relics.map((id) => `<span title="${relic(id).text}">${relic(id).i}</span>`).join('')
  renderMap($('#map-host'), G.map, G.at, KINDS, enter, G.path)
  $('#map').hidden = false
}
function enter(l, i) {
  const n = G.map[l][i]; G.at = { layer: l, i }; G.path[l] = i; G.floor++
  save.set('best', Math.max(save.get('best', 0), G.floor)); sfx.click(); hideAll()
  if (n.type === 'shop') return shop()
  if (n.type === 'rest') return rest()
  setup(n.type)
  say(n.type === 'boss' ? FOES[ACTS[G.act].boss].name : n.type === 'trick' ? 'Trick shot' : KINDS[n.type].name, '#ffe2a8')
}
function offers(n) { return shuffle(RELICS.filter((r) => !G.relics.includes(r.id))).slice(0, n) }
function choice(host, html, on, dis) { const b = document.createElement('button'); b.className = 'choice'; b.innerHTML = html; b.disabled = !!dis; b.onclick = on; host.appendChild(b); return b }
const relicHtml = (r, extra = '') => `<b>${r.i} ${r.name}${extra}</b>${r.text}`
function reward(title, n, then) {
  const host = $('#reward-list'); host.innerHTML = ''; $('#reward-title').textContent = title
  const o = offers(n)
  if (!o.length) return then()
  for (const r of o) choice(host, relicHtml(r), () => { G.relics.push(r.id); sfx.power(); then() })
  $('#reward').hidden = false
}
function finish() {
  const k = B.kind, res = B.over
  if (res === 'lost') return gameOver(false)
  if (k === 'trick') { if (res === 'won') { sfx.win(); return reward('Every star potted', 3, showMap) } G.chalk += 5; say('Better luck next time'); return showMap() }
  G.chalk += k === 'boss' ? 30 : k === 'elite' ? 18 : 10; sfx.win()
  if (k === 'boss') {
    if (G.act === 2) return gameOver(true)
    return reward(`${FOES[ACTS[G.act].boss].name} is off the table`, 4, () => { G.act++; G.at = { layer: -1, i: 0 }; G.path = []; G.maxHp += 2; G.hp = Math.min(G.maxHp, G.hp + 6); G.map = actMap(); showMap() })
  }
  if (k === 'elite') return reward('Hustler beaten: pick a charm', 4, showMap)
  reward('Table cleared: pick a charm', 3, showMap)
}
function shop() {
  const stock = offers(4).map((r) => ({ r, cost: 24 + Math.floor(rnd() * 14) })); let drinks = 0
  const render = () => {
    const host = $('#shop-list'); host.innerHTML = ''; $('#shop-chalk').textContent = `◆ ${G.chalk} chalk · ♥ ${G.hp}/${G.maxHp}`
    for (const s of stock) choice(host, relicHtml(s.r, `<i>${s.sold ? 'sold' : '◆ ' + s.cost}</i>`), () => { G.chalk -= s.cost; s.sold = true; G.relics.push(s.r.id); sfx.coin(); render() }, s.sold || G.chalk < s.cost)
    choice(host, `<b>🍸 House pour<i>◆ ${12 + drinks * 6}</i></b>Heal 4.`, () => { G.chalk -= 12 + drinks * 6; drinks++; G.hp = Math.min(G.maxHp, G.hp + 4); sfx.pickup(); render() }, G.chalk < 12 + drinks * 6 || G.hp >= G.maxHp)
  }
  render(); $('#shop').hidden = false
}
$('#shop-leave').onclick = () => showMap()
function rest() {
  const host = $('#rest-list'); host.innerHTML = ''
  choice(host, `<b>🍹 Put your feet up</b>Heal ${Math.ceil(G.maxHp * 0.5)}.`, () => { G.hp = Math.min(G.maxHp, G.hp + Math.ceil(G.maxHp * 0.5)); sfx.pickup(); showMap() })
  choice(host, '<b>🏋️ Bulk up</b>+3 maximum health, heal 3.', () => { G.maxHp += 3; G.hp += 3; sfx.power(); showMap() })
  choice(host, '<b>🎲 Play the regulars</b>A trick table: pot all three stars in two shots for a charm.', () => { hideAll(); setup('trick') })
  $('#rest').hidden = false
}
function gameOver(won) {
  save.del('run'); if (won) save.set('wins', save.get('wins', 0) + 1); if (won) sfx.win(); else sfx.lose()
  if (G.daily) save.set('daily-' + G.seed, Math.max(save.get('daily-' + G.seed, 0), G.floor))
  const s = G.stats
  $('#over-title').textContent = won ? 'You beat the House' : 'Racked'
  $('#over-text').innerHTML = `${won ? 'Nobody beats the House. They are still checking the felt.' : `Off the table on floor ${G.floor}, ${ACTS[G.act].name}.`}<br><br>${s.shots} shots · ${s.pots} potted · best shot ${s.best} hits · ${s.dmg} damage<br>${G.relics.map((id) => relic(id).i).join(' ')}`
  B = null; $('#over').hidden = false
}
function showTitle() {
  B = null; G = null; hideAll()
  const best = save.get('best', 0), host = $('#heroes'); host.innerHTML = ''
  if (!HEROES.some((h) => h.id === hero && h.unlock <= best)) hero = 'ivory'
  for (const h of HEROES) { const lock = h.unlock > best; const b = choice(host, `<b style="color:${h.color}">● ${h.name}<i>♥ ${h.hp}</i></b>${lock ? `Reach floor ${h.unlock} to unlock` : `<u>${h.skill}</u> — ${h.text}`}`, () => { hero = h.id; save.set('hero', hero); sfx.click(); showTitle() }, lock); if (h.id === hero) b.classList.add('sel') }
  $('#best').textContent = best ? `Deepest floor ${best} · House beaten ${save.get('wins', 0)}×` : ''
  $('#resume').hidden = !save.get('run', null); $('#title').hidden = false
}
$('#play').onclick = () => { hideAll(); newRun(false); if (!save.get('taught', false)) { save.set('taught', true); $('#help').hidden = false } }
$('#daily').onclick = () => { hideAll(); newRun(true) }
$('#resume').onclick = () => { G = save.get('run', null); showMap() }
$('#again').onclick = () => { hideAll(); newRun(false) }
$('#to-title').onclick = showTitle
$('#how').onclick = () => { $('#help').hidden = false }
$('#help-close').onclick = () => { $('#help').hidden = true }
$('#mute').onclick = (e) => { e.currentTarget.textContent = sfx.toggle() ? '🔇' : '🔊' }
$('#mute').textContent = sfx.muted ? '🔇' : '🔊'
showTitle()

window.__carom = { get G() { return G }, get B() { return B }, simShot, shoot, setup, useSkill, showMap, enter, RELICS, newRun, tick(s) { for (let i = 0; i < s * 60; i++) update(1 / 60) }, hideAll }
