// Carom's world. Balls are real spheres on a table with real height: they slide until
// spin and speed agree, roll downhill, leave the ground off a ramp and drop in holes.
// Everything runs in fixed steps with no outside randomness, so the aiming line, the
// bot and the shot you take are the same shot. What happens is reported in B.ev.
export const W = 100, H = 150, DT = 1 / 240, G = 260, RAIL = 5, MAXV = 235
const GW = W + 1, GH = H + 1, TAU = Math.PI * 2, hyp = Math.hypot, clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const MU = 0.42, RR = 15, DRAG = 0.24

export const ELEM = { fire: { name: 'Burning', c: '#ff7a2f' }, frost: { name: 'Frozen', c: '#9fe4ff' }, volt: { name: 'Charged', c: '#ffe45c' } }
// act: roll = goes the way its arrow points, hunt = turns to face you first
export const FOES = {
  imp: { name: 'Imp', c: '#f0934b', r: 4.1, hp: 2, act: 'roll', fan: 0.5, v: 105, dmg: 1, cost: 1.4, tip: 'Quick on its feet, and never alone.' },
  bully: { name: 'Bully', c: '#dd4a41', r: 5.5, hp: 4, act: 'roll', fan: 0.22, rash: true, v: 130, dmg: 2, cost: 2.6, tip: 'Hits hard but barely turns, and never holds back. Step aside and let it charge a hole.' },
  spit: { name: 'Spitter', c: '#74bb5c', r: 4.8, hp: 3, act: 'spit', dmg: 2, cost: 2.6, tip: 'Shoots at wherever you stop, off a cushion if it has to. Hide from both.' },
  fuse: { name: 'Fuse', c: '#3a3648', r: 5, hp: 4, act: 'fuse', dmg: 4, cost: 2.4, tip: 'Creeps after you while it counts, then takes everything near it along.' },
  jelly: { name: 'Jelly', c: '#c465d6', r: 6.4, hp: 6, act: 'roll', fan: 0.4, v: 95, dmg: 1, cost: 3, tip: 'A hard hit splits it in two.' },
  nurse: { name: 'Nurse', c: '#f1eef4', r: 4.8, hp: 3, act: 'heal', cost: 2.4, tip: 'Mends the most battered ball by 2 each turn, then backs away from you.' },
  shell: { name: 'Shell', c: '#4a83c6', r: 5.8, hp: 4, act: 'roll', fan: 0.35, v: 115, dmg: 2, cost: 3.2, shield: true, tip: 'Armoured in front, where its arrow points. Come from behind.' },
  lode: { name: 'Lode', c: '#5b5fd2', r: 5.6, hp: 5, act: 'roll', fan: 0.35, v: 80, dmg: 2, cost: 3, pull: true, tip: 'Bends every path that passes near it.' },
  hopper: { name: 'Hopper', c: '#a7c944', r: 4.7, hp: 3, act: 'hop', dmg: 2, cost: 3, tip: 'Leaps over the others and lands where you stand now.' },
  ember: { name: 'Ember', c: '#ff6a2a', r: 4.8, hp: 3, act: 'roll', fan: 0.5, v: 115, dmg: 2, cost: 2.8, el: 'fire', tip: 'Always alight. It burns whatever touches it, friends first.' },
  rime: { name: 'Rime', c: '#bfeaff', r: 5.2, hp: 4, act: 'roll', fan: 0.4, v: 100, dmg: 1, cost: 2.8, el: 'frost', tip: 'Always frozen. Whatever touches it skips a turn. You shoot weaker.' },
  coil: { name: 'Coil', c: '#e8c22e', r: 4.8, hp: 3, act: 'roll', fan: 0.55, v: 100, dmg: 2, cost: 3, el: 'volt', tip: 'Always charged. Touch it and lightning jumps to the three nearest.' },
  wisp: { name: 'Wisp', c: '#93ecd8', r: 4.8, hp: 3, act: 'hunt', v: 120, dmg: 2, cost: 3.2, phase: true, tip: 'Can go any way it likes. Only solid every other turn.' },
  eight: { name: 'The Eight', c: '#17141f', r: 8.4, hp: 20, act: 'hunt', v: 135, dmg: 2, boss: true, bank: true, tip: 'Cushion first: +2 damage. Dodge its charge to wind it.' },
  queen: { name: 'Queen Jelly', c: '#d34bab', r: 9.6, hp: 24, act: 'hunt', v: 108, dmg: 2, boss: true, tip: 'Sheds jellies as she shrinks. Dodge her charge to wind her.' },
  house: { name: 'The House', c: '#d6a32a', r: 9.4, hp: 42, act: 'house', v: 130, dmg: 3, boss: true, tip: 'Tilts, calls the staff, then charges. Dodge that to wind it.' },
}
export const MATES = {
  powder: { name: 'Powder', c: '#8b2f3a', r: 4.6, icon: '🧨', text: 'Hit it hard and it blows up for 3 where it first lands a touch. Back next turn.' },
  coal: { name: 'Coal', c: '#ff7a2f', r: 4.6, icon: '🔥', el: 'fire', text: 'Always burning. Sets fire to whatever it meets.' },
  glacier: { name: 'Glacier', c: '#9fe4ff', r: 4.9, icon: '❄️', el: 'frost', text: 'Always frozen, so it slides for miles. Whatever it meets skips a turn.' },
  dynamo: { name: 'Dynamo', c: '#ffe45c', r: 4.5, icon: '⚡', el: 'volt', text: 'Recharges every turn. Its first touch jumps to three more.' },
  lead: { name: 'Lead', c: '#6d7480', r: 5.4, icon: '⚓', m: 3.4, text: 'Very heavy. Hits for 2 more and nothing stops it.' },
  nun: { name: 'Sister', c: '#f3e9d2', r: 4.6, icon: '🕯️', text: 'Touch it with your ball once a turn to mend 1.' },
  twin: { name: 'Twin', c: '#efe6d6', r: 5, icon: '👯', text: 'Plays your shot again beside you, spin and all.' },
  coin: { name: 'Lucky', c: '#ffd35c', r: 4.4, icon: '🪙', text: 'Every monster it hits pays 2 chalk.' },
}
export const HEROES = [
  { id: 'ivory', name: 'Ivory', hp: 16, unlock: 0, c: '#f6efdf', skill: 'Second strike', text: 'Hold mid-roll and time stops. Let go to strike again toward your finger.' },
  { id: 'anvil', name: 'Anvil', hp: 19, unlock: 5, c: '#a9b4c4', m: 1.8, skill: 'Slam', text: 'Heavy. Hold mid-roll, let go to stop dead and blast everything near.' },
  { id: 'moth', name: 'Moth', hp: 15, unlock: 10, c: '#e3c4ff', skill: 'Leap', text: 'Hold mid-roll, let go to jump toward your finger and land with a shock.' },
  { id: 'prism', name: 'Prism', hp: 14, unlock: 16, c: '#86e6ff', skill: 'Split', text: 'Hold mid-roll, let go to fork into three. The copies hit like you do.' },
]
export const CHARMS = [
  ['chalk', '🟦', 'Blue Chalk', 'The first hit of every shot deals 1 more.'], ['rail', '🛤️', 'Rail Runner', 'Cushions speed you up.'],
  ['hot', '🌡️', 'Hot Rails', 'Cushions can add up to 5 damage, not 3.'], ['keg', '💥', 'Powder Keg', 'Your third cushion sets off a blast around you.'],
  ['match', '🔥', 'Matchstick', 'You catch fire at your second cushion.'], ['ice', '🧊', 'Ice Tip', 'With backspin, you start the shot frozen.'],
  ['wool', '🧦', 'Wool Socks', 'Rolling 200 units in one shot charges you.'], ['oil', '🛢️', 'Lamp Oil', 'Fire burns for 2 a turn.'],
  ['wick', '🕯️', 'Long Wick', 'Burning monsters light anything within a ball’s width.'], ['rod', '🗼', 'Lightning Rod', 'Lightning hits for 2 and jumps five times.'],
  ['shatter', '🔨', 'Icebreaker', 'Frozen monsters take 2 more.'], ['steam', '♨️', 'Pressure Valve', 'Elements that clash blast twice as hard.'],
  ['comet', '☄️', 'Comet Tail', 'Monsters knocked into each other take 1 more.'], ['core', '⚫', 'Heavy Core', 'You weigh far more.'],
  ['english', '🌀', 'Side Door', 'Side spin bends your path twice as much.'], ['draw', '↩️', 'Rubber Band', 'Hits made with backspin deal 1 more.'],
  ['felt', '🩸', 'Thirsty Felt', 'Potting a monster mends 1.'], ['change', '💰', 'Loose Change', 'Potting pays 5 more chalk.'],
  ['ring', '🛟', 'Life Ring', 'Your first fall in each fight is free.'], ['spike', '🦔', 'Spiked Shell', 'Monsters that ram you take 2.'],
  ['pad', '🧥', 'Padding', 'Start every fight with 3 shield.'], ['twice', '✌️', 'Double Time', 'Use your skill twice a shot.'],
  ['eye', '👁️', 'Third Eye', 'The line sees much further past the first hit.'], ['crash', '🪂', 'Crash Mat', 'Landing from the air shocks everything near for 2.'],
  ['deep', '🕳️', 'Deep Pockets', 'Potting a monster hurts every other for 1.'], ['whip', '🎠', 'Carnival', 'Two more bumpers on every table, and they add heat.'],
  ['mates', '🤝', 'Good Company', 'Partners hit for 1 more.'], ['bridge', '🎻', 'Mechanical Bridge', 'You shoot 20% harder.'],
  ['encore', '🎩', 'Encore', 'A shot with 6 hits or more mends 2.'], ['glass', '🥃', 'Glass Ball', 'You deal 1 more. Falling costs 2 more.'],
  // these change the shot itself
  ['crack', '🥚', 'Cracked Ivory', 'Your first cushion each shot chips off a second you, on another line.'], ['slip', '👻', 'Slipstream', 'You go straight through the first monster you hit, and knock it on.'],
  ['nose', '🧲', 'Good Nose', 'After a cushion, you bend toward the nearest monster.'], ['wake', '🌋', 'Burning Cloth', 'While you burn, you leave fire where you roll. It lasts a turn.'],
  ['maw', '🌀', 'Hungry Holes', 'Holes drag in monsters that roll close by.'], ['hand', '🃏', 'Hot Hand', 'You can go again twice a turn, not once.'],
].map(([id, i, name, text]) => ({ id, i, name, text, gone: ['bridge', 'glass', 'core', 'mates', 'change', 'comet', 'steam'].includes(id) })) // gone: only in old saves
// Two different ones in a single shot, and you go again before they move.
export const TRICKS = { bank: ['Bank', 'Off a cushion first'], carom: ['Carom', 'You touch two monsters'], chain: ['Chain', 'Knock one into another'], pot: ['Pot', 'Somebody down a hole'], jump: ['Jump', 'Hit one from the air'] }
export const tricks = (B) => Object.keys(B.tr || {})
function trick(B, k, o) { if (B.phase !== 'roll' || B.kind === 'trick' || B.tr?.[k]) return; B.tr = { ...B.tr, [k]: 1 }; B.pay++; say(B, 'trick', o, { t: k, n: tricks(B).length }) }
const has = (B, id) => B.ch.includes(id)

