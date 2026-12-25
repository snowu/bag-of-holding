// Breakwater in a real browser, by touch: the lesson, a day's building, a whole run
// through the menus, and a look at each season.
// Usage: node tools/breakwater-ui.mjs [fingers|lesson|day|run|seas|ways|old|makers|learnt|combos|pieces]
import { harness } from './harness.mjs'
const h = await harness(); let fails = 0
const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) fails++ }
const V = { width: 360, height: 640 }
const ready = (p) => p.waitForFunction(() => __bw.F && !__bw.busy && __bw.mode === 'plan', null, { timeout: 40000 })
const shooter = (p) => (n) => p.screenshot({ path: `.shots/bw-${n}.png` })
const drag = async (p, a, b, up = true) => { await p.mouse.move(...a); await p.mouse.down(); for (let k = 1; k <= 8; k++) await p.mouse.move(a[0] + (b[0] - a[0]) * k / 8, a[1] + (b[1] - a[1]) * k / 8); if (up) await p.mouse.up() }
// a spot on screen where this building may go, found the way a player would: by looking
const spot = (p, id, min = 0) => p.evaluate(([id, min]) => { let best = null; for (let x = 12; x < 108; x += 3) for (let y = 12; y < 108; y += 3) { const b = __bw, h = b.gfx.landAt(x, y); if (h < min || b.H.cannot(b.R, b.S, id, x, y)) continue; const q = b.gfx.project(x, b.gfx.topAt(x, y), y), k = b.gfx.pick(q[0], q[1]); if (q[0] < 20 || q[0] > innerWidth - 20 || q[1] < 150 || q[1] > innerHeight - 270 || !k || Math.hypot(k[0] - x, k[1] - y) > 2) continue; const v = id === 'light' ? h : -Math.abs(h - 9.5); if (!best || v > best.v) best = { v, x, y, px: q[0], py: q[1] } } return best }, [id, min])
const found = async (p, way = 0) => { await p.evaluate(() => { __bw.save.set('taught', true) }); await p.click('#play'); await p.locator('#pick-list .choice').nth(way).click(); await p.click('#pick-list .choice'); if (!await p.evaluate(() => __bw.R.deck.filter((c) => c.ch).length === 1)) check(false, 'a charm to begin with'); await p.waitForFunction(() => __bw.mode === 'dusk'); await p.waitForTimeout(900); for (const k of ['light', 'house', 'house']) { const s = await spot(p, k); await p.mouse.move(s.px + 25, s.py + 10); await p.mouse.down(); await p.mouse.move(s.px, s.py, { steps: 3 }); await p.mouse.up(); await p.waitForTimeout(250) } }

