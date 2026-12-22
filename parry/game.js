import { $, fullCanvas, loop, store, Particles, Shake, sfx, buzz, offline, installButton, clamp, ease } from '../shared/core.js'
import { renderMap } from '../shared/map.js'
import { Duel, FOES, TECHS, FIGURES, MANNERS, riffCost, fit } from './duel.js'
import * as U from './run.js'
import * as band from './band.js'

offline('../')
installButton($('#install'))
for (const id in FOES) FOES[id].id = id
const save = store('parry-night'), old = store('parry-song')
const TAU = Math.PI * 2, LEFT = '#ffb45c', RIGHT = '#5cc8ff'
const parts = new Particles(), shake = new Shake()
let R = null, D = null, t0 = 0, vis = 0, sched = 0, cues = [], fx = [], foeAnim = { hit: -9, lunge: -9, side: 0 }, press = [-9, -9], label = null, endAt = null, paused = false
let calib = save.get('calib', old.get('calib', 0)), song = null, tuned = 0, fake = null // fake: a hand-cranked clock for tests
const T = () => (fake ?? band.clock()) - t0
const say = (s, c = '#fff', size = 24) => { label = { s, c, size, t: vis } }

// ---------- a duel ----------
let peekAt = 0
const act = () => (R ? R.act : 1)
async function begin(id, o) {
  hide(); song = null; if (fake == null) await band.start(() => sfx.muted); vis = 0
  t0 = (fake ?? band.clock()) + 0.5; sched = 0; cues = []; fx = []; endAt = null; paused = false; label = null; tuned = 0; foeAnim.hit = foeAnim.lunge = -9; press = [-9, -9]
  D = null; D = new Duel(id, { ...(o || { hp: R.hp, maxHp: R.max, techs: R.techs, riffs: R.riffs }), seed: (Math.random() * 1e9) | 0, on })
}
const voice = (from) => ({ ...FOES[from], root: D.F.root, scale: D.F.scale })
function on(k, e) {
  const [X, Y, r] = geo()
  const at = (s, side, q = 1) => { const a = s / D.F.steps * TAU - Math.PI / 2, rr = r * (side ? 1 : 0.8) * q; return [X + Math.cos(a) * rr, Y + Math.sin(a) * rr] }
  if (k === 'cue') { for (const n of e.ph) for (const _ of n.both ? [0, 1] : [0]) if (!_) cues.push({ t: e.t + n.s * e.step, n }); return }
  if (!D) return
  if (k === 'perfect' || k === 'good') { band.clang(D.F, e.deg, k === 'perfect'); const p = at(e.s, e.side); parts.burst(...p, k === 'perfect' ? 16 : 6, { color: [e.side ? RIGHT : LEFT, '#fff'], speed: k === 'perfect' ? 260 : 130, life: 0.4, size: 3 }); if (k === 'perfect') { parts.ring(...p, { color: '#fff', size: 26, life: 0.3 }); buzz(12) } fx.push({ t: vis, x: p[0], y: p[1], s: k === 'perfect' ? 'perfect' : e.off < 0 ? 'early' : 'late', c: k === 'perfect' ? '#8ff0c0' : '#ffe08a' }) }
  if (k === 'unison') { band.clang(D.F, e.deg, true); const p = at(e.s, e.side); parts.burst(...p, 12, { color: ['#fff', '#ffd76a'], speed: 170, life: 0.4 }); parts.ring(...p, { color: '#ffd76a', size: 22, life: 0.3 }); buzz(10) }
  if (k === 'lostit') { band.clank(); say('lost the tune', '#b9a9c9', 18) }
  if (k === 'duet') { say('DUET!', '#ffd76a', 40); band.flourish(D.F); parts.ring(X, Y, { color: '#ffd76a', size: r * 1.6, life: 0.7, width: 8 }); parts.burst(X, Y, 50, { color: ['#ffd76a', '#fff', D.F.color], speed: 380, life: 0.9 }); shake.add(7); buzz(50) }
  if (k === 'choose') { sfx.click(); buzz(8) } if (k === 'dropped') say('dropped one', '#ff9aa6', 18)
  if (k === 'released') { band.clang(D.F, e.deg, true); const p = at(e.s + e.len, e.side); parts.burst(...p, 14, { color: '#fff', speed: 200, life: 0.35 }) }
  if (k === 'wound') { band.thud(); shake.add(12); buzz(70); fx.push({ k: 'flash', t: vis, c: '#ff3a50' }); foeAnim.lunge = vis }
  if (k === 'grace') { band.clank(); say('grace', '#c6a3ff', 20) }
  if (k === 'fooled') say('a feint!', '#c6a3ff'); if (k === 'spoil') say(e.kind === 'hold' && !e.spoiled ? 'let go too soon' : 'tapped at nothing', '#ff9aa6', 20)
  if (k === 'answered') { if (e.flawless) { say('FLAWLESS', '#8ff0c0', 34); parts.ring(X, Y, { color: '#8ff0c0', size: r * 1.3, life: 0.6 }) } else if (!e.earned) say('no opening', '#ff9aa6') }
  if (k === 'cut') {
    foeAnim.hit = vis; foeAnim.side = e.side ?? 0; shake.add(3 + e.d * 1.2); buzz(10 + e.d * 4); const [fx0, fy0] = foePos()
    parts.text(fx0 + (Math.random() - 0.5) * 90, fy0 - 10, String(e.d), { color: e.d >= 4 ? '#ffd76a' : '#fff', size: 17 + e.d * 2.4, life: 0.9 })
    parts.burst(fx0, fy0, 8 + e.d * 3, { color: [D.F.color, '#fff'], speed: 260, life: 0.5 })
    if (e.echo) band.lead(voice('mirror'), e.deg, band.now(), 0.7)
    if (e.clean) { band.flourish(voice(e.clean.from)); say(e.clean.name, FOES[e.clean.from].color, 30); parts.ring(fx0, fy0, { color: FOES[e.clean.from].color, size: 120, life: 0.5, width: 7 }) }
    if (e.step != null) { e.riff ? band.lead(voice(e.riff.from), e.deg, band.now(), 1.3) : band.pluck(D.F, cutDeg(e)); band.clang(D.F, 0, false); fx.push({ k: 'slash', t: vis, side: e.side, a: (e.side ? 1 : -1) * (0.5 + Math.random() * 0.4) }) }
    if (e.figure) { band.flourish(D.F); say(e.figure.name, '#ffd76a', 30) } if (e.thorn) parts.text(fx0, fy0 + 24, 'thorns', { color: '#8ff0c0', size: 13 })
  }
  if (k === 'guarded') { band.clank(); say('guarded', '#ff9aa6', 20) } if (k === 'fumble') { band.clank(); say('off the beat', '#ff9aa6', 24); shake.add(5) } if (k === 'spent') say('no cuts left', '#aaa', 18)
  if (k === 'heal') parts.text(X, Y + r + 30, '+1 ♥', { color: '#ff8aa5' })
  if (k === 'over') { band.finale(D.F, e === 'won'); endAt = vis + 1.9; shake.add(18); if (e === 'won') { const [a, b] = foePos(); parts.burst(a, b, 70, { color: [D.F.color, '#fff', '#ffd76a'], speed: 420, life: 1.1, size: 5 }); fx.push({ k: 'final', t: vis }) } }
}
const cutDeg = (c) => Math.floor(c.step * 9 / D.F.steps) // later in the bar rings higher
function kindAt(t) { for (let i = D.bars.length - 1; i >= 0; i--) { const b = D.bars[i]; if (t >= b.t - 1e-6) { if (t < b.t1 - 1e-6) return [b.kind, b]; const k = { count: 'listen', rest: 'listen', cut: 'listen', listen: 'parry', plan: 'cut', parry: 'plan' }[b.kind]; return [k, { t: b.t1, step: k === 'listen' ? D.nextStep : b.step }] } } return ['count', D.bars[0]] }
function music(t) { // hand the audio clock everything due in the next moment
  const l = D.now; if (l.kind === 'listen') for (const n of l.ph) { const q = l.t + n.s * l.step; if (q > tuned && q <= t && n.kind !== 'hollow') { tuned = q; buzz(9) } } // their notes, through your thumbs
  if (fake != null || D.over) return
  const ahead = t + 0.16, heat = 1 - D.foe.hp / D.foe.max
  while (sched < ahead) {
    const [kind, b] = kindAt(sched), s = Math.round((sched - b.t) / b.step), at = band.toAudio(sched + t0)
    if (sched > t - 0.03) { band.groove(D.F, s, at, kind, heat, D.round, b.step); const f = D.riffs[D.sel]; if (kind === 'plan' && f) for (const n of fit(f, D.F.steps)) if (n.s === s) band.lead(voice(f.from), n.deg, at, 0.4) }
    sched = b.t + (s + 1) * b.step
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
  scene(c, D || song || R ? act() : 1, pulse)
  const [px, py] = foePos(); const sp = c.createRadialGradient(px, py, 20, px, py, V.w * 0.55); sp.addColorStop(0, F.color + '38'); sp.addColorStop(1, F.color + '00'); c.fillStyle = sp; c.fillRect(0, 0, V.w, V.h * 0.5)
  crowd(c, pulse); c.save(); c.translate(shake.x, shake.y)
  if (song) { drawSong(c, pulse); parts.draw(c); c.restore(); return }
  if (!D && $('#pick').classList.contains('peek') && !$('#pick').hidden) { const F = FOES[R.foe.id], z = Math.min(V.w * 0.2, V.h * 0.12), y = V.h * 0.3, e = ease.outCubic(clamp((performance.now() - peekAt) / 450, 0, 1)); c.globalAlpha = e; if (R.foe.id === 'duo') { mask(c, V.w / 2 - z, y + (1 - e) * 60, z * 0.8, F, pulse, 0, 0, [0, null]); mask(c, V.w / 2 + z, y + (1 - e) * 60, z * 0.8, { ...F, color: RIGHT }, pulse, 0, 0, [null, 0]) } else mask(c, V.w / 2, y + (1 - e) * 60, z, F, pulse); c.globalAlpha = 1; parts.draw(c); c.restore(); return }
  if (!D) { ['waltz', 'liar', 'reed'].forEach((id, i) => mask(c, V.w * (0.22 + i * 0.28), V.h * (0.27 + (i === 1 ? -0.04 : 0)), Math.min(V.w * 0.13, 62), FOES[id], pulse, 0, 0, [0, 0])); parts.draw(c); c.restore(); return }
  // foe
  const hurt = clamp(1 - (vis - foeAnim.hit) * 5, 0, 1), lunge = clamp(1 - (vis - foeAnim.lunge) * 3, 0, 1), dead = D.over === 'won' ? clamp((vis - (endAt - 1.9)) * 0.9, 0, 1) : 0
  const sw = [0, 1].map((side) => { if (D.now.kind !== 'parry') return 0; let a = 0; for (const n of D.now.notes) { if (n.side !== side || (n.kind === 'hollow' && n.t < vis)) continue; const q = n.t - vis; if (q >= 0 && q < 0.42) a = -Math.sin((1 - q / 0.42) * Math.PI * 0.62); else if (q < 0 && q > -0.2) return 1 + q * 4 } return a })
  c.save(); c.globalAlpha = 1 - dead; { const mx = px + hurt * 14 * (foeAnim.side ? -1 : 1), my = py + lunge * 40 + dead * 60, z = Math.min(V.w * 0.17, V.h * 0.085); if (D.id === 'duo') { mask(c, mx - z * 1.25, my + z * 0.2, z * 0.8, F, pulse, hurt, dead, [sw[0], null]); mask(c, mx + z * 1.25, my + z * 0.2, z * 0.8, { ...F, color: RIGHT }, pulse, hurt, dead, [null, sw[1]]) } else mask(c, mx, my, z, F, pulse, hurt, dead, sw) } c.restore()
  const bw = Math.min(250, V.w * 0.62); c.fillStyle = 'rgba(0,0,0,.45)'; rr(c, px - bw / 2, V.h * 0.355, bw, 9, 5); c.fillStyle = F.color; if (D.foe.hp > 0) rr(c, px - bw / 2, V.h * 0.355, Math.max(9, bw * D.foe.hp / D.foe.max), 9, 5); txt(c, F.name + (D.borrow ? ' ★' : ''), px, V.h * 0.355 - 13, 14, '#ffe6b0')
  ring(c)
  // hearts, thumbs
  for (let i = 0; i < D.maxHp; i++) { txt(c, '♥', V.w / 2 + (i - (D.maxHp - 1) / 2) * 20, V.h * 0.835, 17, i < D.hp ? '#ff6a80' : 'rgba(255,255,255,.14)') }
  if (D.shield) txt(c, '🔔', V.w / 2 + D.maxHp * 10 + 14, V.h * 0.835, 14, '#fff')
  if (D.now.kind === 'plan' && !D.over) cards(c)
  else for (const s of [0, 1]) { const k = clamp(1 - (vis - press[s]) * 6, 0, 1), x = V.w * (s ? 0.8 : 0.2), y = V.h * 0.92; c.fillStyle = (s ? RIGHT : LEFT) + (k > 0 ? '55' : '16'); c.beginPath(); c.arc(x, y, 33 + k * 7, 0, TAU); c.fill(); mark(c, x, y, s, 9 + k * 4, 0.5 + k * 0.5) }
  for (const s of [0, 1]) { const q = (vis - press[s]) / 0.2; if (q >= 0 && q < 1 && D.now.kind !== 'plan') blade(c, s, q, px, py) }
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
// Your sword: a crescent from your thumb, round the ring, to their guard.
function blade(c, side, q, px, py) {
  const k = side ? 1 : -1, x0 = V.w / 2 + k * V.w * 0.3, y0 = V.h * 0.9, x2 = px + k * V.w * 0.13, y2 = py + V.h * 0.07, cx = V.w / 2 + k * V.w * 0.64, cy = V.h * 0.52, pt = (t) => [(1 - t) ** 2 * x0 + 2 * t * (1 - t) * cx + t * t * x2, (1 - t) ** 2 * y0 + 2 * t * (1 - t) * cy + t * t * y2]
  const a = ease.outCubic(clamp(q * 1.8, 0, 1)), tail0 = ease.outCubic(clamp(q * 1.8 - 0.55, 0, 1)); c.lineCap = 'round'; for (const [w, col] of [[13, (side ? RIGHT : LEFT) + '66'], [4, '#ffffff']]) { c.strokeStyle = col; c.globalAlpha = 1 - q * q; for (let i = 0; i < 12; i++) { const u = tail0 + (a - tail0) * i / 12, v = tail0 + (a - tail0) * (i + 1) / 12; c.lineWidth = w * (0.15 + 0.85 * i / 12); c.beginPath(); c.moveTo(...pt(u)); c.lineTo(...pt(v)); c.stroke() } } c.globalAlpha = 1; c.lineCap = 'butt'
}
// The moves you can pick while they set their guard.
const slots = () => { const n = 1 + D.riffs.length, w = Math.min(128, (V.w - 16) / n), x = V.w / 2 - w * n / 2; return Array.from({ length: n }, (_, i) => ({ i: i - 1, x: x + i * w + 3, w: w - 6, y: V.h * 0.862, h: V.h * 0.125 })) }
function cards(c) {
  for (const o of slots()) {
    const f = D.riffs[o.i], ok = D.canPlay(o.i), on = D.sel === o.i, col = f ? FOES[f.from].color : '#ffd76a'; c.globalAlpha = ok ? 1 : 0.35
    c.fillStyle = on ? col + '3c' : '#ffffff10'; rr(c, o.x, o.y, o.w, o.h, 12); c.strokeStyle = on ? col : '#ffffff30'; c.lineWidth = on ? 3 : 1.5; c.beginPath(); c.roundRect(o.x, o.y, o.w, o.h, 12); c.stroke()
    const m = o.x + o.w / 2, L = (f ? f.name : 'Improvise').split(' '); L.forEach((l, i) => { let z = 13; c.font = `800 ${z}px system-ui`; while (z > 8 && c.measureText(l).width > o.w - 8) c.font = `800 ${--z}px system-ui`; txt(c, l, m, o.y + 15 + i * 14, z, col, 800) })
    const y = o.y + o.h - 30, bw = o.w - 18; if (f) { c.strokeStyle = '#ffffff40'; c.lineWidth = 1; c.beginPath(); c.moveTo(o.x + 9, y); c.lineTo(o.x + 9 + bw, y); c.stroke() }
    if (f) for (const n of fit(f, D.F.steps)) { const blocked = D.guard.has(n.s) && f.from !== 'drum'; mark(c, o.x + 9 + bw * (n.s + 0.3) / D.F.steps, y, n.side, 3.6, blocked ? 0.3 : 1) } else txt(c, 'your own rhythm', m, y - 4, 9, '#ffffffa0', 500)
    txt(c, f ? `${D.cost(o.i)} breath${f.up ? ` · +${f.up}` : ''}` : 'up to 5', m, o.y + o.h - 12, 11, ok ? '#fff' : '#ff9aa6', 600); c.globalAlpha = 1
  }
}
// Three stages: canal, theatre, roof.
let stars = Array.from({ length: 60 }, (_, i) => [(i * 0.6180339) % 1, (i * 0.3819 * 1.7) % 0.44, 0.6 + (i % 5) * 0.3])
function scene(c, a, pulse) {
  const sky = [['#0d1b3a', '#1f4460', '#0d1a26', '#080f18'], ['#2a1338', '#4a1d3d', '#1d1028', '#120a19'], ['#130a2e', '#5a2350', '#170d26', '#0d0716']][a], g = c.createLinearGradient(0, 0, 0, V.h); g.addColorStop(0, sky[0]); g.addColorStop(0.46, sky[1]); g.addColorStop(0.5, sky[2]); g.addColorStop(1, sky[3]); c.fillStyle = g; c.fillRect(0, 0, V.w, V.h); const H = V.h * 0.46
  if (a !== 1) { for (const [x, y, z] of stars) { c.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(vis * z + x * 20)); c.fillStyle = '#fff'; c.fillRect(x * V.w, y * V.h, z * 1.6, z * 1.6) } c.globalAlpha = 1 }
  if (a === 0) {
    c.fillStyle = '#ffeec0'; c.beginPath(); c.arc(V.w * 0.2, V.h * 0.15, 24, 0, TAU); c.fill(); c.fillStyle = '#ffeec018'; c.beginPath(); c.arc(V.w * 0.2, V.h * 0.15, 40 + pulse * 8, 0, TAU); c.fill()
    for (let i = 0; i < 8; i++) { const w = V.w / 7, x = i * w - w * 0.4, h = V.h * (0.13 + 0.09 * Math.abs(Math.sin(i * 2.7))), y = H - h; c.fillStyle = i % 2 ? '#132a42' : '#183450'; c.fillRect(x, y, w * 0.98, h); c.beginPath(); c.moveTo(x - 4, y); c.lineTo(x + w * 0.5, y - 20 - i % 3 * 8); c.lineTo(x + w + 3, y); c.fill(); for (let k = 0; k < 6; k++) { const lit = Math.sin(i * 5 + k * 3 + Math.floor(vis * 1.6)) > 0.1; c.fillStyle = lit ? `rgba(255,205,120,${0.45 + pulse * 0.5})` : '#0c1c2e'; c.fillRect(x + w * (0.2 + (k % 2) * 0.38), y + 14 + (k >> 1) * 26, w * 0.2, 13) } }
    for (let i = 0; i < 9; i++) { c.strokeStyle = `rgba(255,215,140,${0.05 + pulse * 0.07})`; c.lineWidth = 2; const y = H + 12 + i * i * 4, q = Math.sin(vis * 1.4 + i) * 20; c.beginPath(); c.moveTo(V.w * 0.1 + q, y); c.lineTo(V.w * 0.9 + q, y); c.stroke() }
  } else if (a === 1) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = V.w / 2 + s * (V.w / 2 - i * V.w * 0.045), w = V.w * 0.055; c.fillStyle = i % 2 ? '#6b1f35' : '#8a2a3f'; c.beginPath(); c.moveTo(x - w, 0); c.lineTo(x + w, 0); c.quadraticCurveTo(x + w * 0.4 + s * 16, V.h * 0.3, x + s * 26, H); c.lineTo(x - w * 0.6 + s * 26, H); c.closePath(); c.fill() }
  else {
    const X = V.w / 2, Y = V.h * 0.2, q = V.w * 0.36; c.fillStyle = '#ffe6b01c'; c.beginPath(); c.arc(X, Y, q, 0, TAU); c.fill(); c.strokeStyle = '#ffe6b050'; c.lineWidth = 3; c.stroke(); for (let i = 0; i < 12; i++) { const b = i * TAU / 12; c.beginPath(); c.moveTo(X + Math.cos(b) * q * 0.88, Y + Math.sin(b) * q * 0.88); c.lineTo(X + Math.cos(b) * q * 0.96, Y + Math.sin(b) * q * 0.96); c.stroke() }
    for (let i = 0; i < 15; i++) { const w = V.w / 15, d = Math.abs(i - 7) / 7, h = V.h * (0.06 + d * 0.15) * (0.85 + 0.25 * pulse * Math.abs(Math.sin(i * 1.9 + Math.floor(vis * 2)))), x = i * w; const k = c.createLinearGradient(x, 0, x + w, 0); k.addColorStop(0, '#6a4a2a'); k.addColorStop(0.4, '#e8c07a'); k.addColorStop(1, '#4a2f1c'); c.fillStyle = k; c.fillRect(x + 1, H - h, w - 2, h); c.fillStyle = '#1a0d1e'; c.fillRect(x + w * 0.3, H - h * 0.35, w * 0.4, 7) }
  }
  if (a < 2) for (let i = 0; i < 5; i++) { const x = V.w * (0.18 + i * 0.16), y = 62 + Math.sin(i * 2.4) * 13 + (i === 2 ? -8 : 0), k = 0.35 + pulse * 0.4, q = c.createRadialGradient(x, y, 2, x, y, 34); q.addColorStop(0, `rgba(255,205,120,${k})`); q.addColorStop(1, 'rgba(255,170,90,0)'); c.fillStyle = q; c.fillRect(x - 36, y - 36, 72, 72); c.fillStyle = '#ffcf87'; c.beginPath(); c.ellipse(x, y, 7, 9, 0, 0, TAU); c.fill() }
}
function crowd(c, pulse) { // they lean in when you are playing well
  const hot = D ? clamp(D.streak / 8, 0, 1) : 0.3; for (let i = 0; i < 17; i++) { const x = (i + 0.5) / 17 * V.w, h = Math.abs(Math.sin(i * 7.3)), y = V.h * 0.475 + h * 9 - pulse * (3 + hot * 13) * (i % 2 ? 1 : 0.55); c.fillStyle = i % 2 ? '#0b0713' : '#140c20'; c.beginPath(); c.arc(x, y, 10 + h * 4, 0, TAU); c.fill(); c.fillRect(x - 15, y + 8, 30, 30); if (hot > 0.5 && i % 3 === 0) { c.strokeStyle = '#140c20'; c.lineWidth = 5; c.beginPath(); c.moveTo(x + 8, y + 12); c.lineTo(x + 15, y - 12 - pulse * 9); c.stroke() } }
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
      const [x, y] = pos(n.s, side), tn = b.t + n.s * b.step
      if (b.kind === 'listen') {
        if (vis < tn - 0.02) continue; const q = vis - tn, a = b.T.fade ? clamp(1.25 - q * 1.1, 0, 1) : 1
        if (n.len) tail(c, X, Y, r * (side ? 1 : 0.8), ang(n.s), ang(n.s + n.len * clamp(q / (n.len * b.step), 0, 1)), side, a)
        { const sung = b.uni.has(b.ph.indexOf(n) * 2 + side); if (sung) { c.strokeStyle = '#ffd76a'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 15, 0, TAU); c.stroke() } mark(c, x, y, side, 9 + 9 * Math.max(0, 1 - q * 5), sung ? 1 : a, n.kind === 'hollow') }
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
    const f = cut ? b.riff : D.riffs[D.sel]
    if (f) for (const n of cut ? b.notes : fit(f, N)) { const [x, y] = [X + Math.cos(ang(n.s)) * r * 0.9, Y + Math.sin(ang(n.s)) * r * 0.9]; if (!cut) { mark(c, x, y, n.side, 8, 0.75); continue } if (n.res) { if (n.res === 'miss') { c.fillStyle = '#ff4a60'; c.beginPath(); c.arc(x, y, 6, 0, TAU); c.fill() } continue } const near = clamp(1 - Math.abs(n.t - vis) / 0.4, 0, 1); mark(c, x, y, n.side, 8 + near * 4, D.broken ? 0.2 : 0.6 + near * 0.4); if (near > 0 && n.t > vis && !D.broken) { c.strokeStyle = `rgba(255,255,255,${near * 0.8})`; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 13 + (1 - near) * 22, 0, TAU); c.stroke() } }
    if (cut) for (const q of D.cuts) { const a = ang(q.step); mark(c, X + Math.cos(a) * r * 0.9, Y + Math.sin(a) * r * 0.9, q.side, 10) }
  }
  // the hand
  if (back) k = (N - 1) / N - k; const ha = k * TAU - Math.PI / 2
  if (b.kind !== 'rest') { c.strokeStyle = tint; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(X + Math.cos(ha) * r * 0.42, Y + Math.sin(ha) * r * 0.42); c.lineTo(X + Math.cos(ha) * r * 1.2, Y + Math.sin(ha) * r * 1.2); c.stroke(); c.lineCap = 'butt'; c.strokeStyle = tint + '30'; c.lineWidth = r * 0.36; c.beginPath(); c.arc(X, Y, r * 0.9, ha - (back ? 0 : 0.35), ha + (back ? 0.35 : 0)); c.stroke() }
  const word = { count: Math.max(1, Math.ceil((vis - b.t) / (b.step * F.div)) || 1), listen: { new: 'Listen', again: 'Again', moved: 'Changed', yours: 'Yours!' }[b.mood], parry: b.T?.swap ? 'Swapped!' : back ? 'Backwards!' : 'Parry', plan: 'Choose', cut: D.broken ? '…' : b.riff ? 'Perform' : 'Cut', rest: 'Breathe' }[b.kind]
  txt(c, word, X, Y - 9, r * (b.kind === 'count' ? 0.36 : 0.18), tint, 900)
  if (b.kind !== 'count') { const n = D.cap, w = Math.min(10, r * 1.15 / n); for (let i = 0; i < n; i++) { c.fillStyle = i < D.breath ? '#ffd76a' : 'rgba(255,255,255,.14)'; rr(c, X + (i - (n - 1) / 2) * w - w * 0.35, Y + 9, w * 0.7, 12, 2) } txt(c, 'breath', X, Y + 31, 10, 'rgba(255,255,255,.45)', 600) }
  if (b.quote) txt(c, b.quote.name, X, Y - r * 0.42, 13, '#ffd76a')
  const f = FIGURES[D.round % FIGURES.length], m = D.riffs[D.sel], tip = { count: F.trick, listen: b.quote ? 'He has been writing you down. Tap along!' : b.broke ? 'Lost it. Get ready to parry' : b.T?.hollow && b.mood !== 'again' ? 'Dashed notes are feints' : b.mood === 'again' ? 'Same tune, maybe one note more. Tap along!' : b.mood === 'moved' ? 'Careful: one note has moved' : 'Remember where each note falls', parry: b.T?.swap ? 'Answer on the opposite side' : back ? 'It comes back in reverse' : b.T?.fade ? 'From memory' : D.round < 3 ? 'Tap each side as the hand reaches it' : '', plan: m ? `${MANNERS[m.from][0]}: ${MANNERS[m.from][1]}` : `${f.name}: ${f.text}, +${f.dmg}`, cut: b.riff ? '' : D.round < 4 ? 'Tap your own rhythm through the open steps' : '', rest: 'Parry cleaner to get your breath' }[b.kind]
  if (tip) txt(c, tip, V.w / 2, V.h * 0.795, V.w < 380 ? 12 : 13, 'rgba(255,255,255,.7)', 500)
}
function tail(c, X, Y, r, a, b, side, al) { c.globalAlpha = al * 0.7; c.strokeStyle = side ? RIGHT : LEFT; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.arc(X, Y, r, a, Math.max(a, b)); c.stroke(); c.lineCap = 'butt'; c.globalAlpha = 1 }
// Carnival masks: one face plate, a brow, eyes and a headdress each.
function mask(c, x, y, z, F, pulse, hurt = 0, dead = 0, sw = [0, 0]) {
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
  else if (id === 'hiccup') { c.moveTo(-z * 0.5, -z * 0.7); c.lineTo(z * 0.1 + pulse * z * 0.2, -z * (1.9 + pulse * 0.25)); c.lineTo(z * 0.6, -z * 0.75); c.moveTo(z * 0.32 + pulse * z * 0.2, -z * (1.95 + pulse * 0.3)); c.arc(z * 0.1 + pulse * z * 0.2, -z * (1.95 + pulse * 0.3), z * 0.2, 0, TAU) }
  else if (id === 'cuckoo') { c.moveTo(-z * 1.25, -z * 0.55); c.lineTo(0, -z * 1.7); c.lineTo(z * 1.25, -z * 0.55); c.lineTo(z * 0.95, -z * 0.45); c.lineTo(-z * 0.95, -z * 0.45); c.moveTo(z * 0.2, -z * 1.75); c.ellipse(0, -z * (1.75 + pulse * 0.25), z * 0.24, z * 0.18, 0, 0, TAU); c.moveTo(z * 0.2, -z * (1.8 + pulse * 0.25)); c.lineTo(z * 0.48, -z * (1.72 + pulse * 0.25)); c.lineTo(z * 0.2, -z * (1.65 + pulse * 0.25)) }
  else if (id === 'duo') { for (let i = 0; i < 7; i++) { const a = Math.PI * (1.12 + i * 0.127); c.moveTo(Math.cos(a - 0.1) * z * 0.9, Math.sin(a - 0.1) * z * 0.9); c.lineTo(Math.cos(a) * z * (1.3 + (i % 2) * 0.25), Math.sin(a) * z * (1.3 + (i % 2) * 0.25)); c.lineTo(Math.cos(a + 0.1) * z * 0.9, Math.sin(a + 0.1) * z * 0.9) } }
  else if (id === 'metro') { c.moveTo(-z * 1.05, -z * 0.35); c.lineTo(-z * 0.42, -z * 1.95); c.lineTo(z * 0.42, -z * 1.95); c.lineTo(z * 1.05, -z * 0.35) }
  else { for (let i = -2; i <= 2; i++) { c.moveTo(i * z * 0.36 - z * 0.16, -z * 0.7); c.lineTo(i * z * 0.42, -z * (1.7 - Math.abs(i) * 0.2)); c.lineTo(i * z * 0.36 + z * 0.16, -z * 0.7) } }
  c.fill()
  if (id === 'metro') { const a = D && D.id === 'metro' ? Math.sin(vis / (D.step * F.div) * Math.PI) * 0.55 : 0; c.save(); c.translate(0, -z * 0.6); c.rotate(a); c.fillStyle = '#fff1d0'; c.fillRect(-2, -z * 1.6, 4, z * 1.6); c.beginPath(); c.arc(0, -z * 1.1, z * 0.14, 0, TAU); c.fill(); c.restore() }
  const g = c.createLinearGradient(-z, -z, z, z); g.addColorStop(0, hurt > 0.4 ? '#fff' : '#fffaf0'); g.addColorStop(1, hurt > 0.4 ? '#fff' : '#d9c3b4'); c.fillStyle = g
  c.beginPath(); c.moveTo(-z * 0.85, -z * 0.5); c.quadraticCurveTo(0, -z * 1.15, z * 0.85, -z * 0.5); c.quadraticCurveTo(z * 0.85, z * 0.5, 0, z * 1.1); c.quadraticCurveTo(-z * 0.85, z * 0.5, -z * 0.85, -z * 0.5); c.fill()
  c.fillStyle = F.color; c.globalAlpha *= 0.85; c.beginPath(); if (id === 'liar' || id === 'mirror') { c.moveTo(0, -z * 0.8); c.quadraticCurveTo(z * 0.8, -z * 0.8, z * 0.8, -z * 0.4); c.quadraticCurveTo(z * 0.8, z * 0.45, 0, z * 1.05) } else { c.moveTo(0, -z * 0.35); c.lineTo(z * 0.12, z * 0.25); c.lineTo(-z * 0.12, z * 0.25) } c.fill(); c.globalAlpha = 1 - dead
  c.fillStyle = K; for (const s of [-1, 1]) { c.save(); c.translate(s * z * 0.38, -z * 0.12); c.rotate(s * (id === 'waltz' || id === 'bell' ? 0.2 : -0.22)); c.beginPath(); c.ellipse(0, 0, z * 0.24, z * (0.13 - hurt * 0.09), 0, 0, TAU); c.fill(); c.fillStyle = F.color; c.beginPath(); c.arc(0, 0, z * 0.06, 0, TAU); c.fill(); c.fillStyle = K; c.restore() }
  c.strokeStyle = K; c.lineWidth = z * 0.07; c.lineCap = 'round'; c.beginPath(); if (hurt > 0.3 || dead) c.arc(0, z * 0.62, z * 0.12, 0, TAU); else if (id === 'liar') { c.moveTo(-z * 0.3, z * 0.5); c.quadraticCurveTo(0, z * 0.85, z * 0.34, z * 0.38) } else { c.moveTo(-z * 0.2, z * 0.55); c.quadraticCurveTo(0, z * (id === 'drum' ? 0.45 : 0.68), z * 0.2, z * 0.55) } c.stroke()
  // swords: 0 at rest, below 0 wound up, 1 struck
  sw.forEach((k, i) => { if (k == null) return; const s = i ? 1 : -1; c.save(); c.translate(s * z * 1.12, z * 1.3); c.rotate(s * (0.28 + (k < 0 ? -k * 0.75 : -k * 2.5) + pulse * 0.04)); if (k > 0.2) { c.strokeStyle = (i ? RIGHT : LEFT) + '70'; c.lineWidth = z * 0.35; c.beginPath(); c.arc(0, 0, z * 1.45, -Math.PI / 2, -Math.PI / 2 + s * k * 1.5, s < 0); c.stroke() } if (k < -0.5) { c.shadowColor = i ? RIGHT : LEFT; c.shadowBlur = 14 } c.fillStyle = '#e8edf5'; c.beginPath(); c.moveTo(-z * 0.07, 0); c.lineTo(-z * 0.05, -z * 1.7); c.lineTo(0, -z * 1.95); c.lineTo(z * 0.05, -z * 1.7); c.lineTo(z * 0.07, 0); c.fill(); c.shadowBlur = 0; c.fillStyle = F.color; c.fillRect(-z * 0.24, -z * 0.04, z * 0.48, z * 0.11); c.restore() })
  c.restore()
}

