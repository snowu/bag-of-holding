import { $, fullCanvas, every, trouble, dailySeed, store, Particles, sfx, tone, buzz, offline, installButton, clamp, ease } from '../shared/core.js'
import * as L from './sim.js'
import { MEMORIES, RIVAL, ENDINGS, endingOf, strangerFor } from './story.js'
import { makeGfx, hex, LOOK, LH, XY } from './gfx.js'
import { makeFlat } from './flat.js'
import { landscape, heightAt, spotOf, EXTRAS } from './giant.js'

offline('../')
installButton($('#install'))
const save = store('lunge-deep'), TAU = Math.PI * 2, { DIR, WEAPONS, FOES, GRAFTS, ROOMS, ORGANS } = L
const FCOL = { grub: '#ffd2a8', thorn: '#8fe07a', eel: '#5cc4ff', urchin: '#c07bff', nest: '#e09a5c', shell: '#8fa6c9', blinker: '#ff7ade', weaver: '#e9ecff', worm: '#e8705c', eye: '#fff4e0', bloat: '#d2dc55', snip: '#cfd8e6', tongue: '#ff6a90', cyst: '#b58a6a', sac: '#ffb42e', mote: '#fff2a8', rival: '#8a6cff', flea: '#ff9a4a', scab: '#c05a4a', molar: '#f0e2c4' }
const COL = Object.fromEntries(Object.entries(FCOL).map(([k, v]) => [k, hex(v)])), RED = [1, 0.13, 0.12], GOLD = [1, 0.72, 0.25], PINK = [1, 0.2, 0.32], WHITE = [1, 1, 1]
const ACTS = ['Her long legs', 'Her chest', 'Her head']
const LINES = ['You go in between two heartbeats.', 'It is warm in here, and it smells of rain.', 'Something small has been living in the scratches.', 'The walls breathe out. You breathe in.', 'The tunnel was not made by you.', 'Bone, now. It hums.', 'Someone carved a name here once. It is not yours. It is close.', 'You can hear her dreaming: a sound like furniture moving upstairs.', 'She remembers every winter.', 'Two tunnels. They meet where you are standing.', 'No walls any more, only the idea of walls.', 'A field you played in as a child. She played there too.', 'She is dreaming about a needle.', 'She knows you are here. She is not angry. She is so tired.', 'The eye is open. It has been open the whole time.']
const CALM = ['spring', 'armory', 'memory', 'stranger']; ROOMS.stranger = { name: 'Stranger', color: '#ffc68a', pay: 'a bargain' }
const ICONS = { fight: '⚔', elite: '☠', suture: '✂', chase: '✦', memory: '❦', spring: '♥', armory: '⚒', stranger: '☺', boss: '◉' }

// ---------- the picture: 3D, or a drawn board if the phone will not have it ----------
let gfx = null, solid = null, flat = null, drops = 0; const LAND = landscape()
const swap = (g) => { gfx = g; g.land(LAND) }
const useFlat = (why) => { if (gfx?.flat) return; $('#f').hidden = false; $('#c').style.opacity = 0; swap(flat || (flat = makeFlat($('#f')))); if (why) trouble(null, why) }
const useSolid = () => { $('#f').hidden = true; $('#c').style.opacity = 1; swap(solid || (solid = makeGfx($('#c')))) }
if (save.get('flat', false)) useFlat(); else try { useSolid() } catch (e) { useFlat('No 3D on this phone, so here is the simple view.') }
$('#c').addEventListener('webglcontextlost', (e) => { e.preventDefault(); solid = null; drops++; useFlat('Your phone dropped the 3D picture. Carrying on in the simple view.') })
$('#c').addEventListener('webglcontextrestored', () => { if (drops < 3 && !save.get('flat', false)) try { useSolid() } catch { useFlat() } })
const V = fullCanvas($('#o')), ctx = V.ctx, parts = new Particles()

// ---------- state ----------
let night = 0, S = null, mode = 'title', now = 0, anim = null, aim = false, armed = null, hold = null, info = null, inTile = -9, warn = null, busyUI = true, arms = save.get('arms', ['spear', 'scythe']), daily = false, frozen = 0, tips = [], pulls = [], swings = [], gone = [], motes = [], flash = 0, hurtAt = -9, shake = 0, heroYaw = Math.PI, hv = new Float32Array(81), rope = [], black = [], sea = -1.2, after = null, queue = [], due = [], picked = -1, mapAt = 0, beatAt = 0
const hide = () => { for (const o of document.querySelectorAll('.overlay')) o.hidden = true; busyUI = false }
const wait = (ms, f) => due.push({ at: now + ms / 1000, f })
function show(title, text, list) { hide(); busyUI = true; $('#pick-title').textContent = title; $('#pick-text').textContent = text; const h = $('#pick-list'); h.innerHTML = ''; for (const o of list) { const b = document.createElement('button'); b.className = 'choice'; b.innerHTML = o.html; b.onclick = () => { sfx.click(); hide(); o.on(); keep(); bar() }; h.appendChild(b) } $('#pick').hidden = false }
const keep = () => { if (S && S.me.hp > 0 && !S.lesson && !S.over) save.set('run3', { S, daily }) }
const say = (s, d = 4) => { info = { s, t: now, d } }

// ---------- flow ----------
function start(seed) { hide(); daily = !!seed; S = L.newRun(seed || (Math.random() * 2 ** 31) | 0, daily ? dailyArms() : [...arms], daily ? 0 : night); save.del('run2'); toMap() }
const dailyArms = () => { const k = Object.keys(WEAPONS), d = dailySeed(41) >>> 0; const a = d % 7; return [k[a], k[(a + 1 + (d >>> 5) % 6) % 7]] }
function toMap() { hide(); mode = 'map'; mapAt = now; picked = -1; anim = null; armed = null; hold = null; aim = false; queue = []; due = []; info = null; bar(); keep(); if (!S.depth) say('She is asleep under the valley. Pick a way in, and run your thread up to her eye.', 12); else if (S.depth % 5 === 0) say(S.depth === 5 ? 'Up out of the legs. The next part breathes.' : 'Up past the throat. It is quieter here, and stranger.', 8) }
function go(lane) { if (mode !== 'map' || !L.ways(S).includes(lane)) return; sfx.dash(); L.travel(S, lane); arrive() }
function arrive() {
  mode = 'room'; hide(); inTile = now; anim = null; aim = false; armed = null; hold = null; warn = null; pulls = []; gone = []; swings = []; due = []; queue = []; rope = []; black = []; sea = -1.2; info = null; heroYaw = Math.PI; hv.set(S.h.length ? S.h : new Array(81).fill(0)); setTimeout(() => {}, 0)
  bar(); if (S.lesson) return say(L.LESSONS[S.lesson - 1].text, 999)
  say(LINES[(S.depth - 1) % 15], 5); save.set('best', Math.max(save.get('best', 0), S.depth)); keep()
  if (S.room === 'boss') { const f = S.foes[0]; say(`${FOES[f.k].name}. ${FOES[f.k].text}`, 9); sfx.power() }
  else if (L.pulsed(S) && !save.get('organ-' + S.organ, false) && !CALM.includes(S.room)) { save.set('organ-' + S.organ, true); say(`${ORGANS[S.organ].name}. ${ORGANS[S.organ].text}`, 11) }
  else { const f = S.foes.find((q) => !save.get('met-' + q.k, false)); if (f) { save.set('met-' + f.k, true); say(`${FOES[f.k].name}: ${FOES[f.k].text}`, 8) } }
  if (S.room === 'suture') say('A wound. Run your thread through all three marks at once and it closes. They will keep coming until it does.', 9)
  if (S.room === 'chase') say('One of her thoughts has got loose. Corner it within 18 turns for two grafts.', 8)
  if (CALM.includes(S.room)) visit(1100)
}
function visit(ms) { wait(ms, () => { if (S?.taken || mode !== 'room') return; ({ spring, armory, memory, stranger })[S.room]() }) }
// Whatever is still owed gets handed over one screen at a time, then it is back to the map.
function onward() { const f = queue.shift(); if (f) return f(); S.taken = true; keep(); toMap() }
const owe = (l) => { for (const w of l) queue.push({ graft: () => graft(3, 'Take a graft'), dark, weapon: () => armory(true) }[w]) }
function spring() { const n = L.springHeal(S); S.taken = true; const was = S.me.hp; S.me.hp = Math.min(S.me.max, S.me.hp + n); sfx.pickup(); show('A spring', 'Clear water, somehow. You drink, and rinse the red out of your thread.', [{ html: `<b>Go on</b>${n ? `+${S.me.hp - was} health` : 'It does nothing for you any more.'}`, on: onward }]) }
function armory(traded) {
  const pool = Object.keys(WEAPONS).filter((w) => !S.me.w.includes(w)), out = []; while (out.length < 3) out.push(pool.splice(Math.floor(L.roll(S) * pool.length), 1)[0])
  show(traded ? 'What you should be' : 'Other needles', traded ? 'He lays three out on the anvil.' : 'They got this far. Take one in place of a weapon you carry.', [...out.map((w) => ({ html: wHtml(w), on: () => show('Leave which behind?', '', S.me.w.map((o, i) => ({ html: wHtml(o), on: () => { S.me.w[i] = w; sfx.power(); onward() } }))) })), { html: '<b>Keep what you have</b>', on: onward }])
}
function stranger() {
  const e = strangerFor(S, Math.floor((S.depth - 1) / 5) % 3); if (!e) return spring()
  show(e.who, e.text, e.opts.map((o) => ({ html: `<b>${o.label}</b>${o.note}`, on: () => { S.met.push(e.id); S.taken = true; owe(L.deal(S, o.do)); sfx.pickup(); show(e.who, o.out, [{ html: '<b>Go on</b>', on: onward }]) } })))
}
// Mend it or tear it out: the choice the ending listens to.
function memory() {
  const z = Math.floor((S.depth - 1) / 5) % 3, pool = MEMORIES.filter((m) => m.zone === z && !S.seen.includes(m.id)); if (!pool.length) return spring()
  const m = pool[S.seed % pool.length]; mendOrTear(m, () => { S.seen.push(m.id); const k = save.get('mem', []); if (!k.includes(m.id)) save.set('mem', [...k, m.id]) })
}
function mendOrTear(m, then) {
  const d = L.darkOffers(S), done = (text) => { then?.(); S.taken = true; show(m.title, text, [{ html: '<b>Go on</b>', on: onward }]) }
  show(m.title, m.text, [
    { html: `<b style="color:#ff8a9a">Mend it</b>${S.me.hp > 1 ? 'Costs 1 health.' : 'You have none to spare, but it asks for none.'} Your thread grows 1 tile, and she sleeps easier.`, on: () => { L.mend(S); sfx.pickup(); done(m.mend) } },
    ...d.map((g) => ({ html: `<b style="color:#b7a3ff">Tear out ${g.name}</b>${g.text} She sleeps worse.`, on: () => { L.tear(S, g.id); sfx.power(); done(m.tear) } })),
    ...(d.length ? [] : [{ html: '<b style="color:#b7a3ff">Tear it out</b>There is nothing left in it for you.', on: () => { L.tear(S); done(m.tear) } }]),
    { html: '<b>Leave it as it is</b>', on: () => { then?.(); onward() } },
  ])
}
function dark() { const o = L.darkOffers(S); if (!o.length) return onward(); show('Something black', 'Strong, and not free.', o.map((g) => ({ html: `<b style="color:#b7a3ff">${g.name}</b>${g.text}`, on: () => { L.addGraft(S, g.id); sfx.power(); onward() } }))) }
const wHtml = (w) => `<b style="color:${WEAPONS[w].color}">${WEAPONS[w].icon} ${WEAPONS[w].name}</b>${WEAPONS[w].step}<br><small>${WEAPONS[w].art}: ${WEAPONS[w].artText}</small>`
function cleared() {
  keep(); if (S.taken) return toMap()
  if (S.lesson) { if (S.lesson < L.LESSONS.length) { S = L.lesson(S.lesson); return arrive() } save.set('taught3', true); S = null; return choose() }
  if (CALM.includes(S.room)) return visit(10)
  if (S.depth === L.DEPTHS) {
    S.over = true; const p = [...S.me.w].sort().join('+'), w = save.get('pairs', []); if (!w.includes(p)) save.set('pairs', [...w, p]); S.end = endingOf(S.mended, S.torn); const E = save.get('ends', []); if (!E.includes(S.end)) save.set('ends', [...E, S.end]); sfx.win(); mode = 'map'; mapAt = now; bar()
    return show(ENDINGS[S.end].name, ENDINGS[S.end].text, [{ html: '<b>Climb out</b>See the way you came.', on: () => over(true) }])
  }
  const heal = S.room === 'boss' ? L.bossHeal(S) : S.room === 'suture' ? 1 : 0; S.me.hp = Math.min(S.me.max, S.me.hp + heal)
  if (S.lost) { S.taken = true; return show('It got away', 'There is a warm place on the floor where it was.', [{ html: '<b>Go on</b>', on: onward }]) }
  if (S.room === 'boss') { S.taken = true; queue.push(() => graft(4, 'It lets you through', heal ? `+${heal} health. Take one graft with you.` : undefined)); return S.rival ? (S.rival = false, mendOrTear(RIVAL)) : onward() }
  if (S.room === 'chase') { queue.push(() => graft(3, 'You have it', 'And the second.')); return graft(3, 'You have it', 'Two grafts. This is the first.') }
  graft(S.room === 'elite' ? 4 : 3, S.room === 'suture' ? 'The wound closes' : 'The chamber stills', heal ? `+${heal} health. Take one graft with you.` : undefined)
}
function graft(n, title, text = 'Take one graft with you.') { const o = L.graftOffers(S, n); if (!o.length) return onward(); show(title, text, o.map((g) => ({ html: `<b${g.th ? ' style="color:#ff8a9a"' : ''}>${g.name}</b>${g.text}`, on: () => { L.addGraft(S, g.id); sfx.power(); onward() } }))) }
function over(win) {
  save.del('run3'); S.over = true; mode = 'map'; mapAt = now; bar(); hide(); busyUI = true; if (!win) sfx.lose(); if (win) { save.set('wins', save.get('wins', 0) + 1); save.set('night', Math.max(save.get('night', 0), Math.min(8, (S.night || 0) + 1))) }
  $('#over-title').textContent = win ? ENDINGS[S.end || 'morning'].name : 'Dissolved'; $('#over-text').innerHTML = `${win ? 'You come out into the light holding two weapons and a very small dream.' : `She sleeps on. You got as far as ${ACTS[Math.floor((S.depth - 1) / 5) % 3].toLowerCase()}, chamber ${S.depth} of 15.`}<br><br>${S.kills} kills, ${S.pulls} pulled tight, with ${S.me.w.map((w) => WEAPONS[w].name).join(' and ')}${S.grafts.length ? '<br>' + S.grafts.map((id) => [...GRAFTS, ...L.DARK].find((g) => g.id === id).name).join(' · ') : ''}`
  $('#over').hidden = false
}