export function rng(B) { let t = (B.rs = (B.rs + 0x6d2b79f5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }

// ---------- the ground ----------
// feats: hill/bowl {x,y,s,h}, ring {x,y,R,s,h}, step {y,s,h,x0,x1} high side is small y, wall {x0,y0,x1,y1,s,h}, wave
export function ground(feats) {
  const h = new Float32Array(GW * GH)
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    let v = 0
    for (const f of feats) {
      if (f.k === 'hill') { const d = ((x - f.x) ** 2 + (y - f.y) ** 2) / (f.s * f.s); v += f.h * Math.exp(-d) }
      else if (f.k === 'ring') { const d = (hyp(x - f.x, y - f.y) - f.R) / f.s; v += f.h * Math.exp(-d * d) }
      else if (f.k === 'step') { const e = f.y + (f.bend || 0) * Math.sin(x / W * Math.PI); const t = clamp((e - y) / f.s + 0.5, 0, 1); v += f.h * t * t * (3 - 2 * t) }
      else if (f.k === 'wall') { const dx = f.x1 - f.x0, dy = f.y1 - f.y0, t = clamp(((x - f.x0) * dx + (y - f.y0) * dy) / (dx * dx + dy * dy), 0, 1), d = hyp(x - f.x0 - dx * t, y - f.y0 - dy * t) / f.s; v += f.h * Math.exp(-d * d) }
      else if (f.k === 'wave') v += f.h * Math.sin(y / f.s + (f.p || 0)) * Math.sin(x / W * Math.PI) ** 0.5
      else if (f.k === 'dish') { const d = Math.max(Math.abs(x - W / 2) / (W / 2), Math.abs(y - H / 2) / (H / 2)); v += f.h * d ** 4 }
    }
    h[y * GW + x] = v
  }
  const gx = new Float32Array(GW * GH), gy = new Float32Array(GW * GH)
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const X = Math.min(W, x + 1), x0 = Math.max(0, x - 1), Y = Math.min(H, y + 1), y0 = Math.max(0, y - 1); gx[y * GW + x] = (h[y * GW + X] - h[y * GW + x0]) / (X - x0); gy[y * GW + x] = (h[Y * GW + x] - h[y0 * GW + x]) / (Y - y0) }
  return { feats, h, gx, gy }
}
const at = (g, x, y) => { x = clamp(x, 0, W - 0.001); y = clamp(y, 0, H - 0.001); const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * GW + i; return (g[k] * (1 - u) + g[k + 1] * u) * (1 - v) + (g[k + GW] * (1 - u) + g[k + GW + 1] * u) * v }
export const heightAt = (B, x, y) => at(B.T.h, x, y)

// ---------- balls ----------
let nid = 1
export const wake = (B) => { B.T = ground(B.feats); B.me = B.balls.find((b) => b.me); nid = Math.max(nid, ...B.balls.map((b) => b.id + 1)) }
export function ball(o) { const b = { id: nid++, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, sx: 0, sy: 0, e: 0, r: 5, m: 1, hp: 1, max: 1, solid: true, fire: 0, frost: 0, volt: 0, ...o }; return b }
export function foe(B, type, x, y, lvl = 0) { const d = FOES[type], hp = d.hp + (d.boss ? lvl * 2 : lvl); const b = ball({ foe: type, r: d.r, m: d.boss ? 2.6 : (d.r / 5) ** 2, hp, max: hp, mark: hp, count: 3, x, y }); b.z = heightAt(B, x, y) + b.r; if (d.el) b[d.el] = 9; return b }
export function mate(B, type, x, y) { const d = MATES[type], b = ball({ mate: type, r: d.r, m: d.m || 1, x, y }); b.z = heightAt(B, x, y) + b.r; if (d.el) b[d.el] = 9; return b }
export const foes = (B) => B.balls.filter((b) => b.foe), dist = (a, b) => hyp(a.x - b.x, a.y - b.y)
const mine = (b) => b.me || b.ghost
export const awake = (B) => B.balls.some((b) => b.vx || b.vy || b.vz || b.drop || b.air) || B.boom.length > 0
export function clone(B) { const C = { ...B, balls: B.balls.map((b) => ({ ...b })), posts: B.posts.map((p) => ({ ...p })), spin: B.spin.map((p) => ({ ...p })), boom: B.boom.map((b) => ({ ...b })), line: B.line && B.line.map((l) => ({ ...l })), ev: [], quiet: true }; C.me = C.balls.find((b) => b.me); return C }
const say = (B, k, o, more) => { if (!B.quiet) B.ev.push({ k, x: o.x, y: o.y, z: o.z || 0, r: o.r, ...more }) }

