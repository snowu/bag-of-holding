import { $, fullCanvas, loop, dailySeed, store, Particles, Shake, sfx, tone, buzz, offline, installButton, clamp, ease } from '../shared/core.js'
import { renderMap } from '../shared/map.js'
import * as T from './sim.js'
import * as U from './run.js'

offline('../')
installButton($('#install'))
const save = store('threefold-2'), { N, DIR, ASPECTS, FOES, BOONS, GOALS } = T, { ACTS, KINDS } = U
const TAU = Math.PI * 2, ROMAN = ['I', 'II', 'III']

// R: the climb, saved after every beat. G: the room on screen.
let R = null, G = null, now = 0, phase = 'title', anim = null, aimSkill = false, hold = null, note = null, rewind = null, fore = null, replay = null, waitTo = 0
const parts = new Particles(), shake = new Shake(), col = (a) => ASPECTS[a].color, S0 = () => ACTS[R ? R.act : 0]
const candles = (n) => (n > 0 ? '🕯️'.repeat(n) : 'no candles left')

// ---------- rooms, built ahead while you look at the map ----------
let worker = null, busy = null, queue = [], jid = 0
const built = new Map()
function pump() { if (busy || !queue.length) return; busy = queue.shift(); worker.postMessage({ id: busy.id, spec: busy.spec }) }
function order(spec, urgent) {
  const k = JSON.stringify(spec); const old = built.get(k)
  if (old) { if (urgent) { const j = queue.findIndex((q) => q.k === k); if (j > 0) queue.unshift(...queue.splice(j, 1)) } return old }
  if (!worker) { worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); worker.onmessage = ({ data }) => { const b = busy; busy = null; b.res(data); pump() } }
  const p = new Promise((res) => { const j = { id: ++jid, spec, k, res }; urgent ? queue.unshift(j) : queue.push(j) }); built.set(k, p); pump(); return p
}

// ---------- the climb ----------
const keep = () => { if (R && !R.lesson) save.set('run', R) }
function newRun(crew, lateN, daily) {
  const seed = daily ? dailySeed(31) : (Math.random() * 2 ** 31) | 0
  R = { v: 2, seed, daily, late: lateN, act: 0, crew: [...crew], up: {}, taken: [], candles: lateN >= 2 ? 3 : 4, sand: 0, rooms: 0, par: 0, chords: 0, stage: 'map', path: [], at: { layer: -1, i: 0 } }
  R.map = U.newMap(seed); meet(crew); queue = []; built.clear(); mapView()
}
const meet = (l) => save.set('met', [...new Set([...save.get('met', U.BASE), ...l])])
function mapView() {
  R.stage = 'map'; keep(); phase = 'map'; G = null; hide(); bar()
  $('#map-title').textContent = `${ROMAN[R.act]} · ${S0().name}`; $('#map-text').textContent = `${candles(R.candles)}  ⏳ ${R.sand}`
  const kinds = {}; for (const k in KINDS) kinds[k] = KINDS[k]
  renderMap($('#map-host'), R.map, R.at, kinds, pickNode, R.path)
  $('#map-crew').innerHTML = R.crew.map((a) => `<b style="color:${col(a)}">${ASPECTS[a].name}</b>`).join(' · ') + (R.taken.length ? `<br>${R.taken.join(' · ')}` : '') + `<br>${Object.values(KINDS).filter((k) => k.prize).map((k) => `${k.icon} ${k.prize}`).join(' · ')}`
  $('#map').hidden = false; const o = $('#map-host .open'); o?.scrollIntoView({ block: 'center' })
  R.map[R.at.layer + 1].forEach((n, i) => { if ((R.at.layer < 0 || R.map[R.at.layer][R.at.i].next.includes(i)) && n.type !== 'shop') order(U.specOf(R, R.at.layer + 1, i, n.type)) })
}
let going = null
async function pickNode(layer, i) {
  if (phase !== 'map') return
  const type = R.map[layer][i].type; sfx.click(); R.at = { layer, i }; R.path[layer] = i
  if (type === 'shop') { R.stage = 'shop'; R.stock = null; return shop() }
  phase = 'winding'; const my = (going = {}), spec = U.specOf(R, layer, i, type)
  show('Winding the clock', 'Something on the other side is getting into position.', [])
  const b = await order(spec, true); if (going !== my) return
  R.stage = 'room'; R.room = { type, room: b.room, way: b.way, order: [], recs: [], cur: null }; keep(); enter()
}
function enter() { // from R.room, which may be half played
  const q = R.room; G = { type: q.type, room: T.unpack(q.room), way: q.way, order: [...q.order], recs: q.recs.map((r) => [...r]), cur: null, seenAt: now }
  G.T = G.room.T; hide(); anim = null; replay = null; phase = 'choose'; G.view = bare()
  if (q.cur) { start(q.cur.a, q.cur.i); for (const a of q.cur.rec) push(a); G.view = top(); if (top().beat >= G.T) phase = 'ended'; look(); bar(); return }
  bar(); intro()
}
function intro() {
  if (R.lesson != null) return say(U.LESSONS[R.lesson].say, 99)
  const goal = G.room.goal, g = GOALS[goal], boss = G.room.foes.find((f) => FOES[f.k].boss)
  if (boss) return say(`${FOES[boss.k].name}. ${FOES[boss.k].text}`, 9)
  if (goal !== 'slay' && !save.get('goal-' + goal, false)) { save.set('goal-' + goal, true); return say(`${g.name}. ${g.text}`, 12) }
  const fresh = [...new Set(G.room.foes.map((f) => f.k))].find((k) => !save.get('foe-' + k, false))
  if (fresh) { save.set('foe-' + fresh, true); say(`${FOES[fresh].name}: ${FOES[fresh].text}`, 8) } else say(goal === 'slay' ? 'Who goes first?' : g.text, 6)
}
const say = (s, d = 3) => { note = { s, t: now, d } }
const top = () => G.cur.hist.at(-1).s, me = () => top().selves[G.cur.i]
const bare = () => { const s = T.clone(G.room); for (const a of G.order) T.addSelf(s, a); return s }
function store2() { if (!R || !R.room || !G) return; R.room.order = G.order; R.room.recs = G.recs; R.room.cur = G.cur && { a: G.cur.a, i: G.cur.i, rec: G.cur.rec }; keep() }

