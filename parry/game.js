import { $, fullCanvas, loop, store, Particles, Shake, sfx, buzz, offline, installButton, clamp, lerp, ease, tone, rng } from '../shared/core.js'

offline('../')
installButton($('#install'))
const save = store('parry')

// ---------- tuning ----------
const PERFECT = 0.095, GOOD = 0.2 // parry windows (s) around impact
const PARRY_RECOVER = 0.32
const STRIKE_TIME = 0.26
const DODGE_TIME = 0.42, DODGE_IFRAMES = 0.32

// Opponents. moves: strings of hits; each hit { w: windup s, k: 'n' normal | 'h' unblockable (dodge) | 'f' feint (extra hold) }
const FOES = {
  ronin: { name: 'Ronin', color: '#c9c2b8', hp: 6, posture: 10, guard: 0.35, idle: [0.9, 1.6], moves: [[{ w: 0.6 }], [{ w: 0.55 }, { w: 0.4 }], [{ w: 0.8, k: 'h' }]] },
  brute: { name: 'Oni Brute', color: '#c25a4a', hp: 9, posture: 14, guard: 0.15, idle: [1.1, 1.8], armor: true, moves: [[{ w: 0.9 }], [{ w: 1.0, k: 'h' }], [{ w: 0.75 }, { w: 0.9, k: 'h' }]] },
  duelist: { name: 'Duelist', color: '#7fb6d6', hp: 7, posture: 9, guard: 0.6, idle: [0.6, 1.2], moves: [[{ w: 0.4 }, { w: 0.3 }, { w: 0.3 }], [{ w: 0.5, k: 'f' }], [{ w: 0.35 }, { w: 0.5, k: 'f' }, { w: 0.25 }], [{ w: 0.45 }, { w: 0.3 }, { w: 0.3 }, { w: 0.6, k: 'h' }]] },
  spear: { name: 'Spear Monk', color: '#d6b25a', hp: 8, posture: 11, guard: 0.45, idle: [1.0, 1.5], reach: true, moves: [[{ w: 0.7, k: 'h' }], [{ w: 0.65 }, { w: 0.65 }], [{ w: 0.9, k: 'f' }, { w: 0.6, k: 'h' }]] },
  twins: { name: 'Twin Fang', color: '#b47fd6', hp: 7, posture: 10, guard: 0.3, idle: [0.7, 1.3], moves: [[{ w: 0.35 }, { w: 0.2 }, { w: 0.2 }, { w: 0.2 }, { w: 0.2 }], [{ w: 0.3 }, { w: 0.3 }, { w: 0.55, k: 'f' }], [{ w: 0.5, k: 'h' }, { w: 0.22 }, { w: 0.22 }]] },
  saint: { name: 'The Sword Saint', color: '#f2efe6', hp: 12, posture: 16, guard: 0.6, idle: [0.6, 1.1], blows: 2, armor: true, boss: true, moves: [[{ w: 0.45 }, { w: 0.3 }, { w: 0.3 }, { w: 0.65, k: 'h' }], [{ w: 0.7, k: 'f' }, { w: 0.25 }], [{ w: 0.35 }, { w: 0.2 }, { w: 0.2 }, { w: 0.2 }, { w: 0.2 }, { w: 0.5, k: 'f' }], [{ w: 0.6, k: 'h' }, { w: 0.6, k: 'h' }]] },
}
const TECHS = [
  { id: 'eye', name: 'Hawk Eye', text: 'Perfect parry window +30%.', ok: (P) => (P.t.eye || 0) < 2 },
  { id: 'riposte', name: 'Riposte', text: 'Perfect parries also cut the foe for 1 HP.', ok: (P) => !P.t.riposte },
  { id: 'vital', name: 'Iron Body', text: '+2 max HP and heal 2.', ok: () => true },
  { id: 'crush', name: 'Crushing Edge', text: 'Strikes deal +50% posture damage.', ok: (P) => (P.t.crush || 0) < 2 },
  { id: 'wind', name: 'Second Wind', text: 'Heal 2 after every duel.', ok: (P) => !P.t.wind },
  { id: 'mikiri', name: 'Mikiri', text: 'Dodging an unblockable at the last moment staggers the foe.', ok: (P) => !P.t.mikiri },
  { id: 'flurry', name: 'Flurry', text: 'Strikes recover 30% faster.', ok: (P) => !P.t.flurry },
  { id: 'calm', name: 'Still Water', text: 'Your posture recovers twice as fast.', ok: (P) => !P.t.calm },
  { id: 'deflect', name: 'Steel Wall', text: 'Imperfect blocks cost no HP, only posture.', ok: (P) => !P.t.deflect },
]

