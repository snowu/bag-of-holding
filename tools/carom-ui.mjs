// Carom in a real browser. Usage: node tools/carom-ui.mjs [play|night|look]
import { harness } from './harness.mjs'
const h = await harness(); let fails = 0
const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) fails++ }
const V = { width: 360, height: 700 }, shotOf = (p) => (n) => p.screenshot({ path: `.shots/ca-${n}.png` })
const still = (p) => p.waitForFunction(() => __carom.B?.phase === 'aim' || __carom.mode === 'menu', null, { timeout: 40000 })
async function play() {
  const p = await h.open('carom', V), shot = shotOf(p); await p.waitForTimeout(1500); await shot('title'); await p.click('#play'); await still(p); await p.waitForTimeout(1500); await shot('first')
  const g = await p.evaluate(() => { const B = __carom.B, e = __carom.S.foes(B).sort((a, b) => b.y - a.y)[0]; return Math.atan2(e.y - B.me.y, e.x - B.me.x) }), X = 180 - Math.cos(g) * 130, Y = 400 - Math.sin(g) * 130; await p.mouse.move(180, 400); await p.mouse.down(); await p.mouse.move(X, Y, { steps: 5 }); await p.waitForTimeout(500); await shot('aim')
  const line = await p.evaluate((a) => { const B = __carom.S.clone(__carom.B), pow = (130 - 16) / 150; const f = __carom.S.foresee(B, a, pow, 0, 0); return f.hit && [f.hit.x, f.hit.y].map((v) => +v.toFixed(3)) }, g)
  const watch = p.evaluate(() => new Promise((res) => { const S = __carom.S, B = __carom.B, C = () => { if (B.phase === 'roll') { const D = S.clone(B); D.quiet = false; let n = 0; while (n++ < 1500) { S.step(D); if (D.ev.some((e) => e.k === 'clack' || e.k === 'pot')) return res([D.me.x, D.me.y].map((v) => +v.toFixed(3))) } res(null) } else requestAnimationFrame(C) }; C() }))
  await p.mouse.up(); const got = await watch; check(line && (got && Math.hypot(line[0] - got[0], line[1] - got[1]) < 1.5), `the drawn line is the shot (${line} / ${got})`)
  await p.waitForTimeout(150); await p.mouse.move(100, 300); await p.mouse.down(); await p.waitForTimeout(700); await shot('hold'); const s0 = await p.evaluate(() => __carom.B.skill); await p.mouse.up(); check(await p.evaluate((s) => __carom.B.skill < s || __carom.B.phase !== 'roll', s0), 'holding stops time, letting go strikes again')
  await still(p); const before = await p.evaluate(() => JSON.stringify(__carom.B.balls.map((b) => [b.x, b.y, b.hp]))); await p.reload(); await p.waitForTimeout(500); await p.click('#resume'); await still(p); check(before === await p.evaluate(() => JSON.stringify(__carom.B.balls.map((b) => [b.x, b.y, b.hp]))), 'the table survives a reload')
  const b = await p.locator('#spin').boundingBox(); await p.mouse.click(b.x + 33, b.y + 58); check(await p.evaluate(() => document.querySelector('#spin i').style.transform !== 'translate(0px, 0px)'), 'the spin dot moves')
}
async function night() {
  const p = await h.open('carom', V), shot = shotOf(p); await p.evaluate(() => { __carom.save.set('taught', true); __carom.gfx.quality(0.12) }); await p.click('#play'); await p.waitForTimeout(200); await shot('map'); const seen = {}
  for (let i = 0; i < 300; i++) { const s = await p.evaluate(() => ({ m: __carom.mode, st: __carom.R?.stage, map: !document.querySelector('#map').hidden, ends: __carom.save.get('ends', []).length })); if (s.ends) break
    if (s.m === 'play') { await p.evaluate(() => { __carom.B.over = 'won' }); await p.waitForFunction(() => __carom.mode === 'menu', null, { timeout: 9000 }); continue }
    if (s.map) { const n = await p.$$('#map-host .node.open'); await n[i % n.length].click(); await p.waitForTimeout(40); continue }
    if (!seen[s.st]) { seen[s.st] = 1; await shot('at-' + s.st) } const b = await p.$$('#pick-list .choice:not([disabled])'); if (!b.length) { check(false, 'stuck at ' + s.st); break } await b[s.st === 'shop' ? b.length - 1 : i % b.length].click(); await p.waitForTimeout(25) }
  check(await p.evaluate(() => __carom.save.get('ends', []).length === 1), `a night to its ending, by way of ${Object.keys(seen).join(' ')}`); await shot('ending'); await p.click('#pick-list .choice >> nth=1'); await p.click('#toy'); await still(p); await p.evaluate(() => __carom.gfx.quality(1)); await p.click('#toys [data-foe=queen]'); await p.waitForTimeout(900); await shot('toy')
}
async function look() {
  const p = await h.open('carom', V), shot = shotOf(p); await p.evaluate(() => __carom.save.set('taught', true))
  for (const [n, act, kind, shape, mates, el] of [['crater', 1, 'fight', 'crater', ['coal', 'glacier', 'dynamo']], ['valley', 1, 'elite', 'valley', ['twin']], ['eight', 0, 'boss', null, ['powder', 'nun']], ['house', 2, 'boss', null, ['lead', 'coal']], ['shelf', 0, 'fight', 'shelf', []], ['fire', 2, 'fight', 'waves', ['coal'], 1]]) {
    await p.evaluate(([act, kind, shape, mates, el]) => { const C = __carom, R = C.U.newRun(4242 + act, 'ivory'); R.act = act; R.floor = 5; R.shape = shape; R.mates = mates; R.at = { layer: 3, i: 0 }; R.charms = ['hot', 'keg', 'rod']; R.stage = 'map'; C.R = R; C.sit(kind); if (el) { C.B.balls.forEach((b, i) => { if (b.foe) b[['fire', 'frost', 'volt'][i % 3]] = 2 }); C.fire(-1.4, 0.9) } else C.setView(-1.75, 0.7, 0, -0.6) }, [act, kind, shape, mates, el]); await p.waitForTimeout(el ? 900 : 1500); await shot('look-' + n); await p.evaluate(() => __carom.setView(null)) }
}
const all = { play, night, look }, one = all[process.argv[2]]; await Promise.all(one ? [one()] : Object.values(all).map((f) => f())); await h.done(fails)
