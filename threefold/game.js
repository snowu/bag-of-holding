import { $, fullCanvas, loop, dailySeed, store, Particles, Shake, sfx, tone, buzz, offline, installButton, clamp, ease } from '../shared/core.js'
import * as T from './sim.js'

offline('../')
installButton($('#install'))
const save = store('threefold')
const { N, DIR, ASPECTS, FOES, BOONS } = T
const TAU = Math.PI * 2, ROOMS = 12

// ---------- run ----------
let R = null // the run: floor, candles, roster, up, seed, doors
let G = null // the room being played: {room, way, order, recs, cur}
let now = 0, phase = 'title', anim = null, aimSkill = false, hold = null, note = null, rewind = null
const parts = new Particles(), shake = new Shake()
const col = (a) => ASPECTS[a].color
const POOLS = [['husk'], ['husk', 'needle'], ['husk', 'needle', 'maul'], ['husk', 'needle', 'mirror'], ['husk', 'needle', 'maul', 'twin'], null, ['needle', 'mirror', 'twin', 'husk'], ['maul', 'caller', 'husk', 'needle'], ['mirror', 'maul', 'twin', 'needle'], ['caller', 'twin', 'mirror', 'needle'], ['maul', 'mirror', 'caller', 'twin', 'needle', 'husk'], null]
const BUDGET = [2, 3.2, 4.6, 5.6, 6.4, 2, 7, 7.6, 8.2, 9, 10, 3]

let worker = null, jobs = new Map(), jid = 0
function build(o) {
  return new Promise((res) => {
    if (!worker) { worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); worker.onmessage = (e) => { jobs.get(e.data.id)?.(e.data); jobs.delete(e.data.id) } }
    jobs.set(++jid, res); worker.postMessage({ id: jid, ...o })
  })
}
function newRun(daily) {
  const seed = daily ? dailySeed(31) : (Math.random() * 2 ** 31) | 0
  R = { seed, daily, floor: 0, candles: 3, roster: ['edge', 'reach', 'ward'], up: {}, taken: [], par: 0, undo: 0 }
  doors()
}
function specs() {
  const r = T.rng(R.seed + R.floor * 101), f = R.floor, boss = (f + 1) % 6 === 0
  if (boss) return [{ seed: R.seed + f * 31, budget: BUDGET[f], pool: ['husk', 'needle'], boss: f > 6 ? 15 : 9, prize: 'boon' }]
  const prizes = ['boon']; if (R.candles < 3) prizes.push('candle'); if (R.roster.length < 5 && f >= 2) prizes.push('self'); prizes.push('boon')
  const a = r.pick(prizes), rest = prizes.filter((p) => p !== a), b = rest.length ? r.pick(rest) : 'boon'
  const alt = POOLS[f].slice().sort(() => r() - 0.5).slice(0, Math.max(1, POOLS[f].length - 1))
  return f === 0 ? [{ seed: R.seed, budget: 2, pool: ['husk'], prize: 'boon' }] : [{ seed: R.seed + f * 31, budget: BUDGET[f], pool: POOLS[f], prize: a }, { seed: R.seed + f * 31 + 7, budget: BUDGET[f] + 0.6, pool: alt, prize: b }]
}
let pending = null
async function doors() {
  save.set('run', R); phase = 'doors'; G = null; bar()
  const S = specs(), my = (pending = {})
  show('Winding the clock', S.length > 1 ? 'Two doors on this landing.' : 'One door. Something behind it is ticking.', [])
  const built = await Promise.all(S.map((s) => build({ ...s, up: R.up, roster: R.roster })))
  if (pending !== my) return
  if (S.length === 1) return enter(built[0], S[0])
  const P = { boon: 'a boon', candle: 'a fresh candle', self: 'a new self' }
  show(`Landing ${R.floor + 1}`, `Two doors. ${'🕯️'.repeat(R.candles)}`, built.map((b, i) => {
    const n = {}; b.room.foes.forEach((f) => { n[f.k] = (n[f.k] || 0) + 1 })
    return { html: `<b>${Object.entries(n).map(([k, c]) => `${c > 1 ? c + ' ' : ''}${FOES[k].name}${c > 1 ? 's' : ''}`).join(', ')}</b>Prize: ${P[S[i].prize]} · the tower needed ${b.way ? b.way.selves : 3} ${b.way && b.way.selves === 1 ? 'self' : 'selves'}`, on: () => enter(b, S[i]) }
  }))
}
function enter(b, spec) {
  G = { room: b.room, way: b.way, spec, order: [], recs: [], cur: null, T: T.beatsOf(R.up) }
  hide(); phase = 'choose'; anim = null
  G.view = T.clone(G.room); G.seenAt = now; bar()
  const fresh = [...new Set(G.room.foes.map((f) => f.k))].find((k) => !save.get('met-' + k, false))
  if (fresh) { save.set('met-' + fresh, true); say(`${FOES[fresh].name}: ${FOES[fresh].text}`, 6) }
  else say(spec.boss ? FOES.hour.text : 'Choose who goes first.', 4)
}
const say = (s, d = 3) => { note = { s, t: now, d } }
const history = () => G.cur.hist
const top = () => history()[history().length - 1]