// ---------- loop ----------
function update(dt) {
  parts.update(dt); shake.update(dt)
  if (song) return playSong()
  if (!D) { vis += dt; return } if (paused) return
  vis = T(); music(vis); D.update(vis - calib)
  fx = fx.filter((f) => vis - f.t < 1)
  if (endAt != null && vis > endAt) { endAt = null; ended() }
}
loop(update, draw)

// ---------- input ----------
function tapped(side, up) { if (!D || paused || D.over) return; const t = T(); if (up) return D.release(side, t - calib); press[side] = t; D.press(side, t - calib) }
const held = new Map(), cv = $('#c')
cv.addEventListener('pointerdown', (e) => { if (song) return stopSong(); if (D && !paused && D.now.kind === 'plan' && T() - calib < D.now.t1 - 0.1) { const o = slots().find((q) => e.clientX >= q.x - 3 && e.clientX < q.x + q.w + 3 && e.clientY > q.y - 14); if (o && !D.choose(o.i) && !D.canPlay(o.i)) say('not enough breath', '#ff9aa6', 18); return } const s = e.clientX > V.w / 2 ? 1 : 0; held.set(e.pointerId, s); tapped(s) })
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, (e) => { if (held.has(e.pointerId)) { tapped(held.get(e.pointerId), true); held.delete(e.pointerId) } })
const keys = { f: 0, a: 0, ArrowLeft: 0, j: 1, l: 1, ArrowRight: 1 }
addEventListener('keydown', (e) => { if (D && '1234'.includes(e.key)) D.choose(+e.key - 2); if (!e.repeat && e.key in keys) tapped(keys[e.key]) }); addEventListener('keyup', (e) => { if (e.key in keys) tapped(keys[e.key], true) })
function pause() { if (!D || paused || D.over) return; paused = true; band.suspend(); $('#pause').hidden = false }
document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })
$('#unpause').onclick = async () => { $('#pause').hidden = true; await band.start(() => sfx.muted); const at = vis; t0 = (fake ?? band.clock()) + 0.4 - at; cues = []; sched = at; D.resume(at); paused = false }
$('#quit').onclick = () => { D = null; paused = false; title() } // the night is saved at the door of this duel

