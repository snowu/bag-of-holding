// Shared engine: canvas, loop, input helpers, juice, synth audio,
// seeded RNG, saves, offline service worker and the install button.
// Every game imports this as ../shared/core.js. No build step, no network.

export const $ = (s, r = document) => r.querySelector(s)
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
export const lerp = (a, b, t) => a + (b - a) * t
export const ease = {
  out: (t) => 1 - (1 - t) * (1 - t),
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  inOut: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  outBack: (t) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2) },
}

// ---------- seeded RNG ----------
export function rng(seed = (Math.random() * 2 ** 32) >>> 0) {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const r = {
    seed,
    next,
    float: (a = 0, b = 1) => a + next() * (b - a),
    int: (a, b) => a + Math.floor(next() * (b - a + 1)),
    chance: (p) => next() < p,
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    shuffle: (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]] } return arr },
    weighted: (items) => { const tot = items.reduce((s, i) => s + i.w, 0); let x = next() * tot; for (const i of items) { if ((x -= i.w) < 0) return i } return items[items.length - 1] },
  }
  return r
}
export function dailySeed(salt = 0) {
  const d = new Date()
  return (d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()) * 31 + salt
}

// ---------- saves ----------
export function store(game) {
  const k = (n) => `carry-on:${game}:${n}`
  return {
    get(n, def) { try { const v = localStorage.getItem(k(n)); return v == null ? def : JSON.parse(v) } catch { return def } },
    set(n, v) { try { localStorage.setItem(k(n), JSON.stringify(v)) } catch {} },
    del(n) { try { localStorage.removeItem(k(n)) } catch {} },
  }
}

// ---------- canvas ----------
// Sizes a canvas to the window at device resolution. ctx is pre-scaled so
// games draw in CSS pixels; view.w/view.h are CSS pixels.
export function fullCanvas(canvas, onResize) {
  const ctx = canvas.getContext('2d')
  const view = { w: 0, h: 0, dpr: 1, ctx, canvas }
  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3)
    const w = window.innerWidth, h = window.innerHeight
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr)
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px'
    view.w = w; view.h = h; view.dpr = dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    onResize && onResize(view)
  }
  window.addEventListener('resize', fit)
  window.addEventListener('orientationchange', () => setTimeout(fit, 120))
  fit()
  return view
}

// Fixed-step loop. update(dt) at 60Hz, render(alpha) every frame. Pauses when hidden.
export function loop(update, render, step = 1 / 60) {
  let last = performance.now(), acc = 0, running = true
  function frame(now) {
    if (!running) return
    let dt = (now - last) / 1000
    last = now
    if (dt > 0.25) dt = 0.25
    acc += dt
    while (acc >= step) { update(step); acc -= step }
    render(acc / step)
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) running = false
    else if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame) }
  })
}

// ---------- juice ----------
export class Shake {
  constructor() { this.t = 0; this.mag = 0; this.x = 0; this.y = 0 }
  add(mag) { this.mag = Math.max(this.mag, mag); this.t = 1 }
  update(dt) {
    this.mag *= Math.pow(0.0008, dt)
    if (this.mag < 0.2) this.mag = 0
    this.x = (Math.random() * 2 - 1) * this.mag
    this.y = (Math.random() * 2 - 1) * this.mag
  }
}

