import { $, dailySeed, store, sfx, tone, buzz, offline, installButton, clamp, ease } from '../shared/core.js'
import { renderMap } from '../shared/map.js'
import * as T from './sim.js'
import * as U from './run.js'
import { makeGfx, hex, LH } from './gfx.js'
import { makeFlat } from './flat.js'
import { every, trouble } from '../shared/core.js'

offline('../')
installButton($('#install'))
const save = store('threefold-2'), { N, DIR, ASPECTS, FOES, BOONS, GOALS } = T, { ACTS, KINDS } = U
const TAU = Math.PI * 2, ROMAN = ['I', 'II', 'III']

// R: the climb, saved after every beat. G: the room on screen.
let R = null, G = null, now = 0, phase = 'title', anim = null, aimSkill = false, hold = null, note = null, rewind = null, fore = null, replay = null, waitTo = 0
let gfx, flat = null, solid = null, drops = 0
const useFlat = (why) => { if (gfx?.flat) return; $('#f').hidden = false; $('#c').style.opacity = 0; swap(flat || (flat = makeFlat($('#f')))); if (why) trouble(null, why) }
const useSolid = () => { $('#f').hidden = true; $('#c').style.opacity = 1; swap(solid || (solid = makeGfx($('#c')))) }
let rib, D; const swap = (n) => { if (gfx) Object.assign(n.cam, gfx.cam); gfx = n; rib = n.ribs; D = n.dots }
if (save.get('flat', false)) useFlat(); else try { useSolid() } catch (e) { useFlat('No 3D on this phone, so here is the simple view.') }
$('#c').addEventListener('webglcontextlost', (e) => { e.preventDefault(); solid = null; drops++; useFlat('Your phone dropped the 3D picture. Carrying on in the simple view.') })
$('#c').addEventListener('webglcontextrestored', () => { if (drops < 3 && !save.get('flat', false)) try { useSolid() } catch { useFlat() } })
let scrub = null, statue = null, demo = null
const col = (a) => ASPECTS[a].color, S0 = () => ACTS[R ? R.act : 0]
const candles = (n) => (n > 0 ? '🕯️'.repeat(n) : 'no candles left')

// ---------- rooms, built ahead while you look at the map ----------
let worker = null, busy = null, queue = [], jid = 0
const built = new Map()
function pump() { if (busy || !queue.length) return; busy = queue.shift(); worker.postMessage({ id: busy.id, spec: busy.spec }) }
function order(spec, urgent) {
  const k = JSON.stringify(spec); const old = built.get(k)
  if (old) { if (urgent) { const j = queue.findIndex((q) => q.k === k); if (j > 0) queue.unshift(...queue.splice(j, 1)) } return old }
  if (!worker) { worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); worker.onerror = (e) => { e.preventDefault?.(); worker = null; const l = busy ? [busy, ...queue] : [...queue]; busy = null; queue = []; for (const q of l) setTimeout(() => { const o = T.build(q.spec); q.res({ room: T.pack(o.room), way: o.way }) }, 30) }; worker.onmessage = ({ data }) => { const b = busy; busy = null; b.res(data); pump() } }
  const p = new Promise((res) => { const j = { id: ++jid, spec, k, res }; urgent ? queue.unshift(j) : queue.push(j) }); built.set(k, p); pump(); return p
}