function start(a, i) { const l = [...G.order]; l[i] = a; const s = T.clone(G.room); for (const o of l) T.addSelf(s, o); G.cur = { a, i, rec: [], hist: [{ s, ev: [] }] }; G.view = s; phase = 'play'; aimSkill = false; waitTo = 0 }
function choose(a) {
  if (phase !== 'choose' || G.order.includes(a)) return
  start(a, G.order.length); voice(a, 0); look(); bar(); store2()
  const L = R.lesson != null && U.LESSONS[R.lesson]; say(L ? (G.order.length ? L.then : L.say) : `${ASPECTS[a].skill}: ${ASPECTS[a].text}`, L ? 99 : 5)
}
const actsAt = (b, mine) => { const l = G.recs.map((r) => r[b] || 'w'); l[G.cur.i] = mine; return l }
function push(a) { const from = top(), s = T.clone(from), ev = T.beat(s, actsAt(from.beat, a)); G.cur.rec.push(a); G.cur.hist.push({ s, ev }); return { a: from, b: s, ev } }
function peek(a) { const s = T.clone(top()), ev = T.beat(s, actsAt(top().beat, a)); return { s, ev, fore: forecast(s) } }
// Where the past selves will go if you do nothing more. Trouble shows up here first.
function forecast(from) {
  const s = T.clone(from), out = s.selves.map((u) => (u.i !== G.cur.i && u.hp > 0 ? { i: u.i, a: u.a, p: [[u.x, u.y]], fall: false } : null))
  while (s.beat < G.T && !T.won(s)) { T.beat(s, actsAt(s.beat, 'w')); for (const u of s.selves) { const o = out[u.i]; if (!o || o.fall) continue; const [x, y] = o.p.at(-1); if (x !== u.x || y !== u.y) o.p.push([u.x, u.y]); if (u.hp <= 0) o.fall = true } }
  return out.filter(Boolean)
}
const look = () => { fore = phase === 'play' && G.cur ? forecast(top()) : null }
function actionFor(x, y) {
  const u = me(), dx = x - u.x, dy = y - u.y, A = ASPECTS[u.a], ready = u.cd <= 1
  if (!T.inside(x, y)) return null
  if (!dx && !dy) return aimSkill && !A.dirs ? 's' : 'w'
  if (dx && dy) return null
  const d = dx > 0 ? 1 : dx < 0 ? 3 : dy > 0 ? 2 : 0, far = Math.abs(dx + dy), c = T.at(top(), x, y)
  if (aimSkill && A.dirs) return 's' + d
  if (far === 1) return c === T.WALL || c === T.PIT ? null : 'm' + d
  return A.dirs && ready && (T.foeAt(top(), x, y) || (u.a === 'reach' && c === T.BELL)) ? 's' + d : null
}
function commit(a) {
  if (phase !== 'play' || anim) return
  const m = push(a); aimSkill = false; fore = null
  anim = { ...m, t0: now, dur: 0.2, played: false }; tick(m.a, actsAt(m.a.beat, a)); bar(); store2()
}
// Every self has a voice. As loops stack, the replayed moves turn into harmony.
const VOICE = { edge: [523, 'triangle'], reach: [392, 'sine'], ward: [196, 'triangle'], ember: [262, 'sawtooth'], hook: [330, 'square'], veil: [440, 'sine'], still: [587, 'sine'], choir: [294, 'triangle'] }
function voice(a, n, v = 1) { const [f, type] = VOICE[a]; tone({ type, f: f * Math.pow(2, [0, 2, 4, 7, 9, 12][n % 6] / 12), d: 0.32, v: (type === 'sine' || type === 'triangle' ? 0.16 : 0.05) * v }) }
function tick(s, acts) { tone({ noise: true, f: 3200, d: 0.03, v: 0.12, filter: 'highpass' }); acts.forEach((x, i) => { if (x && s.selves[i]?.hp > 0) voice(s.selves[i].a, x === 'w' ? 0 : x[0] === 's' ? 5 : 1 + +x[1], x === 'w' ? 0.35 : 1) }) }
function undo(to) {
  if (!G?.cur || anim || !['play', 'ended'].includes(phase)) return
  waitTo = 0
  if (!G.cur.rec.length) { if (G.order.length >= 3 || G.cur.i < G.order.length) return; G.cur = null; phase = 'choose'; G.view = bare(); look(); bar(); store2(); return }
  do { G.cur.rec.pop(); G.cur.hist.pop() } while (G.cur.rec.length && (to != null ? G.cur.rec.length > to : me().hp <= 0))
  G.view = top(); phase = 'play'; tone({ type: 'sine', f: 700, f2: 350, d: 0.12, v: 0.12 }); look(); bar(); store2()
}
function settle() {
  const s = top(); G.view = s
  if (T.won(s)) return win()
  if (s.beat >= G.T) { waitTo = 0; phase = 'ended'; say(lastLoop() ? 'The minute is spent, and so are your loops. You can still take beats back.' : 'The minute is spent. Rewind it and send someone to help.', 6); bar(); return }
  if (me().hp <= 0) { if (!waitTo) say(`${ASPECTS[G.cur.a].name} falls. Someone can still change that.`, 4); commit('w'); return }
  if (waitTo > s.beat) { commit('w'); return }
  look(); bar()
}
const lastLoop = () => G.cur.i < G.order.length || G.order.length + 1 >= Math.min(3, R.crew.length)
function doRewind() {
  if (phase !== 'ended') return
  rewind = { hist: G.cur.hist.map((h) => h.s), t0: now, dur: 0.055 * G.cur.hist.length + 0.35 }; phase = 'rewind'; bar(); whoosh()
}
function whoosh() { for (let i = 0; i < 9; i++) tone({ type: 'sine', f: 900 - i * 80, f2: 400 - i * 20, d: 0.09, v: 0.1, delay: i * 0.06 }); tone({ noise: true, f: 400, f2: 5000, d: 0.7, v: 0.16, filter: 'bandpass', q: 3 }); buzz(40) }
function endRewind() {
  rewind = null; const spent = lastLoop(); G.order[G.cur.i] = G.cur.a; G.recs[G.cur.i] = G.cur.rec; G.cur = null; G.view = bare(); fore = null
  phase = spent ? 'failed' : 'choose'; store2(); bar(); if (spent) failed(); else if (R.lesson == null) say('Who helps?', 3)
}

// ---------- out of loops ----------
function failed() {
  phase = 'failed'; bar()
  if (R.lesson != null) { G.order = []; G.recs = []; G.view = bare(); phase = 'choose'; say('Not quite. Have the whole minute again. ' + U.LESSONS[R.lesson].say, 99); return bar() }
  if (R.candles <= 0) return over(false)
  const pay = (f) => () => { R.candles--; tone({ type: 'sine', f: 300, f2: 90, d: 0.5, v: 0.2 }); hide(); f() }
  show('Out of loops', `Burn a candle for another go? ${candles(R.candles)}`, [
    ...G.order.map((a, i) => ({ html: `<b>Relive <span style="color:${col(a)}">${ASPECTS[a].name}</span></b>Play this one again. The other two keep their loops.`, on: pay(() => { start(a, i); say(`${ASPECTS[a].name}, once more.`, 3); look(); bar(); store2() }) })),
    { html: '<b>Wipe the minute clean</b>Three fresh loops, any selves you like.', on: pay(() => { G.order = []; G.recs = []; G.view = bare(); phase = 'choose'; bar(); store2() }) },
    ...(G.way && G.way.selves > 1 ? [{ html: `<b>Ask the tower to go first</b>It plays its own <span style="color:${col(G.way.order[0])}">${ASPECTS[G.way.order[0]].name}</span>. You play the rest.`, on: pay(() => { G.order = [G.way.order[0]]; G.recs = [[...G.way.recs[0]]]; G.view = bare(); phase = 'choose'; say('One loop is already in there. Work out what it is for.', 6); bar(); store2() }) }] : []),
    ...(G.way ? [{ html: '<b>Watch the tower solve it</b>Then move on, without the prize.', on: pay(watch) }] : []),
  ])
}
function watch() {
  const w = G.way; G.order = [...w.order]; G.recs = w.recs.map((r) => [...r]); G.cur = null; const s = bare(), h = [{ s, ev: [] }]
  let q = s; while (!T.won(q) && q.beat < G.T) { const n = T.clone(q), ev = T.beat(n, G.recs.map((r) => r[q.beat] || 'w')); h.push({ s: n, ev }); q = n }
  R.stage = 'skip'; R.room = null; keep(); startReplay(h, 0.5, () => { nextStop() }, 'The tower’s way')
}

