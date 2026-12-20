import { $, fullCanvas, loop, store, Particles, Shake, sfx, buzz, offline, installButton, clamp, lerp, ease, tone, rng, dailySeed } from '../shared/core.js'

offline('../')
installButton($('#install'))
const save = store('parry')

// ============================================================================
// Timing. Every attack has an impact instant. A parry pressed within
// [-PERFECT_EARLY, +PERFECT_LATE] of it is perfect, within [-BLOCK_EARLY,
// +BLOCK_LATE] is a block. The hit is judged LATE after impact so a slightly
// late thumb still counts. The glint always shows GLINT seconds before impact:
// that, not the windup, is the cue to read.
// ============================================================================
const PERFECT_EARLY = 0.085, PERFECT_LATE = 0.05
const BLOCK_EARLY = 0.22, BLOCK_LATE = 0.07
const JUDGE = 0.075 // resolve hits this long after impact
const GLINT = 0.3
const PARRY_RECOVER = 0.24
const QUICK = { startup: 0.085, recover: 0.27 }
const HEAVY = { charge: 0.42, startup: 0.16, recover: 0.42 }
const DODGE = { iframes: 0.3, total: 0.42 }
const MIKIRI_EARLY = 0.26
const RUSH = 0.6 // whiffed parries inside this window spoil the next one
const DODGE_TIRED = 0.35 // a dodge this soon after the last one ends has fewer iframes

// Move kinds: n normal (parry) · s sweep (perilous: dodge) · t thrust (perilous:
// step IN for a Mikiri counter, or dodge) · f feint (hitch, then real swing) ·
// d delay (long hold before the glint)
const FOES = {
  ronin: { name: 'Ronin', color: '#c9c2b8', hp: 8, posture: 9, guard: 0.45, idle: [0.9, 1.5], stance: 'mid',
    moves: [[{ w: 0.6 }], [{ w: 0.55 }, { w: 0.45 }], [{ w: 0.75, k: 's' }], [{ w: 0.5 }, { w: 0.5, k: 'f' }]] },
  brute: { name: 'Oni Brute', color: '#c25a4a', hp: 12, posture: 13, guard: 0.25, idle: [1.1, 1.7], armor: true, big: 1.18, stance: 'high',
    moves: [[{ w: 0.9 }], [{ w: 1.0, k: 's' }], [{ w: 0.75 }, { w: 0.9, k: 's' }], [{ w: 0.8 }, { w: 0.6 }, { w: 1.1, k: 'd' }]] },
  duelist: { name: 'Duelist', color: '#7fb6d6', hp: 8, posture: 9, guard: 0.6, idle: [0.6, 1.1], stance: 'low',
    moves: [[{ w: 0.42 }, { w: 0.32 }, { w: 0.32 }], [{ w: 0.5, k: 'f' }], [{ w: 0.38 }, { w: 0.5, k: 'f' }, { w: 0.28 }], [{ w: 0.45 }, { w: 0.32 }, { w: 0.32 }, { w: 0.6, k: 't' }]] },
  spear: { name: 'Spear Monk', color: '#d6b25a', hp: 9, posture: 11, guard: 0.5, idle: [1.0, 1.4], reach: true, stance: 'spear',
    moves: [[{ w: 0.7, k: 't' }], [{ w: 0.62 }, { w: 0.62 }], [{ w: 0.85, k: 'f' }, { w: 0.6, k: 't' }], [{ w: 0.55 }, { w: 0.7, k: 's' }]] },
  twins: { name: 'Twin Fang', color: '#b47fd6', hp: 8, posture: 10, guard: 0.35, idle: [0.7, 1.2], dual: true, stance: 'low',
    moves: [[{ w: 0.36 }, { w: 0.22 }, { w: 0.22 }, { w: 0.22 }, { w: 0.24 }], [{ w: 0.3 }, { w: 0.3 }, { w: 0.55, k: 'f' }], [{ w: 0.5, k: 's' }, { w: 0.24 }, { w: 0.24 }]] },
  exec: { name: 'Masked Executioner', color: '#8a8a8a', hp: 12, posture: 14, guard: 0.4, idle: [1.2, 1.8], armor: true, big: 1.12, stance: 'high',
    moves: [[{ w: 1.25, k: 'd' }], [{ w: 0.7 }, { w: 1.3, k: 'd' }], [{ w: 0.9, k: 's' }, { w: 0.5 }], [{ w: 1.1, k: 'd' }, { w: 0.35 }, { w: 0.35 }]] },
  kunoichi: { name: 'Kunoichi', color: '#e07a9a', hp: 6, posture: 8, guard: 0.55, idle: [0.5, 0.9], stance: 'low',
    moves: [[{ w: 0.32 }, { w: 0.25 }], [{ w: 0.5, k: 't' }], [{ w: 0.3 }, { w: 0.42, k: 'f' }, { w: 0.5, k: 't' }], [{ w: 0.28 }, { w: 0.22 }, { w: 0.22 }, { w: 0.45, k: 's' }]] },
  saint: { name: 'The Sword Saint', color: '#f2efe6', hp: 10, posture: 15, guard: 0.6, idle: [0.6, 1.0], blows: 2, armor: true, boss: true, stance: 'mid',
    moves: [[{ w: 0.45 }, { w: 0.32 }, { w: 0.32 }, { w: 0.65, k: 's' }], [{ w: 0.7, k: 'f' }, { w: 0.28 }], [{ w: 0.6, k: 't' }, { w: 0.35 }]],
    phase2: [[{ w: 0.36 }, { w: 0.22 }, { w: 0.22 }, { w: 0.22 }, { w: 0.5, k: 'f' }, { w: 0.5, k: 't' }], [{ w: 1.1, k: 'd' }, { w: 0.3 }, { w: 0.3 }], [{ w: 0.55, k: 's' }, { w: 0.55, k: 's' }], [{ w: 0.4 }, { w: 0.6, k: 'f' }, { w: 0.25 }, { w: 0.25 }, { w: 0.6, k: 't' }]] },
}
const TECHS = [
  { id: 'eye', name: 'Hawk Eye', text: 'Perfect parry window 30% wider.', max: 2 },
  { id: 'riposte', name: 'Riposte', text: 'Perfect parries on the last hit of a combo cut for 1 HP.', max: 1 },
  { id: 'vital', name: 'Iron Body', text: '+2 max HP and heal 2.', max: 9 },
  { id: 'crush', name: 'Crushing Edge', text: 'Your strikes deal +50% posture damage.', max: 2 },
  { id: 'wind', name: 'Second Wind', text: 'Heal 2 after every duel.', max: 1 },
  { id: 'mikiri', name: 'Serpent Step', text: 'Mikiri counters also cut for 1 HP and break 50% more posture.', max: 1 },
  { id: 'flurry', name: 'Flurry', text: 'Quick strikes recover 30% faster.', max: 1 },
  { id: 'calm', name: 'Still Water', text: 'Your posture recovers twice as fast. Perfect parries lower it.', max: 1 },
  { id: 'deflect', name: 'Steel Wall', text: 'Blocks cost no HP, only posture.', max: 1 },
  { id: 'ichi', name: 'Ichimonji', text: 'After 3 perfect parries in a row your next strike is a guard-breaking heavy, instantly.', max: 1 },
  { id: 'iai', name: 'Iaijutsu', text: 'Heavy strikes charge 40% faster and deal +1 HP.', max: 1 },
  { id: 'lightning', name: 'Lightning Reversal', text: 'Perfect-parrying the last hit of a combo leaves them open twice as long.', max: 1 },
]