// ---------- actions ----------
function actionAt(q, r) {
  if (!L.inside(q, r)) return null; const m = S.me, n = L.dist(m, { q, r }), w = WEAPONS[m.w[m.i]]; let x = null
  if (aim) { if (w.aim === 'cell') x = { a: 'art', q, r }; else { const d = L.lineDir(m, { q, r }); if (d >= 0) x = { a: 'art', d } } }
  else if (n === 0) x = { a: 'wait' }; else if (n === 1) x = { a: L.foeAt(S, q, r) ? 'hit' : 'step', d: L.lineDir(m, { q, r }) }; else if (L.key(q, r) === S.thread[0]) x = { a: 'reel' }
  return x && L.legal(S, x) ? x : null
}
function peek(x) { const s = L.clone(S), ev = L.act(s, x); return { x, s, ev, lost: S.me.hp - s.me.hp } }
const pose = (s) => ({ me: { q: s.me.q, r: s.me.r }, h: [...s.h], foes: s.foes.map((f) => ({ ...f, body: f.body && f.body.map((b) => [...b]) })), thread: [...s.thread] })
function perform(x) {
  land(); if (busyUI || mode !== 'room' || S.me.hp <= 0) return
  const a = pose(S); L.film.on = true; const ev = L.act(S, x); L.film.on = false; if (!ev) return; if (a.foes.some((f) => f.k === 'rival') && S.cleared) S.rival = true; aim = false; armed = null; warn = null
  if (x.a === 'swap') { sfx.card(); bar(); keep(); return }
  if (S.me.q !== a.me.q || S.me.r !== a.me.r) { const [u, v] = XY(S.me.q - a.me.q, S.me.r - a.me.r); if (x.a !== 'reel') heroYaw = Math.atan2(u, v) }
  if (x.a === 'hit') { const [u, v] = XY(...DIR[x.d]); heroYaw = Math.atan2(u, v) }
  // Cut the events at every still: each piece is one short scene of the turn.
  const seg = []; let cur = [], from = a; for (const e of ev) { if (e.t !== 'still') { cur.push(e); continue } seg.push({ k: e.k, a: from, b: e, ev: cur }); from = e; cur = [] } seg.push({ k: seg.length ? 'move' : 'me', a: from, b: pose(S), ev: cur })
  for (const s of seg) { const hot = s.ev.some((e) => e.q != null || e.cells || ['gust', 'acid', 'thump', 'turnhills'].includes(e.t)); s.dur = s.k === 'me' ? (s.ev.some((e) => ['dash', 'reel'].includes(e.t)) ? 0.2 : 0.15) : s.k === 'pulse' ? 0.42 : s.k === 'blows' ? (hot ? 0.17 : 0) : 0.15 }
  anim = { seg, i: 0, t: 0, hit: false, end: ev }; keep(); bar()
}
// A tap while things are still moving finishes the move instead of being lost.
function land() { while (anim) step(9) }
function step(dt) {
  let c = anim.seg[anim.i]; anim.t += dt; if (!anim.hit && anim.t >= c.dur * (c.k === 'me' ? 0.6 : 0.35)) { anim.hit = true; for (const e of c.ev) fx(e, c) }
  if (anim.t < c.dur) return; if (++anim.i < anim.seg.length) { anim.t = 0; anim.hit = false; return } const ev = anim.end; anim = null; settle(ev)
}
function settle(ev) {
  if (S.me.hp <= 0) { save.del('run3'); busyUI = true; shake = 0.5; wait(1000, () => { if (S.lesson) { S = L.lesson(S.lesson - 1); return arrive() } over(false) }); return }
  if (ev.some((e) => e.t === 'clear')) { sfx.win(); busyUI = true; wait(900, () => { busyUI = false; cleared() }) }
}
const topOf = (q, r) => (hv[L.key(q, r)] || 0) * LH, at3 = (q, r, y = 0) => [...XY(q, r), topOf(q, r) + y], px = (q, r, y = 0) => gfx.project(...at3(q, r, y))
function puff(q, r, n, c, v = 3, y = 0.4, s = 0.12, life = 0.6) { const [x, z, h] = at3(q, r, y); for (let i = 0; i < n && motes.length < 500; i++) { const a = Math.random() * TAU, p = Math.random() * 1.2, k = v * (0.4 + Math.random() * 0.6); motes.push({ x, z, y: h, vx: Math.cos(a) * Math.cos(p) * k, vz: Math.sin(a) * Math.cos(p) * k, vy: Math.sin(p) * k * 1.1 + 0.6, c, s: s * (0.6 + Math.random() * 0.8), t: 0, life: life * (0.6 + Math.random() * 0.7), g: 7 }) } }
const word = (q, r, s, color, size = 15, y = 1.1, o = {}) => { const [x, z] = px(q, r, y); parts.text(clamp(x, 40, V.w - 40), z, s, { color, size, life: 0.95, ...o }) }
const ringfx = (q, r, c, R = 1, life = 0.35) => swings.push({ t: 'ring', q, r, c, R, at: now, life })
function fx(e, seg) {
  const { q, r } = e, w = e.w && WEAPONS[e.w]
  if (e.t === 'swing') { sfx.swing(); swings.push({ ...e, at: now, life: 0.26 }) } if (e.t === 'art') { sfx.power(); ringfx(q, r, hex(w.color), 2.4, 0.5); puff(q, r, 20, hex(w.color), 4); flash = 0.12 } if (e.t === 'dash') sfx.dash()
  if (e.t === 'arrow') swings.push({ ...e, at: now, life: 0.2 })
  if (e.t === 'hit') { puff(q, r, 9 + e.n * 3, [1, 0.75, 0.5], 4); word(q, r, String(e.n), e.n > 1 ? '#ffd76a' : '#fff', 17 + e.n * 4); sfx.hit(); shake = Math.max(shake, 0.05 + e.n * 0.03); buzz(12); frozen = 0.035; const f = seg.b.foes.find((o) => o.id === e.id); if (f) f.hurt = now }
  if (e.t === 'high') word(q, r, 'downhill', '#ffe9b0', 13, 1.6)
  if (e.t === 'die') { puff(q, r, 30, COL[e.k], 5, 0.4, 0.17, 0.8); ringfx(q, r, WHITE, 1); sfx.kill(); shake = Math.max(shake, 0.16); frozen = 0.055; for (const b of e.body || []) puff(...b, 16, COL.worm, 4); const f = seg.a.foes.find((o) => o.hp > 0 && o.k === e.k && !gone.some((g) => g.id === o.id) && !seg.b.foes.some((g) => g.id === o.id && g.hp > 0)); if (f) gone.push({ ...f, q, r, at: now }) }
  if (e.t === 'chunk') puff(q, r, 18, COL.worm, 4); if (e.t === 'block') { word(q, r, 'armour', '#bcd0f0', 13); sfx.block(); puff(q, r, 6, WHITE, 3) } if (e.t === 'slam') { sfx.boom(); shake = 0.25; puff(q, r, 16, GOLD, 5) }
  if (e.t === 'wound') { sfx.hurt(); shake = 0.35; buzz(80); hurtAt = now; puff(q, r, 24, RED, 5, 0.5, 0.15); word(q, r, `−${e.n || 1}`, '#ff6a80', 24, 1.5) } if (e.t === 'spine') puff(q, r, 14, WHITE, 5)
  if (e.t === 'callus') { word(q, r, 'callus holds', '#ffd76a', 13); sfx.block() } if (e.t === 'heal') { word(q, r, '+1 ♥', '#ff9ab0'); sfx.pickup() }
  if (e.t === 'blow') { const c = e.web ? WHITE : RED; ringfx(q, r, c, 0.6, 0.28); puff(q, r, 5, c, 2.5, 0.1) } if (e.t === 'charge') sfx.dash(); if (e.t === 'blink') { ringfx(q, r, COL.blinker, 0.9); puff(q, r, 14, COL.blinker, 3); sfx.zap() }
  if (e.t === 'hatch') { puff(q, r, 12, COL.grub, 3); if (e.stir) say('You have been here too long. The flesh is closing in.', 4) } if (e.t === 'tear') word(q, r, 'tearing free', '#e8f0ff', 13); if (e.t === 'awe') word(S.me.q, S.me.r, 'they hesitate', '#ffd76a', 15, 1.8)
  if (e.t === 'step') pluck(seg.b.thread?.length || 3)
  if (e.t === 'pull') { pulls.push({ ...e, at: now, pts: rope.map((p) => [...p]) }); [0, 2, 4, 7].forEach((n, i) => pluck(5 + n, i * 0.05, 0.2)); shake = 0.3; buzz(40); frozen = 0.09; for (const k of e.cells) puff(...L.cellOf(k), 5, PINK, 3, 0.2); word(...L.cellOf(e.cells[0]), 'pulled tight', '#ffb3bf', 19, 1.4, { life: 1.2 }) }
  if (e.t === 'seam') for (const k of e.cells) puff(...L.cellOf(k), 5, LOOK[look()].floor[1], 2, 0, 0.16)
  if (e.t === 'reel') { sfx.dash(); [9, 7, 5, 3, 1].forEach((n, i) => pluck(n, i * 0.03, 0.12)); shake = 0.15 } if (e.t === 'drop') { sfx.boom(); puff(q, r, 10, [0.9, 0.7, 0.6], 3, 0) }
  if (e.t === 'snip') { sfx.click(); puff(q, r, 14, e.black ? [0.4, 0.25, 1] : PINK, 3); word(q, r, e.black ? 'cut' : 'thread cut', e.black ? '#c9bcff' : '#ff8a9a', 13) }
  if (e.t === 'burst') { sfx.boom(); shake = 0.3; ringfx(q, r, GOLD, 1.7, 0.4); puff(q, r, 34, GOLD, 7, 0.3, 0.2) } if (e.t === 'fall') { ringfx(q, r, [0.3, 0.1, 0.1], 0.6); sfx.dash(); word(q, r, 'swallowed', '#ffd2a8', 14, 0.6) } if (e.t === 'cross') word(q, r, '✕', '#ffd76a', 24, 1.7)
  if (e.t === 'sutured') { for (const k of e.cells) { ringfx(...L.cellOf(k), PINK, 1.5, 0.6); puff(...L.cellOf(k), 16, PINK, 4) } [0, 4, 7, 9, 12].forEach((n, i) => pluck(4 + n, i * 0.09, 0.2)) }
  if (e.t === 'noose') { say('It has you fenced in. Get out, or step on the black thread.', 4); sfx.zap(); buzz(60) } if (e.t === 'lick') { puff(q, r, 10, COL.tongue, 3); sfx.dash() }
  if (e.t === 'squeeze') { sfx.boom(); shake = 0.5; word(S.me.q, S.me.r, 'she closes her fist', '#ff9aa6', 16, 2) }
  if (e.t === 'gust') { tone({ type: 'noise', f: 500, f2: 200, d: 0.5, v: 0.2 }); shake = 0.12; const [x, z] = XY(...DIR[e.d]); for (let i = 0; i < 90; i++) motes.push({ x: (Math.random() - 0.5) * 10 - x * 2, z: (Math.random() - 0.5) * 8 - z * 2, y: 0.3 + Math.random() * 1.4, vx: x * (9 + Math.random() * 6), vz: z * (9 + Math.random() * 6), vy: 0, c: [0.7, 0.9, 1], s: 0.09, t: 0, life: 0.6, g: 0 }) }
  if (e.t === 'acid') { sfx.zap(); sea = 0.34; for (const [a, b] of L.CELLS) if (L.inHarm(S, a, b, 'gut')) puff(a, b, 2, [0.5, 1, 0.15], 2.5, 0) } if (e.t === 'thump') { sfx.boom(); shake = 0.25; beatAt = now; for (const k of S.mus) puff(...L.cellOf(k), 3, [1, 0.3, 0.3], 2, 0) }
  if (e.t === 'turnhills') { [0, 3, 7, 10].forEach((n, i) => pluck(8 + n, i * 0.07, 0.12)); shake = 0.15 } if (e.t === 'spark') { sfx.zap(); flash = 0.1; for (const k of e.cells) { ringfx(...L.cellOf(k), [0.4, 0.85, 1], 0.7); puff(...L.cellOf(k), 12, [0.4, 0.85, 1], 4) } } if (e.t === 'live') { flash = 0.25; shake = 0.2; for (const k of e.line) puff(...L.cellOf(k), 7, [0.4, 0.85, 1], 4, 0.1) }
}
// The thread is an instrument: every tile of it is one note higher.
const SCALE = [0, 3, 5, 7, 10]
function pluck(n, delay = 0, v = 0.13) { const o = 45 + SCALE[n % 5] + 12 * Math.floor(n / 5), f = 440 * 2 ** ((o - 69) / 12); tone({ type: 'triangle', f, f2: f, d: 0.38, v, delay }); tone({ type: 'sine', f: f * 2, f2: f * 2, d: 0.2, v: v * 0.4, delay }) }
function bar() {
  const h = $('#bar'); h.innerHTML = ''; h.hidden = !S || mode !== 'room' || S.me.hp <= 0; if (h.hidden) return; const m = S.me; tips = []
  if (!S.cleared) for (let d = 0; d < 6; d++) { const x = { a: 'step', d }; if (!L.legal(S, x)) continue; const p = peek(x); if (p.ev.some((e) => e.t === 'pull' || e.t === 'sutured')) tips.push([m.q + DIR[d][0], m.r + DIR[d][1]]) }
  const btn = (html, cls, on) => { const b = document.createElement('button'); b.className = cls; b.innerHTML = html; b.onclick = () => { land(); if (!busyUI) on() }; h.appendChild(b); return b }
  m.w.forEach((w, i) => { btn(`${WEAPONS[w].icon} ${WEAPONS[w].name}<small>${i === m.i ? 'in hand' : 'swap · free'}</small>`, i === m.i ? 'on' : '', () => { if (i !== m.i) perform({ a: 'swap' }); else say(`${WEAPONS[w].name}: ${WEAPONS[w].step}`, 5) }).style.setProperty('--c', WEAPONS[w].color) })
  const w = WEAPONS[m.w[m.i]], cost = L.artCost(S), arm = (x, text) => { if (armed && armed.x.a === x.a) return perform(x); aim = false; armed = peek(x); say(`${text} Tap again to do it.`, 6); bar() }
  btn(`${w.art}<small>${'◆'.repeat(Math.min(6, m.focus))}${'◇'.repeat(Math.max(0, cost - m.focus))}</small>`, 'art' + (aim || armed?.x.a === 'art' ? ' on' : ''), () => { if (m.focus < cost) return say(`${w.art}: ${w.artText} Needs ${cost} focus. Kills give 1.`, 5); if (w.aim) { armed = null; aim = !aim; say(aim ? w.artText + (w.aim === 'dir' ? ' Pick a direction.' : ' Pick a tile.') : '', 6); return bar() } arm({ a: 'art' }, w.artText) }).disabled = S.cleared
  btn(`Reel<small>${S.spool ? 'free' : '1 ◆'}</small>`, 'reel' + (armed?.x.a === 'reel' ? ' on' : ''), () => { if (!L.legal(S, { a: 'reel' })) return say(S.thread.length < 3 ? 'Reel in: fly back to where your thread starts, cutting whatever is on the line. You need more thread out.' : m.focus < 1 && !S.spool ? 'Reeling in costs 1 focus. Kills give 1.' : 'Something is standing where your thread starts.', 5); arm({ a: 'reel' }, 'Fly back to the knot, cutting everything on the line.') }).disabled = S.cleared
}