function choose(a) {
  if (G.order.includes(a)) return
  const s = T.clone(G.room); for (const o of [...G.order, a]) T.addSelf(s, o)
  G.cur = { a, rec: [], hist: [s] }; G.view = s; phase = 'play'; aimSkill = false; bar(); voice(a, 0)
}
const me = () => { const s = top(); return s.selves[s.selves.length - 1] }
const actsAt = (b, mine) => { const l = G.recs.map((r) => r[b]); l.push(mine); return l }
function actionFor(x, y) {
  const u = me(), dx = x - u.x, dy = y - u.y, A = ASPECTS[u.a], ready = u.cd <= 1
  if (!T.inside(x, y)) return null
  if (!dx && !dy) return aimSkill && !A.dirs ? 's' : 'w'
  if (dx && dy) return null
  const d = dx > 0 ? 1 : dx < 0 ? 3 : dy > 0 ? 2 : 0, far = Math.abs(dx + dy)
  if (aimSkill && A.dirs) return 's' + d
  if (far === 1) return top().walls.has(y * N + x) ? null : 'm' + d
  return A.dirs && ready && T.foeAt(top(), x, y) ? 's' + d : null
}
function peek(a) { const s = T.clone(top()), ev = T.beat(s, actsAt(top().beat, a)); return { s, ev } }
function commit(a) {
  if (phase !== 'play' || anim) return
  const from = top(), s = T.clone(from), ev = T.beat(s, actsAt(from.beat, a))
  G.cur.rec.push(a); G.cur.hist.push(s); aimSkill = false
  anim = { a: from, b: s, ev, t0: now, dur: 0.2, played: false }; tick(from, a)
  bar()
}
// Every self has a voice. As loops stack, the replayed moves turn into harmony.
const VOICE = { edge: [523, 'triangle'], reach: [392, 'sine'], ward: [196, 'triangle'], ember: [262, 'sawtooth'], hook: [330, 'square'] }
function voice(a, n) { const [f, type] = VOICE[a]; tone({ type, f: f * Math.pow(2, [0, 2, 4, 7, 9, 12][n % 6] / 12), d: 0.32, v: type === 'sine' || type === 'triangle' ? 0.16 : 0.05 }) }
function tick(s, a) { tone({ noise: true, f: 3200, d: 0.03, v: 0.12, filter: 'highpass' }); actsAt(s.beat, a).forEach((x, i) => { if (x && s.selves[i].hp > 0) voice(s.selves[i].a, x === 'w' ? 0 : x[0] === 's' ? 5 : 1 + +x[1]) }) }
function undo() {
  if (!G.cur || anim) return
  if (!G.cur.rec.length) { G.cur = null; phase = 'choose'; G.view = T.clone(G.room); bar(); return }
  G.cur.rec.pop(); G.cur.hist.pop(); G.view = top(); phase = 'play'; R.undo++
  tone({ type: 'sine', f: 700, f2: 350, d: 0.12, v: 0.12 }); bar()
}
function settle() { // after a beat has been shown
  const s = top(); G.view = s
  if (T.won(s)) { phase = 'won'; bar(); sfx.win(); shake.add(6); setTimeout(cleared, 900); return }
  if (s.beat >= G.T) { phase = 'ended'; say(G.order.length === 2 ? 'The minute is spent, and so are you.' : 'The minute is spent. Rewind it and send someone to help.', 5); bar(); return }
  if (T.lostSelf(s)) { commit('w'); return } // the others play their minute out
  bar()
}
function doRewind() {
  rewind = { hist: history().slice(), t0: now, dur: 0.055 * history().length + 0.35 }
  phase = 'rewind'; bar()
  for (let i = 0; i < 9; i++) tone({ type: 'sine', f: 900 - i * 80, f2: 400 - i * 20, d: 0.09, v: 0.1, delay: i * 0.06 })
  tone({ noise: true, f: 400, f2: 5000, d: 0.7, v: 0.16, filter: 'bandpass', q: 3 }); buzz(40)
}
function endRewind() {
  rewind = null
  G.order.push(G.cur.a); G.recs.push(G.cur.rec); G.cur = null; G.view = T.clone(G.room)
  if (G.order.length < Math.min(3, R.roster.length)) { phase = 'choose'; bar(); return }
  failed()
}
function failed() {
  R.candles--; phase = 'failed'; bar(); sfx.lose(); save.set('run', R)
  if (R.candles <= 0) return over(false)
  const again = () => { const g = G; enter({ room: g.room, way: g.way }, g.spec) }
  show('A candle goes out', `${'🕯️'.repeat(R.candles)}  The minute resets.`, [
    { html: '<b>Try the same room again</b>You know its habits now.', on: again },
    ...(G.way ? [{ html: '<b>Watch how the tower did it</b>Then face a different room.', on: watch }] : []),
  ])
}
function watch() {
  hide(); const w = G.way, s = T.clone(G.room); for (const a of w.order) T.addSelf(s, a)
  G.order = w.order.slice(0, -1); G.recs = w.recs.slice(0, -1); G.cur = { a: w.order.at(-1), rec: [], hist: [s] }; G.view = s; phase = 'watch'; bar()
  G.demo = w.recs.at(-1).slice(); G.demoAt = now + 0.7
}
function demoStep() {
  const from = top(), a = G.demo.shift()
  if (!a || T.won(from)) { phase = 'idle'; R.seed += 1; setTimeout(() => doors(), 700); return }
  const s = T.clone(from), ev = T.beat(s, actsAt(from.beat, a)); G.cur.rec.push(a); G.cur.hist.push(s)
  anim = { a: from, b: s, ev, t0: now, dur: 0.3, played: false }; tick(from, a); G.demoAt = now + 0.62
}
function cleared() {
  const used = G.order.length + 1, par = G.way ? G.way.selves : 3, good = used <= par, prize = G.spec.prize
  if (good) R.par++
  R.floor++; save.set('best', Math.max(save.get('best', 0), R.floor))
  if (R.floor >= ROOMS) return over(true)
  const next = () => doors(), r = T.rng(R.seed + R.floor * 977)
  const line = good ? `${used} ${used === 1 ? 'self' : 'selves'}. As well as the tower itself: an extra choice for you.` : `${used} selves. The tower did it with ${par}.`
  if (prize === 'candle') { R.candles++; return show('A fresh candle', line, [{ html: `<b>${'🕯️'.repeat(R.candles)}</b>Climb on.`, on: next }]) }
  if (prize === 'self') { const o = Object.keys(ASPECTS).filter((a) => !R.roster.includes(a)); return show('Someone else was here', line, o.map((a) => ({ html: `<b style="color:${col(a)}">${ASPECTS[a].name}</b><u style="text-decoration:none;color:#fff">${ASPECTS[a].skill}.</u> ${ASPECTS[a].text}`, on: () => { R.roster.push(a); sfx.power(); next() } }))) }
  const pool = BOONS.filter((b) => (!b.for || R.roster.includes(b.for)) && (!R.up[b.id] || (b.id === 'beat' && R.up.beat < 2))).sort(() => r() - 0.5).slice(0, good ? 4 : 3)
  show(G.spec.boss ? 'The Hour stops' : 'Room cleared', line, pool.map((b) => ({ html: `<b>${b.for ? `<span class="dot" style="background:${col(b.for)}"></span>` : ''}${b.name}<i style="color:${b.for ? col(b.for) : '#aaa'}">${b.for ? ASPECTS[b.for].name : 'all'}</i></b>${b.text}`, on: () => { R.up[b.id] = (R.up[b.id] || 0) + 1; R.taken.push(b.name); sfx.power(); next() } })))
}
function over(win) {
  phase = 'over'; save.del('run'); bar(); if (win) { save.set('wins', save.get('wins', 0) + 1); sfx.win() }
  $('#over-title').textContent = win ? 'Midnight, at last' : 'The last candle'
  $('#over-text').innerHTML = `${win ? 'The hand falls. The bell rings. Somewhere below, a city that has waited all night breathes out.' : `You reached landing ${R.floor + 1} of ${ROOMS}. The minute goes round without you.`}<br><br>${R.par} rooms solved as well as the tower · ${R.undo} beats taken back${R.taken.length ? '<br>' + R.taken.join(' · ') : ''}`
  hide(); $('#over').hidden = false
}

