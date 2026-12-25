import { $, fullCanvas, loop, store, Particles, Shake, sfx, buzz, offline, installButton, clamp, ease } from '../shared/core.js'
import { Duel, FOES, PEDALS, N, COST, FULL, cell } from './duel.js'
import * as U from './run.js'
import * as band from './band.js'

offline('../')
installButton($('#install'))
const save = store('parry-loop'), old = [store('parry-night'), store('parry-song')]
const TAU = Math.PI * 2, LEFT = '#ffb45c', RIGHT = '#5cc8ff', GOLD = '#ffd76a', LOOK = 2
const parts = new Particles(), shake = new Shake()
let R = null, D = null, C = null, t0 = 0, vis = 0, heard = new Set(), fx = [], foeAnim = { hit: -9, lunge: -9, side: 0 }, press = [-9, -9], label = null, endAt = null, paused = false, doors = [], lit = new Map()
let calib = save.get('calib', old[0].get('calib', old[1].get('calib', 0))), song = null, fake = null // fake: a hand-cranked clock for tests
const T = () => (fake ?? band.clock()) - t0
const say = (s, c = '#fff', size = 24) => { label = { s, c, size, t: vis } }

// ---------- a duel ----------
async function begin(c, o = {}) {
  hide(); song = null; C = c; if (fake == null) await band.start(() => sfx.muted); vis = 0
  t0 = (fake ?? band.clock()) + 0.6; heard = new Set(); fx = []; lit = new Map(); endAt = null; paused = false; label = null; foeAnim.hit = foeAnim.lunge = -9; press = [-9, -9]
  D = null; D = new Duel(c.id, { ...U.duelOpts(R, c), seed: (Math.random() * 1e9) | 0, on, ...o }); $('#hold').hidden = false
}
// Your own notes always fit: the left hand walks a bass line, the right hand a tune over it.
const degOf = (c) => (c & 1 ? [4, 6, 5, 7, 8, 6, 7, 9][c >> 1] : [0, 2, 1, 3, 0, 4, 2, 1][c >> 1])
const mine = (c, at, v = 1, F = D.F) => (c & 1 ? band.lead({ ...F, voice: F.voice === 'drum' ? 'box' : F.voice }, degOf(c), at, 0.75 * v) : band.pluck({ ...F, root: F.root > 52 ? F.root - 12 : F.root }, degOf(c), at, 0.9 * v))
function on(k, e) {
  if (!D) return
  const [px, py] = foePos(), G = geo(), at = (side) => [G.x(side ? 0.5 : -0.5, 1), G.yL]
  const spark = (side, n, colors, speed = 240) => { const p = at(side); parts.burst(...p, n, { color: colors, speed, life: 0.4, size: 3 }); return p }
  if (k === 'parry') { band.clang(D.F, degOf(cell(e.k, e.side)), e.p); const p = spark(e.side, e.p ? 18 : 7, [e.side ? RIGHT : LEFT, '#fff'], e.p ? 300 : 150); if (e.p) { parts.ring(...p, { color: '#fff', size: 44, life: 0.28 }); buzz(12) } fx.push({ k: 'word', t: vis, x: p[0], y: p[1] - 34, s: e.p ? 'perfect' : e.off < 0 ? 'early' : 'late', c: e.p ? '#8ff0c0' : '#ffe08a' }) }
  if (k === 'placed') { mine(e.c, band.now(), 1.25); const s = e.c & 1, p = spark(s, 12, [GOLD, '#fff'], 180); parts.ring(...p, { color: GOLD, size: 50, life: 0.35 }); lit.set(e.c, vis); buzz(16) }
  if (k === 'along') { spark(e.c & 1, e.p ? 9 : 4, [GOLD, '#fff'], 190); lit.set(e.c, vis); buzz(7) }
  if (k === 'forged') { fx.push({ k: 'word', t: vis, x: at(e.c & 1)[0], y: G.yL + 26, s: 'stronger!', c: GOLD }) }
  if (k === 'cut') {
    foeAnim.hit = vis; const side = e.c != null ? e.c & 1 : +(Math.random() < 0.5); foeAnim.side = side; const big = e.d >= 8 || e.solo; shake.add(Math.min(9, 1 + e.d * (e.solo ? 0.5 : 0.35))); if (e.c != null) { const p = at(side); fx.push({ k: 'bolt', t: vis, x: p[0], y: p[1], side, w: Math.min(13, 3 + e.d * 0.7), c: e.solo ? GOLD : side ? RIGHT : LEFT }); lit.set(e.c, vis) }
    if (e.solo) { mine(e.c, band.now(), 1.6); spark(side, 20, [GOLD, '#fff'], 340); buzz(20) }
    parts.text(px + (side ? 1 : -1) * (24 + Math.random() * 46), py - 12 + Math.random() * 26, String(e.d), { color: big ? GOLD : '#fff', size: 14 + Math.min(20, e.d * 1.3), life: 0.75 }); if (big) parts.burst(px, py, 10, { color: [D.F.color, '#fff'], speed: 300, life: 0.4 })
  }
  if (k === 'blocked') { band.clank(); fx.push({ k: 'word', t: vis, x: at(e.c & 1)[0], y: G.yL - 14, s: 'guarded', c: '#ff9aa6' }) }
  if (k === 'stray') { band.clank(); shake.add(3); say({ guard: 'that gap is guarded', breath: 'no breath for a note', off: 'off the beat', twice: 'once is enough', solo: 'nothing there' }[e.why], '#ff9aa6', 19) }
  if (k === 'wound') { band.thud(); shake.add(13); buzz(70); fx.push({ k: 'flash', t: vis, c: '255,40,70' }); foeAnim.lunge = vis }
  if (k === 'knocked') { const p = at(e.c & 1); parts.burst(...p, 22, { color: [GOLD, '#8a5a20'], speed: 260, life: 0.6 }); say('they broke a note', '#ff9aa6', 19) }
  if (k === 'dropped' && !save.get('forgot', 0)) { save.set('forgot', 1); say('full: the oldest note goes', '#ffe6b0', 18) }
  if (k === 'eaten') say('Moth ate a note', D.F.color, 21); if (k === 'shifted') say('everything shifts along', D.F.color, 21)
  if (k === 'fury') { say('out of patience: misses cost 2', '#ff6a80', 18); shake.add(10); sfx.hurt?.() }
  if (k === 'grace') { band.clank(); say('grace', '#c6a3ff', 20) } if (k === 'fooled') say('a feint!', '#c6a3ff', 24); if (k === 'early') say('let go too soon', '#ff9aa6', 20)
  if (k === 'released') { band.clang(D.F, degOf(cell(e.k, e.side)) + 1, true); spark(e.side, 14, ['#fff']) }
  if (k === 'ready' && !save.get('soloed', 0)) say('tap SOLO', GOLD, 30)
  if (k === 'solo') { say('SOLO!', GOLD, 46); band.flourish(D.F); shake.add(8); buzz(40); parts.ring(px, py, { color: GOLD, size: V.w * 0.6, life: 0.6, width: 9 }) }
  if (k === 'soloed') { if (e.clean) { say('FLAWLESS', '#8ff0c0', 38); band.flourish(D.F); parts.burst(px, py, 40, { color: [GOLD, '#fff', '#8ff0c0'], speed: 380, life: 0.8 }) } save.set('soloed', save.get('soloed', 0) + 1) }
  if (k === 'heal') parts.text(V.w / 2, V.h * 0.84, `+${e} ♥`, { color: '#ff8aa5' }); if (k === 'stage') { sfx.pickup(); if (e === 9) say('Now finish it', GOLD, 32) }
  if (k === 'over') { band.finale(D.F, e === 'won'); endAt = vis + 1.9; shake.add(18); if (e === 'won') { parts.burst(px, py, 80, { color: [D.F.color, '#fff', GOLD], speed: 440, life: 1.1, size: 5 }); fx.push({ k: 'flash', t: vis, c: '255,240,200' }) } }
}
function music(t) { // hand the audio clock everything due in the next moment
  if (fake != null || D.over) return
  const heat = 1 - D.foe.hp / D.foe.max
  for (const b of D.bars) for (let s = 0; s < N; s++) {
    const q = D.time(b, s), id = b.i * 100 + s; if (q > t + 0.16 || q < t - 0.03 || heard.has(id)) continue; heard.add(id); const at = band.toAudio(q + t0)
    band.groove(D.F, s, at, b.count ? 'count' : b.solo ? 'cut' : 'parry', heat, Math.max(0, b.i), b.step); if (b.count) continue
    for (const n of b.blows) if (n.k === s) n.hollow ? band.hollow(D.F, 4, at) : band.lead(D.F, degOf(cell(s, n.side)), at, 0.45, (n.len || 0) * b.step)
    if (!b.solo) for (const side of [0, 1]) { const c = cell(s, side); if (D.notes.has(c) && !b.done.has(c)) mine(c, at, b.guard.has(c) ? 0.35 : 1) }
  }
  if (heard.size > 400) heard = new Set([...heard].slice(-100))
}