export function step(B) {
  const T = B.T, tx = B.tilt[0] * G, ty = B.tilt[1] * G, late = Math.max(0, B.t - 6) * 14
  B.t += DT; B.clock += DT
  for (const b of B.balls) {
    if (b.drop) { const p = b.drop; b.vz -= G * DT; b.z += b.vz * DT; b.x += (p.x - b.x) * 6 * DT + b.vx * DT * 0.2; b.y += (p.y - b.y) * 6 * DT + b.vy * DT * 0.2; if (b.z < -16) sunk(B, b); continue }
    const gx = at(T.gx, b.x, b.y), gy = at(T.gy, b.x, b.y)
    if (!b.vx && !b.vy && !b.vz && !b.air) { if (hyp(gx + B.tilt[0], gy + B.tilt[1]) < 0.17) continue }
    if (b.me || b.ghost) {
      const v = hyp(b.vx, b.vy); if (v > 8 && B.phase === 'roll') { b.far = (b.far || 0) + v * DT; if (b.me && b.far > 200 && !b.wooled && has(B, 'wool')) { b.wooled = true; give(B, b, 'volt') } }
      if (b.me && v > 30 && B.phase === 'roll') {
        if (B.rails && has(B, 'nose')) { let o = null, od = 60; for (const q of B.balls) if (q.foe && q.solid && !q.drop) { const d = dist(q, b); if (d < od) { od = d; o = q } } if (o) { let w = Math.atan2(o.y - b.y, o.x - b.x) - Math.atan2(b.vy, b.vx); while (w > Math.PI) w -= TAU; while (w < -Math.PI) w += TAU; if (Math.abs(w) < 1.4) { const t = clamp(w, -1.9 * DT, 1.9 * DT), c = Math.cos(t), s = Math.sin(t); [b.vx, b.vy] = [b.vx * c - b.vy * s, b.vx * s + b.vy * c]; [b.sx, b.sy] = [b.sx * c - b.sy * s, b.sx * s + b.sy * c] } } }
        if (b.fire && !b.air && has(B, 'wake') && !B.pads.some((p) => p.k === 'burn' && p.turn === B.turn && hyp(p.x - b.x, p.y - b.y) < 6)) B.pads = [...B.pads, { k: 'burn', x: b.x, y: b.y, r: 5, turn: B.turn }]
      }
      if (v > 8) for (const o of B.balls) if (o.foe && FOES[o.foe].pull && o.solid) { const dx = o.x - b.x, dy = o.y - b.y, d = Math.max(9, hyp(dx, dy)); if (d < 60) { const f = 26000 / (d * d) * DT; b.vx += dx / d * f; b.vy += dy / d * f } }
    }
    if (b.foe && !b.air && has(B, 'maw')) for (const p of B.pockets) { const dx = p.x - b.x, dy = p.y - b.y, d = hyp(dx, dy); if (d < p.r + 13) { b.vx += dx / d * 230 * DT; b.vy += dy / d * 230 * DT } }
    if (b.air) { b.vz -= G * DT; b.x += b.vx * DT; b.y += b.vy * DT; b.z += b.vz * DT; b.fly = (b.fly || 0) + DT
      const g = at(T.h, b.x, b.y) + b.r
      if (b.z < g && !hole(B, b)) { const vg = b.vx * at(T.gx, b.x, b.y) + b.vy * at(T.gy, b.x, b.y), hit = vg - b.vz; b.z = g; if (hit > 45) { say(B, 'thump', b, { v: hit }); land(B, b, hit); b.vz = vg + hit * 0.3; b.vx *= 0.9; b.vy *= 0.9 } else { b.vz = vg; b.air = false; b.fly = 0; if (b.slam) land(B, b, 99) } } }
    else {
      let rr = RR + late, mu = MU
      for (const p of B.pads) if (hyp(p.x - b.x, p.y - b.y) < p.r) {
        if (p.k === 'burn') { if (b.foe || b.mate) give(B, b, 'fire') } else if (p.k === 'ice') { rr = 2 + late; mu = 0.03 } else if (p.k === 'sand') { rr = 130; mu = 0.9 } else if (p.k === 'spring') { if (hyp(b.vx, b.vy) > 12) { b.vz = 105; b.air = true; b.z += 0.3; p.t = B.clock; say(B, 'spring', b) } }
        else if (p.k === 'boost') { b.vx += Math.cos(p.a) * 260 * DT; b.vy += Math.sin(p.a) * 260 * DT }
      }
      if (b.frost) { rr = Math.min(rr, 5 + late); mu *= 0.15 }
      const q = 1 / (1 + gx * gx + gy * gy); b.vx -= (G * gx * q + tx) * DT * 0.72; b.vy -= (G * gy * q + ty) * DT * 0.72
      // slide until the skin of the ball matches the cloth, then roll
      const ux = b.vx - b.sx, uy = b.vy - b.sy, u = hyp(ux, uy), k = mu * G * DT
      if (u > k * 3.5) { b.vx -= ux / u * k; b.vy -= uy / u * k; b.sx += ux / u * k * 2.5; b.sy += uy / u * k * 2.5 } else { b.vx = b.sx = (5 * b.vx + 2 * b.sx) / 7; b.vy = b.sy = (5 * b.vy + 2 * b.sy) / 7 }
      let v = hyp(b.vx, b.vy)
      if (b.e && v > 4) { const f = b.e * (b.me && has(B, 'english') ? 2 : 1) * 1.05 * DT; b.vx += -b.vy * f; b.vy += b.vx * f; const w = hyp(b.vx, b.vy); b.vx *= v / w; b.vy *= v / w; b.e *= 1 - 0.55 * DT }
      const nv = Math.max(0, v - (rr + v * DRAG) * DT)
      if (nv < 1.6 && hyp(gx + B.tilt[0], gy + B.tilt[1]) * G * 0.72 < rr + 12 && u < 6) { b.vx = b.vy = b.vz = b.sx = b.sy = b.e = 0; continue }
      if (v > 0) { b.vx *= nv / v; b.vy *= nv / v; if (u <= k * 3.5) { b.sx = b.vx; b.sy = b.vy } }
      b.x += b.vx * DT; b.y += b.vy * DT
      const g = at(T.h, b.x, b.y) + b.r, free = b.z + (b.vz - G * DT) * DT
      if (free > g + 0.012 && nv > 30) { b.air = true; b.fly = 0; b.vz -= G * DT; b.z = free } else { b.z = g; b.vz = b.vx * at(T.gx, b.x, b.y) + b.vy * at(T.gy, b.x, b.y) }
    }
    edges(B, b)
    for (const p of B.posts) { const dx = b.x - p.x, dy = b.y - p.y, d = hyp(dx, dy); if (d < b.r + p.r && d > 0 && b.z - b.r < heightAt(B, p.x, p.y) + 9) {
      const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny; b.x = p.x + nx * (b.r + p.r); b.y = p.y + ny * (b.r + p.r)
      if (vn < 0) { const out = Math.max(-vn * 0.95, p.el ? 40 : 90); b.vx += (out - vn) * nx; b.vy += (out - vn) * ny; p.t = B.clock; say(B, 'post', p, { el: p.el, v: -vn }); if (p.el) give(B, b, p.el); if (b.me && has(B, 'whip') && B.phase === 'roll') B.heat = Math.min(cap(B), B.heat + 1) } } }
    for (const s of B.spin) { const a = s.a + s.w * B.clock, c = Math.cos(a), n = Math.sin(a), dx = b.x - s.x, dy = b.y - s.y, t = clamp(dx * c + dy * n, -s.L, s.L), qx = dx - c * t, qy = dy - n * t, d = hyp(qx, qy)
      if (d < b.r + 1.5 && d > 0 && b.z - b.r < heightAt(B, s.x, s.y) + 7) { const nx = qx / d, ny = qy / d, wx = -n * t * s.w, wy = c * t * s.w, vn = (b.vx - wx) * nx + (b.vy - wy) * ny; b.x += nx * (b.r + 1.5 - d); b.y += ny * (b.r + 1.5 - d); if (vn < 0) { b.vx -= 1.8 * vn * nx; b.vy -= 1.8 * vn * ny; say(B, 'post', { x: b.x - nx * b.r, y: b.y - ny * b.r, z: b.z }, { v: -vn }) } } }
    for (const p of B.warps) if (!b.air && B.clock > (b.warpT || 0) && hyp(p.x - b.x, p.y - b.y) < p.r - 1) { const o = B.warps[p.to]; say(B, 'warp', b); b.x = o.x; b.y = o.y; b.z = heightAt(B, o.x, o.y) + b.r; b.warpT = B.clock + 0.5; const v = hyp(b.vx, b.vy); if (v < 45 && v > 0) { b.vx *= 45 / v; b.vy *= 45 / v } say(B, 'warp', b); break }
    if (!b.drop && !(b.foe && FOES[b.foe].boss)) { const p = hole(B, b); if (p && b.z - b.r < heightAt(B, b.x, b.y) + 0.6) { b.drop = p; b.vz = Math.min(b.vz, 0); say(B, 'pot', p, { foe: b.foe }) } }
  }
  for (const b of B.balls) if (b.foe && FOES[b.foe].boss && b.gulp !== B.turn && !b.gone && !b.ghostly) { const p = !b.air && hole(B, b); if (p) { b.gulp = B.turn; const a = Math.atan2(H / 2 - p.y, W / 2 - p.x); b.vx = b.sx = Math.cos(a) * 70; b.vy = b.sy = Math.sin(a) * 70; say(B, 'gulp', b); hurt(B, b, 5, { hole: true }) } }
  const L = B.balls
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j]; if (a.drop || b.drop || !a.solid || !b.solid || (mine(a) && mine(b)) || (a.shot && b.shot)) continue
    if (!a.vx && !a.vy && !a.vz && !b.vx && !b.vy && !b.vz) continue
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, rr = a.r + b.r, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= rr * rr) continue
    const d = Math.sqrt(d2) || 0.01, nx = dx / d, ny = dy / d, nz = dz / d, over = rr - d, tm = a.m + b.m
    const pv = B.phase === 'roll' && has(B, 'slip') ? (a.me && b.foe ? b : b.me && a.foe ? a : null) : null
    if (pv && B.thru === pv.id) continue
    if (pv && B.thru == null) { const n = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (n > 13) { const s = pv === b ? 1 : -1; B.thru = pv.id; pv.vx += nx * n * 0.8 * s / pv.m; pv.vy += ny * n * 0.8 * s / pv.m; touch(B, a, b, n); continue } }
    a.x -= nx * over * b.m / tm; a.y -= ny * over * b.m / tm; b.x += nx * over * a.m / tm; b.y += ny * over * a.m / tm; if (a.air) a.z -= nz * over * 0.5; if (b.air) b.z += nz * over * 0.5
    const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny + (a.vz - b.vz) * nz; if (vn <= 0) continue
    const J = 1.95 * vn / (1 / a.m + 1 / b.m); a.vx -= J / a.m * nx; a.vy -= J / a.m * ny; b.vx += J / b.m * nx; b.vy += J / b.m * ny
    if (a.air) a.vz -= J / a.m * nz; if (b.air) b.vz += J / b.m * nz
    touch(B, a, b, vn)
  }
  if (B.balls.some((b) => b.gone)) B.balls = B.balls.filter((b) => !b.gone)
  for (const b of B.boom) b.t -= DT
  while (B.boom.length && B.boom[0].t <= 0) { const b = B.boom.shift(); blast(B, b.x, b.y, b.R, b.d, b.push, b.safe) }
}
const hole = (B, b) => { for (const p of B.pockets) if (hyp(p.x - b.x, p.y - b.y) < p.r - (b.me ? 1.1 : 0.3)) return p; return null }
const cap = (B) => (has(B, 'hot') ? 5 : 3)
function edges(B, b) {
  const bx = b.x < b.r ? 1 : b.x > W - b.r ? -1 : 0, by = b.y < b.r ? 1 : b.y > H - b.r ? -1 : 0; if (!bx && !by) return
  const edge = heightAt(B, b.x, b.y)
  if ((b.air && b.z - b.r > edge + RAIL) || b.over) { b.over = true; if (b.x < -b.r || b.x > W + b.r || b.y < -b.r || b.y > H + b.r) { b.drop = { x: b.x + b.vx * 0.2, y: b.y + b.vy * 0.2, off: true }; say(B, 'off', b, { foe: b.foe }) } else if (b.x > b.r * 0.3 && b.x < W - b.r * 0.3 && b.y > b.r * 0.3 && b.y < H - b.r * 0.3) b.over = false; return }
  const inx = bx && b.vx * bx < 0, iny = by && b.vy * by < 0, sp = Math.max(inx ? Math.abs(b.vx) : 0, iny ? Math.abs(b.vy) : 0)
  if (inx || iny) {
    const k = b.me && has(B, 'rail') ? 1.08 : 0.88
    if (inx) { b.vx *= -k; b.sx *= -0.25; b.vy -= b.e * bx * 28 } if (iny) { b.vy *= -k; b.sy *= -0.25; b.vx += b.e * by * 28 }
    b.e *= 0.5; b.banked = true
    if (sp > 12) { say(B, 'rail', { x: bx > 0 ? 0 : bx < 0 ? W : b.x, y: by > 0 ? 0 : by < 0 ? H : b.y, z: b.z }, { v: sp, me: b.me })
      if (b.me && B.phase === 'roll') { B.rails++; if (B.rails === 1 && has(B, 'crack')) { const a = Math.atan2(b.vy, b.vx), n = Math.max(80, hyp(b.vx, b.vy)), c = [0.55, -0.55].map((s) => a + s).find((q) => (!bx || Math.cos(q) * bx > 0.1) && (!by || Math.sin(q) * by > 0.1)) ?? a; B.balls.push(ball({ ghost: true, r: 4, m: 0.9, x: clamp(b.x, 5, W - 5), y: clamp(b.y, 5, H - 5), z: b.z, vx: Math.cos(c) * n, vy: Math.sin(c) * n, sx: Math.cos(c) * n, sy: Math.sin(c) * n, fire: b.fire, frost: b.frost, volt: b.volt })); say(B, 'skill', b) } B.heat = Math.min(cap(B), B.heat + 1); if (B.rails === 2 && has(B, 'match')) give(B, b, 'fire'); if (B.rails === 3 && has(B, 'keg')) blast(B, b.x, b.y, 24, 2, 120, b) } }
  }
  b.x = clamp(b.x, b.r, W - b.r); b.y = clamp(b.y, b.r, H - b.r)
}
function land(B, b, v) {
  const slam = b.slam; b.slam = 0
  if (slam) { say(B, 'shock', b, { R: 17 }); for (const o of [...B.balls]) if (o !== b && !o.drop && dist(o, b) < 17 + o.r) { shove(o, b, 80); if (o.foe && b.foe) hurt(B, o, 1); else if (o.foe) hurt(B, o, slam + B.heat, { from: b, me: true }); else if (o.me) hurtMe(B, slam, b) } }
  else if (b.me && B.phase === 'roll' && has(B, 'crash') && v > 60) { say(B, 'shock', b, { R: 15 }); for (const o of [...B.balls]) if (o.foe && dist(o, b) < 15 + o.r) { shove(o, b, 60); hurt(B, o, 2, { me: true }) } }
}
const shove = (o, b, p) => { const dx = o.x - b.x, dy = o.y - b.y, d = hyp(dx, dy) || 1; o.vx += dx / d * p / o.m; o.vy += dy / d * p / o.m }