// ---------- state ----------
let V
const parts = new Particles(), shake = new Shake()
let time = 0, hitstop = 0, zoomPunch = 0, slowmo = 1, slowT = 0
let P = null // player run
let F = null // current foe
let mode = 'title'
let msg = null
const ctx = (V = fullCanvas($('#c'), () => {})).ctx

function newRun() {
  P = { hp: 6, maxHp: 6, posture: 0, maxPosture: 10, floor: 0, t: {}, state: 'idle', st: 0, parryT: -9, kills: 0, perfects: 0, rand: rng() }
  nextDuel()
}
function ladderFoe(floor) {
  if (floor === 10) return 'saint'
  const pool = floor <= 2 ? ['ronin', 'brute'] : floor <= 5 ? ['ronin', 'brute', 'duelist', 'spear'] : ['duelist', 'spear', 'twins', 'brute']
  return P.rand.pick(pool)
}
function nextDuel(choice) {
  P.floor++
  const id = choice || ladderFoe(P.floor)
  const d = FOES[id]
  const sc = 1 + Math.max(0, P.floor - 1) * 0.12 + (P.floor > 10 ? (P.floor - 10) * 0.1 : 0)
  F = { id, d, hp: Math.round(d.hp * sc), maxHp: Math.round(d.hp * sc), posture: 0, maxPosture: Math.round(d.posture * sc), blows: d.blows || 1, state: 'idle', st: rand(d.idle) + 0.8, seq: null, hit: 0, impactAt: 0, speed: Math.min(1.35, 1 + (P.floor - 1) * 0.03), x: 0 }
  P.state = 'idle'; P.posture = 0
  mode = 'duel'
  banner(`${P.floor}. ${d.name}`, d.boss ? '#ffd34d' : '#fff')
  sfx.parry()
}
const rand = (r) => r[0] + Math.random() * (r[1] - r[0])

// ---------- input ----------
const cv = $('#c')
let touch0 = null
cv.addEventListener('pointerdown', (e) => {
  touch0 = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, acted: false }
  if (mode !== 'duel') return
  // act immediately on press for timing; swipes are detected on move
  if (e.clientX > V.w / 2) { parry(); touch0.acted = 'parry' }
})
cv.addEventListener('pointermove', (e) => {
  if (!touch0 || touch0.id !== e.pointerId || touch0.swiped) return
  const dy = e.clientY - touch0.y, dx = e.clientX - touch0.x
  if (Math.hypot(dx, dy) > 36 && performance.now() - touch0.t < 300) { touch0.swiped = true; if (mode === 'duel') dodge(true) }
})
cv.addEventListener('pointerup', (e) => {
  if (!touch0 || touch0.id !== e.pointerId) return
  if (mode === 'duel' && !touch0.swiped && !touch0.acted && e.clientX <= V.w / 2) strike()
  touch0 = null
})
window.addEventListener('keydown', (e) => {
  if (mode !== 'duel' || e.repeat) return
  const k = e.key.toLowerCase()
  if (k === 'j' || k === 'arrowright') parry()
  else if (k === 'k' || k === 'arrowleft') strike()
  else if (k === ' ' || k === 'arrowdown') dodge()
})

function parry() {
  if (P.state !== 'idle' && !(P.state === 'parry' && P.st > PARRY_RECOVER)) return
  P.state = 'parry'; P.st = 0; P.parryT = time
  tone({ type: 'triangle', f: 700, d: 0.05, v: 0.05 })
}
function strike() {
  if (P.state !== 'idle') return
  P.state = 'strike'; P.st = 0; P.struck = false
  sfx.swing()
}
function dodge() {
  if (P.state !== 'idle' && P.state !== 'parry') return
  P.state = 'dodge'; P.st = 0
  sfx.dash()
}