// ---------- the climb ----------
const keep = () => { if (R && !R.lesson) save.set('run', R) }
function newRun(crew, lateN, daily) {
  const seed = daily ? dailySeed(31) : (Math.random() * 2 ** 31) | 0
  R = { v: 2, seed, daily, late: lateN, act: 0, crew: [...crew], up: {}, taken: [], candles: lateN >= 2 ? 3 : 4, sand: 0, rooms: 0, par: 0, chords: 0, kin: 0, stage: 'map', path: [], at: { layer: -1, i: 0 } }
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
  R.map[R.at.layer + 1].forEach((n, i) => { if ((R.at.layer < 0 || R.map[R.at.layer][R.at.i].next.includes(i)) && n.type !== 'shop' && n.type !== 'story') order(U.specOf(R, R.at.layer + 1, i, n.type)) })
}
let going = null
async function pickNode(layer, i) {
  if (phase !== 'map') return
  const type = R.map[layer][i].type; sfx.click(); R.at = { layer, i }; R.path[layer] = i
  if (type === 'shop') { R.stage = 'shop'; R.stock = null; return shop() }
  if (type === 'story') { R.stage = 'story'; R.tale = U.tale(R); return landing() }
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
  scrub = null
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
  out.states = [from]
  while (s.beat < G.T && !T.won(s)) { T.beat(s, actsAt(s.beat, 'w')); out.states.push(T.clone(s)); for (const u of s.selves) { const o = out[u.i]; if (!o || o.fall) continue; const [x, y] = o.p.at(-1); if (x !== u.x || y !== u.y) o.p.push([u.x, u.y]); if (u.hp <= 0) o.fall = true } }
  const l = out.filter(Boolean); l.states = out.states; return l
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
  if (anim) land()
  if (phase !== 'play') return
  const m = push(a); aimSkill = false; fore = null; scrub = null
  if (m.ev.some((v) => v.t === 'high' && v.i === G.cur.i)) say('Too high alone. It climbs only if another of you shares its tile on this beat. A later loop could.', 5)
  anim = { ...m, t0: now, dur: 0.2, played: false }; tick(m.a, actsAt(m.a.beat, a)); bar(); store2()
}
// Every self has a voice. As loops stack, the replayed moves turn into harmony.
const VOICE = { edge: [523, 'triangle'], reach: [392, 'sine'], ward: [196, 'triangle'], ember: [262, 'sawtooth'], hook: [330, 'square'], veil: [440, 'sine'], still: [587, 'sine'], choir: [294, 'triangle'] }
function voice(a, n, v = 1) { const [f, type] = VOICE[a]; tone({ type, f: f * Math.pow(2, [0, 2, 4, 7, 9, 12][n % 6] / 12), d: 0.32, v: (type === 'sine' || type === 'triangle' ? 0.16 : 0.05) * v }) }
function tick(s, acts) { tone({ noise: true, f: 3200, d: 0.03, v: 0.12, filter: 'highpass' }); acts.forEach((x, i) => { if (x && s.selves[i]?.hp > 0) voice(s.selves[i].a, x === 'w' ? 0 : x[0] === 's' ? 5 : 1 + +x[1], x === 'w' ? 0.35 : 1) }) }
// Whatever is still moving arrives now, so a quick finger is never ignored.
function land() { const m = anim; if (!m) return; anim = null; if (!m.played) playFx(m.ev); G.view = m.b; if (phase === 'play') settle() }
function undo(to) {
  scrub = null; if (anim) land()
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
  scrub = null; rewind = { hist: G.cur.hist.map((h) => h.s), t0: now, dur: 0.055 * G.cur.hist.length + 0.35 }; phase = 'rewind'; bar(); whoosh()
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
    const all = last.selves.every((u) => u.hp > 0), par = G.way ? G.way.selves : 3, left = G.T - last.beat, ch = Math.min(4, last.chords), good = used <= par, sand = 3 + left + ch + (good ? 3 : 0) + (all && used > 1 ? 2 : 0) + (R.up.gild ? 2 : 0) + (G.type === 'elite' ? 8 : 0)
    if (all) R.kin = (R.kin || 0) + 1; R.rooms++; R.chords += last.chords; if (good) R.par++; R.sand += sand; R.stage = 'prize'; R.won = { type: G.type, good, used, par, left, ch, sand, all: all && used > 1 }; R.room = null
    save.set('best', Math.max(save.get('best', 0), R.act * U.LAYERS + R.at.layer + 1)); keep()
  }
  sfx.win(); gfx.cam.shake = 0.14
  const o = [...G.order], q = G.recs.map((x) => [...x]); o[G.cur.i] = G.cur.a; q[G.cur.i] = [...G.cur.rec]
  if (L == null && used > 1) save.set('kept', [{ r: T.pack(G.room), o, q, a: R.act, n: `${S0().name} · ${KINDS[G.type].name}` }, ...save.get('kept', [])].slice(0, 12))
  setTimeout(() => { if (phase === 'won') startReplay(h, 0.19, () => carve(h, L != null ? nextLesson : prize), used > 1 ? 'All at once' : '') }, 700)
}
function startReplay(h, dur, then, title) { whoosh(); scrub = null; phase = 'replay'; bar(); replay = { h, k: 0, dur, then, title, at: now + 0.45, end: 0 }; G.view = h[0].s; anim = null; note = null }
function replayStep() {
  const q = replay; if (anim || now < q.at) return
  if (q.k >= q.h.length - 1) { if (!q.end) { q.end = now + 0.8; [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'triangle', f, d: 0.7, v: 0.12, delay: i * 0.05 })) } else if (now > q.end) skipReplay(); return }
  const a = q.h[q.k], b = q.h[++q.k], last = q.k === q.h.length - 1; anim = { a: a.s, b: b.s, ev: b.ev, t0: now, dur: last ? q.dur * 2.6 : q.dur, played: false }; q.at = now + q.dur * 1.25
  tone({ type: 'sine', f: 130, f2: 45, d: 0.14, v: 0.3 }); tick(a.s, b.s.did)
}
function skipReplay() { const f = replay.then; replay = null; anim = null; f() }
// The minute you just made, standing up: time is height.
function carve(h, then) { if (h.at(-1).s.selves.length < 2) return then(); phase = 'statue'; statue = { h: h.map((q) => q.s || q), t0: now, then, yaw: 0.5, spin: 0.35 }; G.view = statue.h.at(-1); bar(); [262, 330, 392, 523, 659].forEach((f, i) => tone({ type: 'sine', f, d: 1.6, v: 0.09, delay: i * 0.22 })) }
function uncarve() { const f = statue.then; statue = null; if (f) f() }
function landing() { phase = 'story'; G = null; bar(); keep(); const t = U.TALES.find((q) => q.id === R.tale); show(t.title, t.text, t.opts.map((o) => ({ html: `<b>${o.name}</b>${o.note || ''}`, off: o.can && !o.can(R), on: () => { const s = o.do(R); R.stage = 'skip'; keep(); sfx.pickup(); show(t.title, s, [{ html: '<b>Climb on</b>', on: nextStop }]) } }))) }
function summit() { phase = 'summit'; R.stage = 'summit'; G = null; bar(); keep(); const E = U.ENDINGS, ok = (R.kin || 0) >= U.KIN; show('One second to midnight', 'The last keeper has stopped. The hand is in front of you, and it is only a hand. It would move if you pushed it.', [{ html: `<b>${E.strike.name}</b>That is what you came for.`, on: () => over('strike') }, { html: `<b>${E.keep.name}</b>Nobody would ever know.`, on: () => over('keep') }, { html: `<b>${E.three.name}</b>${ok ? 'All of you. You have looked after each other this far.' : 'They do not trust you enough. Bring every self out of a room alive, and be kind on the landings.'}`, off: !ok, on: () => over('three') }]) }
function prize() {
  const w = R.won, done = () => { R.won = null; nextStop() }
  const line = `⏳ +${w.sand}: ${w.left} ${w.left === 1 ? 'beat' : 'beats'} to spare${w.ch ? `, ${w.ch} ${w.ch === 1 ? 'chord' : 'chords'}` : ''}${w.used < w.par ? `, and ${w.used} ${w.used === 1 ? 'self' : 'selves'} where the tower needed ${w.par}` : w.good ? `, and only ${w.used} ${w.used === 1 ? 'self' : 'selves'}, like the tower` : `. The tower did it with ${w.par}`}.${w.all ? ' Every one of you walked out.' : ''}`
  phase = 'prize'; bar()
  if (w.type === 'flame') { if (R.candles < 6) { R.candles++; return show('The altar is lit', line, [{ html: `<b>${candles(R.candles)}</b>You take a light from it.`, on: done }]) } R.sand += 6; return show('The altar is lit', line, [{ html: '<b>⏳ 6 more sand</b>You cannot carry another candle.', on: done }]) }
  const o = w.type === 'bells' && R.crew.length < 5 ? U.strangers(R, 2, 5) : []
  if (o.length) return show('Somebody heard the bells', line, [...o.map((a) => ({ html: selfCard(a), on: () => { R.crew.push(a); meet([a]); sfx.power(); done() } })), { html: '<b>Just the sand</b>⏳ 5 more, and the crew you have.', on: () => { R.sand += 5; done() } }])
  if (w.type === 'boss' && !w.paid) { w.paid = true; if (R.candles < 6) R.candles++; if (R.act === 2) { R.won = null; return summit() } }
  show(w.type === 'boss' ? 'The keeper stops. +1 candle' : 'Room cleared', line, U.offers(R, w.good ? 4 : 3, 1).map((b) => ({ html: boonCard(b), on: () => { take(b); done() } })))
}
const selfCard = (a) => `<b style="color:${col(a)}">${ASPECTS[a].name}</b>${ASPECTS[a].skill}. ${ASPECTS[a].text}`
const boonCard = (b, cost) => `<b>${b.for ? `<span class="dot" style="background:${col(b.for)}"></span>` : ''}${b.name}<i style="color:${b.for ? col(b.for) : '#aaa'}">${cost ? `⏳ ${cost}` : b.for ? ASPECTS[b.for].name : 'all'}</i></b>${b.text}`
function take(b) { R.up[b.id] = (R.up[b.id] || 0) + 1; R.taken.push(b.name); sfx.power() }
function nextStop() {
  if (R.at.layer === U.LAYERS - 1) { if (R.act === 2) return summit(); R.act++; R.map = U.newMap(R.seed + R.act * 4243); R.at = { layer: -1, i: 0 }; R.path = []; sfx.power(); mapView(); $('#map-text').textContent += ` · ${S0().line}`; return }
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
  if (win) save.set('ends', [...new Set([...save.get('ends', []), win])])
  $('#over-title').textContent = win ? U.ENDINGS[win].title : 'No light left'
  $('#over-text').innerHTML = `${win ? U.ENDINGS[win].text : `The stairs go dark in ${ACTS[R.act].name}. The minute goes round without you.`}<br><br>${R.rooms} rooms · ${R.par} solved as well as the tower · ${R.chords} chords${win ? ` · ending ${save.get('ends', []).length} of 3` : ''}${R.taken.length ? '<br>' + R.taken.join(' · ') : ''}${win && !R.daily && R.late < U.LATE.length ? `<br><br>Late hour ${R.late + 1} is open: ${U.LATE[R.late]}` : ''}`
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
  if (phase === 'gallery') { h.hidden = false; const l = save.get('kept', []); add('◀', () => gallery((statue.i + l.length - 1) % l.length), '', null, l.length < 2); add('Play it', () => { const h2 = statue.h, i = statue.i; statue = null; startReplay(h2.map((q, k) => ({ s: q, ev: k ? T.beat(T.clone(h2[k - 1]), l[i].q.map((x) => x[k - 1] || 'w')) : [] })), 0.24, () => gallery(i), 'All at once') }, 'go'); add('▶', () => gallery((statue.i + 1) % l.length), '', null, l.length < 2); add('Close', title) }
  if (phase === 'ended') { add('Undo<small>take back a beat</small>', () => undo()); add(lastLoop() ? 'Out of loops<small>burn a candle?</small>' : 'Rewind<small>send someone to help</small>', doRewind, 'go') }
}