export class Particles {
  constructor() { this.list = [] }
  burst(x, y, n, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = o.angle != null ? o.angle + (Math.random() - 0.5) * (o.spread ?? Math.PI * 2) : Math.random() * Math.PI * 2
      const s = (o.speed ?? 120) * (0.35 + Math.random() * 0.8)
      this.list.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: (o.life ?? 0.5) * (0.6 + Math.random() * 0.6), age: 0,
        size: (o.size ?? 3) * (0.6 + Math.random() * 0.8),
        color: Array.isArray(o.color) ? o.color[Math.floor(Math.random() * o.color.length)] : (o.color ?? '#fff'),
        grav: o.grav ?? 0, drag: o.drag ?? 2.5, shape: o.shape ?? 'sq',
      })
    }
  }
  text(x, y, str, o = {}) {
    this.list.push({ x, y, vx: 0, vy: o.vy ?? -50, life: o.life ?? 0.8, age: 0, size: o.size ?? 16, color: o.color ?? '#fff', grav: 0, drag: 1.5, shape: 'text', str })
  }
  ring(x, y, o = {}) {
    this.list.push({ x, y, vx: 0, vy: 0, life: o.life ?? 0.35, age: 0, size: o.size ?? 40, color: o.color ?? '#fff', grav: 0, drag: 0, shape: 'ring', w: o.width ?? 3 })
  }
  update(dt) {
    const L = this.list
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i]
      p.age += dt
      if (p.age >= p.life) { L[i] = L[L.length - 1]; L.pop(); continue }
      const d = Math.exp(-p.drag * dt)
      p.vx *= d; p.vy = p.vy * d + p.grav * dt
      p.x += p.vx * dt; p.y += p.vy * dt
    }
  }
  draw(ctx) {
    for (const p of this.list) {
      const t = p.age / p.life
      ctx.globalAlpha = 1 - t * t
      ctx.fillStyle = p.color
      if (p.shape === 'text') {
        ctx.font = `bold ${p.size}px system-ui, sans-serif`
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'
        ctx.strokeText(p.str, p.x, p.y); ctx.fillText(p.str, p.x, p.y)
      } else if (p.shape === 'ring') {
        ctx.strokeStyle = p.color; ctx.lineWidth = p.w * (1 - t)
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * ease.outCubic(t), 0, Math.PI * 2); ctx.stroke()
      } else if (p.shape === 'circle') {
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 - t * 0.5), 0, Math.PI * 2); ctx.fill()
      } else {
        const s = p.size * (1 - t * 0.6)
        ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s)
      }
    }
    ctx.globalAlpha = 1
  }
}

export function buzz(ms) { try { if (!sfx.muted && navigator.vibrate) navigator.vibrate(ms) } catch {} }

// ---------- synth audio ----------
let ac = null, master = null, noiseBuf = null
function audio() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    ac = new AC()
    master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination)
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate)
    const d = noiseBuf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  if (ac.state === 'suspended') ac.resume()
  return ac
}
// Unlock on first touch (mobile browsers start audio suspended).
window.addEventListener('pointerdown', () => { if (!sfx.muted) audio() }, { once: true })

// tone({f, f2, type, d, v, delay, noise, q})
export function tone(o) {
  if (sfx.muted) return
  const a = audio(); if (!a) return
  const t0 = a.currentTime + (o.delay || 0), d = o.d ?? 0.12, v = o.v ?? 0.25
  const g = a.createGain()
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(v, t0 + Math.min(0.01, d / 4))
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + d)
  let src
  if (o.noise) {
    src = a.createBufferSource(); src.buffer = noiseBuf
    const flt = a.createBiquadFilter(); flt.type = o.filter || 'lowpass'; flt.frequency.setValueAtTime(o.f ?? 2000, t0)
    if (o.f2) flt.frequency.exponentialRampToValueAtTime(o.f2, t0 + d)
    flt.Q.value = o.q ?? 1
    src.connect(flt); flt.connect(g)
  } else {
    src = a.createOscillator(); src.type = o.type || 'square'
    src.frequency.setValueAtTime(o.f ?? 440, t0)
    if (o.f2) src.frequency.exponentialRampToValueAtTime(o.f2, t0 + d)
    src.connect(g)
  }
  g.connect(master)
  src.start(t0); src.stop(t0 + d + 0.02)
}

