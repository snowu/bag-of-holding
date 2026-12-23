import { $, store, dailySeed, sfx, tone, buzz, offline, installButton, clamp, ease } from '../shared/core.js'
import { renderMap } from '../shared/map.js'
import * as S from './sim.js'
import { makeTable, SHAPES } from './table.js'
import * as U from './run.js'
import { makeGfx, hex } from './gfx.js'
import { every, keepPicture } from '../shared/core.js'

offline('../'); installButton($('#install'))
const save = store('carom-2'), old = store('carom'), { FOES, MATES, CHARMS, HEROES, DT } = S, TAU = Math.PI * 2, hyp = Math.hypot
if (save.get('best') == null) save.set('best', old.get('best', 0))
let gfx; try { gfx = makeGfx($('#c')) } catch (e) { $('#title').innerHTML = `<h2>Carom needs a newer browser</h2><p>${e.message}</p>`; throw e }
const ov = $('#o'), cx = ov.getContext('2d')
let R = null, B = null, toy = false, mode = 'title', now = 0, acc = 0, frozen = 0, speed = 1, slowT = 0, flash = 0, dim = 0, aim = null, hold = null, spin = [0, 0], view = null, plans = [], picked = null, endT = 0, lesson = 0, danger = 0
let hero = save.get('hero', 'ivory'), late = 0
const Q = new Map(), pops = [], sparks = [], arcs = [], rings = [], trail = [], flashAt = new Map(), hurtAt = new Map()

// ---------- sound: ivory, brass, and a trio that only half pays attention ----------
const hz = (m) => 440 * 2 ** ((m - 69) / 12), PENTA = [0, 3, 5, 7, 10]
const clack = (v) => { const k = clamp(v / 170, 0.05, 1); tone({ noise: true, f: 6200, f2: 2400, d: 0.035, v: 0.42 * k, filter: 'bandpass', q: 1.4 }); tone({ type: 'sine', f: 2100 + Math.random() * 500, f2: 1100, d: 0.045, v: 0.24 * k }); if (v > 110) tone({ type: 'sine', f: 190, f2: 80, d: 0.09, v: 0.22 }) }
const thock = (v) => { const k = clamp(v / 170, 0.04, 1); tone({ type: 'sine', f: 140, f2: 62, d: 0.11, v: 0.42 * k }); tone({ noise: true, f: 620, d: 0.06, v: 0.22 * k }) }
let beat = 0, beatT = 0
const CH = [[50, 53, 57, 60, 64], [55, 53, 57, 59, 64], [48, 52, 55, 59, 62], [45, 49, 55, 58, 64]]
function band(dt) { beatT -= dt; if (beatT > 0 || sfx.muted || !B || mode === 'title') return; beatT = 0.31 * (beat % 2 ? 0.8 : 1.2); const c = CH[(beat >> 3) % 4], q = beat++ % 8, low = c[0] - 12 - (R ? R.act : 0)
  if (q % 2 === 0) tone({ type: 'triangle', f: hz(low + [0, 4, 7, 10 + (beat >> 4) % 2][q / 2]), d: 0.42, v: 0.17 })
  if (q % 2 === 0 || q === 3 || q === 7) tone({ noise: true, f: 8000, d: 0.09, v: q % 4 === 2 ? 0.035 : 0.02, filter: 'highpass' })
  if ((q === 1 || q === 4) && Math.random() < 0.6) for (const n of c.slice(1)) tone({ type: 'sine', f: hz(n + 12), d: 0.9, v: 0.028 })
  if (B.phase === 'aim' && Math.random() < 0.13) tone({ type: 'sine', f: hz(74 + PENTA[(Math.random() * 5) | 0]), d: 0.6, v: 0.045 }) }

