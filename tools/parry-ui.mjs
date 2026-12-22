// Parry in a real browser. One duel against the live audio clock (paused once),
// then a whole night on a hand-turned clock through the real menus, then the song.
import { harness } from './harness.mjs'
import { FOES } from '../parry/duel.js'
const h = await harness(); let fails = 0; const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) fails++ }
const player = () => {
  // Plays perfectly, sings along with tunes it knows, and picks the best riff it can afford.
  window.__plan = (d, b) => {
    const hands = (n) => (n.both ? [0, 1] : [n.side])
    if (b.kind === 'listen') return b.mood === 'yours' || b.mood === 'again' && window.__sing ? b.ph.filter((n) => n.kind !== 'hollow').flatMap((n) => hands(n).map((s) => ({ t: b.t + n.s * b.step, s }))) : []
    if (b.kind === 'parry') return b.notes.filter((n) => n.kind !== 'hollow').flatMap((n) => [{ t: n.t, s: n.side }, ...(n.len ? [{ t: n.t1, s: n.side, up: 1 }] : [])])
    if (b.kind === 'plan') { let q = -1; d.riffs.forEach((f, i) => { if (d.canPlay(i)) q = i }); d.choose(q); return [] }
    if (b.kind === 'cut') return b.riff ? b.notes.map((n) => ({ t: n.t, s: n.side })) : [...Array(d.F.steps).keys()].filter((s) => !b.guard.has(s)).slice(0, Math.min(5, d.breath)).map((s, i) => ({ t: b.t + s * b.step, s: i & 1 }))
    return []
  }
  window.__live = () => { const L = __parry; let bar, plan = []; const tick = () => { const d = L.D; if (d && !d.over) { const b = d.now, t = L.t; if (b !== bar) { bar = b; plan = __plan(d, b) } for (const p of plan) if (!p.done && t >= p.t - 0.004) { p.done = 1; L.tapped(p.s, p.up) } } window.__auto = setTimeout(tick, 2) }; tick() }
  window.__fast = () => { const L = __parry; let c = 0, bar, plan = []; const d0 = L.D; for (let i = 0; i < 60000 && L.D === d0; i++) { c += 0.008; L.clock = c; L.update(0.008); const d = L.D; if (!d) break; if (d.over) continue; const b = d.now, t = L.t; if (b !== bar) { bar = b; plan = __plan(d, b) } for (const p of plan) if (!p.done && t >= p.t) { p.done = 1; L.tapped(p.s, p.up) } } return d0.over }
}
const page = await h.open('parry', { width: 360, height: 640 }), shot = (n) => page.screenshot({ path: `.shots/parry-${n}.png` }); await page.waitForTimeout(200); await shot('title'); await page.evaluate(player)
const part = process.argv[2] || 'all'
if (part !== 'foes') {
await page.click('#play'); await page.waitForTimeout(300); await shot('help'); await page.click('#help-close'); await page.waitForTimeout(300); await shot('map')
await page.click('#map-host .node.open'); await page.waitForTimeout(200); await shot('foe')
await page.evaluate(() => { window.__sing = true; __live() }); await page.click('#pick-list .choice')
const shots = { listen: 0, parry: 0, plan: 0, cut: 0 }
for (let i = 0; i < 700; i++) { const s = await page.evaluate(() => ({ k: __parry.D?.now.kind, p: __parry.D ? (__parry.t - __parry.D.now.t) / __parry.D.now.len : 0 })); if (!s.k) break; if (s.k in shots && !shots[s.k] && s.p > 0.55) { shots[s.k] = 1; await shot(s.k) } if (i === 30) { await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); delete document.hidden; document.dispatchEvent(new Event('visibilitychange')) }); await page.waitForTimeout(1200); await page.click('#unpause') } await page.waitForTimeout(80) }
const r = await page.evaluate(() => ({ title: document.querySelector('#pick-title').textContent, text: document.querySelector('#pick-text').textContent, hp: __parry.R.hp })); await shot('won')
check(/bow/.test(r.title) && r.hp >= 9, `live duel, paused once mid-song: "${r.title}", ${r.text}, ♥${r.hp}`)
// the rest of the night, by the menus
await page.evaluate(() => clearTimeout(window.__auto)); const seen = {}; let reloaded = false
for (let i = 0; i < 200; i++) {
  const s = await page.evaluate(() => ({ st: __parry.R?.stage, D: !!__parry.D, map: !document.querySelector('#map').hidden, title: document.querySelector('#pick-title').textContent, done: __parry.R?.done, act: __parry.R?.act }))
  if (s.done || !s.st) break
  if (s.D) { const over = await page.evaluate(() => __fast()); if (over !== 'won') { check(false, `the flawless player: ${over} against ` + await page.evaluate(() => __parry.R?.foe?.id)); break } continue }
  await page.evaluate(() => { __parry.clock = 0 })
  if (s.map) { if (s.act === 1 && !reloaded) { reloaded = true; await page.reload(); await page.waitForTimeout(300); await page.evaluate(player); await page.click('#resume'); await page.waitForTimeout(100); check(await page.evaluate(() => __parry.R.act === 1 && __parry.R.beaten.length > 1), 'the night survives a reload'); continue } const n = await page.$$('#map-host .node.open'); await n[i % n.length].click({ timeout: 4000 }); continue }
  if (!seen[s.st]) { seen[s.st] = 1; await page.waitForTimeout(150); await shot('at-' + s.st) }
  const b = await page.$$('#pick-list .choice:not([disabled])'); if (!b.length) { check(false, `stuck at ${s.st}`); break } await b[s.st === 'shop' ? b.length - 1 : 0].click({ position: { x: 20, y: 14 } }); await page.waitForTimeout(20)
}
const end = await page.evaluate(() => ({ done: __parry.R?.done, n: __parry.R?.song.length, bars: __parry.R?.song.reduce((a, d) => a + d.bars.length, 0), duets: __parry.R?.duets, riffs: __parry.R?.riffs.length, late: __parry.save.get('late', 0) })); await shot('ending')
check(!!end.done && end.late === 1, `a whole night by the menus: ending "${end.done}", ${end.n} duels, ${end.bars} bars of song, ${end.duets} duets, ${end.riffs} riffs, stages ${Object.keys(seen).join(' ')}`)
await page.click('#pick-list .choice', { timeout: 4000 }); await page.waitForTimeout(2500); await shot('song'); check(await page.evaluate(() => !!__parry.song), 'the night plays back as a song'); await page.mouse.click(180, 560); await page.waitForTimeout(100)
}
if (part !== 'night') {
const riffs = [['drum', 4], ['mirror', 5], ['waltz', 3]].map(([from, n], i) => ({ sig: 's' + i, from, up: i, name: ['Midnight Staircase', 'Left-handed Apology', 'Salt Ferry'][i], notes: Array.from({ length: n }, (_, k) => ({ p: k / n, side: k & 1, deg: k })) }))
// every foe, drawn mid-song, with riffs in hand
for (const id of Object.keys(FOES)) { await page.evaluate(([id, riffs]) => { __parry.clock = 0; __parry.begin(id, { hp: 9, maxHp: 10, riffs: riffs, techs: ['breath'] }); let c = 0; const want = { drum: 'plan', waltz: 'cut', crab: 'parry', moth: 'parry', duo: 'parry', metro: 'parry' }[id] || 'parry'; setTimeout(() => { for (let i = 0; i < 9000; i++) { c += 0.008; __parry.clock = c; __parry.update(0.008); const d = __parry.D, b = d.now; if (b !== window.__b) { window.__b = b; window.__p = __plan(d, b) } if (b.kind === want && (__parry.vis - b.t) / b.len > 0.45) break; for (const p of window.__p) if (!p.done && __parry.t >= p.t) { p.done = 1; __parry.tapped(p.s, p.up) } } }, 60) }, [id, riffs]); await page.waitForTimeout(260); await shot('foe-' + id) }
}
await h.done(fails)