// ---------- won: the whole minute, at full speed ----------
function win() {
  phase = 'won'; waitTo = 0; bar(); fore = null; const last = top(), used = G.cur.i < G.order.length ? G.order.length : G.order.length + 1, h = G.cur.hist, L = R.lesson
  if (L == null) {
    const par = G.way ? G.way.selves : 3, left = G.T - last.beat, ch = Math.min(4, last.chords), good = used <= par, sand = 3 + left + ch + (good ? 3 : 0) + (R.up.gild ? 2 : 0) + (G.type === 'elite' ? 8 : 0)
    R.rooms++; R.chords += last.chords; if (good) R.par++; R.sand += sand; R.stage = 'prize'; R.won = { type: G.type, good, used, par, left, ch, sand }; R.room = null
    save.set('best', Math.max(save.get('best', 0), R.act * U.LAYERS + R.at.layer + 1)); keep()
  }
  sfx.win(); shake.add(7)
  setTimeout(() => { if (phase === 'won') startReplay(h, 0.19, L != null ? nextLesson : prize, used > 1 ? 'All at once' : '') }, 700)
}
function startReplay(h, dur, then, title) { whoosh(); phase = 'replay'; bar(); replay = { h, k: 0, dur, then, title, at: now + 0.45, end: 0 }; G.view = h[0].s; anim = null; note = null }
function replayStep() {
  const q = replay; if (anim || now < q.at) return
  if (q.k >= q.h.length - 1) { if (!q.end) { q.end = now + 0.8; [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'triangle', f, d: 0.7, v: 0.12, delay: i * 0.05 })) } else if (now > q.end) skipReplay(); return }
  const a = q.h[q.k], b = q.h[++q.k], last = q.k === q.h.length - 1; anim = { a: a.s, b: b.s, ev: b.ev, t0: now, dur: last ? q.dur * 2.6 : q.dur, played: false }; q.at = now + q.dur * 1.25
  tone({ type: 'sine', f: 130, f2: 45, d: 0.14, v: 0.3 }); tick(a.s, b.s.did)
}
function skipReplay() { const f = replay.then; replay = null; anim = null; f() }
function prize() {
  const w = R.won, done = () => { R.won = null; nextStop() }
  const line = `⏳ +${w.sand}: ${w.left} ${w.left === 1 ? 'beat' : 'beats'} to spare${w.ch ? `, ${w.ch} ${w.ch === 1 ? 'chord' : 'chords'}` : ''}${w.used < w.par ? `, and ${w.used} ${w.used === 1 ? 'self' : 'selves'} where the tower needed ${w.par}` : w.good ? `, and only ${w.used} ${w.used === 1 ? 'self' : 'selves'}, like the tower` : `. The tower did it with ${w.par}`}.`
  phase = 'prize'; bar()
  if (w.type === 'flame') { if (R.candles < 6) { R.candles++; return show('The altar is lit', line, [{ html: `<b>${candles(R.candles)}</b>You take a light from it.`, on: done }]) } R.sand += 6; return show('The altar is lit', line, [{ html: '<b>⏳ 6 more sand</b>You cannot carry another candle.', on: done }]) }
  const o = w.type === 'bells' && R.crew.length < 5 ? U.strangers(R, 2, 5) : []
  if (o.length) return show('Somebody heard the bells', line, [...o.map((a) => ({ html: selfCard(a), on: () => { R.crew.push(a); meet([a]); sfx.power(); done() } })), { html: '<b>Just the sand</b>⏳ 5 more, and the crew you have.', on: () => { R.sand += 5; done() } }])
  if (w.type === 'boss' && !w.paid) { w.paid = true; if (R.candles < 6) R.candles++; if (R.act === 2) { R.won = null; return over(true) } }
  show(w.type === 'boss' ? 'The keeper stops. +1 candle' : 'Room cleared', line, U.offers(R, w.good ? 4 : 3, 1).map((b) => ({ html: boonCard(b), on: () => { take(b); done() } })))
}
const selfCard = (a) => `<b style="color:${col(a)}">${ASPECTS[a].name}</b>${ASPECTS[a].skill}. ${ASPECTS[a].text}`
const boonCard = (b, cost) => `<b>${b.for ? `<span class="dot" style="background:${col(b.for)}"></span>` : ''}${b.name}<i style="color:${b.for ? col(b.for) : '#aaa'}">${cost ? `⏳ ${cost}` : b.for ? ASPECTS[b.for].name : 'all'}</i></b>${b.text}`
function take(b) { R.up[b.id] = (R.up[b.id] || 0) + 1; R.taken.push(b.name); sfx.power() }
function nextStop() {
  if (R.at.layer === U.LAYERS - 1) { if (R.act === 2) return over(true); R.act++; R.map = U.newMap(R.seed + R.act * 4243); R.at = { layer: -1, i: 0 }; R.path = []; sfx.power(); mapView(); $('#map-text').textContent += ` · ${S0().line}`; return }
  mapView()
}
function shop() {
  phase = 'shop'; G = null; bar(); if (!R.stock) R.stock = [...U.offers(R, 3, 9).map((b) => ({ b: b.id, c: 9 })), { candle: 1, c: 8 }, ...(R.crew.length < 5 ? U.strangers(R, 1, 8).map((a) => ({ a, c: 10 })) : [])]; keep()
  show('The Winder', `“Everything here runs down. I sell the opposite.” ⏳ ${R.sand} · ${candles(R.candles)}`, [...R.stock.map((o) => {
    const html = o.b ? boonCard(BOONS.find((b) => b.id === o.b), o.c) : o.a ? selfCard(o.a).replace('</b>', `<i>⏳ ${o.c}</i></b>`) : `<b>A candle<i>⏳ ${o.c}</i></b>One more chance to relive a loop.`
    return { html, off: R.sand < o.c || (o.candle && R.candles >= 6), on: () => { R.sand -= o.c; if (o.b) take(BOONS.find((b) => b.id === o.b)); else if (o.a) { R.crew.push(o.a); meet([o.a]); sfx.power() } else { R.candles++; sfx.pickup() } R.stock.splice(R.stock.indexOf(o), 1); shop() } }
  }), { html: '<b>Climb on</b>', on: () => { R.stock = null; nextStop() } }])
}
function over(win) {
  phase = 'over'; G = null; save.del('run'); bar(); if (win) { save.set('wins', save.get('wins', 0) + 1); if (!R.daily) save.set('late', Math.max(save.get('late', 0), Math.min(U.LATE.length, R.late + 1))); sfx.win() } else sfx.lose()
  $('#over-title').textContent = win ? 'Midnight, at last' : 'No light left'
  $('#over-text').innerHTML = `${win ? 'The hand falls. The bell rings. Somewhere below, a city that has waited all night breathes out. For a moment there are three of you on the landing, and then, as is usual, one.' : `The stairs go dark in ${ACTS[R.act].name}. The minute goes round without you.`}<br><br>${R.rooms} rooms · ${R.par} solved as well as the tower · ${R.chords} chords${R.taken.length ? '<br>' + R.taken.join(' · ') : ''}${win && !R.daily && R.late < U.LATE.length ? `<br><br>Late hour ${R.late + 1} is open: ${U.LATE[R.late]}` : ''}`
  hide(); $('#over').hidden = false
}

// ---------- lessons ----------
function teach(i) { R = { lesson: i, act: 0, crew: U.LESSONS[i].crew, up: {}, candles: 0, sand: 0 }; const room = U.lesson(i); R.room = { type: 'hunt', room: T.pack(room), way: null, order: [], recs: [], cur: null }; enter() }
function nextLesson() { if (R.lesson + 1 < U.LESSONS.length) return teach(R.lesson + 1); endLessons() }
function endLessons() { save.set('taught', true); G = null; R = null; crew() }

// ---------- DOM ----------
function hide() { for (const o of document.querySelectorAll('.overlay')) o.hidden = true }
function show(title, text, list) {
  hide(); $('#pick-title').textContent = title; $('#pick-text').textContent = text
  const h = $('#pick-list'); h.innerHTML = ''; let gone = false
  for (const o of list) { const b = document.createElement('button'); b.className = 'choice'; b.innerHTML = o.html; b.disabled = !!o.off; b.onclick = () => { if (gone) return; gone = true; sfx.click(); o.on() }; h.appendChild(b) }
  $('#pick').hidden = false; $('#pick').scrollTop = 0
}
function bar() {
  const h = $('#bar'); h.innerHTML = ''; h.hidden = !['choose', 'play', 'ended'].includes(phase)
  const add = (html, on, cls = '', c, dis) => { const b = document.createElement('button'); b.innerHTML = html; b.className = cls; if (c) b.style.setProperty('--c', c); b.disabled = !!dis; b.onclick = on; h.appendChild(b); return b }
  if (phase === 'choose') { for (const a of R.crew) if (!G.order.includes(a)) add(`<b>${ASPECTS[a].name}</b><small>${ASPECTS[a].skill}</small>`, () => choose(a), 'self', col(a)); if (R.lesson != null) add('Skip<small>lessons</small>', endLessons) }
  if (phase === 'play') {
    const u = me(), A = ASPECTS[u.a], ready = u.cd <= 1
    add('Undo', () => undo(), '', null, !G.cur.rec.length && G.cur.i < G.order.length)
    add(`${A.skill}<small>${ready ? (A.dirs ? (aimSkill ? 'pick a direction' : 'tap, then aim') : 'ready') : `in ${u.cd - 1}`}</small>`, () => { if (anim) return; if (A.dirs) { aimSkill = !aimSkill; bar() } else commit('s') }, aimSkill ? 'on' : 'self', col(u.a), !ready)
    const w = add('Wait<small>hold: to the end</small>', () => { if (!w.held) commit('w') }); let t; w.onpointerdown = () => { w.held = false; t = setTimeout(() => { if (phase !== 'play' || anim) return; w.held = true; waitTo = G.T; commit('w') }, 420) }; w.onpointerup = w.onpointerleave = () => clearTimeout(t)
  }
  if (phase === 'ended') { add('Undo<small>take back a beat</small>', () => undo()); add(lastLoop() ? 'Out of loops<small>burn a candle?</small>' : 'Rewind<small>send someone to help</small>', doRewind, 'go') }
}