// ---------- drawing ----------
const look = () => (S && mode === 'room' ? S.organ : 'night')
let nr = 0, nd = 0, lights = []
function vert(x, z, y, c, a, e, d) { const R = gfx.ribs, o = nr * 9; R[o] = x; R[o + 1] = y; R[o + 2] = z; R[o + 3] = c[0]; R[o + 4] = c[1]; R[o + 5] = c[2]; R[o + 6] = a; R[o + 7] = e; R[o + 8] = d; nr++ }
function quad(a, b, w0, w1, c, a0, a1, d0 = -1, d1 = -1) { if (nr + 6 > gfx.RM) return; let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const A = [a[0] - dz * w0, a[1] + dx * w0, a[2]], B = [a[0] + dz * w0, a[1] - dx * w0, a[2]], C = [b[0] + dz * w1, b[1] - dx * w1, b[2]], D = [b[0] - dz * w1, b[1] + dx * w1, b[2]]; vert(...A, c, a0, -1, d0); vert(...B, c, a0, 1, d0); vert(...C, c, a1, 1, d1); vert(...A, c, a0, -1, d0); vert(...C, c, a1, 1, d1); vert(...D, c, a1, -1, d1) }
function dot3(x, z, y, s, c, a, add = true) { if (nd >= gfx.PM) return; gfx.dots.set([x, y, z, s, c[0], c[1], c[2], add ? 1 + a : a], nd++ * 8) }
const arc = (p, R, a0, a1, w, c, al, n = 14) => { for (let i = 0; i < n; i++) { const u = a0 + (a1 - a0) * i / n, v = a0 + (a1 - a0) * (i + 1) / n; quad([p[0] + Math.cos(u) * R, p[1] + Math.sin(u) * R, p[2]], [p[0] + Math.cos(v) * R, p[1] + Math.sin(v) * R, p[2]], w, w, c, al, al) } }
const mix = (a, b, t) => a + (b - a) * t
// A cord through the tiles of a thread, soft enough to swing.
function cord(state, tiles, end, dt, c, thick) {
  const P = tiles.map((k) => { const [q, r] = L.cellOf(k), [x, z] = XY(q, r); return [x, z, topOf(q, r) + 0.07] }); if (end) { if (P.length && L.dist({ q: L.cellOf(tiles.at(-1))[0], r: L.cellOf(tiles.at(-1))[1] }, end.t) === 0) P[P.length - 1] = end.p; else P.push(end.p) } if (P.length < 2) { state.length = 0; return }
  const want = []; for (let i = 0; i + 1 < P.length; i++) { const p0 = P[Math.max(0, i - 1)], a = P[i], b = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)]; for (let j = 0; j < 5; j++) { const t = j / 5, t2 = t * t, t3 = t2 * t, cr = (n) => 0.5 * (2 * a[n] + (b[n] - p0[n]) * t + (2 * p0[n] - 5 * a[n] + 4 * b[n] - p3[n]) * t2 + (3 * a[n] - p0[n] - 3 * b[n] + p3[n]) * t3), k = clamp((t - 0.5) * 6 + 0.5, 0, 1), up = b[2] > a[2] ? clamp((t - 0.28) * 7, 0, 1) : clamp((t - 0.5) * 7, 0, 1); want.push([cr(0), cr(1), Math.abs(a[2] - b[2]) > 0.2 ? mix(a[2], b[2], up) : mix(a[2], b[2], k)]) } } want.push([...P.at(-1)])
  while (state.length > want.length) state.shift(); while (state.length < want.length) state.push([...want[state.length], 0, 0, 0])
  const h = Math.min(dt, 0.033); for (let i = 0; i < want.length; i++) { const s = state[i], w = want[i]; if (i === want.length - 1 || !i) { s[0] = w[0]; s[1] = w[1]; s[2] = w[2]; continue } for (let n = 0; n < 3; n++) { s[n + 3] = (s[n + 3] + (w[n] - s[n]) * 260 * h) * Math.exp(-11 * h); s[n] += s[n + 3] * h } if (s[2] < w[2] - 0.03) s[2] = w[2] - 0.03 }
  const next = L.omen(S) === 'nerve' && !end?.black && S.nodes.some((k) => tiles.includes(k)); for (let i = 0; i + 1 < state.length; i++) { const a = state[i], b = state[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], dy = b[2] - a[2], l = Math.hypot(dx, dy, dz); if (l < 0.004) continue; const g = 0.8 + 0.35 * Math.sin(i * 0.9 - now * 9); gfx.put('rope', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, { yaw: Math.atan2(dx, dz), lean: -Math.asin(clamp(dy / l, -1, 1)), sx: thick, sy: thick, sz: l * 1.12, c: (next ? [0.35, 0.8, 1] : c).map((v) => v * g) }) ; if (i % 2 === 0) quad([a[0], a[1], a[2] + 0.02], [b[0] + dx, b[1] + dz, b[2] + 0.02], 0.16, 0.16, next ? [0.3, 0.8, 1] : c, 1.18, 1.18) }
  gfx.put('knot', ...P[0], { c, s: 1 + 0.12 * Math.sin(now * 4) })
}
const dirYaw = (d) => { const [x, z] = XY(...DIR[d]); return Math.atan2(x, z) }
function foe3(f, x, z, y, o = {}) {
  const c = COL[f.k], k = f.k, wob = Math.sin(now * 4 + f.id * 1.7), yaw = o.yaw ?? dirYaw(f.face || 0), tell = f.aim && !f.stun ? Math.sin(now * 38) * 0.025 : 0, base = { yaw: yaw + tell * 2, c, a: o.a, gone: o.gone, flash: o.flash, s: (o.s ?? 1) * (f.fierce ? 1.42 : 1.26), glow: f.fierce ? 0.35 : 0 }, squash = { sy: 1 + wob * 0.035, sx: 1 - wob * 0.02 }
  if (k === 'eye') { const m = S.me, [hx, hz] = XY(m.q, m.r), a = Math.atan2(hx - x, hz - z), open = f.stun ? 0.25 : 1; gfx.put('eye', x, z, y, { ...base, yaw: 0, s: 1.15 * base.s }); gfx.put('iris', x, z, y + 0.72 * base.s, { ...base, yaw: a + Math.sin(now * 0.7) * 0.1, lean: -0.32, s: 1.23 * base.s, c: f.hp < f.max / 2 ? [1, 0.15, 0.3] : [0.5, 0.25, 1] }); gfx.put('lid', x, z, y + (0.74 + open * 0.14) * base.s, { ...base, yaw: a, lean: -0.75 * open, c: [0.6, 0.2, 0.28], s: 1.12 * base.s }); return }
  if (k === 'worm') { gfx.put('worm', x, z, y, { ...base, ...squash, s: 0.88 * base.s * (f.aim ? 1.1 : 1), lean: f.aim ? -0.3 : 0 }); return }
  if (k === 'rival') { gfx.put('rival', x, z, y + 0.06 + wob * 0.03, { ...base, s: 1.1 * base.s, lean: f.aim ? 0.3 : 0.05 }); return }
  const hop = k === 'mote' || k === 'blinker' ? 0.08 + wob * 0.06 : 0, swell = k === 'bloat' && f.aim ? 1.25 + 0.05 * Math.sin(now * 25) : 1
  gfx.put(k, x, z, y + hop, { ...base, ...squash, s: base.s * swell, lean: f.stun ? 0.25 : f.aim ? -0.12 : 0, c: k === 'bloat' && f.aim ? [1, 0.45, 0.15] : c })
  if (k === 'urchin') gfx.put('spines', x, z, y, { ...base, s: base.s * (f.up ? 1 : 0.62), c: f.up ? [1, 0.9, 1] : c }); if (k === 'shell' && !f.stun) gfx.put('shield', x, z, y, { ...base })
}
const LOCAL = { spear: [0.25, 0.5, 0.08], scythe: [0.24, 0.45, 0.05], hammer: [0.27, 0.45, 0.08], fangs: [0, 0.4, 0.2], hook: [0.25, 0.5, 0.08], bow: [0.28, 0.42, 0.08], twin: [0.27, 0.5, 0.08] }
function hero3(x, z, y, o = {}) {
  const w = S ? S.me.w[S.me.i] : 'spear', yaw = o.yaw ?? heroYaw, [lx, ly, lz] = LOCAL[w].map((v) => v * 1.15), c = Math.cos(yaw), s = Math.sin(yaw), sw = swings.find((q) => q.t === 'swing'), k = sw ? Math.sin(clamp((now - sw.at) / 0.22, 0, 1) * Math.PI) : 0, z1 = o.s ?? 1, bob = Math.sin(now * 2.6) * 0.03 + 0.05
  gfx.put('hero', x, z, y + bob, { yaw, s: 1.25 * z1, lean: 0.06 + (o.lean || 0) + k * 0.35, a: o.a, flash: o.flash, c: [1, 1, 1] }); const L0 = lz + k * 0.35; gfx.put('w_' + w, x + (lx * c + L0 * s) * z1, z + (-lx * s + L0 * c) * z1, y + bob + ly * z1, { yaw, s: 1.12 * z1, lean: (w === 'spear' || w === 'twin' ? 0.35 + k * 1.1 : k * 1.5) + 0.1, a: o.a, c: hex(WEAPONS[w].color) })
}
// Set dressing: every organ has its own skyline.
function scenery(o) {
  const b = Math.sin(now * 1.6), put = gfx.put
  if (o === 'lung') for (let i = 0; i < 4; i++) put('rib', 0, -3.4 - i * 2.2, -1.2, { s: 1.1 + b * 0.02, sy: 0.75 }); if (o === 'bone' || o === 'skin') for (const [x, z, s, a] of [[-5.2, -4.6, 1, 0.5], [5, -5, 1.2, 3.4], [-3, -7.4, 1.5, 0.2], [3.4, -7.8, 1.3, 2.8], [-5.8, 3.4, 0.7, 0.2], [5.9, 2.6, 0.8, 3]]) put('horn', x, z, -1.6, { yaw: a, s: s * (o === 'skin' ? 0.8 : 1), c: o === 'skin' ? [0.25, 0.13, 0.12] : [0.9, 0.8, 0.62], sx: o === 'skin' ? 0.35 : 0.75 })
  if (o === 'gut') for (const [x, z, s] of [[-5.6, -4.4, 1], [5.6, -4.8, 1.1], [-2.6, -7.4, 1.3], [2.8, -7.6, 1.2], [6, 2.8, 0.8], [-6, 2.4, 0.9]]) put('fold', x, z, -1.6, { s, sy: s * (1 + 0.05 * Math.sin(now * 1.3 + x)), c: [0.75, 0.4, 0.28] })
  if (o === 'heart') { const k = Math.exp(-((now - beatAt) % 9) * 5); put('pump', 0, -8.4, 1.1, { yaw: 0.3, s: 1.15 + k * 0.12, c: [0.72, 0.1, 0.13] }); for (const x of [-5.4, 5.4]) put('fold', x, -4.4, -1.6, { s: 0.9, c: [0.6, 0.12, 0.14] }) }
  if (o === 'nerve') for (const [x, z, s, a] of [[-4.6, -4.8, 1.2, 0.3], [4.8, -5, 1.3, -0.4], [0.4, -7.2, 1.8, 0], [-6, 2, 0.8, 0.5], [6, 2.4, 0.8, -0.5]]) put('dendrite', x, z, -1.4, { yaw: a, s, c: [0.12, 0.3, 0.5] })
  if (o === 'dream') { for (const [x, z, y, n, s] of [[-3.6, -6, 1.2, 'house', 1.9], [3.8, -6.6, 2, 'door', 1.3], [0.2, -8, 2.6, 'house', 2.4], [5.6, -2.6, 0.2, 'tree', 1.8], [-5.8, -1.6, 0.6, 'tree', 2], [-5.6, 3.6, -0.6, 'door', 0.9]]) put(n, x, z, y + Math.sin(now * 0.8 + x) * 0.25, { s, yaw: now * 0.12 + x, roll: Math.sin(now * 0.5 + z) * 0.25, c: n === 'tree' ? [0.45, 0.3, 0.7] : [0.8, 0.65, 0.95] }) }
  if (S.room === 'boss' && o === 'dream') { const f = S.foes.find((q) => q.k === 'eye'), [x] = XY(S.me.q, S.me.r), sh = f ? 0.35 + 0.65 * (1 - f.hp / f.max) : 1; put('eye', 0, -11, -1.6, { s: 5.2 }); put('iris', 0, -11, 1.7, { s: 5.6, yaw: x * 0.07, lean: 0.1, c: [0.4, 0.2, 0.95] }); put('lid', 0, -11, 1.9, { s: 5.3, lean: 0.55 - sh * 0.95, c: [0.5, 0.2, 0.36] }) }
  if (S.room === 'boss') for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; put('horn', Math.sin(a) * 6.3, Math.cos(a) * 5.6 - 0.4, -1.8, { yaw: -a + Math.PI / 2, s: 0.75, c: [0.8, 0.7, 0.55], sx: 0.5 }) }
}
function room(dt) {
  const A = anim ? anim.seg[anim.i] : null, cur = A ? A.b : S, was = A ? A.a : S, t = A ? clamp(anim.t / (A.dur || 1), 0, 1) : 1, e = ease.outCubic(t), m = S.me, pk = hold?.pk || armed, om = L.omen(S), P = LOOK[S.organ], calm = CALM.includes(S.room), H = cur.h.length ? cur.h : S.h
  const cam = gfx.cam, a = V.w / V.h, D = Math.max(23, 4.85 * 3.233 / a), [hx, hz] = XY(cur.me.q, cur.me.r); gfx.wide(6.6); cam.yaw += (Math.sin(now * 0.13) * 0.035 + hx * 0.012 - cam.yaw) * Math.min(1, dt * 2); cam.pitch += (1.03 - cam.pitch) * Math.min(1, dt * 3); cam.dist += (D - cam.dist) * Math.min(1, dt * 3.5); cam.tx = hx * 0.06; cam.tz = 0.15 + hz * 0.05; cam.ty = 0.2; cam.cy = 0.455; cam.shake = shake * 0.5
  for (let i = 0; i < 81; i++) { const w = H[i] || 0; hv[i] += (w - hv[i]) * Math.min(1, dt * (S.organ === 'dream' ? 7 : 11)) }
  const boil = om === 'gut' ? -0.02 + 0.03 * Math.sin(now * 5) : S.organ === 'gut' && L.pulsed(S) ? -0.75 + (ORGANS.gut.n - L.countdown(S)) * 0.16 : -1.6; sea += (boil - sea) * Math.min(1, dt * 3); if (sea > -1.3) gfx.put('sea', 0, 0, sea, { yaw: TAU / 12, a: 0.55, c: [0.35, 0.75, 0.06] }); if (S.room === 'spring') gfx.put('sea', 0, 0, 0.09 + Math.sin(now * 1.5) * 0.02, { yaw: TAU / 12, a: 0.4, c: [0.15, 0.6, 0.75] })
  scenery(S.organ); const due2 = om && Math.sin(now * 7) * 0.5 + 0.5
  for (const [q, r] of L.CELLS) {
    const k = L.key(q, r); if (S.hole.includes(k)) continue; const [x, z] = XY(q, r), b = clamp((now - inTile - L.dist({ q, r }, { q: 0, r: 4 }) * 0.05) * 3.2, 0, 1), rise = (1 - ease.outBack(b)) * -5, lv = hv[k] || 0, i = Math.min(1, Math.floor(lv)), F = P.floor, u = clamp(lv - i, 0, 1), v = 0.94 + (((q * 7 + r * 13) % 5) + 5) % 5 * 0.03, col = F[i].map((c, n) => mix(c, F[i + 1][n], u) * v), y = lv * LH + rise; if (!b) continue
    if (L.pit(S, q, r)) { gfx.put('maw', x, z, y, { c: F[0], yaw: Math.sin(now + q) * 0.05 }); continue } gfx.put('tile', x, z, y, { c: col, sy: 1.6, s: 0.985 }); if (S.walls.includes(k)) gfx.put('wall', x, z, y, { c: P.wall, yaw: q * 2 + r, s: 0.98 })
    if (S.mus.includes(k)) gfx.put('muscle', x, z, y, { c: om ? [1, 0.25 + due2 * 0.4, 0.2 + due2 * 0.3] : [0.85, 0.13, 0.15], sy: 1 + due2 * 0.5 || 1 }); if (S.nodes.includes(k)) gfx.put('node', x, z, y, { c: om ? [0.5 + due2 * 0.5, 0.9, 1] : [0.12, 0.42, 0.62], s: om ? 1 + due2 * 0.2 : 1 })
    if (S.stitch.includes(k)) { const on = S.thread.includes(k); gfx.put('gash', x, z, y, { c: on ? [1, 0.8, 0.8] : [1, 0.12, 0.25] }); gfx.put('hexring', x, z, y + 0.03, { c: on ? WHITE : PINK }) } if (S.webs.includes(k)) gfx.put('web', x, z, y)
    if (om === 'gut' && L.inHarm(S, q, r, 'gut')) gfx.put('hexring', x, z, y + 0.02, { c: [0.4, 1, 0.1].map((c) => c * (0.5 + due2 * 0.6)) })
    const fl = S.flow[k]; if (fl != null) { const [dx, dz] = XY(...DIR[fl]); for (let j = 0; j < 2; j++) { const s = ((now * 0.9 + j / 2) % 1 - 0.5), al = 1 - Math.abs(s) * 2; for (const g of [1, -1]) quad([x + dx * s - dx * 0.2 + dz * 0.2 * g, z + dz * s - dz * 0.2 - dx * 0.2 * g, y + 0.05], [x + dx * s, z + dz * s, y + 0.05], 0.05, 0.05, [1, 0.35, 0.45], 1.1 + al * 0.7, 1.1 + al * 0.7) } }
  }
  if (S.organ === 'lung' && L.pulsed(S) && !S.cleared) { const d = L.windDir(S), [dx, dz] = XY(...DIR[d]), f = om ? 1 : 0.3; for (let i = 0; i < 22; i++) { const s = ((now * (om ? 0.8 : 0.35) + i * 0.137) % 1) * 9 - 4.5, o = ((i * 0.618) % 1 - 0.5) * 8, x = dx * s - dz * o, z = dz * s + dx * o; if (Math.hypot(x, z) > 4.6) continue; const y = 1.25 + (i % 4) * 0.1; quad([x, z, y], [x + dx * 0.9, z + dz * 0.9, y], 0.01, 0.035, [0.6, 0.9, 1], 1, 1 + f * 0.8) } if (om) for (const o of [...S.foes, m]) { if (o.body || ['eye', 'nest', 'cyst'].includes(o.k)) continue; const [x, z, y] = at3(o.q, o.r, 0.12), up = L.lvl(S, o.q - DIR[d][0], o.r - DIR[d][1]) > L.lvl(S, o.q, o.r); if (!up) for (const g of [1, -1]) quad([x + dx * 0.5 + dz * 0.2 * g, z + dz * 0.5 - dx * 0.2 * g, y], [x + dx * 0.78, z + dz * 0.78, y], 0.05, 0.05, [0.5, 0.9, 1], 1.95, 1.95) } }
  // what is about to be hit
  if (!anim) { for (const k of S.marks) { const f = S.foes.find((o) => o.id === k.f); if (!f || f.stun) continue; const [x, z, y] = at3(k.q, k.r, 0.035), c = k.web ? [0.8, 0.85, 1] : k.grow ? GOLD : RED, p = 0.55 + 0.2 * Math.sin(now * 7); gfx.put('pad', x, z, y, { c: c.map((v) => v * (k.grow ? 0.6 : 0.95)), a: p * (k.grow ? 0.7 : 1) }); gfx.put('hexring', x, z, y, { c }); const [fx0, fz, fy] = at3(f.q, f.r, 0.5); if (!k.line && !k.pocket && (f.q !== k.q || f.r !== k.r) && f.k !== 'eye') { let pv = [fx0, fz, fy]; for (let i = 1; i <= 8; i++) { const s = i / 8, p2 = [mix(fx0, x, s), mix(fz, z, s), mix(fy, y, s) + Math.sin(s * Math.PI) * 0.4]; quad(pv, p2, 0.03, 0.03, c, 1.75, 1.75, (i - 1) * 0.7 - now * 3 + 90, i * 0.7 - now * 3 + 90); pv = p2 } } } }
  if (pk) { for (const k of pk.s.marks) { const f = pk.s.foes.find((o) => o.id === k.f); if (!f || f.stun || k.grow) continue; const [x, z, y] = at3(k.q, k.r, 0.06); gfx.put('hexring', x, z, y, { c: k.web ? WHITE : [1, 0.45, 0.2], s: 0.8 }) } const q = pk.ev.find((o) => o.t === 'pull'); if (q) for (const k of q.cells) { const [x, z, y] = at3(...L.cellOf(k), 0.05); gfx.put('pad', x, z, y, { c: PINK, a: 0.55 + 0.2 * Math.sin(now * 9) }) } }
  if (!anim && !busyUI && !calm && !S.cleared) { const w = hex(WEAPONS[m.w[m.i]].color); for (const [q, r] of L.CELLS) { const x = actionAt(q, r); if (!x || x.a === 'wait') continue; const [u, v, y] = at3(q, r, 0.045), on = hold && hold.q === q && hold.r === r; gfx.put('hexring', u, v, y, { c: on ? WHITE : x.a === 'reel' ? PINK : aim ? GOLD : w.map((c) => c * 0.55), s: on ? 1 : 0.93 }) } if (!aim) for (const [q, r] of tips) { const [u, v, y] = at3(q, r, 0.06); gfx.put('hexring', u, v, y + 0.03, { c: PINK, s: 0.78 + 0.1 * Math.sin(now * 6) }); gfx.put('knot', u, v, y + 0.45 + Math.sin(now * 3) * 0.06, { c: PINK, s: 1.4 }) } }
  // everyone
  const lerpAt = (a0, b0, hop = 0) => { const [x0, z0] = XY(a0.q, a0.r), [x1, z1] = XY(b0.q, b0.r), mv = x0 !== x1 || z0 !== z1, y0 = topOf(a0.q, a0.r), y1 = topOf(b0.q, b0.r); return [mix(x0, x1, e), mix(z0, z1, e), mix(y0, y1, e) + (mv ? Math.sin(Math.PI * t) * (hop + Math.abs(y1 - y0) * 0.4) : 0)] }
  for (const f of cur.foes) { if (f.hp <= 0) continue; const p = was.foes.find((o) => o.id === f.id) || f, far = L.dist(p, f), [x, z, y] = lerpAt(p, f, far > 1 ? 0.8 : 0.16), born = clamp((now - inTile - 0.7 - (f.id % 7) * 0.05) * 4, 0, 1), live = S.foes.find((o) => o.id === f.id) || f; if (!born) continue; const g = { ...f, aim: !anim && live.aim, max: f.max }
    if (f.body) f.body.forEach((b, i) => { const o = p.body?.[i] || b, [u, v, w] = lerpAt({ q: o[0], r: o[1] }, { q: b[0], r: b[1] }); gfx.put('segment', u, v, w, { c: COL.worm.map((n) => n * (1 - i * 0.06)), s: 0.98 - i * 0.05 + Math.sin(now * 4 + i) * 0.02, yaw: i, flash: f.hurt ? clamp(1 - (now - f.hurt) * 6, 0, 1) * 0.8 : 0 }) })
    foe3(g, x, z, y, { s: ease.outBack(born), flash: f.hurt ? clamp(1 - (now - f.hurt) * 6, 0, 1) : 0 }); if (f.fierce) dot3(x, z, y + 0.4, 1.1, [1, 0.25, 0.1], 0.16) }
  gone = gone.filter((g) => now - g.at < 0.5); for (const g of gone) { const [x, z, y] = at3(g.q, g.r), k = (now - g.at) / 0.5, down = L.pit(S, g.q, g.r); foe3({ ...g, aim: false, fierce: false }, x, z, y - (down ? k * 1.5 : 0), { gone: clamp(k, 0.02, 1), flash: 1 - k, s: 1 + (down ? -k * 0.5 : k * 0.25) }) }
  const [x, z, y] = lerpAt(was.me, cur.me, A && A.ev.some((q) => q.t === 'dash') ? 0.6 : 0.14), dead = m.hp <= 0 && !anim, born = clamp((now - inTile - 0.35) * 3, 0, 1); if (born) hero3(x, z, y + (1 - born) * 3, { flash: clamp(1 - (now - hurtAt) * 5, 0, 1), lean: dead ? 1.3 : A && A.k === 'me' ? 0.25 * Math.sin(Math.PI * t) : 0, s: 1 })
  if (m.webbed) gfx.put('web', x, z, y + 0.3, { s: 0.9 })
  if (!calm) cord(rope, (A && A.b.thread) || S.thread, { t: cur.me, p: [x, z, y + 0.1] }, dt, [1, 0.08, 0.16], 0.075); const rv = cur.foes.find((f) => f.black && f.hp > 0); if (rv) { const p = was.foes.find((o) => o.id === rv.id) || rv, [u, v, w] = lerpAt(p, rv); cord(black, rv.black, { t: rv, p: [u, v, w + 0.1], black: true }, dt, [0.22, 0.08, 0.85], 0.08) }
  pulls = pulls.filter((o) => now - o.at < 0.5); for (const o of pulls) { const k = ease.outCubic((now - o.at) / 0.5), cs = o.cells.map((c) => XY(...L.cellOf(c))), mx = cs.reduce((n, p) => n + p[0], 0) / cs.length, mz = cs.reduce((n, p) => n + p[1], 0) / cs.length; for (let i = 0; i + 1 < o.pts.length; i++) { const f = (p) => [mix(p[0], mx, k), mix(p[1], mz, k), p[2] + Math.sin(k * 3.1) * 0.5]; quad(f(o.pts[i]), f(o.pts[i + 1]), 0.1 * (1 - k) + 0.02, 0.1 * (1 - k) + 0.02, [1, 0.5, 0.55], 2 - k * 0.9, 2 - k * 0.9) } }
  if (pk) ghosts(pk); swingfx()
  if (calm) guests()
  lights.push([x, z, y + 1.1, 1.5, [1, 0.72, 0.45]]); if (S.organ === 'gut') lights.push([0, 0, sea - 0.2, 1.6, [0.4, 0.9, 0.1]]); for (const k of S.nodes) lights.push([...at3(...L.cellOf(k), 0.4), om ? 2 : 0.7, [0.25, 0.7, 1]]); for (const f of S.foes) if (f.k === 'mote' || f.k === 'sac') lights.push([...at3(f.q, f.r, 0.5), 0.8, COL[f.k]])
  for (let i = 0; i < 24; i++) { const s = i * 2.4, x = Math.sin(s * 7.7 + now * 0.05 * (1 + i % 3)) * 5, z = Math.cos(s * 3.3 + now * 0.06) * 5; dot3(x, z, 0.4 + ((now * 0.12 + i * 0.31) % 1) * 2.4, 0.07, P.acc, 0.5 * Math.sin(((now * 0.12 + i * 0.31) % 1) * Math.PI)) }
}
function guests() { const b = Math.sin(now * 1.4) * 0.05; if (S.room === 'stranger') { gfx.put('house', 0, -1.4, topOf(0, -1), { s: 2.2, c: [0.55, 0.4, 0.32] }); gfx.put('lamp', 1.2, 0, topOf(1, 0), { s: 1.3 }); lights.push([1.2, 0, 1.4, 2.4, [1, 0.6, 0.25]]) } if (S.room === 'armory') ['hammer', 'bow', 'scythe', 'twin', 'fangs'].forEach((w, i) => { const a = i / 5 * TAU + now * 0.3; gfx.put('w_' + w, Math.sin(a) * 1.7, Math.cos(a) * 1.4, 1.2 + b + Math.sin(now + i) * 0.1, { s: 1.6, yaw: a, c: hex(WEAPONS[w].color) }); dot3(Math.sin(a) * 1.7, Math.cos(a) * 1.4, 1.3, 1.1, hex(WEAPONS[w].color), 0.14) }); if (S.room === 'memory') { gfx.put('door', 0, -0.6, topOf(0, -1) + 0.1 + b, { s: 1.8, c: [0.6, 0.8, 1] }); lights.push([0, 0.6, 1.4, 3, [0.5, 0.75, 1]]) } }
// The future, faintly: where everybody will be.
function ghosts(pk) {
  const s = pk.s, m = s.me, p = at3(m.q, m.r); if (m.q !== S.me.q || m.r !== S.me.r) hero3(...p, { a: 0.55 }); gfx.put('hexring', p[0], p[1], p[2] + 0.07, { c: pk.lost > 0 ? RED : WHITE })
  for (const f of s.foes) { const o = S.foes.find((q) => q.id === f.id); if (o && o.q === f.q && o.r === f.r) continue; const q = at3(f.q, f.r); foe3({ ...f, aim: false }, ...q, { a: 0.45 }); if (o) { const u = at3(o.q, o.r, 0.15); quad([u[0], u[1], u[2]], [q[0], q[1], q[2] + 0.15], 0.05, 0.01, WHITE, 1.5, 1.9) } }
}
function swingfx() {
  swings = swings.filter((s) => now - s.at < s.life); for (const s of swings) {
    const k = (now - s.at) / s.life, al = 2 - k, p = at3(s.q, s.r, 0.42); if (s.t === 'ring') { arc([p[0], p[1], p[2] - 0.3], s.R * ease.outCubic(k), 0, TAU, 0.09 * (1 - k) + 0.01, s.c, al, 22); continue } if (s.t === 'arrow') { const b = at3(s.q2, s.r2, 0.42); quad([mix(p[0], b[0], k * 0.7), mix(p[1], b[1], k * 0.7), p[2]], b, 0.02, 0.07, hex(WEAPONS.bow.color), 1, al); continue }
    const c = hex(WEAPONS[s.w].color), [dx, dz] = XY(...DIR[s.d]), a = Math.atan2(dz, dx), o = at3(s.aq, s.ar, 0.42), jab = (f, x, z, l) => { const g = Math.min(1, k * 3); quad(f, [f[0] + x * l * g, f[1] + z * l * g, f[2]], 0.02, 0.13 * (1 - k), c, 1, al) }
    if (s.w === 'spear') jab(p, dx, dz, S.grafts.includes('reach') ? 3.4 : 2.4); if (s.w === 'twin') { jab(p, dx, dz, 1.2); jab(o, -dx, -dz, 1.2) } if (s.w === 'hook') jab(o, -dx, -dz, 2.6); if (s.w === 'bow') jab(p, dx, dz, 0.6)
    if (s.w === 'scythe') for (const [R, w] of [[0.95, 0.12], [0.8, 0.05]]) arc(p, R, a - 1.5, a - 1.5 + 3 * Math.min(1, k * 2.2), w * (1 - k), c, al, 18); if (s.w === 'hammer') arc([p[0] + dx, p[1] + dz, p[2] - 0.2], 0.2 + k * 0.7, 0, TAU, 0.14 * (1 - k), c, al, 18)
    if (s.w === 'fangs') for (const g of [1, -1]) { const u = a + g * Math.PI / 3, cx = o[0] + Math.cos(u), cz = o[1] + Math.sin(u); for (const v of [-0.14, 0.14]) quad([cx + v, cz - 0.35, o[2] + 0.4 - k * 0.5], [cx + v * 0.5, cz + 0.2, o[2] - k * 0.2], 0.07 * (1 - k), 0.01, c, al, al) }
  }
}
// ---------- the giant ----------
const nodes = (d) => S.map[d - 1].map((n, i, a) => { const [x, z] = spotOf(d, i, a.length); return { n, i, d, x, z, y: heightAt(x, z) * breath(x, z) + 0.12 } })
let br = 0; const breath = (x, z) => 1 + br * Math.exp(-(x * x + (z + 3) ** 2) * 0.03)
function giant(dt) {
  const cam = gfx.cam, a = V.w / V.h, map = mode === 'map' && !S.over, d = map ? Math.min(14, S.depth) : 0, act = Math.floor(d / 5), k = Math.min(1, dt * 2.6), T = map ? { yaw: 0, pitch: 0.95, dist: act === 2 ? Math.max(19, 2.6 * 3.233 / a) : Math.max(28, 3.7 * 3.233 / a), tz: [8.6, -1.1, -9.9][act], cy: 0.47, ty: 1.2 } : S?.over ? { yaw: Math.sin(now * 0.12) * 0.35, pitch: 0.98, dist: Math.max(84, 8.2 * 3.233 / a), tz: 0.4, cy: 0.27, ty: 0.5 } : { yaw: Math.sin(now * 0.09) * 0.5 + 0.28, pitch: 0.55 + Math.sin(now * 0.07) * 0.06, dist: Math.max(40, 5.2 * 3.233 / a), tz: -7, cy: 0.3, ty: 1 }
  for (const n in T) cam[n] += (T[n] - cam[n]) * k; cam.tx = 0; cam.shake = 0; gfx.wide(18); br = Math.sin(now * 0.75) * 0.075
  for (const [n, x, z, y, s] of EXTRAS) gfx.put(n, x, z, y, { s, c: n === 'tree' ? [0.1, 0.22, 0.14] : [0.5, 0.42, 0.36], yaw: x }); lights.push([-6, 10.6, 1.6, 2.2, [1, 0.6, 0.25]]); lights.push([0, -12, 5, 1.5, [0.5, 0.6, 1]])
  if (!S || mode === 'title') return
  // the way you came, sewn into her
  const path = S.path.map((l, i) => nodes(i + 1)[l]).filter(Boolean), pts = path.map((p) => [p.x, p.z]); if (pts.length) pts.unshift([0, 14.6]); const grown = S.over ? clamp((now - mapAt) / 3.5, 0, 1) : 1
  for (let i = 0; i + 1 < pts.length; i++) { const n = 7; if (i / pts.length > grown) break; for (let j = 0; j < n; j++) { const P = (t) => { const x = mix(pts[i][0], pts[i + 1][0], t) + Math.sin(t * Math.PI) * (i % 2 ? 0.2 : -0.2), z = mix(pts[i][1], pts[i + 1][1], t); return [x, z, heightAt(x, z) * breath(x, z) + 0.1 + Math.sin(t * Math.PI) * 0.25] }, p = P(j / n), q = P((j + 1) / n), dx = q[0] - p[0], dz = q[1] - p[1], dy = q[2] - p[2], l = Math.hypot(dx, dy, dz) || 1; gfx.put('rope', (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, { yaw: Math.atan2(dx, dz), lean: -Math.asin(dy / l), sx: 0.085, sy: 0.085, sz: l * 1.15, c: [1, 0.08, 0.16] }); quad(p, q, 0.22, 0.22, [1, 0.1, 0.2], 1.25, 1.25) } }
  for (const p of path) gfx.put('knot', p.x, p.z, p.y, { c: [1, 0.12, 0.2], s: 1.5 }); const at = path.at(-1); if (map) { const [x, z, y] = at ? [at.x, at.z, at.y] : [0, 14.4, heightAt(0, 14.4)]; hero3(x, z, y, { yaw: Math.PI, s: 1.1 }); lights.push([x, z, y + 1.4, 2, [1, 0.7, 0.4]]) }
  if (map) { const open = L.ways(S), next = S.depth + 1; for (const n of nodes(next)) if (open.includes(n.i)) { const f = at || { x: 0, z: 14.4, y: heightAt(0, 14.4) }; let pv = null; for (let j = 0; j <= 8; j++) { const t = j / 8, x = mix(f.x, n.x, t), z = mix(f.z, n.z, t), p = [x, z, heightAt(x, z) * breath(x, z) + 0.2 + Math.sin(t * Math.PI) * 0.4]; if (pv) quad(pv, p, 0.06, 0.06, hex(ROOMS[n.n.k].color), 1.8, 1.8, j * 0.8 - now * 2 + 90, j * 0.8 + 0.8 - now * 2 + 90); pv = p } gfx.put('hexring', n.x, n.z, n.y + 0.1, { c: hex(ROOMS[n.n.k].color), s: 1.15 + 0.1 * Math.sin(now * 5) }); lights.push([n.x, n.z, n.y + 0.7, 1, hex(ROOMS[n.n.k].color)]) } }
}

// ---------- words over the picture ----------
function txt(c, s, x, y, z, col, w = 700, al = 'center') { c.font = `${w} ${z}px system-ui`; c.textAlign = al; c.textBaseline = 'middle'; c.lineWidth = Math.max(2.5, z * 0.2); c.strokeStyle = 'rgba(12,4,8,.75)'; c.lineJoin = 'round'; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y) }
function wrap(c, t, x, y, col, up = false) { c.font = '500 14.5px system-ui'; const out = []; let l = ''; for (const w of t.split(' ')) { if (c.measureText(l + w).width > Math.min(V.w - 40, 460)) { out.push(l); l = '' } l += w + ' ' } out.push(l); const y0 = up ? y - (out.length - 1) * 19 : y, w = Math.max(...out.map((q) => c.measureText(q.trim()).width)) + 26; c.fillStyle = 'rgba(16,6,12,.72)'; c.beginPath(); c.roundRect(x - w / 2, y0 - 16, w, out.length * 19 + 13, 12); c.fill(); out.forEach((q, i) => txt(c, q.trim(), x, y0 + i * 19, 14.5, col, 500)) }
function words() {
  const c = ctx; c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); c.clearRect(0, 0, V.w, V.h); if (!S || mode === 'title') return
  if (mode === 'map') { if (!S.over) mapWords(c); return parts.draw(c) }
  const m = S.me, pk = hold?.pk || armed, calm = CALM.includes(S.room)
  if (!calm) for (const f of S.foes) { if (anim && !anim.seg[anim.i].b.foes.some((g) => g.id === f.id)) continue; const [x, y] = px(f.q, f.r, f.k === 'eye' ? 2.35 : 1.15); if (now - inTile < 1) break
    if (f.max > 1) { const w = Math.min(7, 40 / f.max), W = f.max * w; c.fillStyle = 'rgba(12,4,8,.7)'; c.fillRect(x - W / 2 - 1.5, y - 1.5, W + 2, 7); for (let i = 0; i < f.max; i++) { c.fillStyle = i < f.hp ? (f.fierce ? '#ff9a7a' : '#fff0dc') : '#ffffff25'; c.fillRect(x + (i - f.max / 2) * w + 0.5, y, w - 1, 4) } }
    let n = f.k === 'nest' ? 3 - (f.n % 3) : f.k === 'cyst' ? (f.aim ? '!' : 4 - (f.n % 4)) : ''; if (n) txt(c, n, x, y - 11, 13, '#ffd7a0', 800); if (f.stun) txt(c, '✶✶', x, y - 10, 13, '#ffe66b'); if (f.venom) txt(c, '☠', x + 22, y, 12, '#c9f08a'); if (f.by && f.by !== m.w[m.i] && f.k !== 'sac') txt(c, '✕', x - 21, y + 1, 15, '#ffd76a', 900) }
  if (!anim) { const by = new Map(); for (const k of S.marks) { const f = S.foes.find((o) => o.id === k.f); if (!f || f.stun || k.web || k.grow || k.pocket || f.k === 'eye' || L.lvl(S, f.q, f.r) <= L.lvl(S, k.q, k.r)) continue; by.set(L.key(k.q, k.r), k) } for (const k of by.values()) if (m.q !== k.q || m.r !== k.r) txt(c, '2', ...px(k.q, k.r, 0.1), 14, '#ffb0a8', 900); else txt(c, '2', px(k.q, k.r)[0] + 17, px(k.q, k.r)[1] + 8, 14, '#ffb0a8', 900) }
  if (pk) { const s = pk.s, seen = new Set(); for (const e of pk.ev) { if (e.q == null) continue; const id = e.t + e.q + ',' + e.r; if (seen.has(id)) continue; seen.add(id); const [x, y] = px(e.q, e.r, 0.55); if (e.t === 'die') txt(c, '✕', x, y, 30, '#fff', 900); else if (e.t === 'hit' && !pk.ev.some((o) => o.t === 'die' && o.q === e.q && o.r === e.r)) txt(c, '−' + e.n, x + 18, y - 6, 18, '#ffd76a', 900); else if (e.t === 'block') txt(c, 'armour', x, y - 18, 12, '#cfe0ff') } for (const f of s.foes) { const o = S.foes.find((q) => q.id === f.id); if (f.stun && !o?.stun) txt(c, '✶', ...px(f.q, f.r, 1.1), 18, '#ffe66b') } if (pk.lost > 0) txt(c, `♥ −${pk.lost}`, ...px(s.me.q, s.me.r, 1.5), 20, '#ff6a80', 900) }
  parts.draw(c); if (now - hurtAt < 0.3) { const g = c.createRadialGradient(V.w / 2, V.h / 2, V.h * 0.25, V.w / 2, V.h / 2, V.h * 0.65); g.addColorStop(0, 'rgba(255,20,40,0)'); g.addColorStop(1, `rgba(255,20,40,${0.65 * (1 - (now - hurtAt) / 0.3)})`); c.fillStyle = g; c.fillRect(0, 0, V.w, V.h) }
  txt(c, S.lesson ? `Lesson ${S.lesson} of ${L.LESSONS.length}` : `${ORGANS[S.organ].name} · ${S.depth} / 15`, V.w / 2, 26, 15, '#fff0dc'); for (let i = 0; i < m.max; i++) txt(c, '♥', V.w / 2 + (i - (m.max - 1) / 2) * 21, 52, 19, i < m.hp ? '#ff6a80' : '#ffffff30')
  const n = S.cleared ? 0 : L.countdown(S), job = S.cleared ? '' : S.room === 'suture' ? `${S.stitch.filter((k) => S.thread.includes(k)).length} of ${S.stitch.length} marks on your thread` : S.room === 'chase' ? `slips away in ${18 - S.turn}` : ''; let y = 78; if (job) { txt(c, job, V.w / 2, y, 13, ROOMS[S.room].color); y += 19 }
  if (n) { const N = ORGANS[S.organ].n, verb = { lung: 'breath', gut: 'acid', heart: 'beat', nerve: 'spark', dream: 'hills turn' }[S.organ], hot = n === 1, col = hot ? '#fff' : '#ffffffa0'; for (let i = 0; i < N; i++) { c.fillStyle = i < N - n + 1 ? (hot ? '#ffcf5a' : '#ffffffb0') : '#ffffff28'; c.beginPath(); c.arc(V.w / 2 - 34 - (N - 1 - i) * 11, y, hot && i === N - 1 ? 5 : 3.5, 0, TAU); c.fill() } txt(c, hot ? `${verb} after this move` : `${verb} in ${n}`, V.w / 2 - 22, y, 13, col, 600, 'left'); y += 19 } const sq = L.squeeze(S); if (sq) { txt(c, `she squeezes in ${sq}`, V.w / 2, y, 13, sq < 3 ? '#ff6a80' : '#ffb3a0'); y += 19 } if (m.blur) txt(c, `${m.blur} free ${m.blur === 1 ? 'step' : 'steps'}`, V.w / 2, y, 13, WEAPONS.twin.color)
  const t = pk ? sum(pk) : warn ? 'That costs you health. Tap again if you mean it.' : info && now - info.t < info.d ? info.s : ''; if (t) wrap(c, t, V.w / 2, V.h - 102, warn || pk?.lost > 0 ? '#ff9aa6' : '#f7e4de', true)
}
function mapWords(c) {
  const d = Math.min(14, S.depth), act = Math.floor(d / 5), open = L.ways(S), m = S.me; txt(c, ACTS[act], V.w / 2, 28, 19, '#fff0dc', 800); for (let i = 0; i < m.max; i++) txt(c, '♥', V.w / 2 + (i - (m.max - 1) / 2) * 21, 54, 19, i < m.hp ? '#ff6a80' : '#ffffff30')
  for (let row = act * 5 + 1; row <= act * 5 + 5; row++) for (const n of nodes(row)) { const [x, y] = gfx.project(n.x, n.z, n.y + 0.25), R = ROOMS[n.n.k], live = row === S.depth + 1 && open.includes(n.i), past = row <= S.depth, was = S.path[row - 1] === n.i; if (past && !was) continue; const z = live ? 19 : 14; c.globalAlpha = live || was ? 1 : 0.72; c.fillStyle = was ? 'rgba(120,14,34,.85)' : 'rgba(14,8,18,.82)'; c.beginPath(); c.arc(x, y, z, 0, TAU); c.fill(); c.lineWidth = live ? 3 : 1.5; c.strokeStyle = was ? '#ff5f73' : R.color; c.stroke(); txt(c, ICONS[n.n.k], x, y + 1, live ? 19 : 14, was ? '#ffd0d6' : R.color); if (!past) { txt(c, R.name, x, y + z + 10, live ? 13 : 10.5, live ? '#fff' : '#ffffffa0', live ? 700 : 500); if (live && n.n.k !== 'boss') txt(c, ORGANS[n.n.o].name.toLowerCase(), x, y + z + 24, 11, '#ffffffb8', 500) } c.globalAlpha = 1 }
  const p = picked >= 0 && open.includes(picked) ? S.map[S.depth][picked] : null, t = p ? `${ROOMS[p.k].name}: ${ROOMS[p.k].pay || 'graft'}. ${p.k === 'boss' ? 'Something is in the way.' : ORGANS[p.o].text} Tap again to go.` : info && now - info.t < info.d ? info.s : 'Tap a chamber to look, twice to go.'; wrap(c, t, V.w / 2, V.h - 44, '#f7e4de', true)
}
function sum(pk) { const k = pk.ev.filter((e) => e.t === 'die' && e.k !== 'sac').length, h = pk.ev.filter((e) => e.t === 'hit').length; const b = []; if (pk.ev.some((e) => e.t === 'sutured')) b.push('the wound closes'); if (pk.ev.some((e) => e.t === 'pull')) b.push('pulls tight'); if (pk.x?.a === 'reel') b.push('reels in'); if (!h && pk.ev.some((e) => e.t === 'block')) b.push(pk.s.foes.some((f) => f.k === 'shell' && f.stun) ? 'knocks its guard aside' : 'armour holds'); if (k) b.push(`${k} ${k === 1 ? 'kill' : 'kills'}`); else if (h) b.push(`${h} ${h === 1 ? 'hit' : 'hits'}`); if (pk.ev.some((e) => e.t === 'high')) b.push('downhill'); if (pk.ev.some((e) => e.t === 'fall')) b.push('swallowed'); b.push(pk.lost > 0 ? `you lose ${pk.lost} health` : 'you are safe'); const s = pk.s; if (s.marks.some((q) => q.q === s.me.q && q.r === s.me.r && !q.web && !q.grow)) b.push('targeted next'); if (!s.cleared && s.me.hp > 0 && s.marks.length && !L.actions(s).some((x) => { const c = L.clone(s); L.act(c, x); return c.me.hp >= s.me.hp })) b.push('no safe move after'); return b.join(' · ') + (armed && !hold ? ' · tap again' : '') }