// ---------- drawing ----------
let V; V = fullCanvas($('#c'), () => {})
const ctx = V.ctx, Z1 = 1 / 3.6
// The lane, in perspective. u is how far away a moment is: 1 leaves their hand, 0 is the line.
function geo() {
  const yH = V.h * 0.315, yL = V.h * 0.735, wT = Math.min(V.w * 0.13, 70), wB = Math.min(V.w * 0.45, 250), p = (u) => (1 / (1 + 2.6 * Math.max(-0.16, u)) - Z1) / (1 - Z1)
  return { yH, yL, p, y: (q) => yH + (yL - yH) * q, x: (l, q) => V.w / 2 + l * (wT + (wB - wT) * q), w: (q) => wT + (wB - wT) * q }
}
const foePos = () => [V.w / 2, V.h * 0.185]
const beatPulse = () => { if (!D) return Math.pow(1 - (performance.now() / 700 % 1), 3) * 0.5; const b = D.bar, k = (vis - b.t) / (b.step * 2) % 1; return Math.pow(1 - ((k + 1) % 1), 3) }
function txt(c, s, x, y, size, color, w = 700) { c.font = `${w} ${size}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(s, x, y) }
function mark(c, x, y, side, z, alpha = 1, hollow, fill) { // circles are your left thumb, diamonds your right
  c.globalAlpha = alpha; c.beginPath(); if (side) { c.moveTo(x, y - z * 1.05); c.lineTo(x + z * 1.25, y); c.lineTo(x, y + z * 1.05); c.lineTo(x - z * 1.25, y); c.closePath() } else c.ellipse(x, y, z * 1.08, z * 0.95, 0, 0, TAU)
  if (hollow) { c.strokeStyle = '#d5b8ff'; c.setLineDash([z * 0.4, z * 0.3]); c.lineWidth = Math.max(1.5, z * 0.16); c.stroke(); c.setLineDash([]) } else { c.fillStyle = fill || (side ? RIGHT : LEFT); c.fill(); c.lineWidth = Math.max(1, z * 0.13); c.strokeStyle = '#fff'; c.stroke() } c.globalAlpha = 1
}
function quad(c, G, side, u0, u1, inset = 0.04) { const a = G.p(u0), b = G.p(u1), l0 = side ? inset : -1 + inset, l1 = side ? 1 - inset : -inset; c.beginPath(); c.moveTo(G.x(l0, a), G.y(a)); c.lineTo(G.x(l1, a), G.y(a)); c.lineTo(G.x(l1, b), G.y(b)); c.lineTo(G.x(l0, b), G.y(b)); c.closePath() }
function lane(c) {
  const G = geo(), now = vis, solo = D.soloing, U0 = (t) => (t - now) / LOOK
  const g = c.createLinearGradient(0, G.yH, 0, V.h * 0.8); g.addColorStop(0, 'rgba(12,6,20,.25)'); g.addColorStop(0.3, solo ? 'rgba(70,46,8,.86)' : 'rgba(12,6,20,.86)'); g.addColorStop(1, solo ? 'rgba(96,64,10,.9)' : 'rgba(18,9,28,.92)'); c.fillStyle = g
  c.beginPath(); c.moveTo(G.x(-1, 0), G.yH); c.lineTo(G.x(1, 0), G.yH); const pb = G.p(-0.16); c.lineTo(G.x(1, pb), G.y(pb)); c.lineTo(G.x(-1, pb), G.y(pb)); c.closePath(); c.fill()
  const bars = [...D.bars].reverse(), ready = D.breath >= COST && D.stage > 0, last = D.notes.size >= D.cap ? D.oldest : null
  // floor: steps, guards, weak spots and your loop
  for (const b of bars) for (let k = N - 1; k >= 0; k--) {
    const t = D.time(b, k), u = U0(t), h = b.step / LOOK * 0.44; if (u > 1.02 || u < -0.1) continue; const q = G.p(u), far = clamp((1 - u) * 4, 0, 1)
    c.globalAlpha = far; c.strokeStyle = k === 0 ? 'rgba(255,255,255,.75)' : k % 2 ? 'rgba(255,255,255,.1)' : 'rgba(255,255,255,.26)'; c.lineWidth = (k === 0 ? 3 : 1.5) * (0.3 + q); { const e = G.p(u + h * 1.13); c.beginPath(); c.moveTo(G.x(-1, e), G.y(e)); c.lineTo(G.x(1, e), G.y(e)); c.stroke() }
    if (b.count) { if (!(k % 2)) txt(c, String(4 - k / 2), V.w / 2, G.y(q), 40 * (0.3 + q), 'rgba(255,255,255,.8)', 900); continue }
    for (const side of [0, 1]) {
      const id = cell(k, side), n = D.notes.get(id), past = u < -0.03, col = side ? RIGHT : LEFT; c.globalAlpha = far * (past ? 0.35 : 1)
      if (b.guard.has(id)) { quad(c, G, side, u - h, u + h); c.fillStyle = 'rgba(255,60,84,.30)'; c.fill(); c.strokeStyle = 'rgba(255,90,110,.85)'; c.lineWidth = 2.5 * (0.3 + q); c.stroke(); const x = G.x(side ? 0.5 : -0.5, q), z = 9 * (0.3 + q); if (!n) { c.beginPath(); c.moveTo(x - z, G.y(q) - z * 0.7); c.lineTo(x + z, G.y(q) + z * 0.7); c.moveTo(x + z, G.y(q) - z * 0.7); c.lineTo(x - z, G.y(q) + z * 0.7); c.stroke() } }
      else if (b.weak?.has(id) && !b.solo) { quad(c, G, side, u - h, u + h); c.fillStyle = `rgba(143,240,192,${n ? 0.25 : 0.16 + 0.1 * Math.sin(now * 6)})`; c.fill(); c.strokeStyle = '#8ff0c0'; c.lineWidth = 2 * (0.3 + q); c.stroke(); if (!n) txt(c, '×2', G.x(side ? 0.5 : -0.5, q), G.y(q), 19 * (0.2 + q), '#8ff0c0', 900) }
      if (!n && !past && u < 0.45 && ready && !b.solo && !b.guard.has(id) && !b.weak?.has(id) && !b.blows.some((o) => o.side === side && o.k <= k && k <= o.k + (o.len || 0))) txt(c, '+', G.x(side ? 0.5 : -0.5, q), G.y(q), 26 * (0.2 + q), D.stage === 1 ? '#8ff0c0' : 'rgba(255,255,255,.3)', 700)
      if (n) { const hot = clamp(1 - (now - (lit.get(id) ?? -9)) * 5, 0, 1) * (Math.abs(u) < 0.12 ? 1 : 0), blocked = b.guard.has(id); quad(c, G, side, u - h * 0.86, u + h * 0.86, 0.1); c.fillStyle = blocked ? '#6b4a3a' : hot ? '#fff' : n.lv === 2 ? '#fff0b0' : n.lv ? '#ffdf80' : '#d9a83e'; c.globalAlpha *= b.done.has(id) && past ? 0.5 : 0.92; c.fill(); c.strokeStyle = col; c.lineWidth = 3.5 * (0.25 + q); if (id === last) c.setLineDash([6 * q + 1, 5 * q + 1]); c.stroke(); c.setLineDash([]); for (let i = 0; i <= n.lv && !blocked; i++) { c.fillStyle = '#3a2408'; c.beginPath(); c.arc(G.x(side ? 0.5 : -0.5, q) + (i - n.lv / 2) * 13 * (0.2 + q), G.y(q), 3.4 * (0.25 + q), 0, TAU); c.fill() } }
    } c.globalAlpha = 1
  }
  // the line
  c.strokeStyle = solo ? GOLD : '#fff'; c.lineWidth = 4; c.beginPath(); c.moveTo(G.x(-1, 1), G.yL); c.lineTo(G.x(1, 1), G.yL); c.stroke()
  for (const s of [0, 1]) { const k = clamp(1 - (vis - press[s]) * 6, 0, 1); quad(c, G, s, -0.055, 0.06, 0.02); c.fillStyle = (s ? RIGHT : LEFT) + (k ? '70' : ready || solo ? '26' : '12'); c.fill() }
  // blows, far ones first
  for (const b of bars) for (const n of [...b.blows].reverse()) {
    let u = U0(n.t); const done = n.res && n.res !== 'held'; if (u > 1.02 || (U0(n.t1) < -0.13) || (done && n.res !== 'miss' && n.res !== 'let')) continue; const col = n.side ? RIGHT : LEFT, l = n.side ? 0.5 : -0.5, spin = n.res === 'miss'
    if (n.len) { const a = n.res === 'held' ? 0 : Math.max(-0.13, u), e = Math.max(a, Math.min(1, U0(n.t1))), A = G.p(a), E = G.p(e), w0 = 0.17; c.globalAlpha = spin ? 0.2 : 0.75; c.fillStyle = n.res === 'held' ? '#fff' : col; c.beginPath(); c.moveTo(G.x(l - w0, A), G.y(A)); c.lineTo(G.x(l + w0, A), G.y(A)); c.lineTo(G.x(l + w0, E), G.y(E)); c.lineTo(G.x(l - w0, E), G.y(E)); c.fill(); c.globalAlpha = 1; const z = 15 * (0.15 + E); c.strokeStyle = '#fff'; c.lineWidth = 3 * (0.3 + E); c.beginPath(); c.moveTo(G.x(l - 0.27, E), G.y(E)); c.lineTo(G.x(l + 0.27, E), G.y(E)); c.stroke(); if (n.res === 'held') u = 0 }
    if (u < -0.13) continue; const q = G.p(u), x = G.x(l, q), y = G.y(q) - 7 * q, z = Math.min(34, V.w * 0.085) * (0.1 + 0.9 * q)
    c.globalAlpha = 0.35; c.fillStyle = '#000'; c.beginPath(); c.ellipse(x, G.y(q) + z * 0.6, z * 1.1, z * 0.35, 0, 0, TAU); c.fill(); c.globalAlpha = 1
    if (!n.hollow && !spin) { const g2 = c.createRadialGradient(x, y, z * 0.4, x, y, z * 2); g2.addColorStop(0, col + '90'); g2.addColorStop(1, col + '00'); c.fillStyle = g2; c.fillRect(x - z * 2, y - z * 2, z * 4, z * 4) }
    mark(c, x, y, n.side, z, spin ? 0.35 : n.res === 'let' ? 0.25 : 1, n.hollow, spin ? '#ff4a60' : null)
    if (!n.hollow && D.notes.has(cell(n.k, n.side)) && !spin) { c.strokeStyle = GOLD; c.lineWidth = 3 * (0.3 + q); c.beginPath(); c.arc(x, y, z * 1.42, 0, TAU); c.stroke() } // aimed at one of yours
  }
}
const soloAt = () => [V.w / 2, V.h * 0.915, Math.min(38, V.h * 0.05)]
function hud(c, pulse) {
  // the whole loop at a glance
  { const g = c.createLinearGradient(0, V.h * 0.765, 0, V.h * 0.79); g.addColorStop(0, 'rgba(14,7,22,0)'); g.addColorStop(1, 'rgba(14,7,22,.94)'); c.fillStyle = g; c.fillRect(-20, V.h * 0.765, V.w + 40, V.h) }
  const w = Math.min(V.w * 0.74, 340), cw = w / N, x0 = V.w / 2 - w / 2, y0 = V.h * 0.792, b = D.bar, k = (vis - b.t) / b.step
  for (let s = 0; s < N; s++) for (const side of [0, 1]) { const id = cell(s, side), n = D.notes.get(id), x = x0 + s * cw + 2, y = y0 + side * 11; c.fillStyle = n ? (b.guard.has(id) ? '#8a5a4a' : n.lv === 2 ? '#fff0b0' : side ? RIGHT : LEFT) : s % 2 ? '#ffffff12' : '#ffffff24'; if (n && vis - (lit.get(id) ?? -9) < 0.12) c.fillStyle = '#fff'; rr(c, x, y, cw - 4, 9, 3) }
  if (!b.count) { c.fillStyle = '#fff'; c.fillRect(x0 + clamp(k / N, 0, 1) * w - 1, y0 - 3, 2.5, 26) }
  const hy = V.h * 0.845, bw = Math.min(V.w * 0.42, 190) // breath left, hearts right
  for (let i = 0; i < 8; i++) { const f = clamp(D.breath - i, 0, 1), x = V.w * 0.04 + i * bw / 8; c.fillStyle = '#ffffff1c'; rr(c, x, hy - 5, bw / 8 - 3, 10, 4); if (f) { c.fillStyle = D.breath >= COST ? '#8ff0c0' : '#7a9a8c'; rr(c, x, hy - 5, (bw / 8 - 3) * f, 10, 4) } } c.textAlign = 'left'; c.font = '600 11px system-ui'; c.fillStyle = '#ffffffa0'; c.fillText(`breath · ${COST} a note`, V.w * 0.04, hy + 15)
  const hw = Math.min(14, V.w * 0.46 / D.maxHp); for (let i = 0; i < D.maxHp; i++) txt(c, '♥', V.w * 0.97 - (D.maxHp - 1 - i) * hw - 6, hy, hw + 2, i < D.hp ? '#ff6a80' : 'rgba(255,255,255,.14)')
  const [sx, sy, sr] = soloAt(), f = D.meter / FULL, full = f >= 1 && D.notes.size > 2; c.fillStyle = full ? GOLD : '#ffffff14'; c.beginPath(); c.arc(sx, sy, sr * (full ? 1 + pulse * 0.12 : 1), 0, TAU); c.fill(); c.strokeStyle = GOLD; c.lineWidth = 5; c.beginPath(); c.arc(sx, sy, sr, -Math.PI / 2, -Math.PI / 2 + TAU * f); c.stroke(); txt(c, 'SOLO', sx, sy, sr * 0.42, full ? '#2a1808' : '#ffffff80', 900)
  for (const s of [0, 1]) { const q = clamp(1 - (vis - press[s]) * 6, 0, 1), x = V.w * (s ? 0.83 : 0.17), y = V.h * 0.925; c.fillStyle = (s ? RIGHT : LEFT) + (q > 0 ? '55' : '18'); c.beginPath(); c.arc(x, y, Math.min(36, V.h * 0.046) + q * 7, 0, TAU); c.fill(); mark(c, x, y, s, 10 + q * 4, 0.5 + q * 0.5) }
  const tip = D.soloing ? 'Play your own loop. Every gold tile.' : D.wantSolo ? 'Here it comes…' : D.lesson && D.stage < 9 ? ['Tap a side as its blow crosses the line', 'Blows give breath. Now tap an empty gap to leave a note', 'Your notes play themselves. Every one cuts', 'Tap along with your own notes to hit twice'][D.stage] : D.quote && D.bar.quote ? 'He is playing one of your loops' : vis < 9 && !D.lesson ? D.F.trick : ''
  if (tip) { c.font = '700 14px system-ui'; const lines = [], ws = tip.split(' '); let l = ''; for (const q of ws) if (c.measureText(l + ' ' + q).width > V.w - 56) { lines.push(l); l = q } else l = (l + ' ' + q).trim(); lines.push(l); const m = Math.max(...lines.map((q) => c.measureText(q).width)), y = V.h * 0.355; c.fillStyle = 'rgba(12,6,20,.86)'; rr(c, V.w / 2 - m / 2 - 14, y - 14, m + 28, 14 + lines.length * 18, 14); lines.forEach((q, i) => txt(c, q, V.w / 2, y + 2 + i * 18, 14, '#ffe6b0')) }
}
function draw() {
  const c = ctx; c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); const pulse = beatPulse(), F = D ? D.F : FOES.reed
  scene(c, song ? song.act : R ? U.actOf(R) : 1, pulse)
  const [px, py] = foePos(); const sp = c.createRadialGradient(px, py, 20, px, py, V.w * 0.55); sp.addColorStop(0, F.color + '38'); sp.addColorStop(1, F.color + '00'); c.fillStyle = sp; c.fillRect(0, 0, V.w, V.h * 0.5)
  crowd(c, pulse); c.save(); c.translate(shake.x, shake.y)
  if (song) { drawSong(c, pulse); parts.draw(c); c.restore(); return }
  if (!D) { const l = doors.length ? doors : ['duo', 'liar', 'reed'], z = Math.min(V.w * 0.13, V.h * 0.07, 62); l.forEach((id, i) => mask(c, V.w * (l.length === 1 ? 0.5 : l.length === 2 ? 0.28 + i * 0.44 : 0.22 + i * 0.28), V.h * (doors.length ? 0.19 : 0.26), z * (l.length === 1 ? 1.4 : 1), FOES[id], pulse, 0, 0, [0, 0])); parts.draw(c); c.restore(); return }
  const hurt = clamp(1 - (vis - foeAnim.hit) * 7, 0, 1), lunge = clamp(1 - (vis - foeAnim.lunge) * 3, 0, 1), dead = D.over === 'won' ? clamp((vis - (endAt - 1.9)) * 0.9, 0, 1) : 0, dizzy = D.soloing ? Math.sin(vis * 9) * 6 : 0
  const sw = [0, 1].map((side) => { let a = 0; for (const b of D.bars) for (const n of b.blows) if (n.side === side) { const q = n.t - LOOK - vis; if (q >= 0 && q < 0.35) a = -Math.sin((1 - q / 0.35) * Math.PI * 0.6); else if (q < 0 && q > -0.18) return 1 + q * 5 } return a })
  c.save(); c.globalAlpha = 1 - dead; { const mx = px + hurt * 9 * (foeAnim.side ? -1 : 1) + dizzy, my = py + lunge * 30 + dead * 60, z = Math.min(V.w * 0.14, V.h * 0.068); if (D.id === 'duo') { mask(c, mx - z * 1.25, my + z * 0.2, z * 0.8, F, pulse, hurt, dead, [sw[0], null]); mask(c, mx + z * 1.25, my + z * 0.2, z * 0.8, { ...F, color: RIGHT }, pulse, hurt, dead, [null, sw[1]]) } else mask(c, mx, my, z, F, pulse, hurt, dead, sw) } c.restore()
  lane(c)
  for (const f of fx) { const q = vis - f.t
    if (f.k === 'bolt' && q < 0.2) { const a = ease.outCubic(clamp(q / 0.13, 0, 1)), b = clamp(q / 0.13 - 0.5, 0, 1), P = (e) => [f.x + (px - f.x) * e + Math.sin(e * Math.PI) * (f.side ? 1 : -1) * V.w * 0.07, f.y + (py + 20 - f.y) * e]; c.strokeStyle = f.c; c.globalAlpha = 1 - q / 0.2; c.lineCap = 'round'; for (const [w, col] of [[f.w * 2, f.c], [f.w * 0.7, '#fff']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = 0; i <= 8; i++) c[i ? 'lineTo' : 'moveTo'](...P(b + (a - b) * i / 8)); c.stroke() } c.globalAlpha = 1; c.lineCap = 'butt' }
    if (f.k === 'word' && q < 0.6) { c.globalAlpha = clamp(1.5 - q * 2.6, 0, 1); txt(c, f.s, f.x, f.y - q * 24, 14, f.c, 800); c.globalAlpha = 1 } }
  const bw = Math.min(250, V.w * 0.56); c.fillStyle = 'rgba(0,0,0,.5)'; rr(c, px - bw / 2, V.h * 0.3, bw, 9, 5); c.fillStyle = F.color; if (D.foe.hp > 0) rr(c, px - bw / 2, V.h * 0.3, Math.max(9, bw * D.foe.hp / D.foe.max), 9, 5); txt(c, F.name + (C?.star ? ' ★' : ''), px, V.h * 0.3 - 12, 13, '#ffe6b0')
  hud(c, pulse); parts.draw(c); c.restore()
  for (const f of fx) if (f.k === 'flash') { const q = 1 - (vis - f.t) * 4; if (q > 0) { c.fillStyle = `rgba(${f.c},${q * 0.32})`; c.fillRect(0, 0, V.w, V.h) } }
  if (label && vis - label.t < 0.9) { const q = vis - label.t; c.globalAlpha = clamp((0.9 - q) * 3.4, 0, 1); txt(c, label.s, V.w / 2, V.h * 0.45, label.size * (1 + 0.35 * Math.max(0, 1 - q * 7)), label.c, 900); c.globalAlpha = 1 }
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
  if (id === 'metro') { const a = D && D.id === 'metro' ? Math.sin(vis / (D.bar.step * 2) * Math.PI) * 0.55 : 0; c.save(); c.translate(0, -z * 0.6); c.rotate(a); c.fillStyle = '#fff1d0'; c.fillRect(-2, -z * 1.6, 4, z * 1.6); c.beginPath(); c.arc(0, -z * 1.1, z * 0.14, 0, TAU); c.fill(); c.restore() }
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
cv.addEventListener('pointerdown', (e) => { if (song) return stopSong(); if (!D || paused) return; const [x, y, r] = soloAt(); if (D.meter >= FULL && Math.hypot(e.clientX - x, e.clientY - y) < r + 10) return void D.solo(); const s = e.clientX > V.w / 2 ? 1 : 0; held.set(e.pointerId, s); tapped(s) })
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, (e) => { if (held.has(e.pointerId)) { const s = held.get(e.pointerId); held.delete(e.pointerId); if (![...held.values()].includes(s)) tapped(s, true) } })
const keys = { f: 0, a: 0, ArrowLeft: 0, j: 1, l: 1, ArrowRight: 1 }
addEventListener('keydown', (e) => { if (e.key === ' ' && D) { e.preventDefault(); D.solo() } if (!e.repeat && e.key in keys) tapped(keys[e.key]) }); addEventListener('keyup', (e) => { if (e.key in keys) tapped(keys[e.key], true) })
const kit = () => (R?.pedals.length ? R.pedals.map((id) => { const p = PEDALS.find((q) => q.id === id); return `<b>${p.name}</b> ${p.text}` }).join('<br>') : 'No pedals yet.')
function pause() { if (!D || paused || D.over) return; paused = true; band.suspend(); $('#pause-kit').innerHTML = kit(); $('#pause').hidden = false }
$('#hold').onclick = pause
document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })
$('#unpause').onclick = async () => { $('#pause').hidden = true; await band.start(() => sfx.muted); const at = vis; t0 = (fake ?? band.clock()) + 0.4 - at; heard = new Set(); held.clear(); D.resume(at); paused = false }
$('#quit').onclick = () => { D = null; paused = false; title() } // the night is saved at the door of this duel

// ---------- the night ----------
const hide = () => { for (const o of document.querySelectorAll('.overlay')) o.hidden = true; $('#hold').hidden = true }
const keep = () => save.set('run', R), pc = (a, b) => (b ? Math.round(a / b * 100) : 0) + '%', pedal = (id) => PEDALS.find((p) => p.id === id)
function show(title, text, list, who = []) {
  hide(); doors = who; $('#pick').classList.toggle('peek', !!who.length); $('#hist').hidden = true; $('#hist-text').textContent = ''; $('#pick-title').textContent = title; $('#pick-text').innerHTML = text; const h = $('#pick-list'); h.innerHTML = ''; h.className = 'choices' + (list.some((o) => o.pair) ? ' pair' : '')
  for (const o of list) { const b = document.createElement('button'); b.className = 'choice'; b.innerHTML = o.html; b.onclick = () => { sfx.click(); o.on() }; h.appendChild(b) } $('#pick').hidden = false; $('#pick').scrollTop = 0
}
const strip = (l) => `<svg viewBox="0 0 160 30" class="strip">${Array.from({ length: 16 }, (_, c) => { const n = l.find((q) => q.c === c), x = (c >> 1) * 20 + 1; return `<rect x="${x}" y="${(c & 1) * 15 + 1}" width="18" height="12" rx="3" fill="${n ? (n.lv > 1 ? '#fff0b0' : c & 1 ? RIGHT : LEFT) : '#ffffff16'}"/>` }).join('')}</svg>`
const steps = () => `<span class="night">${Array.from({ length: 9 }, (_, i) => `<i class="${i < R.at ? 'won' : i === R.at ? 'here' : ''}">${i < R.at ? '' : U.BOSS[i] ? '♛' : ''}</i>`).join('')}</span>`
const prize = (c) => [...c.pedals.map((id) => `<u>${pedal(id).name}</u> ${pedal(id).text}`), ...(c.heal ? [`<u>♥ ${c.heal}</u> A good night’s sleep.`] : [])].join('<br>')
function pick() {
  D = null; song = null; R.stage = 'pick'; keep(); const l = U.offersAt(R), A = U.ACTS[U.actOf(R)]
  show(l[0].boss ? FOES[l[0].id].name : A.name, `${steps()}<br><span style="color:#ff8aa5">♥ ${R.hp}/${R.max}</span>${R.hook.length ? ` · you bring ${R.hook.length} notes with you` : ''}`, l.map((c) => { const F = FOES[c.id]; return { pair: l.length > 1, html: `<b style="color:${F.color}">${F.name}${c.star ? ' ★' : ''}</b>${F.trick}${c.star ? '<br><i>Star turn: a third more health.</i>' : ''}<hr>${c.boss ? 'Beat them and choose one of three pedals.' : 'You win: ' + prize(c)}`, on: () => begin(c) } }), l.map((c) => c.id))
}
function ended() {
  const d = D, c = C, s = d.stats, won = d.over === 'won', n = s.perfect + s.good + s.miss; D = null; if (!R) return title(); R.perfect += s.perfect; R.notes += n; save.set('best', Math.max(save.get('best', 0), R.at + (won ? 1 : 0)))
  // learn this player's (and these headphones') delay, a little after every duel
  if (s.off.length >= 14) { const m = [...s.off].sort((a, b) => a - b)[s.off.length >> 1]; if (Math.abs(m) > 0.008) { calib = clamp(calib + m * 0.6, -0.15, 0.3); save.set('calib', calib) } }
  const loop = U.loopOf(d), stats = `${strip(loop)}${pc(s.perfect, n)} perfect · best streak ${s.best}${s.solos ? ` · ${s.solos} solo${s.solos > 1 ? 's' : ''}` : ''}`
  if (!won) { save.del('run'); R.song.push({ id: d.id, loop }); const g = R.song; keepSong('An unfinished night'); show('The curtain falls', `${d.F.name} takes the bow.<br>${stats}`, [{ html: '<b>Hear what you played</b>', on: () => startSong(g, again) }, { html: '<b>Another night</b>', on: choose }, { html: '<b>Title</b>', on: title }]); return hist(d) }
  const gift = U.win(R, c, d); if (R.done) return finale(); const bow = `${d.F.name} ${d.id === 'duo' ? 'bow' : 'bows'}`
  if (gift) { R.stage = 'gift'; R.gift = gift; keep(); gifts(bow, stats) } else { R.stage = 'pick'; keep(); show(bow, stats, [{ html: `<b>Next</b>${c.pedals.length || c.heal ? 'You take: ' + prize(c) : ''}`, on: pick }]) } hist(d)
}
const gifts = (t = 'Choose a pedal', s = '') => show(t, s, R.gift.map((id) => ({ html: `<b>${pedal(id).name}</b>${pedal(id).text}`, on: () => { U.take(R, id); R.gift = null; sfx.power(); pick() } })))
const enter = () => (R.stage === 'gift' && R.gift ? gifts() : pick())
const again = () => show('The curtain falls', '', [{ html: '<b>Another night</b>', on: choose }, { html: '<b>Title</b>', on: title }])
function hist(d) { const o = d.stats.off, med = o.length ? [...o].sort((a, b) => a - b)[o.length >> 1] : 0, bins = Array(15).fill(0); for (const x of o) bins[clamp(Math.round(x * 1000 / 16) + 7, 0, 14)]++; const m = Math.max(1, ...bins); $('#hist').innerHTML = bins.map((b, i) => `<i class="${Math.abs(i - 7) * 0.016 <= d.pw ? 'p' : ''}" style="height:${b / m * 100}%"></i>`).join(''); $('#hist').hidden = !o.length; $('#hist-text').textContent = o.length ? `early ← your timing → late · middle ${med > 0 ? '+' : ''}${Math.round(med * 1000)} ms${Math.abs(med) > 0.02 ? ', adjusted for next time' : ''}` : '' }
function finale() {
  const late0 = save.get('late', 0); save.set('wins', save.get('wins', 0) + 1); if (!R.slow) save.set('late', Math.max(late0, Math.min(U.LATE.length, R.late + 1))); keepSong(`Night ${save.get('wins', 0)}`); save.del('run'); const g = R.song, r = R
  const end = () => show('He puts down the baton', `“That was all yours,” he says. “I had nothing left to add.”<br><br>${pc(r.perfect, r.notes)} perfect over nine duels.${save.get('late', 0) > late0 ? `<br><b>Late show ${save.get('late', 0)} is open:</b> ${U.LATE[save.get('late', 0) - 1]}` : ''}`, [{ html: `<b style="color:${GOLD}">Hear your night</b>All nine loops, as one song.`, on: () => startSong(g, end) }, { html: '<b>Another night</b>', on: choose }, { html: '<b>Title</b>', on: title }]); sfx.win(); end()
}

// ---------- your night, as a song ----------
const TUNE = { ...FOES.metro, id: 'song', root: 57, bpm: 100, color: '#ffe6b0' }, BEAT = 30 / TUNE.bpm
const keepSong = (name) => { const l = save.get('songs', []); l.unshift({ name, date: new Date().toLocaleDateString(), song: R.song }); save.set('songs', l.slice(0, 6)) }
async function startSong(g, then) { hide(); await band.start(() => sfx.muted); song = { g, then, t0: band.clock() + 0.4, s: 0, act: 0 }; vis = 0 }
function stopSong() { const f = song.then; song = null; f() }
const songBars = 2 // each loop comes round twice, over the bass of the one before
function playSong() {
  vis = band.clock() - song.t0; const len = song.g.length * songBars * N; song.act = Math.min(2, Math.floor(clamp(vis / BEAT / N / songBars, 0, 8) / 3))
  while (song.s * BEAT < vis + 0.16) { const s = song.s++, k = s % N, bar = Math.floor(s / N), i = Math.floor(bar / songBars), at = band.toAudio(song.t0 + s * BEAT); if (s === len) band.finale(TUNE, true); if (s >= len) { if (s > len + 12) return stopSong(); continue }
    band.groove(TUNE, k, at, 'parry', i / song.g.length, bar, BEAT); const l = song.g[i], F = { ...FOES[l.id], root: TUNE.root, scale: TUNE.scale }; for (const n of l.loop) if (n.c >> 1 === k) mine(n.c, at, 1, F); if (i && bar % 2) for (const n of song.g[i - 1].loop) if (n.c >> 1 === k && !(n.c & 1)) mine(n.c, at, 0.5, F) }
}
function drawSong(c, pulse) {
  const s = Math.max(0, vis / BEAT), i = clamp(Math.floor(s / N / songBars), 0, song.g.length - 1), l = song.g[i], k = s % N, F = FOES[l.id], w = Math.min(V.w * 0.86, 420), cw = w / N, x0 = V.w / 2 - w / 2, y0 = V.h * 0.52
  mask(c, V.w / 2, V.h * 0.22, Math.min(V.w * 0.16, 70), F, pulse, 0, 0, [0, 0]); c.fillStyle = 'rgba(10,5,16,.72)'; rr(c, x0 - 12, y0 - 14, w + 24, cw * 2.4 + 24, 16)
  for (let q = 0; q < N; q++) for (const side of [0, 1]) { const n = l.loop.find((o) => o.c === cell(q, side)), hot = n && k >= q && k < q + 0.6; c.fillStyle = n ? (hot ? '#fff' : side ? RIGHT : LEFT) : '#ffffff12'; rr(c, x0 + q * cw + 3, y0 + side * cw * 1.2 - (hot ? 3 : 0), cw - 6, cw * 1.05, 6) }
  c.fillStyle = '#fff'; c.fillRect(x0 + k / N * w, y0 - 8, 3, cw * 2.4 + 10); txt(c, F.name, V.w / 2, V.h * 0.4, 18, F.color); txt(c, `${i + 1} / ${song.g.length}`, V.w / 2, V.h * 0.43, 13, '#ffffff80', 500); txt(c, 'tap to stop', V.w / 2, V.h * 0.94, 13, '#ffffff80', 500)
}

// ---------- title ----------
let late = null
function title() { D = null; song = null; R = null; hide(); doors = []; const b = save.get('best', 0), run = save.get('run', null); $('#best').textContent = b ? `Furthest ${b}/9 · nights won ${save.get('wins', 0)}` : ''; $('#resume').hidden = !run; if (run) $('#resume').textContent = `Continue · duel ${Math.min(9, run.at + 1)} of 9`; $('#songs').hidden = !save.get('songs', []).length; $('#title').hidden = false }
function newRun(first) { R = U.newRun((Math.random() * 2 ** 31) | 0, { late: late || 0, slow: save.get('slow', false) }); if (first) begin(U.offersAt(R)[0], { lesson: true, tough: 0.45 }); else pick() }
function choose() {
  const top = save.get('late', 0); if (late == null || late > top) late = top; const slow = save.get('slow', false)
  show('Tonight', 'Nine duels, about ten minutes. It saves after each one.', [{ html: '<b>Go out</b>', on: () => newRun() }, { html: `<b>Tempo: ${slow ? 'gentle' : 'as written'}</b>${slow ? 'Slower, with kinder timing and 4 more hearts. Late shows do not open at this speed.' : 'Tap for a gentler night.'}`, on: () => { save.set('slow', !slow); choose() } }, ...(top ? [{ html: `<b>Late show ${late} of ${top}</b>${late ? U.LATE.slice(0, late).join(' ') : 'Off. Tap for harder nights.'}`, on: () => { late = (late + 1) % (top + 1); choose() } }] : []), { html: '<b>Lesson again</b>Start the night with the first song.', on: () => newRun(true) }, { html: '<b>Back</b>', on: title }])
}
$('#play').onclick = () => { band.start(() => sfx.muted); if (!save.get('taught', false)) { save.set('taught', true); newRun(true) } else choose() }
$('#resume').onclick = () => { band.start(() => sfx.muted); R = save.get('run', null); enter() }
$('#how').onclick = () => { $('#help').hidden = false } ; $('#help-close').onclick = () => { $('#help').hidden = true }
$('#songs').onclick = () => show('Your songs', 'The last six nights, as you played them.', [...save.get('songs', []).map((g) => ({ html: `<b>${g.name}</b>${g.date} · ${g.song.length} duels`, on: () => startSong(g.song, () => $('#songs').onclick()) })), { html: '<b>Back</b>', on: title }])
// calibration
let cal = null
$('#cal').onclick = async () => { await band.start(() => sfx.muted); $('#calib').hidden = false; const s = band.clock() + 0.6; cal = { s, i: 0, taps: [] }; const go = () => { if (!cal) return; while (cal.s + cal.i * 0.6 < band.clock() + 0.3) band.click(band.toAudio(cal.s + cal.i++ * 0.6), cal.i % 4 === 1); setTimeout(go, 80) }; go(); $('#cal-text').textContent = `Current correction: ${Math.round(calib * 1000)} ms` }
$('#tap').addEventListener('pointerdown', () => { if (!cal) return; const d = (band.clock() - cal.s) / 0.6, o = (d - Math.round(d)) * 0.6; cal.taps.push(o); const l = cal.taps.slice(-12).sort((a, b) => a - b), m = l[l.length >> 1]; if (cal.taps.length >= 8) { calib = clamp(m, -0.15, 0.25); save.set('calib', calib) } $('#cal-text').textContent = cal.taps.length < 8 ? `${8 - cal.taps.length} more` : `Correction saved: ${Math.round(calib * 1000)} ms` })
$('#cal-done').onclick = () => { cal = null; $('#calib').hidden = true }
$('#mute').onclick = (e) => { e.currentTarget.textContent = sfx.toggle() ? '🔇' : '🔊'; band.volume() }
$('#mute').textContent = sfx.muted ? '🔇' : '🔊'
title()
window.__parry = { get D() { return D }, get R() { return R }, set R(v) { R = v }, set clock(v) { fake = v }, get clock() { return fake }, get t() { return T() }, get song() { return song }, get endAt() { return endAt }, tapped, begin, newRun, pick, update, draw, ended, title, U, save, geo, soloAt, get calib() { return calib } }
