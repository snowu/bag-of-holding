// Breakwater in a real browser: the lesson with real fingers, a voyage through the
// menus, and a picture of each sea. Usage: node tools/breakwater-ui.mjs [lesson|voyage|seas]
import { harness } from './harness.mjs'
const h = await harness(); let fails = 0
const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) fails++ }
const V = { width: 360, height: 640 }
const ready = (p) => p.waitForFunction(() => __bw.F && !__bw.busy && __bw.mode === 'plan', null, { timeout: 40000 })

async function lesson() {
  const p = await h.open('breakwater', V), shot = (n) => p.screenshot({ path: `.shots/bw-${n}.png` })
  await p.waitForTimeout(1500); await shot('title')
  await p.click('#play'); await ready(p); await p.waitForTimeout(700); await shot('plan')
  const b = await p.locator('#scrub').boundingBox()
  await p.mouse.move(b.x + 20, b.y + 15); await p.mouse.down(); await p.mouse.move(b.x + b.width - 14, b.y + 15, { steps: 4 })
  await p.waitForTimeout(500); await shot('future'); await p.mouse.up()
  check(await p.evaluate(() => __bw.view > __bw.F.end - 2), 'the bar shows the end of the turn')
  check(await p.evaluate(() => Object.values(__bw.F.omen).includes(-1)), 'the lesson foresees a roof being hit')
  const i = await p.evaluate(() => __bw.S.hand.findIndex((c) => ['ridge', 'trench'].includes(c.id)))
  await p.locator('#hand .card').nth(i).click(); await shot('card')
  await p.mouse.move(120, 300); await p.mouse.down(); for (let k = 1; k <= 8; k++) await p.mouse.move(120 + k * 15, 300 - k * 4)
  await p.waitForTimeout(300); await shot('stroke'); await p.mouse.up(); await ready(p); await p.waitForTimeout(1200); await shot('raised')
  check(await p.evaluate(() => __bw.plays.length === 1 && __bw.plays[0].pts.length > 2), 'a wall drawn with a finger')
  await p.click('#undo'); await ready(p); check(await p.evaluate(() => __bw.plays.length === 0), 'and undone')
  const want = await p.evaluate(() => JSON.stringify([__bw.F.S.builds, __bw.F.S.things]))
  await p.click('#go'); await p.waitForTimeout(1500); await shot('coming'); await p.evaluate(() => { __bw.speed = 12 })
  await p.waitForFunction(() => __bw.S.turn === 2, null, { timeout: 40000 })
  check(want === await p.evaluate(() => JSON.stringify([__bw.S.builds, __bw.S.things])), 'the turn ended exactly as foreseen')
  await ready(p); await p.reload(); await p.waitForTimeout(400); await p.click('#resume'); await ready(p)
  check(await p.evaluate(() => __bw.S.turn === 2), 'an island survives a reload')
}

// Hurries through a whole voyage, calling each island won at the end of its first turn.
async function voyage() {
  const p = await h.open('breakwater', V), shot = (n) => p.screenshot({ path: `.shots/bw-${n}.png` })
  await p.evaluate(() => { __bw.save.set('taught', true); __bw.gfx.quality(0.12) }); await p.click('#play'); await p.waitForTimeout(200); await shot('map')
  const seen = {}
  for (let i = 0; i < 260; i++) {
    const s = await p.evaluate(() => ({ m: __bw.mode, st: __bw.R?.stage, map: !document.querySelector('#map').hidden, ends: (__bw.save.get('ends', []) || []).length }))
    if (s.ends) break
    if (s.m === 'plan') { await ready(p); await p.evaluate(() => { __bw.F.S.over = 'won'; __bw.commit(); __bw.view = 1e9 }); await p.waitForFunction(() => __bw.mode === 'menu', null, { timeout: 20000 }); continue }
    if (s.map) { const n = await p.$$('#map-host .node.open'); await n[i % n.length].click(); await p.waitForTimeout(30); continue }
    if (!seen[s.st]) { seen[s.st] = 1; await p.waitForTimeout(100); await shot('at-' + s.st) }
    const b = await p.$$('#pick-list .choice:not([disabled])'); if (!b.length) { check(false, 'stuck at ' + s.st); break }
    await b[s.st === 'shop' || i % 5 === 4 ? b.length - 1 : 0].click(); await p.waitForTimeout(20)
  }
  const e = await p.evaluate(() => __bw.save.get('ends', [])); check(e.length === 1, `a voyage to its ending: ${e}, by way of ${Object.keys(seen).join(' ')}`); await shot('ending')
  await p.click('#pick-list .choice >> nth=1'); await p.click('#toy'); await ready(p); await p.evaluate(() => __bw.gfx.quality(1))
  await p.click('#toys [data-foe=crab]'); await p.waitForTimeout(50); await ready(p); await p.waitForTimeout(500); await shot('toy')
}

async function seas() {
  const p = await h.open('breakwater', V)
  for (const [n, act, goal, card] of [['crab', 0, 'crab'], ['peak', 1, 'peak', { id: 'spring', pts: [[46, 46]] }], ['moon', 2, 'moon', { id: 'frost', pts: [[48, 20]] }], ['surge', 0, 'surge'], ['burn', 1, 'hold', { id: 'torch', pts: [[50, 50]] }]]) {
    await p.evaluate(([act, goal]) => { const R = __bw.U.newRun(77); R.act = act; R.at = { layer: 4, i: 0 }; R.map = __bw.U.newMap(5); __bw.R = R; __bw.setSail(goal) }, [act, goal]); await ready(p)
    for (let i = 0; i < 2; i++) { await p.evaluate(() => { __bw.commit(); __bw.view = 1e9 }); await p.waitForTimeout(100); await ready(p) }
    if (card) { await p.evaluate((c) => { __bw.S.energy = 9; __bw.S.hand[0] = { id: c.id, up: true }; __bw.select(0); __bw.play(c.pts) }, card); await p.waitForTimeout(100); await ready(p) }
    await p.evaluate(() => { __bw.commit(); __bw.speed = 0; __bw.view = __bw.F.ready + 26 }); await p.waitForTimeout(700); await p.screenshot({ path: `.shots/bw-sea-${n}.png` })
  }
}
const all = { lesson, voyage, seas }, one = all[process.argv[2]]
await Promise.all(one ? [one()] : Object.values(all).map((f) => f()))
await h.done(fails)