// ---------- what the table says, turned into light and noise ----------
const spark = (x, y, z, n, o) => { for (let i = 0; i < n && sparks.length < 1100; i++) { const a = Math.random() * TAU, u = Math.random(), s = (o.s || 40) * (0.3 + Math.random()); sparks.push({ x, y, z: z + 0.5, vx: Math.cos(a) * s * (1 - u * 0.4), vy: Math.sin(a) * s * (1 - u * 0.4), vz: s * u * (o.up ?? 0.9), t: 0, l: (o.l || 0.5) * (0.6 + Math.random() * 0.8), r: (o.r || 1.1) * (0.6 + Math.random() * 0.8), c: o.c[(Math.random() * o.c.length) | 0], add: o.add !== false, g: o.g ?? 90 }) } }
const pop = (x, y, z, s, c = '#fff', size = 17, k = 0) => pops.push({ x: x + (Math.random() - 0.5) * 3, y, z: z + 4 + k, s: String(s), c, size, t: 0 })
const HOT = [[1.3, .7, .2], [1.2, .35, .08], [1.3, 1, .6]], ICE = [[.6, .9, 1.2], [.9, 1, 1.2]], VOLT = [[1.3, 1.2, .4], [1, 1, 1]], WHITE = [[1, .95, .85]]
function hear(e) {
  const { x, y, z } = e
  if (e.k === 'clack') { clack(e.v); if (e.v > 40) { spark(x, y, z, Math.min(16, e.v / 9), { c: WHITE, s: e.v * 0.35, l: 0.28, r: 0.7 }); gfx.cam.shake = Math.max(gfx.cam.shake, e.v / 170) } if (e.v > 150) { frozen = 0.035; flash = 0.05 } }
  else if (e.k === 'rail') { thock(e.v); if (e.me && B.phase === 'roll') { const n = B.heat; rings.push({ x, y, t: 0, R: 9, c: [1.2, .7, .25], l: 0.35 }); if (n) tone({ type: 'triangle', f: hz(67 + n * 4), d: 0.16, v: 0.12 }); buzz(7) } }
  else if (e.k === 'post') { thock(e.v || 60); if (!e.el && e.r) { tone({ type: 'square', f: 880, f2: 1320, d: 0.09, v: 0.07 }); rings.push({ x, y, t: 0, R: 13, c: [1, .8, .5], l: 0.3 }) } }
  else if (e.k === 'strike') { tone({ noise: true, f: 2400, f2: 500, d: 0.07, v: 0.45 }); tone({ type: 'sine', f: 240, f2: 90, d: 0.12, v: 0.35 }); buzz(18); spark(x, y, z, 14, { c: [[.4, .7, 1.2]], s: 30, l: 0.4, add: false }) }
  else if (e.k === 'hurt') { flashAt.set(e.id, now); pop(x, y, z + e.r, e.d, e.el === 'volt' ? '#ffe45c' : e.el === 'fire' ? '#ff9a4a' : e.d >= 5 ? '#ff5a3c' : e.d >= 3 ? '#ffc14a' : '#fff', 17 + Math.min(18, e.d * 2.6)); tone({ type: 'triangle', f: hz(60 + PENTA[(e.n - 1) % 5] + 12 * Math.floor((e.n - 1) / 5)), d: 0.22, v: 0.17 }); buzz(5 + e.d * 3); if (e.d >= 4) frozen = Math.max(frozen, 0.05) }
  else if (e.k === 'die') { const c = hex(FOES[e.foe].c); spark(x, y, z, 34, { c: [c.map((v) => v * 1.6 + 0.1), [1, 1, .9]], s: 60, l: 0.8, r: 1.3 }); rings.push({ x, y, t: 0, R: e.r * 4, c: c.map((v) => v * 1.5 + 0.15), l: 0.45 }); if (!e.potted) { sfx.kill(); frozen = Math.max(frozen, 0.05) } if (FOES[e.foe].boss) { flash = 0.7; slowT = 0.9; sfx.boom() } else if (!B.quiet && !B.balls.some((b) => b.foe && !b.gone) && !toy) { slowT = 0.7; flash = 0.12 } }
  else if (e.k === 'pot') { if (e.foe) { pop(x, y, z + 4, 'POTTED', '#ffd76a', 21, 5); tone({ type: 'sine', f: 120, f2: 45, d: 0.4, v: 0.45 }); [0, 1, 2].forEach((i) => tone({ type: 'triangle', f: hz(72 + i * 5), d: 0.2, v: 0.13, delay: 0.05 + i * 0.07 })); buzz(40); gfx.cam.shake = 1.2; frozen = 0.07 } else { tone({ type: 'sine', f: 150, f2: 50, d: 0.4, v: 0.4 }) } }
  else if (e.k === 'off') pop(clamp(x, 6, 94), clamp(y, 6, 144), 8, 'OFF THE TABLE', '#ffd76a', 18, 4)
  else if (e.k === 'blast') { sfx.boom(); spark(x, y, z, 60, { c: HOT, s: 85, l: 0.7, r: 2.4 }); rings.push({ x, y, t: 0, R: e.R, c: [1.4, .6, .2], l: 0.5 }); gfx.cam.shake = 2.4; flash = Math.max(flash, 0.16); buzz(55) }
  else if (e.k === 'steam') { tone({ noise: true, f: 5000, f2: 900, d: 0.5, v: 0.3, filter: 'highpass' }); spark(x, y, z, 40, { c: [[.8, .85, .9]], s: 30, l: 1.1, r: 4, add: false, g: -25 }); pop(x, y, z + 5, 'STEAM', '#dff4ff', 14, 3) }
  else if (e.k === 'catch') { const f = e.el === 'fire'; spark(x, y, z, 16, { c: f ? HOT : e.el === 'frost' ? ICE : VOLT, s: 26, l: 0.6, r: 1.4, g: f ? -60 : 60 }); f ? tone({ noise: true, f: 900, f2: 2800, d: 0.3, v: 0.2, filter: 'bandpass' }) : e.el === 'frost' ? [0, 1, 2].forEach((i) => tone({ type: 'sine', f: hz(88 + i * 3), d: 0.25, v: 0.07, delay: i * 0.03 })) : sfx.zap() }
  else if (e.k === 'arc') { arcs.push({ a: [x, y, z], b: [e.x2, e.y2, e.z2], t: 0, s: Math.random() * 99 }); tone({ type: 'sawtooth', f: 1800, f2: 260, d: 0.13, v: 0.12 }); tone({ noise: true, f: 7000, d: 0.1, v: 0.2, filter: 'highpass' }); flash = Math.max(flash, 0.05) }
  else if (e.k === 'heal') { arcs.push({ a: [x, y, z], b: [e.x2, e.y2, e.z2], t: 0, heal: 1, s: 1 }); pop(e.x2, e.y2, e.z2 + 5, '+2', '#8ff0a8') }
  else if (e.k === 'shock') { rings.push({ x, y, t: 0, R: e.R, c: [.9, .8, 1.3], l: 0.4 }); sfx.boom(); gfx.cam.shake = 1.4 }
  else if (e.k === 'deny') { pop(x, y, z + (e.r || 5), e.s, '#b9dcff', 14, 2); if (e.s !== 'frozen') sfx.block() }
  else if (e.k === 'ouch') { flashAt.set(B.me.id, now); pop(x, y, z + 5, e.n ? `−${e.n}${e.fall ? ' fell in' : ''}` : 'padded', e.n ? '#ff5a6e' : '#9fd0ff', 24, 4); if (e.n) { sfx.hurt(); danger = 1; gfx.cam.shake = 2.2; buzz(90); frozen = 0.08 } }
  else if (e.k === 'mend') { pop(x, y, z + 5, '+' + e.n, '#8ff0a8', 20, 3); sfx.pickup() }
  else if (e.k === 'pay') { pop(x, y, z + 5, '+' + e.n + ' chalk', '#ffd76a', 14, 3); sfx.coin() }
  else if (e.k === 'skill') { sfx.dash(); rings.push({ x, y, t: 0, R: 14, c: [1.2, 1.1, .9], l: 0.35 }); buzz(24) }
  else if (e.k === 'spring') { tone({ type: 'sine', f: 180, f2: 720, d: 0.22, v: 0.25 }); rings.push({ x, y, t: 0, R: 10, c: [.4, 1.1, .6], l: 0.3 }) }
  else if (e.k === 'thump') thock(e.v)
  else if (e.k === 'warp') { tone({ type: 'sine', f: 300, f2: 900, d: 0.18, v: 0.16 }); rings.push({ x, y, t: 0, R: 11, c: [.5, .6, 1.4], l: 0.4 }) }
  else if (e.k === 'tick') { pop(x, y, z + 5, e.n, '#ffb35a', 22, 3); sfx.click() }
  else if (e.k === 'tilt') { pop(x, y, z + 8, 'THE TABLE TILTS', '#ffd76a', 20, 5); tone({ type: 'sawtooth', f: 60, f2: 90, d: 0.9, v: 0.2 }); gfx.cam.shake = 1.5 }
  else if (e.k === 'born') { rings.push({ x, y, t: 0, R: 12, c: [1.2, .9, .4], l: 0.5 }); sfx.power() }
  else if (e.k === 'spit') sfx.zap()
  else if (e.k === 'go') tone({ noise: true, f: 500, f2: 1400, d: 0.12, v: 0.12, filter: 'bandpass', q: 3 })
  else if (e.k === 'winded') { pop(x, y, z + 8, 'WINDED', '#ffe066', 18, 4); tone({ type: 'sine', f: 330, f2: 160, d: 0.4, v: 0.2 }) }
  else if (e.k === 'gulp') { pop(x, y, z + 8, 'STUCK IN THE HOLE', '#ffd76a', 18, 5); tone({ type: 'sine', f: 120, f2: 45, d: 0.4, v: 0.45 }); gfx.cam.shake = 1.8 }
}