// ---------- frame ----------
let slowF = 0.016, frames = 0
function pace(raw) { if (raw > 1 || gfx.flat) { frames = 0; return } frames++; slowF = slowF * 0.92 + raw * 0.08; if (slowF < 0.027 || frames < (slowF > 0.06 ? 20 : 60)) return; if (gfx.qual > 0.4) { gfx.quality(gfx.qual * (slowF > 0.06 ? 0.6 : 0.82)); frames = 0; slowF = 0.02 } else if (slowF > 0.11 && frames > 50 && !navigator.webdriver) useFlat('3D was crawling on this phone, so here is the simple view. You can switch back on the title screen.') }
function update(dt) {
  parts.update(dt); shake *= Math.exp(-7 * dt); flash *= Math.exp(-9 * dt); if (frozen > 0) { frozen -= dt; return } now += dt; if (anim) step(dt)
  for (let i = 0; i < due.length; i++) if (now >= due[i].at) { const f = due.splice(i--, 1)[0].f; f() }
  for (let i = motes.length - 1; i >= 0; i--) { const p = motes[i]; p.t += dt; if (p.t > p.life) { motes[i] = motes[motes.length - 1]; motes.pop(); continue } p.vy -= p.g * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; const k = Math.exp(-2.4 * dt); p.vx *= k; p.vz *= k }
}
function render(dt) {
  nr = nd = 0; lights = []; const inside = S && mode === 'room'; if (inside) room(dt); else giant(dt)
  for (const p of motes) dot3(p.x, p.z, p.y, p.s * (1 - p.t / p.life * 0.6), p.c, 1 - p.t / p.life)
  const hp = S ? S.me.hp / S.me.max : 1, ph = (now * (0.75 + (1 - hp) * 0.7)) % 1, beat = Math.exp(-ph * 9) + 0.6 * Math.exp(-Math.abs(ph - 0.24) * 14) * (ph > 0.2 ? 1 : 0)
  gfx.draw({ look: look(), nr, nd, lights, beat, t: now, flash, land: !inside, br: inside ? 0 : br, dim: inside && now - inTile < 0.35 ? 1 - (now - inTile) / 0.35 : 0 }); words()
}
every((raw) => { if (document.hidden) return; pace(raw); const dt = Math.min(raw, 0.1); try { update(dt) } finally { try { render(dt) } catch (e) { if (gfx.flat) throw e; useFlat(`3D failed (${e.message}), so here is the simple view.`) } } })