// ---------- DOM ----------
function hide() { for (const o of document.querySelectorAll('.overlay')) o.hidden = true }
function show(title, text, list) {
  hide(); $('#pick-title').textContent = title; $('#pick-text').textContent = text
  const h = $('#pick-list'); h.innerHTML = ''
  for (const o of list) { const b = document.createElement('button'); b.className = 'choice'; b.innerHTML = o.html; b.onclick = () => { sfx.click(); o.on() }; h.appendChild(b) }
  $('#pick').hidden = false
}
function bar() {
  const h = $('#bar'); h.innerHTML = ''; h.hidden = !['choose', 'play', 'ended'].includes(phase)
  const add = (html, on, cls = '', c, dis) => { const b = document.createElement('button'); b.innerHTML = html; b.className = cls; if (c) b.style.setProperty('--c', c); b.disabled = !!dis; b.onclick = on; h.appendChild(b) }
  if (phase === 'choose') for (const a of R.roster) if (!G.order.includes(a)) add(`<b>${ASPECTS[a].name}</b><small>${ASPECTS[a].skill}: ${ASPECTS[a].text}</small>`, () => choose(a), 'self', col(a))
  if (phase === 'play') {
    const u = me(), A = ASPECTS[u.a], ready = u.cd <= 1
    add('Undo', undo)
    add(`${A.skill}<small>${ready ? (A.dirs ? (aimSkill ? 'pick a direction' : 'tap, then aim') : 'ready') : `in ${u.cd - 1}`}</small>`, () => { if (A.dirs) { aimSkill = !aimSkill; bar() } else commit('s') }, aimSkill ? 'on' : 'self', col(u.a), !ready)
    add('Wait', () => commit('w'))
  }
  if (phase === 'ended') { add('Undo<small>take back a beat</small>', undo); add(G.order.length === 2 || G.order.length + 1 >= R.roster.length ? 'Give in<small>lose a candle</small>' : 'Rewind<small>play the minute again</small>', doRewind, 'go') }
}

// ---------- drawing ----------
let V, S = 48, ox = 0, oy = 0
V = fullCanvas($('#c'), (v) => { S = Math.min((v.w - 24) / N, (v.h - 300) / N, 74); ox = (v.w - S * N) / 2; oy = 74 + Math.max(0, (v.h - 300 - S * N) / 2) })
const ctx = V.ctx
const C = (x, y) => [ox + (x + 0.5) * S, oy + (y + 0.5) * S]
const stars = Array.from({ length: 70 }, (_, i) => [((i * 7919) % 997) / 997, ((i * 6101) % 991) / 991, (i % 3) + 1])