// ---------- foe AI ----------
function foeUpdate(dt) {
  const f = F
  f.st -= dt
  if (f.state === 'idle') {
    if (f.st <= 0) {
      f.seq = P.rand.pick(f.d.moves); f.hit = 0
      startWindup()
    }
  } else if (f.state === 'windup') {
    if (time >= f.impactAt) resolveHit()
  } else if (f.state === 'swing') {
    if (f.st <= 0) {
      f.hit++
      if (f.hit < f.seq.length) startWindup()
      else { f.state = 'open'; f.st = 0.55 }
    }
  } else if (f.state === 'open' || f.state === 'stagger') {
    if (f.st <= 0) { f.state = 'idle'; f.st = rand(f.d.idle) / f.speed }
  } else if (f.state === 'broken') {
    if (f.st <= 0) { f.state = 'idle'; f.posture = f.maxPosture * 0.5; f.st = 0.4 }
  }
  // posture recovery
  if (f.state === 'idle' || f.state === 'open') f.posture = Math.max(0, f.posture - dt * (f.hp / f.maxHp) * 1.2)
}
function startWindup() {
  const f = F, h = f.seq[f.hit]
  f.state = 'windup'
  const w = h.w / f.speed + (h.k === 'f' ? 0.45 : 0)
  f.windup = w; f.impactAt = time + w; f.kind = h.k || 'n'
  f.wStart = time
  if (f.kind === 'h') { tone({ type: 'sawtooth', f: 160, f2: 120, d: 0.25, v: 0.12 }); tone({ type: 'square', f: 880, d: 0.08, v: 0.08, delay: 0.05 }) }
  else tone({ type: 'sine', f: 1500, f2: 2400, d: 0.08, v: 0.05 })
}
function resolveHit() {
  const f = F
  f.state = 'swing'; f.st = 0.16
  if (P.state === 'dodge' && P.st < DODGE_IFRAMES) {
    parts.text(V.w * 0.32, V.h * 0.45, 'DODGE', { color: '#8fd3ff', size: 16 })
    if (f.kind === 'h' && P.t.mikiri && P.st > 0.05) { f.state = 'stagger'; f.st = 0.9; f.posture += 4; parts.text(V.w * 0.6, V.h * 0.4, 'MIKIRI', { color: '#ffd34d', size: 22 }); sfx.parry(); hitstop = 0.08; checkBreak() }
    return
  }
  const dt = time - P.parryT
  const perf = PERFECT * (1 + 0.3 * (P.t.eye || 0))
  if (f.kind !== 'h' && P.state === 'parry' && dt >= 0 && dt <= GOOD) {
    if (dt <= perf) {
      // perfect: deflect
      P.perfects++
      f.posture += 3 + P.floor * 0.15
      clash(true)
      if (P.t.riposte) damageFoe(1, true)
      checkBreak()
    } else {
      clash(false)
      P.posture += 3
      if (!P.t.deflect) hurt(0.5)
      if (P.posture >= P.maxPosture) { P.posture = 0; hurt(1); P.state = 'stagger'; P.st = 0; banner('GUARD BROKEN', '#ff4d6d') }
    }
    return
  }
  // hit lands
  hurt(f.d.boss ? 2 : 1)
  P.state = 'stagger'; P.st = 0
}
function clash(perfect) {
  const x = V.w * 0.5, y = groundY() - 95
  parts.burst(x, y, perfect ? 28 : 10, { color: perfect ? ['#fff', '#ffe28a', '#ffb43d'] : ['#bbb', '#888'], speed: perfect ? 420 : 200, life: perfect ? 0.45 : 0.25, size: perfect ? 3.5 : 2.5, grav: 600 })
  if (perfect) {
    parts.ring(x, y, { color: '#ffe28a', size: 70, width: 4, life: 0.3 })
    sfx.parry(); buzz(25); hitstop = 0.07; zoomPunch = 1; shake.add(5)
    parts.text(x, y - 40, 'PARRY', { color: '#ffe28a', size: 20, life: 0.6 })
  } else { sfx.block(); shake.add(3); parts.text(x, y - 40, 'block', { color: '#aaa', size: 14, life: 0.5 }) }
}
function checkBreak() {
  if (F.posture >= F.maxPosture) {
    F.posture = F.maxPosture
    F.state = 'broken'; F.st = 1.4
    banner('POSTURE BROKEN', '#ffd34d')
    slowmo = 0.35; slowT = 0.5
    sfx.boom(); buzz(60); shake.add(10)
  }
}
function damageFoe(n, quiet) {
  F.hp -= n
  const x = V.w * 0.62, y = groundY() - 90
  parts.burst(x, y, quiet ? 6 : 14, { color: ['#d6283a', '#ff6b7a', '#fff'], speed: 260, life: 0.5, grav: 500, size: 3 })
  if (F.hp <= 0) { F.hp = 0; win() }
}
function hurt(n) {
  P.hp -= n
  shake.add(n >= 1 ? 12 : 4); sfx.hurt(); buzz(n >= 1 ? 90 : 30)
  parts.burst(V.w * 0.38, groundY() - 90, n >= 1 ? 16 : 5, { color: ['#d6283a', '#fff'], speed: 240, life: 0.4, grav: 500 })
  flash = n >= 1 ? 1 : 0.4
  if (P.hp <= 0) { P.hp = 0; lose() }
}
let flash = 0

