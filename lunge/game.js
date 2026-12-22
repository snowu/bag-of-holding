import { $, fullCanvas, loop, dailySeed, store, Particles, Shake, sfx, tone, buzz, offline, installButton, clamp, ease } from '../shared/core.js'
import * as L from './sim.js'
import { MEMORIES, RIVAL, ENDINGS, endingOf } from './story.js'

offline('../')
installButton($('#install'))
const save = store('lunge-deep')
const TAU = Math.PI * 2, { DIR, WEAPONS, FOES, GRAFTS, ROOMS } = L
const parts = new Particles(), shake = new Shake()
let night = 0, S = null, now = 0, anim = null, aim = false, hold = null, info = null, inTile = -9, warn = null, busyUI = false, arms = save.get('arms', ['spear', 'scythe']), daily = false, frozen = 0, tips = [], pulls = [], shown = 0
const ZONES = [
  { name: 'The Skin', bg: ['#3a1420', '#1a0b12'], tile: '#7d3440', tile2: '#6e2c39', edge: '#3f1520', glow: '#ff8a7a' },
  { name: 'The Marrow', bg: ['#3a2410', '#160d08'], tile: '#7c5a30', tile2: '#6d4e29', edge: '#3a2510', glow: '#ffc56a' },
  { name: 'The Dream', bg: ['#251a4a', '#0e0a20'], tile: '#4b3f86', tile2: '#423778', edge: '#1f1844', glow: '#b9a4ff' },
]
const zone = () => ZONES[Math.floor(((S?.depth || 1) - 1) / 5) % 3]
const LINES = ['You go in between two heartbeats.', 'It is warm in here, and it smells of rain.', 'Something small has been living in the scratches.', 'The walls breathe out. You breathe in.', 'The tunnel was not made by you.', 'Bone, now. It hums.', 'Someone carved a name here once. It is not yours. It is close.', 'You can hear it dreaming: a sound like furniture moving upstairs.', 'The marrow remembers every winter.', 'Two tunnels. They meet where you are standing.', 'No walls any more, only the idea of walls.', 'A field you played in as a child. The giant played there too.', 'It is dreaming about a needle.', 'It knows you are here. It is not angry. It is so tired.', 'The eye is open. It has been open the whole time.']

// ---------- flow ----------
const hide = () => { for (const o of document.querySelectorAll('.overlay')) o.hidden = true; busyUI = false }
function show(title, text, list) { hide(); busyUI = true; $('#pick-title').textContent = title; $('#pick-text').textContent = text; const h = $('#pick-list'); h.innerHTML = ''; for (const o of list) { const b = document.createElement('button'); b.className = 'choice'; b.innerHTML = o.html; b.onclick = () => { sfx.click(); hide(); o.on(); keep(); bar() }; h.appendChild(b) } $('#pick').hidden = false }
const keep = () => { if (S && S.me.hp > 0 && !S.lesson) save.set('run2', { S, daily }) }
function start(seed) { hide(); daily = !!seed; S = L.newRun(seed || (Math.random() * 2 ** 31) | 0, daily ? dailyArms() : [...arms], daily ? 0 : night); arrive() }
const dailyArms = () => { const k = Object.keys(WEAPONS), d = dailySeed(41) >>> 0; const a = d % 7; return [k[a], k[(a + 1 + (d >>> 5) % 6) % 7]] }
function arrive() {
  inTile = now; anim = null; aim = false; warn = null; pulls = []; shown = 0; if (S.lesson) { bar(); return say(L.LESSONS[S.lesson - 1].text, 999) } say(LINES[(S.depth - 1) % 15], 5); save.set('best', Math.max(save.get('best', 0), S.depth)); keep(); bar()
  if (S.room === 'boss') { const f = S.foes[0]; say(`${FOES[f.k].name}. ${FOES[f.k].text}`, 7); sfx.power() }
  else { const f = S.foes.find((q) => !save.get('met-' + q.k, false)); if (f) { save.set('met-' + f.k, true); say(`${FOES[f.k].name}: ${FOES[f.k].text}`, 7) } }
  if (S.room === 'spring') { S.me.hp = Math.min(S.me.max, S.me.hp + L.springHeal(S)); S.taken = true; say(`Clear water, somehow. You drink. +${L.springHeal(S)} health.`, 5); sfx.pickup(); keep() }
  if (S.room === 'suture') say('A wound. Run your thread through all three marks at once and it closes. They will keep coming until it does.', 9)
  if (S.room === 'chase') say('One of her thoughts has got loose. Corner it within 18 turns for two grafts.', 8)
  if (S.room === 'armory' && !S.taken) setTimeout(armory, 500)
  if (S.room === 'memory' && !S.taken) setTimeout(memory, 700)
}
function armory() {
  if (!S || S.room !== 'armory' || S.taken) return
  const pool = Object.keys(WEAPONS).filter((w) => !S.me.w.includes(w)), out = []; while (out.length < 3) out.push(pool.splice(Math.floor(L.roll(S) * pool.length), 1)[0])
  show('Other needles', 'They got this far. Take one in place of a weapon you carry.', [...out.map((w) => ({ html: wHtml(w), on: () => show('Leave which behind?', '', S.me.w.map((o, i) => ({ html: wHtml(o), on: () => { S.me.w[i] = w; S.taken = true; sfx.power() } }))) })), { html: '<b>Keep what you have</b>', on: () => { S.taken = true } }])
}
// Mend it or tear it out: the choice the ending listens to.
function memory() {
  if (!S || S.room !== 'memory' || S.taken) return
  const z = Math.floor((S.depth - 1) / 5) % 3, pool = MEMORIES.filter((m) => m.zone === z && !S.seen.includes(m.id)); if (!pool.length) { S.taken = true; return }
  const m = pool[S.seed % pool.length]; mendOrTear(m, () => { S.seen.push(m.id); const k = save.get('mem', []); if (!k.includes(m.id)) save.set('mem', [...k, m.id]) })
}
function mendOrTear(m, then) {
  const d = L.darkOffers(S), done = (text) => { then?.(); S.taken = true; show(m.title, text, [{ html: '<b>Go on</b>', on: () => say('Walk into any way on.', 4) }]) }
  show(m.title, m.text, [
    { html: `<b style="color:#ff8a9a">Mend it</b>${S.me.hp > 1 ? 'Costs 1 health.' : 'You have none to spare, but it asks for none.'} Your thread grows 1 tile, and she sleeps easier.`, on: () => { L.mend(S); sfx.pickup(); done(m.mend) } },
    ...d.map((g) => ({ html: `<b style="color:#b7a3ff">Tear out ${g.name}</b>${g.text} She sleeps worse.`, on: () => { L.tear(S, g.id); sfx.power(); done(m.tear) } })),
    ...(d.length ? [] : [{ html: '<b style="color:#b7a3ff">Tear it out</b>There is nothing left in it for you.', on: () => { L.tear(S); done(m.tear) } }]),
    { html: '<b>Leave it as it is</b>', on: () => { then?.(); S.taken = true } },
  ])
}
const wHtml = (w) => `<b style="color:${WEAPONS[w].color}">${WEAPONS[w].icon} ${WEAPONS[w].name}</b>${WEAPONS[w].step}<br><small>${WEAPONS[w].art}: ${WEAPONS[w].artText}</small>`
function cleared() {
  keep(); if (S.taken) return
  if (S.lesson) return S.lesson < L.LESSONS.length ? (S = L.lesson(S.lesson), arrive()) : (save.set('taught2', true), S = null, choose())
  if (S.room === 'memory') return memory()
  if (S.depth === L.DEPTHS && !S.won) {
    S.won = true; const p = [...S.me.w].sort().join('+'), w = save.get('pairs', []); if (!w.includes(p)) save.set('pairs', [...w, p]); S.end = endingOf(S.mended, S.torn); const E = save.get('ends', []); if (!E.includes(S.end)) save.set('ends', [...E, S.end]); sfx.win()
    return show(ENDINGS[S.end].name, ENDINGS[S.end].text, [{ html: '<b>Climb out</b>End the run here.', on: () => over(true) }, { html: '<b>Go deeper</b>There is something under the giant.', on: () => graft(4, 'What the giant kept') }])
  }
  const heal = S.room === 'boss' ? L.bossHeal(S) : S.room === 'suture' ? 1 : 0; S.me.hp = Math.min(S.me.max, S.me.hp + heal)
  if (S.room === 'boss' && S.rival) { S.rival = false; return mendOrTear(RIVAL) }
  if (S.lost) { S.taken = true; return say('It got away. Nothing here but the ways on.', 5) }
  if (S.room === 'chase') return graft(3, 'You have it', 'Two grafts. This is the first.', () => graft(3, 'You have it', 'And the second.'))
  graft(S.room === 'fight' || S.room === 'suture' ? 3 : 4, S.room === 'boss' ? 'It lets you through' : S.room === 'suture' ? 'The wound closes' : 'The chamber stills', heal ? `+${heal} health. Take one graft with you.` : undefined)
}
function graft(n, title, text = 'Take one graft with you.', then) { const o = L.graftOffers(S, n); if (!o.length) { S.taken = true; return } show(title, text, o.map((g) => ({ html: `<b${g.th ? ' style="color:#ff8a9a"' : ''}>${g.name}</b>${g.text}`, on: () => { L.addGraft(S, g.id); sfx.power(); if (then) return then(); S.taken = true; say('Walk into any way on.', 4) } }))) }
function over(win) {
  save.del('run2'); bar(); hide(); busyUI = true; if (!win) sfx.lose(); if (win) { save.set('wins', save.get('wins', 0) + 1); save.set('night', Math.max(save.get('night', 0), Math.min(8, (S.night || 0) + 1))) }
  $('#over-title').textContent = win ? ENDINGS[S.end || 'morning'].name : 'Dissolved'; $('#over-text').innerHTML = `${win ? 'You come out into the light holding two weapons and a very small dream.' : `The giant sleeps on. You reached depth ${S.depth} in ${zone().name.toLowerCase()}.`}<br><br>${S.kills} kills, ${S.pulls} pulled tight, with ${S.me.w.map((w) => WEAPONS[w].name).join(' and ')}${S.grafts.length ? '<br>' + S.grafts.map((id) => [...GRAFTS, ...L.DARK].find((g) => g.id === id).name).join(' · ') : ''}`
  $('#over').hidden = false; $('#bar').hidden = true
}
const say = (s, d = 4) => { info = { s, t: now, d } }