// ---------- the night ----------
const hide = () => { for (const o of document.querySelectorAll('.overlay')) o.hidden = true }
const keep = () => save.set('run', R)
function show(title, text, list) { hide(); $('#pick').classList.remove('peek'); $('#hist').hidden = true; $('#hist-text').textContent = ''; $('#pick-title').textContent = title; $('#pick-text').innerHTML = text; const h = $('#pick-list'); h.innerHTML = ''; for (const o of list) { const b = document.createElement('button'); b.className = 'choice'; b.innerHTML = o.html; b.disabled = !!o.off; b.onclick = (e) => { if (e.target.closest('.hear')) return hear(o.riff); sfx.click(); o.on() }; h.appendChild(b) } $('#pick').hidden = false; $('#pick').scrollTop = 0 }
const strip = (f) => `<svg viewBox="0 0 200 16" class="strip"><path d="M4 8H196" stroke="#ffffff40"/>${[0, 1, 2, 3].map((i) => `<path d="M${6 + i * 48} 3V13" stroke="#ffffff50"/>`).join('')}${f.notes.map((n) => { const x = 6 + n.p * 192; return n.side ? `<path d="M${x} 2L${x + 6} 8L${x} 14L${x - 6} 8Z" fill="${RIGHT}"/>` : `<circle cx="${x}" cy="8" r="5" fill="${LEFT}"/>` }).join('')}</svg>`
const riffHtml = (f) => `<b style="color:${FOES[f.from].color}"><i>${riffCost(f, R?.techs)} breath${f.up ? ` · +${f.up}` : ''}</i>${f.name}</b><span class="hear">▶ hear it</span>${strip(f)}<small>${MANNERS[f.from][0]}: ${MANNERS[f.from][1]}</small>`
async function hear(f) { await band.start(() => sfx.muted); const t = band.now() + 0.05; for (const n of f.notes) band.lead(FOES[f.from], n.deg, t + n.p * 2.2, 1) }
const tech = (t) => `<b>${t.name}</b>${t.text}`
const ROMAN = ['I', 'II', 'III']
function newRun() { R = U.newRun((Math.random() * 2 ** 31) | 0, { late: late || 0, slow: save.get('slow', false) }); map() }
function map() {
  D = null; song = null; hide(); R.stage = 'map'; keep(); $('#map-title').textContent = `${ROMAN[R.act]} · ${U.ACTS[R.act].name}`; $('#map-text').textContent = R.at.layer < 0 ? U.ACTS[R.act].text : ''
  $('#map-state').innerHTML = `<span style="color:#ff8aa5">♥ ${R.hp}/${R.max}</span> · 🪙 ${R.coins}${R.late ? ` · Late show ${R.late}` : ''}${R.slow ? ' · gentle' : ''}`
  renderMap($('#map-host'), R.map, R.at, U.KINDS, go, R.path)
  $('#map-kit').innerHTML = (R.riffs.length ? R.riffs.map((f) => `<b style="color:${FOES[f.from].color}">${f.name}</b>`).join(' · ') : 'No riffs yet. Parry a phrase well and it is yours to steal.') + (R.techs.length ? `<br>${R.techs.map((id) => TECHS.find((t) => t.id === id).name).join(' · ')}` : '')
  $('#map').hidden = false; $('#map-host .open')?.scrollIntoView({ block: 'center' })
}
function go(layer, i) {
  sfx.click(); R.at = { layer, i }; R.path[layer] = i; const type = R.map[layer][i].type; R.stage = { duel: 'foe', star: 'foe', boss: 'foe' }[type] || type; R.foe = R.stage === 'foe' ? U.foeAt(R, layer, i, type) : null; R.stock = null; R.tale = null; enter()
}
const enter = () => { keep(); ({ map, foe, story, rest, shop, prize, finale })[R.stage]() }
function foe() {
  const F = FOES[R.foe.id], star = R.foe.borrow
  show(F.name, `“${F.line}”`, [{ html: `<b style="color:${F.color}"><i>${Math.round(F.bpm * (R.slow ? 0.85 : 1))} bpm</i>Draw</b>${F.trick}${star ? ` <span style="color:#ff9ab4">Tonight ${F.name} plays to the gallery ${U.BORROW[star]}.</span>` : ''}`, on: () => begin(R.foe.id, U.duelOpts(R, R.foe, R.at.layer)) }]); $('#pick').classList.add('peek'); peekAt = performance.now(); band.start(() => sfx.muted)
}
function story() {
  const s = U.STORIES.find((q) => q.id === R.tale) || U.storyFor(R); if (!s) return rest(); R.tale = s.id; keep()
  show(s.title, s.text, s.opts.map((o) => ({ html: `<b>${o.t}</b><small>${o.sub}</small>`, off: o.need && !o.need(R), on: () => { const line = o.do(R); R.seen.push(s.id); R.stage = 'map'; keep(); sfx.pickup(); show(s.title, line, [{ html: '<b>Walk on</b>', on: map }]) } })))
}
const drill = (then) => show('Practise what?', 'It will deal 1 more with every note.', R.riffs.map((f, i) => ({ riff: f, html: riffHtml(f), on: () => { U.practise(R, i); sfx.power(); then() } })))
function rest() { show('The green room', 'A chair, a mirror, somebody else’s flowers.', [{ html: '<b>Sleep in the chair</b>Heal 5 hearts.', on: () => { R.hp = Math.min(R.max, R.hp + 5); sfx.pickup(); map() } }, { html: '<b>Practise</b>One riff gets stronger for good.', off: !R.riffs.length, on: () => drill(map) }]) }
function shop() {
  R.stock ||= U.techOffers(R, 2, 3).map((t) => t.id); keep(); const buy = (n, f) => () => { R.coins -= n; f(); sfx.coin(); if (R.stage === 'shop') shop() }, can = (n) => R.coins < n
  show('The luthier', `“Everything here was somebody’s.” <b>🪙 ${R.coins}</b>`, [...R.stock.map((id) => { const t = TECHS.find((q) => q.id === id); return { html: `<b><i>🪙 14</i>${t.name}</b>${t.text}`, off: can(14), on: buy(14, () => { R.stock = R.stock.filter((q) => q !== id); U.addTech(R, id) }) } }),
    { html: '<b><i>🪙 8</i>Restring</b>Heal 3 hearts.', off: can(8) || R.hp >= R.max, on: buy(8, () => { R.hp = Math.min(R.max, R.hp + 3) }) }, { html: '<b><i>🪙 10</i>A lesson</b>One riff gets stronger.', off: can(10) || !R.riffs.length, on: () => drill(() => { R.coins -= 10; sfx.coin(); shop() }) }, { html: '<b>Walk on</b>', on: map }])
}
function ended() {
  const d = D, s = d.stats, won = d.over === 'won', n = s.perfect + s.good + s.miss; D = null; if (!R) return title(); R.perfect += s.perfect; R.notes += n; R.duets += s.duets
  const step = R.act * U.LAYERS + R.at.layer + (won ? 1 : 0); save.set('best', Math.max(save.get('best', 0), step)); if (d.takes.length) R.song.push({ id: d.id, bars: d.takes.slice(-3) })
  const stats = `${pc(s.perfect, n)} perfect · best streak ${s.best}${s.duets ? ` · ${s.duets} ${s.duets === 1 ? 'duet' : 'duets'}` : ''}${s.clean ? ` · ${s.clean} clean ${s.clean === 1 ? 'riff' : 'riffs'}` : ''}`
  if (!won) { save.del('run'); const g = R.song; if (g.length > 1) keepSong('An unfinished night'); show('The curtain falls', `${d.F.name} takes the bow. ${pc(R.perfect, R.notes)} of your parries were perfect all night.`, [...(g.length > 1 ? [{ html: '<b>Hear what you played</b>', on: () => startSong(g, again) }] : []), { html: '<b>Another night</b>', on: choose }, { html: '<b>Title</b>', on: title }]); return hist(d) }
  R.beaten.push(d.id); const type = R.map[R.at.layer][R.at.i].type, coins = U.pay(s, type === 'star'); R.coins += coins; R.hp = Math.min(R.max, d.hp + U.recover(R) + (type === 'boss' ? 3 : 0))
  if (d.id === 'maestro') { R.stage = 'finale'; return enter() }
  const best = [...d.stolen].reverse().filter((f) => !R.riffs.some((q) => q.sig === f.sig)).slice(0, 2)
  R.pend = { title: `${d.F.name} ${d.id === 'duo' ? 'bow' : 'bows'}`, text: `${stats} · +${coins} coins`, riffs: best, techs: U.techOffers(R, type === 'boss' ? 3 : 2).map((t) => t.id), both: type === 'star' || type === 'boss', boss: type === 'boss' }; R.stage = 'prize'; enter(); hist(d)
}
const again = () => show('The curtain falls', '', [{ html: '<b>Another night</b>', on: choose }, { html: '<b>Title</b>', on: title }])
function hist(d) { const o = d.stats.off, med = o.length ? [...o].sort((a, b) => a - b)[o.length >> 1] : 0, bins = Array(15).fill(0); for (const x of o) bins[clamp(Math.round(x * 1000 / 16) + 7, 0, 14)]++; const m = Math.max(1, ...bins); $('#hist').innerHTML = bins.map((b, i) => `<i class="${Math.abs(i - 7) * 0.016 <= d.pw ? 'p' : ''}" style="height:${b / m * 100}%"></i>`).join(''); $('#hist').hidden = !o.length; $('#hist-text').textContent = o.length ? `early ← your timing → late · middle ${med > 0 ? '+' : ''}${Math.round(med * 1000)} ms${Math.abs(med) > 0.03 ? ' (try “Fix my timing”)' : ''}` : '' }
// Take a riff or a technique. Star turns and headliners give one of each.
function prize() {
  const P = R.pend, done = (kind) => { if (P.both && P[kind === 'riffs' ? 'techs' : 'riffs'].length) { P.both = false; P[kind] = []; P.text = 'And one more thing.'; return enter() } if (P.boss) { R.act++; R.map = U.newMap(R.seed + R.act); R.at = { layer: -1, i: 0 }; R.path = [] } R.pend = null; map() }
  const take = (f) => { if (R.riffs.length < 3) { R.riffs.push(f); return done('riffs') } show('Forget which one?', 'You can carry three.', [...R.riffs.map((q, i) => ({ riff: q, html: riffHtml(q), on: () => { R.riffs[i] = f; done('riffs') } })), { html: '<b>Keep all three</b>', on: () => prize() }]) }
  show(P.title, `${P.text}${P.riffs.length ? '<br>Their song is still in your hands. Keep a phrase?' : P.techs.length && P.title.includes('bow') ? '<br>Answer a phrase flawlessly, half of it perfect, to steal it.' : ''}`, [...P.riffs.map((f) => ({ riff: f, html: riffHtml(f), on: () => { sfx.power(); take(f) } })), ...P.techs.map((id) => { const t = TECHS.find((q) => q.id === id); return { html: tech(t), on: () => { U.addTech(R, id); sfx.power(); done('techs') } } }), { html: '<b>Neither</b>Take 5 coins.', on: () => { R.coins += 5; P.both = false; done('techs') } }])
}
function finale() {
  const end = (id) => { const E = U.ENDINGS[id], first = !R.done; if (first) { R.done = id; save.set('wins', save.get('wins', 0) + 1); const l = save.get('ends', []); if (!l.includes(id)) save.set('ends', [...l, id]); if (!R.slow) save.set('late', Math.max(save.get('late', 0), Math.min(U.LATE.length, R.late + 1))); keepSong(E.name) } save.del('run'); const g = R.song; show(E.name, `${E.text}<br><br>${pc(R.perfect, R.notes)} perfect · ${R.duets} duets · ${R.beaten.length} beaten`, [{ html: '<b style="color:#ffd76a">Hear your night</b>Every duel you won, in your own hand, as one song.', on: () => startSong(g, () => end(id)) }, { html: '<b>Another night</b>', on: choose }, { html: '<b>Title</b>', on: title }]) }
  show(U.FINALE.title, U.FINALE.text, ['baton', 'snap', 'gift'].map((id) => ({ html: `<b>${U.ENDINGS[id].opt}</b>${id === 'gift' && R.kind < 2 ? '<small>You would have to know whose they are. Be kinder to strangers.</small>' : ''}`, off: id === 'gift' && R.kind < 2, on: () => { sfx.win(); end(id) } })))
}
const pc = (a, b) => (b ? Math.round(a / b * 100) : 0) + '%'