// ---------- state ----------
const events = {}
const ev = (k) => { events[k] = (events[k] || 0) + 1 }
let V
const parts = new Particles(), shake = new Shake()
let gt = 0 // game time (freezes in hitstop, scales with slow-mo)
let real = 0, lastWall = performance.now()
let hitstop = 0, zoomPunch = 0, slowmo = 1, slowT = 0, whiteFlash = 0, cine = 0, inkSlash = 0
let P = null, F = null, mode = 'title'
let calib = save.get('calib', 0) // ms the player's taps land late; subtracted from press times
const ctx = (V = fullCanvas($('#c'), () => {})).ctx
const trails = { p: [], f: [] }

function newRun(daily) {
  const seed = daily ? dailySeed(11) : (Math.random() * 2 ** 31) | 0
  P = { hp: 6, maxHp: 6, posture: 0, maxPosture: 10, floor: 0, t: {}, state: 'idle', st: 0, parryAt: -9, dodgeAt: -9, dodgeDir: 0, chain: 0, kills: 0, rand: rng(seed), daily, seed,
    presses: [], parryGrade: 2, log: [], totals: { perfect: 0, block: 0, hit: 0, mikiri: 0, deflected: 0 } }
  nextDuel()
}
function ladderFoe(floor) {
  if (floor === 10) return 'saint'
  const pool = floor <= 2 ? ['ronin', 'brute'] : floor <= 5 ? ['ronin', 'brute', 'duelist', 'spear', 'kunoichi'] : ['duelist', 'spear', 'twins', 'exec', 'kunoichi']
  return P.rand.pick(pool)
}
function nextDuel(choice) {
  P.floor++
  const id = choice || ladderFoe(P.floor)
  const d = FOES[id]
  const extra = Math.max(0, P.floor - 10)
  F = { id, d, hp: d.hp + Math.floor((P.floor - 1) / 4) + Math.floor(extra / 2), posture: 0, blows: d.blows || 1, phase: 1,
    state: 'idle', st: 1.0, seq: null, hit: 0, impactAt: 0, glintAt: 0, judged: true, hyper: false, hitsTaken: 0, guardStreak: 0, counter: false,
    speed: Math.min(1.3, 1 + (P.floor - 1) * 0.025 + extra * 0.02), x: 0 }
  F.maxHp = F.hp
  F.maxPosture = Math.round(d.posture * (1 + (P.floor - 1) * 0.06))
  P.state = 'idle'; P.posture = 0; P.chain = 0; P.idleSince = gt
  P.duel = { perfect: 0, block: 0, hit: 0, offsets: [] }
  trails.p.length = trails.f.length = 0
  mode = 'duel'
  banner(`${P.floor}. ${d.name}`, d.boss ? '#ffd34d' : '#fff')
  sfx.parry()
}
const rand = (r) => r[0] + P.rand.next() * (r[1] - r[0])
// precise time of an input: game time at last tick + wall time since then
function nowPrecise() { return gt + (hitstop > 0 ? 0 : (performance.now() - lastWall) / 1000 * slowmo) }

// ============================================================================
// input: right half = parry (on press) · left half = strike (tap) or heavy
// (hold, release) · swipe left = backstep · swipe right/up = step in (Mikiri)
// ============================================================================
const cv = $('#c')
const touches = new Map()
cv.addEventListener('pointerdown', (e) => {
  const t = { x: e.clientX, y: e.clientY, wall: performance.now(), side: e.clientX > V.w / 2 ? 'R' : 'L', swiped: false }
  touches.set(e.pointerId, t)
  if (mode !== 'duel') return
  if (t.side === 'R') parry()
  else beginCharge()
})
cv.addEventListener('pointermove', (e) => {
  const t = touches.get(e.pointerId); if (!t || t.swiped) return
  const dx = e.clientX - t.x, dy = e.clientY - t.y
  if (Math.hypot(dx, dy) > 34 && performance.now() - t.wall < 320) {
    t.swiped = true
    if (mode === 'duel') { if (P.state === 'charge') P.state = 'idle'; dodge(dx > 10 || dy < -24 ? 1 : -1) }
  }
})
const up = (e) => {
  const t = touches.get(e.pointerId); touches.delete(e.pointerId)
  if (!t || mode !== 'duel') return
  if (t.side === 'L' && !t.swiped) releaseCharge()
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up)
const keysDown = new Set()
window.addEventListener('keydown', (e) => {
  if (mode !== 'duel' || e.repeat) return
  const k = e.key.toLowerCase(); keysDown.add(k)
  if (k === 'j' || k === 'arrowright') parry()
  else if (k === 'k' || k === 'arrowleft') beginCharge()
  else if (k === ' ' || k === 'arrowdown') dodge(-1)
  else if (k === 'arrowup' || k === 'l') dodge(1)
})
window.addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); keysDown.delete(k); if (mode === 'duel' && (k === 'k' || k === 'arrowleft')) releaseCharge() })

const busy = () => P.state === 'strike' || P.state === 'heavy' || P.state === 'stagger' || P.state === 'recoil' || P.state === 'dodge'
function parry() {
  if (busy() && P.state !== 'strike') return
  if (P.state === 'parry' && gt - P.parryAt < PARRY_RECOVER) return // no mashing
  if (P.state === 'strike' && P.st > QUICK.startup) return
  // Deflecting on rhythm costs nothing. Every press that met no blade in the last
  // RUSH seconds makes this one worse: one whiff and it can only block, two and it
  // is a flinch that blocks nothing.
  const t = nowPrecise() - calib / 1000
  P.presses = P.presses.filter((x) => t - x.t < RUSH)
  const whiffs = P.presses.filter((x) => !x.used).length
  P.parryGrade = whiffs === 0 ? 2 : whiffs === 1 ? 1 : 0
  P.press = { t, used: false }; P.presses.push(P.press)
  P.state = 'parry'; P.st = 0; P.parryAt = t
  tone({ type: 'triangle', f: 760, d: 0.04, v: 0.04 })
}
function beginCharge() {
  if (busy() || P.state === 'charge') return
  P.state = 'charge'; P.st = 0; P.chargeFrom = gt
}
function releaseCharge() {
  if (P.state !== 'charge') return
  const held = gt - P.chargeFrom, need = HEAVY.charge * (P.t.iai ? 0.6 : 1)
  if (P.ichiReady || held >= need) { P.ichiReady = false; P.state = 'heavy'; P.st = 0; P.struck = false; sfx.dash() }
  else { P.state = 'strike'; P.st = 0; P.struck = false; sfx.swing() }
  P.idleSince = gt
}
function dodge(dir) {
  if (P.state === 'dodge' || P.state === 'stagger' || P.state === 'heavy') return
  const t = nowPrecise() - calib / 1000
  P.dodgeChain = t - (P.dodgeAt + DODGE.total) < DODGE_TIRED ? (P.dodgeChain || 0) + 1 : 0
  P.dodgeIF = DODGE.iframes * (P.dodgeChain === 0 ? 1 : P.dodgeChain === 1 ? 0.5 : 0)
  P.state = 'dodge'; P.st = 0; P.dodgeDir = dir; P.dodgeAt = t
  sfx.dash()
}