// ---------- the table ----------
const keep = () => { if (R && !toy) save.set('run', { R, B: B && !B.over ? { ...B, T: 0, me: 0, ev: [] } : null }) }
function sit(kind) { B = makeTable(R, kind); lesson = !toy && !save.get('taught') ? 1 : 0; settle() }
function settle() { gfx.load(B, B.act); mode = 'play'; Q.clear(); pops.length = sparks.length = arcs.length = rings.length = trail.length = 0; picked = aim = hold = null; endT = 0; acc = 0; dim = 1; hide(); $('#hud').hidden = false; $('#toys').hidden = !toy; plan(); keep(); hud() }
function plan() { plans = S.foes(B).map((e) => ({ id: e.id, fan: S.fanOf(B, e), ...S.intent(B, e) })).filter((q) => q.p) }
function fire(ang, pow) { picked = null; view = null; S.shoot(B, ang, pow, spin[0], spin[1]); if (B.shots === 0 && lesson === 1) lesson = 2; hud() }
const hyphen = (n) => `<b>${n}</b>`
function tip() {
  if (B.over || !B) return ''
  if (picked && B.phase === 'aim') { const F = FOES[picked.foe] || MATES[picked.mate]; return hyphen(F.name) + ' ' + (F.tip || F.text) + (F.dmg ? ` Hits for ${F.dmg}.` : '') }
  if (B.phase === 'roll') return B.skill && !B.me.spent ? (lesson ? hyphen('Hold the screen: time stops.') + ' Let go to use your skill.' : `Hold · ${HEROES.find((h) => h.id === B.hero).skill}`) : ''
  if (B.phase === 'foes') return lesson ? 'Now they go, nearest first. ' + hyphen('Each picks its best line inside its fan.') : ''
  if (B.kind === 'trick') return `Pot all three stars. ${hyphen(B.tries + (B.tries === 1 ? ' shot' : ' shots'))} left.`
  if (lesson === 1) return hyphen('Pull back anywhere, like a slingshot.') + ' The holes swallow anyone. You too.'
  if (lesson && B.turn === 2) return 'A red fan is how far a monster can turn. ' + hyphen('Stop outside it') + ', or behind something, and it cannot reach you straight.'
  if (lesson && B.turn === 3) return 'Drag the dot on the small ball to add spin. ' + hyphen('Low: come back. High: follow through.')
  if (lesson && B.turn === 4) { save.set('taught', true); return 'Touch a brazier and you burn, and so does ' + hyphen('everything you touch') + '. Tap anyone to read them.' }
  const big = S.foes(B).find((e) => FOES[e.foe].boss); if (big && big.winded) return hyphen(FOES[big.foe].name + ' is winded.') + ' Every hit does 1 more.'; if (big && B.turn <= 3) return hyphen(FOES[big.foe].name) + ' ' + FOES[big.foe].tip
  if (S.foes(B).some((e) => e.foe === 'house') && B.tilt[0]) return 'The table leans. Everything rolls with it.'
  return ''
}
let shown = ''
function hud() {
  if (!B) return; const h = `${B.hp}|${B.maxHp}|${B.shield}|${B.pay}|${B.turn}|${tip()}|${B.phase}|${spin}`; if (h === shown) return; shown = h
  $('#hp i').style.width = `${100 * B.hp / B.maxHp}%`; $('#hp span').textContent = toy ? '∞' : `${B.hp} / ${B.maxHp}${B.shield ? ` +${B.shield}` : ''}`; $('#hp').classList.toggle('low', B.hp <= 4)
  $('#where').textContent = toy ? `Toy table · ${SHAPES[B.shape].name}` : `${B.kind === 'boss' ? FOES[S.foes(B).find((e) => FOES[e.foe].boss)?.foe]?.name || 'The big one' : B.kind === 'fight' ? SHAPES[B.shape].name : U.KINDS[B.kind].name} · ◆ ${(R?.chalk || 0) + B.pay}`
  $('#charms').textContent = B.ch.slice(-12).map((id) => CHARMS.find((c) => c.id === id).i).join(' '); const t = tip(); $('#tip').innerHTML = t ? `<span>${t}</span>` : ''
  $('#spin').hidden = B.phase !== 'aim'; $('#spin i').style.transform = `translate(${spin[0] * 19}px,${-spin[1] * 19}px)`
}
function done() {
  mode = 'menu'; const w = B.over; if (toy) { B.over = null; mode = 'play'; return } $('#hud').hidden = true
  if (w === 'lost') { save.set('run', null); record(); return ask('Off the table', `You made it to ${U.ACTS[R.act].name}, table ${R.floor}. Best shot: ${R.stats.best} hits. Balls potted: ${R.stats.pots}.`, [{ name: 'Rack them again', do: () => start() }, { name: 'Title', do: title }]) }
  const kind = B.kind, r = U.won(R, B); R.trickWon = w === 'won'; R.stage = r === 'end' ? 'finale' : 'prize'; R.kind = kind; R.sum = kind === 'trick' ? (w === 'won' ? 'All three. Somebody whistles.' : 'Not this time.') : `${B.pots ? `${B.pots} potted. ` : ''}${B.best >= 4 ? `Best shot: ${B.best} hits. ` : ''}`; B = null; R.offer = R.stage === 'prize' ? U.prizes(R, kind).map((p) => p.name) : null; w === 'won' ? sfx.win() : sfx.lose(); keep(); go()
}