// ---------- actions ----------
function actionAt(q, r) {
  if (!L.inside(q, r)) return null; const m = S.me, n = L.dist(m, { q, r }), w = WEAPONS[m.w[m.i]]; let x = null
  if (aim) { if (w.aim === 'cell') x = { a: 'art', q, r }; else { const d = L.lineDir(m, { q, r }); if (d >= 0) x = { a: 'art', d } } }
  else if (n === 0) x = { a: 'wait' }; else if (n === 1) x = { a: 'step', d: L.lineDir(m, { q, r }) }
  return x && L.legal(S, x) ? x : null
}
function peek(x) { const s = L.clone(S), ev = L.act(s, x); return { s, ev, lost: S.me.hp - s.me.hp } }
function perform(x) {
  if (anim || busyUI || !S || S.me.hp <= 0) return
  const a = L.clone(S), ev = L.act(S, x); if (!ev) return; if (a.foes.some((f) => f.k === 'rival') && S.cleared) S.rival = true; aim = false; warn = null
  if (x.a === 'swap') { sfx.card(); bar(); keep(); return }
  anim = { a, ev, t: now, dur: ev.some((e) => e.t === 'dash' || e.t === 'lick') ? 0.17 : 0.13, fx: false, blow: false }; keep(); bar()
}
function settle() {
  const ev = anim.ev; anim = null
  const out = ev.find((e) => e.t === 'exit'); if (out) { if (!S.taken) return cleared(); S.taken = false; sfx.dash(); L.enter(S, out.k); return arrive() }
  if (S.me.hp <= 0) { save.del('run2'); busyUI = true; shake.add(20); setTimeout(() => { if (S.lesson) { S = L.lesson(S.lesson - 1); busyUI = false; return arrive() } over(false) }, 900); return }
  if (ev.some((e) => e.t === 'clear')) { sfx.win(); busyUI = true; setTimeout(() => { busyUI = false; cleared() }, 700) }
}
function fx(ev, blows) {
  for (const e of ev) {
    const late = ['blow', 'wound', 'callus', 'hatch', 'blink', 'charge', 'awe', 'lick', 'drift', 'noose'].includes(e.t); if (late !== blows) continue
    const [x, y] = e.q != null ? P(e.q, e.r) : [0, 0], w = e.w && WEAPONS[e.w]
    if (e.t === 'swing') { sfx.swing(); swings.push({ ...e, at: now }) } if (e.t === 'art') { sfx.power(); parts.ring(x, y, { color: w.color, size: R * 4, life: 0.5, width: 5 }) } if (e.t === 'dash') sfx.dash()
    if (e.t === 'arrow') arrows.push({ ...e, at: now })
    if (e.t === 'hit') { parts.burst(x, y, 9, { color: ['#fff0dc', '#ff8a7a'], speed: 200, life: 0.35 }); parts.text(x, y - 14, String(e.n), { color: e.n > 1 ? '#ffd76a' : '#fff', size: 14 + e.n * 3 }); sfx.hit(); shake.add(3 + e.n); buzz(12); frozen = 0.03 }
    if (e.t === 'die') { parts.burst(x, y, 24, { color: [FCOL[e.k], '#fff0dc'], speed: 270, life: 0.6, size: 4 }); parts.ring(x, y, { color: '#fff', size: R * 1.4 }); sfx.kill(); shake.add(7); frozen = 0.05; for (const b of e.body || []) parts.burst(...P(...b), 14, { color: FCOL.worm, speed: 200 }) }
    if (e.t === 'chunk') parts.burst(x, y, 16, { color: FCOL.worm, speed: 200 })
    if (e.t === 'block') { parts.text(x, y - 16, 'armour', { color: '#bcd', size: 13 }); sfx.block() } if (e.t === 'slam') { sfx.boom(); shake.add(9); parts.burst(x, y, 14, { color: '#ffd76a', speed: 240 }) }
    if (e.t === 'wound') { sfx.hurt(); shake.add(14); buzz(80); flash = now; parts.burst(x, y, 18, { color: '#ff4a60', speed: 240 }) } if (e.t === 'spine') parts.burst(x, y, 12, { color: '#fff', speed: 260 })
    if (e.t === 'callus') { parts.text(x, y - 18, 'callus holds', { color: '#ffd76a', size: 13 }); sfx.block() } if (e.t === 'heal') { parts.text(x, y - 18, '+1 ♥', { color: '#ff9ab0' }); sfx.pickup() }
    if (e.t === 'blow') { const c = e.web ? '#e8f0ff' : '#ff5a50'; parts.ring(x, y, { color: c, size: R * 0.8, life: 0.25, width: 5 }) } if (e.t === 'charge') sfx.dash(); if (e.t === 'blink') { parts.ring(x, y, { color: FCOL.blinker, size: R }); sfx.zap() }
    if (e.t === 'hatch') { parts.burst(x, y, 10, { color: FCOL.grub, speed: 120 }); if (e.stir) say('You have been here too long. The flesh is closing in.', 4) } if (e.t === 'tear') parts.text(x, y - 16, 'tearing free', { color: '#e8f0ff', size: 13 }); if (e.t === 'awe') parts.text(...P(S.me.q, S.me.r - 1), 'they hesitate', { color: '#ffd76a', size: 15 })
    if (e.t === 'step') pluck(S.thread.length)
    if (e.t === 'pull') { pulls.push({ ...e, at: now }); [0, 2, 4, 7].forEach((n, i) => pluck(5 + n, i * 0.05, 0.2)); shake.add(9); buzz(40); frozen = 0.08; parts.text(...P(...L.cellOf(e.cells[0])), 'pulled tight', { color: '#ffb3bf', size: 17, life: 1.1 }) }
    if (e.t === 'snip') { sfx.click(); parts.burst(x, y, 12, { color: e.black ? '#7a5cff' : '#ff5f73', speed: 160 }); parts.text(x, y - 18, e.black ? 'cut' : 'thread cut', { color: e.black ? '#c9bcff' : '#ff8a9a', size: 13 }) }
    if (e.t === 'burst') { sfx.boom(); shake.add(10); parts.ring(x, y, { color: '#ffe08a', size: R * 2.7, life: 0.4, width: 7 }); parts.burst(x, y, 26, { color: ['#ffe08a', '#ff9a5a'], speed: 320, size: 4 }) }
    if (e.t === 'fall') { parts.ring(x, y, { color: '#000', size: R, width: 8 }); sfx.dash() } if (e.t === 'cross') parts.text(x + R * 0.5, y + 4, '✕', { color: '#ffd76a', size: 20, vy: -20 })
    if (e.t === 'sutured') { for (const k of e.cells) { const [u, v] = P(...L.cellOf(k)); parts.ring(u, v, { color: '#ff8a9a', size: R * 2 }); parts.burst(u, v, 14, { color: ['#ff8a9a', '#fff'], speed: 160 }) } [0, 4, 7, 9, 12].forEach((n, i) => pluck(4 + n, i * 0.09, 0.2)) }
    if (e.t === 'noose') { say('It has you fenced in. Get out, or step on the black thread.', 4); sfx.zap(); buzz(60) } if (e.t === 'lick') { parts.burst(x, y, 10, { color: FCOL.tongue, speed: 150 }); sfx.dash() }
  }
}
// The thread is an instrument: every tile of it is one note higher.
const SCALE = [0, 3, 5, 7, 10]
function pluck(n, delay = 0, v = 0.13) { const o = 45 + SCALE[n % 5] + 12 * Math.floor(n / 5), f = 440 * 2 ** ((o - 69) / 12); tone({ type: 'triangle', f, f2: f, d: 0.38, v, delay }); tone({ type: 'sine', f: f * 2, f2: f * 2, d: 0.2, v: v * 0.4, delay }) }
let flash = -9, swings = [], arrows = []
function bar() {
  const h = $('#bar'); h.innerHTML = ''; h.hidden = !S || S.me.hp <= 0; if (h.hidden) return; const m = S.me; tips = []
  if (!S.cleared) for (let d = 0; d < 6; d++) { const x = { a: 'step', d }; if (!L.legal(S, x)) continue; const p = peek(x); if (p.ev.some((e) => e.t === 'pull' || e.t === 'sutured')) tips.push([m.q + DIR[d][0], m.r + DIR[d][1]]) }
  m.w.forEach((w, i) => { const b = document.createElement('button'); b.style.setProperty('--c', WEAPONS[w].color); b.innerHTML = `${WEAPONS[w].icon} ${WEAPONS[w].name}<small>${i === m.i ? 'in hand' : 'swap · free'}</small>`; if (i === m.i) b.className = 'on'; b.onclick = () => { if (i !== m.i) perform({ a: 'swap' }); else say(`${WEAPONS[w].name}: ${WEAPONS[w].step}`, 5) }; h.appendChild(b) })
  const w = WEAPONS[m.w[m.i]], b = document.createElement('button'), cost = L.artCost(S); b.className = 'art' + (aim ? ' on' : ''); b.innerHTML = `${w.art}<small>${'◆'.repeat(Math.min(6, m.focus))}${'◇'.repeat(Math.max(0, cost - m.focus))}</small>`; b.disabled = S.cleared
  b.onclick = () => { if (anim) return; if (m.focus < cost) return say(`${w.art}: ${w.artText} Needs ${cost} focus. Kills give 1.`, 5); if (w.aim) { aim = !aim; say(aim ? w.artText + (w.aim === 'dir' ? ' Pick a direction.' : ' Pick a tile.') : '', 6); return bar() } if (!aim) { aim = true; const p = peek({ a: 'art' }); const k = p.ev.filter((e) => e.t === 'die').length; say(`${w.artText}${k ? ` Kills ${k}.` : ''}${p.lost > 0 ? ` You lose ${p.lost} health.` : ''} Tap again to use it.`, 6); return bar() } perform({ a: 'art' }) }
  h.appendChild(b)
}