// ============================================================================
// foe
// ============================================================================
function moveset() { return F.phase === 2 && F.d.phase2 ? F.d.phase2 : F.d.moves }
function foeUpdate(dt) {
  const f = F
  f.st -= dt
  if (f.state === 'idle') {
    // a passive player gets pressured sooner
    if (gt - P.idleSince > 2.2) f.st -= dt
    if (f.st <= 0) startCombo(P.rand.pick(moveset()))
  } else if (f.state === 'windup') {
    if (!f.judged && gt >= f.impactAt + JUDGE) judge()
    else if (f.judged && f.st <= 0) {
      f.hit++
      if (f.hit < f.seq.length) startWindup()
      else if (f.counter) { f.state = 'idle'; f.st = 0.5 + P.rand.next() * 0.4; f.counter = false; f.hyper = false } // a punish leaves no opening
      else if (f.last === 'hit') { f.state = 'idle'; f.st = 0.35 + P.rand.next() * 0.3; f.hyper = false; f.lightning = false } // you ate the finisher: no opening
      else {
        // the opening is earned by how you met the last blow
        f.state = 'open'; f.st = (f.last === 'perfect' ? 0.75 : 0.5) * (f.lightning ? 2 : 1); f.lightning = false; f.hyper = false; f.hitsTaken = 0
        tone({ type: 'sine', f: 520, f2: 780, d: 0.08, v: 0.05 })
      }
    }
  } else if (f.state === 'open') {
    if (f.st <= 0) { f.state = 'idle'; f.st = rand(f.d.idle) / f.speed }
  } else if (f.state === 'stagger') {
    if (f.st <= 0) { f.state = f.resume || 'idle'; f.resume = null; if (f.state === 'idle') f.st = 0.35 + P.rand.next() * 0.3 }
  } else if (f.state === 'broken') {
    if (f.st <= 0) { f.state = 'idle'; f.posture = f.maxPosture * 0.6; f.st = 0.25; banner('RECOVERED', '#aaa') }
  }
  // posture recovers while guarding, slower when hurt (low HP foes cannot shrug it off)
  if (f.state === 'idle') f.posture = Math.max(0, f.posture - dt * 1.1 * (0.35 + 0.65 * f.hp / f.maxHp))
}
function startCombo(seq, counter = false) {
  F.seq = seq; F.hit = 0; F.hitsTaken = 0; F.guardStreak = 0; F.counter = counter
  startWindup()
}
function startWindup() {
  const f = F, h = f.seq[f.hit]
  f.state = 'windup'
  f.kind = h.k || 'n'
  let w = h.w / f.speed
  if (f.kind === 'f') w += 0.42
  if (f.kind === 'd') w += 0.35
  w = Math.max(w, 0.2)
  f.wStart = gt; f.windup = w; f.impactAt = gt + w; f.glintAt = gt + Math.max(0, w - GLINT); f.judged = false
  f.st = w + JUDGE + 0.1 // time until the next hit may start (after judging)
  f.cue = false
}
function cueSounds() {
  const f = F
  if (f.state === 'windup' && !f.cue && gt >= f.glintAt) {
    f.cue = true
    if (f.kind === 's' || f.kind === 't') { tone({ type: 'sawtooth', f: 180, f2: 120, d: 0.22, v: 0.12 }); tone({ type: 'square', f: 940, d: 0.07, v: 0.07, delay: 0.04 }) }
    else tone({ type: 'sine', f: 1700, f2: 2600, d: 0.09, v: 0.06 })
  }
}
// The swing has landed (JUDGE seconds ago): decide what happened.
function judge() {
  const f = F
  f.judged = true
  f.st = 0.16 + 0.06 // brief follow-through, then the next hit's windup
  const last = f.hit === f.seq.length - 1
  const perilous = f.kind === 's' || f.kind === 't'
  // dodge: iframes from the swipe
  const dd = f.impactAt - P.dodgeAt
  if (P.state === 'dodge' || (gt - P.dodgeAt) < DODGE.total + JUDGE) {
    const inFrames = dd >= -0.02 && dd <= (P.dodgeIF ?? DODGE.iframes)
    if (inFrames) {
      if (f.kind === 't' && P.dodgeDir === 1 && dd <= MIKIRI_EARLY) return mikiri()
      floatText('DODGE', '#8fd3ff', 0.42); f.last = 'dodge'
      return
    }
  }
  const pd = P.parryAt - f.impactAt
  const eye = 1 + 0.3 * (P.t.eye || 0)
  if (!perilous && P.parryGrade > 0 && pd >= -BLOCK_EARLY && pd <= BLOCK_LATE && gt - P.parryAt < 0.45) {
    P.duel.offsets.push(Math.round(pd * 1000))
    if (P.press) P.press.used = true
    if (P.parryGrade === 2 && pd >= -PERFECT_EARLY * eye && pd <= PERFECT_LATE * eye) { f.last = 'perfect'; return perfectParry(last, pd) }
    f.last = 'block'
    return block(pd, P.parryGrade < 2)
  }
  if (!perilous && P.parryGrade === 0 && pd >= -BLOCK_EARLY && pd <= BLOCK_LATE) floatText('FLUSTERED', '#ff9a5a', 0.44, 14)
  // it lands
  ev('landed'); f.last = 'hit'
  P.chain = 0
  P.duel.hit++; P.totals.hit++
  hurt(perilous || f.counter ? 2 : 1, perilous ? 'PERILOUS' : f.counter ? 'PUNISHED' : null)
  if (P.state !== 'dodge') { P.state = 'stagger'; P.st = 0 }
}
function perfectParry(last, pd) {
  const f = F
  P.duel.perfect++; P.totals.perfect++; P.chain++
  f.posture += (2.2 + P.floor * 0.12) * (f.counter ? 1.5 : 1) * (last ? 1.4 : 1)
  if (P.t.calm) P.posture = Math.max(0, P.posture - 1.5)
  clash(true, pd)
  if (last && P.t.riposte) damageFoe(1, true)
  if (last && P.t.lightning) f.lightning = true
  if (P.t.ichi && P.chain >= 3 && !P.ichiReady) { P.ichiReady = true; floatText('ICHIMONJI READY', '#ff7a5a', 0.3, 15) }
  checkBreak()
}
function block(pd, rushed) {
  P.duel.block++; P.totals.block++; P.chain = 0
  clash(false, pd, rushed)
  P.posture += 2.5
  F.posture += 0.6
  if (!P.t.deflect && P.posture > P.maxPosture * 0.5) hurt(0.5)
  if (P.posture >= P.maxPosture) { P.posture = 0; hurt(1, 'GUARD BROKEN'); P.state = 'stagger'; P.st = -0.4 }
}
function mikiri() {
  const f = F
  P.totals.mikiri++; P.chain++
  f.posture += f.maxPosture * 0.3 * (P.t.mikiri ? 1.5 : 1)
  if (P.t.mikiri) damageFoe(1, true)
  floatText('MIKIRI', '#ffd34d', 0.4, 26)
  sfx.parry(); sfx.block(); buzz(40); hitstop = 0.1; zoomPunch = 1.2; shake.add(7); whiteFlash = 0.5
  f.state = 'stagger'; f.st = 0.9; f.resume = 'open'; f.hyper = false
  checkBreak()
}
function clash(perfect, pd, rushed) {
  const x = V.w * 0.5, y = groundY() - 100 * scale()
  const ms = Math.round(pd * 1000)
  if (perfect) {
    parts.burst(x, y, 30, { color: ['#fff', '#ffe28a', '#ffb43d'], speed: 460, life: 0.5, size: 3.5, grav: 700, angle: -Math.PI / 2, spread: Math.PI * 1.6 })
    parts.ring(x, y, { color: '#ffe28a', size: 80, width: 5, life: 0.28 })
    // layered clang
    tone({ type: 'square', f: 1850 + Math.random() * 200, f2: 900, d: 0.16, v: 0.16 }); tone({ type: 'triangle', f: 2500 + Math.random() * 300, d: 0.35, v: 0.12 }); tone({ noise: true, f: 7000, d: 0.07, v: 0.2, filter: 'highpass' })
    buzz(25); hitstop = 0.085; zoomPunch = 1; shake.add(5); whiteFlash = 0.35
    floatText(P.chain >= 2 ? `PARRY ×${P.chain}` : 'PARRY', '#ffe28a', 0.5, 20)
  } else {
    parts.burst(x, y, 10, { color: ['#bbb', '#888'], speed: 220, life: 0.25, size: 2.5, grav: 600 })
    sfx.block(); shake.add(3)
    floatText(rushed ? 'rushed · block only' : ms < 0 ? `early ${-ms}ms` : `late ${ms}ms`, rushed ? '#ff9a5a' : '#aaa', 0.5, 13)
  }
}
function checkBreak() {
  if (F.posture >= F.maxPosture && F.state !== 'broken') {
    F.posture = F.maxPosture
    ev('broken'); F.state = 'broken'; F.st = 1.6; F.hyper = false
    banner('POSTURE BROKEN', '#ffd34d')
    slowmo = 0.35; slowT = 0.45
    sfx.boom(); buzz(60); shake.add(10)
    return true
  }
  return false
}
function damageFoe(n, quiet) {
  F.hp -= n
  const x = V.w * 0.62, y = groundY() - 95 * scale()
  parts.burst(x, y, quiet ? 8 : 16, { color: ['#d6283a', '#ff6b7a', '#fff'], speed: 280, life: 0.55, grav: 600, size: 3, angle: 0, spread: 1.6 })
  if (F.hp <= 0) {
    if (F.blows > 1) { F.blows--; F.hp = F.maxHp; F.posture = 0; F.phase = 2; F.speed *= 1.1; F.state = 'stagger'; F.st = 1.4; F.resume = 'idle'; banner('IT RISES AGAIN', '#ff4d6d'); sfx.lose() }
    else { F.hp = 0; win() }
  }
}
function hurt(n, label) {
  P.hp -= n
  shake.add(n >= 1 ? 12 : 4); sfx.hurt(); buzz(n >= 1 ? 90 : 30)
  parts.burst(V.w * 0.38, groundY() - 95 * scale(), n >= 1 ? 18 : 6, { color: ['#d6283a', '#fff'], speed: 260, life: 0.45, grav: 600, angle: Math.PI, spread: 1.6 })
  redFlash = n >= 1 ? 1 : 0.4
  if (label) floatText(label, '#ff4d6d', 0.36, 16)
  if (P.hp <= 0) { P.hp = 0; lose() }
}
let redFlash = 0