// ---------- between tables ----------
const hide = () => document.querySelectorAll('.overlay').forEach((o) => { o.hidden = true })
function ask(t, text, opts, extra) { hide(); $('#pick').hidden = false; $('#pick').scrollTop = 0; $('#pick-title').textContent = t; $('#pick-text').innerHTML = text; const L = $('#pick-list'); L.innerHTML = ''; for (const o of opts) { const b = document.createElement('button'); b.className = 'choice'; b.disabled = !!o.off; b.innerHTML = `${o.icon ? `<i>${o.icon}</i>` : ''}<b>${o.name}${o.cost ? `<em>◆ ${o.cost}</em>` : ''}</b>${o.tag ? `<u>${o.tag}</u> ` : ''}${o.text || o.note || ''}`; b.onclick = () => { sfx.click(); o.do() }; L.append(b) } }
const item = (name) => { const m = Object.entries(MATES).find(([, q]) => q.name === name); if (m) return { icon: m[1].icon, name, text: m[1].text, tag: 'Partner ball.', get: () => { if (R.mates.length >= 3) R.mates.shift(); R.mates.push(m[0]) } }; const c = CHARMS.find((q) => q.name === name); return { icon: c.i, name, text: c.text, get: () => R.charms.push(c.id) } }
function go() {
  mode = 'menu'; $('#hud').hidden = true
  if (R.stage === 'prize') { if (!R.offer.length) { R.stage = 'map'; return go() } const next = () => { R.stage = 'map'; keep(); go() }; return ask(R.trickWon ? 'Your table' : 'Still rolling', R.sum + (R.kind === 'boss' ? ` You climb the stairs to <b>${U.ACTS[R.act].name}</b>.` : ' Take one.') + (R.mates.length >= 3 ? '<br>A fourth partner replaces your oldest.' : ''), [...R.offer.map((n) => { const q = item(n); return { ...q, do: () => { q.get(); next() } } }), { name: 'None of these', text: '12 chalk instead.', do: () => { R.chalk += 12; next() } }]) }
  if (R.stage === 'finale') { const L = (id, note, off) => ({ name: U.ENDINGS[id].name, note, off, do: () => end(id) }); return ask(U.FINALE.title, U.FINALE.text, [L('out', 'You, and nobody else.'), L('chair', 'Someone has to keep score.'), L('flip', R.freed >= U.NEED ? `The ${R.freed} you sent home are on the stairs.` : `You would need friends. You have sent home ${R.freed} of ${U.NEED}.`, R.freed < U.NEED)]) }
  if (R.stage === 'bar') { const m = R.late >= 5 ? 3 : 7, next = () => { R.stage = 'map'; keep(); go() }; return ask('The bar', 'Quiet tonight. The regulars nod at you, which is all they can do.', [{ icon: '🍹', name: 'Something with a cherry', text: `Mend ${m}.`, do: () => { R.hp = Math.min(R.maxHp, R.hp + m); next() } }, { icon: '🧽', name: 'A long polish', text: '2 more health, for good.', do: () => { R.maxHp += 2; R.hp += 2; next() } }]) }
  if (R.stage === 'shop') { R.stock = R.stock || U.shop(R).map((q) => ({ name: q.name, cost: q.cost })); const real = { 'New varnish': { icon: '🩹', text: 'Mend 4.', get: () => { R.hp = Math.min(R.maxHp, R.hp + 4) } }, 'Thicker shell': { icon: '🪨', text: '2 more health, for good.', get: () => { R.maxHp += 2; R.hp += 2 } } }; return ask('The pawnshop', `You have ◆ ${R.chalk} chalk. ♥ ${R.hp}/${R.maxHp}`, [...R.stock.map((q, i) => { const it = real[q.name] || item(q.name); return { ...it, name: q.name, cost: q.cost, off: R.chalk < q.cost, do: () => { R.chalk -= q.cost; it.get(); R.stock.splice(i, 1); sfx.coin(); keep(); go() } } }), { name: 'Leave', do: () => { R.stock = null; R.stage = 'map'; keep(); go() } }]) }
  if (R.stage === 'story') { const s = U.STORIES.find((q) => q.id === R.tale); return ask(s.title, s.text, s.opts.map((o) => ({ name: o.name, note: o.note, off: o.can && !o.can(R), do: () => { const t = o.do(R); if (R.hp < 1) R.hp = 1; R.stage = 'map'; keep(); ask(s.title, t, [{ name: 'Go on', do: go }]) } }))) }
  hide(); $('#map').hidden = false; $('#map-title').textContent = `${['I', 'II', 'III'][R.act]} · ${U.ACTS[R.act].name}`; $('#map-sub').innerHTML = `${U.ACTS[R.act].sub}<br><b>♥ ${R.hp}/${R.maxHp} · ◆ ${R.chalk}${R.freed ? ` · sent home ${R.freed}` : ''}</b>`; $('#map-relics').innerHTML = [...R.mates.map((m) => MATES[m]), ...R.charms.map((id) => { const c = CHARMS.find((q) => q.id === id); return { icon: c.i, name: c.name, text: c.text } })].map((q) => `<button title="${q.name}" data-t="${q.name}: ${q.text}">${q.icon}</button>`).join(''); $('#map-tell').textContent = ''
  renderMap($('#map-host'), R.map, R.at, U.KINDS, enter, R.path); $('#map').scrollTop = 9999
}
$('#map-relics').onclick = (e) => { if (e.target.dataset.t) $('#map-tell').textContent = e.target.dataset.t }
function enter(l, i) { const k = U.enter(R, l, i); save.set('best', Math.max(save.get('best', 0), R.floor)); sfx.click(); if (['fight', 'elite', 'boss', 'trick'].includes(k)) return sit(k); R.stage = k; if (k === 'story') R.tale = U.story(R).id; keep(); go() }
function record() { save.set('shot', Math.max(save.get('shot', 0), R.stats.best)) }
function end(id) { const e = U.ENDINGS[id], ends = new Set(save.get('ends', [])); ends.add(id); save.set('ends', [...ends]); if (R.late >= save.get('late', 0)) save.set('late', Math.min(U.LATE.length, R.late + 1)); record(); save.set('run', null); sfx.win(); ask(e.title, e.text + `<br><br><b>${R.stats.shots} shots · ${R.stats.pots} potted · ending ${ends.size} of 3</b>`, [{ name: 'Rack them again', do: () => start() }, { name: 'Title', do: title }]) }
function start(daily) { toy = false; R = U.newRun(daily ? dailySeed(23) : (Math.random() * 2 ** 31) | 0, daily ? 'ivory' : hero, daily ? 0 : late); R.stage = 'map'; if (!save.get('taught')) return enter(0, 0); keep(); go() }
function title() {
  hide(); $('#hud').hidden = $('#toys').hidden = true; toy = false; mode = 'title'; R = null; show(); $('#title').hidden = false; $('#resume').hidden = !save.get('run'); const best = save.get('best', 0), ends = save.get('ends', []).length, L = save.get('late', 0)
  $('#best').textContent = best ? `Deepest table ${best}${save.get('shot') ? ` · best shot ${save.get('shot')} hits` : ''}${ends ? ` · ${ends} of 3 endings` : ''}` : ''
  $('#heroes').innerHTML = ''; for (const h of HEROES) { const b = document.createElement('button'), off = best < h.unlock; b.className = 'face' + (h.id === hero ? ' sel' : ''); b.disabled = off; b.style.setProperty('--c', h.c); b.innerHTML = `<i></i>${off ? `table ${h.unlock}` : h.name}`; b.onclick = () => { hero = h.id; save.set('hero', hero); sfx.click(); title() }; $('#heroes').append(b) }
  const h = HEROES.find((q) => q.id === hero); $('#heroinfo').innerHTML = `<b>${h.skill}</b> · ♥ ${h.hp}<br>${h.text}`
  $('#late').hidden = !L; late = Math.min(late, L); $('#late').textContent = late ? `House rules ${late}: ${U.LATE.slice(0, late).join(' ')}` : `House rules: off (${L} unlocked)`
}
// The title is a real table too, playing itself.
function show() { const Z = U.newRun((Math.random() * 1e9) | 0, 'ivory', 0); Z.act = (Math.random() * 3) | 0; Z.floor = 9; Z.mates = ['coal', 'dynamo']; Z.hp = Z.maxHp = 999; Z.shape = ['mound', 'twins', 'waves'][Z.act]; B = makeTable(Z, 'fight'); gfx.load(B, B.act); plans = []; Q.clear(); trail.length = 0; view = null; aim = null }
function play() { toy = true; R = null; const Z = U.newRun((Math.random() * 1e9) | 0, hero, 0); Z.act = (Math.random() * 3) | 0; Z.floor = 9; Z.shape = play.shape || 'mound'; Z.mates = []; Z.hp = Z.maxHp = 999; B = makeTable(Z, 'toy'); for (const t of ['bully', 'imp', 'jelly']) add('foe', t); settle() }
function add(k, t) { if (B.phase !== 'aim') return; if (k === 'post') { const [x, y] = S.free(B, 6, 34, 104); B.posts.push({ x, y, r: t ? 3.6 : 4.6, el: t || null }) } else if (B.balls.length < 20) { const [x, y] = S.free(B, 6, 14, 104), b = S[k](B, t, x, y); if (k === 'foe') { b.a = Math.atan2(B.me.y - y, B.me.x - x); b.at = [B.me.x, B.me.y] } B.balls.push(b); hear({ k: 'born', x, y, z: b.z }) } plan() }
{ const chips = [['Next table', () => { const k = Object.keys(SHAPES); play.shape = k[(k.indexOf(B.shape) + 1) % k.length]; play() }], ['+ Brazier', () => add('post', 'fire')], ['+ Coil', () => add('post', 'volt')], ['+ Ice', () => add('post', 'frost')], ['+ Bumper', () => add('post')], ...Object.keys(FOES).map((t) => ['+ ' + FOES[t].name, () => add('foe', t), t]), ...Object.keys(MATES).map((t) => ['+ ' + MATES[t].name, () => add('mate', t)])]
  for (const [n, f, t] of chips) { const b = document.createElement('button'); b.textContent = n; if (t) b.dataset.foe = t; b.onclick = () => { sfx.click(); f() }; $('#toys').append(b) } }