function dial(c, x, y, r, a, alpha = 0.1) {
  c.save(); c.translate(x, y); c.strokeStyle = `rgba(232,223,200,${alpha})`; c.lineWidth = 1.5
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.93, 0, TAU); c.stroke()
  for (let i = 0; i < 60; i++) { const k = i / 60 * TAU, l = i % 5 ? 0.96 : 0.86; c.beginPath(); c.moveTo(Math.cos(k) * r * l, Math.sin(k) * r * l); c.lineTo(Math.cos(k) * r, Math.sin(k) * r); c.stroke() }
  c.lineWidth = 4; c.lineCap = 'round'
  for (const [ang, len] of [[a, 0.8], [a / 12 - 0.1, 0.5]]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(ang - Math.PI / 2) * r * len, Math.sin(ang - Math.PI / 2) * r * len); c.stroke() }
  c.restore()
}
function draw() {
  const c = ctx; c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0)
  const g = c.createLinearGradient(0, 0, 0, V.h); g.addColorStop(0, '#0b0d19'); g.addColorStop(1, '#1c1b34'); c.fillStyle = g; c.fillRect(0, 0, V.w, V.h)
  for (const [x, y, r] of stars) { c.fillStyle = `rgba(200,210,255,${0.15 + 0.15 * Math.sin(now * r * 0.6 + x * 40)})`; c.fillRect(x * V.w, y * V.h, r * 0.8, r * 0.8) }
  const beatNow = G ? G.view.beat / (G.T || 7) : 0
  if (phase === 'title' || !G) {
    const cy = V.h * 0.27, r = Math.min(V.w * 0.36, V.h * 0.2); dial(c, V.w / 2, cy, r, -0.1 + Math.sin(now * 6) * 0.004, 0.5)
    if (phase === 'title') ['edge', 'reach', 'ward'].forEach((a, i) => { const k = now * 0.25 + i * TAU / 3; self(c, V.w / 2 + Math.cos(k) * r * 0.55, cy + Math.sin(k) * r * 0.55, r * 0.42, a, 0.9) })
    return
  }
  dial(c, V.w / 2, oy + S * N / 2, Math.max(V.w, S * N) * 0.62, (rewind ? -(now - rewind.t0) * 14 : 0) + beatNow * TAU, 0.07)
  c.save(); c.translate(shake.x, shake.y)
  // which two states are we between?
  let A = G.view, B = G.view, t = 1
  if (anim) { A = anim.a; B = anim.b; t = clamp((now - anim.t0) / anim.dur, 0, 1) }
  if (rewind) { const n = rewind.hist.length - 1, k = clamp((now - rewind.t0) / rewind.dur, 0, 1) * n, i = Math.min(n - 1, Math.floor(k)); if (n > 0) { A = rewind.hist[n - i]; B = rewind.hist[n - i - 1]; t = k - i } else A = B = rewind.hist[0] }
  const pk = hold && hold.peek
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const [X, Y] = C(x, y), w = B.walls.has(y * N + x), born = ease.outCubic(clamp((now - G.seenAt - (x + y) * 0.025) * 4, 0, 1)), z = S * 0.94 * born
    if (w) { c.fillStyle = '#0a0b15'; box(c, X, Y + 3, z, 7); c.fillStyle = '#353a5c'; box(c, X, Y - S * 0.13, z, 7); c.fillStyle = '#454b73'; box(c, X, Y - S * 0.13, z * 0.72, 5) }
    else { c.fillStyle = '#14162a'; box(c, X, Y + 3, z, 7); c.fillStyle = (x + y) % 2 ? '#23264180' : '#282c4a'; box(c, X, Y, z, 7) }
  }
  // promises: tiles about to be struck
  if (!rewind && t > 0.6) for (const m of B.marks) { const f = B.foes.find((o) => o.id === m.f); if (!f || f.hp <= 0 || f.daze || f.down) continue; const [X, Y] = C(m.x, m.y), k = 0.24 + 0.08 * Math.sin(now * 7); c.fillStyle = `rgba(255,70,80,${m.line ? k * 0.75 : k + 0.1})`; box(c, X, Y, S * 0.94, 7); c.strokeStyle = 'rgba(255,120,120,.75)'; c.lineWidth = 1.5; if (!m.line) c.stroke(); else { c.save(); c.translate(X, Y); c.rotate(m.d * Math.PI / 2); c.beginPath(); c.moveTo(-S * 0.12, S * 0.06); c.lineTo(0, -S * 0.08); c.lineTo(S * 0.12, S * 0.06); c.stroke(); c.restore() } }
  for (const b of B.bombs) { const [X, Y] = C(b.x, b.y); c.fillStyle = '#ff6a4a'; c.beginPath(); c.arc(X, Y, S * (0.16 + 0.03 * Math.sin(now * 12)), 0, TAU); c.fill(); c.fillStyle = '#fff'; txt(c, b.n, X, Y + 1, 13) }
  // where can I go
  if (phase === 'play' && !anim) {
    const u = me()
    for (let d = 0; d < 4; d++) {
      for (let k = 1; k <= (aimSkill && ASPECTS[u.a].dirs ? 7 : 1); k++) { const x = u.x + DIR[d][0] * k, y = u.y + DIR[d][1] * k; if (!T.inside(x, y) || B.walls.has(y * N + x)) break; const [X, Y] = C(x, y); c.strokeStyle = col(u.a) + (aimSkill ? 'cc' : '77'); c.lineWidth = 2; box(c, X, Y, S * 0.78, 6, true); if (aimSkill && T.foeAt(B, x, y) && u.a !== 'edge') break; if (aimSkill && u.a === 'edge' && k >= (R.up.dash4 ? 5 : 3)) break }
    }
  }
  // twin threads
  for (const f of B.foes) if (f.pair && f.hp > 0) { const o = B.foes.find((q) => q !== f && q.pair === f.pair && q.id > f.id); if (o && o.hp > 0) { c.strokeStyle = 'rgba(180,230,255,.35)'; c.setLineDash([2, 5]); c.lineWidth = 2; c.beginPath(); c.moveTo(...C(f.x, f.y)); c.lineTo(...C(o.x, o.y)); c.stroke(); c.setLineDash([]) } }
  const e = ease.outCubic(t)
  for (const f of B.foes) {
    const p = A.foes.find((o) => o.id === f.id) || f; if (f.hp <= 0 && (p.hp <= 0 || t > 0.5)) continue
    const [X, Y] = C(p.x + (f.x - p.x) * e, p.y + (f.y - p.y) * e); foe(c, X, Y - Math.sin(Math.PI * t) * (p.x !== f.x || p.y !== f.y ? 5 : 0), f, B)
  }
  for (const u of B.selves) {
    const p = A.selves.find((o) => o.i === u.i) || u; if (u.hp <= 0 && (p.hp <= 0 || t > 0.6)) { if (u.hp <= 0) { const [X, Y] = C(u.x, u.y); c.fillStyle = col(u.a) + '55'; txt(c, '✕', X, Y, S * 0.4) } continue }
    const mine = u.i === B.selves.length - 1 && !!G.cur, share = B.selves.filter((o) => o.hp > 0 && o.x === u.x && o.y === u.y), off = share.length > 1 ? (share.indexOf(u) - (share.length - 1) / 2) * S * 0.24 : 0
    const [X, Y] = C(p.x + (u.x - p.x) * e, p.y + (u.y - p.y) * e), hop = Math.sin(Math.PI * t) * (p.x !== u.x || p.y !== u.y ? S * 0.12 : 0)
    if (mine) { c.strokeStyle = col(u.a); c.lineWidth = 2; c.globalAlpha = 0.6; c.beginPath(); c.ellipse(X + off, Y + S * 0.3, S * 0.3, S * 0.1, 0, 0, TAU); c.stroke(); c.globalAlpha = 1 }
    self(c, X + off, Y - hop, S * 0.8, u.a, mine ? 1 : 0.62, u)
    // an echo's next move, so you can plan round it
    if (!mine && !anim && phase === 'play') { const a = G.recs[u.i][B.beat]; if (a) { c.save(); c.translate(X + off, Y - S * 0.52); c.fillStyle = col(u.a); if (a[1] != null) { c.rotate(+a[1] * Math.PI / 2); c.beginPath(); c.moveTo(0, -7); c.lineTo(6, 4); c.lineTo(-6, 4); c.fill(); if (a[0] === 's') { c.beginPath(); c.arc(0, 8, 2.4, 0, TAU); c.fill() } } else { c.beginPath(); c.arc(0, 0, a === 's' ? 5 : 3, 0, TAU); c.fill() } c.restore() } }
  }
  if (pk) {
    for (const v of pk.ev) { const [X, Y] = C(v.x ?? 0, v.y ?? 0); if (v.t === 'die') { c.fillStyle = '#fff'; txt(c, '✝', X + S * 0.3, Y - S * 0.3, S * 0.42) } else if (v.t === 'hit') { c.fillStyle = '#ffd76a'; txt(c, '−' + v.n, X + S * 0.32, Y - S * 0.32, S * 0.32) } else if (v.t === 'block') { c.fillStyle = '#9fd0ff'; txt(c, 'blocked', X, Y - S * 0.45, 12) } else if (v.t === 'wound') { c.fillStyle = '#ff5a6e'; txt(c, '♥−1', X, Y - S * 0.5, S * 0.32) } }
    const u = pk.s.selves.at(-1); c.strokeStyle = '#fff'; c.lineWidth = 2.5; box(c, ...C(u.x, u.y), S * 0.9, 7, true)
  }
  if (anim) for (const v of anim.ev) fxDraw(c, v, t)
  parts.draw(c); c.restore()
  if (rewind) { const k = Math.sin(Math.PI * clamp((now - rewind.t0) / rewind.dur, 0, 1)); c.fillStyle = `rgba(140,170,255,${0.1 * k})`; c.fillRect(0, 0, V.w, V.h); c.fillStyle = `rgba(255,255,255,${0.08 * k})`; for (let y = (now * 700) % 9; y < V.h; y += 9) c.fillRect(0, y, V.w, 1.5); c.fillStyle = '#fff'; c.globalAlpha = k; txt(c, '◀◀', V.w / 2, oy + S * N / 2, 60); c.globalAlpha = 1 }
  hud(c)
}
function box(c, x, y, s, r, line) { c.beginPath(); c.roundRect(x - s / 2, y - s / 2, s, s, r); line ? c.stroke() : c.fill() }
function txt(c, s, x, y, size, weight = 700) { c.font = `${weight} ${size}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y) }
function fxDraw(c, v, t) {
  const L = (x, y, x2, y2, color, w) => { c.strokeStyle = color; c.globalAlpha = 1 - t; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(...C(x, y)); c.lineTo(...C(x2, y2)); c.stroke(); c.globalAlpha = 1 }
  if (v.t === 'dash') L(v.x, v.y, v.x2, v.y2, col('edge'), S * 0.4 * (1 - t))
  if (v.t === 'shot') L(v.x, v.y, v.x2, v.y2, col('reach'), 5)
  if (v.t === 'haul') L(v.x, v.y, v.x2, v.y2, col('hook'), 4)
  if (v.t === 'bolt') L(v.x, v.y, v.x2, v.y2, '#ff6a70', 5)
  if (v.t === 'strike') { const [X, Y] = C(v.x + DIR[v.d][0] * 0.75, v.y + DIR[v.d][1] * 0.75); c.save(); c.translate(X, Y); c.rotate(v.d * Math.PI / 2); c.strokeStyle = '#fff'; c.globalAlpha = 1 - t; c.lineWidth = 5; c.beginPath(); c.arc(0, S * 0.2, S * 0.42, -2.5 + t, -0.9 + t * 0.6); c.stroke(); c.restore(); c.globalAlpha = 1 }
  if (v.t === 'blow') { const [X, Y] = C(v.x, v.y); c.strokeStyle = `rgba(255,110,110,${1 - t})`; c.lineWidth = 5; box(c, X, Y, S * (0.5 + t * 0.5), 8, true) }
}
function playFx(ev) {
  for (const v of ev) {
    const [X, Y] = C(v.x ?? 0, v.y ?? 0)
    if (v.t === 'hit') { parts.burst(X, Y, 10, { color: ['#f3ead2', v.by >= 0 && G.view ? '#fff' : '#ff8a8a'], speed: 170, life: 0.35 }); shake.add(3); sfx.hit(); buzz(10) }
    if (v.t === 'die') { parts.burst(X, Y, 24, { color: ['#f3ead2', '#b9b0d8'], speed: 230, life: 0.6, size: 4 }); parts.ring(X, Y, { color: '#f3ead2', size: S * 0.9 }); shake.add(6); sfx.kill() }
    if (v.t === 'block') { parts.text(X, Y - 20, 'blocked', { color: '#9fd0ff', size: 13 }); sfx.block() }
    if (v.t === 'wound') { shake.add(8); sfx.hurt(); buzz(50) }
    if (v.t === 'fall') parts.text(X, Y - 20, 'falls', { color: '#ff7a8a' })
    if (v.t === 'boom') { parts.ring(X, Y, { color: '#ff8a4a', size: S * 1.6, width: 7 }); parts.burst(X, Y, 30, { color: ['#ff8a4a', '#ffd76a'], speed: 300 }); sfx.boom(); shake.add(11) }
    if (v.t === 'down') parts.text(X, Y - 20, 'its twin stirs…', { color: '#b4e6ff', size: 13 })
    if (v.t === 'rise') { parts.text(X, Y - 20, 'rises', { color: '#b4e6ff', size: 13 }); sfx.power() }
    if (v.t === 'lure') { parts.ring(X, Y, { color: col('ward'), size: S * 3, life: 0.5 }); sfx.parry() }
    if (v.t === 'shot' || v.t === 'bolt') sfx.zap(); if (v.t === 'dash') sfx.dash()
    if (v.t === 'fizzle') parts.text(X, Y - 20, '…', { color: '#aaa' })
    if (v.t === 'call') parts.ring(X, Y, { color: '#b9b0d8', size: S })
  }
}
function self(c, x, y, s, a, alpha, u) {
  c.save(); c.translate(x, y); c.globalAlpha = alpha; const k = Math.sin(now * 3 + s) * 0.02
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0, s * 0.38, s * 0.28, s * 0.08, 0, 0, TAU); c.fill()
  const g = c.createLinearGradient(0, -s * 0.5, 0, s * 0.4); g.addColorStop(0, col(a)); g.addColorStop(1, col(a) + '70')
  c.fillStyle = g; c.beginPath(); c.moveTo(0, -s * (0.5 + k)); c.quadraticCurveTo(s * 0.2, -s * 0.2, s * 0.3, s * 0.38); c.quadraticCurveTo(0, s * 0.26, -s * 0.3, s * 0.38); c.quadraticCurveTo(-s * 0.2, -s * 0.2, 0, -s * (0.5 + k)); c.fill()
  c.fillStyle = '#10121f'; c.beginPath(); c.ellipse(0, -s * 0.12, s * 0.12, s * 0.14, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.fillRect(-s * 0.065, -s * 0.15, s * 0.035, s * 0.06); c.fillRect(s * 0.03, -s * 0.15, s * 0.035, s * 0.06)
  c.strokeStyle = '#fff'; c.lineWidth = Math.max(2, s * 0.05); c.lineCap = 'round'; c.beginPath()
  if (a === 'edge') { c.moveTo(s * 0.26, s * 0.2); c.lineTo(s * 0.4, -s * 0.3) } else if (a === 'reach') { c.arc(s * 0.2, 0, s * 0.26, -1.1, 1.1) } else if (a === 'ward') { c.moveTo(s * 0.2, -s * 0.12); c.lineTo(s * 0.4, -s * 0.12); c.lineTo(s * 0.38, s * 0.12); c.lineTo(s * 0.3, s * 0.22); c.lineTo(s * 0.22, s * 0.12); c.closePath() } else if (a === 'ember') { c.arc(s * 0.32, 0.02 * s, s * 0.09, 0, TAU) } else { c.moveTo(s * 0.3, s * 0.2); c.lineTo(s * 0.3, -s * 0.2); c.arc(s * 0.22, -s * 0.2, s * 0.08, 0, -2.6, true) }
  c.stroke()
  if (u && u.lure) { c.strokeStyle = col(a); c.beginPath(); c.arc(0, 0, s * (0.5 + 0.1 * Math.sin(now * 8)), 0, TAU); c.stroke() }
  if (u && ASPECTS[a].hp > 1) for (let i = 0; i < u.hp; i++) { c.fillStyle = '#fff'; c.beginPath(); c.arc((i - (u.hp - 1) / 2) * s * 0.14, s * 0.5, s * 0.045, 0, TAU); c.fill() }
  c.restore()
}
const BONE = '#ece4d0'
function foe(c, x, y, f, s) {
  const z = S * 0.4; c.save(); c.translate(x, y); if (f.aim) c.translate(Math.sin(now * 38) * 1.2, -2)
  if (f.down) c.globalAlpha = 0.4
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0, z * 0.95, z * 0.75, z * 0.2, 0, 0, TAU); c.fill()
  c.fillStyle = f.daze ? '#8b8a99' : f.k === 'needle' ? '#ffd9b0' : f.k === 'twin' ? '#cfeaff' : f.k === 'maul' ? '#e0b9b0' : f.k === 'caller' ? '#d9c6ff' : BONE
  c.beginPath()
  if (f.k === 'husk') { c.moveTo(-z * 0.6, z * 0.8); c.lineTo(-z * 0.6, -z * 0.2); c.quadraticCurveTo(-z * 0.5, -z * 0.9, 0, -z * 0.9); c.quadraticCurveTo(z * 0.5, -z * 0.9, z * 0.6, -z * 0.2); c.lineTo(z * 0.6, z * 0.8); c.lineTo(z * 0.3, z * 0.55); c.lineTo(0, z * 0.8); c.lineTo(-z * 0.3, z * 0.55); c.closePath() }
  else if (f.k === 'needle') { c.moveTo(0, -z * 1.15); c.lineTo(z * 0.45, 0); c.lineTo(0, z * 0.95); c.lineTo(-z * 0.45, 0); c.closePath() }
  else if (f.k === 'maul') { c.moveTo(-z, z * 0.8); c.lineTo(-z * 0.9, -z * 0.5); c.lineTo(-z * 1.05, -z * 1.05); c.lineTo(-z * 0.45, -z * 0.75); c.lineTo(z * 0.45, -z * 0.75); c.lineTo(z * 1.05, -z * 1.05); c.lineTo(z * 0.9, -z * 0.5); c.lineTo(z, z * 0.8); c.closePath() }
  else if (f.k === 'mirror') { for (let i = 0; i < 6; i++) c.lineTo(Math.cos(i * TAU / 6) * z * 0.85, Math.sin(i * TAU / 6) * z * 0.85); c.closePath() }
  else if (f.k === 'twin') { c.arc(0, 0, z * 0.75, f.id === f.pair ? Math.PI * 0.5 : -Math.PI * 0.5, f.id === f.pair ? Math.PI * 1.5 : Math.PI * 0.5); c.lineTo(0, 0); c.closePath() }
  else if (f.k === 'caller') { c.moveTo(-z * 0.75, z * 0.7); c.quadraticCurveTo(-z * 0.45, z * 0.4, -z * 0.45, -z * 0.2); c.quadraticCurveTo(-z * 0.4, -z * 0.95, 0, -z * 0.95); c.quadraticCurveTo(z * 0.4, -z * 0.95, z * 0.45, -z * 0.2); c.quadraticCurveTo(z * 0.45, z * 0.4, z * 0.75, z * 0.7); c.closePath() }
  else c.arc(0, 0, z * 1.15, 0, TAU)
  c.fill(); c.strokeStyle = 'rgba(16,18,31,.6)'; c.lineWidth = 1.5; c.stroke()
  if (f.k === 'hour') { c.strokeStyle = '#10121f'; c.lineWidth = 3; c.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.beginPath(); c.moveTo(Math.cos(a) * z * 0.95, Math.sin(a) * z * 0.95); c.lineTo(Math.cos(a) * z * 1.05, Math.sin(a) * z * 1.05); c.stroke() } for (const k of [0, 4]) { const a = ((f.n || 0) + k) * TAU / 8 - Math.PI / 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * z * 0.85, Math.sin(a) * z * 0.85); c.stroke() } }
  else { c.fillStyle = f.aim ? '#e0202f' : '#10121f'; const ex = (DIR[f.face ?? 2][0]) * z * 0.12, ey = (DIR[f.face ?? 2][1]) * z * 0.08; if (f.k === 'needle') { c.beginPath(); c.ellipse(ex, ey - z * 0.1, z * 0.16, z * 0.2, 0, 0, TAU); c.fill() } else if (f.k === 'twin') { c.fillRect((f.id === f.pair ? -0.45 : 0.25) * z, -z * 0.15, z * 0.2, z * 0.1) } else for (const q of [-1, 1]) { c.beginPath(); c.ellipse(q * z * 0.26 + ex, -z * 0.15 + ey, z * 0.1, z * 0.16, 0, 0, TAU); c.fill() } }
  if (f.k === 'mirror' && !f.daze) { c.save(); c.rotate(f.face * Math.PI / 2); c.strokeStyle = '#8fd0ff'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-z * 0.8, -z * 1.05); c.lineTo(z * 0.8, -z * 1.05); c.stroke(); c.restore() }
  if (f.max > 1) for (let i = 0; i < f.max; i++) { c.fillStyle = i < f.hp ? '#ff6a78' : 'rgba(255,255,255,.2)'; const w = Math.min(8, z * 2.4 / f.max); c.fillRect((i - f.max / 2) * w + 1, z * 1.12, w - 2, 4) }
  if (f.k === 'caller') { c.fillStyle = '#d9c6ff'; txt(c, 3 - ((f.n || 0) % 3), z * 0.85, -z * 0.8, 13) }
  if (f.daze) { c.fillStyle = '#ffe66b'; txt(c, '✶', 0, -z * 1.2, 15) }
  c.restore()
}
function hud(c) {
  c.fillStyle = '#e8dfc8'; txt(c, G.spec.boss ? 'The Hour' : `Landing ${R.floor + 1} / ${ROOMS}`, V.w / 2, 26, 15, 600); txt(c, '🕯️'.repeat(R.candles), V.w / 2, 48, 14)
  // timeline: one row per self
  const y0 = oy + S * N + 18, cw = Math.min(34, (V.w - 90) / G.T), rh = 23, x0 = V.w / 2 - cw * G.T / 2 + 22
  const rows = [...G.order.map((a, i) => [a, G.recs[i]]), ...(G.cur ? [[G.cur.a, G.cur.rec]] : [])], b = G.view.beat
  for (let i = 0; i < Math.min(3, R.roster.length); i++) {
    const row = rows[i], y = y0 + i * rh
    c.fillStyle = row ? col(row[0]) : 'rgba(255,255,255,.2)'; c.font = '600 11px system-ui'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(row ? ASPECTS[row[0]].name : '—', x0 - 8, y + 10)
    for (let k = 0; k < G.T; k++) {
      const a = row && row[1][k]; c.fillStyle = a ? col(row[0]) + (k < b ? 'cc' : '66') : 'rgba(255,255,255,.05)'; c.beginPath(); c.roundRect(x0 + k * cw + 1, y, cw - 2, rh - 4, 4); c.fill()
      if (a) { c.save(); c.translate(x0 + k * cw + cw / 2, y + (rh - 4) / 2); c.fillStyle = '#10121f'; if (a[1] != null) { c.rotate(+a[1] * Math.PI / 2); c.beginPath(); c.moveTo(0, -5); c.lineTo(5, 4); c.lineTo(-5, 4); c.fill(); if (a[0] === 's') { c.fillStyle = '#fff'; c.fillRect(-1.5, -4, 3, 8) } } else if (a === 's') { c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 4, 0, TAU); c.fill() } else { c.fillRect(-4, -1, 8, 2) } c.restore() }
    }
  }
  if (b < G.T) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(x0 + b * cw, y0 - 3, cw, rh * 3 + 2, 5); c.stroke() }
  if (note && now - note.t < note.d) { c.globalAlpha = Math.min(1, note.d - (now - note.t)); c.fillStyle = '#d6d2ea'; wrap(c, note.s, V.w / 2, V.h - 104, V.w - 40); c.globalAlpha = 1 }
}
function wrap(c, s, x, y, w) { c.font = '500 14px system-ui'; c.textAlign = 'center'; const L = []; let l = ''; for (const q of s.split(' ')) { if (c.measureText(l + q).width > w) { L.push(l); l = '' } l += q + ' ' } L.push(l); L.forEach((t, i) => c.fillText(t, x, y - (L.length - 1 - i) * 18)) }

function update(dt) {
  now += dt; parts.update(dt); shake.update(dt)
  if (anim) { if (!anim.played && now - anim.t0 > anim.dur * 0.4) { anim.played = true; playFx(anim.ev) } if (now - anim.t0 >= anim.dur) { anim = null; if (phase === 'play') settle(); else G.view = top() } }
  if (rewind && now - rewind.t0 >= rewind.dur) endRewind()
  if (phase === 'watch' && !anim && now > G.demoAt) demoStep()
}
loop(update, draw)

// ---------- input ----------
const cv = $('#c')
const tile = (e) => [Math.floor((e.clientX - ox) / S), Math.floor((e.clientY - oy) / S)]
function aimAt(x, y) { const a = actionFor(x, y); hold.a = a; hold.peek = a ? peek(a) : null }
cv.addEventListener('pointerdown', (e) => {
  if (!G) return
  const [x, y] = tile(e), f = T.inside(x, y) && T.foeAt(G.view, x, y)
  if (f && (phase !== 'play' || Math.abs(x - me().x) + Math.abs(y - me().y) > 1)) say(`${FOES[f.k].name}: ${FOES[f.k].text}`, 4)
  if (phase !== 'play' || anim) return
  hold = { id: e.pointerId, x, y }; aimAt(x, y)
})
cv.addEventListener('pointermove', (e) => { if (!hold || hold.id !== e.pointerId) return; const [x, y] = tile(e); if (x !== hold.x || y !== hold.y) { hold.x = x; hold.y = y; aimAt(x, y) } })
cv.addEventListener('pointerup', (e) => { if (!hold || hold.id !== e.pointerId) return; const a = hold.a; hold = null; if (a) commit(a) })
cv.addEventListener('pointercancel', () => { hold = null })
addEventListener('keydown', (e) => { if (phase !== 'play') return; const d = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(e.key); if (d >= 0) commit((aimSkill ? 's' : 'm') + d); else if (e.key === ' ') commit('w'); else if (e.key === 'z') undo() })

function title() {
  phase = 'title'; G = null; pending = null; bar(); hide(); const b = save.get('best', 0)
  $('#best').textContent = b ? `Highest landing ${b} · midnight reached ${save.get('wins', 0)}×` : ''
  const run = save.get('run', null); $('#resume').hidden = !run; if (run) $('#resume').textContent = `Continue · landing ${run.floor + 1}`
  $('#title').hidden = false
}
$('#play').onclick = () => { hide(); const go = () => newRun(false); if (!save.get('taught', false)) { save.set('taught', true); $('#help').hidden = false; $('#help-close').onclick = () => { go() } } else go() }
$('#daily').onclick = () => newRun(true)
$('#resume').onclick = () => { R = save.get('run', null); doors() }
$('#how').onclick = () => { $('#help').hidden = false; $('#help-close').onclick = () => { $('#help').hidden = true } }
$('#again').onclick = () => newRun(false)
$('#to-title').onclick = title
$('#mute').onclick = (e) => { e.currentTarget.textContent = sfx.toggle() ? '🔇' : '🔊' }
$('#mute').textContent = sfx.muted ? '🔇' : '🔊'
title()
window.__three = { get R() { return R }, get G() { return G }, get phase() { return phase }, get busy() { return !!(anim || rewind) }, choose, commit, doRewind, undo, tick(s) { for (let i = 0; i < s * 60; i++) update(1 / 60) } }