// ============================================================================
// player strikes. A foe takes at most two clean cuts per opening; the third is
// deflected. Interrupting a windup works once per combo (then hyper-armour),
// and armoured foes cannot be interrupted at all. Strikes into a guard build
// toward a deflect + counter-attack.
// ============================================================================
function playerUpdate(dt) {
  P.st += dt
  if (P.state === 'strike' || P.state === 'heavy') {
    const heavy = P.state === 'heavy'
    const cfg = heavy ? HEAVY : QUICK
    if (!P.struck && P.st >= cfg.startup) { P.struck = true; resolveStrike(heavy) }
    const rec = heavy ? HEAVY.recover : QUICK.recover * (P.t.flurry ? 0.7 : 1)
    if (P.st >= rec) P.state = 'idle'
  } else if (P.state === 'parry') { if (P.st >= PARRY_RECOVER) P.state = 'idle' }
  else if (P.state === 'dodge') { if (P.st >= DODGE.total) P.state = 'idle' }
  else if (P.state === 'stagger') { if (P.st >= 0.42) P.state = 'idle' }
  else if (P.state === 'recoil') { if (P.st >= 0.36) P.state = 'idle' }
  else if (P.state === 'charge') { const need = HEAVY.charge * (P.t.iai ? 0.6 : 1); if (P.st >= need && !P.chargedFx) { P.chargedFx = true; tone({ type: 'sine', f: 600, f2: 1200, d: 0.12, v: 0.08 }); parts.ring(V.w * 0.36, groundY() - 95 * scale(), { color: '#ff7a5a', size: 40, life: 0.25 }) } }
  if (P.state !== 'charge') P.chargedFx = false
  if (P.state === 'idle' || P.state === 'charge') P.posture = Math.max(0, P.posture - dt * (P.t.calm ? 2.2 : 1.1))
}
function resolveStrike(heavy) {
  const f = F, pmul = (P.t.crush ? 1 + 0.5 * P.t.crush : 1) * (heavy ? 2.4 : 1)
  const hpDmg = heavy ? 1 + (P.t.iai ? 1 : 0) : 1
  if (f.state === 'broken') return deathblow()
  if (f.state === 'windup' && !f.judged) {
    const prog = (gt - f.wStart) / f.windup
    if (!f.d.armor && !f.hyper && prog < 0.45) {
      ev('interrupt')
      // a flinch, not an opening: a little posture, and they answer at once
      f.posture += 0.6 * pmul
      floatText('INTERRUPT', '#8fd3ff', 0.4, 15); clashSmall(); sfx.block(); shake.add(3)
      if (checkBreak()) return
      startCombo([{ w: 0.5 }], true); f.hyper = true
      return
    }
    // trading into a committed swing does nothing, and you are mid-swing when it lands
    ev('traded'); clashSmall(); floatText(f.d.armor ? 'ARMOR' : 'TOO LATE', '#aaa', 0.4, 13)
    return false
  }
  if (f.state === 'open' || f.state === 'stagger') {
    if (f.hitsTaken >= 2 && !heavy) return deflectPlayer()
    f.hitsTaken++; ev('cut-' + f.state)
    damageFoe(hpDmg); f.posture += 1.4 * pmul
    if (f.state === 'stagger' && f.st < 0.15) f.st = 0.15
    cut(heavy)
    return checkBreak()
  }
  if (f.state === 'idle') {
    // a raised guard: posture only. Heavies break it; a third quick cut is deflected.
    if (heavy) {
      ev('guardbreak'); f.posture += 1.6 * pmul; f.guardStreak = 0; cut(true, true)
      f.state = 'stagger'; f.st = 0.45; f.resume = 'open'; f.hitsTaken = 0
      return checkBreak()
    }
    if (f.guardStreak >= 2) return deflectPlayer()
    ev('guarded'); f.guardStreak++; f.posture += 0.35 * pmul; clashSmall(); sfx.block(); floatText('guarded', '#aaa', 0.4, 12)
    f.st = Math.min(f.st, 0.45 + P.rand.next() * 0.3)
    checkBreak()
  }
}
function deflectPlayer() {
  ev('deflect')
  // they catch your blade and answer immediately
  P.totals.deflected++
  P.state = 'recoil'; P.st = 0; P.posture += 2.5; P.chain = 0
  F.posture = Math.max(0, F.posture - 1.5)
  clashSmall(); sfx.parry(); shake.add(4)
  floatText('DEFLECTED', '#ff9a5a', 0.38, 16)
  const fast = [{ w: 0.42 }]
  if (P.floor >= 4 && P.rand.next() < 0.4) fast.push({ w: 0.3 })
  F.hyper = true
  startCombo(fast, true)
  if (P.posture >= P.maxPosture) { P.posture = 0; hurt(1, 'GUARD BROKEN') }
}
function deathblow() {
  ev('deathblow')
  const f = F
  inkSlash = 1; cine = 1
  hitstop = 0.2; zoomPunch = 1.6; shake.add(16); whiteFlash = 0.7
  slowmo = 0.25; slowT = 0.7
  sfx.kill(); sfx.boom(); buzz(140)
  floatText('DEATHBLOW', '#ff3355', 0.3, 30)
  parts.burst(V.w * 0.62, groundY() - 95 * scale(), 46, { color: ['#d6283a', '#ff6b7a', '#2a0006'], speed: 420, life: 0.9, grav: 700, size: 4, angle: -0.3, spread: 1.4 })
  if (f.blows > 1) { f.blows--; f.hp = f.maxHp; f.posture = 0; f.phase = 2; f.speed *= 1.1; f.state = 'stagger'; f.st = 1.6; f.resume = 'idle'; f.hyper = false; setTimeout(() => { banner('IT RISES AGAIN', '#ff4d6d'); sfx.lose() }, 500) }
  else { f.hp = 0; win() }
}
function cut(heavy, guardBreak) {
  slashFx = heavy ? 1 : 0.65
  sfx.hit(); shake.add(heavy ? 7 : 4); hitstop = Math.max(hitstop, heavy ? 0.07 : 0.035)
  if (guardBreak) floatText('GUARD BREAK', '#ff7a5a', 0.38, 16)
}
let slashFx = 0
function clashSmall() { parts.burst(V.w * 0.55, groundY() - 100 * scale(), 9, { color: ['#fff', '#ccc'], speed: 240, life: 0.25, grav: 600, size: 2.5 }) }
function floatText(s, color, yf, size = 18) { parts.text(V.w / 2, V.h * yf, s, { color, size, life: 0.75, vy: -40 }) }