async function fingers() { // whatever you touch is what you touch, at any zoom, turn or screen
  for (const vp of [V, { width: 412, height: 915 }, { width: 360, height: 780 }]) {
    const p = await h.open('breakwater', vp); await p.waitForTimeout(300); await p.evaluate(() => __bw.gfx.quality(0.12)); await p.click('#toy'); await ready(p); await p.waitForTimeout(700); let worst = 0
    for (const [yaw, pitch, dist] of [[0.32, 0.88, 276], [2, 1.3, 180], [4.4, 0.5, 330]]) { await p.evaluate(([y, i, d]) => { Object.assign(__bw.gfx.cam, { yaw: y, pitch: i, dist: d }) }, [yaw, pitch, dist]); await p.waitForTimeout(400)
      for (const [fx, fy] of [[0.5, 0.42], [0.35, 0.36], [0.65, 0.5]]) { const x = Math.round(vp.width * fx), y = Math.round(vp.height * fy), i = await p.evaluate(() => { const i = __bw.S.hand.findIndex((c) => c.id === 'pillar'); __bw.select(i); return __bw.plays.length }); await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.up()
        const off = await p.evaluate(([i, x, y]) => { const q = __bw.plays[i]?.pts[0]; if (!q) return null; const s = __bw.gfx.project(q[0], __bw.gfx.topAt(...q), q[1]); return Math.hypot(s[0] - x, s[1] - y) }, [i, x, y]); if (off != null) { worst = Math.max(worst, off); await p.click('#undo') } await ready(p) } }
    check(worst < 9, `${vp.width}×${vp.height}: every touch lands under the finger (at most ${worst.toFixed(1)} px off)`); await p.context().close()
  }
}
async function lesson() {
  const p = await h.open('breakwater', V), shot = shooter(p); await p.waitForTimeout(1500); await shot('title')
  await p.click('#play'); await ready(p); await p.waitForTimeout(700); await shot('plan'); const b = await p.locator('#scrub').boundingBox()
  await drag(p, [b.x + 20, b.y + 15], [b.x + b.width - 14, b.y + 15], false); await p.waitForTimeout(500); await shot('future'); await p.mouse.up()
  check(await p.evaluate(() => __bw.view > __bw.F.end - 2), 'the bar shows the end of the turn'); check(await p.evaluate(() => Object.values(__bw.F.omen).includes(-1)), 'the lesson foresees a roof being hit')
  await p.locator('#hand .card').first().click(); await p.waitForTimeout(600)
  const w = await p.evaluate(() => { const b = __bw, t = b.F.out[b.F.ready].u[0], id = +Object.keys(b.F.omen).find((k) => b.F.omen[k] === -1), r = b.S.builds.find((q) => q.id === id), x = t[2] + (r.x - t[2]) * 0.5, y = t[3] + (r.y - t[3]) * 0.5, a = Math.atan2(r.y - t[3], r.x - t[2]) + 1.57; return [-7, 7].map((d) => b.gfx.project(x + Math.cos(a) * d, b.gfx.topAt(x + Math.cos(a) * d, y + Math.sin(a) * d), y + Math.sin(a) * d).slice(0, 2)) })
  await drag(p, ...w, false); await p.waitForTimeout(200); await shot('stroke'); await p.mouse.up(); await ready(p); await p.waitForTimeout(900); await shot('raised')
  check(await p.evaluate(() => __bw.plays.length === 1 && !Object.values(__bw.F.omen).includes(-1)), 'one wall, drawn by finger where a player would draw it, saves the roof')
  const want = await p.evaluate(() => JSON.stringify([__bw.F.S.builds, __bw.F.S.things])); await p.click('#go'); await p.evaluate(() => { __bw.speed = 12 }); await p.waitForFunction(() => __bw.mode === 'menu', null, { timeout: 40000 })
  check(want === await p.evaluate(() => JSON.stringify([__bw.S.builds, __bw.S.things])), 'the turn ended exactly as foreseen'); await p.click('#pick-list .choice'); await p.waitForTimeout(200); await shot('hands'); await p.click('#pick-list .choice'); check(await p.evaluate(() => __bw.R?.stage === 'dusk' && __bw.R.night === 0 && __bw.R.way === 'tide'), 'then you choose a hand, and the real island begins')
}
async function day() {
  const p = await h.open('breakwater', V), shot = shooter(p); await found(p); check(await p.evaluate(() => __bw.S.builds.length === 3 && !__bw.R.free.house), 'a light and two roofs, placed by finger'); await shot('dusk')
  await p.evaluate(() => { __bw.R.oil = 30; __bw.tool(null) }); await p.click('[data-b=wheel]'); const s = await spot(p, 'wheel', 6); await p.mouse.move(s.px, s.py); await p.mouse.down(); await p.waitForTimeout(250); await shot('aim'); await p.mouse.up(); await p.waitForTimeout(200)
  check(await p.evaluate(() => __bw.S.builds.some((b) => b.k === 'wheel') && __bw.R.oil === 22), 'a wheel costs its oil'); await p.click('#undo'); check(await p.evaluate(() => __bw.S.builds.length === 3 && __bw.R.oil === 30), 'and undo gives it back')
  await p.click('[data-b=house]'); await p.mouse.move(180, 590 - 330); await p.click('[data-b=house]'); await p.click('#go'); await ready(p); await p.waitForTimeout(500); await shot('night'); const a = await p.evaluate(() => JSON.stringify(__bw.F.S.builds)); await p.reload(); await p.waitForTimeout(400); await p.click('#resume'); await ready(p); check(a === await p.evaluate(() => JSON.stringify(__bw.F.S.builds)), 'closed mid-night, it comes back the same')
}
async function run() { // hurries: every night is called won after one turn
  const p = await h.open('breakwater', V), shot = shooter(p); await p.evaluate(() => __bw.gfx.quality(0.12)); await found(p); const seen = {}
  for (let i = 0; i < 200; i++) {
    const s = await p.evaluate(() => ({ m: __bw.mode, st: __bw.R?.stage, n: __bw.R?.night, ends: (__bw.save.get('ends', []) || []).length })); if (s.m === 'film') break
    if (s.m === 'dusk') { if (s.n === 3 || s.n === 6) { await p.evaluate(() => __bw.gfx.quality(1)); await p.waitForTimeout(400); await shot('dusk' + s.n); await p.evaluate(() => __bw.gfx.quality(0.12)) } const n = await p.$$('#nights button'); await n[i % n.length].click(); await p.click('#go'); continue }
    if (s.m === 'plan') { await ready(p); await p.evaluate(() => { const S = __bw.F.S; S.over = 'won'; for (const b of S.builds) b.hp = b.max; __bw.commit(); __bw.view = 1e9 }); await p.waitForFunction(() => __bw.mode === 'menu', null, { timeout: 20000 }); continue }
    if (!seen[s.st]) { seen[s.st] = 1; await p.waitForTimeout(80); await shot('at-' + s.st) }
    const b = await p.$$('#pick-list .choice:not([disabled])'); if (!b.length) { check(false, 'stuck at ' + s.st); break } await b[s.st === 'shop' ? b.length - 1 : 0].click(); await p.waitForTimeout(20)
  }
  await p.evaluate(() => __bw.gfx.quality(1)); await p.waitForTimeout(3000); await shot('film'); check(await p.evaluate(() => __bw.film()?.out.length === 10), 'ten dawns remembered, and played back'); await p.click('#film'); await p.waitForTimeout(200); await shot('ending')
  const e = await p.evaluate(() => __bw.save.get('ends', [])); check(e.length === 1, `nine nights to an ending: ${e}, by way of ${Object.keys(seen).join(' ')}`)
  await p.evaluate(() => __bw.gfx.quality(0.12)); await p.click('#pick-list .choice >> nth=1'); await p.click('#toy'); await ready(p); await p.click('#toys [data-foe=crab]'); await p.waitForTimeout(50); await ready(p); await p.waitForTimeout(500); await shot('toy')
}
async function seas() {
  const p = await h.open('breakwater', V), shot = shooter(p); await found(p)
  for (const [n, night, card] of [['crab', 2], ['peak', 5, { id: 'spring', up: true }], ['moon', 8, { id: 'frost', up: true }]]) {
    await p.evaluate((n) => { const b = __bw, R = b.R; while (R.night < n) { b.S.turn += 4; R.last = 'tide'; b.H.dawn(R, b.S) } R.oil = 20; R.stage = 'dusk'; b.dusk(); b.fall() }, night); await ready(p); await p.evaluate(() => { __bw.commit(); __bw.view = 1e9 }); await p.waitForTimeout(100); await ready(p)
    if (card) { await p.evaluate((c) => { const b = __bw; b.S.energy = 9; b.S.hand[0] = c; b.select(0); b.play([[b.S.peak.x, b.S.peak.y]]) }, card); await p.waitForTimeout(100); await ready(p) } await p.evaluate(() => { __bw.commit(); __bw.speed = 0; __bw.view = __bw.F.ready + 26 }); await p.waitForTimeout(700); await shot('sea-' + n)
    await p.evaluate(() => { const b = __bw; b.S = b.S; b.speed = 1; for (const q of b.S.builds) q.hp = q.max; b.dusk() })
  }
}
async function ways() { // each hand: its colours at dusk, its touch by finger, its vow
  await Promise.all(['tide', 'cinder', 'green'].map(async (way, i) => {
    const p = await h.open('breakwater', V), shot = shooter(p); await found(p, i); await p.evaluate(() => { __bw.R.oil = 40; __bw.tool(null) }); await p.waitForTimeout(300); await shot('way-' + way); await p.click('#bag'); await p.waitForTimeout(100); if (!i) await shot('bag'); await p.click('#pick-list .choice'); const work = ['well', 'levee', 'plant'][i]
    await p.click(`[data-b=${work}]`); const s = await spot(p, work, 5); await p.mouse.move(s.px, s.py); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(150); check(await p.evaluate(() => __bw.R.oil < 40), `${way}: groundwork (${work}) by finger`)
    await p.evaluate(() => __bw.gfx.quality(0.12)); await p.click('#go'); await ready(p); const n = await p.locator('#touch button').count(), before = await p.evaluate(() => [__bw.F.S.v.reduce((a, b) => a + b, 0), __bw.F.S.l.reduce((a, b) => a + b, 0), __bw.F.S.w.reduce((a, b) => a + b, 0)]); await p.locator('#touch button').first().click()
    if (i) { const q = await p.evaluate((way) => { const b = __bw, S = b.S; let best = null; for (let x = 15; x < 105; x += 3) for (let y = 15; y < 105; y += 3) { if (S.w[y * 120 + x] > 0.1) continue; const v = way === 'green' ? S.v[y * 120 + x] - S.v[y * 120 + x + 4] : -Math.abs(Math.hypot(x - S.peak.x, y - S.peak.y) - 16), s = b.gfx.project(x, b.gfx.topAt(x, y), y); if (s[1] < 160 || s[1] > 400 || s[0] < 20 || s[0] > 340) continue; if (!best || v > best.v) best = { v, s } } return best.s }, way); await p.mouse.move(q[0], q[1]); await p.mouse.down(); await p.waitForTimeout(80); await p.mouse.up() }
    await p.waitForTimeout(150); await ready(p); const after = await p.evaluate(() => [__bw.F.S.v.reduce((a, b) => a + b, 0), __bw.F.S.l.reduce((a, b) => a + b, 0), __bw.F.S.w.reduce((a, b) => a + b, 0), __bw.plays.length]); check(after[3] === 1 && n === (i ? 1 : 2) && [after[2] - before[2] > 500, true, after[0] - before[0] > 8][i], `${way}: its touch works, for free`)
    check(await p.evaluate(() => [...document.querySelectorAll('#touch button')].every((b) => b.disabled)), `${way}: once a turn`); await p.evaluate(() => { __bw.gfx.quality(1) }); await p.waitForTimeout(300); await p.evaluate(() => { __bw.view = __bw.F.end - 4 }); await p.waitForTimeout(500); await shot('touch-' + way)
    await p.evaluate(() => { const b = __bw; b.R.last = 'crab'; b.R.night = 2; for (const q of b.S.builds) q.hp = q.max; b.morning() }); await p.waitForTimeout(150); if (i === 1) await shot('vow'); const v = await p.evaluate(() => __bw.R.pend.vows.length); await p.click('#pick-list .choice'); check(v === 2 && await p.evaluate(() => __bw.R.relics.length === 1 && __bw.R.stage === 'prize'), `${way}: a vow after the first boss`)
  }))
}
async function old() { // a run saved before there were hands still opens
  const p = await h.open('breakwater', V); await p.evaluate(() => __bw.gfx.quality(0.12)); await found(p); await p.click('#go'); await ready(p); await p.evaluate(() => { const R = __bw.save.get('home'); delete R.way; delete R.isle.way; delete R.isle.vents; delete R.isle.gift; R.deck.push({ id: 'mend', up: false }, { id: 'ebb', up: false }, { id: 'bulwark', up: false }); R.isle.hand = [{ id: 'ridge', up: false }, { id: 'mend', up: false }, { id: 'ebb', up: true }]; __bw.save.set('home', R) })
  await p.reload(); await p.waitForTimeout(400); await p.click('#resume'); await ready(p); check(await p.evaluate(() => __bw.R.way === 'tide' && __bw.R.deck.length === 11 && __bw.R.deck.every((c) => !['mend', 'ebb', 'bulwark'].includes(c.id)) && __bw.R.deck.some((c) => c.id === 'ridge' && c.up)), "yesterday's run goes on, as the Tidehand"); await p.click('#go'); await p.evaluate(() => { __bw.view = 1e9 }); await p.waitForFunction(() => __bw.S.turn >= 1 && __bw.mode !== 'play', null, { timeout: 20000 }); check(true, 'and plays its next turn')
}
async function makers() { // the digging, damming and burning ones, met for the first time
  await Promise.all([['delver', 0], ['mason', 1], ['ember', 2]].map(async ([k, way]) => {
    const p = await h.open('breakwater', V), shot = shooter(p); await p.evaluate(() => __bw.gfx.quality(0.12)); await found(p, way); if (!way) { await p.evaluate(() => { __bw.R.night = 1; __bw.R.learn = { water: 2 }; __bw.dusk() }); await p.evaluate(() => __bw.gfx.quality(1)); await p.waitForTimeout(500); await shot('makers-dusk'); await p.evaluate(() => { __bw.gfx.quality(0.12); __bw.R.night = 0; __bw.R.learn = {}; __bw.dusk() }) } await p.click('#go'); await ready(p)
    await p.evaluate((k) => { const b = __bw, S = b.S, h = S.builds[1]; const at = k === 'ember' ? [S.peak.x, S.peak.y] : [[h.x, 12], [107, h.y], [h.x, 107], [12, h.y]].sort((a, c) => Math.hypot(a[0] - h.x, a[1] - h.y) - Math.hypot(c[0] - h.x, c[1] - h.y))[0]; if (k === 'ember') for (let y = -5; y < 6; y++) for (let x = -5; x < 6; x++) if (x * x + y * y < 26) S.v[Math.round(h.y + y) * 120 + Math.round(h.x + x)] = 1; if (k === 'mason') for (let y = -8; y < 9; y++) for (let x = -8; x < 9; x++) if (x * x + y * y < 60) S.l[Math.round(S.peak.y + y) * 120 + Math.round(S.peak.x + x)] = 0.4; S.script = [{ k: 'spawn', kind: k, turn: S.turn, x: at[0], y: at[1] }]; b.F = null; b.ask() }, k)
    await p.waitForFunction((k) => __bw.F && !__bw.busy && __bw.F.out.some((f) => f.u.some((u) => u[1] === k)), k, { timeout: 15000 }); check(await p.evaluate((k) => __bw.F.out.some((f) => f.u.some((u) => u[1] === k && u[8])), k), `${k}: shows what it is after`)
    await p.evaluate((k) => { const o = __bw.F.out; let z = 0; o.forEach((f, i) => { if (f.u.some((u) => u[1] === k && u[8])) z = i }); __bw.view = Math.max(0, z - 2); __bw.gfx.quality(1) }, k); await p.waitForTimeout(600); await shot('maker-' + k)
  }))
}
async function learnt() { // the dawn after killing them all one way
  const p = await h.open('breakwater', V), shot = shooter(p); await p.evaluate(() => __bw.gfx.quality(0.12)); await found(p); await p.click('#go'); await ready(p); await p.evaluate(() => { const b = __bw; b.S.dead = { drown: 7, fall: 1 }; b.R.last = 'tide'; b.morning() }); await p.waitForTimeout(200); await shot('learnt'); check(await p.locator('text=saw them drown').count() > 0, 'the dawn says what the sea learnt')
}
async function combos() { // two gestures that belong together, by finger: seen, paid for, and saved
  const p = await h.open('breakwater', V), shot = shooter(p); await p.evaluate(() => __bw.gfx.quality(0.12)); await found(p); await p.click('#go'); await ready(p); await p.evaluate(() => { const b = __bw; b.S.hand.splice(0, 5, ...[['frost'], ['quake'], ['ridge', 'echo'], ['gale', 'fire'], ['spark']].map(([id, ch], i) => ({ id, up: false, ch, i }))); b.S.energy = 3; b.select(-1) })
  const at = await p.evaluate(() => { const b = __bw; let best = null; for (let x = 15; x < 105; x += 3) for (let y = 15; y < 105; y += 3) { const w = b.S.w[y * 120 + x], s = b.gfx.project(x, b.gfx.topAt(x, y), y); if (w < 0.5 || s[1] < 190 || s[1] > 390 || s[0] < 40 || s[0] > 320) continue; const v = -Math.abs(w - 1.5) - Math.hypot(s[0] - 180, s[1] - 300) * 0.01; if (!best || v > best.v) best = { v, s } } return best.s })
  const tap = async (n) => { await p.locator('#hand .card').nth(n).click(); await p.mouse.move(at[0], at[1]); await p.mouse.down(); await p.waitForTimeout(60); await p.mouse.up(); await p.waitForTimeout(80); await ready(p) }
  await tap(0); check(await p.evaluate(() => __bw.left()) === 2, 'frost costs 1 flame'); await p.evaluate(() => __bw.gfx.quality(1)); await p.waitForTimeout(400); check(await p.locator('#hand .card.mate').count() >= 2, 'the hand shows what goes with ice'); await shot('mates'); await p.evaluate(() => __bw.gfx.quality(0.5))
  await p.locator('#hand .card').nth(3).click(); await p.mouse.move(at[0], at[1]); await p.mouse.down(); await p.waitForTimeout(60); await p.mouse.up(); await p.waitForFunction(() => !__bw.busy && __bw.plays.length === 2); await p.waitForTimeout(700); await shot('combo'); check(await p.evaluate(() => __bw.left()) === 2, 'lightning on the ice shatters it, and the flame comes back')
  await p.click('#undo'); await ready(p); check(await p.evaluate(() => __bw.left()) === 2, 'undo takes both back'); check(/save 2/.test(await p.textContent('#go')), 'the button says what is saved')
  await p.evaluate(() => __bw.gfx.quality(0.12)); await p.locator('#hand .card').nth(1).click(); await drag(p, [at[0] - 40, at[1]], [at[0] + 40, at[1]]); await p.waitForTimeout(80); await ready(p); const had = await p.evaluate(() => __bw.S.hand.filter((c) => !c.used && !c.touch).length); await p.click('#go'); await p.evaluate(() => { __bw.view = 1e9 }); await p.waitForFunction(() => __bw.S.turn >= 1 && __bw.mode === 'plan'); await ready(p)
  const z = await p.evaluate(() => ({ n: __bw.S.hand.filter((c) => !c.touch).length, e: __bw.S.energy, echo: __bw.F.ready, bw: __bw.S.echo.length })); check(had === 3 && z.n === 6 && z.e >= 4, `3 kept and 3 drawn, 1 flame saved (${z.n} in hand, ${z.e} flame)`); check(z.bw === 1 && z.echo > 2, 'the echoed ridge happens again by itself')
  await p.evaluate(() => __bw.gfx.quality(1)); await p.waitForTimeout(900); await shot('six')
  await p.evaluate(() => { const S = __bw.S, b = S.builds[1]; S.script.push({ k: 'star', turn: S.turn, x: Math.round(b.x + 13), y: Math.round(b.y) }, { k: 'bolt', turn: S.turn + 1, x: Math.round(b.x), y: Math.round(b.y + 14) }); __bw.F = null; __bw.ask() }); await ready(p); await p.waitForTimeout(600); await shot('hours')
}
async function pieces() { // every gesture there is, cast by finger in the toy box
  const p = await h.open('breakwater', V), shot = shooter(p); await p.waitForTimeout(300); await p.evaluate(() => __bw.gfx.quality(0.12)); await p.click('#toy'); await ready(p); const ids = await p.evaluate(() => __bw.S.hand.map((c) => c.id)); let n = 0, bad = []
  for (const [i, id] of ids.entries()) { await p.evaluate((i) => __bw.select(i), i); await drag(p, [150, 290], [215, 320]); await p.waitForTimeout(60); await ready(p); const k = await p.evaluate(() => __bw.plays.map((q) => q.id)); if (k.length === 1 && k[0] === id) n++; else bad.push(id + ':' + k); if (id === 'flare') { await p.evaluate(() => { __bw.gfx.quality(1); __bw.view = 17 }); await p.waitForTimeout(500); await shot('piece-flare'); await p.evaluate(() => __bw.gfx.quality(0.12)) } while (await p.evaluate(() => __bw.plays.length)) { await p.click('#undo'); await ready(p) } }
  check(!bad.length, `all ${n} gestures work by finger ${bad.join(' ')}`)
}
const all = { combos, pieces, makers, learnt, ways, old, fingers, lesson, day, run, seas }, one = all[process.argv[2]]
const broken = async () => { for (const c of h.browser.contexts()) for (const p of c.pages()) { const t = await p.evaluate(() => document.body.innerText.match(/Something broke.*/)?.[0]).catch(() => null); if (t) check(false, t) } }
await Promise.all(one ? [one()] : Object.values(all).map((f) => f())); await broken(); await h.done(fails)
