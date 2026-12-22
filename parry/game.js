import { $, fullCanvas, loop, store, Particles, Shake, sfx, buzz, offline, installButton, clamp, ease } from '../shared/core.js'
import { Duel, FOES, TIERS, TECHS, FIGURES } from './duel.js'
import * as band from './band.js'

offline('../')
installButton($('#install'))
for (const id in FOES) FOES[id].id = id
const save = store('parry-song')
const TAU = Math.PI * 2, LEFT = '#ffb45c', RIGHT = '#5cc8ff'
const parts = new Particles(), shake = new Shake()
let R = null, D = null, t0 = 0, vis = 0, sched = 0, cues = [], fx = [], foeAnim = { hit: -9, lunge: -9, side: 0 }, press = [-9, -9], label = null, endAt = null, paused = false
let calib = save.get('calib', 0), fake = null // fake: a hand-cranked clock for tests
const T = () => (fake ?? band.clock()) - t0
const say = (s, c = '#fff', size = 24) => { label = { s, c, size, t: vis } }

// ---------- a duel ----------
async function begin(id) {
  hide(); if (fake == null) await band.start(() => sfx.muted); vis = 0
  t0 = (fake ?? band.clock()) + 0.5; sched = 0; cues = []; fx = []; endAt = null; paused = false; label = null; foeAnim.hit = foeAnim.lunge = -9; press = [-9, -9]
  D = null; const enc = Math.max(0, R.tier - TIERS.length)
  D = new Duel(id, { techs: R.techs, hp: R.hp, maxHp: R.max, seed: (Math.random() * 1e9) | 0, level: Math.max(0, R.tier - 3), speed: 1 + Math.min(0.35, enc * 0.05), on })
}
function on(k, e) {
  const [X, Y, r] = geo()
  const at = (s, side, q = 1) => { const a = s / D.F.steps * TAU - Math.PI / 2, rr = r * (side ? 1 : 0.8) * q; return [X + Math.cos(a) * rr, Y + Math.sin(a) * rr] }
  if (k === 'cue') { for (const n of e.ph) for (const _ of n.both ? [0, 1] : [0]) if (!_) cues.push({ t: e.t + n.s * e.step, n }); return }
  if (!D) return
  if (k === 'perfect' || k === 'good') { band.clang(D.F, e.deg, k === 'perfect'); const p = at(e.s, e.side); parts.burst(...p, k === 'perfect' ? 16 : 6, { color: [e.side ? RIGHT : LEFT, '#fff'], speed: k === 'perfect' ? 260 : 130, life: 0.4, size: 3 }); if (k === 'perfect') { parts.ring(...p, { color: '#fff', size: 26, life: 0.3 }); buzz(12) } fx.push({ t: vis, x: p[0], y: p[1], s: k === 'perfect' ? 'perfect' : e.off < 0 ? 'early' : 'late', c: k === 'perfect' ? '#8ff0c0' : '#ffe08a' }) }
  if (k === 'released') { band.clang(D.F, e.deg, true); const p = at(e.s + e.len, e.side); parts.burst(...p, 14, { color: '#fff', speed: 200, life: 0.35 }) }
  if (k === 'wound') { band.thud(); shake.add(12); buzz(70); fx.push({ k: 'flash', t: vis, c: '#ff3a50' }); foeAnim.lunge = vis }
  if (k === 'grace') { band.clank(); say('grace', '#c6a3ff', 20) }
  if (k === 'fooled') say('a feint!', '#c6a3ff'); if (k === 'spoil') say(e.kind === 'hold' && !e.spoiled ? 'let go too soon' : 'tapped at nothing', '#ff9aa6', 20)
  if (k === 'answered') { if (e.flawless) { say('FLAWLESS', '#8ff0c0', 34); parts.ring(X, Y, { color: '#8ff0c0', size: r * 1.3, life: 0.6 }) } else if (!e.earned) say('no opening', '#ff9aa6') }
  if (k === 'cut') {
    foeAnim.hit = vis; foeAnim.side = e.side ?? 0; shake.add(3 + e.d * 1.2); buzz(10 + e.d * 4); const [fx0, fy0] = foePos()
    parts.text(fx0 + (Math.random() - 0.5) * 90, fy0 - 10, String(e.d), { color: e.d >= 4 ? '#ffd76a' : '#fff', size: 17 + e.d * 2.4, life: 0.9 })
    parts.burst(fx0, fy0, 8 + e.d * 3, { color: [D.F.color, '#fff'], speed: 260, life: 0.5 })
    if (e.step != null) { band.pluck(D.F, cutDeg(e)); band.clang(D.F, 0, false); fx.push({ k: 'slash', t: vis, side: e.side, a: (e.side ? 1 : -1) * (0.5 + Math.random() * 0.4) }) }
    if (e.figure) { band.flourish(D.F); say(e.figure.name, '#ffd76a', 30) } if (e.thorn) parts.text(fx0, fy0 + 24, 'thorns', { color: '#8ff0c0', size: 13 })
  }
  if (k === 'guarded') { band.clank(); say('guarded', '#ff9aa6', 20) } if (k === 'fumble') { band.clank(); say('off the beat', '#ff9aa6', 24); shake.add(5) } if (k === 'spent') say('no cuts left', '#aaa', 18)
  if (k === 'heal') parts.text(X, Y + r + 30, '+1 ♥', { color: '#ff8aa5' })
  if (k === 'over') { band.finale(D.F, e === 'won'); endAt = vis + 1.9; shake.add(18); if (e === 'won') { const [a, b] = foePos(); parts.burst(a, b, 70, { color: [D.F.color, '#fff', '#ffd76a'], speed: 420, life: 1.1, size: 5 }); fx.push({ k: 'final', t: vis }) } }
}
const cutDeg = (c) => Math.floor(c.step * 9 / D.F.steps) // later in the bar rings higher
function kindAt(t) { for (let i = D.bars.length - 1; i >= 0; i--) { const b = D.bars[i]; if (t >= b.t - 1e-6) { if (t < b.t1 - 1e-6) return [b.kind, b]; return [{ count: 'listen', rest: 'listen', cut: 'listen', listen: 'parry', plan: 'cut', parry: 'plan' }[b.kind], { t: b.t1 }] } } return ['count', D.bars[0]] }
function music(t) { // hand the audio clock everything due in the next moment
  if (fake != null || D.over) return
  const ahead = t + 0.16, heat = 1 - D.foe.hp / D.foe.max
  while (sched < ahead) {
    const [kind, b] = kindAt(sched), s = Math.round((sched - b.t) / D.step), at = band.toAudio(sched + t0)
    if (sched > t - 0.03) { band.groove(D.F, s, at, kind, heat, D.round, D.step); if (kind === 'plan') for (const m of D.melody) if (m.step === s) band.pluck(D.F, cutDeg(m), at, 0.35) }
    sched = b.t + (s + 1) * D.step
  }
  cues = cues.filter((c) => { if (c.t > ahead) return true; if (c.t > t - 0.08) { const at = band.toAudio(c.t + t0); c.n.kind === 'hollow' ? band.hollow(D.F, c.n.deg, at) : band.lead(D.F, c.n.deg, at, 1, (c.n.len || 0) * D.step); if (c.n.both) band.lead(D.F, c.n.deg + 2, at, 0.7) } return false })
}

