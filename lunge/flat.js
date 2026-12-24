// The same rooms without WebGL: a plain drawn board for phones whose 3D picture fails or
// crawls. It answers to the same calls as gfx.js, so the game does not know the difference.
import { FOES, WEAPONS } from './sim.js'
import { LOOK } from './gfx.js'
export function makeFlat(cv) {
  const c = cv.getContext('2d'), cam = { yaw: 0, pitch: 1, dist: 30, tx: 0, ty: 0, tz: 0, cy: 0.44, shake: 0 }, RM = 9000, ribs = new Float32Array(RM * 9), PM = 300, dots = new Float32Array(PM * 8), list = []; let w = 0, h = 0, u = 40, L = []
  const css = (k, a = 1, m = 1) => `rgba(${k.map((v) => Math.round(Math.min(1, Math.max(0, v * m) ** (1 / 1.6)) * 255)).join()},${Math.min(1, a)})`
  const look = () => { w = innerWidth; h = innerHeight; u = 3.23 * h / 2 / cam.dist }
  const project = (x, z, y = 0) => { look(); return [w / 2 + (x - cam.tx) * u, h * cam.cy + (z - cam.tz) * u * 0.92 - (y - cam.ty) * u * 0.4] }
  const put = (name, x, z, y, o = {}) => { list.push([name, x, z, y, o]) }, hexa = (X, Y, s) => { c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.lineTo(X + Math.sin(a) * s, Y + Math.cos(a) * s * 0.92) } c.closePath() }
  const GROUND = new Set(['tile', 'maw', 'muscle', 'gash', 'web', 'node', 'pad', 'hexring']), SKIP = new Set(['rib', 'horn', 'fold', 'pump', 'dendrite', 'land', 'lid', 'iris', 'spines', 'segment', 'gem', 'spark', 'rope']), ICON = { house: '🏠', tree: '🌲', lamp: '🏮', door: '🚪', wall: '🦷' }
  function one([name, x, z, y, o]) {
    const [X, Y] = project(x, z, y), k = o.c || [0.6, 0.6, 0.6], a = (o.a ?? 1) * (1 - (o.gone || 0)), s = u * 0.577 * (o.s ?? 1); if (a <= 0.02 || s < 0.5) return; c.globalAlpha = Math.min(1, a)
    if (name === 'tile') { if (y < -3) return; c.fillStyle = css(k, 1, 0.3); hexa(X, Y + u * 0.2, s); c.fill(); c.fillStyle = css(k, 1, 0.8); hexa(X, Y, s * 0.97); c.fill(); return }
    if (name === 'maw') { c.fillStyle = '#0a0406'; hexa(X, Y, s * 0.95); c.fill(); c.strokeStyle = '#e8d8b8'; c.lineWidth = 3; c.setLineDash([3, 4]); c.stroke(); c.setLineDash([]); return }
    if (name === 'pad') { c.fillStyle = css(k); hexa(X, Y, s * 0.88); c.fill(); return } if (name === 'hexring' || name === 'muscle') { c.strokeStyle = css(k); c.lineWidth = 3; hexa(X, Y, s * 0.8); c.stroke(); return }
    if (name === 'node' || name === 'knot') { c.fillStyle = css(k); c.beginPath(); c.arc(X, Y, u * (name === 'knot' ? 0.1 : 0.2), 0, 7); c.fill(); return } if (name === 'gash') { c.strokeStyle = css(k); c.lineWidth = 6; c.beginPath(); c.moveTo(X - u * 0.3, Y); c.lineTo(X + u * 0.3, Y); c.stroke(); return }
    if (name === 'web') { c.strokeStyle = '#fff9'; c.lineWidth = 1.5; for (let i = 0; i < 3; i++) { const q = i * Math.PI / 3; c.beginPath(); c.moveTo(X - Math.cos(q) * u * 0.4, Y - Math.sin(q) * u * 0.4); c.lineTo(X + Math.cos(q) * u * 0.4, Y + Math.sin(q) * u * 0.4); c.stroke() } return }
    if (name === 'sea') { c.fillStyle = css(k, 0.3); hexa(X, Y, u * 5); c.fill(); return } if (ICON[name]) { c.font = `${u * 0.7 * (o.s ?? 1)}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ICON[name], X, Y - u * 0.15); return }
    if (name.startsWith('w_')) { const W = WEAPONS[name.slice(2)]; c.font = `900 ${u * 0.5}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = W.color; c.fillText(W.icon, X, Y); return } if (name === 'shield') { c.strokeStyle = '#dfe8ff'; c.lineWidth = 5; const q = Math.PI / 2 - (o.yaw || 0); c.beginPath(); c.arc(X, Y - u * 0.1, u * 0.42, q - 1.2, q + 1.2); c.stroke(); return }
    const F = FOES[name], hero = name === 'hero', r = u * (F?.boss || hero ? 0.42 : 0.34) * (o.s ?? 1); if (r < 1) return; c.fillStyle = '#0006'; c.beginPath(); c.ellipse(X, Y + r * 0.5, r, r * 0.4, 0, 0, 7); c.fill(); c.fillStyle = hero ? '#f4f7ff' : css(k, 1, o.flash > 0.1 ? 3 : 1); c.strokeStyle = '#1a0b12'; c.lineWidth = 2.5; c.beginPath(); if (hero || name === 'rival') { c.moveTo(X, Y + r); c.lineTo(X - r * 0.45, Y - r * 0.6); c.arc(X, Y - r * 0.6, r * 0.45, Math.PI, 0); c.closePath() } else c.arc(X, Y - r * 0.2, r, 0, 7); c.fill(); c.stroke()
    if (!hero) { c.fillStyle = '#1a0b12'; c.font = `800 ${r}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText((F?.name || '?').replace(/^(The |A )/, '')[0], X, Y - r * 0.18) }
  }
  function draw(S) {
    look(); const r = Math.min(devicePixelRatio || 1, 2); if (cv.width !== (w * r | 0) || cv.height !== (h * r | 0)) { cv.width = w * r; cv.height = h * r } c.setTransform(r, 0, 0, r, 0, 0); c.globalAlpha = 1; c.fillStyle = css(LOOK[S.look].haze, 1, 0.35); c.fillRect(0, 0, w, h)
    if (S.land) for (const q of L) { const [X, Y] = project(q[0], q[1], q[2]), s = u * q[3] * 1.1; c.fillStyle = css(q[4], 1, 0.6 + q[2] * 0.35); c.fillRect(X - s / 2, Y - s / 2, s, s * 1.3) }
    const J = list.splice(0).filter((q) => !SKIP.has(q[0])); for (const q of J) if (q[0] === 'tile') one(q); for (const q of J) if (q[0] !== 'tile' && GROUND.has(q[0])) one(q); c.globalAlpha = 1
    for (let i = 0; i + 2 < S.nr; i += 3) { const o = i * 9, d = ribs[o + 8]; if (d >= 0 && d % 1 > 0.55) continue; const a = ribs[o + 6]; c.fillStyle = css([ribs[o + 3], ribs[o + 4], ribs[o + 5]], a >= 1.0001 ? (a - 1) * 0.8 : a); c.beginPath(); for (let j = 0; j < 3; j++) { const p = o + j * 9, q = project(ribs[p], ribs[p + 2], ribs[p + 1]); j ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]) } c.fill() }
    J.filter((q) => !GROUND.has(q[0])).sort((a, b) => a[2] - b[2]).forEach(one); c.globalAlpha = 1; if (S.flash > 0.02) { c.fillStyle = `rgba(255,255,255,${S.flash})`; c.fillRect(0, 0, w, h) }
  }
  return { flat: true, cam, put, draw, project, wide() {}, land(l) { L = l }, ribs, RM, dots, PM, quality() {}, qual: 1 }
}