// ---------- flow ----------
function win() {
  mode = 'won'
  P.kills++
  if (P.t.wind) P.hp = Math.min(P.maxHp, P.hp + 2)
  if (!P.daily) save.set('best', Math.max(save.get('best', 0), P.floor))
  else save.set('daily-' + P.seed, Math.max(save.get('daily-' + P.seed, 0), P.floor))
  setTimeout(() => {
    if (P.floor === 10) { save.set('wins', save.get('wins', 0) + 1); sfx.win(); $('#win').hidden = false; return }
    showTechs()
  }, 1400)
}
function lose() {
  mode = 'lost'
  sfx.lose()
  if (!P.daily) save.set('best', Math.max(save.get('best', 0), P.floor - 1))
  setTimeout(() => {
    const T = P.totals
    $('#over-text').textContent = `Fell to ${F.d.name} on duel ${P.floor}.`
    $('#over-stats').innerHTML = statsLine(T.perfect, T.block, T.hit) + `<br>Mikiri ${T.mikiri} · deflected ${T.deflected}×`
    $('#over-best').textContent = `Best: duel ${save.get('best', 0)}`
    $('#over').hidden = false
  }, 1000)
}
function statsLine(perfect, blockN, hit, offsets) {
  let s = `<b style="color:#ffe28a">${perfect} perfect</b> · ${blockN} blocked · <span style="color:#ff6b7a">${hit} hits taken</span>`
  if (offsets && offsets.length) {
    const avg = Math.round(offsets.reduce((a, b) => a + b, 0) / offsets.length)
    s += `<br>Your parries land ${Math.abs(avg)}ms ${avg < 0 ? 'early' : 'late'} on average`
    s += `<div class="timeline">${offsets.map((o) => `<i style="left:${50 + clamp(o, -220, 80) / 3}%;background:${o >= -PERFECT_EARLY * 1000 && o <= PERFECT_LATE * 1000 ? '#ffe28a' : '#888'}"></i>`).join('')}<span class="zero"></span></div>`
  }
  return s
}
function showTechs() {
  const opts = P.rand.shuffle(TECHS.filter((t) => (P.t[t.id] || 0) < t.max)).slice(0, 3)
  const box = $('#tech-choices'); box.innerHTML = ''
  for (const t of opts) {
    const b = document.createElement('button'); b.className = 'choice'
    b.innerHTML = `<b>${t.name}${P.t[t.id] ? ' II' : ''}</b>${t.text}`
    b.onclick = () => {
      P.t[t.id] = (P.t[t.id] || 0) + 1
      if (t.id === 'vital') { P.maxHp += 2; P.hp += 2 }
      sfx.pickup(); $('#tech').hidden = true; showPath()
    }
    box.appendChild(b)
  }
  $('#tech-hp').textContent = `HP ${P.hp}/${P.maxHp}`
  $('#tech-stats').innerHTML = statsLine(P.duel.perfect, P.duel.block, P.duel.hit, P.duel.offsets)
  $('#tech').hidden = false
}
function showPath() {
  if (P.floor + 1 === 10) { nextDuel('saint'); return }
  const a = ladderFoe(P.floor + 1); let b = ladderFoe(P.floor + 1); let tries = 0
  while (b === a && tries++ < 10) b = ladderFoe(P.floor + 1)
  const box = $('#path-choices'); box.innerHTML = ''
  const opts = [{ id: a, bonus: null }, { id: b, bonus: 'heal' }]
  if (a === b) opts.pop()
  const tell = (d) => {
    const ks = new Set(d.moves.flat().map((h) => h.k).filter(Boolean))
    return [d.armor && 'cannot be interrupted', ks.has('t') && 'thrusts', ks.has('s') && 'sweeps', ks.has('f') && 'feints', ks.has('d') && 'delays'].filter(Boolean).join(', ')
  }
  for (const o of opts) {
    const d = FOES[o.id]
    const el = document.createElement('button'); el.className = 'choice'
    el.innerHTML = `<b style="color:${d.color}">${d.name}</b>${o.bonus ? 'The longer road: heal 2 first. ' : 'The direct road. '}<i>${tell(d)}</i>`
    el.onclick = () => { if (o.bonus) P.hp = Math.min(P.maxHp, P.hp + 2); $('#path').hidden = true; nextDuel(o.id) }
    box.appendChild(el)
  }
  $('#path').hidden = false
}
let bannerMsg = null
function banner(s, color) { bannerMsg = { s, color, t: real } }

// ---------- update ----------
loop((dtR) => {
  real += dtR; lastWall = performance.now()
  parts.update(dtR); shake.update(dtR)
  zoomPunch = Math.max(0, zoomPunch - dtR * 4); slashFx = Math.max(0, slashFx - dtR * 3.5); redFlash = Math.max(0, redFlash - dtR * 3)
  whiteFlash = Math.max(0, whiteFlash - dtR * 6); inkSlash = Math.max(0, inkSlash - dtR * 0.9); cine = Math.max(0, cine - dtR * 0.8)
  if (hitstop > 0) { hitstop -= dtR; return }
  if (slowT > 0) { slowT -= dtR; if (slowT <= 0) slowmo = 1 }
  const dt = dtR * slowmo
  gt += dt
  if (mode === 'duel') { playerUpdate(dt); if (mode === 'duel') { foeUpdate(dt); cueSounds() } }
  else if (P) { P.st += dt }
  if (F && mode === 'won') F.deadT = (F.deadT || 0) + dt
}, render)