// ---------- drawing ----------
let V, S = 48, ox = 0, oy = 0
V = fullCanvas($('#c'), (v) => { S = Math.min((v.w - 20) / N, (v.h - 304) / N, 78); ox = (v.w - S * N) / 2; oy = 78 + Math.max(0, (v.h - 304 - S * N) / 2) })
const ctx = V.ctx, C = (x, y) => [ox + (x + 0.5) * S, oy + (y + 0.5) * S]
const stars = Array.from({ length: 70 }, (_, i) => [((i * 7919) % 997) / 997, ((i * 6101) % 991) / 991, (i % 3) + 1])
const GATE = ['#e8c766', '#8fd0ff']
function box(c, x, y, s, r, line) { c.beginPath(); c.roundRect(x - s / 2, y - s / 2, s, s, r); line ? c.stroke() : c.fill() }
function txt(c, s, x, y, size, weight = 700) { c.font = `${weight} ${size}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y) }
const disc = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill() }
function dial(c, x, y, r, a, alpha = 0.1) {
  c.save(); c.translate(x, y); c.strokeStyle = `rgba(232,223,200,${alpha})`; c.lineWidth = 1.5
  for (const k of [1, 0.93]) { c.beginPath(); c.arc(0, 0, r * k, 0, TAU); c.stroke() }
  for (let i = 0; i < 60; i++) { const k = i / 60 * TAU, l = i % 5 ? 0.96 : 0.86; c.beginPath(); c.moveTo(Math.cos(k) * r * l, Math.sin(k) * r * l); c.lineTo(Math.cos(k) * r, Math.sin(k) * r); c.stroke() }
  c.lineWidth = 4; c.lineCap = 'round'; for (const [ang, len] of [[a, 0.8], [a / 12 - 0.1, 0.5]]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(ang - Math.PI / 2) * r * len, Math.sin(ang - Math.PI / 2) * r * len); c.stroke() }
  c.restore()
}
function fire(c, x, y, z, hot = 0) { c.save(); c.translate(x, y); for (const [k, q] of [[1, hot > 0.7 ? '#ff4a4a' : '#ff8a3c'], [0.62, '#ffd76a'], [0.3, '#fff6d8']]) { const w = z * k, f = Math.sin(now * 11 + k * 9) * z * 0.08; c.fillStyle = q; c.beginPath(); c.moveTo(f, -w * 1.5); c.quadraticCurveTo(w * 0.9, -w * 0.3, w * 0.55, w * 0.35); c.quadraticCurveTo(0, w * 0.75, -w * 0.55, w * 0.35); c.quadraticCurveTo(-w * 0.9, -w * 0.3, f, -w * 1.5); c.fill() } c.restore() }
function glow(c, x, y, r, color, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, color.slice(0, 7) + '00'); c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalAlpha = 1 }
function floor(c, B) {
  const P = S0()
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const [X, Y] = C(x, y), q = B.g[y * N + x], born = ease.outCubic(clamp((now - G.seenAt - (x + y) * 0.025) * 4, 0, 1)), z = S * 0.94 * born; if (z <= 0) continue
    if (q === T.WALL) { c.fillStyle = '#0a0b15'; box(c, X, Y + 3, z, 7); c.fillStyle = P.wall[0]; box(c, X, Y - S * 0.13, z, 7); c.fillStyle = P.wall[1]; box(c, X, Y - S * 0.13, z * 0.72, 5); continue }
    if (q === T.PIT) { c.fillStyle = '#04050b'; box(c, X, Y, z, 9); c.strokeStyle = P.wall[0]; c.lineWidth = 1.5; box(c, X, Y, z * 0.92, 9, true); c.fillStyle = '#ffffff18'; disc(c, X + Math.sin(x * 9 + y) * S * 0.2, Y + Math.cos(y * 7) * S * 0.2, 1.3); disc(c, X - S * 0.12, Y + Math.sin(x * 5) * S * 0.2, 0.9); continue }
    c.fillStyle = '#0d0f1c'; box(c, X, Y + 3, z, 7); c.fillStyle = P.tile[(x + y) % 2]; box(c, X, Y, z, 7)
    if (q === T.CRACK) { c.strokeStyle = '#0009'; c.lineWidth = 2; c.beginPath(); c.moveTo(X - S * 0.36, Y - S * 0.12); c.lineTo(X - S * 0.08, Y + S * 0.05); c.lineTo(X + S * 0.05, Y - S * 0.2); c.lineTo(X + S * 0.36, Y - S * 0.28); c.moveTo(X - S * 0.08, Y + S * 0.05); c.lineTo(X - S * 0.16, Y + S * 0.36); c.moveTo(X + S * 0.05, Y - S * 0.2); c.lineTo(X + S * 0.24, Y + S * 0.32); c.stroke() }
  }
  for (const p of B.plates) { const [X, Y] = C(p.x, p.y), on = T.selfAt(B, p.x, p.y) || T.foeAt(B, p.x, p.y); c.fillStyle = GATE[p.g] + (on ? 'aa' : '33'); box(c, X, Y, S * 0.66, p.g ? S * 0.33 : 6); c.strokeStyle = GATE[p.g]; c.lineWidth = 2.5; box(c, X, Y, S * 0.66, p.g ? S * 0.33 : 6, true) }
  for (const t of B.gates) {
    const [X, Y] = C(t.x, t.y), open = B.g[t.y * N + t.x] === T.OPEN; c.strokeStyle = GATE[t.g]; c.lineCap = 'round'
    if (open) { c.lineWidth = 4; for (const q of [-1, 1]) { c.beginPath(); c.moveTo(X + q * S * 0.42, Y - S * 0.4); c.lineTo(X + q * S * 0.42, Y + S * 0.4); c.stroke() } } else { c.fillStyle = '#0a0b15'; box(c, X, Y, S * 0.94, 7); c.lineWidth = 5; for (let i = -1.5; i <= 1.5; i++) { c.beginPath(); c.moveTo(X + i * S * 0.24, Y - S * 0.36); c.lineTo(X + i * S * 0.24, Y + S * 0.36); c.stroke() } c.lineWidth = 3; c.beginPath(); c.moveTo(X - S * 0.42, Y); c.lineTo(X + S * 0.42, Y); c.stroke(); c.fillStyle = GATE[t.g]; t.g ? disc(c, X, Y, S * 0.12) : box(c, X, Y, S * 0.2, 2) }
  }
  if (B.altar) { const [X, Y] = C(...B.altar); glow(c, X, Y, S * 1.3, '#ffb35c', 0.3 + 0.1 * Math.sin(now * 3)); c.fillStyle = '#d8c9a4'; c.beginPath(); c.moveTo(X - S * 0.32, Y - S * 0.12); c.lineTo(X + S * 0.32, Y - S * 0.12); c.lineTo(X + S * 0.18, Y + S * 0.08); c.lineTo(X + S * 0.22, Y + S * 0.34); c.lineTo(X - S * 0.22, Y + S * 0.34); c.lineTo(X - S * 0.18, Y + S * 0.08); c.fill(); if (B.done) fire(c, X, Y - S * 0.22, S * 0.3) }
  for (const b of B.bells) { const [X, Y] = C(b.x, b.y), lit = b.r >= 0 && b.r === B.beat - 1; c.save(); c.translate(X, Y - S * 0.28); if (lit) c.rotate(Math.sin(now * 18) * 0.3); c.fillStyle = lit ? '#fff3b0' : '#e8c766'; c.beginPath(); c.moveTo(-S * 0.1, 0); c.quadraticCurveTo(-S * 0.26, S * 0.1, -S * 0.27, S * 0.42); c.lineTo(-S * 0.36, S * 0.54); c.lineTo(S * 0.36, S * 0.54); c.lineTo(S * 0.27, S * 0.42); c.quadraticCurveTo(S * 0.26, S * 0.1, S * 0.1, 0); c.fill(); disc(c, 0, S * 0.6, S * 0.08); c.fillStyle = '#0003'; c.fillRect(-S * 0.28, S * 0.36, S * 0.56, 3); c.restore() }
}
function paths(c, F, alpha) {
  for (const o of F) {
    if (o.p.length < 2 && !o.fall) continue
    const j = (o.i - 1) * S * 0.09; c.globalAlpha = alpha; c.strokeStyle = c.fillStyle = col(o.a); c.lineWidth = 2.5; c.setLineDash([1, 6]); c.lineCap = 'round'; c.beginPath(); o.p.forEach(([x, y], i) => { const [X, Y] = C(x, y); i ? c.lineTo(X + j, Y + j) : c.moveTo(X + j, Y + j) }); c.stroke(); c.setLineDash([])
    const [X, Y] = C(...o.p.at(-1)); if (o.fall) { c.globalAlpha = 1; c.fillStyle = '#ff5a6e'; txt(c, '✕', X + j, Y + j, S * 0.42) } else disc(c, X + j, Y + j, 4.5); c.globalAlpha = 1
  }
}
function promise(c, B, soft) {
  for (const m of B.marks) { const f = B.foes.find((o) => o.id === m.f); if (!f || f.hp <= 0 || f.daze || f.down) continue; const [X, Y] = C(m.x, m.y), k = 0.24 + 0.08 * Math.sin(now * 7); if (T.at(B, m.x, m.y) === T.WALL) continue
    if (soft) { c.strokeStyle = 'rgba(255,120,120,.9)'; c.lineWidth = 1.5; c.setLineDash([4, 4]); box(c, X, Y, S * 0.86, 7, true); c.setLineDash([]); continue }
    c.fillStyle = `rgba(255,70,80,${m.line ? k * 0.75 : k + 0.1})`; box(c, X, Y, S * 0.94, 7); c.strokeStyle = 'rgba(255,120,120,.75)'; c.lineWidth = 1.5; if (!m.line) c.stroke(); else { c.save(); c.translate(X, Y); c.rotate(m.d * Math.PI / 2); c.beginPath(); c.moveTo(-S * 0.12, S * 0.06); c.lineTo(0, -S * 0.08); c.lineTo(S * 0.12, S * 0.06); c.stroke(); c.restore() } }
}
function draw() {
  const c = ctx, P = S0(); c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0)
  const g = c.createLinearGradient(0, 0, 0, V.h); g.addColorStop(0, P.sky[0]); g.addColorStop(1, P.sky[1]); c.fillStyle = g; c.fillRect(0, 0, V.w, V.h)
  for (const [x, y, r] of stars) { c.fillStyle = `rgba(200,210,255,${0.15 + 0.15 * Math.sin(now * r * 0.6 + x * 40)})`; c.fillRect(x * V.w, y * V.h, r * 0.8, r * 0.8) }
  if (!G) {
    const cy = V.h * 0.26, r = Math.min(V.w * 0.36, V.h * 0.2); dial(c, V.w / 2, cy, r, -0.1 + Math.sin(now * 6) * 0.004, phase === 'title' ? 0.5 : 0.08)
    if (phase === 'title') ['edge', 'reach', 'ward'].forEach((a, i) => { const k = now * 0.25 + i * TAU / 3; self(c, V.w / 2 + Math.cos(k) * r * 0.55, cy + Math.sin(k) * r * 0.55, r * 0.42, a, 0.9) })
    return
  }
  dial(c, V.w / 2, oy + S * N / 2, Math.max(V.w, S * N) * 0.62, (rewind ? -(now - rewind.t0) * 14 : 0) + G.view.beat / G.T * TAU, 0.07)
  c.save(); c.translate(shake.x, shake.y)
  let A = G.view, B = G.view, t = 1
  if (anim) { A = anim.a; B = anim.b; t = clamp((now - anim.t0) / anim.dur, 0, 1) }
  if (rewind) { const n = rewind.hist.length - 1, k = clamp((now - rewind.t0) / rewind.dur, 0, 1) * n, i = Math.min(n - 1, Math.floor(k)); if (n > 0) { A = rewind.hist[n - i]; B = rewind.hist[n - i - 1]; t = k - i } else A = B = rewind.hist[0] }
  const pk = hold && hold.peek
  floor(c, B)
  if (!rewind && t > 0.6) promise(c, B)
  for (const f of B.foes) if (f.k === 'lantern' && f.hp > 0) { const [X, Y] = C(f.x, f.y); glow(c, X, Y, S * 1.9, '#ffd98f', 0.3); c.strokeStyle = '#ffd98f66'; c.lineWidth = 1.5; box(c, X, Y, S * 2.94, 14, true) }
  for (const b of B.bombs) { const [X, Y] = C(b.x, b.y); c.fillStyle = b.all ? '#ffd76a' : '#ff6a4a'; disc(c, X, Y, S * (0.17 + 0.03 * Math.sin(now * 12))); c.fillStyle = '#14162a'; txt(c, b.n, X, Y + 1, 14); c.strokeStyle = b.all ? '#ffd76a77' : '#ff6a4a77'; c.lineWidth = 1.5; c.setLineDash([3, 5]); if (b.all || B.up.bang) box(c, X, Y, S * 2.9, 12, true); else for (const [dx, dy] of DIR) box(c, X + dx * S, Y + dy * S, S * 0.8, 8, true); c.setLineDash([]) }
  if (!anim) { if (pk) { paths(c, pk.fore, 0.95); promise(c, pk.s, true) } else if (fore && phase === 'play') paths(c, fore, 0.55) }
  if (phase === 'play' && !anim) {
    const u = me(), A2 = ASPECTS[u.a]
    for (let d = 0; d < 4; d++) for (let k = 1; k <= (aimSkill && A2.dirs ? 7 : 1); k++) {
      const x = u.x + DIR[d][0] * k, y = u.y + DIR[d][1] * k, q = T.at(B, x, y); if (q === T.WALL || (q === T.PIT && !aimSkill) || (q === T.SHUT && aimSkill)) break
      const [X, Y] = C(x, y); c.strokeStyle = col(u.a) + (aimSkill ? 'cc' : '77'); c.lineWidth = 2; if (q !== T.PIT) box(c, X, Y, S * 0.78, 6, true)
      if (q === T.BELL || (aimSkill && ((T.foeAt(B, x, y) && u.a !== 'edge') || (u.a === 'edge' && k >= (R.up.dash4 ? 5 : 3))))) break
    }
  }
  for (const f of B.foes) if (f.pair && f.hp > 0) { const o = B.foes.find((q) => q !== f && q.pair === f.pair && q.id > f.id); if (o && o.hp > 0) { c.strokeStyle = 'rgba(180,230,255,.35)'; c.setLineDash([2, 5]); c.lineWidth = 2; c.beginPath(); c.moveTo(...C(f.x, f.y)); c.lineTo(...C(o.x, o.y)); c.stroke(); c.setLineDash([]) } }
  const e = ease.outCubic(t), fl = B.flame
  if (fl && fl.by < 0 && !B.done) { const [X, Y] = C(fl.x, fl.y); glow(c, X, Y, S * 1.2, '#ff9a4a', 0.5); fire(c, X, Y, S * 0.24) }
  for (const f of B.foes) {
    const p = A.foes.find((o) => o.id === f.id) || f; if (f.hp <= 0 && (p.hp <= 0 || t > 0.5)) continue
    const [X, Y] = C(p.x + (f.x - p.x) * e, p.y + (f.y - p.y) * e); foe(c, X, Y - Math.sin(Math.PI * t) * (p.x !== f.x || p.y !== f.y ? 5 : 0), f, B)
  }
  for (const u of B.selves) {
    const p = A.selves.find((o) => o.i === u.i) || u; if (u.hp <= 0 && (p.hp <= 0 || t > 0.6)) { const [X, Y] = C(u.x, u.y); c.fillStyle = col(u.a) + '66'; txt(c, '✕', X, Y, S * 0.4); continue }
    const mine = G.cur ? u.i === G.cur.i : false, share = B.selves.filter((o) => o.hp > 0 && o.x === u.x && o.y === u.y), off = share.length > 1 ? (share.indexOf(u) - (share.length - 1) / 2) * S * 0.26 : 0
    const [X, Y] = C(p.x + (u.x - p.x) * e, p.y + (u.y - p.y) * e), hop = Math.sin(Math.PI * t) * (p.x !== u.x || p.y !== u.y ? S * 0.12 : 0), solo = mine && !replay
    if (solo) { c.strokeStyle = col(u.a); c.lineWidth = 2.5; c.globalAlpha = 0.7; c.beginPath(); c.ellipse(X + off, Y + S * 0.3, S * 0.32, S * 0.11, 0, 0, TAU); c.stroke(); c.globalAlpha = 1 }
    self(c, X + off, Y - hop, S * 0.8, u.a, solo || replay ? 1 : 0.62, u)
    if (fl && fl.by === u.i && !B.done) { const left = T.heatOf(B.up) - fl.heat; glow(c, X + off, Y - S * 0.4, S, '#ff9a4a', 0.5); fire(c, X + off, Y - hop - S * 0.52, S * 0.2, left <= 1 ? 1 : 0); c.fillStyle = left <= 1 ? '#ff5a5a' : '#fff'; txt(c, Math.max(0, left), X + off + S * 0.26, Y - hop - S * 0.55, 13, 800) }
    if (!mine && !anim && phase === 'play') { const a = G.recs[u.i][B.beat]; if (a) { c.save(); c.translate(X + off, Y - S * (fl && fl.by === u.i ? 0.9 : 0.54)); c.fillStyle = col(u.a); c.strokeStyle = '#0a0b15'; c.lineWidth = 3; c.beginPath(); if (a[1] != null) { c.rotate(+a[1] * Math.PI / 2); c.moveTo(0, -8); c.lineTo(7, 4); c.lineTo(-7, 4); c.closePath(); c.stroke(); c.fill(); if (a[0] === 's') disc(c, 0, 9, 2.8) } else { c.arc(0, 0, a === 's' ? 5.5 : 3, 0, TAU); c.stroke(); c.fill() } c.restore() } }
  }
  if (pk) {
    const say2 = {}; for (const v of pk.ev) { const [X, Y] = C(v.x ?? 0, v.y ?? 0), q = v.x + ',' + v.y, dy = (say2[q] = (say2[q] || 0) + 1) - 1; const lab = { die: ['✝', '#fff'], hit: ['−' + v.n, '#ffd76a'], block: ['blocked', '#9fd0ff'], wound: ['♥−1', '#ff5a6e'], chord: ['CHORD', '#ffe066'], ring: ['ding', '#ffe066'], shade: ['shielded', '#ffd98f'], miss: ['not solid', '#b9b0ff'], toll: ['needs two', '#c9a7ff'], burn: ['burns', '#ff7a4a'], take: ['takes it', '#ffb35c'], plunge: ['falls', '#fff'] }[v.t]; if (!lab) continue; c.font = '800 13px system-ui'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#0a0b15'; c.strokeText(lab[0], X, Y - S * 0.5 - dy * 14); c.fillStyle = lab[1]; c.fillText(lab[0], X, Y - S * 0.5 - dy * 14) }
    for (const f of pk.s.foes) { const p = B.foes.find((o) => o.id === f.id); if (!p || f.hp <= 0 || (p.x === f.x && p.y === f.y)) continue; const [X, Y] = C(p.x, p.y), [X2, Y2] = C(f.x, f.y); c.strokeStyle = '#ffffff99'; c.lineWidth = 2; c.beginPath(); c.moveTo(X, Y); c.lineTo(X2, Y2); c.stroke(); c.beginPath(); c.arc(X2, Y2, S * 0.14, 0, TAU); c.stroke() }
    const u = pk.s.selves[G.cur.i]; c.strokeStyle = '#fff'; c.lineWidth = 2.5; box(c, ...C(u.x, u.y), S * 0.9, 7, true)
  }
  if (B.hold) { c.fillStyle = '#cfe4ff14'; c.fillRect(ox, oy, S * N, S * N) }
  if (anim) for (const v of anim.ev) fxDraw(c, v, t)
  parts.draw(c); c.restore()
  if (rewind) { const k = Math.sin(Math.PI * clamp((now - rewind.t0) / rewind.dur, 0, 1)); c.fillStyle = `rgba(140,170,255,${0.1 * k})`; c.fillRect(0, 0, V.w, V.h); c.fillStyle = `rgba(255,255,255,${0.08 * k})`; for (let y = (now * 700) % 9; y < V.h; y += 9) c.fillRect(0, y, V.w, 1.5); c.fillStyle = '#fff'; c.globalAlpha = k; txt(c, '◀◀', V.w / 2, oy + S * N / 2, 60); c.globalAlpha = 1 }
  hud(c)
}
function fxDraw(c, v, t) {
  const L = (x, y, x2, y2, color, w) => { c.strokeStyle = color; c.globalAlpha = 1 - t; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(...C(x, y)); c.lineTo(...C(x2, y2)); c.stroke(); c.globalAlpha = 1 }
  if (v.t === 'dash') L(v.x, v.y, v.x2, v.y2, col('edge'), S * 0.4 * (1 - t) + 1)
  if (v.t === 'shot') L(v.x, v.y, v.x2, v.y2, col('reach'), 5)
  if (v.t === 'haul') L(v.x, v.y, v.x2, v.y2, col('hook'), 4)
  if (v.t === 'swap') L(v.x, v.y, v.x2, v.y2, col('veil'), S * 0.2 * (1 - t) + 1)
  if (v.t === 'bolt') L(v.x, v.y, v.x2, v.y2, '#ff6a70', 5)
  if (v.t === 'strike') { const [X, Y] = C(v.x + DIR[v.d][0] * 0.75, v.y + DIR[v.d][1] * 0.75); c.save(); c.translate(X, Y); c.rotate(v.d * Math.PI / 2); c.strokeStyle = '#fff'; c.globalAlpha = 1 - t; c.lineWidth = 5; c.beginPath(); c.arc(0, S * 0.2, S * 0.42, -2.5 + t, -0.9 + t * 0.6); c.stroke(); c.restore(); c.globalAlpha = 1 }
  if (v.t === 'blow') { const [X, Y] = C(v.x, v.y); c.strokeStyle = `rgba(255,110,110,${1 - t})`; c.lineWidth = 5; box(c, X, Y, S * (0.5 + t * 0.5), 8, true) }
}
function playFx(ev) {
  for (const v of ev) {
    const [X, Y] = C(v.x ?? 0, v.y ?? 0), word = (s, color, size = 13) => parts.text(X, Y - 20, s, { color, size })
    if (v.t === 'hit') { parts.burst(X, Y, 10, { color: ['#f3ead2', v.by >= 0 ? '#fff' : '#ff8a8a'], speed: 170, life: 0.35 }); shake.add(3); sfx.hit(); buzz(10) }
    if (v.t === 'chord') { parts.ring(X, Y, { color: '#ffe066', size: S * 1.4, width: 5 }); word('CHORD', '#ffe066', 17); [392, 494, 587].forEach((f) => tone({ type: 'triangle', f, d: 0.6, v: 0.13 })); shake.add(5) }
    if (v.t === 'die') { parts.burst(X, Y, 24, { color: ['#f3ead2', '#b9b0d8'], speed: 230, life: 0.6, size: 4 }); parts.ring(X, Y, { color: '#f3ead2', size: S * 0.9 }); shake.add(6); sfx.kill() }
    if (v.t === 'block') { word('blocked', '#9fd0ff'); sfx.block() }
    if (v.t === 'shade') { word('shielded', '#ffd98f'); sfx.block() }
    if (v.t === 'miss') word('not solid', '#b9b0ff')
    if (v.t === 'toll') { word('it only rings', '#c9a7ff'); tone({ type: 'sine', f: 110, d: 1.4, v: 0.25 }) }
    if (v.t === 'ring') { parts.ring(X, Y, { color: '#ffe066', size: S * 1.3 }); const i = G.room.bells.findIndex((b) => b.x === v.x && b.y === v.y), f = [523, 659, 784][i] || 523; tone({ type: 'sine', f, d: 1.3, v: 0.2 }); tone({ type: 'sine', f: f * 2.76, d: 0.5, v: 0.06 }) }
    if (v.t === 'wound') { shake.add(8); sfx.hurt(); buzz(50) }
    if (v.t === 'fall') word('falls', '#ff7a8a')
    if (v.t === 'boom') { parts.ring(X, Y, { color: '#ff8a4a', size: S * 1.6, width: 7 }); parts.burst(X, Y, 30, { color: ['#ff8a4a', '#ffd76a'], speed: 300 }); sfx.boom(); shake.add(11) }
    if (v.t === 'down') word('its twin stirs…', '#b4e6ff')
    if (v.t === 'rise') { word('rises', '#b4e6ff'); sfx.power() }
    if (v.t === 'lure') { parts.ring(X, Y, { color: col('ward'), size: S * 3, life: 0.5 }); sfx.parry() }
    if (v.t === 'still') { parts.ring(X, Y, { color: col('still'), size: S * 5, life: 0.7 }); tone({ type: 'sine', f: 1200, f2: 300, d: 0.6, v: 0.14 }) }
    if (v.t === 'encore') { parts.ring(X, Y, { color: col('choir'), size: S * 3, life: 0.5 }); word('again!', '#ffe066', 15) }
    if (v.t === 'swap') { for (const [a, b] of [[v.x, v.y], [v.x2, v.y2]]) parts.ring(...C(a, b), { color: col('veil'), size: S }); sfx.dash() }
    if (v.t === 'shot' || v.t === 'bolt') sfx.zap(); if (v.t === 'dash') sfx.dash()
    if (v.t === 'take') { word('has the flame', '#ffb35c'); sfx.pickup() }
    if (v.t === 'lit') { parts.burst(X, Y, 40, { color: ['#ff8a4a', '#ffd76a', '#fff'], speed: 260, life: 0.9 }) }
    if (v.t === 'burn') { word('too hot!', '#ff7a4a', 15); parts.burst(X, Y, 16, { color: ['#ff8a4a'], speed: 160 }) }
    if (v.t === 'plunge') { word('down it goes', '#fff') } if (v.t === 'crumble') { parts.burst(X, Y, 8, { color: [S0().tile[0], S0().wall[0]], speed: 90, life: 0.5 }); tone({ noise: true, f: 500, d: 0.18, v: 0.16 }) }
    if (v.t === 'fizzle') word('…', '#aaa'); if (v.t === 'call') parts.ring(X, Y, { color: '#b9b0d8', size: S })
  }
}
function self(c, x, y, s, a, alpha, u) {
  c.save(); c.translate(x, y); c.globalAlpha = alpha; const k = Math.sin(now * 3 + s) * 0.02
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0, s * 0.38, s * 0.28, s * 0.08, 0, 0, TAU); c.fill()
  const g = c.createLinearGradient(0, -s * 0.5, 0, s * 0.4); g.addColorStop(0, col(a)); g.addColorStop(1, col(a) + '70')
  c.fillStyle = g; c.beginPath(); c.moveTo(0, -s * (0.5 + k)); c.quadraticCurveTo(s * 0.2, -s * 0.2, s * 0.3, s * 0.38); c.quadraticCurveTo(0, s * 0.26, -s * 0.3, s * 0.38); c.quadraticCurveTo(-s * 0.2, -s * 0.2, 0, -s * (0.5 + k)); c.fill()
  c.fillStyle = '#10121f'; c.beginPath(); c.ellipse(0, -s * 0.12, s * 0.12, s * 0.14, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.fillRect(-s * 0.065, -s * 0.15, s * 0.035, s * 0.06); c.fillRect(s * 0.03, -s * 0.15, s * 0.035, s * 0.06)
  c.strokeStyle = '#fff'; c.lineWidth = Math.max(2, s * 0.05); c.lineCap = 'round'; c.beginPath()
  if (a === 'edge') { c.moveTo(s * 0.26, s * 0.2); c.lineTo(s * 0.4, -s * 0.3) } else if (a === 'reach') c.arc(s * 0.2, 0, s * 0.26, -1.1, 1.1)
  else if (a === 'ward') { c.moveTo(s * 0.2, -s * 0.12); c.lineTo(s * 0.4, -s * 0.12); c.lineTo(s * 0.38, s * 0.12); c.lineTo(s * 0.3, s * 0.22); c.lineTo(s * 0.22, s * 0.12); c.closePath() }
  else if (a === 'ember') c.arc(s * 0.32, 0.02 * s, s * 0.09, 0, TAU)
  else if (a === 'hook') { c.moveTo(s * 0.3, s * 0.2); c.lineTo(s * 0.3, -s * 0.2); c.arc(s * 0.22, -s * 0.2, s * 0.08, 0, -2.6, true) }
  else if (a === 'veil') { c.moveTo(s * 0.2, -s * 0.06); c.lineTo(s * 0.42, -s * 0.06); c.lineTo(s * 0.35, -s * 0.14); c.moveTo(s * 0.42, s * 0.08); c.lineTo(s * 0.2, s * 0.08); c.lineTo(s * 0.27, s * 0.16) }
  else if (a === 'still') { c.moveTo(s * 0.26, -s * 0.14); c.lineTo(s * 0.26, s * 0.14); c.moveTo(s * 0.36, -s * 0.14); c.lineTo(s * 0.36, s * 0.14) }
  else { c.moveTo(s * 0.28, s * 0.14); c.lineTo(s * 0.28, -s * 0.2); c.lineTo(s * 0.42, -s * 0.26); c.lineTo(s * 0.42, s * 0.08) }
  c.stroke()
  if (u && u.lure) { c.strokeStyle = col(a); c.beginPath(); c.arc(0, 0, s * (0.5 + 0.1 * Math.sin(now * 8)), 0, TAU); c.stroke() }
  if (u && u.hp > 1) for (let i = 0; i < u.hp; i++) { c.fillStyle = '#fff'; disc(c, (i - (u.hp - 1) / 2) * s * 0.14, s * 0.5, s * 0.045) }
  c.restore()
}
const SKIN = { needle: '#ffd9b0', twin: '#cfeaff', maul: '#e0b9b0', caller: '#d9c6ff', grudge: '#f0a8a0', flicker: '#b9b0ff', lantern: '#ffe2a0', fuse: '#e9d27a', midnight: '#c9a7ff' }
function foe(c, x, y, f, s) {
  const z = S * 0.4, k = f.k, big = FOES[k].boss; c.save(); c.translate(x, y); if (f.aim) c.translate(Math.sin(now * 38) * 1.2, -2)
  if (f.down) c.globalAlpha = 0.4; if (k === 'flicker' && !T.flickerSolid(s, f)) c.globalAlpha = 0.3 + 0.08 * Math.sin(now * 20)
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0, z * 0.95, z * 0.75, z * 0.2, 0, 0, TAU); c.fill()
  c.fillStyle = f.daze ? '#8b8a99' : SKIN[k] || '#ece4d0'; c.beginPath()
  const cloak = (w) => { c.moveTo(-z * w, z * 0.8); c.lineTo(-z * w, -z * 0.2); c.quadraticCurveTo(-z * w * 0.85, -z * 0.9, 0, -z * 0.9); c.quadraticCurveTo(z * w * 0.85, -z * 0.9, z * w, -z * 0.2); c.lineTo(z * w, z * 0.8); c.lineTo(z * w * 0.5, z * 0.55); c.lineTo(0, z * 0.8); c.lineTo(-z * w * 0.5, z * 0.55); c.closePath() }
  if (k === 'husk') cloak(0.6)
  else if (k === 'grudge') { c.moveTo(-z * 0.75, z * 0.8); c.lineTo(-z * 0.6, -z * 0.4); c.lineTo(-z * 0.85, -z * 1.1); c.lineTo(-z * 0.25, -z * 0.75); c.lineTo(z * 0.25, -z * 0.75); c.lineTo(z * 0.85, -z * 1.1); c.lineTo(z * 0.6, -z * 0.4); c.lineTo(z * 0.75, z * 0.8); c.lineTo(0, z * 0.5); c.closePath() }
  else if (k === 'flicker') { for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI; c.lineTo(-Math.cos(a) * z * 0.62, -z * 0.25 - Math.sin(a) * z * 0.65) } for (let i = 0; i <= 6; i++) c.lineTo(z * (0.62 - i * 0.207), z * (i % 2 ? 0.85 : 0.5)); c.closePath() }
  else if (k === 'needle') { c.moveTo(0, -z * 1.15); c.lineTo(z * 0.45, 0); c.lineTo(0, z * 0.95); c.lineTo(-z * 0.45, 0); c.closePath() }
  else if (k === 'maul') { c.moveTo(-z, z * 0.8); c.lineTo(-z * 0.9, -z * 0.5); c.lineTo(-z * 1.05, -z * 1.05); c.lineTo(-z * 0.45, -z * 0.75); c.lineTo(z * 0.45, -z * 0.75); c.lineTo(z * 1.05, -z * 1.05); c.lineTo(z * 0.9, -z * 0.5); c.lineTo(z, z * 0.8); c.closePath() }
  else if (k === 'mirror') { for (let i = 0; i < 6; i++) c.lineTo(Math.cos(i * TAU / 6) * z * 0.85, Math.sin(i * TAU / 6) * z * 0.85); c.closePath() }
  else if (k === 'twin') { const l = f.id === f.pair; c.arc(0, 0, z * 0.75, l ? Math.PI * 0.5 : -Math.PI * 0.5, l ? Math.PI * 1.5 : Math.PI * 0.5); c.lineTo(0, 0); c.closePath() }
  else if (k === 'caller') { c.moveTo(-z * 0.75, z * 0.7); c.quadraticCurveTo(-z * 0.45, z * 0.4, -z * 0.45, -z * 0.2); c.quadraticCurveTo(-z * 0.4, -z * 0.95, 0, -z * 0.95); c.quadraticCurveTo(z * 0.4, -z * 0.95, z * 0.45, -z * 0.2); c.quadraticCurveTo(z * 0.45, z * 0.4, z * 0.75, z * 0.7); c.closePath() }
  else if (k === 'lantern') { c.moveTo(-z * 0.45, -z * 0.55); c.lineTo(z * 0.45, -z * 0.55); c.lineTo(z * 0.6, z * 0.65); c.lineTo(-z * 0.6, z * 0.65); c.closePath() }
  else if (k === 'fuse') c.arc(0, z * 0.1, z * 0.68, 0, TAU)
  else if (k === 'under') cloak(0.95)
  else c.arc(0, 0, z * 1.15, 0, TAU)
  c.fill(); c.strokeStyle = 'rgba(16,18,31,.6)'; c.lineWidth = 1.5; c.stroke()
  if (k === 'hour' || k === 'midnight') { c.strokeStyle = '#10121f'; c.lineWidth = 3; c.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.beginPath(); c.moveTo(Math.cos(a) * z * 0.95, Math.sin(a) * z * 0.95); c.lineTo(Math.cos(a) * z * 1.05, Math.sin(a) * z * 1.05); c.stroke() } const w = k === 'hour' ? [f.n || 0, (f.n || 0) + 4] : [-(f.n || 0)]; for (const h of w) { const a = h * TAU / 8 - Math.PI / 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * z * 0.85, Math.sin(a) * z * 0.85); c.stroke() } if (k === 'midnight') { c.fillStyle = '#10121f'; c.beginPath(); c.arc(0, z * 0.35, z * 0.22, 0, TAU); c.fill() } }
  else if (k === 'under') { c.fillStyle = '#10121f'; c.beginPath(); c.ellipse(0, -z * 0.25, z * 0.42, z * 0.48, 0, 0, TAU); c.fill(); const u = s.selves[0]; c.fillStyle = u ? col(u.a) : '#fff'; for (const q of [-1, 1]) c.fillRect(q * z * 0.2 - z * 0.06, -z * 0.35, z * 0.12, z * 0.22) }
  else if (k === 'lantern') { fire(c, 0, z * 0.2, z * 0.4); c.strokeStyle = '#10121f'; c.lineWidth = 2; c.beginPath(); c.arc(0, -z * 0.6, z * 0.22, Math.PI, 0); c.stroke() }
  else { c.fillStyle = f.aim ? '#e0202f' : '#10121f'; const ex = DIR[f.face ?? 2][0] * z * 0.12, ey = DIR[f.face ?? 2][1] * z * 0.08; if (k === 'needle') { c.beginPath(); c.ellipse(ex, ey - z * 0.1, z * 0.16, z * 0.2, 0, 0, TAU); c.fill() } else if (k === 'twin') c.fillRect((f.id === f.pair ? -0.45 : 0.25) * z, -z * 0.15, z * 0.2, z * 0.1); else for (const q of [-1, 1]) { c.beginPath(); c.ellipse(q * z * 0.26 + ex, -z * 0.15 + ey, z * 0.1, z * 0.16, 0, 0, TAU); c.fill() } }
  if (k === 'fuse') { c.strokeStyle = '#8a6a3a'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -z * 0.55); c.quadraticCurveTo(z * 0.1, -z * 0.95, z * 0.4, -z * 0.9); c.stroke(); c.fillStyle = '#ff8a3c'; disc(c, z * 0.42, -z * 0.9, 2.5 + Math.sin(now * 20)) }
  if (k === 'grudge' && s.selves.length) { const u = T.selfAt && s.selves.find((o) => o.hp > 0); if (u) { c.fillStyle = col(u.a); disc(c, 0, z * 0.25, z * 0.13) } }
  if (k === 'mirror' && !f.daze) { c.save(); c.rotate(f.face * Math.PI / 2); c.strokeStyle = '#8fd0ff'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-z * 0.8, -z * 1.05); c.lineTo(z * 0.8, -z * 1.05); c.stroke(); c.restore() }
  if (f.max > 1) { const w = Math.min(8, z * (big ? 3.4 : 2.4) / f.max); for (let i = 0; i < f.max; i++) { c.fillStyle = i < f.hp ? '#ff6a78' : 'rgba(255,255,255,.2)'; c.fillRect((i - f.max / 2) * w + 0.5, z * (big ? 1.32 : 1.05), w - 1, 4) } }
  if (k === 'caller') { c.fillStyle = '#d9c6ff'; txt(c, 3 - ((f.n || 0) % 3), z * 0.85, -z * 0.8, 13) }
  if (f.daze) { c.fillStyle = '#ffe66b'; txt(c, '✶', 0, -z * 1.2, 15) }
  c.restore()
}
let line = null // timeline geometry, for taps
function hud(c) {
  const goal = GOALS[G.room.goal], boss = G.room.foes.find((f) => FOES[f.k].boss)
  c.fillStyle = '#e8dfc8'; txt(c, R.lesson != null ? `Lesson ${R.lesson + 1} of ${U.LESSONS.length}` : boss ? FOES[boss.k].name : `${goal.icon} ${goal.name}`, V.w / 2, 24, 16, 600)
  if (R.lesson == null) { c.fillStyle = '#d6d2ea'; txt(c, `${candles(R.candles)}   ⏳ ${R.sand}   ${G.way ? `tower: ${G.way.selves} ${G.way.selves === 1 ? 'self' : 'selves'}` : ''}`, V.w / 2, 47, 12.5, 500) }
  const y0 = oy + S * N + 18, cw = Math.min(34, (V.w - 84) / G.T), rh = 23, x0 = V.w / 2 - cw * G.T / 2 + 22, rows = G.order.map((a, i) => [a, G.recs[i]]); if (G.cur) rows[G.cur.i] = [G.cur.a, G.cur.rec]
  const b = replay ? (anim ? anim.b.beat : replay.h[replay.k].s.beat) : G.view.beat, n = Math.min(3, R.crew.length); line = { x0, y0, cw, rh }
  for (let i = 0; i < n; i++) {
    const row = rows[i], y = y0 + i * rh, mine = G.cur && G.cur.i === i && !replay
    c.fillStyle = row ? col(row[0]) : 'rgba(255,255,255,.2)'; c.font = `${mine ? 800 : 600} 11px system-ui`; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(row ? ASPECTS[row[0]].name : '—', x0 - 8, y + 10)
    for (let k = 0; k < G.T; k++) {
      const a = row && row[1][k]; c.fillStyle = a ? col(row[0]) + (k < b ? 'cc' : '66') : mine ? 'rgba(255,255,255,.11)' : 'rgba(255,255,255,.05)'; c.beginPath(); c.roundRect(x0 + k * cw + 1, y, cw - 2, rh - 4, 4); c.fill()
      if (a) { c.save(); c.translate(x0 + k * cw + cw / 2, y + (rh - 4) / 2); c.fillStyle = '#10121f'; if (a[1] != null) { c.rotate(+a[1] * Math.PI / 2); c.beginPath(); c.moveTo(0, -5); c.lineTo(5, 4); c.lineTo(-5, 4); c.fill(); if (a[0] === 's') { c.fillStyle = '#fff'; c.fillRect(-1.5, -4, 3, 8) } } else if (a === 's') { c.fillStyle = '#fff'; disc(c, 0, 0, 4) } else c.fillRect(-4, -1, 8, 2); c.restore() }
    }
  }
  if (b < G.T) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(x0 + b * cw, y0 - 3, cw, rh * n + 2, 5); c.stroke() }
  if (replay) { c.fillStyle = '#fff'; txt(c, replay.title, V.w / 2, V.h - 70, 22, 300); c.fillStyle = '#ffffff88'; txt(c, 'tap to skip', V.w / 2, V.h - 42, 12, 500) }
  else if (note && now - note.t < note.d) { c.globalAlpha = Math.min(1, note.d - (now - note.t)); c.fillStyle = '#e3dff2'; wrap(c, note.s, V.w / 2, y0 + rh * n + 16, V.w - 36, V.h - 82); c.globalAlpha = 1 }
}
function wrap(c, s, x, y, w, end) { let z = 14, L; for (;;) { c.font = `500 ${z}px system-ui`; L = []; let l = ''; for (const q of s.split(' ')) { if (c.measureText(l + q).width > w) { L.push(l); l = '' } l += q + ' ' } L.push(l); if (y + L.length * (z + 3) <= end + 8 || z <= 11) break; z-- } c.textAlign = 'center'; L.forEach((t, i) => c.fillText(t, x, y + i * (z + 3))) }

function update(dt) {
  now += dt; parts.update(dt); shake.update(dt)
  if (anim) { if (!anim.played && now - anim.t0 > anim.dur * 0.4) { anim.played = true; playFx(anim.ev) } if (now - anim.t0 >= anim.dur) { const b = anim.b; anim = null; G.view = b; if (phase === 'play') settle() } }
  if (rewind && now - rewind.t0 >= rewind.dur) endRewind()
  if (replay) replayStep()
}
loop(update, draw)

// ---------- input ----------
const cv = $('#c'), tile = (e) => [Math.floor((e.clientX - ox) / S), Math.floor((e.clientY - oy) / S)]
function aimAt(x, y) { const a = actionFor(x, y); hold.a = a; hold.peek = a ? peek(a) : null }
cv.addEventListener('pointerdown', (e) => {
  if (!G) return
  if (replay) return skipReplay()
  const [x, y] = tile(e), f = T.inside(x, y) && T.foeAt(G.view, x, y)
  if (f && (phase !== 'play' || Math.abs(x - me().x) + Math.abs(y - me().y) > 1)) say(`${FOES[f.k].name}: ${FOES[f.k].text}`, 5)
  if (phase !== 'play' && phase !== 'ended' || anim) return
  if (line && G.cur) { const r = Math.floor((e.clientY - line.y0) / line.rh), k = Math.floor((e.clientX - line.x0) / line.cw); if (r === G.cur.i && k >= 0 && k < G.T) { if (k < G.cur.rec.length) undo(k); return } }
  if (phase !== 'play') return
  hold = { id: e.pointerId, x, y }; aimAt(x, y)
})
cv.addEventListener('pointermove', (e) => { if (!hold || hold.id !== e.pointerId) return; const [x, y] = tile(e); if (x !== hold.x || y !== hold.y) { hold.x = x; hold.y = y; aimAt(x, y) } })
cv.addEventListener('pointerup', (e) => { if (!hold || hold.id !== e.pointerId) return; const a = hold.a; hold = null; if (a) commit(a) })
cv.addEventListener('pointercancel', () => { hold = null })
addEventListener('keydown', (e) => { if (phase !== 'play') return; const d = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(e.key); if (d >= 0) commit((aimSkill && ASPECTS[me().a].dirs ? 's' : 'm') + d); else if (e.key === ' ') commit('w'); else if (e.key === 'z') undo() })

function crew() {
  phase = 'crew'; G = null; R = null; hide(); bar(); const met = save.get('met', U.BASE), top = save.get('late', 0); let sel = save.get('crew', U.BASE).filter((a) => met.includes(a)), n = Math.min(save.get('lateSel', top), top)
  const h = $('#crew-list'), go = $('#crew-go'), lb = $('#late')
  const render = () => {
    h.innerHTML = ''; for (const a in ASPECTS) { const b = document.createElement('button'), ok = met.includes(a); b.style.setProperty('--c', ok ? col(a) : '#888'); b.className = sel.includes(a) ? 'on' : ''; b.disabled = !ok; b.innerHTML = ok ? `<b>${ASPECTS[a].name}</b>${ASPECTS[a].skill}. ${ASPECTS[a].text}` : '<b>Someone else</b>Meet them in the tower first.'; b.onclick = () => { sel = sel.includes(a) ? sel.filter((x) => x !== a) : [...sel, a].slice(-3); sfx.click(); render() }; h.appendChild(b) }
    go.disabled = sel.length !== 3; go.textContent = sel.length === 3 ? 'Climb' : `Pick ${3 - sel.length} more`; lb.hidden = !top; lb.textContent = n ? `Late hour ${n} of ${top}` : 'Late hours off'; $('#late-rules').innerHTML = U.LATE.slice(0, n).reverse().join('<br>')
  }
  lb.onclick = () => { n = (n + 1) % (top + 1); save.set('lateSel', n); sfx.click(); render() }
  go.onclick = () => { save.set('crew', sel); sfx.power(); newRun(sel, n, false) }; render(); $('#crew').hidden = false
}
function title() {
  phase = 'title'; G = null; R = null; going = null; replay = null; anim = null; bar(); hide(); const b = save.get('best', 0)
  $('#best').textContent = b ? `Highest: ${ACTS[Math.floor((b - 1) / U.LAYERS)].name}, stop ${(b - 1) % U.LAYERS + 1} · midnight reached ${save.get('wins', 0)}×` : ''
  const run = save.get('run', null); $('#resume').hidden = !run; if (run) $('#resume').textContent = `Continue · ${ACTS[run.act].name}`; $('#play').className = run ? 'btn ghost' : 'btn'
  $('#title').hidden = false
}
$('#play').onclick = () => { sfx.click(); save.get('taught', false) ? crew() : teach(0) }
$('#daily').onclick = () => { const r = T.rng(dailySeed(31)); newRun(Object.keys(ASPECTS).map((a) => [r(), a]).sort((x, y) => x[0] - y[0]).slice(0, 3).map((x) => x[1]), 0, true) }
$('#resume').onclick = () => { R = save.get('run', null); sfx.click(); if (R.stage === 'room' && R.room) enter(); else if (R.stage === 'prize' && R.won) prize(); else if (R.stage === 'shop') shop(); else if (R.stage === 'skip') nextStop(); else mapView(); if (phase === 'choose' && G.order.length >= Math.min(3, R.crew.length)) failed() }
$('#how').onclick = () => { $('#help').hidden = false }
$('#help-close').onclick = () => { $('#help').hidden = true }
$('#lessons').onclick = () => teach(0)
$('#again').onclick = crew
$('#to-title').onclick = title
$('#mute').onclick = (e) => { e.currentTarget.textContent = sfx.toggle() ? '🔇' : '🔊' }
$('#mute').textContent = sfx.muted ? '🔇' : '🔊'
title()
window.__three = { T, U, get R() { return R }, set R(v) { R = v }, get G() { return G }, get phase() { return phase }, get busy() { return !!(anim || rewind) }, get geo() { return { S, ox, oy } }, choose, commit, doRewind, undo, pickNode, mapView, newRun, enter, failed, skipReplay, teach, get replay() { return replay }, tick(s) { for (let i = 0; i < s * 60; i++) update(1 / 60) } }