// ---------- drawing ----------
let V, R = 24, ox = 0, oy = 0
V = fullCanvas($('#c'), (v) => { R = Math.min((v.w - 14) / (9 * 1.732), (v.h - 270) / 14, 46); ox = v.w / 2; oy = 92 + R * 7 + Math.max(0, (v.h - 270 - R * 14) / 2) })
const ctx = V.ctx
const P = (q, r) => [ox + R * 1.732 * (q + r / 2), oy + R * 1.5 * r]
function unP(x, y) { const r = (y - oy) / (R * 1.5), q = (x - ox) / (R * 1.732) - r / 2; let a = Math.round(q), b = Math.round(r); const c = Math.round(-q - r), dq = Math.abs(a - q), dr = Math.abs(b - r), ds = Math.abs(c + q + r); if (dq > dr && dq > ds) a = -b - c; else if (dr > ds) b = -a - c; return [a, b] }
const hexPath = (c, x, y, s) => { c.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; c.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s) } c.closePath() }
const FCOL = { grub: '#ffd2a8', thorn: '#9be38a', eel: '#6fd0ff', urchin: '#c07bff', nest: '#e8a36a', shell: '#8fa6c9', blinker: '#ff8ae0', weaver: '#f1f4ff', worm: '#ff9a86', eye: '#fff4e0', bloat: '#d8e06a', snip: '#cfd8e6', tongue: '#ff7a9c', cyst: '#b58a6a', sac: '#ffc24a', mote: '#fffbe0', rival: '#8a6cff' }
function txt(c, s, x, y, z, col, w = 700, al = 'center') { c.font = `${w} ${z}px system-ui`; c.textAlign = al; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y) }
function draw() {
  const c = ctx, Z = zone(); c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); const g = c.createRadialGradient(V.w / 2, V.h * 0.42, 10, V.w / 2, V.h * 0.42, V.h * 0.8); const beat = Math.pow(Math.max(0, Math.sin(now * 2.2)), 10); g.addColorStop(0, Z.bg[0]); g.addColorStop(1, Z.bg[1]); c.fillStyle = g; c.fillRect(0, 0, V.w, V.h)
  // veins that pulse with a slow heart
  c.lineCap = 'round'; for (let i = 0; i < 7; i++) { c.strokeStyle = Z.glow; c.globalAlpha = 0.05 + beat * 0.08; c.lineWidth = 3 + i % 3 * 3 + beat * 3; c.beginPath(); const y = V.h * (i / 6.2); c.moveTo(-20, y); c.bezierCurveTo(V.w * 0.3, y + Math.sin(i * 3) * 120, V.w * 0.6, y - Math.cos(i * 2) * 140, V.w + 20, y + Math.sin(i * 5) * 90); c.stroke() } c.globalAlpha = 1
  if (!S) { needle(c, V.w / 2, V.h * 0.27, Math.min(V.w * 0.32, 130), 0.5 + Math.sin(now) * 0.05, WEAPONS.spear, true); parts.draw(c); return }
  c.save(); c.translate(shake.x, shake.y); const A = anim ? anim.a : S, t = anim ? clamp((now - anim.t) / anim.dur, 0, 1) : 1, e = ease.outCubic(t), pk = hold?.pk, m = S.me
  for (const [q, r] of L.CELLS) { if (S.hole.includes(L.key(q, r))) continue; const [x, y0] = P(q, r), born = clamp((now - inTile - L.dist({ q, r }, { q: 0, r: 4 }) * 0.035) * 5, 0, 1); if (!born) continue; const y = y0 + (1 - ease.outBack(born)) * 40, w = S.walls.includes(L.key(q, r)); c.globalAlpha = born
    c.fillStyle = Z.edge; hexPath(c, x, y + 4, R * 0.95); c.fill(); c.fillStyle = (q - r + 300) % 3 === 0 ? Z.tile : (q - r + 300) % 3 === 1 ? Z.tile2 : Z.tile + 'dd'; hexPath(c, x, y, R * 0.95); c.fill()
    if (w) { c.fillStyle = Z.edge; hexPath(c, x, y - 2, R * 0.9); c.fill(); c.fillStyle = '#f2e2cf'; c.beginPath(); c.ellipse(x, y - 6, R * 0.55, R * 0.5, q, 0, TAU); c.fill(); c.fillStyle = '#cdb49c'; c.beginPath(); c.ellipse(x + 3, y - 1, R * 0.42, R * 0.3, q, 0, TAU); c.fill() }
    if (L.pit(S, q, r)) mouth(c, x, y, q * 7 + r)
    const fl = S.flow[L.key(q, r)]; if (fl != null) { c.fillStyle = '#d0203c66'; hexPath(c, x, y, R * 0.95); c.fill(); c.strokeStyle = '#ff9aa8'; c.lineWidth = 3; c.lineCap = 'round'; const a = fl * Math.PI / 3; for (let i = 0; i < 2; i++) { const z = ((now * 0.9 + i / 2) % 1 - 0.5) * R * 1.3, u = x + Math.cos(a) * z, v = y + Math.sin(a) * z; c.globalAlpha = born * (1 - Math.abs(z) / R / 0.75); c.beginPath(); c.moveTo(u + Math.cos(a + 2.4) * 7, v + Math.sin(a + 2.4) * 7); c.lineTo(u, v); c.lineTo(u + Math.cos(a - 2.4) * 7, v + Math.sin(a - 2.4) * 7); c.stroke() } c.globalAlpha = born }
    if (S.stitch.includes(L.key(q, r))) gash(c, x, y, S.thread.includes(L.key(q, r)))
    if (S.webs.includes(L.key(q, r))) web(c, x, y, 0.7) } c.globalAlpha = 1
  for (const x of S.exits) { const [a, b] = P(x.q, x.r), k = ROOMS[x.k]; const q = c.createRadialGradient(a, b, 2, a, b, R * 1.7); q.addColorStop(0, k.color); q.addColorStop(1, k.color + '00'); c.globalAlpha = 0.6 + 0.3 * Math.sin(now * 4); c.fillStyle = q; c.fillRect(a - R * 2, b - R * 2, R * 4, R * 4); c.globalAlpha = 1; c.fillStyle = '#0008'; c.beginPath(); c.ellipse(a, b, R * 0.6, R * 0.5, 0, 0, TAU); c.fill(); const up = -R * 1.45, u = clamp(a, 62, V.w - 62); c.font = '500 11px system-ui'; const wd = Math.max(c.measureText(k.pay || '').width, 60) + 14; c.fillStyle = '#0009'; c.beginPath(); c.roundRect(u - wd / 2, b + up - 10, wd, k.pay ? 33 : 20, 8); c.fill(); txt(c, k.name, u, b + up, 14, k.color); if (k.pay) txt(c, k.pay, u, b + up + 14, 11, '#ffffffd0', 500) }
  const hx = P(A.me.q, A.me.r), hy = P(m.q, m.r), hero = [hx[0] + (hy[0] - hx[0]) * e, hx[1] + (hy[1] - hx[1]) * e]
  if (pk) { const q = pk.ev.find((o) => o.t === 'pull'); if (q) { for (const k of q.cells) { const [x, y] = P(...L.cellOf(k)); c.fillStyle = `rgba(255,95,115,${0.4 + 0.15 * Math.sin(now * 8)})`; hexPath(c, x, y, R * 0.92); c.fill() } thread(c, q.line.map((k) => P(...L.cellOf(k))), '#ff8a9a', 1) } }
  for (const f of S.foes) if (f.black) thread(c, f.black.map((k) => P(...L.cellOf(k))), '#6a4cff', 1, true)
  const pts = S.thread.map((k) => P(...L.cellOf(k))); if (pts.length > 1) { pts[pts.length - 1] = hero; thread(c, pts, '#ff4f68', 1) }
  pulls = pulls.filter((o) => now - o.at < 0.5); for (const o of pulls) { const q = (now - o.at) / 0.5, z = ease.outCubic(q), cs = o.cells.map((k) => P(...L.cellOf(k))), mx = cs.reduce((n, p) => n + p[0], 0) / cs.length, my = cs.reduce((n, p) => n + p[1], 0) / cs.length; c.globalAlpha = 1 - q; c.fillStyle = '#ff5f73'; for (const [x, y] of cs) { hexPath(c, x, y, R * (0.95 - z * 0.5)); c.fill() } thread(c, o.line.map((k) => { const [x, y] = P(...L.cellOf(k)); return [x + (mx - x) * z, y + (my - y) * z] }), '#fff', 1 - q); c.globalAlpha = 1 }
  if (!anim) marks(c, S, 1)
  if (pk) marks(c, pk.s, 0, true)
  if (!anim && !busyUI) { // where a step or an art can go
    const w = WEAPONS[m.w[m.i]]; c.lineWidth = 2; for (const [q, r] of L.CELLS) { const x = actionAt(q, r); if (!x || x.a === 'wait') continue; const [a, b] = P(q, r); c.strokeStyle = aim ? '#ffd76a' : w.color; c.globalAlpha = aim ? 0.9 : 0.5; hexPath(c, a, b, R * 0.8); c.stroke() } c.globalAlpha = 1; if (!aim) for (const [q, r] of tips) { const [a, b] = P(q, r); c.strokeStyle = '#ff5f73'; c.lineWidth = 4; hexPath(c, a, b, R * (0.72 + 0.08 * Math.sin(now * 6))); c.stroke(); txt(c, '➰', a, b, R * 0.7, '#fff') } }
  for (const s of [...S.foes, ...A.foes.filter((f) => !S.foes.some((o) => o.id === f.id) && t < 0.6)]) {
    const f = s, p = A.foes.find((o) => o.id === f.id) || f, [x0, y0] = P(p.q, p.r), [x1, y1] = P(f.q, f.r)
    if (f.body) f.body.forEach((b, i) => { const o = p.body?.[i] || b, [u, v] = P(...o), [u2, v2] = P(...b), X = u + (u2 - u) * e, Y = v + (v2 - v) * e; c.fillStyle = '#0005'; c.beginPath(); c.ellipse(X, Y + R * 0.4, R * 0.7, R * 0.3, 0, 0, TAU); c.fill(); const z = R * (0.78 - i * 0.05 + Math.sin(now * 4 + i) * 0.03); blob(c, X, Y - 3, z, FCOL.worm) })
    foe(c, x0 + (x1 - x0) * e, y0 + (y1 - y0) * e - Math.sin(Math.PI * t) * (x0 !== x1 || y0 !== y1 ? 7 : 0), f)
  }
  { const [x0, y0] = P(A.me.q, A.me.r), [x1, y1] = P(m.q, m.r), x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e - Math.sin(Math.PI * t) * (x0 !== x1 || y0 !== y1 ? 8 : 0); if (m.hp > 0 || Math.sin(now * 30) > 0) { c.strokeStyle = '#fff0dc'; c.globalAlpha = 0.5; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y1 + R * 0.35, R * 0.55, R * 0.25, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; needle(c, x, y - 4, R * 0.95, 0, WEAPONS[m.w[m.i]]); if (m.webbed) web(c, x, y, 1); if (m.callus) { c.strokeStyle = '#ffd76a88'; c.beginPath(); c.arc(x, y - 3, R * 0.8, 0, TAU); c.stroke() } } }
  for (const s of swings) swing(c, s); for (const a of arrows) { const q = (now - a.at) / 0.16, [x, y] = P(a.q, a.r), [u, v] = P(a.q2, a.r2); if (q < 1) { c.strokeStyle = WEAPONS.bow.color; c.globalAlpha = 1 - q; c.lineWidth = 4; c.beginPath(); c.moveTo(x + (u - x) * q * 0.6, y + (v - y) * q * 0.6); c.lineTo(u, v); c.stroke(); c.globalAlpha = 1 } }
  if (pk) preview(c, pk)
  parts.draw(c); c.restore()
  if (now - flash < 0.25) { c.fillStyle = `rgba(255,40,60,${0.35 * (1 - (now - flash) * 4)})`; c.fillRect(0, 0, V.w, V.h) }
  hud(c, Z)
}
function marks(c, s, solid, next) { for (const k of s.marks) { const f = s.foes.find((o) => o.id === k.f); if (!f || f.stun) continue; const [x, y] = P(k.q, k.r), col = k.web ? '235,240,255' : '255,60,60'; if (next) { c.strokeStyle = `rgba(${col},.95)`; c.setLineDash([4, 4]); c.lineWidth = 2.5; hexPath(c, x, y, R * 0.62); c.stroke(); c.setLineDash([]) } else { c.fillStyle = `rgba(${col},${0.42 + 0.13 * Math.sin(now * 7)})`; hexPath(c, x, y, R * 0.9); c.fill(); c.strokeStyle = `rgba(${col},.9)`; c.lineWidth = 2; c.stroke() } } }
function preview(c, pk) {
  const s = pk.s, m = s.me, [mx, my] = P(m.q, m.r); c.strokeStyle = pk.lost > 0 ? '#ff4a60' : '#fff'; c.lineWidth = 3; hexPath(c, mx, my, R * 0.9); c.stroke()
  for (const f of s.foes) { const o = S.foes.find((q) => q.id === f.id); if (!o) { txt(c, '+', ...P(f.q, f.r), 22, '#ffd2a8'); continue } if (o.q !== f.q || o.r !== f.r) { const [x, y] = P(o.q, o.r), [u, v] = P(f.q, f.r), a = Math.atan2(v - y, u - x); c.strokeStyle = '#fff9'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, y); c.lineTo(u, v); c.moveTo(u - Math.cos(a - 0.5) * 9, v - Math.sin(a - 0.5) * 9); c.lineTo(u, v); c.lineTo(u - Math.cos(a + 0.5) * 9, v - Math.sin(a + 0.5) * 9); c.stroke() } if (f.stun && !o.stun) txt(c, '✶', ...P(f.q, f.r - 0.6), 18, '#ffe66b') }
  for (const e of pk.ev) { if (e.q == null) continue; const [x, y] = P(e.q, e.r); if (e.t === 'die') { c.fillStyle = '#1a0b12cc'; c.beginPath(); c.arc(x, y, R * 0.5, 0, TAU); c.fill(); txt(c, '✕', x, y + 1, R * 0.8, '#fff', 900) } else if (e.t === 'hit' && !pk.ev.some((o) => o.t === 'die' && o.q === e.q && o.r === e.r)) txt(c, '−' + e.n, x + R * 0.5, y - R * 0.6, 17, '#ffd76a', 900); else if (e.t === 'block') txt(c, 'armour', x, y - R * 0.8, 12, '#cfe0ff') }
  if (pk.lost > 0) txt(c, `♥ −${pk.lost}`, mx, my - R * 1.15, 19, '#ff6a80', 900)
}
function thread(c, p, col, a, dark) {
  if (p.length < 2) return; const path = () => { c.beginPath(); c.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) c.arcTo(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], R * 0.45); c.lineTo(...p[p.length - 1]) }
  c.save(); c.lineCap = c.lineJoin = 'round'; c.globalAlpha = 0.3 * a; c.strokeStyle = col; c.lineWidth = R * 0.42; path(); c.stroke(); c.globalAlpha = a; c.strokeStyle = dark ? '#0c0620' : '#5a0f1c'; c.lineWidth = 6; path(); c.stroke(); c.strokeStyle = col; c.lineWidth = 3.5; path(); c.stroke(); c.strokeStyle = dark ? '#b7a3ff' : '#ffc4cc'; c.lineWidth = 1.2; c.setLineDash([4, 5]); c.lineDashOffset = -now * 12; path(); c.stroke(); c.restore()
  c.fillStyle = col; c.beginPath(); c.arc(...p[0], 4, 0, TAU); c.fill()
}
function mouth(c, x, y, n) { c.fillStyle = '#080306'; hexPath(c, x, y, R * 0.9); c.fill(); c.fillStyle = '#f6e6d2'; for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + n, k = R * (0.5 + 0.05 * Math.sin(now * 2 + n)); c.beginPath(); c.moveTo(x + Math.cos(a - 0.16) * R * 0.78, y + Math.sin(a - 0.16) * R * 0.78); c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); c.lineTo(x + Math.cos(a + 0.16) * R * 0.78, y + Math.sin(a + 0.16) * R * 0.78); c.fill() } }
function gash(c, x, y, on) { c.strokeStyle = on ? '#fff' : '#ff5f73'; c.globalAlpha = on ? 1 : 0.7 + 0.3 * Math.sin(now * 5); c.lineWidth = 3; hexPath(c, x, y, R * 0.78); c.stroke(); c.globalAlpha = 1; c.fillStyle = '#4a0614'; c.beginPath(); c.ellipse(x, y, R * 0.55, R * (on ? 0.07 : 0.24), 0, 0, TAU); c.fill(); c.strokeStyle = on ? '#ffd0d6' : '#ff8a9a'; c.lineWidth = 2; for (const k of [-0.3, 0, 0.3]) { c.beginPath(); c.moveTo(x + k * R, y - R * 0.3); c.lineTo(x + k * R, y + R * 0.3); c.stroke() } }
function web(c, x, y, a) { c.strokeStyle = `rgba(240,245,255,${a * 0.7})`; c.lineWidth = 1.2; for (let i = 0; i < 6; i++) { const k = i * TAU / 6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(k) * R * 0.8, y + Math.sin(k) * R * 0.8); c.stroke() } for (const z of [0.35, 0.65]) { hexPath(c, x, y, R * z); c.stroke() } }
function blob(c, x, y, z, col) { const g = c.createRadialGradient(x - z * 0.3, y - z * 0.4, z * 0.1, x, y, z); g.addColorStop(0, '#fff'); g.addColorStop(0.25, col); g.addColorStop(1, col + '99'); c.fillStyle = '#1a0b12'; c.beginPath(); c.arc(x, y, z + 1.5, 0, TAU); c.fill(); c.fillStyle = g; c.beginPath(); c.arc(x, y, z, 0, TAU); c.fill() }
function eyes(c, x, y, z, f, n = 2, col = '#1a0b12') { const a = f.face * Math.PI / 3; for (let i = 0; i < n; i++) { const s = n === 1 ? 0 : i * 2 - 1, ex = x + s * z * 0.33 + Math.cos(a) * z * 0.22, ey = y - z * 0.12 + Math.sin(a) * z * 0.2; c.fillStyle = f.aim ? '#d8002a' : col; c.beginPath(); c.ellipse(ex, ey, z * 0.13, z * (f.stun ? 0.04 : 0.2), 0, 0, TAU); c.fill() } }
function foe(c, x, y, f) {
  const z = R * 0.6, k = Math.sin(now * 5 + f.id) * 0.04, col = FCOL[f.k]; if (f.aim) x += Math.sin(now * 40) * 1.3
  c.fillStyle = '#0005'; c.beginPath(); c.ellipse(x, y + R * 0.45, z, z * 0.35, 0, 0, TAU); c.fill(); y -= 3; const lw = 1.5; c.lineWidth = lw; c.strokeStyle = '#1a0b12'
  if (f.k === 'grub') { for (let i = 2; i >= 0; i--) blob(c, x - Math.cos(f.face * Math.PI / 3) * i * z * 0.4, y - Math.sin(f.face * Math.PI / 3) * i * z * 0.3 + (i % 2) * k * 40, z * (0.8 - i * 0.12), col); eyes(c, x, y, z * 0.8, f) }
  else if (f.k === 'thorn') { c.fillStyle = col; for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.5; c.beginPath(); c.moveTo(x + Math.cos(a - 0.35) * z * 0.6, y + Math.sin(a - 0.35) * z * 0.6); c.lineTo(x + Math.cos(a) * z * 1.35, y + Math.sin(a) * z * 1.35); c.lineTo(x + Math.cos(a + 0.35) * z * 0.6, y + Math.sin(a + 0.35) * z * 0.6); c.fill() } blob(c, x, y, z * 0.75, col); eyes(c, x, y, z * 0.75, f, 1) }
  else if (f.k === 'eel') { c.strokeStyle = col; c.lineCap = 'round'; const a = f.face * Math.PI / 3; for (let i = 6; i >= 0; i--) { c.fillStyle = i % 2 ? col : '#bfeaff'; c.beginPath(); c.arc(x - Math.cos(a) * i * z * 0.28 + Math.sin(a) * Math.sin(now * 7 + i) * z * 0.22, y - Math.sin(a) * i * z * 0.28 - Math.cos(a) * Math.sin(now * 7 + i) * z * 0.22, z * (0.62 - i * 0.07), 0, TAU); c.fill() } eyes(c, x, y, z * 0.7, f) }
  else if (f.k === 'urchin') { const L2 = f.up ? 1.6 : 0.95; c.strokeStyle = f.up ? '#fff' : col; c.lineWidth = f.up ? 3 : 2; for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + k; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * z * L2, y + Math.sin(a) * z * L2); c.stroke() } blob(c, x, y, z * 0.78, col); eyes(c, x, y, z * 0.78, f) }
  else if (f.k === 'nest') { c.fillStyle = '#7a4522'; hexPath(c, x, y + 3, z * 1.25); c.fill(); for (const [a, b] of [[-0.5, 0], [0.5, 0.05], [0, -0.45], [0, 0.45]]) blob(c, x + a * z, y + b * z, z * (0.42 + k * 0.8), col); txt(c, 3 - (f.n % 3), x, y, z * 0.7, '#1a0b12') }
  else if (f.k === 'shell') { blob(c, x, y, z * 0.85, col); eyes(c, x, y, z * 0.85, f); if (!f.stun) { c.strokeStyle = '#e8f2ff'; c.lineWidth = 5; c.lineCap = 'round'; const a = f.face * Math.PI / 3; c.beginPath(); c.arc(x, y, z * 1.12, a - 1.5, a + 1.5); c.stroke() } }
  else if (f.k === 'blinker') { c.globalAlpha = 0.65 + 0.35 * Math.sin(now * 6 + f.id); c.fillStyle = col; c.beginPath(); c.moveTo(x, y - z * 1.2); c.quadraticCurveTo(x + z, y - z * 0.2, x + z * 0.6, y + z * 0.8); c.lineTo(x, y + z * 0.45); c.lineTo(x - z * 0.6, y + z * 0.8); c.quadraticCurveTo(x - z, y - z * 0.2, x, y - z * 1.2); c.fill(); c.globalAlpha = 1; eyes(c, x, y, z, f, 1) }
  else if (f.k === 'weaver') { c.strokeStyle = col; c.lineWidth = 2; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = (i - 1.5) * 0.45; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + s * z * 0.9, y + a * z - z * 0.5, x + s * z * 1.3, y + a * z * 1.6 + z * 0.3); c.stroke() } blob(c, x, y, z * 0.62, col); eyes(c, x, y, z * 0.62, f) }
  else if (f.k === 'worm') { blob(c, x, y, R * 0.88, f.stun ? '#c9b0a8' : '#e2604f'); const a = f.face * Math.PI / 3; c.fillStyle = '#2a0a10'; c.beginPath(); c.arc(x + Math.cos(a) * 4, y + Math.sin(a) * 4, R * (f.aim ? 0.58 : 0.42), 0, TAU); c.fill(); c.fillStyle = '#fff4e0'; for (let i = 0; i < 9; i++) { const b = i * TAU / 9 + now; c.beginPath(); c.arc(x + Math.cos(a) * 4 + Math.cos(b) * R * 0.4, y + Math.sin(a) * 4 + Math.sin(b) * R * 0.4, 2.4, 0, TAU); c.fill() } }
  else if (f.k === 'bloat') { blob(c, x, y, z * (f.aim ? 1.35 + 0.08 * Math.sin(now * 25) : 1.05 + k), f.aim ? '#ff9a5a' : col); eyes(c, x, y, z * 0.8, f) }
  else if (f.k === 'snip') { const o = 0.25 + 0.3 * Math.abs(Math.sin(now * 6 + f.id)), a = f.face * Math.PI / 3; c.lineCap = 'round'; for (const q of [1, -1]) { c.strokeStyle = col; c.lineWidth = 5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a + q * o) * z * 1.3, y + Math.sin(a + q * o) * z * 1.3); c.stroke(); c.strokeStyle = '#ff7a6a'; c.lineWidth = 3; c.beginPath(); c.arc(x - Math.cos(a + q * 0.6) * z * 0.7, y - Math.sin(a + q * 0.6) * z * 0.7, z * 0.34, 0, TAU); c.stroke() } c.fillStyle = '#1a0b12'; c.beginPath(); c.arc(x, y, 2.5, 0, TAU); c.fill() }
  else if (f.k === 'tongue') { blob(c, x, y, z, col); const a = f.face * Math.PI / 3; c.fillStyle = '#4a0614'; c.beginPath(); c.arc(x + Math.cos(a) * z * 0.35, y + Math.sin(a) * z * 0.35, z * 0.5, 0, TAU); c.fill(); c.strokeStyle = '#ff4f7a'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + Math.cos(a) * z * 0.3, y + Math.sin(a) * z * 0.3); c.lineTo(x + Math.cos(a) * z * (f.aim ? 1.7 : 1), y + Math.sin(a) * z * (f.aim ? 1.7 : 1) + Math.sin(now * 9) * 2); c.stroke() }
  else if (f.k === 'cyst') { c.fillStyle = '#4b3424'; hexPath(c, x, y, z * 1.25); c.fill(); blob(c, x, y, z * (0.98 + k), col); c.strokeStyle = '#4b3424'; c.lineWidth = 2; for (const q of [-0.4, 0.1, 0.55]) { c.beginPath(); c.arc(x, y + q * z, z * 0.6, 0.3, Math.PI - 0.3); c.stroke() } txt(c, f.aim ? '!' : 4 - (f.n % 4), x, y - z * 0.25, z * 0.75, '#1a0b12', 900) }
  else if (f.k === 'sac') { c.fillStyle = '#ffc24a40'; c.beginPath(); c.arc(x, y, z * (1.2 + k * 2), 0, TAU); c.fill(); blob(c, x, y, z * 0.75, col); c.strokeStyle = '#b8542a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - z * 0.4, y); c.quadraticCurveTo(x, y + z * 0.4, x + z * 0.45, y - z * 0.1); c.stroke() }
  else if (f.k === 'mote') { const g = c.createRadialGradient(x, y, 1, x, y, R * 1.3); g.addColorStop(0, '#fffbe0cc'); g.addColorStop(1, '#fffbe000'); c.fillStyle = g; c.fillRect(x - R * 1.3, y - R * 1.3, R * 2.6, R * 2.6); for (let i = 0; i < 5; i++) { const a = now * 3 + i * TAU / 5; c.fillStyle = '#fff2a8'; c.beginPath(); c.arc(x + Math.cos(a) * z, y + Math.sin(a * 1.3) * z * 0.6, 2.5, 0, TAU); c.fill() } blob(c, x, y, z * 0.55, '#fff2a8'); eyes(c, x, y, z * 0.55, f) }
  else if (f.k === 'rival') needle(c, x, y - 2, R * 1.05, Math.sin(now * 1.7) * 0.15 + (f.aim ? 0.4 : 0), { icon: '', color: '#b7a3ff' }, false, true)
  else { blob(c, x, y, R * 0.98, col); const a = Math.atan2(S.me.r * 1.5, S.me.q * 1.732 + S.me.r * 0.866), q = R * 0.3, u = x + Math.cos(a) * q, v = y + Math.sin(a) * q; c.fillStyle = '#8a5cff'; c.beginPath(); c.arc(u, v, R * 0.5, 0, TAU); c.fill(); c.fillStyle = '#120822'; c.beginPath(); c.ellipse(u, v, R * 0.16, R * 0.4, 0, 0, TAU); c.fill() }
  if (f.fierce) { c.strokeStyle = '#ff4a30'; c.lineWidth = 2.5; for (let i = 0; i < 3; i++) { const a = now * 4 + i * TAU / 3; c.beginPath(); c.arc(x, y, R * 0.86, a, a + 1.1); c.stroke() } }
  if (f.by && S.me.w.length > 1 && f.by !== S.me.w[S.me.i] && f.k !== 'sac') txt(c, '✕', x - R * 0.62, y - R * 0.55, 15, '#ffd76a', 900)
  if (f.max > 1) { const w = Math.min(7, R * 1.7 / f.max); for (let i = 0; i < f.max; i++) { c.fillStyle = i < f.hp ? '#fff0dc' : '#ffffff30'; c.fillRect(x + (i - f.max / 2) * w + 0.5, y + R * 0.72, w - 1.5, 4) } }
  if (f.stun) txt(c, '✶✶', x, y - R * 0.95, 13, '#ffe66b'); if (f.venom) txt(c, '☠', x + R * 0.6, y - R * 0.5, 13, '#c9f08a')
}
// The hero: a needle with a thread for hair and whatever it is holding.
function needle(c, x, y, z, tilt, w, big, dark) {
  c.save(); c.translate(x, y); c.rotate(tilt + Math.sin(now * 2.4) * 0.04); c.strokeStyle = dark ? '#6a4cff' : '#ff6b7e'; c.lineWidth = Math.max(2, z * 0.08); c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -z * 0.72); c.bezierCurveTo(-z * 0.5, -z * 0.9 + Math.sin(now * 3) * z * 0.1, -z * 0.7, -z * 0.2, -z * (0.95 + Math.sin(now * 2) * 0.1), -z * 0.35); c.stroke()
  const g = c.createLinearGradient(-z * 0.2, 0, z * 0.2, 0); g.addColorStop(0, dark ? '#6b6480' : '#fff'); g.addColorStop(1, dark ? '#1c1630' : '#a9b4c9'); c.fillStyle = g; c.strokeStyle = '#1a0b12'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, z * 0.95); c.quadraticCurveTo(-z * 0.3, z * 0.1, -z * 0.24, -z * 0.55); c.arc(0, -z * 0.55, z * 0.24, Math.PI, 0); c.quadraticCurveTo(z * 0.3, z * 0.1, 0, z * 0.95); c.fill(); c.stroke(); c.fillStyle = '#1a0b12'; c.beginPath(); c.ellipse(0, -z * 0.5, z * 0.13, z * 0.17, 0, 0, TAU); c.fill(); c.fillStyle = dark ? '#c9a3ff' : '#fff'; c.beginPath(); c.arc(z * 0.03, -z * 0.53, z * 0.05, 0, TAU); c.fill()
  txt(c, w.icon, z * 0.55, z * 0.08, z * (big ? 0.7 : 0.85), w.color, 900); c.restore()
}
function swing(c, s) {
  const q = (now - s.at) / 0.24; if (q > 1) return; const [x, y] = P(s.q, s.r), [ax, ay] = P(s.aq, s.ar), a = s.d * Math.PI / 3, col = WEAPONS[s.w].color; c.save(); c.globalAlpha = 1 - q; c.strokeStyle = col; c.fillStyle = col; c.lineCap = 'round'; const D = R * 1.732
  const jab = (px, py, an, len) => { c.lineWidth = 7 * (1 - q); c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(an) * len * Math.min(1, q * 3), py + Math.sin(an) * len * Math.min(1, q * 3)); c.stroke() }
  if (s.w === 'spear') jab(x, y, a, D * (S.grafts.includes('reach') ? 3.3 : 2.3)); if (s.w === 'twin') { jab(x, y, a, D * 1.2); jab(ax, ay, a + Math.PI, D * 1.2) } if (s.w === 'hook') jab(ax, ay, a + Math.PI, D * 2.5)
  if (s.w === 'scythe') { c.lineWidth = 8 * (1 - q); c.beginPath(); c.arc(x, y, D * 0.95, a - 1.3, a - 1.3 + 2.6 * Math.min(1, q * 2)); c.stroke() } if (s.w === 'hammer') { c.lineWidth = 10 * (1 - q); c.beginPath(); c.arc(x + Math.cos(a) * D, y + Math.sin(a) * D, R * (0.3 + q), 0, TAU); c.stroke() }
  if (s.w === 'fangs') for (const k of [1, -1]) { const b = a + k * Math.PI / 3, u = ax + Math.cos(b) * D, v = ay + Math.sin(b) * D; c.lineWidth = 5 * (1 - q); c.beginPath(); c.moveTo(u - 10, v - 12 * q); c.lineTo(u, v + 8); c.lineTo(u + 10, v - 12 * q); c.stroke() } c.restore()
}
function hud(c, Z) {
  const m = S.me; txt(c, S.lesson ? `Lesson ${S.lesson} of ${L.LESSONS.length}` : `${Z.name} · ${S.depth}${S.depth <= 15 ? ' / 15' : ''}`, V.w / 2, 26, 15, '#fff0dc'); let s = ''; for (let i = 0; i < m.max; i++) txt(c, '♥', V.w / 2 + (i - (m.max - 1) / 2) * 21, 52, 19, i < m.hp ? '#ff6a80' : '#ffffff25')
  const t = hold?.pk ? sum(hold.pk) : warn ? 'That costs you health. Tap again if you mean it.' : info && now - info.t < info.d ? info.s : ''
  if (t) { c.font = '500 14px system-ui'; const L2 = []; let l = ''; for (const w of t.split(' ')) { if (c.measureText(l + w).width > V.w - 36) { L2.push(l); l = '' } l += w + ' ' } L2.push(l); const y = Math.min(V.h - 100, oy + R * 7 + 26); L2.forEach((q, i) => txt(c, q.trim(), V.w / 2, y + i * 19, 14, warn || hold?.pk?.lost > 0 ? '#ff9aa6' : '#f1d9d3', 500)) }
  const job = S.cleared ? '' : S.room === 'suture' ? `${S.stitch.filter((k) => S.thread.includes(k)).length} of ${S.stitch.length} marks on your thread` : S.room === 'chase' ? `slips away in ${18 - S.turn}` : ''
  if (job) txt(c, job, V.w / 2, 76, 13, ROOMS[S.room].color)
  if (m.blur) txt(c, `${m.blur} free ${m.blur === 1 ? 'step' : 'steps'}`, V.w / 2, 93, 13, WEAPONS.twin.color)
}
function sum(pk) { const k = pk.ev.filter((e) => e.t === 'die' && e.k !== 'sac').length, h = pk.ev.filter((e) => e.t === 'hit').length, out = pk.ev.find((e) => e.t === 'exit'); if (out) return `On to: ${ROOMS[out.k].name}`; const b = []; if (pk.ev.some((e) => e.t === 'sutured')) b.push('the wound closes'); if (pk.ev.some((e) => e.t === 'pull')) b.push('pulls tight'); if (k) b.push(`${k} ${k === 1 ? 'kill' : 'kills'}`); else if (h) b.push(`${h} ${h === 1 ? 'hit' : 'hits'}`); b.push(pk.lost > 0 ? `you lose ${pk.lost} health` : 'you are safe'); if (pk.s.marks.some((q) => q.q === pk.s.me.q && q.r === pk.s.me.r)) b.push('targeted next'); return b.join(' · ') }