// ---------- what touching does ----------
export const tier = (v) => (v > 135 ? 3 : v > 66 ? 2 : v > 13 ? 1 : 0)
function touch(B, a, b, v) {
  if (v > 5) say(B, 'clack', { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 }, { v })
  if (a.star || b.star || a.soul || b.soul) return
  if (v > 9) { pass(B, a, b); pass(B, b, a) }
  const roll = B.phase === 'roll'
  if (mine(b) || (b.mate && !mine(a))) { const t = a; a = b; b = t } // a is the more mine of the two
  if (roll) {
    if (mine(a) && b.mate) { if (b.mate === 'nun' && !b.used) { b.used = 1; mend(B, 1) } if (b.mate === 'powder' && v > 40) b.live = true; b.heat = B.heat; b.banked = B.rails > 0 }
    else if ((mine(a) || a.mate) && b.foe) { let d = tier(v); if (!d) return
      d += mine(a) ? B.heat : a.heat || 0
      if (mine(a)) { if (has(B, 'glass')) d++; if (!B.hits && has(B, 'chalk')) d++; if (has(B, 'draw') && B.draw) d++ } else { if (has(B, 'mates')) d++; if (a.mate === 'lead') d += 2; if (a.mate === 'coin') { B.pay += 2; say(B, 'pay', a, { n: 2 }) } }
      if (mine(a)) { if (B.rails) trick(B, 'bank', b); if (a.air && a.fly > 0.06) trick(B, 'jump', b); if (!B.met?.includes(b.id)) { B.met = [...(B.met || []), b.id]; if (B.met.length === 2) trick(B, 'carom', b) } }
      B.hits++; if (a.live) { a.live = false; blast(B, a.x, a.y, 22, 3, 130, a) }
      hurt(B, b, d, { from: a, me: true, bank: mine(a) ? B.rails > 0 : a.banked }) }
    else if (a.foe && b.foe && v > 18) { const d = 1 + (has(B, 'comet') ? 1 : 0); trick(B, 'chain', b); hurt(B, a, d, { bank: b.banked }); hurt(B, b, d, { bank: a.banked }) }
  } else if (B.phase === 'foes') {
    if (a.me && (b.go || b.shot) && v > 15) { b.go = false; b.struck = true; hurtMe(B, b.shot ? b.dmg : FOES[b.foe].dmg, b); if (b.shot) b.gone = true; else if (has(B, 'spike')) hurt(B, b, 2) }
    else if (b.shot || a.shot) { const s = a.shot ? a : b, o = s === a ? b : a; s.gone = true; say(B, 'spark', s); if (o.foe && o.id !== s.by) hurt(B, o, 1) }
    else if (a.foe && b.foe && v > 24) { if (a.go) hurt(B, b, 1); if (b.go) hurt(B, a, 1) }
  }
}
// Elements live on balls and travel by touch. Opposites go off.
function pass(B, a, b) { if (b.shot || a.shot) return; if (a.fire) give(B, b, 'fire'); if (a.frost) give(B, b, 'frost'); if (a.volt) { a.volt = 0; b.zap = B.clock; zap(B, b, a) } }
export function give(B, b, el) {
  if (b.gone || b.shot || b.star || b[el]) return
  const other = el === 'volt' ? null : el === 'fire' ? 'frost' : 'fire'
  if (el !== 'volt' && b[other]) { const keeps = b.mate || (b.foe && FOES[b.foe].el); if (!keeps) b[other] = 0; if (B.clock > (b.hiss || 0)) { b.hiss = B.clock + 0.6; const k = has(B, 'steam') ? 2 : 1; say(B, 'steam', b); B.boom.push({ t: 0.02, x: b.x, y: b.y, R: 17, d: k, push: 85 * k, safe: b, }) } return }
  if (el === 'fire' && b.volt) { b.volt = 0; const k = has(B, 'steam') ? 2 : 1; B.boom.push({ t: 0.02, x: b.x, y: b.y, R: 22, d: 2 * k, push: 110, safe: b.me ? b : null }); return }
  b[el] = el === 'fire' ? 3 : 1; say(B, 'catch', b, { el })
}
function zap(B, b, from) {
  const n = has(B, 'rod') ? 5 : 3, d = has(B, 'rod') ? 2 : 1, seen = new Set([from.id]); let c = b
  for (let i = 0; i <= n && c; i++) { seen.add(c.id); if (i || c.foe) { if (c.foe) hurt(B, c, d + (c.frost ? 2 : 0), { el: 'volt' }); else if (c.me && B.phase === 'foes') hurtMe(B, 1, from) }
    let o = null, od = 38; for (const q of B.balls) if (!seen.has(q.id) && !q.drop && q.foe && q.solid) { const e = dist(q, c); if (e < od) { od = e; o = q } } if (o && i < n) say(B, 'arc', c, { x2: o.x, y2: o.y, z2: o.z }); c = o }
}
export function blast(B, x, y, R, d, push, safe) {
  say(B, 'blast', { x, y, z: heightAt(B, x, y) + 3 }, { R })
  for (const b of [...B.balls]) { if (b === safe || b.drop || b.gone || (safe && b.id === safe.id)) continue; const e = hyp(b.x - x, b.y - y); if (e > R + b.r) continue; shove(b, { x, y }, push); if (!b.air && push > 100) { b.vz = 38; b.air = true; b.z += 0.2 } if (b.foe) hurt(B, b, d); else if (b.me && B.phase === 'foes') hurtMe(B, d) }
}
export function guarded(e, x, y) { if (!FOES[e.foe].shield || e.frost || e.a == null) return false; let d = Math.abs(Math.atan2(y - e.y, x - e.x) - e.a) % TAU; if (d > Math.PI) d = TAU - d; return d < 1.1 }
export function hurt(B, e, d, o = {}) {
  if (e.gone || e.drop || !e.foe || !e.solid) return
  const F = FOES[e.foe]
  if (F.bank && o.me && o.bank) d += 2; if (e.winded && o.me) d++
  if (o.from && o.me && guarded(e, o.from.x, o.from.y)) { say(B, 'deny', e, { s: 'armour' }); return }
  if (e.frost && has(B, 'shatter')) d += 2
  e.hp -= d; B.combo++; B.dealt += d; say(B, 'hurt', e, { d, id: e.id, hp: e.hp, n: B.combo, el: o.el })
  if (e.hp <= 0) return die(B, e)
  if (e.foe === 'jelly' && d >= 2 && e.r > 4.2) { const hp = Math.max(1, Math.ceil(e.hp / 2)); e.hp = e.max = hp; e.r *= 0.79; e.m = (e.r / 5) ** 2; const c = { ...e, id: nid++, x: clamp(e.x + e.r * 1.6, e.r, W - e.r), vx: -e.vy + 25, vy: e.vx, fresh: true }; B.balls.push(c) }
  if (e.foe === 'queen') while (e.mark - e.hp >= 8) { e.mark -= 8; const q = foe(B, 'jelly', clamp(e.x + 14, 8, 92), clamp(e.y + 8, 8, 142)); q.hp = q.max = 4; q.vx = 45; q.vy = 30; q.fresh = true; B.balls.push(q) }
}
function die(B, e, potted) {
  e.gone = true; B.kills++; say(B, 'die', e, { foe: e.foe, potted })
  if (e.foe === 'fuse' && !potted) B.boom.push({ t: 0.05, x: e.x, y: e.y, R: 24, d: 3, push: 130 })
  if (FOES[e.foe].boss) for (const o of B.balls) if (o.foe && !o.gone) { o.gone = true; say(B, 'die', o, { foe: o.foe }) }
}
export function mend(B, n) { const h = Math.min(n, B.maxHp - B.hp); if (h > 0) { B.hp += h; say(B, 'mend', B.me, { n: h }) } }
export function hurtMe(B, n, by, fall) {
  const s = Math.min(B.shield, n); B.shield -= s; n -= s; B.hp -= n; B.took += n; say(B, 'ouch', B.me, { n, fall, by: by && by.foe })
  if (by && by.frost) B.chill = true; if (B.hp <= 0) { B.hp = 0; B.over = 'lost' }
}
function sunk(B, b) {
  const p = b.drop
  if (b.me) { b.drop = null; b.over = false; b.vx = b.vy = b.vz = b.sx = b.sy = b.e = 0; b.air = false; const s = free(B, 5, 108, 138); b.x = s[0]; b.y = s[1]; b.z = heightAt(B, b.x, b.y) + b.r; B.fell++; b.fire = b.frost = b.volt = 0; if (has(B, 'ring') && B.fell === 1) say(B, 'deny', b, { s: 'life ring' }); else hurtMe(B, 2 + (has(B, 'glass') ? 2 : 0), null, true); if (B.phase === 'roll') b.spent = true; return }
  b.gone = true; if (b.star) { B.stars--; B.combo++; return }
  if (b.soul) { if (B.phase === 'roll') { B.saved = 1; trick(B, 'pot', p); mend(B, 2); say(B, 'saved', p) } else say(B, 'taken', p); return } if (!b.foe) { if (b.mate) B.out.push(b.mate); return }
  trick(B, 'pot', p); B.combo++; B.pots++; B.pay += 3 + (has(B, 'change') ? 5 : 0); die(B, b, true); if (has(B, 'felt')) mend(B, 1); if (has(B, 'deep')) for (const o of [...B.balls]) if (o.foe && !o.gone) hurt(B, o, 1)
}
// A clear, level spot. The scan uses the table's own dice so replays agree.
export function free(B, r, y0, y1, flat = 0.16) {
  let best = [50, (y0 + y1) / 2]
  for (let k = 0; k < 400; k++) { const x = r + 3 + rng(B) * (W - 2 * r - 6), y = y0 + rng(B) * (y1 - y0); if (hyp(at(B.T.gx, x, y), at(B.T.gy, x, y)) > flat) continue
    if (B.balls.every((b) => hyp(b.x - x, b.y - y) > b.r + r + 2.5) && B.pockets.every((p) => hyp(p.x - x, p.y - y) > p.r + r + 3) && B.posts.every((p) => hyp(p.x - x, p.y - y) > p.r + r + 2.5) && B.spin.every((p) => hyp(p.x - x, p.y - y) > p.L + r + 2) && B.warps.every((p) => hyp(p.x - x, p.y - y) > p.r + r + 2) && B.pads.every((p) => p.k === 'ice' || p.k === 'sand' || hyp(p.x - x, p.y - y) > p.r + r)) return [x, y]; best = [x, y] }
  return best
}