// ============================================================================
// render
// ============================================================================
const groundY = () => V.h * 0.66
const scale = () => clamp(Math.min(V.w / 330, V.h / 560), 0.7, 2.4)
const SKY = [
  ['#2a3a6a', '#e98a4a', '#f6c77a'], // afternoon
  ['#1b1030', '#d9603b', '#f2b25c'], // sunset
  ['#120a24', '#7a2a4a', '#c0584a'], // dusk
  ['#05060f', '#1a1f3a', '#3a3f6a'], // night (the Saint)
]
function skyFor() { if (!P) return SKY[1]; if (F && F.d.boss) return SKY[3]; return SKY[clamp(Math.floor((P.floor - 1) / 3), 0, 2)] }
function render() {
  const c = ctx, w = V.w, h = V.h, gy = groundY(), sc = scale()
  c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0)
  const [s0, s1, s2] = skyFor()
  const danger = F && F.state === 'windup' && (F.kind === 's' || F.kind === 't') && gt >= F.glintAt
  const g = c.createLinearGradient(0, 0, 0, gy)
  g.addColorStop(0, s0); g.addColorStop(0.75, danger ? '#7a1f2a' : s1); g.addColorStop(1, s2)
  c.fillStyle = g; c.fillRect(0, 0, w, h)
  // sun / moon
  const night = F && F.d.boss
  c.fillStyle = night ? 'rgba(235,235,255,.9)' : 'rgba(255,232,180,.9)'
  c.beginPath(); c.arc(w * 0.5, night ? gy * 0.35 : gy - 8, Math.min(w, h) * (night ? 0.08 : 0.17), 0, Math.PI * 2); c.fill()
  // clouds
  c.fillStyle = 'rgba(255,255,255,.06)'
  for (let i = 0; i < 5; i++) { const x = ((i * 211 + real * (6 + i * 2)) % (w + 300)) - 150, y = gy * (0.15 + i * 0.12); c.beginPath(); c.ellipse(x, y, 120, 10, 0, 0, 7); c.fill() }
  // mountain layers
  for (const [col, amp, off, base] of [['rgba(60,30,50,.55)', 70, 0.008, 50], ['rgba(40,18,30,.8)', 40, 0.017, 18]]) {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, gy)
    for (let x = 0; x <= w + 20; x += 20) c.lineTo(x, gy - base - Math.abs(Math.sin(x * off + base)) * amp - Math.sin(x * off * 4) * 6)
    c.lineTo(w, gy); c.fill()
  }
  c.save()
  const z = 1 + zoomPunch * 0.06
  c.translate(w / 2 + shake.x, gy + shake.y); c.scale(z, z); c.translate(-w / 2, -gy)
  c.fillStyle = '#100809'; c.fillRect(-60, gy, w + 120, h)
  c.fillStyle = 'rgba(255,200,150,.05)'; c.fillRect(-60, gy, w + 120, 3)
  // petals / snow
  for (let i = 0; i < 22; i++) { const px = ((i * 97 + real * (26 + i * 3)) % (w + 40)) - 20, py = ((i * 53 + real * (18 + i)) % gy); c.fillStyle = night ? 'rgba(220,230,255,.6)' : 'rgba(255,170,190,.55)'; c.beginPath(); c.ellipse(px, py, 3, 1.5, real + i, 0, 7); c.fill() }
  if (P && F) {
    const pp = playerPose(), fp = foePose()
    drawTrail(c, trails.p, '255,240,220')
    drawTrail(c, trails.f, F.kind === 's' || F.kind === 't' ? '255,60,70' : '230,230,240')
    drawFighter(c, pp, w * 0.36, 1, null, trails.p)
    drawFighter(c, fp, w * 0.64, -1, F, trails.f)
    if (slashFx > 0) {
      c.strokeStyle = `rgba(255,255,255,${slashFx})`; c.lineWidth = (3 + slashFx * 8) * sc; c.lineCap = 'round'
      c.beginPath(); c.arc(w * 0.58, gy - 95 * sc, 64 * sc, -1.3, 1.0); c.stroke()
    }
  }
  parts.draw(c)
  c.restore()
  if (inkSlash > 0) {
    const k = ease.outCubic(clamp((1 - inkSlash) * 4, 0, 1))
    c.strokeStyle = `rgba(160,0,20,${Math.min(1, inkSlash * 1.5)})`; c.lineWidth = 14 * sc * inkSlash; c.lineCap = 'round'
    c.beginPath(); c.moveTo(w * 0.05, gy - 200 * sc); c.lineTo(w * 0.05 + (w * 0.9) * k, gy - 200 * sc + 160 * sc * k); c.stroke()
  }
  if (cine > 0) { const bh = 50 * Math.min(1, cine * 2); c.fillStyle = '#000'; c.fillRect(0, 0, w, bh); c.fillRect(0, h - bh, w, bh) }
  if (whiteFlash > 0) { c.fillStyle = `rgba(255,250,235,${whiteFlash * 0.45})`; c.fillRect(0, 0, w, h) }
  if (redFlash > 0) { c.fillStyle = `rgba(200,0,30,${redFlash * 0.28})`; c.fillRect(0, 0, w, h) }
  if (P && F) drawHud(c)
}
function drawTrail(c, pts, rgb) {
  if (pts.length < 2) return
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], age = real - b.t
    if (age > 0.12) continue
    const al = (1 - age / 0.12) * 0.55
    c.fillStyle = `rgba(${rgb},${al})`
    c.beginPath(); c.moveTo(a.hx, a.hy); c.lineTo(a.tx, a.ty); c.lineTo(b.tx, b.ty); c.lineTo(b.hx, b.hy); c.closePath(); c.fill()
  }
  while (pts.length && real - pts[0].t > 0.15) pts.shift()
}
function playerPose() {
  const s = P.state, t = P.st
  if (mode === 'lost') return { arm: 0.8, lean: 0.6, x: 0, crouch: 0.6, dead: true }
  if (s === 'parry') { const k = clamp(t / 0.05, 0, 1); return { arm: lerp(-0.4, -1.4, ease.outCubic(k)), lean: -0.06, x: 0, crouch: 0.06 } }
  if (s === 'charge') { const need = HEAVY.charge * (P.t.iai ? 0.6 : 1), k = clamp(t / need, 0, 1); return { arm: lerp(-0.5, 2.6, ease.outCubic(k)), lean: -0.12 * k, x: -6 * k, crouch: 0.25 * k, glow: k >= 1 } }
  if (s === 'strike' || s === 'heavy') {
    const su = s === 'heavy' ? HEAVY.startup : QUICK.startup
    if (t < su) { const k = t / su; return { arm: lerp(s === 'heavy' ? 2.6 : -0.6, -2.5, ease.inOut(k)), lean: -0.05, x: 0, crouch: 0.1 } }
    const k = clamp((t - su) / 0.07, 0, 1); return { arm: lerp(-2.5, 0.75, ease.outCubic(k)), lean: 0.2 * k, x: (s === 'heavy' ? 40 : 28) * ease.outCubic(k), crouch: 0.12, swing: true }
  }
  if (s === 'dodge') { const k = Math.sin(clamp(t / DODGE.total, 0, 1) * Math.PI); return { arm: -0.5, lean: P.dodgeDir > 0 ? 0.3 : -0.25, x: (P.dodgeDir > 0 ? 34 : -64) * k, crouch: 0.3 * k, ghost: t < DODGE.iframes } }
  if (s === 'stagger') return { arm: 0.35, lean: -0.32, x: -14, crouch: 0.12 }
  if (s === 'recoil') return { arm: -2.2, lean: -0.3, x: -10, crouch: 0.05 }
  return { arm: -0.4 + Math.sin(real * 2) * 0.04, lean: 0, x: 0, crouch: Math.sin(real * 2) * 0.02 }
}
function foePose() {
  const f = F, s = f.state
  if (mode === 'won') { const k = clamp((f.deadT || 0) / 0.6, 0, 1); return { arm: 1, lean: 0.2 + 0.9 * ease.out(k), x: 0, crouch: 0.3 + 0.5 * k, dead: k >= 1 } }
  const st = f.d.stance
  const ready = st === 'high' ? -1.1 : st === 'low' ? 0.2 : st === 'spear' ? -0.05 : -0.45
  if (s === 'windup') {
    if (f.judged) { const k = clamp((gt - f.impactAt) / 0.12, 0, 1); return { arm: lerp(-2.5, 0.75, ease.outCubic(k)), lean: 0.22, x: 30 * ease.out(k), crouch: 0.1, swing: true } }
    const total = f.windup, el = gt - f.wStart, glint = gt >= f.glintAt
    const toImpact = f.impactAt - gt
    if (f.kind === 't') { // thrust: draw back, then spring forward at impact
      const k = clamp(el / Math.max(0.15, total - 0.08), 0, 1)
      const lunge = toImpact < 0.08 ? ease.outCubic(1 - toImpact / 0.08) : 0
      return { arm: lerp(ready, -0.15, k), lean: lerp(-0.15, 0.25, lunge), x: lerp(-14 * k, 60, lunge), crouch: 0.2 * k, glint: glint ? 'red' : null, thrust: true }
    }
    const top = f.kind === 's' ? -3.0 : -2.5
    let raise = ease.outCubic(clamp(el / Math.min(0.35, total * 0.6), 0, 1))
    let hitch = 0
    if (f.kind === 'f') { // feint: up, half-swing, back up
      const fk = clamp((el - 0.25) / 0.3, 0, 1)
      if (el > 0.25 && el < 0.55) hitch = Math.sin(fk * Math.PI) * 1.4
    }
    if (f.kind === 'd') hitch = Math.sin(el * 3) * 0.08
    const strikeIn = toImpact < 0.06 ? ease.inOut(1 - toImpact / 0.06) : 0
    return { arm: lerp(ready, top, raise) + hitch + strikeIn * 1.2, lean: -0.1 * raise + strikeIn * 0.2, x: strikeIn * 18, crouch: (f.kind === 's' ? 0.3 : 0.1) * raise, glint: glint ? (f.kind === 's' ? 'red' : 'white') : null, sweep: f.kind === 's' }
  }
  if (s === 'open') return { arm: 0.7, lean: 0.14, x: 12, crouch: 0.16, open: true }
  if (s === 'stagger') return { arm: 0.5, lean: -0.38, x: -16, crouch: 0.16 }
  if (s === 'broken') return { arm: 0.95, lean: 0.4, x: -6, crouch: 0.5, broken: true }
  return { arm: ready + Math.sin(real * 2.2 + 1) * 0.04, lean: 0, x: 0, crouch: Math.sin(real * 2.2) * 0.02 }
}
function drawFighter(c, pose, x0, dir, foe, trail) {
  const gy = groundY(), sc = scale() * (foe && foe.d.big ? foe.d.big : 1)
  const x = x0 + pose.x * dir * scale()
  const col = '#0b0507'
  c.save(); c.translate(x, gy); c.scale(dir * sc, sc)
  if (pose.ghost) c.globalAlpha = 0.45
  const cr = pose.crouch * 30
  c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(0, 2, 36, 6, 0, 0, 7); c.fill()
  if (pose.dead) { c.rotate(0.25); c.translate(-6, 14) }
  c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'
  c.lineWidth = 9
  c.beginPath(); c.moveTo(-15, 0); c.lineTo(-6, -40 + cr); c.lineTo(11, 0); c.stroke()
  c.save(); c.translate(0, -40 + cr); c.rotate(pose.lean)
  // scarf / sash, trailing in the wind
  c.strokeStyle = foe ? foe.d.color : '#c8283a'; c.lineWidth = 4
  c.beginPath(); c.moveTo(-6, -50)
  for (let i = 1; i <= 5; i++) c.lineTo(-6 - i * 7, -50 + Math.sin(real * 6 + i * 0.9) * 3 + i * 1.5)
  c.stroke()
  c.fillStyle = col
  c.beginPath(); c.moveTo(-14, 0); c.lineTo(-10, -48); c.lineTo(12, -48); c.lineTo(14, 0); c.closePath(); c.fill()
  c.beginPath(); c.moveTo(-16, 0); c.lineTo(-24, 26 - cr * 0.6); c.lineTo(24, 26 - cr * 0.6); c.lineTo(16, 0); c.fill()
  c.beginPath(); c.arc(2, -60, 10, 0, 7); c.fill()
  if (foe) {
    c.fillStyle = foe.d.color
    if (foe.id === 'exec') { c.fillRect(-6, -68, 16, 14); c.fillStyle = '#300'; c.fillRect(3, -63, 4, 3) }
    else if (foe.id === 'brute') { c.beginPath(); c.moveTo(-4, -68); c.lineTo(-10, -82); c.lineTo(2, -70); c.moveTo(6, -68); c.lineTo(14, -82); c.lineTo(10, -68); c.fill() }
    else { c.beginPath(); c.moveTo(-22, -64); c.lineTo(2, -80); c.lineTo(26, -64); c.closePath(); c.fill() }
    if (foe.phase === 2) { c.strokeStyle = `rgba(255,60,80,${0.5 + 0.3 * Math.sin(real * 8)})`; c.lineWidth = 2; c.beginPath(); c.arc(2, -60, 15 + Math.sin(real * 8) * 2, 0, 7); c.stroke() }
    c.fillStyle = col
  } else { c.fillStyle = '#e8d9b0'; c.fillRect(-9, -66, 22, 3); c.fillStyle = col }
  const drawArm = (angleOff, len) => {
    c.save(); c.translate(6, -42); c.rotate(pose.arm + angleOff)
    c.strokeStyle = col; c.lineWidth = 7; c.beginPath(); c.moveTo(0, 0); c.lineTo(24, 0); c.stroke()
    const glint = pose.glint
    c.strokeStyle = glint === 'red' ? '#ff2a3a' : pose.glow ? '#ffb08a' : '#d8d8e0'; c.lineWidth = 3.5
    c.beginPath(); c.moveTo(22, 0); c.lineTo(22 + len, -4); c.stroke()
    c.strokeStyle = '#ffd34d'; c.lineWidth = 6; c.beginPath(); c.moveTo(20, -5); c.lineTo(20, 5); c.stroke()
    // record blade for trails (world space)
    const m = c.getTransform(), inv = 1 / V.dpr
    const hx = (m.a * 22 + m.c * 0 + m.e) * inv, hy = (m.b * 22 + m.d * 0 + m.f) * inv
    const tx = (m.a * (22 + len) + m.c * -4 + m.e) * inv, ty = (m.b * (22 + len) + m.d * -4 + m.f) * inv
    if (angleOff === 0 && trail) { const last = trail[trail.length - 1]; if (!last || last.t !== real) trail.push({ hx, hy, tx, ty, t: real }) }
    if (glint) {
      const gx = 22 + len * 0.82, r = 11 + Math.sin(real * 40) * 3
      c.fillStyle = glint === 'red' ? '#ff2a3a' : '#fff'
      c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.3 : r * 1.7; c.lineTo(gx + Math.cos(a) * rr, -4 + Math.sin(a) * rr) } c.fill()
    }
    c.restore()
  }
  const len = foe && foe.d.reach ? 96 : foe && foe.d.dual ? 46 : 66
  drawArm(0, len)
  if (foe && foe.d.dual) drawArm(0.5, len)
  c.restore()
  if (pose.broken) { c.fillStyle = '#ffd34d'; c.font = 'bold 26px system-ui'; c.textAlign = 'center'; c.scale(dir, 1); c.fillText('✸', 0, -130 + Math.sin(real * 10) * 4) }
  c.restore()
  if (foe && foe.state === 'windup' && !foe.judged && (foe.kind === 's' || foe.kind === 't') && gt >= foe.glintAt) {
    const s2 = scale()
    c.fillStyle = '#ff2a3a'; c.font = `bold ${Math.round(34 * s2)}px system-ui`; c.textAlign = 'center'
    c.fillText('危', x, gy - 150 * s2)
    c.font = `bold ${Math.round(11 * s2)}px system-ui`
    c.fillText(foe.kind === 't' ? 'THRUST · swipe → to counter' : 'SWEEP · swipe to dodge', x, gy - 132 * s2)
  }
}
function bar(c, x, y, w, h, v, col) { c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(x, y, w, h); c.fillStyle = col; c.fillRect(x, y, w * clamp(v, 0, 1), h) }
function drawHud(c) {
  const w = V.w, top = 50, bw = Math.min(160, w * 0.38)
  c.textBaseline = 'middle'
  c.textAlign = 'left'; c.fillStyle = '#fff'; c.font = 'bold 14px system-ui'; c.fillText('You', 14, top)
  for (let i = 0; i < P.maxHp; i++) { const f = clamp(P.hp - i, 0, 1); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(14 + i * 15, top + 12, 11, 11); c.fillStyle = '#ff4d6d'; c.fillRect(14 + i * 15, top + 12, 11 * f, 11) }
  postureBar(c, 14, top + 30, bw, P.posture / P.maxPosture)
  if (P.chain >= 2) { c.fillStyle = '#ffe28a'; c.font = 'bold 13px system-ui'; c.fillText(`chain ×${P.chain}${P.ichiReady ? ' · ICHIMONJI' : ''}`, 14, top + 48) }
  c.textAlign = 'right'; c.fillStyle = F.d.color; c.font = 'bold 14px system-ui'
  c.fillText(F.d.name + (F.blows > 1 ? ' ✸' : '') + (F.phase === 2 ? ' 怒' : ''), w - 14, top)
  bar(c, w - 14 - bw, top + 12, bw, 11, F.hp / F.maxHp, '#ff4d6d')
  postureBar(c, w - 14 - bw, top + 30, bw, F.posture / F.maxPosture)
  c.textAlign = 'center'; c.fillStyle = 'rgba(255,255,255,.75)'; c.font = 'bold 13px system-ui'
  c.fillText(`DUEL ${P.floor}${P.floor <= 10 ? ' / 10' : ''}${P.daily ? ' · DAILY' : ''}`, w / 2, top)
  const hy = V.h - 40
  c.font = 'bold 15px system-ui'
  c.fillStyle = P.state === 'strike' || P.state === 'heavy' || P.state === 'charge' ? '#fff' : 'rgba(255,255,255,.35)'; c.fillText('◀ STRIKE', w * 0.25, hy)
  c.fillStyle = P.state === 'parry' ? '#ffe28a' : 'rgba(255,255,255,.35)'; c.fillText('PARRY ▶', w * 0.75, hy)
  c.fillStyle = 'rgba(255,255,255,.28)'; c.font = '11px system-ui'
  c.fillText('tap · hold for heavy', w * 0.25, hy + 17); c.fillText('tap as the glint lands', w * 0.75, hy + 17)
  c.fillText('swipe ← dodge · swipe → step in', w / 2, hy + 32)
  c.strokeStyle = 'rgba(255,255,255,.07)'; c.beginPath(); c.moveTo(w / 2, groundY() + 24); c.lineTo(w / 2, V.h - 60); c.stroke()
  if (bannerMsg && real - bannerMsg.t < 1.6) {
    const k = (real - bannerMsg.t) / 1.6
    c.globalAlpha = k < 0.1 ? k * 10 : 1 - Math.max(0, (k - 0.6) / 0.4)
    c.fillStyle = bannerMsg.color; c.font = `bold ${Math.round(Math.min(34, w / 13))}px system-ui`
    c.fillText(bannerMsg.s, w / 2, V.h * 0.22)
    c.globalAlpha = 1
  }
}
function postureBar(c, x, y, w, v) {
  v = clamp(v, 0, 1)
  const cx = x + w / 2
  c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(x, y, w, 7)
  c.fillStyle = v > 0.75 ? '#ff7a2a' : '#ffd34d'; c.fillRect(cx - (w / 2) * v, y, w * v, 7)
  c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(cx - 0.5, y - 2, 1, 11)
}