// ---------- your night, as a song ----------
const TUNE = { id: 'song', steps: 8, div: 2, scale: [0, 2, 3, 7, 9], root: 57, voice: 'strings', color: '#ffe6b0' }, BEAT = 60 / 108 / 2
const keepSong = (name) => { const l = save.get('songs', []); l.unshift({ name, date: new Date().toLocaleDateString(), song: R.song }); save.set('songs', l.slice(0, 6)) }
async function startSong(g, then) { hide(); await band.start(() => sfx.muted); const bars = g.flatMap((d) => d.bars.map((notes) => ({ id: d.id, notes }))); song = { bars, then, t0: band.clock() + 0.4, s: 0, ids: [...new Set(g.map((d) => d.id))] }; vis = 0 }
function stopSong() { const f = song.then; song = null; f() }
function playSong() {
  vis = band.clock() - song.t0; const N = song.bars.length, len = BEAT * 8
  while (song.s * BEAT < vis + 0.16) { const i = Math.floor(song.s / 8), k = song.s % 8, b = song.bars[i], at = band.toAudio(song.t0 + song.s * BEAT); if (!b) { if (vis > N * len + 1.6) return stopSong(); if (i === N && !k && !song.end) { song.end = true; band.finale(TUNE, true) } if (vis < N * len) break; song.s++; continue }
    band.groove(TUNE, k, at, i < 2 ? 'listen' : 'parry', i / N, i >> 1, BEAT); if (!k) for (const n of b.notes) { const F = n.v ? { ...FOES[n.v], root: TUNE.root, scale: TUNE.scale } : TUNE; band.lead(F, n.deg, at + n.p * len, 0.9); if (!n.v) band.pluck(TUNE, n.deg, at + n.p * len, 0.7) } song.s++ }
}
function drawSong(c, pulse) {
  const len = BEAT * 8, i = clamp(Math.floor(vis / len), 0, song.bars.length - 1), b = song.bars[i], k = clamp(vis / len - i, 0, 1), [X, Y, r] = geo(), n = song.ids.length, on = song.ids.indexOf(b.id)
  song.ids.forEach((id, j) => { if (j !== on) mask(c, V.w * (0.1 + 0.8 * (n > 1 ? j / (n - 1) : 0.5)), V.h * (0.83 + (j % 2) * 0.05), 15, FOES[id], pulse, 0, 0, [null, null]) }); mask(c, V.w / 2, V.h * 0.17, Math.min(V.w * 0.13, 56), FOES[b.id], pulse, 0, 0, [null, null])
  c.fillStyle = 'rgba(10,5,16,.6)'; c.beginPath(); c.arc(X, Y, r * 1.2, 0, TAU); c.fill(); c.strokeStyle = FOES[b.id].color + '80'; c.lineWidth = 2; c.beginPath(); c.arc(X, Y, r * 0.9, 0, TAU); c.stroke()
  for (const q of b.notes) { const a = q.p * TAU - Math.PI / 2, d = k - q.p, hot = d >= 0 ? Math.max(0, 1 - d * 6) : 0; mark(c, X + Math.cos(a) * r * 0.9, Y + Math.sin(a) * r * 0.9, q.side, 9 + hot * 10, d >= 0 ? 1 : 0.35) }
  const a = k * TAU - Math.PI / 2; c.strokeStyle = '#ffe6b0'; c.lineWidth = 4; c.beginPath(); c.moveTo(X + Math.cos(a) * r * 0.4, Y + Math.sin(a) * r * 0.4); c.lineTo(X + Math.cos(a) * r * 1.15, Y + Math.sin(a) * r * 1.15); c.stroke(); txt(c, FOES[b.id].name, X, Y, 15, FOES[b.id].color); txt(c, `${i + 1} / ${song.bars.length}`, X, Y + 20, 12, '#ffffff80', 500); txt(c, 'tap to stop', X, V.h * 0.965, 13, '#ffffff80', 500)
}