// ---------- drawing ----------
const rib = gfx.ribs; let nr = 0
function vert(x, y, z, c, a, e, d) { if (nr >= gfx.RM) return; const o = nr++ * 9; rib[o] = x - 50; rib[o + 1] = z; rib[o + 2] = y - 75; rib[o + 3] = c[0]; rib[o + 4] = c[1]; rib[o + 5] = c[2]; rib[o + 6] = a; rib[o + 7] = e; rib[o + 8] = d }
// points are ball centres, or ground when lift is set
function line(p, w, c, a, { dash = 0, off = 0, fade = 0, ground = false, add = false, lift = 0.35 } = {}) {
  let L = 0, px, py, qx, qy, pz, pa, pd; const n = p.length
  for (let i = 0; i < n; i++) { const A = p[Math.max(0, i - 1)], C = p[Math.min(n - 1, i + 1)], q = p[i]; let dx = C[0] - A[0], dy = C[1] - A[1]; const l = hyp(dx, dy) || 1; dx /= l; dy /= l; if (i) L += hyp(q[0] - A[0], q[1] - A[1]); const W = typeof w === 'function' ? w(i / (n - 1)) : w, X = q[0] - dy * W, Y = q[1] + dx * W, X2 = q[0] + dy * W, Y2 = q[1] - dx * W, z = ground ? gfx.hAt(q[0], q[1]) + lift : q[2], al = a * (fade ? 1 - fade * i / (n - 1) : 1) + (add ? 1 : 0), d = dash ? L / dash - off : -1
    if (i && !(q.jump)) { const z1 = pz, z2 = z; vert(px, py, z1, c, pa, -1, pd); vert(X, Y, z2, c, al, -1, d); vert(X2, Y2, z2, c, al, 1, d); vert(px, py, z1, c, pa, -1, pd); vert(X2, Y2, z2, c, al, 1, d); vert(qx, qy, z1, c, pa, 1, pd) } px = X; py = Y; qx = X2; qy = Y2; pz = z; pa = al; pd = d } }
const circle = (x, y, r, w, c, a, o = {}) => { const p = []; for (let i = 0; i <= 40; i++) { const t = i / 40 * TAU; p.push([clamp(x + Math.cos(t) * r, -8, 108), clamp(y + Math.sin(t) * r, -8, 158)]) } line(p, w, c, a, { ground: true, ...o }) }
function arrow(p, w, c, a, off) { line(p, w, c, a, { ground: true, dash: 5, off, lift: 0.4 }); const n = p.length, e = p[n - 1], b = p[Math.max(0, n - 3)]; let dx = e[0] - b[0], dy = e[1] - b[1]; const l = hyp(dx, dy); if (l < 0.05) return; dx /= l; dy /= l; const z = gfx.hAt(e[0], e[1]) + 0.6, s = 3.4; vert(e[0] + dx * s, e[1] + dy * s, z, c, a, 0, -1); vert(e[0] - dy * s * 0.8, e[1] + dx * s * 0.8, z, c, a, 0, -1); vert(e[0] + dy * s * 0.8, e[1] - dx * s * 0.8, z, c, a, 0, -1) }
const PAT = { me: 0, imp: 4, bully: 1, spit: 3, fuse: 4, jelly: 3, nurse: 2, shell: 1, lode: 3, hopper: 4, ember: 4, rime: 3, coil: 2, wisp: 3, eight: 2, queen: 3, house: 5 }, COL = new Map(); const color = (h) => { if (!COL.has(h)) COL.set(h, hex(h)); return COL.get(h) }
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]
function roll(dt) { for (const b of B.balls) { let q = Q.get(b.id); if (!q) { const a = b.me ? 1.1 : b.id * 2.4; q = [Math.sin(a) * 0.5, Math.cos(a * 1.7) * 0.5, Math.sin(a * 0.7) * 0.5, 0.5]; const l = hyp(...q); q = q.map((v) => v / l) } const sx = b.sx || b.vx, sy = b.sy || b.vy, w = [sy / b.r, -(b.e || 0) * 6, -sx / b.r], m = hyp(...w) * dt; if (m > 1e-5) { const s = Math.sin(m / 2) / (m / dt); const r = qmul([w[0] * s, w[1] * s, w[2] * s, Math.cos(m / 2)], q), l = hyp(...r); q = r.map((v) => v / l) } Q.set(b.id, q) } }
function ballOf(b) {
  const F = b.foe && FOES[b.foe], M = b.mate && MATES[b.mate], c = color(b.me ? HEROES.find((h) => h.id === B.hero).c : F ? F.c : M ? M.c : b.star ? '#ffd35c' : b.shot ? '#a6f07c' : '#bdf0ff'), t = now - (flashAt.get(b.id) ?? -9)
  let lx = 0, ly = -1; if (F) { const a = F.act === 'roll' && b.a != null ? b.a : Math.atan2(B.me.y - b.y, B.me.x - b.x); lx = Math.cos(a); ly = Math.sin(a) } else if (b.me) { const a = aim?.pow ? aim.ang : hyp(b.vx, b.vy) > 6 ? Math.atan2(b.vy, b.vx) : -1.57; lx = Math.cos(a); ly = Math.sin(a) }
  const blink = Math.sin(now * 0.8 + b.id * 2.3) > 0.985 ? 0.08 : 1; return { x: b.x, y: b.y, z: b.z, r: b.r, q: Q.get(b.id) || [0, 0, 0, 1], c, pat: b.me ? 0 : F ? PAT[b.foe] : b.star ? 5 : M ? 5 : 3, fire: b.fire ? 1 : 0, frost: b.frost ? 1 : 0, volt: b.volt ? 1 : 0, flash: clamp(1 - t * 6, 0, 1) * 0.8, lx, ly, mood: F && !['nurse', 'jelly'].includes(b.foe) ? 0.7 : 0, eyes: F || b.me ? blink : 0, ghost: b.ghost || b.solid === false } }
