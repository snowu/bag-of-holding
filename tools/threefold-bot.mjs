// Plays Threefold through its real page: the lessons, then a whole climb using the
// tower's own answers, closing the app mid-room, running out of loops, and dying.
// Usage: node tools/threefold-bot.mjs [climb|lose] (both at once without a word)
import { harness } from './harness.mjs'
const h = await harness(); let fails = 0
const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) fails++ }
async function make() { const page = await h.open('threefold', { width: 360, height: 700 }); await page.evaluate(() => __three.gfx.quality(0.3)); const shot = (n) => page.screenshot({ path: `.shots/three-${n}.png` })
const solve = () => page.evaluate(() => {
  const L = __three, w = L.G.way || L.T.solve(L.G.room, L.R.crew, 80, 3); if (!w) return null
  w.order.forEach((a, k) => { if (k < L.G.order.length) return; L.choose(a); if (!k) { L.commit('w'); L.tick(0.4); L.undo() } for (const x of w.recs[k]) { if (L.phase !== 'play') break; L.commit(x); L.tick(0.3) } if (k < w.order.length - 1) { L.tick(3); L.doRewind(); L.tick(2) } })
  return { par: w.selves, phase: L.phase, goal: L.G.room.goal }
})
const past = async () => { await page.waitForFunction(() => __three.phase === 'replay', { timeout: 4000 }); await page.evaluate(() => { __three.skipReplay(); if (__three.phase === 'statue') __three.uncarve() }) }
return { page, shot, solve, past } }
async function climb() {
const { page, shot, solve, past } = await make(); await shot('title')
await page.click('#play')
for (let i = 0; i < 4; i++) { if (!i || i === 2) await shot('lesson' + i); const r = await solve(); check(r?.phase === 'won', `lesson ${i + 1} done with ${r?.par}`); await past() }
check(await page.isVisible('#crew'), 'lessons lead to picking a crew'); await shot('crew'); await page.click('#crew-go')
const seen = {}, pars = []; let resumed = false, movie = false, guard = 0
for (; guard < 200; guard++) {
  const st = await page.evaluate(() => ({ phase: __three.phase, act: __three.R?.act }))
  if (st.phase === 'over') break
  if (st.phase === 'map') {
    if (!seen['map' + st.act]) { seen['map' + st.act] = 1; await page.waitForTimeout(150); await shot('map' + st.act) }
    await page.evaluate((seen) => { const n = [...document.querySelectorAll('#map-host .open')], T = (e) => __three.R.map[+e.dataset.l][+e.dataset.i].type; const e = n.find((x) => !seen[T(x)]) || n[Math.floor(Math.random() * n.length)]; e.dispatchEvent(new MouseEvent('click', { bubbles: true })) }, seen); await page.waitForTimeout(30); continue
  }
  if (st.phase === 'statue') { if (!seen.statue) { seen.statue = 1; await page.waitForTimeout(1500); await shot('statue') } await page.evaluate(() => __three.uncarve()); continue }
  if (['shop', 'prize', 'story', 'summit'].includes(st.phase)) { const s = st.phase; if (!seen[s]) { seen[s] = 1; await shot(s) } await page.evaluate(() => { const b = [...document.querySelectorAll('#pick-list .choice:not(:disabled)')]; b[Math.floor(Math.random() * b.length)].click() }); continue }
  if (st.phase === 'choose') {
    const r = await solve(); if (r?.phase !== 'won') { check(false, `act ${st.act + 1} ${r?.goal} not solved: ${JSON.stringify(r)}`); break }
    pars.push(r.par); seen[r.goal] = (seen[r.goal] || 0) + 1
    if (!movie && r.par > 1) { movie = true; await page.waitForFunction(() => __three.replay?.k > 2, { timeout: 5000 }); await shot('replay'); await page.waitForFunction(() => __three.phase === 'statue', { timeout: 15000 }); await page.waitForTimeout(700); await page.mouse.click(180, 300); await page.waitForFunction(() => __three.phase === 'prize', { timeout: 9000 }); check(true, 'the finished minute replays, becomes a statue, and a tap leads to the prize') } else await past()
    if (!resumed && pars.length === 3) { resumed = true; const s = await page.evaluate(() => __three.R.sand); await page.reload(); await page.click('#resume'); check(await page.evaluate((s) => __three.phase === 'prize' && __three.R.sand === s, s), 'closing the app on the prize keeps it, once') }
    continue
  }
  await page.waitForTimeout(40)
}
check(await page.evaluate(() => __three.save.get('ends', []).length === 1), `climbed the tower · selves used ${pars.join('')} · ${Object.entries(seen).filter(([k]) => ['slay', 'bells', 'flame', 'boss'].includes(k)).map(([k, v]) => k + ' ' + v).join(', ')}`); await shot('win')
check(await page.evaluate(() => JSON.parse(localStorage.getItem('carry-on:threefold-2:late'))) === 1, 'winning opens the first late hour')
}
async function lose() { // a losing climb, after one good room
const { page, shot, solve, past } = await make(); await page.evaluate(() => __three.save.set('taught', true)); await page.click('#play'); await page.click('#crew-go')
for (let i = 0; i < 9 && !await page.evaluate(() => __three.save.get('kept', []).length); i++) { await page.waitForFunction(() => __three.phase === 'map'); await page.evaluate(() => { const L = __three; const l = L.R.at.layer + 1; if (l > 3) return L.newRun(['edge', 'reach', 'ward'], 0, false) }); await page.evaluate(() => document.querySelector('#map-host .open').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await page.waitForFunction(() => ['choose', 'shop', 'story'].includes(__three.phase)); if (await page.evaluate(() => __three.phase === 'choose')) { await solve(); await past() } for (let k = 0; k < 4 && await page.evaluate(() => __three.phase !== 'map'); k++) await page.evaluate(() => [...document.querySelectorAll('#pick-list .choice:not(:disabled)')].at(-1).click()) }
await page.evaluate(() => __three.newRun(['edge', 'reach', 'ward'], 0, false)); await page.evaluate(() => document.querySelector('#map-host .open').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await page.waitForFunction(() => __three.phase === 'choose')
const waste = () => page.evaluate(() => { const L = __three; for (const a of L.R.crew) { if (L.phase !== 'choose') break; L.choose(a); for (let i = 0; i < 9 && L.phase === 'play'; i++) { L.commit('m2'); L.tick(0.3) } L.tick(3); L.doRewind(); L.tick(2) } })
await page.evaluate(() => { const L = __three; L.choose('edge'); L.commit('m0'); L.tick(0.3); L.commit('m0'); L.tick(0.3) }); const mid = await page.evaluate(() => JSON.stringify([__three.R.room.cur, [...__three.G.view.foes.map((f) => [f.x, f.y])]]))
await page.reload(); await page.click('#resume'); check(await page.evaluate(() => JSON.stringify([__three.R.room.cur, [...__three.G.view.foes.map((f) => [f.x, f.y])]])) === mid, 'closing the app mid-loop loses nothing')
await page.evaluate(() => { __three.undo(); __three.undo(); __three.undo() }); await waste(); check(await page.evaluate(() => __three.phase) === 'failed', 'three loops spent'); await shot('failed')
const pick = (i) => page.evaluate((i) => document.querySelectorAll('#pick-list .choice')[i].click(), i)
await pick(1); check(await page.evaluate(() => __three.R.candles === 3 && __three.phase === 'play' && __three.G.cur.i === 1), 'reliving the second self costs a candle')
await page.evaluate(() => { for (let i = 0; i < 9 && __three.phase === 'play'; i++) { __three.commit('m2'); __three.tick(0.3) } __three.tick(3); __three.doRewind(); __three.tick(2) }); check(await page.evaluate(() => __three.phase === 'failed' && __three.G.order.length === 3), 'and fails back to the same choice')
await pick(4); check(await page.evaluate(() => __three.phase === 'replay' || __three.G.order.length === 1), 'the tower can go first, or show its way')
if (await page.evaluate(() => __three.phase === 'replay')) { await page.evaluate(() => __three.skipReplay()); check(await page.evaluate(() => __three.phase === 'map'), 'watching moves you on') }
await page.evaluate(() => { __three.R.candles = 0; if (__three.phase === 'map') document.querySelector('#map-host .open').dispatchEvent(new MouseEvent('click', { bubbles: true })) }); 
for (let i = 0; i < 6; i++) { await page.waitForFunction(() => ['choose', 'shop', 'story'].includes(__three.phase)); if (await page.evaluate(() => __three.phase === 'choose')) break; for (let k = 0; k < 3 && await page.evaluate(() => __three.phase !== 'map'); k++) await page.evaluate(() => [...document.querySelectorAll('#pick-list .choice:not(:disabled)')].at(-1).click()); await page.evaluate(() => document.querySelector('#map-host .open').dispatchEvent(new MouseEvent('click', { bubbles: true }))) }
await waste(); check(await page.isVisible('#over'), 'with no candles left the climb ends')
await page.click('#to-title'); await page.click('#kept'); await page.waitForTimeout(1500); await shot('gallery'); check(await page.evaluate(() => __three.phase === 'gallery'), 'finished minutes are kept to look at'); await page.click('#bar .go'); await page.waitForTimeout(600); check(await page.evaluate(() => __three.phase === 'replay'), 'and can be played again'); await page.mouse.click(180, 300); await page.waitForTimeout(100); await page.evaluate(() => [...document.querySelectorAll('#bar button')].at(-1).click())
// fingers: a held tile previews, a dragged timeline scrubs, a tapped beat goes back
await page.evaluate(() => { __three.teach(0); __three.choose('edge') }); await page.waitForTimeout(900); const px = (x, y) => page.evaluate(([x, y]) => __three.tilePx(x, y), [x, y])
await page.mouse.click(...await px(3, 5)); await page.waitForTimeout(450); check(await page.evaluate(() => __three.G.view.selves[0].y === 5), 'tapping a tile steps onto it')
await page.mouse.click(...await px(3, 4)); await page.waitForTimeout(450); const ln = await page.evaluate(() => __three.line); await page.mouse.move(ln.x0 + ln.cw * 1.5, ln.y0 + 8); await page.mouse.down(); await page.mouse.move(ln.x0 + ln.cw * 4.5, ln.y0 + 8, { steps: 4 }); await page.waitForTimeout(200); await shot('scrub'); await page.mouse.up(); check(await page.evaluate(() => __three.G.cur.rec.length === 2), 'dragging the timeline changes nothing'); await page.mouse.click(ln.x0 + ln.cw * 0.5, ln.y0 + 8); check(await page.evaluate(() => __three.G.cur.rec.length === 0), 'tapping a beat goes back to it')
}
const all = { climb, lose }, one = all[process.argv[2]]; await Promise.all(one ? [one()] : [climb(), lose()]); await h.done(fails)