// ---------- player strikes ----------
function playerUpdate(dt) {
  P.st += dt
  const recov = STRIKE_TIME * (P.t.flurry ? 0.7 : 1)
  if (P.state === 'strike') {
    if (!P.struck && P.st >= 0.1) {
      P.struck = true
      const f = F, pd = P.t.crush ? 1 + 0.5 * P.t.crush : 1
      if (f.state === 'broken') {
        // deathblow
        f.blows--
        parts.text(V.w * 0.62, groundY() - 140, f.blows > 0 ? 'DEATHBLOW' : 'DEATHBLOW', { color: '#ff4d6d', size: 26, life: 0.9 })
        slashFx = 1; hitstop = 0.16; zoomPunch = 1.5; shake.add(14); sfx.kill(); sfx.boom(); buzz(120)
        if (f.blows > 0) { f.hp = f.maxHp; f.posture = 0; f.state = 'stagger'; f.st = 1.2; banner('IT RISES AGAIN', '#ff4d6d') }
        else damageFoe(f.hp)
      } else if (f.state === 'open' || f.state === 'stagger' || (f.state === 'windup' && !f.d.armor && time < f.impactAt - 0.18)) {
        // clean hit; interrupts light foes mid-windup
        if (f.state === 'windup') { f.state = 'stagger'; f.st = 0.5; parts.text(V.w * 0.62, groundY() - 140, 'INTERRUPT', { color: '#8fd3ff', size: 16 }) }
        damageFoe(1); f.posture += 1.5 * pd; slashFx = 0.6; sfx.hit(); shake.add(4); hitstop = 0.04
        checkBreak()
      } else if (f.state === 'idle' && Math.random() > f.d.guard) {
        damageFoe(1); f.posture += 1 * pd; slashFx = 0.6; sfx.hit(); shake.add(4); hitstop = 0.04
        f.st = Math.min(f.st, 0.25) // provoke a counter
        checkBreak()
      } else {
        // guarded
        f.posture += 1.2 * pd; sfx.block(); clashSmall()
        if (f.state === 'idle') f.st = Math.min(f.st, 0.35)
        checkBreak()
      }
    }
    if (P.st >= recov) P.state = 'idle'
  } else if (P.state === 'parry') { if (P.st >= PARRY_RECOVER) P.state = 'idle' }
  else if (P.state === 'dodge') { if (P.st >= DODGE_TIME) P.state = 'idle' }
  else if (P.state === 'stagger') { if (P.st >= 0.45) P.state = 'idle' }
  if (P.state === 'idle') P.posture = Math.max(0, P.posture - dt * (P.t.calm ? 2.4 : 1.2))
}
let slashFx = 0
function clashSmall() { parts.burst(V.w * 0.56, groundY() - 95, 8, { color: ['#fff', '#ccc'], speed: 220, life: 0.25, grav: 500, size: 2.5 }) }