const sm = { tx: 0, tz: 0, d: 250, p: 1.12, y: 0 }
function render(dt) {
  if (!B) return; nr = 0; const c = gfx.cam, tall = innerWidth / innerHeight < 0.8, title = mode === 'title', slow = hold ? 1 : clamp(slowT * 1.6, 0, 0.75)
  // camera: over the table; leans in when time slows, drifts on the title
  let tx = 0, tz = 0, d = tall ? 284 : 272, p = 1.13, y = 0; const me = B.me; if (title) { d = 205; p = 0.72; y = Math.sin(now * 0.07) * 0.8 + 0.5 } else if (hold || slowT > 0) { const f = hold ? 0.5 : 0.35; tx = (me.x - 50) * f; tz = (me.y - 75) * f; d *= hold ? 0.8 : 0.86; p = 1.0 } else if (B.phase !== 'aim') { tx = (me.x - 50) * 0.05; tz = (me.y - 75) * 0.05 } y += B.tilt[0] * 0.6
  const k = 1 - Math.exp(-dt * (hold ? 9 : 4)); sm.tx += (tx - sm.tx) * k; sm.tz += (tz - sm.tz) * k; sm.d += (d - sm.d) * k; sm.p += (p - sm.p) * k; sm.y += (y - sm.y) * k; c.tx = sm.tx; c.tz = sm.tz; c.dist = sm.d; c.pitch = sm.p; c.yaw = sm.y; c.cy = title ? 0.36 : tall ? 0.485 : 0.5; c.shake *= Math.exp(-dt * 7)
  const t = now, aiming = aim && aim.pow > 0
  if (B.phase === 'aim' && !title && !B.over) for (const q of plans) { const e = B.balls.find((b) => b.id === q.id); if (!e) continue; const al = picked === e ? 0.95 : aiming ? 0.3 : 0.5, c = q.pot ? [.95, .8, .3] : [1, .36, .26]; arrow(q.p.slice(0, 9), 1.15, c, al, t * 1.5); if (q.fan && q.fan < 3) { const p = [], R = e.r + (picked === e ? 34 : 20); for (let i = -8; i <= 8; i++) { const a = e.a + i / 8 * q.fan; p.push([e.x + Math.cos(a) * R, e.y + Math.sin(a) * R]) } line(p, 0.5, c, al, { ground: true, lift: 0.4 }); for (const s of [-1, 1]) { const a = e.a + s * q.fan; line([[e.x + Math.cos(a) * (e.r + 1), e.y + Math.sin(a) * (e.r + 1)], [e.x + Math.cos(a) * R, e.y + Math.sin(a) * R]], 0.4, c, al * 0.8, { ground: true, lift: 0.4 }) } } }
  if (B.phase === 'aim' && !title) for (const e of S.foes(B)) { const F = FOES[e.foe]; if (F.act === 'hop') circle(e.at[0], e.at[1], 17, 0.5, [.75, .95, .3], 0.5, { dash: 6, off: t }); if (e.foe === 'fuse') circle(e.x, e.y, 26, 0.5, [1, .55, .2], e.count <= 1 ? 0.8 : 0.22, { dash: 6, off: t }); if (F.shield && e.a != null) { const pts = []; for (let i = -8; i <= 8; i++) { const a = e.a + i / 8 * 1.1; pts.push([e.x + Math.cos(a) * (e.r + 1.6), e.y + Math.sin(a) * (e.r + 1.6), e.z]) } line(pts, 0.9, [.75, .9, 1], 0.95) } }
  let cue = null
  if (aiming) { view = view || S.foresee(B, aim.ang, aim.pow, spin[0], spin[1]); for (const l of view.lines) { if (l.p.length < 2) continue; line(l.p, l.me ? 0.62 : 0.8, l.me ? [1, 1, 1] : [1, .84, .4], l.me ? 0.92 : 0.8, { dash: l.me ? 4.2 : 0, off: t * 2, fade: l.me ? 0.25 : 0.6 }) } const [x, y2, z] = view.hit ? [view.hit.x, view.hit.y, view.hit.z] : view.end; const pts = []; for (let i = 0; i <= 24; i++) pts.push([x + Math.cos(i / 24 * TAU) * me.r, y2 + Math.sin(i / 24 * TAU) * me.r, z]); line(pts, 0.42, view.hit?.fall ? [1, .25, .3] : [1, 1, 1], 0.95)
    const a = aim.ang, back = me.r + 2.5 + aim.pow * 24, n = 0.13; cue = { p: [me.x - Math.cos(a) * back + -Math.sin(a) * spin[0] * 2.6, me.y - Math.sin(a) * back + Math.cos(a) * spin[0] * 2.6, me.z + spin[1] * 2.4 + back * n], d: [-Math.cos(a), -Math.sin(a), n + 0.05] } }
  if (hold && B.skill > 0) { const q = gfx.pick(hold.x, hold.y); if (q) { hold.at = q; line([[me.x, me.y, me.z], [(me.x + q[0]) / 2, (me.y + q[1]) / 2, me.z + 2], [q[0], q[1], gfx.hAt(...q) + 3]], 0.9, [1, .9, .6], 0.95, { dash: 4, off: t * 3 }); circle(q[0], q[1], 5, 0.5, [1, .9, .6], 0.9) } }
  const groups = new Map(); for (const q of trail) { let g = groups.get(q.id); if (!g) groups.set(q.id, g = []); g.push(q) } for (const g of groups.values()) if (g.length > 2) line(g.map((q) => [q.x, q.y, q.z]), (u) => g[0].r * 0.75 * u, g[g.length - 1].c, 0.34, { add: true })
  for (const a of arcs) { const n = 9, pts = []; for (let i = 0; i <= n; i++) { const u = i / n, j = a.heal ? 0 : (i && i < n ? 3 : 0); pts.push([a.a[0] + (a.b[0] - a.a[0]) * u + (Math.random() - 0.5) * j, a.a[1] + (a.b[1] - a.a[1]) * u + (Math.random() - 0.5) * j, a.a[2] + (a.b[2] - a.a[2]) * u + Math.sin(u * 3.14) * 4]) } const al = 1 - a.t / 0.3; line(pts, 0.7, a.heal ? [.4, 1, .6] : [1, .95, .55], al, { add: true }); line(pts, 2.4, a.heal ? [.1, .5, .2] : [.55, .45, .1], al * 0.7, { add: true }) }
  for (const r of rings) { const u = r.t / r.l; circle(r.x, r.y, r.R * ease.outCubic(u), 1.6 * (1 - u) + 0.2, r.c, (1 - u) * 0.95, { add: true, lift: 0.9 }) }
  const D = gfx.dots; let nd = 0; const dot = (x, y, z, r, c, a, add) => { if (nd >= gfx.PM) return; const o = nd++ * 8; D[o] = x - 50; D[o + 1] = z; D[o + 2] = y - 75; D[o + 3] = r; D[o + 4] = c[0]; D[o + 5] = c[1]; D[o + 6] = c[2]; D[o + 7] = a + (add ? 1 : 0) }
  for (const s of sparks) { const a = 1 - s.t / s.l; dot(s.x, s.y, s.z, s.r * 2, s.c, a * 0.95, s.add) }
  const glows = []; for (const q of B.posts) if (q.el) { const z = gfx.hAt(q.x, q.y), f = q.el === 'fire'; glows.push([q.x, q.y, z + (f ? 11 : 9), f ? 0.8 + Math.sin(t * 11 + q.x) * 0.12 : 0.5, f ? [1.3, .5, .12] : q.el === 'volt' ? [1.1, .95, .3] : [.3, .75, 1.2]]); dot(q.x, q.y, z + 10, f ? 34 : 24, f ? [1, .4, .1] : q.el === 'volt' ? [.9, .8, .25] : [.25, .6, .9], 0.24, true); if (Math.random() < (f ? 0.7 : 0.12)) spark(q.x + (Math.random() - 0.5) * 3, q.y + (Math.random() - 0.5) * 3, z + 6.5, 1, { c: f ? HOT : q.el === 'volt' ? VOLT : ICE, s: 5, l: 0.8, r: f ? 2 : 0.8, g: f ? -34 : -8 }) }
  for (const b of B.balls) if (b.fire || b.volt) { glows.push([b.x, b.y, b.z + 2, 0.5, b.fire ? [1.3, .5, .12] : [1.1, .95, .3]]); if (b.fire && Math.random() < 0.5) spark(b.x + (Math.random() - 0.5) * b.r, b.y + (Math.random() - 0.5) * b.r, b.z + b.r * 0.6, 1, { c: HOT, s: 4, l: 0.6, r: 1.7, g: -40 }) }
  for (const b of B.balls) if (b.star) dot(b.x, b.y, b.z, 22, [1, .8, .3], 0.18 + 0.06 * Math.sin(t * 3), true)
  gfx.draw({ balls: B.balls.map(ballOf), ribs: rib, nr, dots: D, nd, glows, cue, t: now, slow, flash, dim: title ? 0.12 : dim })
  over2d(title)
}
function over2d(title) {
  const r = Math.min(devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight; if (ov.width !== (W * r | 0) || ov.height !== (H * r | 0)) { ov.width = W * r; ov.height = H * r } cx.setTransform(r, 0, 0, r, 0, 0); cx.clearRect(0, 0, W, H); if (title || mode !== 'play') return
  cx.textAlign = 'center'; cx.textBaseline = 'middle'; const label = (s, x, y, c, f) => { cx.font = f; cx.lineWidth = 4; cx.lineJoin = 'round'; cx.strokeStyle = 'rgba(8,4,6,.85)'; cx.strokeText(s, x, y); cx.fillStyle = c; cx.fillText(s, x, y) }
  for (const e of B.balls) { if (!e.foe || e.drop) continue; const [x, y] = gfx.project(e.x, e.y + e.r * 0.9, e.z - e.r * 0.4); cx.globalAlpha = e.solid === false ? 0.5 : 1; const w = Math.max(20, 9 + String(e.hp).length * 8); cx.fillStyle = 'rgba(8,4,8,.82)'; cx.beginPath(); cx.roundRect(x - w / 2, y - 1, w, 15, 7.5); cx.fill(); cx.fillStyle = e.hp < e.max ? '#ff9aa6' : '#fff'; cx.font = '700 12px system-ui'; cx.fillText(e.hp, x, y + 7)
    if (B.phase === 'aim') { const F = FOES[e.foe], s = e.winded ? '💫' : e.frost && F.el !== 'frost' ? '❄️' : e.foe === 'fuse' ? '💣' + e.count : F.act === 'hunt' || (F.act === 'house' && e.mode === 0) ? '👁' : e.foe === 'house' && e.mode === 2 ? '📣' : F.act === 'spit' ? '🎯' : F.act === 'heal' ? '➕' : F.act === 'hop' ? '⤴' : ''; if (s) { const [u, v] = gfx.project(e.x, e.y - e.r, e.z + e.r); label(s, u, v - 7, '#ffd9a0', '700 14px system-ui') } } }
  cx.globalAlpha = 1
  if (aim?.pow && view) { const h = view.hit, [x, y] = h ? gfx.project(h.x, h.y, h.z + 5) : [0, 0]; if (h?.fall) label('you fall in', x, y - 22, '#ff6a78', '800 14px system-ui'); else if (h?.deny) label(h.deny.s, x, y - 24, '#b9dcff', '800 14px system-ui') }
  if (B.phase === 'roll' && B.combo > 1) { const s = 34 + Math.min(34, B.combo * 4); cx.globalAlpha = 0.9; label(`${B.combo} hits`, W / 2, H - 78, B.combo > 5 ? '#ff7a4a' : '#ffd76a', `italic 900 ${s}px Georgia, serif`); cx.globalAlpha = 1 }
  if (B.phase === 'roll' && B.heat) label(`+${B.heat} from cushions`, W / 2, H - 44, '#ffc14a', '700 13px system-ui')
  for (const p of pops) { const u = p.t / 0.95, [x, y] = gfx.project(p.x, p.y, p.z + ease.outCubic(u) * 7), k = 1 + Math.max(0, 0.5 - p.t * 4); cx.globalAlpha = 1 - u * u; label(p.s, clamp(x, 40, W - 40), y, p.c, `800 ${p.size * k}px system-ui`) } cx.globalAlpha = 1
}

// ---------- time ----------
let frames = 0, slowF = 0.016, wait = 1.2
function update(dt) {
  now += dt; band(dt); flash *= Math.exp(-dt * 9); dim += ((mode === 'menu' ? 0.35 : 0) - dim) * Math.min(1, dt * 5); danger *= Math.exp(-dt * 2); $('#hurt').style.opacity = danger > 0.02 ? danger * 0.6 : 0
  frames++; slowF = slowF * 0.95 + dt * 0.05; if (frames > 80 && slowF > 0.026 && gfx.qual > 0.5) { gfx.quality(gfx.qual * 0.82); frames = 0 }
  for (const L of [[pops, 0.95], [arcs, 0.3]]) for (let i = L[0].length - 1; i >= 0; i--) if ((L[0][i].t += dt) > L[1]) L[0].splice(i, 1); for (let i = rings.length - 1; i >= 0; i--) if ((rings[i].t += dt) > rings[i].l) rings.splice(i, 1)
  const sd = dt * (hold ? 0.15 : 1); for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.t += sd; if (s.t > s.l) { sparks[i] = sparks[sparks.length - 1]; sparks.pop(); continue } s.vz -= s.g * sd; s.x += s.vx * sd; s.y += s.vy * sd; s.z += s.vz * sd } for (let i = trail.length - 1; i >= 0; i--) if (now - trail[i].t > 0.32) trail.splice(i, 1)
  if (!B || mode === 'menu') return
  if (mode === 'title') { if (B.phase === 'aim' && (wait -= dt) < 0) { wait = 0.9; const t = S.foes(B); if (!t.length || B.over) return show(); const o = t[(Math.random() * t.length) | 0]; S.shoot(B, Math.atan2(o.y - B.me.y, o.x - B.me.x) + (Math.random() - 0.5) * 0.1, 0.75) } }
  if (frozen > 0) { frozen -= dt; return } slowT = Math.max(0, slowT - dt)
  if (!B.over && B.phase !== 'aim') { acc += dt * (hold ? 0.035 : slowT > 0 ? 0.28 : 1) * speed; let guard = 0, turned = false; while (acc >= DT && !turned && guard++ < 400) { acc -= DT; turned = S.advance(B); if (guard % 8 === 0 || turned) roll(DT * 8); for (const b of B.balls) if ((b.me || b.ghost || b.mate || b.go || b.shot) && guard % 3 === 1 && hyp(b.vx, b.vy) > 25 && !b.drop) trail.push({ id: b.id, x: b.x, y: b.y, z: b.z, r: b.r, t: now, c: b.fire ? [1, .4, .1] : b.volt ? [.9, .8, .3] : b.frost ? [.3, .6, .9] : b.me ? [.75 + B.heat * 0.12, .7 - B.heat * 0.1, .55 - B.heat * 0.15] : b.go ? [.7, .15, .1] : [.5, .5, .4] }); if (B.ev.length) { if (mode === 'title') { B.ev.forEach((e) => { if (['clack', 'die', 'blast', 'catch', 'arc'].includes(e.k)) quiet(() => hear(e)) }) } else B.ev.forEach(hear); B.ev.length = 0; if (frozen > 0) break } }
    if (turned) { acc = 0; hold = null; if (mode === 'title') B.over = null; else { plan(); B.over ? (endT = now) : keep() } } }
  if (toy) { B.hp = B.maxHp = 999; if (B.over) { B.over = null; if (B.phase !== 'aim') S.startTurn(B); plan() } B.over = null }
  if (B.over && mode === 'play' && now - endT > 1) done(); hud()
}
function quiet(f) { const m = sfx.muted, s = gfx.cam.shake; sfx.muted = true; f(); sfx.muted = m; gfx.cam.shake = s; frozen = 0; flash *= 0.3 }