// ---------- a turn ----------
export function startTurn(B) {
  B.turn++; B.extra = 0; B.tr = {}; B.met = []; B.thru = null; if (B.pads.some((p) => p.k === 'burn')) B.pads = B.pads.filter((p) => p.k !== 'burn' || p.turn >= B.turn - 1); B.phase = 'aim'; B.combo = B.heat = B.rails = B.hits = 0; B.skill = has(B, 'twice') ? 2 : 1; B.t = 0; const me = B.me; me.spent = false; me.fire = me.frost = me.volt = 0; me.wooled = false; me.far = 0
  for (const b of B.balls) { b.vx = b.vy = b.vz = b.sx = b.sy = b.e = 0; b.air = b.go = b.over = false; b.banked = false; b.heat = 0; b.live = false; b.used = 0 }
  B.balls = B.balls.filter((b) => !b.shot && !b.ghost)
  for (const e of foes(B)) { // fire first, then plans
    if (e.fire) { if (has(B, 'wick')) for (const o of foes(B)) if (o !== e && !o.fire && dist(o, e) < e.r + o.r + 9) give(B, o, 'fire'); if (FOES[e.foe].el !== 'fire') { hurt(B, e, has(B, 'oil') ? 2 : 1, { el: 'fire' }); e.fire-- } }
  }
  B.balls = B.balls.filter((b) => !b.gone)
  for (const b of B.balls) { const el = b.foe ? FOES[b.foe].el : b.mate ? MATES[b.mate].el : null; if (el) b[el] = 9; if (b.mate) for (const k of ['fire', 'frost', 'volt']) if (k !== el) b[k] = 0 }
  B.line = []; for (const e of foes(B)) { if (FOES[e.foe].boss) { const w = e.gone2 && !e.struck; if (w) say(B, 'winded', e); e.winded = !!w } e.gone2 = e.struck = false; e.fresh = false; const F = FOES[e.foe]; if (F.phase) e.solid = B.turn % 2 === 1; e.a = Math.atan2(me.y - e.y, me.x - e.x); e.at = [me.x, me.y] }
  if (B.kind !== 'trick' && !foes(B).length && !B.over) B.over = 'won'
  const h = foes(B).find((e) => e.foe === 'house'); if (h) { h.mode = B.turn % 3; if (h.mode === 1) { const a = rng(B) * TAU; B.tilt = [Math.cos(a) * 0.1, Math.sin(a) * 0.1]; say(B, 'tilt', h) } }
}
// The table is still yours: aim again from where you lie. Nothing else moves on.
function again(B) {
  B.extra++; B.tr = {}; B.met = []; B.thru = null; B.phase = 'aim'; B.combo = B.heat = B.rails = B.hits = 0; B.skill = has(B, 'twice') ? 2 : 1; B.t = 0; const me = B.me; me.spent = me.wooled = false; me.far = 0; me.fire = me.frost = me.volt = 0
  B.balls = B.balls.filter((b) => !b.shot && !b.ghost && !b.gone); for (const b of B.balls) { b.vx = b.vy = b.vz = b.sx = b.sy = b.e = 0; b.air = b.over = b.banked = b.live = false; b.heat = b.used = 0; const el = b.mate && MATES[b.mate].el; if (el) b[el] = 9 }
  say(B, 'again', me)
}
// pow 0..1, sx side spin -1..1, sy follow(+)/draw(-)
export function shoot(B, ang, pow, sx = 0, sy = 0) {
  const me = B.me, v = MAXV * clamp(pow, 0.08, 1) * (has(B, 'bridge') ? 1.2 : 1) * (B.chill ? 0.65 : 1); B.chill = false
  for (const b of [me, ...B.balls.filter((b) => b.mate === 'twin')]) { b.vx = Math.cos(ang) * v; b.vy = Math.sin(ang) * v; b.sx = b.vx * (0.35 + sy * 1.5); b.sy = b.vy * (0.35 + sy * 1.5); b.e = sx * 1.25 }
  B.draw = sy < -0.3; if (B.draw && has(B, 'ice')) give(B, me, 'frost'); B.phase = 'roll'; B.t = 0; say(B, 'strike', me, { v })
}
export function useSkill(B, x, y) {
  const m = B.me; if (B.phase !== 'roll' || B.skill < 1 || m.drop || m.spent) return false; B.skill--
  const v = hyp(m.vx, m.vy), a = Math.atan2(y - m.y, x - m.x), go = (n) => { m.vx = m.sx = Math.cos(a) * n; m.vy = m.sy = Math.sin(a) * n; m.e = 0 }; say(B, 'skill', m, { a })
  if (B.hero === 'ivory') go(Math.max(v * 1.05, 135))
  else if (B.hero === 'anvil') { m.vx = m.vy = m.sx = m.sy = 0; blast(B, m.x, m.y, 25, 2 + B.heat, 150, m) }
  else if (B.hero === 'moth') { const d = clamp(hyp(x - m.x, y - m.y), 12, 60); go(d / 0.62); m.vz = G * 0.31; m.air = true; m.z += 0.3; m.slam = 2 }
  else for (const s of [-0.42, 0.42]) { const q = Math.atan2(m.vy, m.vx) + s, n = Math.max(v, 120); B.balls.push(ball({ ghost: true, r: 4, m: 0.9, x: m.x, y: m.y, z: m.z, air: m.air, vz: m.vz, vx: Math.cos(q) * n, vy: Math.sin(q) * n, sx: Math.cos(q) * n, sy: Math.sin(q) * n, fire: m.fire, frost: m.frost, volt: m.volt })) }
  return true
}
export function foesGo(B) {
  B.phase = 'foes'; B.t = 0; B.balls = B.balls.filter((b) => !b.ghost); const me = B.me; me.fire = me.frost = me.volt = 0
  // One after another, nearest first, so each can see what the last one did.
  B.line = foes(B).filter((e) => !e.fresh).sort((a, b) => dist(a, me) - dist(b, me)).map((e, i) => ({ id: e.id, t: 0.02 + i * 0.24 }))
}
// How wide a monster can still turn after you stop. PI is anywhere.
export const fanOf = (B, e) => (FOES[e.foe].act === 'hunt' || FOES[e.foe].act === 'house' ? Math.PI : (FOES[e.foe].fan || 0) * [0.8, 1, 1.15][B.act] + ((B.lvl || 0) > 1 ? 0.1 : 0))
// Rolls one monster over a copy of the table and says how that went for it.
function rehearse(B, e, a, v) {
  const C = clone(B), b = C.balls.find((q) => q.id === e.id), me = C.me; C.line = []; C.boom = []; C.t = 0; C.turn = B.turn; const hp = C.hp + C.shield; let near = 99, pals = C.balls.reduce((n, q) => n + (q.foe && q !== b ? q.hp : 0), 0), n = 0
  b.vx = b.sx = Math.cos(a) * v; b.vy = b.sy = Math.sin(a) * v; b.go = true
  while (n++ < 330 && awake(C)) { step(C); const d = dist(b, me) - b.r - me.r; if (d < near) near = d; if (b.drop || b.gone || b.gulp === B.turn || C.hp + C.shield < hp) break }
  const hurtBy = hp - C.hp - C.shield, left = C.balls.reduce((q, o) => q + (o.foe && o !== b && !o.drop ? o.hp : 0), 0), sunkMe = me.drop || C.fell > B.fell
  return (hurtBy > 0 || sunkMe ? 30 - n * 0.02 : -near * 0.14) - (b.drop || b.gone || (b.gulp === B.turn && e.gulp !== B.turn) ? 22 : 0) - Math.max(0, pals - left) * 3
}
// Straight at you, off each cushion, or something in between: tries them and keeps the best.
export function think(B, e) {
  const me = B.me, F = FOES[e.foe], f = fanOf(B, e), turn = (a) => { let d = (a - e.a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d }, r = e.r, list = []
  const aim = [[me.x, me.y], [2 * r - me.x, me.y], [2 * (W - r) - me.x, me.y], [me.x, 2 * r - me.y], [me.x, 2 * (H - r) - me.y]].map(([x, y]) => turn(Math.atan2(y - e.y, x - e.x)))
  if (Math.abs(aim[0]) <= f) list.push(aim[0]); else list.push(Math.sign(aim[0]) * f)
  for (const d of aim.slice(1)) if (Math.abs(d) <= f) list.push(d)
  if (list.length < 4) list.push(list[0] * 0.5, -list[0] * 0.5 || f * 0.6, list[0] + (list[0] > 0 ? -0.12 : 0.12))
  let best = { a: e.a + list[0], v: F.v }, bs = -1e9
  for (const d of list.slice(0, 5)) { const s = rehearse(B, e, e.a + d, F.v); if (s > bs) { bs = s; best = { a: e.a + d, v: F.v } } if (s > 27) break }
  if (bs < 0 && !F.rash) { const s = rehearse(B, e, e.a + list[0], F.v * 0.5); if (s > bs) { bs = s; best = { a: e.a + list[0], v: F.v * 0.5 } } if (bs < -14) return null }
  return best
}
const clear = (B, x, y, x2, y2, by) => { const dx = x2 - x, dy = y2 - y, l = hyp(dx, dy) || 1; for (const b of B.balls.concat(B.posts)) { if (b === B.me || b.id === by && by != null || b.gone || b.drop || b.shot || b.solid === false) continue; const t = clamp(((b.x - x) * dx + (b.y - y) * dy) / (l * l), 0, 1); if (hyp(b.x - x - dx * t, b.y - y - dy * t) < b.r + 2.2) return false } return true }
// Where a spitter points: at you, else off a cushion, else null.
function sight(B, e) { const m = B.me, q = 1.9; if (clear(B, e.x, e.y, m.x, m.y, e.id)) return Math.atan2(m.y - e.y, m.x - e.x)
  for (const [ax, w] of [['x', q], ['x', W - q], ['y', q], ['y', H - q]]) { const X = ax === 'x' ? 2 * w - m.x : m.x, Y = ax === 'y' ? 2 * w - m.y : m.y, t = ax === 'x' ? (w - e.x) / (X - e.x) : (w - e.y) / (Y - e.y); if (!(t > 0 && t < 1)) continue; const hx = e.x + (X - e.x) * t, hy = e.y + (Y - e.y) * t; if (B.pockets.some((p) => hyp(p.x - hx, p.y - hy) < p.r + 2)) continue; if (clear(B, e.x, e.y, hx, hy, e.id) && clear(B, hx, hy, m.x, m.y, e.id)) return Math.atan2(Y - e.y, X - e.x) } return null }
const roll = (e, a, v) => { e.vx = e.sx = Math.cos(a) * v; e.vy = e.sy = Math.sin(a) * v }
function wander(B, e, v, want) { let best = null, bs = -1e9; for (let i = 0; i < 8; i++) { const a = i * TAU / 8, d = v * 0.42, x = clamp(e.x + Math.cos(a) * d, e.r, W - e.r), y = clamp(e.y + Math.sin(a) * d, e.r, H - e.r); if (B.pockets.some((p) => { const t = clamp(((p.x - e.x) * (x - e.x) + (p.y - e.y) * (y - e.y)) / (hyp(x - e.x, y - e.y) ** 2 || 1), 0, 1.3); return hyp(p.x - e.x - (x - e.x) * t, p.y - e.y - (y - e.y) * t) < p.r + 3 }) || !clear(B, e.x, e.y, x, y, e.id)) continue; const s = want(x, y); if (s > bs) { bs = s; best = a } } if (best != null) roll(e, best, v) }
function takeTurn(B, e) {
  const me = B.me; { const F = FOES[e.foe]; if (e.frost && F.el !== 'frost') { e.frost = 0; say(B, 'deny', e, { s: 'frozen' }); return }
    let act = F.act; if (act === 'house') { if (e.mode === 1) return; if (e.mode === 2) { for (let i = 0, n = foes(B).length < 3 ? 2 : foes(B).length < 5 ? 1 : 0; i < n; i++) { const t = ['imp', 'bully', 'ember', 'coil'][(rng(B) * 4) | 0], [x, y] = free(B, 5.5, 14, 90), f = foe(B, t, x, y); f.fresh = true; B.balls.push(f); say(B, 'born', f) } return } act = 'hunt' }
    if (act === 'hunt') { if (!e.solid) return; act = 'roll' }
    if (act === 'roll') { const p = think(B, e); if (!p) { say(B, 'deny', e, { s: 'waits' }); return } e.a = p.a; roll(e, p.a, p.v); e.go = e.gone2 = true; say(B, 'go', e) }
    else if (act === 'spit') { const a = sight(B, e), v = 165; if (a == null) { say(B, 'deny', e, { s: 'no shot' }); wander(B, e, 62, (x, y) => (clear(B, x, y, me.x, me.y, e.id) ? 50 : 0) + hyp(x - me.x, y - me.y) * 0.1); return } const s = ball({ shot: true, by: e.id, dmg: F.dmg, r: 1.9, m: 0.12, x: e.x + Math.cos(a) * (e.r + 2.3), y: e.y + Math.sin(a) * (e.r + 2.3), vx: Math.cos(a) * v, vy: Math.sin(a) * v, sx: Math.cos(a) * v, sy: Math.sin(a) * v }); s.z = heightAt(B, s.x, s.y) + s.r; B.balls.push(s); say(B, 'spit', e) }
    else if (act === 'hop') { const [tx, ty] = e.at, d = hyp(tx - e.x, ty - e.y), T = 0.75; e.vx = (tx - e.x) / T; e.vy = (ty - e.y) / T; if (d > 90) { e.vx *= 90 / d; e.vy *= 90 / d } e.sx = e.vx * 0.3; e.sy = e.vy * 0.3; e.vz = G * T / 2; e.air = true; e.z += 0.3; e.slam = F.dmg }
    else if (act === 'heal') { wander(B, e, 60, (x, y) => hyp(x - me.x, y - me.y)); const w = foes(B).filter((o) => o !== e && o.hp < o.max).sort((a, b) => (a.hp - a.max) - (b.hp - b.max))[0]; if (w) { w.hp = Math.min(w.max, w.hp + 2); say(B, 'heal', e, { x2: w.x, y2: w.y, z2: w.z }) } }
    else if (act === 'fuse') { e.count--; if (e.count <= 0) { e.gone = true; B.boom.push({ t: 0.35, x: e.x, y: e.y, R: 26, d: F.dmg, push: 160 }); say(B, 'die', e, { foe: 'fuse' }) } else { say(B, 'tick', e, { n: e.count }); wander(B, e, 58, (x, y) => -hyp(x - me.x, y - me.y)) } } }
  B.balls = B.balls.filter((b) => !b.gone)
}
// Moves the fight on by one step. Returns true when it is your turn again or it is over.
export function advance(B) {
  if (B.phase !== 'roll' && B.phase !== 'foes') return true
  while (B.phase === 'foes' && B.line?.length && B.line[0].t <= B.t) { const l = B.line.shift(), e = B.balls.find((b) => b.id === l.id); if (e && !e.drop && !e.gone && !B.over) takeTurn(B, e) }
  step(B)
  if ((awake(B) || (B.phase === 'foes' && B.line?.length && !B.over)) && B.t < 11) return false
  if (B.phase === 'roll') {
    for (const b of B.balls) if (b.mate === 'powder') b.live = false
    if (B.combo >= 6 && has(B, 'encore')) mend(B, 2); B.shots++; B.best = Math.max(B.best, B.combo)
    if (B.kind === 'trick') { B.tries--; if (B.over) return true; if (B.stars <= 0) B.over = 'won'; else if (B.tries <= 0) B.over = 'dud'; else startTurn(B); return true }
    if (!foes(B).length) { B.over = B.over || 'won'; return true } if (B.over) return true
    if (tricks(B).length >= 2 && B.extra < (has(B, 'hand') ? 2 : 1) && !B.me.spent) { again(B); return true }
    foesGo(B); return false
  }
  if (!B.over) startTurn(B); return true
}

// ---------- looking ahead ----------
// The honest line: your path to the first hit, then a short stretch of what follows.
export function foresee(B, ang, pow, sx, sy) {
  const C = clone(B); C.watch = true; C.quiet = false; shoot(C, ang, pow, sx, sy); const after = has(B, 'eye') ? 1.1 : 0.34, lines = new Map([[C.me.id, [[C.me.x, C.me.y, C.me.z]]]]); let hit = null, end = 99, n = 0
  while (n++ < 900 && C.t < end) { const me = C.me, was = C.ev.length; step(C)
    for (let i = was; i < C.ev.length && !hit; i++) { const e = C.ev[i]; if (e.k === 'clack') { hit = { x: me.x, y: me.y, z: me.z, ev: C.ev.slice(i, i + 4), d: C.dealt, deny: C.ev.slice(i).find((q) => q.k === 'deny') }; end = C.t + after } if ((e.k === 'pot' || e.k === 'off') && me.drop) { hit = { fall: true, x: me.x, y: me.y, z: me.z }; end = C.t } }
    if (n % 5 === 0) for (const b of C.balls) if ((b.vx || b.vy) && !b.drop) { let l = lines.get(b.id); if (!l) lines.set(b.id, l = []); l.push([b.x, b.y, b.z]) }
    if (!awake(C)) break }
  return { lines: [...lines].map(([id, p]) => ({ id, p, me: id === B.me.id })), hit, d: C.dealt, end: [C.me.x, C.me.y, C.me.z] }
}
// Where a monster will roll if nothing changes: its own path over this ground, alone.
export function intent(B, e) {
  const F = FOES[e.foe]; if (F.act !== 'roll' || (e.frost && F.el !== 'frost') || e.a == null) return null
  const C = { ...B, balls: [], posts: B.posts.map((p) => ({ ...p })), boom: [], ev: [], quiet: true, phase: 'x', t: 0 }, b = { ...e }, p = [[b.x, b.y, b.z]]; C.me = b; C.balls = [b]; b.vx = b.sx = Math.cos(b.a) * F.v; b.vy = b.sy = Math.sin(b.a) * F.v
  for (let i = 1; i < 700 && awake(C); i++) { step(C); if (i % 8 === 0) p.push([b.x, b.y, b.z]); if (b.drop) return { p, pot: true } } return { p }
}
// The whole round, for bots: your shot, then their answer.
export function round(B, shot, skill) {
  const C = clone(B); shoot(C, ...shot); let n = 0; while (!advance(C) && n++ < 6000) if (skill && C.phase === 'roll' && C.t >= skill.t) { useSkill(C, skill.x, skill.y); skill = null } return C
}
