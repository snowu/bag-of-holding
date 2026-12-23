// The same stage without WebGL: a plain drawn board for phones whose 3D picture fails or
// crawls. It answers to the same calls as gfx.js, so the game does not know the difference.
import { FOES, ASPECTS } from './sim.js'
export function makeFlat(cv) {
  const c = cv.getContext('2d'), cam = { yaw: 0, pitch: 1, dist: 21, tx: 0, ty: 0, tz: 0, cy: 0.42, shake: 0 }, RM = 9000, ribs = new Float32Array(RM * 9), PM = 300, dots = new Float32Array(PM * 8), list = []
  let w = 0, h = 0, u = 40, oy = 0
  const css = (k, a = 1, m = 1) => `rgba(${k.map((v) => Math.round(Math.min(1, Math.max(0, v * m) ** (1 / 1.6)) * 255)).join()},${Math.min(1, a)})`
  const look = () => { w = innerWidth; h = innerHeight; u = Math.min((w - 12) / 7.2, 30 / cam.dist * h / 21 * 0.98); oy = h * cam.cy + 6 }
  const project = (x, y, z) => { look(); return [w / 2 + (x - 3) * u, oy + (y - 3) * u - z * u * 0.42] }
  function pick(px, py, tall) { look(); for (const up of [true, false]) for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) { const t = tall(x, y); if (up !== t > 0) continue; const [X, Y] = project(x, y, t); if (Math.abs(px - X) <= u / 2 && Math.abs(py - Y) <= u / 2) return [x, y] } return [Math.round((px - w / 2) / u + 3), Math.round((py - oy) / u + 3)] }
  const put = (name, x, y, z, o = {}) => { if (name !== 'gear' && name !== 'shaft' && name !== 'cap') list.push([name, x, y, z, o]) }
  const box = (x, y, s, r) => { c.beginPath(); c.moveTo(x - s + r, y - s); c.arcTo(x + s, y - s, x + s, y + s, r); c.arcTo(x + s, y + s, x - s, y + s, r); c.arcTo(x - s, y + s, x - s, y - s, r); c.arcTo(x - s, y - s, x + s, y - s, r); c.closePath() }
  const GROUND = { tile: 1, crack: 1, wall: 1, plate: 2 }, ICON = { bell: '🔔', altar: '🏺', flame: '🔥', gate: '⛩️', charge: '💣', spark: '✴️', key: '🗝️' }
  function one([name, x, y, z, o]) {
    const [X, Y] = project(x, y, z), k = o.c || [.6, .6, .6], a = (o.a ?? 1) * (1 - (o.gone || 0)); if (a <= 0.02) return; c.globalAlpha = Math.min(1, a + (o.a < 1 ? 0.12 : 0))
    if (name === 'tile' || name === 'crack') { if (z < -1) return; c.fillStyle = css(k, 1, 0.75); box(X, Y, u * 0.48, 4); c.fill(); if (z > 0.1) { c.fillStyle = css(k, 1, 0.3); c.fillRect(X - u * 0.48, Y + u * 0.46, u * 0.96, u * 0.3) } if (name === 'crack') { c.strokeStyle = '#0008'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X - u * 0.4, Y - u * 0.2); c.lineTo(X, Y + u * 0.05); c.lineTo(X + u * 0.15, Y - u * 0.4); c.moveTo(X, Y + u * 0.05); c.lineTo(X + u * 0.3, Y + u * 0.4); c.stroke() } return }
    if (name === 'wall') { c.fillStyle = css(k, 1, 0.3); box(X, Y, u * 0.48, 4); c.fill(); c.fillStyle = css(k, 1, 0.8); box(X, Y - u * 0.14, u * 0.42, 4); c.fill(); return }
    if (name === 'plate') { c.fillStyle = css(k); c.save(); c.translate(X, Y); c.rotate(0.785); c.fillRect(-u * 0.2, -u * 0.2, u * 0.4, u * 0.4); c.restore(); return }
    if (name === 'posts') { c.fillStyle = css(k); c.fillRect(X - u * 0.46, Y - u * 0.4, u * 0.1, u * 0.8); c.fillRect(X + u * 0.36, Y - u * 0.4, u * 0.1, u * 0.8); return }
    if (name === 'gate') { if (z < -0.5) return; c.fillStyle = css(k); for (let i = -1; i < 2; i++) c.fillRect(X + i * u * 0.2 - 2, Y - u * 0.4, 4, u * 0.8); return }
    if (name === 'gem') { const s = Math.max(2, (o.s || 0.2) * u * 0.4); if ((o.s || 1) < 0.01) return; c.fillStyle = css(k); c.beginPath(); c.moveTo(X, Y - s); c.lineTo(X + s, Y); c.lineTo(X, Y + s); c.lineTo(X - s, Y); c.fill(); return }
    if (name === 'hand') { c.save(); c.translate(X, Y); c.rotate(-(o.roll || 0)); c.fillStyle = '#222'; c.fillRect(-2, -u * 0.5, 4, u * 0.5); c.restore(); return }
    if (name === 'frame') return
    if (ICON[name]) { if (name === 'key' && z > 0.3) return; c.font = `${u * (name === 'key' ? 0.35 : 0.62)}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ICON[name], X, Y); return }
    const self = name.startsWith('s_'), F = FOES[name.startsWith('twin') ? 'twin' : name], s = u * (F?.boss ? 0.46 : 0.33) * (o.s && !self && !F?.boss ? Math.min(1.1, o.s) : 1); if (s < 1) return
    c.fillStyle = '#0006'; c.beginPath(); c.ellipse(X, Y + s * 0.85, s * 0.9, s * 0.3, 0, 0, 7); c.fill(); c.fillStyle = css(k, 1, o.flash > 0.1 ? 3 : 1); c.strokeStyle = o.flash > 0.1 ? '#fff' : '#0b0d1c'; c.lineWidth = 2.5; c.beginPath()
    if (self) { c.moveTo(X, Y - s * 1.35); c.quadraticCurveTo(X + s * 1.1, Y - s * 0.2, X + s * 0.85, Y + s * 0.8); c.lineTo(X - s * 0.85, Y + s * 0.8); c.quadraticCurveTo(X - s * 1.1, Y - s * 0.2, X, Y - s * 1.35) } else c.arc(X, Y, s, 0, 7)
    c.fill(); c.stroke(); c.fillStyle = '#10121f'; c.font = `800 ${s * 0.95}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText((self ? ASPECTS[name.slice(2)].name : F ? F.name.replace('The ', '') : '?')[0], X, Y + (self ? s * 0.15 : 0))
  }
  function draw(S) {
    look(); const r = Math.min(devicePixelRatio || 1, 2); if (cv.width !== (w * r | 0) || cv.height !== (h * r | 0)) { cv.width = w * r; cv.height = h * r } c.setTransform(r, 0, 0, r, 0, 0); c.globalAlpha = 1; c.fillStyle = ['#0c1024', '#170f22', '#1d0d14'][S.act]; c.fillRect(0, 0, w, h)
    const J = list.splice(0); for (const q of J) if (GROUND[q[0]] === 1) one(q); for (const q of J) if (GROUND[q[0]] === 2) one(q); c.globalAlpha = 1
    for (let i = 0; i + 2 < S.nr; i += 3) { const o = i * 9, d = ribs[o + 8]; if (d >= 0 && d % 1 > 0.55) continue; const a = ribs[o + 6]; c.fillStyle = css([ribs[o + 3], ribs[o + 4], ribs[o + 5]], a >= 1.0001 ? (a - 1) * 0.8 : a); c.beginPath(); for (let j = 0; j < 3; j++) { const p = o + j * 9, q = project(ribs[p] + 3, ribs[p + 2] + 3, ribs[p + 1]); j ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]) } c.fill() }
    J.filter((q) => !GROUND[q[0]]).sort((a, b) => a[2] - b[2]).forEach(one); c.globalAlpha = 1
    if (S.flash > 0.02) { c.fillStyle = `rgba(255,255,255,${S.flash})`; c.fillRect(0, 0, w, h) }
  }
  return { flat: true, cam, put, draw, project, pick, ribs, RM, dots, PM, quality() {}, qual: 1 }
}