// ---------- hands ----------
const c = $('#c')
c.addEventListener('pointerdown', (e) => { if (mode !== 'play' || !B || B.over) return; c.setPointerCapture(e.pointerId); if (B.phase === 'roll') { if (B.skill > 0 && !B.me.spent && !B.me.drop) { hold = { x: e.clientX, y: e.clientY }; tone({ type: 'sine', f: 220, f2: 70, d: 0.4, v: 0.2 }) } } else if (B.phase === 'aim') aim = { x: e.clientX, y: e.clientY, pow: 0, ang: 0 } })
c.addEventListener('pointermove', (e) => { if (hold) { hold.x = e.clientX; hold.y = e.clientY; return } if (!aim) return; const dx = aim.x - e.clientX, dy = aim.y - e.clientY, l = hyp(dx, dy); const pow = l < 16 ? 0 : clamp((l - 16) / 150, 0.03, 1); if (Math.floor(pow * 10) !== Math.floor(aim.pow * 10) && pow) tone({ type: 'sine', f: 200 + pow * 260, d: 0.03, v: 0.05 }); aim.pow = pow; aim.ang = Math.atan2(dy, dx); view = null })
c.addEventListener('pointerup', (e) => {
  if (hold) { const q = gfx.pick(e.clientX, e.clientY) || hold.at; hold = null; if (q) S.useSkill(B, q[0], q[1]); return } if (!aim) return; const a = aim; aim = null; view = null; if (B.phase !== 'aim') return
  if (a.pow > 0.04) fire(a.ang, a.pow); else { const q = gfx.pick(e.clientX, e.clientY); picked = null; if (q) picked = B.balls.filter((b) => b.foe || b.mate).sort((m, n) => hyp(m.x - q[0], m.y - q[1]) - hyp(n.x - q[0], n.y - q[1]))[0] || null; if (picked && hyp(picked.x - q[0], picked.y - q[1]) > picked.r + 5) picked = null } })