// ---------- flow ----------
function win() {
  mode = 'won'
  P.kills++
  if (P.t.wind) P.hp = Math.min(P.maxHp, P.hp + 2)
  save.set('best', Math.max(save.get('best', 0), P.floor))
  setTimeout(() => {
    if (P.floor === 10) { save.set('wins', save.get('wins', 0) + 1); sfx.win(); $('#win').hidden = false; return }
    showTechs()
  }, 1100)
}
function lose() {
  mode = 'lost'
  sfx.lose()
  save.set('best', Math.max(save.get('best', 0), P.floor - 1))
  setTimeout(() => {
    $('#over-text').textContent = `Fell to ${F.d.name} on duel ${P.floor}. ${P.perfects} perfect parries.`
    $('#over-best').textContent = `Best: duel ${save.get('best', 0)}`
    $('#over').hidden = false
  }, 900)
}
function showTechs() {
  const opts = P.rand.shuffle(TECHS.filter((t) => t.ok(P))).slice(0, 3)
  const box = $('#tech-choices'); box.innerHTML = ''
  for (const t of opts) {
    const b = document.createElement('button'); b.className = 'choice'
    b.innerHTML = `<b>${t.name}</b>${t.text}`
    b.onclick = () => {
      P.t[t.id] = (P.t[t.id] || 0) + 1
      if (t.id === 'vital') { P.maxHp += 2; P.hp += 2 }
      sfx.pickup(); $('#tech').hidden = true; showPath()
    }
    box.appendChild(b)
  }
  $('#tech-hp').textContent = `HP ${P.hp}/${P.maxHp}`
  $('#tech').hidden = false
}
function showPath() {
  if (P.floor + 1 === 10) { nextDuel('saint'); return }
  const a = ladderFoe(P.floor + 1); let b = ladderFoe(P.floor + 1); let tries = 0
  while (b === a && tries++ < 10) b = ladderFoe(P.floor + 1)
  const box = $('#path-choices'); box.innerHTML = ''
  const opts = [{ id: a, bonus: null }, { id: b, bonus: 'heal' }]
  if (a === b) opts.pop()
  for (const o of opts) {
    const d = FOES[o.id]
    const el = document.createElement('button'); el.className = 'choice'
    el.innerHTML = `<b style="color:${d.color}">${d.name}</b>${o.bonus ? 'The longer road: heal 2 before the duel.' : 'The direct road.'} ${d.armor ? 'Cannot be interrupted.' : ''}`
    el.onclick = () => { if (o.bonus) P.hp = Math.min(P.maxHp, P.hp + 2); $('#path').hidden = true; nextDuel(o.id) }
    box.appendChild(el)
  }
  $('#path').hidden = false
}
let bannerMsg = null
function banner(s, color) { bannerMsg = { s, color, t: time } }

// ---------- update ----------
loop((dtR) => {
  time += dtR
  parts.update(dtR); shake.update(dtR)
  zoomPunch = Math.max(0, zoomPunch - dtR * 4); slashFx = Math.max(0, slashFx - dtR * 3); flash = Math.max(0, flash - dtR * 3)
  if (hitstop > 0) { hitstop -= dtR; return }
  if (slowT > 0) { slowT -= dtR; if (slowT <= 0) slowmo = 1 }
  const dt = dtR * slowmo
  if (mode === 'duel') { playerUpdate(dt); if (mode === 'duel') foeUpdate(dt) }
  else if (P) P.st += dt
}, render)