// ---------- the stage ----------
const ov = $('#o'), cx = ov.getContext('2d'), V = { w: innerWidth, h: innerHeight }; let nr = 0, line = null
const GATE = ['#e8c766', '#8fd0ff'], COL = new Map(), C3 = (h) => { if (!COL.has(h)) COL.set(h, hex(h)); return COL.get(h) }, RED = [1, .2, .18], WHITE = [1, 1, .95], GOLD = [1, .85, .35]
const SKIN = { husk: '#cfc4a8', needle: '#ffd9b0', maul: '#c98f80', mirror: '#b9c6d8', twin: '#cfeaff', caller: '#b79cf0', grudge: '#c9606a', flicker: '#b9b0ff', lantern: '#ffe2a0', fuse: '#b9a26a', hour: '#ffffff', under: '#8a7ab8', midnight: '#ffffff' }
let stage = null // the state everything stands on
const ht = (x, y) => (stage || G?.room)?.h?.[y * N + x] && x >= 0 && y >= 0 && x < N && y < N ? LH : 0
const sparks = [], rings = [], pops = [], yaws = new Map()
const burst = (x, y, z, n, c, o = {}) => { for (let i = 0; i < n && sparks.length < 900; i++) { const a = Math.random() * TAU, s = (o.s || 2.4) * (0.3 + Math.random()); sparks.push({ x, y, z, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: (o.up ?? 2.6) * Math.random(), c: c[(Math.random() * c.length) | 0], t: 0, l: (o.l || 0.6) * (0.5 + Math.random()), r: (o.r || 0.09) * (0.6 + Math.random()), g: o.g ?? 5, add: o.add !== false }) } }
const ringAt = (x, y, c, R = 0.9, l = 0.45) => rings.push({ x, y, c, R, l, t: 0 }), word = (x, y, s, c = '#fff', size = 14) => pops.push({ x, y, z: ht(x, y) + 1.35, s, c, size, t: 0 }), shake = (n) => { gfx.cam.shake = Math.max(gfx.cam.shake, n) }
function playFx(ev) {
  for (const v of ev) {
    const x = v.x ?? 0, y = v.y ?? 0, z = ht(x, y) + 0.5
    if (v.t === 'hit') { burst(x, y, z, 14, [[1, .95, .8], v.by >= 0 ? WHITE : RED]); shake(0.05); sfx.hit(); buzz(10); word(x, y, '−' + v.n, '#ffd76a', 14 + v.n * 2) }
    if (v.t === 'chord') { ringAt(x, y, GOLD, 1.7, 0.7); burst(x, y, z, 30, [GOLD, [1, .6, .2]], { s: 3.6, l: 0.9 }); word(x, y, 'CHORD', '#ffe066', 19); [392, 494, 587].forEach((f) => tone({ type: 'triangle', f, d: 0.6, v: 0.13 })); shake(0.1) }
    if (v.t === 'die') { burst(x, y, z, 34, [[.95, .9, .75], [.7, .65, .9], BRS], { s: 3, l: 0.9, r: 0.11 }); ringAt(x, y, [1, .95, .8], 0.9); shake(0.1); sfx.kill() }
    if (v.t === 'block') { word(x, y, 'blocked', '#9fd0ff'); burst(x, y, z, 8, [[.6, .85, 1]]); sfx.block() }
    if (v.t === 'shade') { word(x, y, 'shielded', '#ffd98f'); sfx.block() } if (v.t === 'miss') word(x, y, 'not solid', '#b9b0ff')
    if (v.t === 'toll') { word(x, y, 'it only rings', '#c9a7ff'); ringAt(x, y, [.7, .6, 1], 2.4, 1); tone({ type: 'sine', f: 110, d: 1.4, v: 0.25 }) }
    if (v.t === 'ring') { ringAt(x, y, GOLD, 1.5, 0.8); const i = (stage?.bells || []).findIndex((b) => b.x === x && b.y === y), f = [523, 659, 784][i] || 523; tone({ type: 'sine', f, d: 1.3, v: 0.2 }); tone({ type: 'sine', f: f * 2.76, d: 0.5, v: 0.06 }) }
    if (v.t === 'wound') { burst(x, y, z, 16, [RED, [1, .5, .4]]); shake(0.16); sfx.hurt(); buzz(50) } if (v.t === 'fall') word(x, y, 'falls', '#ff7a8a')
    if (v.t === 'boom') { ringAt(x, y, [1, .5, .15], 1.8, 0.5); burst(x, y, z, 60, [[1, .5, .12], [1, .8, .3]], { s: 5, l: 0.8, r: 0.16 }); sfx.boom(); shake(0.22) }
    if (v.t === 'down') word(x, y, 'its twin stirs…', '#b4e6ff') ; if (v.t === 'rise') { word(x, y, 'rises', '#b4e6ff'); sfx.power() }
    if (v.t === 'lure') { ringAt(x, y, C3(col('ward')), 2.8, 0.7); sfx.parry() } if (v.t === 'still') { ringAt(x, y, [.8, .9, 1], 5, 0.9); tone({ type: 'sine', f: 1200, f2: 300, d: 0.6, v: 0.14 }) }
    if (v.t === 'encore') { ringAt(x, y, GOLD, 2.6, 0.6); word(x, y, 'again!', '#ffe066', 16) } if (v.t === 'swap') { ringAt(x, y, C3(col('veil'))); ringAt(v.x2, v.y2, C3(col('veil'))); sfx.dash() }
    if (v.t === 'shot' || v.t === 'bolt') sfx.zap(); if (v.t === 'dash') sfx.dash()
    if (v.t === 'take') { word(x, y, 'has the flame', '#ffb35c'); burst(x, y, z, 12, [[1, .6, .2]]); sfx.pickup() } if (v.t === 'lit') burst(x, y, z, 70, [[1, .5, .15], GOLD, WHITE], { s: 3, up: 5, l: 1.4 })
    if (v.t === 'burn') { word(x, y, 'too hot!', '#ff7a4a', 16); burst(x, y, z, 20, [[1, .5, .15]]) } if (v.t === 'plunge') word(x, y, 'down it goes', '#fff')
    if (v.t === 'drop') { word(x, y, 'tumbles', '#ffd76a'); burst(x, y, z - 0.4, 12, [[.5, .5, .6]], { add: false }); shake(0.08); tone({ type: 'sine', f: 120, f2: 50, d: 0.18, v: 0.35 }) }
    if (v.t === 'high') { word(x, y, 'too high', '#c9d2ff'); tone({ type: 'sine', f: 180, f2: 140, d: 0.1, v: 0.15 }) } if (v.t === 'crumble') { burst(x, y, z - 0.6, 16, [[.35, .3, .35]], { add: false, s: 1.2, up: 0.5, g: 9, r: 0.13 }); tone({ noise: true, f: 500, d: 0.18, v: 0.16 }) }
    if (v.t === 'fizzle') word(x, y, '…', '#aaa') ; if (v.t === 'call') ringAt(x, y, [.7, .6, 1], 0.8)
  }
}
const BRS = [.95, .66, .3]
// ribbons
const vert = (x, y, z, c, a, e, d) => { if (nr >= gfx.RM) return; const o = nr++ * 9; rib[o] = x - 3; rib[o + 1] = z; rib[o + 2] = y - 3; rib[o + 3] = c[0]; rib[o + 4] = c[1]; rib[o + 5] = c[2]; rib[o + 6] = a; rib[o + 7] = e; rib[o + 8] = d }
function strip(p, w, c, a, { dash = 0, off = 0, add = false, air = false, fade = 0 } = {}) { // p: [x, y, z]
  const k = gfx.cam, vx = Math.sin(k.yaw) * Math.cos(k.pitch), vy = Math.cos(k.yaw) * Math.cos(k.pitch), vz = Math.sin(k.pitch), n = p.length; let L = 0, P = null
  for (let i = 0; i < n; i++) { const A = p[Math.max(0, i - 1)], Z = p[Math.min(n - 1, i + 1)], q = p[i], dx = Z[0] - A[0], dy = Z[1] - A[1], dz = Z[2] - A[2]; if (i) L += Math.hypot(q[0] - A[0], q[1] - A[1], q[2] - A[2])
    let sx, sy, sz; if (air) { sx = dy * vz - dz * vy; sy = dz * vx - dx * vz; sz = dx * vy - dy * vx } else { sx = -dy; sy = dx; sz = 0 } const l = Math.hypot(sx, sy, sz) || 1, W = (typeof w === 'function' ? w(i / (n - 1)) : w) / l; sx *= W; sy *= W; sz *= W; const al = a * (fade ? 1 - fade * (1 - i / (n - 1)) : 1) + (add ? 1 : 0), d = dash ? L / dash - off : -1, Q = [q[0] + sx, q[1] + sy, q[2] + sz, q[0] - sx, q[1] - sy, q[2] - sz, al, d]
    if (P) { vert(P[0], P[1], P[2], c, P[6], -1, P[7]); vert(Q[0], Q[1], Q[2], c, al, -1, d); vert(Q[3], Q[4], Q[5], c, al, 1, d); vert(P[0], P[1], P[2], c, P[6], -1, P[7]); vert(Q[3], Q[4], Q[5], c, al, 1, d); vert(P[3], P[4], P[5], c, P[6], 1, P[7]) } P = Q } }