c.addEventListener('pointercancel', () => { aim = hold = view = null })
const sp = $('#spin'); const setSpin = (e) => { const b = sp.getBoundingClientRect(); let x = (e.clientX - b.left - b.width / 2) / 24, y = -(e.clientY - b.top - b.height / 2) / 24; const l = hyp(x, y); if (l > 1) { x /= l; y /= l } if (l < 0.22) x = y = 0; spin = [x, y]; view = null; hud() }
sp.addEventListener('pointerdown', (e) => { sp.setPointerCapture(e.pointerId); setSpin(e) }); sp.addEventListener('pointermove', (e) => { if (sp.hasPointerCapture(e.pointerId)) setSpin(e) })
const mute = $('#mute'), lab = () => { mute.textContent = sfx.muted ? '🔇' : '🔊' }; mute.onclick = () => { sfx.toggle(); lab() }; lab()
$('#play').onclick = () => start(); $('#daily').onclick = () => start(true); $('#toy').onclick = play; $('#how').onclick = () => { hide(); $('#help').hidden = false }; $('#help-close').onclick = title; $('#late').onclick = () => { late = (late + 1) % (save.get('late', 0) + 1); title() }
$('#resume').onclick = () => { const s = save.get('run'); if (!s) return title(); R = s.R; toy = false; if (s.B) { B = s.B; S.wake(B); B.ev = []; settle() } else go() }
$('#quit').onclick = () => { if (toy) return title(); keep(); title() }
addEventListener('keydown', (e) => { if (e.key === 'Escape') { aim = null; view = null } })
title(); keepPicture($('#c')); every((raw) => { const dt = Math.min(raw, 0.1); if (document.hidden) return; try { update(Math.min(dt, 0.05)) } finally { render(dt) } })
window.__carom = { get B() { return B }, get R() { return R }, get mode() { return mode }, get frames() { return frames }, set speed(v) { speed = v }, S, U, gfx, save, fire, sit, add, set R(v) { R = v }, title, go, setView(a, p, sx = 0, sy = 0) { spin = [sx, sy]; aim = a == null ? null : { x: 0, y: 0, pow: p, ang: a }; view = null; hud() }, setHold(x, y) { hold = x == null ? null : { x, y } }, load(b) { B = b; settle() }, skill: (x, y) => S.useSkill(B, x, y), render, update }