// ---------- input ----------
const cv = $('#o')
// Cliffs can hide the tile behind them, so a tap goes to the nearest tile, and tiles you can use pull a little harder.
function at(x, y) { const a = px(0, 0), b = px(1, 0), u = Math.hypot(a[0] - b[0], a[1] - b[1]); let best = null; for (const [q, r] of L.CELLS) { if (S.hole.includes(L.key(q, r))) continue; const p = px(q, r), d = Math.hypot(p[0] - x, p[1] - y) / u; if (d < 0.95) { const v = d + (actionAt(q, r) ? 0 : 0.22); if (!best || v < best.v) best = { v, q, r } } } return best ? [best.q, best.r] : [99, 99] }
function track(x, y) { const [q, r] = at(x, y); if (hold.q === q && hold.r === r) return; hold.q = q; hold.r = r; hold.x = actionAt(q, r); hold.pk = hold.x ? peek(hold.x) : null; hold.t = now }
cv.addEventListener('pointerdown', (e) => {
  if (!S || busyUI) return; if (mode === 'map') { let b = null; for (const n of nodes(S.depth + 1)) if (L.ways(S).includes(n.i)) { const [x, y] = gfx.project(n.x, n.z, n.y + 0.25), d = Math.hypot(e.clientX - x, e.clientY - y); if (d < 48 && (!b || d < b.d)) b = { d, i: n.i } } if (b && b.i === picked) return go(b.i); picked = b ? b.i : -1; if (b) sfx.click(); return }
  land(); if (busyUI || S.me.hp <= 0 || S.cleared) return; const [q, r] = at(e.clientX, e.clientY), f = L.foeAt(S, q, r); if (f && !aim) say(`${FOES[f.k].name}${f.fierce ? ' (fierce, moves twice)' : ''}: ${FOES[f.k].text}`, 6); hold = { id: e.pointerId, t0: performance.now() }; track(e.clientX, e.clientY); if (hold.x && armed) { armed = null; bar() } })