// ---------- render ----------
const groundY = () => V.h * 0.68
function render() {
  const c = ctx, w = V.w, h = V.h
  c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0)
  // sky
  const g = c.createLinearGradient(0, 0, 0, h)
  const danger = F && F.state === 'windup' && F.kind === 'h'
  g.addColorStop(0, '#1b1030'); g.addColorStop(0.55, danger ? '#7a1f2a' : '#d9603b'); g.addColorStop(0.7, '#f2b25c'); g.addColorStop(1, '#2a1410')
  c.fillStyle = g; c.fillRect(0, 0, w, h)
  // sun
  c.fillStyle = 'rgba(255,230,170,.85)'; c.beginPath(); c.arc(w * 0.5, groundY() - 10, Math.min(w, h) * 0.18, Math.PI, 0); c.fill()
  // far mountains
  c.fillStyle = '#5a2a3a'; c.beginPath(); c.moveTo(0, groundY())
  for (let x = 0; x <= w; x += 40) c.lineTo(x, groundY() - 40 - Math.abs(Math.sin(x * 0.013) * 60) - Math.sin(x * 0.05) * 10)
  c.lineTo(w, groundY()); c.fill()
  c.save()
  const z = 1 + zoomPunch * 0.05
  c.translate(w / 2 + shake.x, groundY() + shake.y); c.scale(z, z); c.translate(-w / 2, -groundY())
  c.fillStyle = '#120a0c'; c.fillRect(-50, groundY(), w + 100, h)
  // petals
  for (let i = 0; i < 18; i++) { const px = ((i * 97 + time * (30 + i * 3)) % (w + 40)) - 20, py = ((i * 53 + time * 20) % (groundY())) ; c.fillStyle = 'rgba(255,170,190,.55)'; c.beginPath(); c.ellipse(px, py, 3, 1.6, time + i, 0, 7); c.fill() }
  if (P && F) {
    drawFighter(c, playerPose(), w * 0.36, '#0d0608', 1)
    drawFighter(c, foePose(), w * 0.64, '#0d0608', -1, F)
    if (slashFx > 0) { c.strokeStyle = `rgba(255,255,255,${slashFx})`; c.lineWidth = 3 + slashFx * 6; c.beginPath(); c.arc(w * 0.6, groundY() - 90, 60, -1.2, 0.9); c.stroke() }
  }
  parts.draw(c)
  c.restore()
  if (flash > 0) { c.fillStyle = `rgba(200,0,30,${flash * 0.3})`; c.fillRect(0, 0, w, h) }
  if (P && F) drawHud(c)
}
function playerPose() {
  const s = P.state, t = P.st
  if (s === 'parry') return { arm: -1.35, lean: -0.08, x: 0, crouch: 0.05 }
  if (s === 'strike') { const k = clamp(t / 0.1, 0, 1); return { arm: lerp(-2.4, 0.6, ease.outCubic(k)), lean: 0.18 * k, x: 26 * ease.outCubic(k), crouch: 0.1 } }
  if (s === 'dodge') { const k = Math.sin(clamp(t / DODGE_TIME, 0, 1) * Math.PI); return { arm: -0.5, lean: -0.2, x: -60 * k, crouch: 0.25 * k, ghost: t < DODGE_IFRAMES } }
  if (s === 'stagger') return { arm: 0.3, lean: -0.3, x: -12, crouch: 0.1 }
  if (mode === 'lost') return { arm: 0.8, lean: 0.6, x: 0, crouch: 0.6, dead: true }
  return { arm: -0.35 + Math.sin(time * 2) * 0.04, lean: 0, x: 0, crouch: Math.sin(time * 2) * 0.02 }
}
function foePose() {
  const f = F, s = f.state
  if (mode === 'won') return { arm: 1, lean: 0.7, x: 0, crouch: 0.7, dead: true }
  if (s === 'windup') {
    const k = clamp((time - f.wStart) / f.windup, 0, 1)
    const fe = f.kind === 'f' && k < 0.75 ? Math.sin(k * 20) * 0.04 : 0
    return { arm: lerp(-0.4, f.kind === 'h' ? -2.9 : -2.5, ease.outCubic(Math.min(1, k * 1.6))) + fe, lean: -0.1 * k, x: 0, crouch: 0.1 * k, glint: k > 0.55 ? (f.kind === 'h' ? 'red' : 'white') : null }
  }
  if (s === 'swing') { const k = clamp(1 - f.st / 0.16, 0, 1); return { arm: lerp(-2.5, 0.7, ease.outCubic(k)), lean: 0.2, x: 30 * k, crouch: 0.1 } }
  if (s === 'open') return { arm: 0.6, lean: 0.12, x: 10, crouch: 0.15 }
  if (s === 'stagger') return { arm: 0.5, lean: -0.35, x: -14, crouch: 0.15 }
  if (s === 'broken') return { arm: 0.9, lean: 0.35, x: -6, crouch: 0.45, broken: true }
  return { arm: -0.35 + Math.sin(time * 2.2 + 1) * 0.04, lean: 0, x: 0, crouch: Math.sin(time * 2.2) * 0.02 }
}
function drawFighter(c, pose, x0, color, dir, foe) {
  const gy = groundY(), sc = Math.min(V.w, V.h) / 380
  const x = x0 + pose.x * dir * sc
  c.save(); c.translate(x, gy); c.scale(dir * sc, sc)
  if (pose.ghost) c.globalAlpha = 0.45
  const cr = pose.crouch * 30
  // shadow
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0, 2, 34, 6, 0, 0, 7); c.fill()
  if (pose.dead) { c.rotate(0.15); c.translate(0, 10) }
  c.fillStyle = color; c.strokeStyle = color; c.lineCap = 'round'; c.lineJoin = 'round'
  // legs
  c.lineWidth = 9
  c.beginPath(); c.moveTo(-14, 0); c.lineTo(-6, -40 + cr); c.lineTo(10, 0); c.stroke()
  // torso
  c.save(); c.translate(0, -40 + cr); c.rotate(pose.lean)
  c.beginPath(); c.moveTo(-14, 0); c.lineTo(-10, -48); c.lineTo(12, -48); c.lineTo(14, 0); c.closePath(); c.fill()
  // hakama flare
  c.beginPath(); c.moveTo(-16, 0); c.lineTo(-22, 24 - cr * 0.6); c.lineTo(22, 24 - cr * 0.6); c.lineTo(16, 0); c.fill()
  // head + hat
  c.beginPath(); c.arc(2, -60, 10, 0, 7); c.fill()
  if (foe) { c.fillStyle = foe.d.color; c.beginPath(); c.moveTo(-22, -64); c.lineTo(2, -80); c.lineTo(26, -64); c.closePath(); c.fill(); c.fillStyle = color }
  else { c.fillStyle = '#e8d9b0'; c.fillRect(-9, -66, 22, 3); c.fillStyle = color }
  // arm + sword
  c.save(); c.translate(6, -42); c.rotate(pose.arm)
  c.lineWidth = 7; c.beginPath(); c.moveTo(0, 0); c.lineTo(24, 0); c.stroke()
  const glint = pose.glint
  c.strokeStyle = glint === 'red' ? '#ff2a3a' : '#d8d8e0'; c.lineWidth = 3.5
  const len = foe && foe.d.reach ? 92 : 66
  c.beginPath(); c.moveTo(22, 0); c.lineTo(22 + len, -4); c.stroke()
  c.strokeStyle = '#ffd34d'; c.lineWidth = 6; c.beginPath(); c.moveTo(20, -5); c.lineTo(20, 5); c.stroke()
  if (glint) {
    const gx = 22 + len * 0.8, r = 10 + Math.sin(time * 40) * 3
    c.fillStyle = glint === 'red' ? '#ff2a3a' : '#fff'
    c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.3 : r * 1.6; c.lineTo(gx + Math.cos(a) * rr, -4 + Math.sin(a) * rr) } c.fill()
  }
  c.restore(); c.restore()
  if (pose.broken) { c.fillStyle = '#ffd34d'; c.font = 'bold 26px system-ui'; c.textAlign = 'center'; c.scale(dir, 1); c.fillText('✸', 0, -128 + Math.sin(time * 10) * 4) }
  c.restore()
  if (foe && foe.state === 'windup' && foe.kind === 'h') {
    c.fillStyle = '#ff2a3a'; c.font = `bold ${Math.round(34 * sc)}px system-ui`; c.textAlign = 'center'
    c.fillText('危', x, gy - 150 * sc)
  }
}
function bar(c, x, y, w, h, v, col, back = 'rgba(0,0,0,.5)') {
  c.fillStyle = back; c.fillRect(x, y, w, h); c.fillStyle = col; c.fillRect(x, y, w * clamp(v, 0, 1), h)
}
function drawHud(c) {
  const w = V.w, top = 52
  c.textAlign = 'left'; c.textBaseline = 'middle'
  // player
  c.fillStyle = '#fff'; c.font = 'bold 14px system-ui'; c.fillText('You', 14, top)
  for (let i = 0; i < P.maxHp; i++) { const f = clamp(P.hp - i, 0, 1); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(14 + i * 16, top + 12, 12, 12); c.fillStyle = '#ff4d6d'; c.fillRect(14 + i * 16, top + 12, 12 * f, 12) }
  postureBar(c, 14, top + 30, Math.min(150, w * 0.38), P.posture / P.maxPosture, false)
  // foe
  c.textAlign = 'right'; c.fillStyle = F.d.color; c.fillText(F.d.name + (F.blows > 1 ? ' ✸'.repeat(F.blows) : ''), w - 14, top)
  bar(c, w - 14 - Math.min(150, w * 0.38), top + 12, Math.min(150, w * 0.38), 12, F.hp / F.maxHp, '#ff4d6d')
  postureBar(c, w - 14 - Math.min(150, w * 0.38), top + 30, Math.min(150, w * 0.38), F.posture / F.maxPosture, true)
  c.textAlign = 'center'; c.fillStyle = 'rgba(255,255,255,.75)'; c.font = 'bold 13px system-ui'
  c.fillText(`DUEL ${P.floor}${P.floor <= 10 ? ' / 10' : ''}`, w / 2, top)
  // zone hints
  const hy = V.h - 34
  c.font = 'bold 15px system-ui'
  c.fillStyle = P.state === 'strike' ? '#fff' : 'rgba(255,255,255,.35)'; c.fillText('◀ STRIKE (tap)', w * 0.25, hy)
  c.fillStyle = P.state === 'parry' ? '#ffe28a' : 'rgba(255,255,255,.35)'; c.fillText('PARRY (tap) ▶', w * 0.75, hy)
  c.fillStyle = P.state === 'dodge' ? '#8fd3ff' : 'rgba(255,255,255,.25)'; c.font = '12px system-ui'; c.fillText('swipe anywhere = dodge · 危 red glint = must dodge', w / 2, hy + 20)
  c.strokeStyle = 'rgba(255,255,255,.08)'; c.beginPath(); c.moveTo(w / 2, groundY() + 20); c.lineTo(w / 2, V.h - 50); c.stroke()
  if (bannerMsg && time - bannerMsg.t < 1.6) {
    const k = (time - bannerMsg.t) / 1.6
    c.globalAlpha = k < 0.1 ? k * 10 : 1 - Math.max(0, (k - 0.6) / 0.4)
    c.fillStyle = bannerMsg.color; c.font = `bold ${Math.round(Math.min(34, w / 14))}px system-ui`
    c.fillText(bannerMsg.s, w / 2, V.h * 0.22)
    c.globalAlpha = 1
  }
}
function postureBar(c, x, y, w, v, foe) {
  const cx = x + w / 2
  c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(x, y, w, 7)
  const col = v > 0.75 ? '#ff7a2a' : '#ffd34d'
  c.fillStyle = col; c.fillRect(cx - (w / 2) * v, y, w * v, 7)
}

// ---------- menus ----------
function start() { for (const id of ['title', 'over', 'win', 'tech', 'path', 'help']) $('#' + id).hidden = true; newRun() }
$('#play').onclick = start
$('#again').onclick = start
$('#to-title').onclick = () => { $('#over').hidden = true; showTitle() }
$('#endless').onclick = () => { $('#win').hidden = true; showTechs() }
$('#how').onclick = () => { $('#help').hidden = false }
$('#help-close').onclick = () => { $('#help').hidden = true }
$('#mute').onclick = (e) => { e.currentTarget.textContent = sfx.toggle() ? '🔇' : '🔊' }
$('#mute').textContent = sfx.muted ? '🔇' : '🔊'
function showTitle() { mode = 'title'; P = null; F = null; $('#best').textContent = `Best: duel ${save.get('best', 0)} · Saint defeated ${save.get('wins', 0)}×`; $('#title').hidden = false }
showTitle()