// ============================================================================
// calibration: tap the right half on each beat; we average how late you are
// ============================================================================
function calibrate() {
  const box = $('#calib-beat'), out = $('#calib-out')
  const beats = [], taps = []
  const start = performance.now() + 800, gap = 600, N = 10
  for (let i = 0; i < N; i++) beats.push(start + i * gap)
  out.textContent = 'Tap anywhere on the beat (when the circle flashes)…'
  let i = 0
  const tick = () => {
    if (i >= N) return finish()
    const wait = beats[i] - performance.now()
    setTimeout(() => {
      tone({ type: 'square', f: 1600, d: 0.05, v: 0.12 })
      box.animate([{ transform: 'scale(1.5)', background: '#ffe28a' }, { transform: 'scale(1)', background: '#444' }], { duration: 220 })
      i++; tick()
    }, Math.max(0, wait))
  }
  const onTap = (e) => { e.preventDefault(); taps.push(performance.now()) }
  $('#calib').addEventListener('pointerdown', onTap)
  tick()
  function finish() {
    setTimeout(() => {
      $('#calib').removeEventListener('pointerdown', onTap)
      const offs = []
      for (const t of taps) { const b = beats.reduce((a, x) => (Math.abs(x - t) < Math.abs(a - t) ? x : a)); if (Math.abs(t - b) < 250) offs.push(t - b) }
      if (offs.length < 5) { out.textContent = 'Not enough taps on the beat. Try again.'; return }
      offs.sort((a, b) => a - b)
      const mid = offs.slice(1, -1)
      calib = Math.round(mid.reduce((a, b) => a + b, 0) / mid.length)
      save.set('calib', calib)
      out.textContent = `Your taps land ${Math.abs(calib)}ms ${calib >= 0 ? 'late' : 'early'}. Compensating.`
      $('#calib-val').textContent = calibLabel()
    }, 400)
  }
}
const calibLabel = () => `Timing offset: ${calib > 0 ? '+' : ''}${calib}ms`