// ---------- title ----------
let late = null
function title() { D = null; song = null; R = null; hide(); const b = save.get('best', 0), run = save.get('run', null); $('#best').textContent = b ? `Furthest ${b}/15 · nights won ${save.get('wins', 0)} · ${save.get('ends', []).length}/3 endings` : ''; $('#resume').hidden = !run; if (run) $('#resume').textContent = `Continue · ${U.ACTS[run.act].name}`; $('#songs').hidden = !save.get('songs', []).length; $('#title').hidden = false }
function choose() {
  const top = save.get('late', 0); if (late == null || late > top) late = top; const slow = save.get('slow', false)
  if (!top && save.get('taught', false) && !save.get('best', 0)) return newRun()
  show('Tonight', 'A night is three acts, about twenty minutes. It saves as you go.', [{ html: '<b>Go out</b>', on: () => newRun() }, { html: `<b>Tempo: ${slow ? 'gentle' : 'as written'}</b>${slow ? '15% slower, 14 hearts, and you recover more between duels. Late shows do not open at this speed.' : 'Tap for a gentler night: slower, with more hearts.'}`, on: () => { save.set('slow', !slow); choose() } }, ...(top ? [{ html: `<b>Late show ${late} of ${top}</b>${late ? U.LATE.slice(0, late).join(' ') : 'Off. Tap for harder nights.'}`, on: () => { late = (late + 1) % (top + 1); choose() } }] : []), { html: '<b>Back</b>', on: title }])
}
$('#play').onclick = () => { band.start(() => sfx.muted); if (!save.get('taught', false)) { save.set('taught', true); $('#help').hidden = false; $('#help-close').onclick = () => newRun() } else choose() }
$('#resume').onclick = () => { band.start(() => sfx.muted); R = save.get('run', null); enter() }
$('#how').onclick = () => { $('#help').hidden = false; $('#help-close').onclick = () => { $('#help').hidden = true } }
$('#songs').onclick = () => show('Your songs', 'The last six nights, as you played them.', [...save.get('songs', []).map((g) => ({ html: `<b>${g.name}</b>${g.date} · ${g.song.length} duels`, on: () => startSong(g.song, () => $('#songs').onclick()) })), { html: '<b>Back</b>', on: title }])
// calibration
let cal = null
$('#cal').onclick = async () => { await band.start(() => sfx.muted); $('#calib').hidden = false; const s = band.clock() + 0.6; cal = { s, i: 0, taps: [] }; const go = () => { if (!cal) return; while (cal.s + cal.i * 0.6 < band.clock() + 0.3) band.click(band.toAudio(cal.s + cal.i++ * 0.6), cal.i % 4 === 1); setTimeout(go, 80) }; go(); $('#cal-text').textContent = `Current correction: ${Math.round(calib * 1000)} ms` }
$('#tap').addEventListener('pointerdown', () => { if (!cal) return; const d = (band.clock() - cal.s) / 0.6, o = (d - Math.round(d)) * 0.6; cal.taps.push(o); const l = cal.taps.slice(-12).sort((a, b) => a - b), m = l[l.length >> 1]; if (cal.taps.length >= 8) { calib = clamp(m, -0.15, 0.25); save.set('calib', calib) } $('#cal-text').textContent = cal.taps.length < 8 ? `${8 - cal.taps.length} more` : `Correction saved: ${Math.round(calib * 1000)} ms` })
$('#cal-done').onclick = () => { cal = null; $('#calib').hidden = true }
$('#mute').onclick = (e) => { e.currentTarget.textContent = sfx.toggle() ? '🔇' : '🔊'; band.volume() }
$('#mute').textContent = sfx.muted ? '🔇' : '🔊'
title()
window.__parry = { get D() { return D }, get R() { return R }, set clock(v) { fake = v }, get t() { return T() }, get vis() { return vis }, get song() { return song }, tapped, begin, newRun, update, enter, map, go, ended, title, U, save, get calib() { return calib } }