// ---------- drawing ----------
let V; V = fullCanvas($('#c'), () => {})
const ctx = V.ctx
const geo = () => { const r = Math.min(V.w * 0.36, V.h * 0.185); return [V.w / 2, V.h * 0.57, r] }
const foePos = () => [V.w / 2, V.h * 0.235]
const beatPulse = () => { if (!D) return Math.pow(1 - (performance.now() / 700 % 1), 3) * 0.5; const k = (vis / (D.step * D.F.div)) % 1; return Math.pow(1 - ((k + 1) % 1), 3) }
function txt(c, s, x, y, size, color, w = 700) { c.font = `${w} ${size}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(s, x, y) }
function mark(c, x, y, side, z, alpha = 1, hollow) {
  c.globalAlpha = alpha; c.beginPath(); if (side) { c.moveTo(x, y - z * 1.2); c.lineTo(x + z * 1.2, y); c.lineTo(x, y + z * 1.2); c.lineTo(x - z * 1.2, y); c.closePath() } else c.arc(x, y, z, 0, TAU)
  if (hollow) { c.strokeStyle = '#c6a3ff'; c.setLineDash([3, 3]); c.lineWidth = 2.5; c.stroke(); c.setLineDash([]) } else { c.fillStyle = side ? RIGHT : LEFT; c.fill() } c.globalAlpha = 1
}
function draw() {
  const c = ctx; c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); const pulse = beatPulse(), F = D ? D.F : FOES.reed
  const g = c.createLinearGradient(0, 0, 0, V.h); g.addColorStop(0, '#2a1338'); g.addColorStop(0.45, '#4a1d3d'); g.addColorStop(0.5, '#1d1028'); g.addColorStop(1, '#120a19'); c.fillStyle = g; c.fillRect(0, 0, V.w, V.h)
  // curtains and lanterns, breathing with the beat
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = V.w / 2 + s * (V.w / 2 - i * V.w * 0.045), w = V.w * 0.055; c.fillStyle = i % 2 ? '#6b1f35' : '#8a2a3f'; c.beginPath(); c.moveTo(x - w, 0); c.lineTo(x + w, 0); c.quadraticCurveTo(x + w * 0.4 + s * 16, V.h * 0.3, x + s * 26, V.h * 0.46); c.lineTo(x - w * 0.6 + s * 26, V.h * 0.46); c.closePath(); c.fill() }
  for (let i = 0; i < 5; i++) { const x = V.w * (0.18 + i * 0.16), y = 62 + Math.sin(i * 2.4) * 13 + (i === 2 ? -8 : 0), k = 0.35 + pulse * 0.4; const q = c.createRadialGradient(x, y, 2, x, y, 34); q.addColorStop(0, `rgba(255,205,120,${k})`); q.addColorStop(1, 'rgba(255,170,90,0)'); c.fillStyle = q; c.fillRect(x - 36, y - 36, 72, 72); c.fillStyle = '#ffcf87'; c.beginPath(); c.ellipse(x, y, 7, 9, 0, 0, TAU); c.fill() }
  const [px, py] = foePos(); const sp = c.createRadialGradient(px, py, 20, px, py, V.w * 0.55); sp.addColorStop(0, F.color + '38'); sp.addColorStop(1, F.color + '00'); c.fillStyle = sp; c.fillRect(0, 0, V.w, V.h * 0.5)
  c.save(); c.translate(shake.x, shake.y)
  if (!D) { ['waltz', 'liar', 'reed'].forEach((id, i) => mask(c, V.w * (0.22 + i * 0.28), V.h * (0.27 + (i === 1 ? -0.04 : 0)), Math.min(V.w * 0.13, 62), FOES[id], pulse)); parts.draw(c); c.restore(); return }
  // foe
  const hurt = clamp(1 - (vis - foeAnim.hit) * 5, 0, 1), lunge = clamp(1 - (vis - foeAnim.lunge) * 3, 0, 1), dead = D.over === 'won' ? clamp((vis - (endAt - 1.9)) * 0.9, 0, 1) : 0
  c.save(); c.globalAlpha = 1 - dead; mask(c, px + hurt * 14 * (foeAnim.side ? -1 : 1), py + lunge * 40 + dead * 60, Math.min(V.w * 0.17, V.h * 0.085), F, pulse, hurt, dead); c.restore()
  const bw = Math.min(250, V.w * 0.62); c.fillStyle = 'rgba(0,0,0,.45)'; rr(c, px - bw / 2, V.h * 0.355, bw, 9, 5); c.fillStyle = F.color; if (D.foe.hp > 0) rr(c, px - bw / 2, V.h * 0.355, Math.max(9, bw * D.foe.hp / D.foe.max), 9, 5); txt(c, F.name, px, V.h * 0.355 - 13, 14, '#ffe6b0')
  ring(c)
  // hearts, thumbs
  for (let i = 0; i < D.maxHp; i++) { txt(c, '♥', V.w / 2 + (i - (D.maxHp - 1) / 2) * 20, V.h * 0.835, 17, i < D.hp ? '#ff6a80' : 'rgba(255,255,255,.14)') }
  for (const s of [0, 1]) { const k = clamp(1 - (vis - press[s]) * 6, 0, 1), x = V.w * (s ? 0.8 : 0.2), y = V.h * 0.92; c.fillStyle = (s ? RIGHT : LEFT) + (k > 0 ? '55' : '16'); c.beginPath(); c.arc(x, y, 33 + k * 7, 0, TAU); c.fill(); mark(c, x, y, s, 9 + k * 4, 0.5 + k * 0.5) }
  for (const f of fx) {
    const q = vis - f.t
    if (f.s) { c.globalAlpha = clamp(1 - q * 1.8, 0, 1); const [X, Y] = geo(); txt(c, f.s, f.x + (f.x - X) * 0.26, f.y + (f.y - Y) * 0.26 - q * 14, 13, f.c); c.globalAlpha = 1 }
    if (f.k === 'slash' && q < 0.22) { c.save(); c.translate(px, py); c.rotate(f.a); c.globalAlpha = 1 - q / 0.22; c.fillStyle = '#fff'; const L = V.w * 0.42 * ease.outCubic(clamp(q / 0.09, 0, 1)); c.beginPath(); c.moveTo(-L, 0); c.quadraticCurveTo(0, -9 * (1 - q * 4), L, 0); c.quadraticCurveTo(0, 9 * (1 - q * 4), -L, 0); c.fill(); c.restore(); c.globalAlpha = 1 }
    if (f.k === 'final' && q < 0.9) { c.fillStyle = `rgba(255,255,255,${0.75 * (1 - q / 0.9)})`; c.fillRect(-30, py - 2 - 60 * (1 - q) * q, V.w + 60, 4 + 120 * (1 - q) * q) }
  }
  parts.draw(c); c.restore()
  for (const f of fx) if (f.k === 'flash') { const q = 1 - (vis - f.t) * 4; if (q > 0) { c.fillStyle = `rgba(255,40,70,${q * 0.3})`; c.fillRect(0, 0, V.w, V.h) } }
  if (label && vis - label.t < 1) { const q = vis - label.t; c.globalAlpha = clamp((1 - q) * 3, 0, 1); txt(c, label.s, V.w / 2, V.h * 0.412, label.size * (1 + 0.35 * Math.max(0, 1 - q * 7)), label.c, 900); c.globalAlpha = 1 }
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fill() }
function ring(c) {
  const [X, Y, r] = geo(), F = D.F, N = F.steps, b = D.now, back = b.kind === 'parry' && b.T.back
  let k = clamp((vis - b.t) / b.len, 0, 1); const ang = (s) => s / N * TAU - Math.PI / 2
  const cut = b.kind === 'cut', plan = b.kind === 'plan', tint = { count: '#ffffff', listen: F.color, parry: '#ffe6b0', plan: '#c6a3ff', cut: '#8ff0c0', rest: '#777777' }[b.kind]
  c.fillStyle = 'rgba(10,5,16,.55)'; c.beginPath(); c.arc(X, Y, r * 1.22, 0, TAU); c.fill()
  c.strokeStyle = tint + '55'; c.lineWidth = 2; for (const q of [0.8, 1]) { c.beginPath(); c.arc(X, Y, r * q, 0, TAU); c.stroke() }
  for (let s = 0; s < N; s++) { const a = ang(s), on = s % F.div === 0; c.strokeStyle = on ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.2)'; c.lineWidth = on ? 3 : 1.5; c.beginPath(); c.moveTo(X + Math.cos(a) * r * 1.08, Y + Math.sin(a) * r * 1.08); c.lineTo(X + Math.cos(a) * r * (on ? 1.17 : 1.13), Y + Math.sin(a) * r * (on ? 1.17 : 1.13)); c.stroke() }
  const pos = (s, side) => [X + Math.cos(ang(s)) * r * (side ? 1 : 0.8), Y + Math.sin(ang(s)) * r * (side ? 1 : 0.8)]
  if (b.kind === 'listen' || b.kind === 'parry') {
    for (const n of b.ph) for (const side of n.both ? [0, 1] : [n.side]) {
      const [x, y] = pos(n.s, side), tn = b.t + n.s * D.step
      if (b.kind === 'listen') {
        if (vis < tn - 0.02) continue; const q = vis - tn, a = b.T.fade ? clamp(1.25 - q * 1.1, 0, 1) : 1
        if (n.len) tail(c, X, Y, r * (side ? 1 : 0.8), ang(n.s), ang(n.s + n.len * clamp(q / (n.len * D.step), 0, 1)), side, a)
        mark(c, x, y, side, 9 + 9 * Math.max(0, 1 - q * 5), a, n.kind === 'hollow')
      } else {
        const m = b.notes.find((o) => o.deg === n.deg && o.s === (back ? N - 1 - n.s : n.s) && (o.side === (b.T.swap ? 1 - side : side)))
        if (!m) continue; const near = clamp(1 - Math.abs(m.t - vis) / 0.4, 0, 1), done = m.res && m.res !== 'held'; if (b.T.fade && !done) continue
        const col = done ? (m.res === 'perfect' ? '#8ff0c0' : m.res === 'good' ? '#ffe08a' : m.res === 'let' ? '#6a5a80' : '#ff4a60') : null
        if (n.len) tail(c, X, Y, r * (side ? 1 : 0.8), ang(n.s), ang(n.s + n.len), side, done ? 0.2 : 0.5 + (m.res === 'held' ? 0.5 : 0))
        if (col) { c.fillStyle = col; c.globalAlpha = 0.85; c.beginPath(); c.arc(x, y, 6, 0, TAU); c.fill(); c.globalAlpha = 1 } else { mark(c, x, y, side, 9 + near * 4, 0.65 + near * 0.35, n.kind === 'hollow'); if (near > 0 && m.t > vis) { c.strokeStyle = `rgba(255,255,255,${near * 0.8})`; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 13 + (1 - near) * 22, 0, TAU); c.stroke() } }
      }
    }
  }
  if (plan || cut) {
    for (let s = 0; s < N; s++) {
      if (b.guard.has(s)) { c.strokeStyle = 'rgba(255,80,100,.75)'; c.lineWidth = r * 0.2; c.beginPath(); c.arc(X, Y, r * 0.9, ang(s - 0.36), ang(s + 0.36)); c.stroke() }
      else { const [x, y] = [X + Math.cos(ang(s)) * r * 0.9, Y + Math.sin(ang(s)) * r * 0.9]; c.strokeStyle = '#8ff0c0'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 7, 0, TAU); c.stroke() }
    }
    if (cut) for (const q of D.cuts) { const a = ang(q.step); mark(c, X + Math.cos(a) * r * 0.9, Y + Math.sin(a) * r * 0.9, q.side, 10) }
  }
  // the hand
  if (back) k = (N - 1) / N - k; const ha = k * TAU - Math.PI / 2
  if (b.kind !== 'rest') { c.strokeStyle = tint; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(X + Math.cos(ha) * r * 0.42, Y + Math.sin(ha) * r * 0.42); c.lineTo(X + Math.cos(ha) * r * 1.2, Y + Math.sin(ha) * r * 1.2); c.stroke(); c.lineCap = 'butt'; c.strokeStyle = tint + '30'; c.lineWidth = r * 0.36; c.beginPath(); c.arc(X, Y, r * 0.9, ha - (back ? 0 : 0.35), ha + (back ? 0.35 : 0)); c.stroke() }
  const left = Math.ceil((b.t1 - vis) / (D.step * F.div)), word = { count: Math.max(1, Math.ceil((vis - b.t) / (D.step * F.div)) || 1), listen: 'Listen', parry: b.T?.swap ? 'Swapped!' : back ? 'Backwards!' : 'Parry', plan: 'Plan', cut: D.broken ? '…' : 'Cut', rest: 'Breathe' }[b.kind]
  txt(c, word, X, Y - 7, r * (b.kind === 'count' ? 0.36 : 0.18), tint, 900)
  if (plan || cut) { const n = cut ? D.left : D.earned; for (let i = 0; i < D.earned; i++) { c.fillStyle = i < n ? '#ffd76a' : 'rgba(255,255,255,.18)'; c.fillRect(X + (i - (D.earned - 1) / 2) * 11 - 3.5, Y + 10, 7, 15) } }
  else if (b.kind === 'parry') txt(c, D.streak > 1 ? `${D.streak} perfect` : `${left}`, X, Y + 14, 12, 'rgba(255,255,255,.5)', 600)
  const f = FIGURES[D.round % FIGURES.length], tip = plan ? `${f.name}: ${f.text}, +${f.dmg}` : D.round < 3 || b.T?.hollow || b.T?.fade || b.T?.back || b.T?.swap ? { count: F.trick, listen: b.T?.hollow ? 'Dashed notes are feints' : b.T?.fade ? 'Remember it: the marks will go' : b.T?.back ? 'It comes back in reverse' : b.T?.swap ? 'Answer on the opposite side' : 'Remember where each note falls', parry: 'Tap each side as the hand reaches it', cut: 'Tap your own rhythm through the open steps', rest: 'Parry cleaner to earn cuts' }[b.kind] : ''
  if (tip) txt(c, tip, V.w / 2, V.h * 0.795, V.w < 380 ? 12 : 13, 'rgba(255,255,255,.7)', 500)
}
function tail(c, X, Y, r, a, b, side, al) { c.globalAlpha = al * 0.7; c.strokeStyle = side ? RIGHT : LEFT; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.arc(X, Y, r, a, Math.max(a, b)); c.stroke(); c.lineCap = 'butt'; c.globalAlpha = 1 }
// Carnival masks: one face plate, a brow, eyes and a headdress each.
function mask(c, x, y, z, F, pulse, hurt = 0, dead = 0) {
  c.save(); c.translate(x, y + pulse * 5); c.rotate(Math.sin(vis * 1.1 + z) * 0.04 + dead * 0.5 + hurt * 0.08); const id = F.id, P = '#f7ead6', K = '#1d1028'
  c.fillStyle = '#0006'; c.beginPath(); c.ellipse(0, z * 1.75, z * 1.1, z * 0.2, 0, 0, TAU); c.fill()
  c.fillStyle = '#24132f'; c.beginPath(); c.moveTo(-z * 1.5, z * 1.8); c.quadraticCurveTo(-z * 0.9, z * 0.5, 0, z * 0.6); c.quadraticCurveTo(z * 0.9, z * 0.5, z * 1.5, z * 1.8); c.fill(); c.strokeStyle = F.color; c.lineWidth = 2.5; c.stroke()
  c.fillStyle = F.color; c.beginPath()
  if (id === 'reed') { for (const s of [-1, 0, 1]) { c.moveTo(s * z * 0.3 - 5, -z * 0.8); c.quadraticCurveTo(s * z * 0.6, -z * 1.6, s * z * 0.9, -z * 1.9); c.quadraticCurveTo(s * z * 0.4, -z * 1.3, s * z * 0.3 + 6, -z * 0.8) } }
  else if (id === 'drum') { c.moveTo(-z * 0.8, -z * 0.5); c.lineTo(-z * 1.5, -z * 1.3); c.lineTo(-z * 0.4, -z); c.lineTo(z * 0.4, -z); c.lineTo(z * 1.5, -z * 1.3); c.lineTo(z * 0.8, -z * 0.5) }
  else if (id === 'waltz') { for (let i = -3; i <= 3; i++) { c.moveTo(0, -z * 0.5); c.ellipse(i * z * 0.32, -z * 1.25 + Math.abs(i) * z * 0.13, z * 0.17, z * 0.5, i * 0.24, 0, TAU) } }
  else if (id === 'mirror') { for (let i = 0; i < 9; i++) { const a = Math.PI + i / 8 * Math.PI; c.moveTo(Math.cos(a - 0.12) * z, Math.sin(a - 0.12) * z); c.lineTo(Math.cos(a) * z * 1.55, Math.sin(a) * z * 1.55); c.lineTo(Math.cos(a + 0.12) * z, Math.sin(a + 0.12) * z) } }
  else if (id === 'liar') { for (const s of [-1, 1]) { c.moveTo(0, -z * 0.7); c.quadraticCurveTo(s * z * 0.9, -z * 1.7, s * z * 1.45, -z * 0.7); c.quadraticCurveTo(s * z * 0.8, -z, s * z * 0.6, -z * 0.5) } c.moveTo(z * 1.6, -z * 0.62); c.arc(z * 1.45, -z * 0.62, z * 0.15, 0, TAU); c.moveTo(-z * 1.3, -z * 0.62); c.arc(-z * 1.45, -z * 0.62, z * 0.15, 0, TAU) }
  else if (id === 'bell') { c.moveTo(-z * 1.15, z * 0.2); c.quadraticCurveTo(-z * 1.1, -z * 1.5, 0, -z * 1.55); c.quadraticCurveTo(z * 1.1, -z * 1.5, z * 1.15, z * 0.2) }
  else if (id === 'moth') { for (const s of [-1, 1]) { c.moveTo(0, 0); c.quadraticCurveTo(s * z * 1.4, -z * (1.7 + pulse * 0.3), s * z * 1.8, -z * 0.4); c.quadraticCurveTo(s * z * 1.4, z * 0.7, 0, z * 0.3) } }
  else if (id === 'crab') { for (const s of [-1, 1]) { c.moveTo(s * z * 0.6, -z * 0.4); c.quadraticCurveTo(s * z * 1.8, -z * 0.5, s * z * 1.5, -z * 1.5); c.lineTo(s * z * 1.25, -z * 1.05); c.lineTo(s * z * 0.95, -z * 1.45); c.quadraticCurveTo(s * z * 0.9, -z * 0.8, s * z * 0.5, -z * 0.7) } }
  else { for (let i = -2; i <= 2; i++) { c.moveTo(i * z * 0.36 - z * 0.16, -z * 0.7); c.lineTo(i * z * 0.42, -z * (1.7 - Math.abs(i) * 0.2)); c.lineTo(i * z * 0.36 + z * 0.16, -z * 0.7) } }
  c.fill()
  const g = c.createLinearGradient(-z, -z, z, z); g.addColorStop(0, hurt > 0.4 ? '#fff' : '#fffaf0'); g.addColorStop(1, hurt > 0.4 ? '#fff' : '#d9c3b4'); c.fillStyle = g
  c.beginPath(); c.moveTo(-z * 0.85, -z * 0.5); c.quadraticCurveTo(0, -z * 1.15, z * 0.85, -z * 0.5); c.quadraticCurveTo(z * 0.85, z * 0.5, 0, z * 1.1); c.quadraticCurveTo(-z * 0.85, z * 0.5, -z * 0.85, -z * 0.5); c.fill()
  c.fillStyle = F.color; c.globalAlpha *= 0.85; c.beginPath(); if (id === 'liar' || id === 'mirror') { c.moveTo(0, -z * 0.8); c.quadraticCurveTo(z * 0.8, -z * 0.8, z * 0.8, -z * 0.4); c.quadraticCurveTo(z * 0.8, z * 0.45, 0, z * 1.05) } else { c.moveTo(0, -z * 0.35); c.lineTo(z * 0.12, z * 0.25); c.lineTo(-z * 0.12, z * 0.25) } c.fill(); c.globalAlpha = 1 - dead
  c.fillStyle = K; for (const s of [-1, 1]) { c.save(); c.translate(s * z * 0.38, -z * 0.12); c.rotate(s * (id === 'waltz' || id === 'bell' ? 0.2 : -0.22)); c.beginPath(); c.ellipse(0, 0, z * 0.24, z * (0.13 - hurt * 0.09), 0, 0, TAU); c.fill(); c.fillStyle = F.color; c.beginPath(); c.arc(0, 0, z * 0.06, 0, TAU); c.fill(); c.fillStyle = K; c.restore() }
  c.strokeStyle = K; c.lineWidth = z * 0.07; c.lineCap = 'round'; c.beginPath(); if (hurt > 0.3 || dead) c.arc(0, z * 0.62, z * 0.12, 0, TAU); else if (id === 'liar') { c.moveTo(-z * 0.3, z * 0.5); c.quadraticCurveTo(0, z * 0.85, z * 0.34, z * 0.38) } else { c.moveTo(-z * 0.2, z * 0.55); c.quadraticCurveTo(0, z * (id === 'drum' ? 0.45 : 0.68), z * 0.2, z * 0.55) } c.stroke()
  c.strokeStyle = '#e8edf5'; c.lineWidth = z * 0.09; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * z * 1.05, z * 1.35); c.quadraticCurveTo(s * z * 1.75, z * 0.9, s * z * (1.65 + pulse * 0.1), -z * 0.1); c.stroke() }
  c.restore()
}

// ---------- loop ----------
function update(dt) {
  parts.update(dt); shake.update(dt)
  if (!D) { vis += dt; return } if (paused) return
  vis = T(); music(vis); D.update(vis - calib)
  fx = fx.filter((f) => vis - f.t < 1)
  if (endAt != null && vis > endAt) { endAt = null; ended() }
}
loop(update, draw)

// ---------- input ----------
function tapped(side, up) { if (!D || paused || D.over) return; const t = T(); if (up) return D.release(side, t - calib); press[side] = t; D.press(side, t - calib) }
const held = new Map(), cv = $('#c')
cv.addEventListener('pointerdown', (e) => { const s = e.clientX > V.w / 2 ? 1 : 0; held.set(e.pointerId, s); tapped(s) })
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, (e) => { if (held.has(e.pointerId)) { tapped(held.get(e.pointerId), true); held.delete(e.pointerId) } })
const keys = { f: 0, a: 0, ArrowLeft: 0, j: 1, l: 1, ArrowRight: 1 }
addEventListener('keydown', (e) => { if (!e.repeat && e.key in keys) tapped(keys[e.key]) }); addEventListener('keyup', (e) => { if (e.key in keys) tapped(keys[e.key], true) })
function pause() { if (!D || paused || D.over) return; paused = true; band.suspend(); $('#pause').hidden = false }
document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })
$('#unpause').onclick = async () => { $('#pause').hidden = true; await band.start(() => sfx.muted); const at = vis; t0 = (fake ?? band.clock()) + 0.4 - at; cues = []; sched = at; D.resume(at); paused = false }
$('#quit').onclick = () => { D = null; paused = false; title() }

// ---------- the night ----------
const hide = () => { for (const o of document.querySelectorAll('.overlay')) o.hidden = true }
function show(title, text, list) { hide(); $('#hist').hidden = true; $('#hist-text').textContent = ''; $('#pick-title').textContent = title; $('#pick-text').textContent = text; const h = $('#pick-list'); h.innerHTML = ''; for (const o of list) { const b = document.createElement('button'); b.className = 'choice'; b.innerHTML = o.html; b.onclick = () => { sfx.click(); o.on() }; h.appendChild(b) } $('#pick').hidden = false }
function newRun() { R = { hp: 10, max: 10, tier: 0, techs: [], beaten: [], perfect: 0, notes: 0 }; next() }
function next() {
  D = null; save.set('run', R); const all = Object.keys(FOES).filter((f) => f !== 'reed' && f !== 'maestro')
  let opts = (TIERS[R.tier] || (R.tier % 7 === 6 ? ['maestro'] : [...all].sort(() => Math.random() - 0.5).slice(0, 3))).filter((f) => R.tier >= TIERS.length || !R.beaten.includes(f)); if (!opts.length) opts = TIERS[R.tier]
  show(R.tier < TIERS.length ? `Act ${R.tier + 1} of ${TIERS.length}` : `Encore ${R.tier - TIERS.length + 1}`, `♥ ${R.hp}/${R.max}${opts.length > 1 ? ' · choose who you face' : ''}`, opts.map((id) => ({ html: `<b style="color:${FOES[id].color}">${FOES[id].name}<i>${FOES[id].bpm} bpm</i></b>${FOES[id].line}<br><small>${FOES[id].trick}</small>`, on: () => { R.foe = id; begin(id) } })))
}
function ended() {
  const d = D, s = d.stats, won = d.over === 'won', n = s.perfect + s.good + s.miss; D = null; R.perfect += s.perfect; R.notes += n
  const med = s.off.length ? [...s.off].sort((a, b) => a - b)[s.off.length >> 1] : 0
  const hist = () => { const bins = Array(15).fill(0); for (const o of s.off) bins[clamp(Math.round(o * 1000 / 16) + 7, 0, 14)]++; const m = Math.max(1, ...bins); $('#hist').innerHTML = bins.map((b, i) => `<i class="${Math.abs(i - 7) * 0.016 <= d.pw ? 'p' : ''}" style="height:${b / m * 100}%"></i>`).join(''); $('#hist').hidden = !s.off.length; $('#hist-text').textContent = s.off.length ? `early ← your timing → late · middle ${med > 0 ? '+' : ''}${Math.round(med * 1000)} ms${Math.abs(med) > 0.03 ? ' (try “Fix my timing”)' : ''}` : '' }
  if (!won) { save.del('run'); save.set('best', Math.max(save.get('best', 0), R.tier)); show('The curtain falls', `${d.F.name} takes the bow. You won ${R.tier} ${R.tier === 1 ? 'duel' : 'duels'}; ${pc(R.perfect, R.notes)} of your parries were perfect.`, [{ html: '<b>Take the stage again</b>', on: newRun }, { html: '<b>Title</b>', on: title }]); return hist() }
  R.hp = Math.min(R.max, d.hp + 3); R.beaten.push(d.id); R.tier++; save.set('best', Math.max(save.get('best', 0), R.tier)); save.set('run', R)
  const first = R.tier === TIERS.length; if (first) save.set('wins', save.get('wins', 0) + 1)
  const pool = TECHS.filter((t) => !R.techs.includes(t.id)).sort(() => Math.random() - 0.5).slice(0, 3)
  const text = `${first ? 'The Conductor puts down his baton and, very slowly, applauds. The night is yours. The crowd wants an encore. ' : ''}${pc(s.perfect, n)} perfect · best streak ${s.best} · ${s.flawless} flawless`
  show(first ? 'Standing ovation' : `${d.F.name} bows`, text, pool.length ? pool.map((t) => ({ html: `<b>${t.name}</b>${t.text}`, on: () => { R.techs.push(t.id); if (t.id === 'heart') { R.max += 3; R.hp += 3 } next() } })) : [{ html: '<b>Onward</b>', on: next }]); hist()
}
const pc = (a, b) => (b ? Math.round(a / b * 100) : 0) + '%'
function title() { D = null; hide(); const b = save.get('best', 0), run = save.get('run', null); $('#best').textContent = b ? `Most duels won ${b} · ovations ${save.get('wins', 0)}` : ''; $('#resume').hidden = !run; if (run) $('#resume').textContent = `Continue · duel ${run.tier + 1}`; $('#title').hidden = false }
$('#play').onclick = () => { band.start(() => sfx.muted); if (!save.get('taught', false)) { save.set('taught', true); $('#help').hidden = false; $('#help-close').onclick = newRun } else newRun() }
$('#resume').onclick = () => { R = save.get('run', null); next() }
$('#how').onclick = () => { $('#help').hidden = false; $('#help-close').onclick = () => { $('#help').hidden = true } }
// calibration
let cal = null
$('#cal').onclick = async () => { await band.start(() => sfx.muted); $('#calib').hidden = false; const s = band.clock() + 0.6; cal = { s, i: 0, taps: [] }; const go = () => { if (!cal) return; while (cal.s + cal.i * 0.6 < band.clock() + 0.3) band.click(band.toAudio(cal.s + cal.i++ * 0.6), cal.i % 4 === 1); setTimeout(go, 80) }; go(); $('#cal-text').textContent = `Current correction: ${Math.round(calib * 1000)} ms` }
$('#tap').addEventListener('pointerdown', () => { if (!cal) return; const d = (band.clock() - cal.s) / 0.6, o = (d - Math.round(d)) * 0.6; cal.taps.push(o); const l = cal.taps.slice(-12).sort((a, b) => a - b), m = l[l.length >> 1]; if (cal.taps.length >= 8) { calib = clamp(m, -0.15, 0.25); save.set('calib', calib) } $('#cal-text').textContent = cal.taps.length < 8 ? `${8 - cal.taps.length} more` : `Correction saved: ${Math.round(calib * 1000)} ms` })
$('#cal-done').onclick = () => { cal = null; $('#calib').hidden = true }
$('#mute').onclick = (e) => { e.currentTarget.textContent = sfx.toggle() ? '🔇' : '🔊'; band.volume() }
$('#mute').textContent = sfx.muted ? '🔇' : '🔊'
title()
window.__parry = { get D() { return D }, get R() { return R }, set clock(v) { fake = v }, get t() { return T() }, tapped, begin, newRun, update, get calib() { return calib } }