// ---------- menus ----------
function start(daily) { for (const id of ['title', 'over', 'win', 'tech', 'path', 'help', 'calib']) $('#' + id).hidden = true; newRun(daily) }
$('#play').onclick = () => start(false)
$('#daily').onclick = () => start(true)
$('#again').onclick = () => start(P && P.daily)
$('#to-title').onclick = () => { $('#over').hidden = true; showTitle() }
$('#endless').onclick = () => { $('#win').hidden = true; showTechs() }
$('#how').onclick = () => { $('#help').hidden = false }
$('#help-close').onclick = () => { $('#help').hidden = true }
$('#settings').onclick = () => { $('#calib-val').textContent = calibLabel(); $('#calib-out').textContent = ''; $('#calib').hidden = false }
$('#calib-go').onclick = (e) => { e.stopPropagation(); calibrate() }
$('#calib-minus').onclick = () => { calib -= 10; save.set('calib', calib); $('#calib-val').textContent = calibLabel() }
$('#calib-plus').onclick = () => { calib += 10; save.set('calib', calib); $('#calib-val').textContent = calibLabel() }
$('#calib-close').onclick = () => { $('#calib').hidden = true }
$('#mute').onclick = (e) => { e.currentTarget.textContent = sfx.toggle() ? '🔇' : '🔊' }
$('#mute').textContent = sfx.muted ? '🔇' : '🔊'
function showTitle() {
  mode = 'title'; P = null; F = null
  $('#best').textContent = `Best: duel ${save.get('best', 0)} · Saint defeated ${save.get('wins', 0)}×`
  const dd = save.get('daily-' + dailySeed(11), 0)
  $('#daily').textContent = dd ? `Daily ladder (best ${dd})` : 'Daily ladder'
  $('#title').hidden = false
}
showTitle()

// test hook: lets tools/parry-bot.mjs read the duel state
window.__parry = { events, get P() { return P }, get F() { return F }, get gt() { return gt }, get mode() { return mode }, parry, dodge, beginCharge, releaseCharge, nowPrecise, start, nextDuel: (id) => { nextDuel(id) }, FOES }