export const sfx = {
  muted: (() => { try { return localStorage.getItem('carry-on:mute') === '1' } catch { return false } })(),
  toggle() { this.muted = !this.muted; try { localStorage.setItem('carry-on:mute', this.muted ? '1' : '0') } catch {} ; return this.muted },
  hit() { tone({ noise: true, f: 3000, f2: 300, d: 0.12, v: 0.35 }); tone({ type: 'square', f: 180, f2: 60, d: 0.1, v: 0.15 }) },
  kill() { tone({ noise: true, f: 5000, f2: 200, d: 0.22, v: 0.35 }); tone({ type: 'sawtooth', f: 300, f2: 40, d: 0.2, v: 0.15 }) },
  hurt() { tone({ type: 'sawtooth', f: 220, f2: 50, d: 0.3, v: 0.3 }); tone({ noise: true, f: 800, d: 0.25, v: 0.3 }) },
  swing() { tone({ noise: true, f: 1200, f2: 4000, d: 0.08, v: 0.15, filter: 'bandpass', q: 2 }) },
  step() { tone({ type: 'triangle', f: 160, f2: 110, d: 0.05, v: 0.12 }) },
  dash() { tone({ noise: true, f: 600, f2: 3000, d: 0.12, v: 0.2, filter: 'bandpass', q: 3 }) },
  pickup() { tone({ type: 'square', f: 660, d: 0.06, v: 0.12 }); tone({ type: 'square', f: 990, d: 0.08, v: 0.12, delay: 0.06 }) },
  coin() { tone({ type: 'square', f: 988, d: 0.05, v: 0.1 }); tone({ type: 'square', f: 1319, d: 0.12, v: 0.1, delay: 0.05 }) },
  power() { [0, 1, 2, 3].forEach((i) => tone({ type: 'square', f: 330 * Math.pow(1.26, i), d: 0.1, v: 0.12, delay: i * 0.06 })) },
  parry() { tone({ type: 'square', f: 1800, f2: 900, d: 0.15, v: 0.2 }); tone({ type: 'triangle', f: 2400, d: 0.25, v: 0.15 }); tone({ noise: true, f: 6000, d: 0.08, v: 0.2, filter: 'highpass' }) },
  boom() { tone({ noise: true, f: 1200, f2: 60, d: 0.5, v: 0.5 }); tone({ type: 'sine', f: 90, f2: 30, d: 0.4, v: 0.4 }) },
  zap() { tone({ type: 'sawtooth', f: 1400, f2: 200, d: 0.15, v: 0.15 }) },
  click() { tone({ type: 'square', f: 520, d: 0.03, v: 0.08 }) },
  card() { tone({ noise: true, f: 3000, f2: 6000, d: 0.06, v: 0.12, filter: 'highpass' }) },
  block() { tone({ type: 'square', f: 300, f2: 250, d: 0.08, v: 0.15 }); tone({ noise: true, f: 1500, d: 0.06, v: 0.15 }) },
  lose() { [0, 1, 2].forEach((i) => tone({ type: 'triangle', f: 392 / Math.pow(1.19, i), d: 0.3, v: 0.2, delay: i * 0.22 })) },
  win() { [0, 1, 2, 3, 4].forEach((i) => tone({ type: 'square', f: [523, 659, 784, 1047, 1319][i], d: 0.14, v: 0.12, delay: i * 0.09 })) },
}

// ---------- a loop that cannot die ----------
// One bad frame must never freeze a game: the next frame is booked before this one runs,
// and a fault says so on screen, where a person can read it out.
let told = 0
export function trouble(e, text) {
  const s = text || `Something broke: ${e?.message || e}`; console.warn(s, e?.stack || ''); if (told++ > 2) return
  const d = document.createElement('div'); d.className = 'trouble'; d.style.cssText = 'position:fixed;left:10px;right:10px;top:calc(56px + env(safe-area-inset-top));z-index:50;background:#2a1020ee;color:#ffe3e8;border:1px solid #ff7a8a88;border-radius:12px;padding:10px 12px;font:500 13px system-ui;display:flex;gap:10px;align-items:center'
  const t = document.createElement('span'); t.style.flex = '1'; t.textContent = s; const b = document.createElement('button'); b.textContent = 'Reload'; b.style.cssText = 'border:0;border-radius:8px;padding:8px 12px;font:600 13px system-ui'; b.onclick = () => location.reload(); d.append(t, b); d.onclick = (q) => { if (q.target !== b) d.remove() }; document.body.append(d); if (text) setTimeout(() => d.remove(), 9000)
}
export function every(fn) { let last = performance.now(); const go = (t) => { requestAnimationFrame(go); const dt = Math.max(0, (t - last) / 1000); last = t; try { fn(dt) } catch (e) { trouble(e) } }; requestAnimationFrame(go) }
// Phones sometimes take the 3D picture away. Ask for it back, and reload once it is.
export function keepPicture(cv) { cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); trouble(null, 'The phone dropped the 3D picture. Getting it back…') }); cv.addEventListener('webglcontextrestored', () => location.reload()) }