function pad(x, y, s, c, a, z = 0.05) { const h = ht(x, y) + z, t = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]; for (const [i, j] of t) vert(x + i * s, y + j * s, h, c, a, 0, -1) }
const frameOn = (x, y, s, c, a, w = 0.035, o = {}) => { const h = ht(x, y) + 0.07, q = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([i, j]) => [x + i * s, y + j * s, h]); for (let i = 0; i < 4; i++) strip([q[i], q[i + 1]], w, c, a, o) }
const loopOn = (x, y, z, R, w, c, a, o) => { const p = []; for (let i = 0; i <= 32; i++) p.push([x + Math.cos(i / 32 * TAU) * R, y + Math.sin(i / 32 * TAU) * R, z]); strip(p, w, c, a, o) }
const FACE = [Math.PI, Math.PI / 2, 0, -Math.PI / 2]
function turnTo(id, want, dt) { let y = yaws.get(id); if (y == null) y = want; let d = (want - y) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; y += d * Math.min(1, dt * 16); yaws.set(id, y); return y }
// A demonstration for the title screen, solved on the spot like any other room.
function act0() { const room = U.lesson(2), w = T.solve(room, ['edge', 'reach'], 60, 3), s = T.clone(room); for (const a of w.order) T.addSelf(s, a); const h = [{ s, ev: [] }]; while (!T.won(h.at(-1).s)) { const n = T.clone(h.at(-1).s), ev = T.beat(n, w.recs.map((r) => r[n.beat] || 'w')); h.push({ s: n, ev }) } return { h, T: room.T, act: 0 } }
function scene() { // which two moments are on stage, and how far between them
  if (!G) { if (phase !== 'title' || !demo) return null; const n = demo.h.length, q = (now * 1.15) % (n + 2.4) - 1, k = clamp(Math.floor(q), 0, n - 2), t = clamp(q - k, 0, 1); return { A: demo.h[k].s, B: demo.h[k + 1].s, t: clamp(t * 1.6, 0, 1), ev: demo.h[k + 1].ev, T: demo.T, act: 0 } }
  const o = { A: G.view, B: G.view, t: 1, ev: null, T: G.T, act: G.act ?? R?.act ?? 0 }
  if (anim) { o.A = anim.a; o.B = anim.b; o.t = clamp((now - anim.t0) / anim.dur, 0, 1); o.ev = anim.ev }
  if (rewind) { const n = rewind.hist.length - 1, k = clamp((now - rewind.t0) / rewind.dur, 0, 1) * n, i = Math.min(n - 1, Math.floor(k)); if (n > 0) { o.A = rewind.hist[n - i]; o.B = rewind.hist[n - i - 1]; o.t = k - i } else o.A = o.B = rewind.hist[0]; o.back = true }
  if (scrub && G.cur) { const l = line3(), k = clamp(scrub.k, 0, l.length - 1), i = Math.min(l.length - 2, Math.floor(k)); if (i >= 0) { o.A = l[i]; o.B = l[i + 1]; o.t = k - i } o.scrub = true }
  return o
}
const line3 = () => [...G.cur.hist.map((h) => h.s), ...((fore || (fore = forecast(top()))).states || []).slice(1)]
const cv3 = { d: 26, cy: 0.4, p: 0.98, y: 0, ty: 0 }, lights = []; let nd = 0, flash = 0, slowmo = 0
const dot = (x, y, z, r, c, a, add = true) => { if (nd >= gfx.PM) return; const o = nd++ * 8; D[o] = x - 3; D[o + 1] = z; D[o + 2] = y - 3; D[o + 3] = r; D[o + 4] = c[0]; D[o + 5] = c[1]; D[o + 6] = c[2]; D[o + 7] = a + (add ? 1 : 0) }
const light = (x, y, z, s, c) => lights.push([x, y, z, s, c])
function render(dt) {
  V.w = innerWidth; V.h = innerHeight; nr = nd = 0; lights.length = 0; const Q = scene(), act = Q ? Q.act : R ? R.act : 0, k = gfx.cam, rows = G && !statue ? Math.min(3, R?.crew.length || 3) : 0, y1 = V.h - 84 - rows * 23 - 14, title0 = phase === 'title'
  let want = { d: 26, cy: 0.42, p: 0.98, y: 0, ty: 0 }; const a = V.w / V.h, fit = (w, f) => Math.max(w / (0.6187 * a), w / (0.6187 * f))
  if (title0) want = { d: fit(6.6, 0.9), cy: 0.3, p: 0.62, y: now * 0.12, ty: 0.3 }
  else if (statue) { const H = statue.h.length * 0.5; want = { d: fit(8.6, 0.72), cy: 0.47, p: 0.34, y: statue.yaw, ty: H * 0.42 } }
  else if (Q) { const f = (y1 - 92) / V.h; want = { d: fit(8.05, f * 1.02), cy: (60 + y1 - 30) / 2 / V.h + 0.01, p: 1.0, y: 0, ty: 0 }; if (replay) want = { ...want, p: 0.72, y: Math.sin((now - replay.at) * 0.35) * 0.35, d: want.d * 0.97 } }
  const e = 1 - Math.exp(-dt * 5); let dy = (want.y - cv3.y) % TAU; if (dy > Math.PI) dy -= TAU; if (dy < -Math.PI) dy += TAU; cv3.y += dy * (title0 || statue ? Math.min(1, e * 1.5) : e); for (const q of ['d', 'cy', 'p', 'ty']) cv3[q] += (want[q] - cv3[q]) * e
  k.dist = cv3.d; k.cy = cv3.cy; k.pitch = cv3.p; k.yaw = cv3.y; k.ty = cv3.ty; k.shake *= Math.exp(-dt * 8)
  gfx.put('shaft', 3, 3, 0, { c: C3(['#3a4468', '#4b3a58', '#573a44'][act]), glow: 0 }); for (const [x, y, s, r, z] of [[-1.6, -0.9, 1.5, 0.22, -1.3], [7.9, 1.4, 1.15, -0.29, -1.5], [7.1, 7.6, 1.7, 0.2, -1.4], [-1.4, 6.6, 1.2, -0.27, -1.6]]) gfx.put('gear', x, y, z, { s, roll: now * r * (rewind ? -14 : 1), lean: 0.5, yaw: x > 3 ? -0.6 : 0.6 })
  if (Q) { stage = Q.B; board(Q); if (statue) statueDraw(); else people(Q, dt); marks(Q) }
  for (const r of rings) { const u = r.t / r.l; loopOn(r.x, r.y, ht(r.x, r.y) + 0.12, r.R * ease.outCubic(u), 0.09 * (1 - u) + 0.01, r.c, (1 - u) * 0.95, { add: true }) }
  for (const s of sparks) dot(s.x, s.y, s.z, s.r * 2.2, s.c, (1 - s.t / s.l) * 0.95, s.add)
  for (let i = 0; i < 26; i++) { const u = (i * 0.618 + now * 0.013 * (1 + (i % 3))) % 1, q = i * 2.4 + now * 0.05; dot(3 + Math.cos(q) * (2 + i % 5), 3 + Math.sin(q) * (2 + i % 4), u * 5 - 0.5, 0.07, gfxAcc[act], 0.3 * Math.sin(u * 3.14)) }
  gfx.draw({ nr, nd, lights: lights.sort((x, y) => y[3] - x[3]), act, beat: Q ? (Q.A.beat + (Q.B.beat - Q.A.beat) * Q.t) / Q.T : 0.98 + Math.sin(now * 6) * 0.001, slow: rewind ? Math.sin(Math.PI * clamp((now - rewind.t0) / rewind.dur, 0, 1)) : scrub ? 0.55 : 0, flash, dim: title0 || Q ? 0 : 0.35, t: now })
  over2d(Q)
}
const gfxAcc = [[.4, .9, .8], [1, .65, .3], [1, .4, .5]]
const STONE = [['#6f7aa6', '#7a86b4', '#98a4d0', '#4d5682'], ['#8a6a92', '#9676a0', '#c096b8', '#60487a'], ['#94686e', '#a07276', '#cc9690', '#6c4252']]
function board({ B, act }) {
  const P = STONE[act], born0 = G && !replay && !statue ? now - G.seenAt : 9
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const q = B.g[y * N + x], b = ease.outCubic(clamp((born0 - (x + (N - y)) * 0.035) * 2.2, 0, 1)), z = ht(x, y) - (1 - b) * 5, c = C3(P[(x + y) % 2]); if (b <= 0) continue
    if (q === T.WALL) { gfx.put('wall', x, y, z, { c: C3(P[3]), sy: 1 + ((x * 7 + y * 3) % 4) * 0.05 }); continue } if (q === T.PIT) { gfx.put('tile', x, y, -1.9, { c: [.05, .05, .09] }); continue }
    if (q === T.CRACK) { gfx.put('crack', x, y, z, { c }); gfx.put('tile', x, y, z - 0.34, { c: [.12, .1, .14] }) } else gfx.put('tile', x, y, z, { c: ht(x, y) ? C3(P[2]) : c })
    if (ht(x, y)) { gfx.put('cap', x, y, z + 0.005, { c: C3(P[2]) }); }
  }
  for (const p of B.plates) { const on = T.selfAt(B, p.x, p.y) || T.foeAt(B, p.x, p.y); gfx.put('plate', p.x, p.y, ht(p.x, p.y) - (on ? 0.05 : 0), { c: C3(GATE[p.g]), glow: on ? 0.6 : 0, yaw: p.g * 0.785 }) }
  for (const t of B.gates) { const open = B.g[t.y * N + t.x] === T.OPEN, id = 'g' + t.x + t.y, v = clamp((yaws.get(id) ?? (open ? 1 : 0)) + (open ? 0.09 : -0.09), 0, 1); yaws.set(id, v); gfx.put('posts', t.x, t.y, ht(t.x, t.y), { c: C3(GATE[t.g]) }); if (v < 0.98) gfx.put('gate', t.x, t.y, ht(t.x, t.y) - v * 1.2, { c: C3(GATE[t.g]) }) }
  if (B.altar) { const [x, y] = B.altar, z = ht(x, y); gfx.put('altar', x, y, z, { c: C3(P[2]) }); light(x, y, z + 1.2, B.done ? 2.2 : 0.35, [1, .55, .2]); if (B.done) fireAt(x, y, z + 0.6, 1.5); else loopOn(x, y, z + 0.06, 0.44, 0.03, [1, .7, .3], 0.5 + 0.3 * Math.sin(now * 3), { add: true }) }
  for (const b of B.bells) { const lit = b.r >= 0 && b.r === B.beat - 1, z = ht(b.x, b.y); gfx.put('frame', b.x, b.y, z); gfx.put('bell', b.x, b.y, z, { roll: lit ? Math.sin(now * 16) * 0.3 : Math.sin(now * 1.3 + b.x) * 0.02, glow: lit ? 1 : 0, c: GOLD }); if (lit) light(b.x, b.y, z + 1, 1.4, [1, .8, .3]) }
}
const fireAt = (x, y, z, s = 1, hot = 0) => { const f = 1 + Math.sin(now * 17 + x) * 0.12; gfx.put('flame', x, y, z, { s: 0.62 * s, sy: f * 1.1, yaw: now * 3 }); light(x, y, z + 0.5, 1.5 * s * f, hot > 0.6 ? [1.2, .25, .1] : [1.2, .6, .2]); dot(x, y, z + 0.2, 1.5 * s, [1, .45, .12], 0.3); if (Math.random() < 0.35) burst(x, y, z + 0.2, 1, [[1, .6, .2]], { s: 0.25, up: 1.2, g: -1.5, l: 0.7, r: 0.05 }) }
function pose(p, q, t, id, ev, i) { // where someone is between two beats
  const e = ease.outCubic(t), mv = p.x !== q.x || p.y !== q.y, z0 = ht(p.x, p.y), z1 = ht(q.x, q.y), far = Math.abs(p.x - q.x) + Math.abs(p.y - q.y); let x = p.x + (q.x - p.x) * e, y = p.y + (q.y - p.y) * e, z = z0 + (z1 - z0) * (z1 > z0 ? ease.outCubic(clamp(t * 1.5, 0, 1)) : e * e), lean = 0, sy = 1, want = null
  if (mv && t < 1) { z += Math.sin(Math.PI * t) * (z0 !== z1 ? 0.35 : far > 1 ? 0.06 : 0.13); lean = Math.sin(Math.PI * t) * (far > 1 ? 0.6 : 0.24); sy = 1 + Math.sin(TAU * t) * 0.07 } if (mv) want = Math.atan2(q.x - p.x, q.y - p.y)
  if (ev && i != null) for (const v of ev) if (v.i === i) { if (v.t === 'strike' || v.t === 'bump' || v.t === 'high') { const k = Math.sin(Math.PI * clamp(t * 1.25, 0, 1)) * (v.t === 'strike' ? 0.42 : 0.14), d = DIR[v.d]; x += d[0] * k; y += d[1] * k; lean = k * 1.1; want = FACE[v.d] } if (v.t === 'shot' || v.t === 'haul') want = Math.atan2(v.x2 - v.x, v.y2 - v.y) }
  return { x, y, z, lean, sy, want, mv }
}
function people({ A, B, t, ev, back, scrub: sc }, dt) {
  const mineI = G?.cur ? G.cur.i : -1, fl = B.flame
  for (const f of B.foes) {
    const p = A.foes.find((o) => o.id === f.id) || { ...f, hp: 0, born: 1 }, gone = f.hp <= 0; if (gone && (p.hp <= 0 || t >= 1)) continue
    const from = p.born ? f : p, q = pose(from, f, t, 'f' + f.id), F = FOES[f.k], big = F.boss, fell = ev?.some((v) => v.t === 'plunge' && v.x === f.x && v.y === f.y); let { x, y, z, lean } = q, s = big ? 1.02 : 1.24
    const hit = ev?.find((v) => v.t === 'blow' && v.fx === f.x && v.fy === f.y && f.k !== 'maul' && !big); if (hit && !back) { const l = Math.sin(Math.PI * t) * 0.35; x += Math.sign(hit.x - f.x) * l; y += Math.sign(hit.y - f.y) * l; lean += l }
    if (f.aim) { lean -= 0.16; x += Math.sin(now * 36) * 0.012 } if (f.down) { lean = 1.35; z += 0.12 } if (fell && gone) z -= t * t * 5; if (p.born) s *= ease.outCubic(t)
    const yaw = turnTo('f' + f.id, big && f.k !== 'under' ? 0 : FACE[f.face ?? 2], dt), hot = ev?.some((v) => v.t === 'hit' && v.x === f.x && v.y === f.y) ? clamp(1 - Math.abs(t - 0.45) * 5, 0, 1) * 0.8 : 0
    const ghost = f.k === 'flicker' && !T.flickerSolid(B, f), c = C3(f.daze ? '#77778a' : SKIN[f.k]), sy = (1 + Math.sin(now * 2.6 + f.id) * 0.02) * q.sy * (f.k === 'needle' ? 1 : 1), o = { yaw, s, sy, lean, c, flash: hot, gone: gone && !fell ? clamp(t * 1.4 - 0.4, 0, 1) * 0.9 : 0, a: ghost ? 0.32 : 1, glow: f.aim ? 0.35 : 0 }
    const name = f.k === 'twin' ? (f.id === f.pair ? 'twinA' : 'twinB') : f.k; gfx.put(name, x, y, z + (f.k === 'needle' ? Math.sin(now * 2 + f.id) * 0.05 : 0), o)
    if (big && f.k !== 'under') { const n = f.n || 0, hs = f.k === 'hour' ? [n, n + 4, ...(f.hp <= f.max / 2 ? [n + 2] : [])] : [-n, ...(f.hp <= f.max / 2 ? [4 - n] : [])]; for (const h of hs) gfx.put('hand', x, y + 0.2, z + 0.92, { roll: -h * TAU / 8, s: 0.92 }); light(x, y + 0.8, z + 1.3, 0.7, f.k === 'hour' ? [1, .8, .5] : [.6, .45, 1]) }
    if (f.k === 'lantern' && !gone) { light(x, y, z + 0.6, 1.1, [1, .7, .3]); frameOn(f.x, f.y, 1.46, [1, .8, .45], 0.35, 0.03, { add: true }) } if (f.k === 'fuse' && Math.random() < 0.3) burst(x, y, z + 0.88, 1, [[1, .6, .2]], { s: 0.4, up: 0.8, l: 0.35, r: 0.04 })
    if (f.k === 'grudge' && !gone) { const u = B.selves.find((o) => o.hp > 0); if (u) gfx.put('gem', x, y, z + 1.12, { s: 0.13, c: C3(col(u.a)), yaw: now * 2 }) }
    if (f.perch && !gone) gfx.put('gem', x, y, z + 0.03, { s: 0.0001 })
  }
  for (const u of B.selves) {
    const p = A.selves.find((o) => o.i === u.i) || u, gone = u.hp <= 0; if (gone && (p.hp <= 0 || t >= 1)) { if (!back) gfx.put('key', u.x, u.y, ht(u.x, u.y) + 0.1, { yaw: u.i, lean: 1.2, s: 1.3, c: C3(col(u.a)) }); continue }
    const q = pose(p, u, t, 's' + u.i, ev, u.i), sh = (S, w) => { const l = S.selves.filter((o) => o.hp > 0 && o.x === w.x && o.y === w.y); return l.length > 1 ? (l.findIndex((o) => o.i === w.i) - (l.length - 1) / 2) * 0.44 : 0 }, off = sh(A, p) * (1 - t) + sh(B, u) * t, solo = u.i === mineI || !!replay || !G, c = C3(col(u.a))
    const lift = ev && t < 1 && ht(u.x, u.y) > ht(p.x, p.y) ? 0.08 : 0, x = q.x + off, y = q.y + Math.abs(off) * 0.2, yaw = turnTo('s' + u.i, q.want ?? yaws.get('s' + u.i) ?? Math.PI, dt), hot = ev?.some((v) => v.t === 'wound' && v.i === u.i) ? clamp(1 - Math.abs(t - 0.45) * 5, 0, 1) : 0
    const o = { yaw, sy: q.sy * (1 + Math.sin(now * 3 + u.i * 2) * 0.018), lean: q.lean, c, a: solo ? 1 : 0.58, flash: hot, gone: gone ? clamp(t * 1.5 - 0.5, 0, 1) : 0, glow: solo ? 0.16 : 0.3, s: 1.3 }
    gfx.put('s_' + u.a, x, y, q.z + lift, o); gfx.put('key', x - Math.sin(yaw) * 0.26, y - Math.cos(yaw) * 0.26, q.z + 0.54, { s: 1.3, yaw, roll: now * 1.6, a: o.a, gone: o.gone })
    if (u.i === mineI && !replay) { loopOn(x, y, q.z + 0.06, 0.44, 0.035, c, 0.85, { add: true }); light(x, y, q.z + 0.9, 0.55, c.map((v) => v + 0.15)) } else if (!gone) light(x, y, q.z + 0.8, 0.28, c)
    if (u.lure) loopOn(x, y, q.z + 0.3, 0.5 + 0.08 * Math.sin(now * 8), 0.04, c, 0.7, { add: true })
    if (fl && fl.by === u.i && !B.done) fireAt(x, y, q.z + 1.2, 0.8, 1 - (T.heatOf(B.up) - fl.heat) / 4)
  }
  if (fl && fl.by < 0 && !B.done) fireAt(fl.x, fl.y, ht(fl.x, fl.y) + 0.02, 1.1)
  for (const b of B.bombs) { gfx.put(b.all ? 'spark' : 'charge', b.x, b.y, ht(b.x, b.y) + (b.all ? 0.25 : 0), { c: [1, .35, .1], s: b.all ? 0.35 : 1 + Math.sin(now * 12) * 0.06 }); light(b.x, b.y, 0.6, 0.6, [1, .4, .1]); if (b.all || B.up.bang) frameOn(b.x, b.y, 1.44, [1, .6, .2], 0.6, 0.03, { dash: 0.22, off: now }); else for (const [dx, dy] of DIR) if (T.inside(b.x + dx, b.y + dy)) frameOn(b.x + dx, b.y + dy, 0.4, [1, .5, .2], 0.5, 0.025, { dash: 0.2, off: now }) }
  if (ev && !back && t < 1) for (const v of ev) { const w = 1 - t, z = (x, y) => ht(x, y) + 0.45, L = (c, wd, wob = 0) => { const p = []; for (let i = 0; i <= 10; i++) { const u = i / 10; p.push([v.x + (v.x2 - v.x) * u, v.y + (v.y2 - v.y) * u, z(v.x, v.y) + (z(v.x2, v.y2) - z(v.x, v.y)) * u + Math.sin(u * 3.14) * wob]) } strip(p, wd * w, c, w, { add: true, air: true }); strip(p, wd * w * 0.35, WHITE, w, { add: true, air: true }) }
    if (v.t === 'dash') L(C3(col('edge')), 0.42); if (v.t === 'shot') L(C3(col('reach')), 0.14); if (v.t === 'haul') L(C3(col('hook')), 0.1, 0.3); if (v.t === 'swap') L(C3(col('veil')), 0.3, 0.7); if (v.t === 'bolt') L(RED, 0.16)
    if (v.t === 'strike') { const d = DIR[v.d], p = [], g = Math.atan2(d[1], d[0]); for (let i = 0; i <= 12; i++) { const a = g - 1.15 + 2.3 * i / 12 * clamp(t * 2.2, 0, 1); p.push([v.x + Math.cos(a) * 0.72, v.y + Math.sin(a) * 0.72, z(v.x, v.y) + 0.05 + i * 0.012]) } strip(p, (u) => 0.13 * u * w + 0.005, WHITE, w, { add: true }) }
    if (v.t === 'blow') { pad(v.x, v.y, 0.46 * (0.5 + t * 0.5), RED, w * 0.7 + 1, 0.09); strip([[v.x, v.y, z(v.x, v.y) + 1.6 * w], [v.x, v.y, z(v.x, v.y) - 0.4]], 0.16 * w, RED, w, { add: true, air: true }) } }
}
const at0 = ([x, y], j = 0) => [x + j, y + j, ht(x, y) + 0.11]
function paths(F, alpha) { for (const o of F) { if (o.p.length < 2 && !o.fall) continue; const j = (o.i - 1) * 0.1, c = C3(col(o.a)); strip(o.p.map((q) => at0(q, j)), 0.05, c, alpha, { dash: 0.26, off: now * 1.4 }); const e = at0(o.p.at(-1), j); if (o.fall) { for (const s of [-1, 1]) strip([[e[0] - 0.16, e[1] - 0.16 * s, e[2] + 0.02], [e[0] + 0.16, e[1] + 0.16 * s, e[2] + 0.02]], 0.05, RED, 1) } else loopOn(e[0], e[1], e[2], 0.11, 0.035, c, alpha) } }
function promise(B, soft) {
  for (const m of B.marks) { const f = B.foes.find((o) => o.id === m.f); if (!f || f.hp <= 0 || f.daze || f.down || !T.inside(m.x, m.y) || T.at(B, m.x, m.y) === T.WALL) continue; const k = 0.4 + 0.14 * Math.sin(now * 7)
    if (soft) { frameOn(m.x, m.y, 0.42, [1, .45, .45], 0.95, 0.03, { dash: 0.2, off: now }); continue }
    pad(m.x, m.y, 0.46, RED, m.line ? k * 0.55 : k, 0.055); frameOn(m.x, m.y, 0.46, [1, .4, .35], 0.8, 0.025); if (m.line) { const [dx, dy] = DIR[m.d], z = ht(m.x, m.y) + 0.1; strip([[m.x - dx * 0.14 - dy * 0.16, m.y - dy * 0.14 - dx * 0.16, z], [m.x + dx * 0.1, m.y + dy * 0.1, z], [m.x - dx * 0.14 + dy * 0.16, m.y - dy * 0.14 + dx * 0.16, z]], 0.035, WHITE, 0.75) } }
}
function marks({ B, t, back }) {
  if (statue || !G) return; if (!back && t > 0.6) promise(B); const pk = hold && hold.peek && !scrub
  for (const f of B.foes) if (f.pair && f.hp > 0) { const o = B.foes.find((q) => q !== f && q.pair === f.pair && q.id > f.id); if (o && o.hp > 0) strip([[f.x, f.y, ht(f.x, f.y) + 0.5], [o.x, o.y, ht(o.x, o.y) + 0.5]], 0.025, [.7, .92, 1], 0.6, { dash: 0.2, air: true, off: now }) }
  if (anim || rewind || scrub || replay) return
  if (pk) { paths(pk.fore, 0.95); promise(pk.s, true); for (const f of pk.s.foes) { const p = B.foes.find((o) => o.id === f.id); if (p && f.hp > 0 && (p.x !== f.x || p.y !== f.y)) { strip([at0([p.x, p.y]), at0([f.x, f.y])], 0.03, WHITE, 0.8); loopOn(f.x, f.y, ht(f.x, f.y) + 0.12, 0.2, 0.03, WHITE, 0.8) } } const u = pk.s.selves[G.cur.i]; frameOn(u.x, u.y, 0.46, WHITE, 1, 0.045) } else if (fore && phase === 'play') paths(fore, 0.7)
  if (phase !== 'play') return
  const u = me(), M = ASPECTS[u.a], c = C3(col(u.a)), H = T.reachOf(B, u)
  for (let d = 0; d < 4; d++) for (let k = 1; k <= (aimSkill && M.dirs ? 7 : 1); k++) {
    const x = u.x + DIR[d][0] * k, y = u.y + DIR[d][1] * k, q = T.at(B, x, y), steep = T.hi(B, x, y) > H; if (q === T.WALL || (q === T.PIT && !aimSkill) || (q === T.SHUT && aimSkill)) break
    if (q !== T.PIT) { const boost = T.hi(B, x, y) > T.hi(B, u.x, u.y); frameOn(x, y, 0.43, steep ? [.6, .62, .7] : boost ? GOLD : c, steep ? 0.35 : aimSkill ? 0.9 : 0.55, boost && !steep ? 0.05 : 0.03, boost && !steep ? { add: true } : {}) }
    if (steep || q === T.BELL || (aimSkill && ((T.foeAt(B, x, y) && u.a !== 'edge') || (u.a === 'edge' && k >= (R.up.dash4 ? 5 : 3))))) break
  }
}
function statueDraw() { // each self a strand, time running upward
  const q = statue, n = q.h.length, rise = 0.5, up = clamp((now - q.t0) * 3.2, 0, n - 1), end = q.h[n - 1]
  const strand = (get, c, w, name) => { const p = []; let z = 0, dead = false; for (let i = 0; i < n && !dead; i++) { const a = get(q.h[i]), b = i + 1 < n ? get(q.h[i + 1]) : null; if (!a || a.hp <= 0) break; for (let j = 0; j < 6; j++) { const k = i + j / 6; if (k > up) break; const e = b && b.hp > 0 ? (j / 6) * (j / 6) * (3 - j / 3) : 0; p.push([a.x + (b ? b.x - a.x : 0) * e + (a.off || 0), a.y + (b ? b.y - a.y : 0) * e, 0.12 + ht(a.x, a.y) * (1 - e) + (b ? ht(b.x, b.y) : 0) * e + k * rise]); if (!b) break } if (b && b.hp <= 0) dead = true; if (i <= up && name) gfx.put('gem', a.x + (a.off || 0), a.y, 0.12 + ht(a.x, a.y) + i * rise, { s: 0.17, c, yaw: now }) }
    if (p.length > 1) { strip(p, w, c, 0.95, { air: true }); strip(p, w * 3.4, c, 0.28, { air: true, add: true }) } const l = p.at(-1); if (l && name) { gfx.put('s_' + name, l[0], l[1], l[2] + 0.06, { c, yaw: q.yaw, s: 0.85, glow: 0.2, a: up >= n - 1 || !dead ? 1 : 0.4 }); light(l[0], l[1], l[2] + 0.5, 0.9, c) } else if (l) dot(l[0], l[1], l[2], 0.3, [.9, .85, .7], 0.5) }
  for (const u of end.selves) strand((s) => ({ ...s.selves.find((o) => o.i === u.i), off: (u.i - 1) * 0.12 }), C3(col(u.a)), 0.075, u.a); for (const f of q.h[0].foes) strand((s) => s.foes.find((o) => o.id === f.id), [.75, .7, .6], 0.022)
  for (let i = 1; i < n; i++) if (i <= up && q.h[i].chords > q.h[i - 1].chords) for (const f of q.h[i].foes) if (f.hb === q.h[i].beat - 1 && f.hm) { gfx.put('gem', f.x, f.y, 0.4 + ht(f.x, f.y) + i * rise, { s: 0.5, c: GOLD, yaw: now * 1.5 }); dot(f.x, f.y, 0.4 + ht(f.x, f.y) + i * rise, 1.6, GOLD, 0.4) }
}
function gallery(i) { const l = save.get('kept', []), k = l[i]; hide(); const room = T.unpack(k.r), s = T.clone(room); for (const a of k.o) T.addSelf(s, a); const h = [s]; while (!T.won(h.at(-1)) && h.at(-1).beat < room.T) { const n = T.clone(h.at(-1)); T.beat(n, k.q.map((r) => r[n.beat] || 'w')); h.push(n) } G = { room, T: room.T, order: k.o, recs: k.q, cur: null, view: h.at(-1), seenAt: now - 9, act: k.a }; phase = 'gallery'; statue = { h, t0: now, yaw: 0.5, spin: 0.3, i, name: `${k.n} · ${i + 1} of ${l.length}` }; bar() }