function update(dt) {
  parts.update(dt); shake.update(dt); if (frozen > 0) { frozen -= dt; return } now += dt
  if (anim) { const q = now - anim.t; if (!anim.fx && q > anim.dur * 0.6) { anim.fx = true; fx(anim.ev, false) } const late = anim.ev.some((e) => ['blow', 'wound', 'blink', 'charge', 'pull'].includes(e.t)) ? 0.11 : 0.02; if (!anim.blow && q > anim.dur + late * 0.6) { anim.blow = true; fx(anim.ev, true) } if (q > anim.dur + late) settle() }
  swings = swings.filter((s) => now - s.at < 0.3); arrows = arrows.filter((s) => now - s.at < 0.3)
}
loop(update, draw)

// ---------- input ----------
const cv = $('#c')
function track(x, y) { const [q, r] = unP(x, y); if (hold.q === q && hold.r === r) return; hold.q = q; hold.r = r; hold.x = actionAt(q, r); hold.pk = hold.x ? peek(hold.x) : null; hold.t = now }
cv.addEventListener('pointerdown', (e) => { if (!S || anim || busyUI || S.me.hp <= 0) return; const [q, r] = unP(e.clientX, e.clientY), f = L.foeAt(S, q, r); if (f && !aim) say(`${FOES[f.k].name}: ${FOES[f.k].text}`, 5); hold = { id: e.pointerId }; track(e.clientX, e.clientY); hold.t0 = performance.now() })
cv.addEventListener('pointermove', (e) => { if (hold && hold.id === e.pointerId) track(e.clientX, e.clientY) })
cv.addEventListener('pointerup', (e) => { if (!hold || hold.id !== e.pointerId) return; const h = hold; hold = null; if (!h.x) { if (aim && !L.foeAt(S, h.q, h.r)) { aim = false; bar() } warn = null; return } const id = JSON.stringify(h.x) + S.turn; if (h.pk.lost > 0 && performance.now() - h.t0 < 350 && warn !== id) { warn = id; sfx.click(); return } perform(h.x) })
cv.addEventListener('pointercancel', () => { hold = null })