// ---------- offline + install ----------
// Every page registers the same root service worker, which precaches the
// whole arcade: installing (or just opening) any game saves all of them.
//
// The worker serves cache-first, so a page opened right after a deploy is the old one,
// and an installed app can sit in the background for days without ever being opened anew.
// So: look for an update on opening, on every return to the app and every half hour.
// A page nobody has touched yet just reloads. After that the player is asked, at a
// moment safe() allows: by default whenever a page of words is open over the game.
// The launcher passes always: it has nothing in progress to lose.
export function offline(root = '../', { always = false, safe = () => [...document.querySelectorAll('.overlay')].some((o) => o.offsetParent !== null || getComputedStyle(o).display !== 'none') } = {}) {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return
  const sw = navigator.serviceWorker, opened = performance.now()
  let had = !!sw.controller, touched = false, fresh = false, later = false, going = false, reg = null, looked = Date.now(), slip = null
  const go = () => { if (!going) { going = true; location.reload() } }
  const look = (gap) => { if (reg && Date.now() - looked >= gap) { looked = Date.now(); reg.update().catch(() => {}) } }
  const draw = () => {
    const on = fresh && !later && safe()
    if (on && !slip) {
      slip = document.createElement('div'); slip.className = 'fresh'; slip.setAttribute('role', 'status')
      slip.innerHTML = '<span><b>A new version is ready.</b> Your game is saved.</span><button data-yes>Update</button><button data-no aria-label="Not now">✕</button>'
      slip.querySelector('[data-yes]').onclick = go; slip.querySelector('[data-no]').onclick = () => { later = true; draw() }
      document.body.append(slip)
    } else if (!on && slip) { slip.remove(); slip = null }
  }
  addEventListener('pointerdown', () => { touched = true }, { capture: true, once: true }); addEventListener('keydown', () => { touched = true }, { capture: true, once: true })
  sw.addEventListener('controllerchange', () => {
    if (!had) { had = true; return } // the very first save, not an update
    if (always || (!touched && performance.now() - opened < 15000)) return go()
    if (!fresh) { fresh = true; setInterval(draw, 700) } later = false; draw()
  })
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (Date.now() - looked > 6e4) later = false; look(6e4) } })
  setInterval(() => look(0), 18e5)
  addEventListener('load', () => { sw.register(root + 'sw.js', { scope: root, updateViaCache: 'none' }).then((r) => { reg = r; return r.update() }).catch(() => {}) })
}

let deferred = null, always = null
const installListeners = new Set()
window.addEventListener('beforeinstallprompt', (e) => { if (!always) e.preventDefault(); deferred = e; installListeners.forEach((f) => f(true)) })
window.addEventListener('appinstalled', () => { deferred = null; installListeners.forEach((f) => f(false)) })
// Shows `button` only while Chrome is offering an install; clicking prompts.
// With `help`, the button stays up in every browser (unless this is the installed
// app), Chrome may also show its own prompt, and a click it can't answer calls help.
export function installButton(button, help) {
  if (!button) return
  always = help
  const show = (on) => { button.hidden = help ? standalone() : !on }
  show(!!deferred)
  installListeners.add(show)
  button.addEventListener('click', async () => {
    if (!deferred) return help?.()
    const e = deferred; deferred = null; show(false)
    e.prompt()
    try { await e.userChoice } catch {}
  })
}
export const standalone = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches

// ---------- pointer helpers ----------
// Floating virtual stick: touch anywhere in `zone` (fn(x,y) → bool) to place it.
export class Stick {
  constructor(radius = 56) { this.r = radius; this.id = null; this.ox = 0; this.oy = 0; this.x = 0; this.y = 0; this.dx = 0; this.dy = 0; this.active = false }
  start(id, x, y) { this.id = id; this.ox = x; this.oy = y; this.x = x; this.y = y; this.dx = 0; this.dy = 0; this.active = true }
  move(x, y) {
    let dx = x - this.ox, dy = y - this.oy
    const l = Math.hypot(dx, dy)
    if (l > this.r) { // drag the base along so direction changes stay instant
      this.ox = x - (dx / l) * this.r; this.oy = y - (dy / l) * this.r
      dx = x - this.ox; dy = y - this.oy
    }
    this.x = x; this.y = y
    const m = Math.hypot(dx, dy) / this.r
    this.dx = m < 0.15 ? 0 : dx / this.r; this.dy = m < 0.15 ? 0 : dy / this.r
  }
  end() { this.id = null; this.active = false; this.dx = 0; this.dy = 0 }
  draw(ctx, color = 'rgba(255,255,255,') {
    if (!this.active) return
    ctx.strokeStyle = color + '0.25)'; ctx.lineWidth = 2
    ctx.beginPath(); ctx.arc(this.ox, this.oy, this.r, 0, Math.PI * 2); ctx.stroke()
    ctx.fillStyle = color + '0.3)'
    ctx.beginPath(); ctx.arc(this.ox + this.dx * this.r, this.oy + this.dy * this.r, this.r * 0.42, 0, Math.PI * 2); ctx.fill()
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath()
}
