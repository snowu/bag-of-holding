import { $, fullCanvas, loop, store, sfx, tone, offline, installButton, clamp } from '../shared/core.js'
import * as S from './story.js'

offline('../')
installButton($('#install'))
const save = store('red-eye'), TAU = Math.PI * 2, { PEOPLE, FACTS, PLACES, ENDINGS } = S
let st = null, place = null, who = null, left = 0, used = [], now = 0, glow = 0, sleepy = 0, view = 'title', nod = 0
const keep = () => save.set('run', st)

// ---------- sound: an engine far away, a chime, a tune ----------
let hum = null
function engine() {
  if (hum) return level(); try { const a = new AudioContext(), b = a.createBuffer(1, a.sampleRate * 4, a.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { v = (v + (Math.random() * 2 - 1) * 0.02) / 1.02; d[i] = v * 3 * Math.min(1, i / 4000, (d.length - i) / 4000) } const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = 260; s.connect(f); f.connect(g); g.connect(a.destination); s.start(); hum = { a, g }; document.addEventListener('visibilitychange', () => (document.hidden ? a.suspend() : a.resume())); level() } catch { /* silent is fine */ }
}
const level = () => { if (hum) hum.g.gain.value = sfx.muted ? 0 : 0.2 }
const chime = () => { tone({ type: 'sine', f: 784, d: 1.4, v: 0.16 }); tone({ type: 'sine', f: 622, d: 1.9, v: 0.14, delay: 0.42 }) }
const tune = (end) => [[392, 0], [349, 0.45], [294, 0.9], ...(end ? [[440, 1.4], [523, 1.95]] : [])].forEach(([f, t], i, l) => { tone({ type: 'triangle', f, d: i === l.length - 1 ? 2 : 0.6, v: 0.15, delay: t }); tone({ type: 'sine', f: f / 2, d: 0.9, v: 0.08, delay: t }) })

// ---------- the page ----------
const para = (s, cls = '') => { for (const p of s.split('\n\n')) { const e = document.createElement('p'); e.className = cls; e.textContent = p; e.style.animationDelay = `${$('#text').children.length % 6 * 0.12}s`; $('#text').appendChild(e) } }
function button(html, on, cls = '') { const b = document.createElement('button'); b.innerHTML = html; b.className = cls; b.onclick = () => { sfx.click(); on(b) }; $('#acts').appendChild(b); return b }
const clear = () => { $('#text').innerHTML = ''; $('#acts').innerHTML = ''; $('#page').scrollTop = 0 }
const name = (p) => { $('#who').textContent = p ? PEOPLE[p].name : ''; $('#who').style.color = p ? PEOPLE[p].color : '' }
function hideAll() { for (const o of document.querySelectorAll('.overlay')) o.hidden = true; $('#page').hidden = false; $('#nb').hidden = false }
function go(p) {
  place = p; view = 'scene'; used = []; left = 3; clear(); const s = S.scene(st, p); who = s.who; nod = s.asleep ? 1 : 0; name(who); para(s.open)
  st.sight ??= {}; if (who && who !== 'you') st.sight[p + st.t] = who; keep(); topics()
}
function topics() {
  $('#acts').innerHTML = ''; const l = S.scene(st, place).topics.filter((t) => !used.includes(t.q))
  if (left > 0) for (const t of l.sort((a, b) => (b.gold ? 1 : 0) - (a.gold ? 1 : 0))) button(t.q, (b) => { if (t.confirm && !b.classList.contains('sure')) { b.classList.add('sure'); b.innerHTML += '<small>This ends the flight. Tap again if you mean it.</small>'; return } say(t) }, t.gold ? 'gold' : S.fresh(st, t) ? '' : 'old')
  button(`${place === 'seat' ? 'Get up' : 'Move on'}<small>${left && l.length ? `or stay: time for ${left === 1 ? 'one more thing' : left + ' more things'}` : 'a chime passes'}</small>`, leave, 'quiet')
}
function say(t) {
  $('#acts').innerHTML = ''; const from = $('#text').lastElementChild; para(t.q.startsWith('“') ? t.q : t.q + '.', 'you'); if (t.ending) return finish(t.ending)
  if (t.who) { who = t.who; nod = 0; name(who) } para(t.a); const fresh = S.choose(st, t); used.push(t.q); left--; for (const f of fresh) if (FACTS[f]) para('Noted: ' + FACTS[f][1], 'fact')
  if (fresh.length) { sfx.pickup() } if (t.do) sfx.power(); if (t.learn?.includes('ending')) tune(true); if (t.do?.includes('bram!')) setTimeout(() => tune(true), 500); if (/Say good evening/.test(t.q)) tone({ type: 'sawtooth', f: 41, d: 2.4, v: 0.2, filter: 'lowpass' })
  keep(); topics(); const e = from.nextElementSibling; $('#page').scrollTo({ top: Math.max(0, e.offsetTop - $('#in').offsetTop - 6), behavior: 'smooth' })
}
function leave() { if (S.pass(st)) return nightfall(); keep(); aisle() }
function aisle() {
  view = 'aisle'; place = null; who = null; clear(); name(null); chime(); const r = S.ready(st).length
  para(st.t === 8 ? 'The last chime before the end of the night.' : st.night === 1 && st.t === 2 ? 'The seat belt light goes out. Nobody else stirs. You could stretch your legs.' : ['The aisle is dim and long.', 'A chime. The plane breathes in and out.', 'Blankets, sock feet, the small blue lights along the floor.'][st.t % 3] + (r ? ` ${['', 'One person', 'Two people', 'Three people', 'Four people', 'Everyone'][r]} aboard ${r === 1 || r === 5 ? 'is' : 'are'} ready for morning.` : ''))
  for (const p in PLACES) { const seen = st.sight?.[p + st.t]; button(`${PLACES[p].name}<small>${seen ? `${PEOPLE[seen].name} was here at this hour` : PLACES[p].sub}</small>`, () => go(p)) }
  button('Close your eyes for a while<small>let a chime pass</small>', () => { if (S.pass(st, false)) return nightfall(); keep(); aisle() }, 'quiet')
}
function nightfall() {
  const n = st.night, r = S.ready(st).length, slept = S.dawn(st); if (slept) { keep(); return finish('sleep', true) }
  view = 'fall'; clear(); name(null); who = null; sleepy = 1; para(S.NIGHTFALL[n % S.NIGHTFALL.length]); para('A soft chime.'); if (n === 1) para('Noted: ' + FACTS.loop[1], 'fact'); if (r) para(`${['', 'One of them was', 'Two of them were', 'Three of them were', 'Four of them were', 'They were all'][r]} ready. ${r === 5 ? 'If only somebody had told the captain.' : 'Already they have forgotten why.'}`); keep(); button('Open your eyes', wake)
}
function wake() { sleepy = 0; view = 'scene'; chime(); go('seat') }
function finish(id, soft) {
  view = 'end'; const E = ENDINGS[id]; const all = save.get('ends', []); const nights = st.night; if (!all.includes(id)) save.set('ends', [...all, id]); $('#page').hidden = true; $('#nb').hidden = true
  $('#end-title').textContent = E.name; $('#end-text').innerHTML = ''; E.text.forEach((t, i) => { const p = document.createElement('p'); p.textContent = t; $('#end-text').appendChild(p) }); $('#end-note').textContent = `Ending ${save.get('ends', []).length} of 4 found${soft ? '' : ` · on night ${nights}`}`; $('#end').hidden = false; $('#end').scrollTop = 0
  if (id === 'arrivals') { tune(true); sfx.win() } else if (id !== 'sleep') tune(false)
  $('#end-go').textContent = id === 'arrivals' ? 'Home' : id === 'sleep' ? 'Open your eyes' : 'Change your mind'
  $('#end-go').onclick = () => { if (id === 'arrivals') { save.del('run'); return title() } hideAll(); if (id !== 'sleep') S.dawn(st); keep(); wake() }
}
function book() {
  const h = $('#notes'); h.innerHTML = ''; const r = S.ready(st); $('#ready').textContent = st.known.includes('needs') ? `Ready for morning tonight: ${r.length ? r.map((p) => PEOPLE[p].name).join(', ') : 'nobody yet'}.` : `Night ${st.night}. ${st.known.length ? 'What you know stays known.' : 'Nothing written down yet.'}`
  for (const p in PEOPLE) { const l = st.known.filter((f) => FACTS[f]?.[0] === p); if (!l.length) continue; const d = document.createElement('div'); d.className = 'p'; d.innerHTML = `<h3 style="color:${PEOPLE[p].color}">${PEOPLE[p].name} · ${PEOPLE[p].where}</h3><ul>${l.map((f) => `<li>${FACTS[f][1]}</li>`).join('')}</ul>`; h.appendChild(d) }
  $('#book').hidden = false
}

// ---------- the picture ----------
let V; V = fullCanvas($('#c'), () => {})
const ctx = V.ctx, clouds = Array.from({ length: 26 }, (_, i) => ({ x: (i * 0.618) % 1, y: (i * 0.377) % 1, z: 0.4 + ((i * 7) % 10) / 14 })), stars = Array.from({ length: 90 }, (_, i) => [(i * 0.7548) % 1, (i * 0.5698) % 1, 0.4 + (i % 4) * 0.3])
const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})` }
function sky(c, x, y, w, h, speed = 1) {
  const g = c.createLinearGradient(0, y, 0, y + h), k = glow; g.addColorStop(0, mix('#070c1c', '#4a5f9c', k)); g.addColorStop(0.55, mix('#142045', '#d98a92', k)); g.addColorStop(0.75, mix('#1c2c56', '#ffd39a', k)); g.addColorStop(1, mix('#22335f', '#ffb98a', k)); c.fillStyle = g; c.fillRect(x, y, w, h)
  for (const [a, b, r] of stars) { c.fillStyle = `rgba(255,250,235,${(0.4 + 0.4 * Math.sin(now * r + a * 50)) * (1 - k)})`; c.fillRect(x + a * w, y + b * h * 0.62, r * 1.7, r * 1.7) }
  const mx = x + w * 0.74, my = y + h * 0.24, mr = Math.min(w, h) * 0.09; c.fillStyle = `rgba(255,240,205,${0.95 - k * 0.6})`; c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.fill(); c.fillStyle = mix('#0a1024', '#5a6ca4', k); c.beginPath(); c.arc(mx + mr * 0.45, my - mr * 0.2, mr * 0.85, 0, TAU); c.fill()
  const sea = st && place === 'back' && (st.t === 5 || st.t === 6)
  if (sea) for (let i = 0; i < 11; i++) { const yy = y + h * (0.42 + i * 0.058); c.fillStyle = `rgba(${150 + i * 8},${180 + i * 5},225,${0.12 + i * 0.03})`; c.beginPath(); c.moveTo(x, y + h); for (let q = 0; q <= 24; q++) c.lineTo(x + w * q / 24, yy + Math.sin(q * 0.7 + now * 0.35 + i * 1.7) * (5 + i * 2) + Math.sin(q * 0.31 - now * 0.2 + i) * 9); c.lineTo(x + w, y + h); c.fill() }
  else for (const o of [...clouds].sort((a, b) => a.z - b.z)) { const cx = x + (((o.x - now * 0.006 * speed * o.z) % 1 + 1) % 1) * (w + 240) - 120, cy = y + h * (0.68 + o.y * 0.36), r = 30 + o.z * 44; c.fillStyle = `rgba(${mix('#8a9cd0', '#fff0dc', k).slice(4, -1)},${0.1 + o.z * 0.12})`; for (const [a, b, q] of [[0, 0, 1], [-0.8, 0.2, 0.7], [0.85, 0.15, 0.75], [0.3, -0.3, 0.7]]) { c.beginPath(); c.ellipse(cx + a * r, cy + b * r, r * q, r * q * 0.55, 0, 0, TAU); c.fill() } }
}
function pane(c, x, y, w, h) { c.save(); c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, w * 0.46); c.clip(); sky(c, x - w / 2, y - h / 2, w, h); c.restore(); c.lineWidth = Math.max(5, w * 0.07); c.strokeStyle = '#3c4a6b'; c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, w * 0.46); c.stroke(); c.lineWidth = 2; c.strokeStyle = '#7f8db0'; c.beginPath(); c.roundRect(x - w / 2 - w * 0.045, y - h / 2 - w * 0.045, w * 1.09, h + w * 0.09, w * 0.5); c.stroke() }
function draw() {
  const c = ctx, W = V.w, full = view === 'title' || view === 'end', H = full ? V.h : V.h * 0.39; c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); c.fillStyle = '#0c1424'; c.fillRect(0, 0, W, V.h)
  if (full) { sky(c, 0, 0, W, V.h, 1.6); const y = V.h * 0.3, x = W * 0.42 + Math.sin(now * 0.4) * 6; plane(c, x, y + Math.sin(now * 0.7) * 5, Math.min(W * 0.34, 190)); return }
  c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip()
  if (place === 'deck' && st.known.includes('knock')) { sky(c, 0, 0, W, H * 0.72, 3); c.fillStyle = '#141b2c'; c.beginPath(); c.moveTo(0, H); c.lineTo(0, H * 0.62); c.quadraticCurveTo(W / 2, H * 0.52, W, H * 0.62); c.lineTo(W, H); c.fill(); for (const x of [0, W * 0.33, W * 0.67, W]) { c.strokeStyle = '#141b2c'; c.lineWidth = 12; c.beginPath(); c.moveTo(x, H * 0.7); c.lineTo(W / 2 + (x - W / 2) * 0.7, 0); c.stroke() } for (let i = 0; i < 60; i++) { c.fillStyle = ['#7fe3d0', '#ffb35c', '#ff8fa8', '#9fd0ff'][i % 4]; c.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(now * 0.8 + i * 1.9)); c.beginPath(); c.arc(W * ((i * 0.618) % 1), H * (0.72 + ((i * 0.37) % 1) * 0.25), 1.9, 0, TAU); c.fill() } c.globalAlpha = 1 }
  else {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#26314e'); g.addColorStop(1, '#131b30'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = '#1b253f'; c.fillRect(0, 0, W, H * 0.16); c.fillStyle = '#ffffff14'; c.fillRect(0, H * 0.16, W, 2)
    if (place === 'galley') { const q = c.createRadialGradient(W / 2, H * 0.2, 10, W / 2, H * 0.3, W * 0.7); q.addColorStop(0, '#ffcf8a90'); q.addColorStop(1, '#ffcf8a00'); c.fillStyle = q; c.fillRect(0, 0, W, H); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { c.fillStyle = '#5b6684'; c.beginPath(); c.roundRect(W * (0.06 + i * 0.23), H * (0.22 + j * 0.27), W * 0.19, H * 0.23, 5); c.fill(); c.fillStyle = '#8d99b8'; c.fillRect(W * (0.13 + i * 0.23), H * (0.29 + j * 0.27), W * 0.05, 4) } c.fillStyle = '#8b3a50'; for (const s of [0, 1]) for (let i = 0; i < 3; i++) { c.fillStyle = i % 2 ? '#8b3a50' : '#a3475f'; c.fillRect(s ? W - (i + 1) * W * 0.035 : i * W * 0.035, 0, W * 0.036, H) } }
    else if (place === 'deck') { c.fillStyle = '#3a4562'; c.beginPath(); c.roundRect(W / 2 - H * 0.24, H * 0.13, H * 0.48, H, 10); c.fill(); c.fillStyle = '#0a0f1c'; c.beginPath(); c.arc(W / 2, H * 0.38, 8, 0, TAU); c.fill(); c.fillStyle = '#ffffffaa'; c.beginPath(); c.arc(W / 2 + 2, H * 0.37, 2, 0, TAU); c.fill() }
    else if (place === 'seat' || place === 'back') pane(c, W * 0.5, H * 0.52, H * 0.56, H * 0.76)
    else { const n = place ? 3 : 5, w = W / (n + 0.6); for (let i = 0; i < n; i++) pane(c, W * (i + 0.5) / n, H * 0.45, w * 0.6, w * 0.84) }
    if (place !== 'galley' && place !== 'deck') { const n = view === 'aisle' ? 6 : 4; for (let i = 0; i < n; i++) { const x = W * (i + 0.5) / n; if (who && who !== 'you' && Math.abs(x - W / 2) < W * 0.2) continue; if (place === 'seat' && Math.abs(x - W / 2) < W * 0.2) continue; c.fillStyle = '#2b3a63'; c.beginPath(); c.roundRect(x - W * 0.42 / n, H * 0.72, W * 0.84 / n, H * 0.5, 12); c.fill(); c.fillStyle = '#e8dfd0'; c.beginPath(); c.roundRect(x - W * 0.3 / n, H * 0.75, W * 0.6 / n, H * 0.09, 5); c.fill() } for (let i = 0; i < 14; i++) { c.fillStyle = '#6fb4ff'; c.globalAlpha = 0.5 + 0.3 * Math.sin(now * 2 + i); c.fillRect(W * (i + 0.4) / 14, H - 5, 8, 2) } c.globalAlpha = 1 }
    if (place === 'rear') bass(c, W * 0.8, H * 0.95, H * 0.36)
  }
  if (place === 'seat') { c.fillStyle = '#6d7488'; c.beginPath(); c.moveTo(W * 0.82, H); c.quadraticCurveTo(W * 0.8, H * 0.66, W * 0.9, H * 0.6); c.quadraticCurveTo(W, H * 0.62, W, H); c.fill(); c.fillStyle = '#e8dfd0'; for (const q of [0.72, 0.82, 0.92]) { c.beginPath(); c.arc(W * 0.9, H * q, 3, 0, TAU); c.fill() } }
  if (who && who !== 'you') person(c, W / 2, H * 0.98, H * 0.46, who, nod)
  const f = c.createLinearGradient(0, H * 0.82, 0, H); f.addColorStop(0, '#0c142400'); f.addColorStop(1, '#0c1424'); c.fillStyle = f; c.fillRect(0, H * 0.82, W, H * 0.2)
  if (sleepy) { const k = clamp(1.15 - (sleepy += 0.012) * 0.5, 0, 1); c.fillStyle = '#060a14'; c.fillRect(0, 0, W, H * (1 - k) * 0.5); c.fillRect(0, H - H * (1 - k) * 0.5, W, H * 0.6) }
  c.restore()
  if (st) { c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = '700 14px system-ui'; c.fillStyle = '#ffe9d8'; c.fillText(S.CLOCK[Math.min(8, st.t)], 54, 22); c.font = '500 11px system-ui'; c.fillStyle = '#a9b4cc'; c.fillText(`night ${st.night}`, 54, 38); for (let i = 1; i <= 8; i++) { c.fillStyle = i < st.t ? '#ffffff33' : i === st.t ? '#ffd98f' : '#ffffff80'; c.beginPath(); c.arc(106 + i * 10, 23, i === st.t ? 4 : 2.4, 0, TAU); c.fill() } }
}
function plane(c, x, y, s) { c.save(); c.translate(x, y); c.rotate(-0.05); c.fillStyle = '#e8ecf6'; c.beginPath(); c.moveTo(s, 0); c.quadraticCurveTo(s * 0.86, -s * 0.12, s * 0.55, -s * 0.13); c.lineTo(-s * 0.72, -s * 0.12); c.lineTo(-s * 0.98, -s * 0.42); c.lineTo(-s * 0.82, -s * 0.42); c.lineTo(-s * 0.5, -s * 0.12); c.lineTo(-s, 0); c.quadraticCurveTo(-s * 0.4, s * 0.12, s * 0.5, s * 0.11); c.quadraticCurveTo(s * 0.86, s * 0.1, s, 0); c.fill(); c.fillStyle = '#c65d78'; c.beginPath(); c.moveTo(-s * 0.98, -s * 0.42); c.lineTo(-s * 0.82, -s * 0.42); c.lineTo(-s * 0.5, -s * 0.12); c.lineTo(-s * 0.74, -s * 0.12); c.fill(); c.fillStyle = '#b4bed6'; c.beginPath(); c.moveTo(s * 0.18, s * 0.02); c.lineTo(-s * 0.34, s * 0.36); c.lineTo(-s * 0.48, s * 0.36); c.lineTo(-s * 0.16, s * 0.02); c.fill(); for (let i = 0; i < 17; i++) { c.fillStyle = i === 6 || (i * 5) % 7 === 0 ? '#ffd98f' : '#30406b'; c.beginPath(); c.roundRect(-s * 0.55 + i * s * 0.066, -s * 0.065, s * 0.026, s * 0.045, 2); c.fill() } if (now % 1.4 < 0.12) { c.fillStyle = '#ff5a6e'; c.beginPath(); c.arc(-s * 0.42, s * 0.36, 5, 0, TAU); c.fill() } c.restore() }
function bass(c, x, y, s) { c.fillStyle = '#1a1420'; c.beginPath(); c.ellipse(x, y - s * 0.35, s * 0.4, s * 0.45, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x, y - s * 0.95, s * 0.29, s * 0.36, 0, 0, TAU); c.fill(); c.fillRect(x - s * 0.08, y - s * 2.1, s * 0.16, s); c.strokeStyle = '#7fb8ff66'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - s * 0.35, y - s * 0.6); c.lineTo(x + s * 0.35, y - s * 0.6); c.stroke() }
// One small bust per passenger: shoulders, head, hair, and something they would never travel without.
function person(c, x, y, s, id, asleep) {
  const L = { ines: ['#8a5a3c', '#2a1a18', '#ffb35c', 0.8], tamm: ['#e2b596', '#e9e6e0', '#6b5a45', 1], bram: ['#5d3a28', '#1a1214', '#3d6ea8', 1.12], odile: ['#f0c4a4', '#a84a3a', '#8b2f4a', 1], captain: ['#c99470', '#dfe3ea', '#1f2b4d', 1] }[id]; const [skin, hair, cloth, k] = L; s *= k; c.save(); c.translate(x, y + Math.sin(now * 1.3) * 2 + asleep * s * 0.06)
  c.fillStyle = '#0004'; c.beginPath(); c.ellipse(0, 0, s * 0.8, s * 0.1, 0, 0, TAU); c.fill(); c.fillStyle = cloth; c.beginPath(); c.moveTo(-s * 0.78, 0); c.quadraticCurveTo(-s * 0.72, -s * 0.52, -s * 0.2, -s * 0.56); c.lineTo(s * 0.2, -s * 0.56); c.quadraticCurveTo(s * 0.72, -s * 0.52, s * 0.78, 0); c.fill(); c.fillStyle = skin; c.fillRect(-s * 0.13, -s * 0.72, s * 0.26, s * 0.24)
  c.save(); c.translate(0, -s * 0.95); c.rotate(asleep ? 0.22 : Math.sin(now * 0.8) * 0.03); c.fillStyle = hair
  if (id === 'ines') { for (const q of [-1, 1]) { c.beginPath(); c.ellipse(q * s * 0.42, s * 0.08, s * 0.14, s * 0.26, q * -0.2, 0, TAU); c.fill() } c.beginPath(); c.arc(0, -s * 0.05, s * 0.4, 0, TAU); c.fill() } if (id === 'odile') { c.beginPath(); c.arc(0, -s * 0.42, s * 0.17, 0, TAU); c.fill(); c.beginPath(); c.arc(0, -s * 0.05, s * 0.38, 0, TAU); c.fill() } if (id === 'captain') { c.beginPath(); c.moveTo(-s * 0.4, s * 0.3); c.quadraticCurveTo(-s * 0.45, -s * 0.45, 0, -s * 0.44); c.quadraticCurveTo(s * 0.45, -s * 0.45, s * 0.4, s * 0.3); c.fill() } if (id === 'bram') { for (let i = 0; i < 9; i++) { const a = Math.PI + i / 8 * Math.PI; c.beginPath(); c.arc(Math.cos(a) * s * 0.3, Math.sin(a) * s * 0.3 - s * 0.03, s * 0.14, 0, TAU); c.fill() } }
  c.fillStyle = skin; c.beginPath(); c.ellipse(0, 0, s * 0.32, s * 0.37, 0, 0, TAU); c.fill(); for (const q of [-1, 1]) { c.beginPath(); c.arc(q * s * 0.32, s * 0.03, s * 0.06, 0, TAU); c.fill() }
  c.fillStyle = hair; if (id === 'ines') { c.beginPath(); c.arc(0, -s * 0.1, s * 0.33, Math.PI, 0); c.quadraticCurveTo(0, -s * 0.2, -s * 0.33, -s * 0.1); c.fill() } if (id === 'odile' || id === 'captain') { c.beginPath(); c.moveTo(-s * 0.33, 0); c.quadraticCurveTo(-s * 0.3, -s * 0.42, s * 0.05, -s * 0.37); c.quadraticCurveTo(s * 0.33, -s * 0.36, s * 0.33, 0); c.quadraticCurveTo(s * 0.2, -s * 0.24, -s * 0.05, -s * 0.25); c.quadraticCurveTo(-s * 0.25, -s * 0.2, -s * 0.33, 0); c.fill() } if (id === 'tamm') { for (const q of [-1, 1]) { c.beginPath(); c.ellipse(q * s * 0.31, -s * 0.1, s * 0.09, s * 0.16, 0, 0, TAU); c.fill() } c.beginPath(); c.ellipse(0, s * 0.17, s * 0.17, s * 0.06, 0, 0, TAU); c.fill() }
  const bl = asleep || (now % 4.3) < 0.13; c.strokeStyle = c.fillStyle = '#1c1420'; c.lineWidth = s * 0.028; c.lineCap = 'round'; for (const q of [-1, 1]) { c.beginPath(); if (bl) { c.arc(q * s * 0.13, 0, s * 0.055, 0.2, Math.PI - 0.2); c.stroke() } else { c.ellipse(q * s * 0.13, 0, s * 0.035, s * 0.05, 0, 0, TAU); c.fill() } c.beginPath(); c.moveTo(q * s * 0.07, -s * (0.11 + (id === 'bram' ? 0.03 : 0))); c.lineTo(q * s * 0.19, -s * (id === 'bram' ? 0.09 : 0.12)); c.stroke() }
  if (id !== 'tamm') { c.beginPath(); c.arc(0, s * 0.13, s * 0.08, 0.25, Math.PI - 0.25); c.stroke() } else { c.strokeStyle = '#c9a24a'; for (const q of [-1, 1]) { c.beginPath(); c.arc(q * s * 0.13, 0, s * 0.095, 0, TAU); c.stroke() } } c.restore()
  if (id === 'captain') { c.fillStyle = '#ffd98f'; for (const q of [-1, 1]) for (let i = 0; i < 4; i++) c.fillRect(q * s * 0.5 - s * 0.1, -s * 0.44 + i * s * 0.045, s * 0.2, s * 0.02) } if (id === 'odile') { c.fillStyle = '#ffd98f'; c.beginPath(); c.moveTo(-s * 0.18, -s * 0.54); c.lineTo(s * 0.18, -s * 0.54); c.lineTo(0, -s * 0.36); c.fill() } if (id === 'ines') { c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-s * 0.13, -s * 0.34, s * 0.26, s * 0.16, 3); c.fill(); c.fillStyle = '#c65d78'; c.fillRect(-s * 0.09, -s * 0.3, s * 0.18, s * 0.03); c.fillRect(-s * 0.09, -s * 0.24, s * 0.11, s * 0.02) } if (id === 'tamm') { c.strokeStyle = '#e8c766'; c.lineWidth = 2; c.beginPath(); c.arc(s * 0.2, -s * 0.3, s * 0.2, 0.4, Math.PI - 0.2); c.stroke(); c.fillStyle = '#e8c766'; c.beginPath(); c.arc(s * 0.38, -s * 0.2, s * 0.09, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(s * 0.38, -s * 0.2, s * 0.065, 0, TAU); c.fill() } c.restore()
}
let ending = null
loop((dt) => { now += dt; const want = view === 'end' && !$('#end').hidden && $('#end-title').textContent === 'Arrivals' ? 1 : st && view !== 'title' ? (st.t - 1) * 0.018 + S.ready(st).length * 0.1 + (view === 'fall' ? 0.25 : 0) : 0.06; glow += (want - glow) * Math.min(1, dt * 0.7) }, draw)

// ---------- title ----------
function title() { view = 'title'; st = null; place = who = null; for (const o of document.querySelectorAll('.overlay')) o.hidden = true; $('#page').hidden = $('#nb').hidden = true; const r = save.get('run', null), e = save.get('ends', []); $('#resume').hidden = !r; $('#play').textContent = r ? 'Start over' : 'Take your seat'; $('#play').className = r ? 'btn ghost' : 'btn'; $('#best').textContent = e.length ? `Endings found: ${e.map((x) => ENDINGS[x].name).join(', ')} (${e.length} of 4)` : ''; $('#title').hidden = false }
let sure = false
$('#play').onclick = () => { if (save.get('run', null) && !sure) { sure = true; $('#play').textContent = 'Forget every night so far?'; return } sure = false; engine(); st = S.newGame(); keep(); hideAll(); wake() }
$('#resume').onclick = () => { sure = false; engine(); st = save.get('run', null); hideAll(); st.t === 1 ? wake() : aisle() }
$('#nb').onclick = book; $('#book-close').onclick = () => { $('#book').hidden = true }
$('#mute').onclick = (e) => { e.currentTarget.textContent = sfx.toggle() ? '🔇' : '🔊'; level() }
$('#mute').textContent = sfx.muted ? '🔇' : '🔊'
title()
window.__redeye = { get st() { return st }, set st(v) { st = v }, go, aisle, finish, keep }