// ---------- title ----------
function title() { S = null; hide(); busyUI = true; $('#bar').hidden = true; const b = save.get('best', 0), run = save.get('run2', null); $('#best').textContent = b ? `Deepest ${b} · giant woken ${save.get('wins', 0)}× · ${save.get('pairs', []).length}/21 weapon pairs · ${save.get('ends', []).length}/4 endings · ${save.get('mem', []).length}/6 memories` : ''; $('#resume').hidden = !run; if (run) $('#resume').textContent = `Continue · depth ${run.S.depth}`; $('#title').hidden = false }
function choose() {
  hide(); busyUI = true; const h = $('#arms-list'), won = save.get('pairs', []); let sel = [...arms]; const go = $('#arms-go')
  const render = () => { h.innerHTML = ''; for (const w in WEAPONS) { const b = document.createElement('button'); b.style.setProperty('--c', WEAPONS[w].color); b.className = sel.includes(w) ? 'on' : ''; b.innerHTML = `<b>${WEAPONS[w].icon} ${WEAPONS[w].name}</b>${WEAPONS[w].step}`; b.onclick = () => { sel = sel.includes(w) ? sel.filter((x) => x !== w) : [...sel, w].slice(-2); sfx.click(); render() }; h.appendChild(b) } go.disabled = sel.length !== 2; go.textContent = sel.length === 2 ? (won.includes([...sel].sort().join('+')) ? 'Go in (already mastered)' : 'Go in') : 'Pick two' }
  const nb = $('#night'), top = save.get('night', 0); night = Math.min(night || top, top); const nr = () => { nb.hidden = !top; nb.textContent = night ? `Nightmare ${night} of ${top}` : 'Nightmare off'; $('#rules').innerHTML = L.NIGHTS.slice(0, night).reverse().join('<br>') }; nb.onclick = () => { night = (night + 1) % (top + 1); sfx.click(); nr() }; nr()
  go.onclick = () => { arms = sel; save.set('arms', arms); start() }; render(); $('#arms').hidden = false
}
const teach = () => { hide(); daily = false; S = L.lesson(0); arrive() }
$('#play').onclick = () => (save.get('taught2', false) ? choose() : teach())
$('#lessons').onclick = teach
$('#daily').onclick = () => start(dailySeed(41) >>> 0 || 1)
$('#resume').onclick = () => { const r = save.get('run2', null); hide(); S = r.S; daily = r.daily; inTile = now; bar(); if (S.cleared && !S.taken) cleared2() }
const cleared2 = () => (S.room === 'armory' ? armory() : cleared())
$('#how').onclick = () => { $('#help').hidden = false; $('#help-close').onclick = () => { $('#help').hidden = true } }
$('#again').onclick = () => choose(); $('#to-title').onclick = title
$('#mute').onclick = (e) => { e.currentTarget.textContent = sfx.toggle() ? '🔇' : '🔊' }
$('#mute').textContent = sfx.muted ? '🔇' : '🔊'
title()
window.__lunge = { get S() { return S }, set S(v) { S = v; bar() }, L, P, perform, start, arrive, teach, memory, cleared, bar, get busy() { return !!anim || busyUI } }