cv.addEventListener('pointermove', (e) => { if (hold && hold.id === e.pointerId) track(e.clientX, e.clientY) })
cv.addEventListener('pointerup', (e) => { if (!hold || hold.id !== e.pointerId) return; const h = hold; hold = null; if (!h.x) { if ((aim || armed) && !L.foeAt(S, h.q, h.r)) { aim = false; armed = null; bar() } warn = null; return } const id = JSON.stringify(h.x) + S.turn, quick = performance.now() - h.t0 < 350; if (((h.pk.lost > 0 && quick) || (h.x.a === 'reel' && quick)) && warn !== id) { warn = id; if (h.x.a === 'reel') { armed = h.pk; bar() } sfx.click(); return } perform(h.x) })
cv.addEventListener('pointercancel', () => { hold = null })

// ---------- title ----------
function title() { S = null; mode = 'title'; hide(); busyUI = true; bar(); const b = save.get('best', 0), run = save.get('run3', null); $('#best').textContent = b ? `Deepest ${b} · she woke ${save.get('wins', 0)}× · ${save.get('pairs', []).length}/21 weapon pairs · ${save.get('ends', []).length}/4 endings · ${save.get('mem', []).length}/6 memories` : ''; $('#resume').hidden = !run; if (run) $('#resume').textContent = `Continue · ${run.S.depth ? 'chamber ' + run.S.depth : 'the way in'}`; $('#view').textContent = gfx.flat ? 'View: simple' : 'View: 3D'; $('#title').hidden = false }
function choose() {
  hide(); mode = 'title'; S = null; bar(); busyUI = true; const h = $('#arms-list'), won = save.get('pairs', []); let sel = [...arms]; const goB = $('#arms-go')
  const draw = () => { h.innerHTML = ''; for (const w in WEAPONS) { const b = document.createElement('button'); b.style.setProperty('--c', WEAPONS[w].color); b.className = sel.includes(w) ? 'on' : ''; b.innerHTML = `<b>${WEAPONS[w].icon} ${WEAPONS[w].name}</b>${WEAPONS[w].step}`; b.onclick = () => { sel = sel.includes(w) ? sel.filter((x) => x !== w) : [...sel, w].slice(-2); sfx.click(); draw() }; h.appendChild(b) } goB.disabled = sel.length !== 2; goB.textContent = sel.length === 2 ? (won.includes([...sel].sort().join('+')) ? 'Go in (already mastered)' : 'Go in') : 'Pick two' }
  const nb = $('#night'), top = save.get('night', 0); night = Math.min(night || top, top); const nt = () => { nb.hidden = !top; nb.textContent = night ? `Nightmare ${night} of ${top}` : 'Nightmare off'; $('#rules').innerHTML = L.NIGHTS.slice(0, night).reverse().join('<br>') }; nb.onclick = () => { night = (night + 1) % (top + 1); sfx.click(); nt() }; nt()
  goB.onclick = () => { arms = sel; save.set('arms', arms); start() }; draw(); $('#arms').hidden = false
}
const teach = () => { daily = false; S = L.lesson(0); arrive() }
function resume() { const r = save.get('run3', null); if (!r) return; S = r.S; daily = r.daily; if (!S.depth || (S.cleared && S.taken)) return toMap(); mode = 'room'; hide(); inTile = now - 0.5; rope = []; black = []; due = []; queue = []; hv.set(S.h); bar(); if (S.cleared) cleared() }
$('#play').onclick = () => (save.get('taught3', false) ? choose() : teach())
$('#lessons').onclick = teach; $('#skip').onclick = choose
$('#daily').onclick = () => start(dailySeed(41) >>> 0 || 1)
$('#resume').onclick = resume
$('#how').onclick = () => { $('#help').hidden = false; $('#help-close').onclick = () => { $('#help').hidden = true } }
$('#again').onclick = choose; $('#to-title').onclick = title
$('#view').onclick = () => { const f = !gfx.flat; save.set('flat', f); if (f) useFlat(); else try { drops = 0; useSolid() } catch (e) { useFlat('No 3D on this phone.') } title() }
$('#mute').onclick = (e) => { e.currentTarget.textContent = sfx.toggle() ? '🔇' : '🔊' }
$('#mute').textContent = sfx.muted ? '🔇' : '🔊'
Object.assign(gfx.cam, { yaw: 0.3, pitch: 0.6, dist: 70, tz: -4 }); title()
window.__lunge = { get S() { return S }, set S(v) { S = v; bar() }, L, get gfx() { return gfx }, get mode() { return mode }, get busy() { return !!anim || busyUI }, perform, start, arrive, teach, cleared, toMap, go, over, bar, land, save, useFlat, tilePx: (q, r) => px(q, r, 0.05), nodePx: (i) => { const n = nodes(S.depth + 1)[i]; return gfx.project(n.x, n.z, n.y + 0.25) } }