// ---------- words on glass ----------
const ctxt = (s, x, y, size, c = '#fff', w = 700, line2 = 3.5) => { cx.font = `${w} ${size}px system-ui`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; if (line2) { cx.lineWidth = line2; cx.lineJoin = 'round'; cx.strokeStyle = 'rgba(6,7,16,.85)'; cx.strokeText(s, x, y) } cx.fillStyle = c; cx.fillText(s, x, y) }
const cell = (a, x, y, r, c, bg) => { cx.save(); cx.translate(x, y); cx.fillStyle = c; if (bg) { cx.strokeStyle = bg; cx.lineWidth = 3 } cx.beginPath(); if (a[1] != null) { cx.rotate(+a[1] * Math.PI / 2); cx.moveTo(0, -r); cx.lineTo(r * 0.9, r * 0.6); cx.lineTo(-r * 0.9, r * 0.6); cx.closePath(); if (bg) cx.stroke(); cx.fill(); if (a[0] === 's') { cx.fillStyle = '#fff'; cx.fillRect(-1.4, -r * 0.6, 2.8, r * 1.5) } } else { cx.arc(0, 0, a === 's' ? r * 0.8 : r * 0.35, 0, TAU); if (bg) cx.stroke(); cx.fill() } cx.restore() }
function over2d(Q) {
  const r = Math.min(devicePixelRatio || 1, 2), c = cx; if (ov.width !== (V.w * r | 0) || ov.height !== (V.h * r | 0)) { ov.width = V.w * r; ov.height = V.h * r } c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, V.w, V.h); if (!G || !Q) return
  const P = (x, y, z) => gfx.project(x, y, ht(x, y) + z), { A, B, t } = Q
  if (statue) { ctxt(statue.name || 'The minute you made', V.w / 2, 30, 17, '#e8dfc8', 400); ctxt('time runs upward', V.w / 2, 52, 12.5, '#a9adc6', 500); if (phase === 'statue') ctxt('tap to go on', V.w / 2, V.h - 42, 12.5, '#ffffff99', 500); return }
  const e = ease.outCubic(t)
  for (const f of B.foes) { if (f.hp <= 0) continue; const p = A.foes.find((o) => o.id === f.id) || f, tall = FOES[f.k].boss ? 1.9 : f.k === 'needle' ? 1.65 : 1.3, [x, y] = gfx.project(p.x + (f.x - p.x) * e, p.y + (f.y - p.y) * e, ht(f.x, f.y) + tall); if (f.max > 1) { const w = Math.min(8, (FOES[f.k].boss ? 70 : 34) / f.max); c.fillStyle = 'rgba(6,7,16,.75)'; c.fillRect(x - f.max * w / 2 - 1.5, y - 2.5, f.max * w + 3, 7); for (let i = 0; i < f.max; i++) { c.fillStyle = i < f.hp ? '#ff6a78' : 'rgba(255,255,255,.2)'; c.fillRect(x + (i - f.max / 2) * w + 0.5, y - 1, w - 1, 4) } } if (f.k === 'caller') ctxt(3 - ((f.n || 0) % 3), x + 13, y - 2, 13, '#d9c6ff'); if (f.daze) ctxt('✶', x, y - 9, 17, '#ffe66b'); else if (f.perch && phase === 'play' && !anim) ctxt('⌃', x, y - (f.max > 1 ? 9 : 2), 13, '#c9d2ff') }
  for (const b of B.bombs) { const [x, y] = P(b.x, b.y, 0.5); ctxt(b.n, x, y, 16, '#ffd76a', 800) }
  const l = B.flame; if (l && l.by >= 0 && !B.done && !replay) { const u = B.selves[l.by], left = Math.max(0, T.heatOf(B.up) - l.heat), [x, y] = P(u.x, u.y, 1.8); ctxt(left, x, y - 8, 17, left <= 1 ? '#ff5a5a' : '#fff', 800) }
  if (G.cur && !anim && phase === 'play' && !scrub) for (const u of B.selves) { if (u.hp <= 0) continue; if (u.hp > 1) { const [x, y] = P(u.x, u.y, -0.05); for (let i = 0; i < u.hp; i++) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x + (i - (u.hp - 1) / 2) * 8, y + 6, 2.4, 0, TAU); c.fill() } } if (u.i === G.cur.i) continue; const a = G.recs[u.i]?.[B.beat], n = B.selves.filter((o) => o.hp > 0 && o.x === u.x && o.y === u.y); if (a) { const [x, y] = P(u.x + (n.length > 1 ? (n.indexOf(u) - (n.length - 1) / 2) * 0.36 : 0), u.y, l && l.by === u.i ? 2.05 : 1.42); cell(a, x, y, 7.5, col(u.a), 'rgba(6,7,16,.8)') } }
  const pk = hold && hold.peek && !scrub ? hold.peek : null
  if (pk) { const seen = {}, LAB = { die: ['✝', '#fff'], hit: [0, '#ffd76a'], block: ['blocked', '#9fd0ff'], wound: ['♥−1', '#ff5a6e'], chord: ['CHORD', '#ffe066'], ring: ['ding', '#ffe066'], shade: ['shielded', '#ffd98f'], miss: ['not solid', '#b9b0ff'], toll: ['needs two', '#c9a7ff'], burn: ['burns', '#ff7a4a'], take: ['takes it', '#ffb35c'], plunge: ['falls', '#fff'], drop: ['tumbles', '#ffd76a'], high: ['needs a boost', '#c9d2ff'] }; for (const v of pk.ev) { const L = LAB[v.t]; if (!L) continue; const k = v.x + ',' + v.y, n = (seen[k] = (seen[k] || 0) + 1) - 1, [x, y] = P(v.x, v.y, 1.45); ctxt(L[0] || '−' + v.n, x, y - n * 15, 14, L[1], 800, 4) } }
  for (const p of pops) { const u = p.t / 0.95, [x, y] = gfx.project(p.x, p.y, p.z + ease.outCubic(u) * 0.8); c.globalAlpha = 1 - u * u; ctxt(p.s, clamp(x, 34, V.w - 34), y, p.size * (1 + Math.max(0, 0.45 - p.t * 4)), p.c, 800, 4) } c.globalAlpha = 1
  if (rewind) { c.globalAlpha = Math.sin(Math.PI * clamp((now - rewind.t0) / rewind.dur, 0, 1)); ctxt('◀◀', V.w / 2, V.h * 0.4, 58, '#fff', 700, 0); c.globalAlpha = 1 }
  hud(Q)
}
function hud(Q) {
  const c = cx, goal = GOALS[G.room.goal], boss = G.room.foes.find((f) => FOES[f.k].boss), less = R?.lesson != null
  if (!R || phase === 'gallery') { if (replay) ctxt('tap to skip', V.w / 2, V.h - 42, 12.5, '#ffffff99', 500); return }
  ctxt(less ? `Lesson ${R.lesson + 1} of ${U.LESSONS.length}` : boss ? FOES[boss.k].name : `${goal.icon} ${goal.name}`, V.w / 2, 24, 17, '#efe6cf', 600)
  if (!less) ctxt(`${candles(R.candles)}   ⏳ ${R.sand}   ${G.way ? `tower: ${G.way.selves} ${G.way.selves === 1 ? 'self' : 'selves'}` : ''}`, V.w / 2, 47, 12.5, '#d6d2ea', 500)
  const n = Math.min(3, R.crew.length), rh = 23, y0 = V.h - 84 - n * rh, cw = Math.min(34, (V.w - 84) / G.T), x0 = V.w / 2 - cw * G.T / 2 + 22, rows = G.order.map((a, i) => [a, G.recs[i]]); if (G.cur) rows[G.cur.i] = [G.cur.a, G.cur.rec]; line = { x0, y0, cw, rh, n }
  const b = Q.A.beat + (Q.B.beat - Q.A.beat) * Q.t; c.fillStyle = 'rgba(6,7,16,.5)'; c.beginPath(); c.roundRect(x0 - 62, y0 - 7, cw * G.T + 70, n * rh + 9, 10); c.fill()
  for (let i = 0; i < n; i++) { const row = rows[i], y = y0 + i * rh, mine = G.cur && G.cur.i === i && !replay; c.fillStyle = row ? col(row[0]) : 'rgba(255,255,255,.25)'; c.font = `${mine ? 800 : 600} 11px system-ui`; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(row ? ASPECTS[row[0]].name : '—', x0 - 8, y + 10); for (let k = 0; k < G.T; k++) { const a = row && row[1][k]; c.fillStyle = a ? col(row[0]) + (k < b ? 'cc' : '66') : mine ? 'rgba(255,255,255,.13)' : 'rgba(255,255,255,.06)'; c.beginPath(); c.roundRect(x0 + k * cw + 1, y, cw - 2, rh - 4, 4); c.fill(); if (a) cell(a, x0 + k * cw + cw / 2, y + (rh - 4) / 2, 6, '#10121f') } }
  if (G.cur || replay || rewind) { const x = x0 + Math.min(G.T, b) * cw; c.strokeStyle = scrub ? '#c9a7ff' : '#fff'; c.lineWidth = scrub ? 3 : 2; c.beginPath(); c.moveTo(x, y0 - 5); c.lineTo(x, y0 + n * rh - 1); c.stroke(); c.fillStyle = c.strokeStyle; c.beginPath(); c.arc(x, y0 - 5, scrub ? 6 : 4, 0, TAU); c.fill() }
  if (replay) { ctxt(replay.title, V.w / 2, V.h - 60, 22, '#fff', 300); ctxt('tap to skip', V.w / 2, V.h - 34, 12, '#ffffff99', 500) }
  else if (scrub) ctxt(scrub.k > G.cur.rec.length ? 'what happens if you only wait' : 'what has happened', V.w / 2, y0 - 24, 13.5, '#d9c6ff', 600)
  else if (note && now - note.t < note.d) { c.globalAlpha = Math.min(1, note.d - (now - note.t)); wrap(note.s, y0 - 16); c.globalAlpha = 1 }
}
function wrap(s, bottom) { const c = cx; c.font = '500 14px system-ui'; const L = []; let l = ''; for (const q of s.split(' ')) { if (c.measureText(l + q).width > V.w - 44) { L.push(l); l = '' } l += q + ' ' } L.push(l); const h = L.length * 18 + 10, w = Math.max(...L.map((q) => c.measureText(q).width)) + 24; c.fillStyle = 'rgba(8,9,20,.82)'; c.beginPath(); c.roundRect(V.w / 2 - w / 2, bottom - h, w, h, 11); c.fill(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ece8f8'; L.forEach((q, i) => c.fillText(q, V.w / 2, bottom - h + 14 + i * 18)) }

// ---------- time ----------
let frames = 0, slowF = 0.016
// Real time between frames decides how fine the picture is; hopeless phones get the simple one.
function pace(raw) { if (raw > 1 || gfx.flat) { frames = 0; return } frames++; slowF = slowF * 0.92 + raw * 0.08; if (slowF < 0.027 || frames < (slowF > 0.06 ? 20 : 60)) return; if (gfx.qual > 0.4) { gfx.quality(gfx.qual * (slowF > 0.06 ? 0.6 : 0.82)); frames = 0; slowF = 0.02 } else if (slowF > 0.11 && frames > 50 && !navigator.webdriver) useFlat('3D was crawling on this phone, so here is the simple view. You can switch back on the title screen.') }
let padT = 0, tock = 0
const PADS = [[220, 277, 330], [196, 247, 311], [185, 233, 277]]
function update(dt) {
  now += dt; flash *= Math.exp(-dt * 8); 
  for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; if ((s.t += dt) > s.l) { sparks[i] = sparks[sparks.length - 1]; sparks.pop(); continue } s.vz -= s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; const f = ht(Math.round(s.x), Math.round(s.y)); if (s.z < f && s.z > f - 0.3 && s.vz < 0) { s.vz *= -0.4; s.vx *= 0.6; s.vy *= 0.6; s.z = f } }
  for (const [L, m] of [[rings, null], [pops, 0.95]]) for (let i = L.length - 1; i >= 0; i--) if ((L[i].t += dt) > (m || L[i].l)) L.splice(i, 1)
  if (!sfx.muted && phase !== 'title') { if ((padT -= dt) < 0) { padT = 5.5; const p = PADS[R?.act || 0], k = [1, 0.89, 0.75, 1.12][(Math.random() * 4) | 0]; p.forEach((f, i) => tone({ type: 'sine', f: f * k / 2, d: 6, v: 0.028, delay: i * 0.3 })) } if ((tock -= dt) < 0) { tock = 1; tone({ noise: true, f: Math.floor(now) % 2 ? 2600 : 2000, d: 0.02, v: 0.03, filter: 'bandpass', q: 6 }) } }
  if (statue) { statue.yaw += statue.spin * dt; if (phase === 'statue' && now - statue.t0 > 6.5) uncarve() }
  if (anim) { if (!anim.played && now - anim.t0 > anim.dur * 0.4) { anim.played = true; playFx(anim.ev) } if (now - anim.t0 >= anim.dur) land() }
  if (rewind && now - rewind.t0 >= rewind.dur) endRewind()
  if (replay) replayStep()
}

// ---------- input ----------
const cv = $('#c'), tile = (e) => gfx.pick(e.clientX, e.clientY, ht) || [-1, -1]; let turn3 = null
function aimAt(x, y) { const a = actionFor(x, y); hold.a = a; hold.peek = a ? peek(a) : null }
const onLine = (e) => line && G?.cur && e.clientY > line.y0 - 14 && e.clientY < line.y0 + line.n * line.rh && e.clientX > line.x0 - 8 && e.clientX < line.x0 + line.cw * G.T + 8, beatAt = (e) => clamp((e.clientX - line.x0) / line.cw, 0, G.T)
cv.addEventListener('pointerdown', (e) => {
  if (!G) return; try { cv.setPointerCapture(e.pointerId) } catch {} if (anim && !rewind) land()
  if (statue) { turn3 = { x: e.clientX, m: 0 }; statue.spin = 0; return } if (replay) return skipReplay()
  if ((phase === 'play' || phase === 'ended') && !anim && onLine(e)) { scrub = { k: beatAt(e), x: e.clientX, id: e.pointerId, tap: true }; return }
  const [x, y] = tile(e), f = T.inside(x, y) && T.foeAt(G.view, x, y); if (f && (phase !== 'play' || Math.abs(x - me().x) + Math.abs(y - me().y) > 1)) say(`${FOES[f.k].name}: ${FOES[f.k].text}${f.perch ? ' This one keeps to its ledge.' : ''}`, 5)
  if (phase !== 'play' || anim) return; hold = { id: e.pointerId, x, y }; aimAt(x, y)
})
cv.addEventListener('pointermove', (e) => { if (turn3 && statue) { const d = e.clientX - turn3.x; turn3.x = e.clientX; turn3.m += Math.abs(d); statue.yaw -= d * 0.01; return } if (scrub && scrub.id === e.pointerId) { if (Math.abs(e.clientX - scrub.x) > 6) scrub.tap = false; const k = beatAt(e); if (Math.floor(k) !== Math.floor(scrub.k)) tone({ noise: true, f: 3200, d: 0.02, v: 0.08, filter: 'highpass' }); scrub.k = k; return } if (!hold || hold.id !== e.pointerId) return; const [x, y] = tile(e); if (x !== hold.x || y !== hold.y) { hold.x = x; hold.y = y; aimAt(x, y) } })
cv.addEventListener('pointerup', (e) => { if (turn3) { const m = turn3.m; turn3 = null; if (statue) { statue.spin = 0.3; if (m < 8 && phase === 'statue' && now - statue.t0 > 0.5) uncarve() } return } if (scrub) { const s = scrub; scrub = null; const k = Math.floor(s.k); if (s.tap && k < G.cur.rec.length) undo(k); return } if (!hold || hold.id !== e.pointerId) return; const a = hold.a; hold = null; if (a) commit(a) })
cv.addEventListener('pointercancel', () => { hold = null; scrub = null; turn3 = null })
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
  phase = 'title'; G = null; R = null; going = null; replay = null; anim = null; statue = null; scrub = null; bar(); hide(); if (!demo) demo = act0(); const b = save.get('best', 0)
  $('#best').textContent = b ? `Highest: ${ACTS[Math.floor((b - 1) / U.LAYERS)].name}, stop ${(b - 1) % U.LAYERS + 1} · midnight reached ${save.get('wins', 0)}×${save.get('ends', []).length ? ` · ${save.get('ends', []).length} of 3 endings` : ''}` : ''
  const run = save.get('run', null); $('#resume').hidden = !run; if (run) $('#resume').textContent = `Continue · ${ACTS[run.act].name}`; $('#play').className = run ? 'btn ghost' : 'btn'
  const kept = save.get('kept', []).length; $('#view').textContent = gfx.flat ? 'View: simple' : 'View: 3D'; $('#kept').hidden = !kept; $('#kept').textContent = `Kept minutes · ${kept}`
  $('#title').hidden = false
}
$('#play').onclick = () => { sfx.click(); save.get('taught', false) ? crew() : teach(0) }
$('#daily').onclick = () => { const r = T.rng(dailySeed(31)); newRun(Object.keys(ASPECTS).map((a) => [r(), a]).sort((x, y) => x[0] - y[0]).slice(0, 3).map((x) => x[1]), 0, true) }
$('#resume').onclick = () => { R = save.get('run', null); sfx.click(); if (R.stage === 'room' && R.room) enter(); else if (R.stage === 'prize' && R.won) prize(); else if (R.stage === 'shop') shop(); else if (R.stage === 'skip') nextStop(); else if (R.stage === 'story') landing(); else if (R.stage === 'summit') summit(); else mapView(); if (phase === 'choose' && G.order.length >= Math.min(3, R.crew.length)) failed() }
$('#how').onclick = () => { $('#help').hidden = false }
$('#help-close').onclick = () => { $('#help').hidden = true }
$('#lessons').onclick = () => teach(0)
$('#again').onclick = crew
$('#kept').onclick = () => { sfx.click(); gallery(0) }
$('#to-title').onclick = title
$('#mute').onclick = (e) => { e.currentTarget.textContent = sfx.toggle() ? '🔇' : '🔊' }
$('#mute').textContent = sfx.muted ? '🔇' : '🔊'
title()
$('#view').onclick = () => { const f = !gfx.flat; save.set('flat', f); if (f) useFlat(); else try { drops = 0; useSolid() } catch (e) { useFlat('No 3D on this phone.') } title() }
every((raw) => { if (document.hidden) return; pace(raw); const dt = Math.min(raw, 0.1); try { update(dt) } finally { try { render(dt) } catch (e) { if (gfx.flat) throw e; useFlat(`3D failed (${e.message}), so here is the simple view.`) } } })
window.__three = { T, U, get R() { return R }, set R(v) { R = v }, get G() { return G }, get phase() { return phase }, get busy() { return !!(anim || rewind) }, choose, commit, doRewind, undo, pickNode, mapView, newRun, enter, failed, skipReplay, teach, get gfx() { return gfx }, useFlat, save, uncarve, carve, get statue() { return statue }, get replay() { return replay }, setHold(x, y) { hold = x == null ? null : { x, y }; if (hold) aimAt(x, y) }, setScrub(k) { scrub = k == null ? null : { k } }, tilePx: (x, y) => gfx.project(x, y, ht(x, y)), get line() { return line }, tick(s) { for (let i = 0; i < s * 60; i++) update(1 / 60) } }
