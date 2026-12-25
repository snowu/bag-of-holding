// Plays Threefold through its real page: every hour, today's three and an endless run
// with the tower's own answers, closing the app halfway, running out of minutes.
// Usage: node tools/threefold-bot.mjs [hours|runs|lose|fingers]
import { harness } from './harness.mjs'
const h = await harness(); let fails = 0
const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) fails++ }
async function make() {
  const page = await h.open('threefold', { width: 360, height: 640 }); await page.evaluate(() => __three.gfx.quality(0.3)); const shot = (n) => page.screenshot({ path: `.shots/three-${n}.png` }), phase = () => page.evaluate(() => __three.phase)
  const solve = () => page.evaluate(() => { const L = __three, w = L.G.way; w.order.forEach((a, k) => { if (k < L.G.order.length) return; L.choose(a); if (!k) { L.commit('w'); L.tick(0.4); L.undo() } for (const x of w.recs[k]) { if (L.phase !== 'play') break; L.commit(x); L.tick(0.3) } if (k < w.order.length - 1) { L.tick(3); L.doRewind(); L.tick(2) } }); return L.phase })
  const past = async () => { await page.waitForFunction(() => __three.phase === 'replay', null, { timeout: 5000 }); await page.evaluate(() => { __three.skipReplay(); if (__three.phase === 'statue') __three.uncarve() }) }
  const pick = (t) => page.evaluate((t) => { const b = [...document.querySelectorAll('#pick-list .choice')].find((q) => q.textContent.includes(t)); if (!b) throw new Error('no choice: ' + t); b.click() }, t)
  const ready = () => page.waitForFunction(() => __three.phase === 'choose' && __three.G, null, { timeout: 30000 })
  const waste = async () => { await page.evaluate(() => { const L = __three; for (const a of L.R.crew) { if (L.phase === 'choose' && !L.G.order.includes(a)) L.choose(a); if (L.phase !== 'play') break; for (let i = 0; i < 12 && L.phase === 'play'; i++) { L.commit('w'); L.tick(0.3) } L.tick(4); L.doRewind(); L.tick(2) } }) }
  return { page, shot, phase, solve, past, pick, ready, waste }
}
const parts = {
  async hours() {
    const { page, shot, phase, solve, past, pick } = await make(); await page.waitForTimeout(700); await shot('title'); await page.click('#play'); await page.waitForTimeout(500); await shot('first')
    const n = await page.evaluate(() => __three.U.HOURS.length); let won = 0
    for (let i = 0; i < n; i++) {
      if (await page.evaluate((i) => __three.R.i !== i, i)) check(false, `room ${i + 1} should be next`); const r = await solve(); if (r !== 'won') { check(false, `room ${i + 1}: ${r}`); break } won++
      if (i === 8) { await page.waitForFunction(() => __three.phase === 'statue', null, { timeout: 20000 }); await page.waitForTimeout(1800); await shot('statue'); await page.mouse.click(180, 300); await page.waitForFunction(() => __three.phase === 'after') } else await past()
      if (i === 4) { await shot('after'); await page.reload(); check(await page.evaluate(() => Object.keys(__three.save.get('solved')).length === 5), 'closing the app after a win keeps it'); await page.click('#play'); await page.waitForTimeout(200); await shot('rooms'); check(await page.locator('#hours-list button:not([disabled])').count() === 8, 'three unsolved rooms are open at a time'); await page.locator('#hours-list button:not([disabled]):not(.done)').first().click(); continue }
      if (i < n - 1) await pick('Next: ')
    }
    check(won === n, `all ${n} rooms done through the page`); await shot('end'); const dull = await page.evaluate(() => Object.entries(__three.save.get('solved')).filter(([k, q]) => !q.s).map(([k, q]) => k + ' ' + q.b)); check(!dull.length, `matching the tower earns the star ${dull}`); check((await page.textContent('#pick-title')).includes('Midnight'), 'and the last one ends it'); await pick('All the rooms'); await shot('all'); check(await phase() === 'hours', 'back to the list')
  },
  async runs() {
    const { page, shot, solve, past, pick, ready } = await make(); await page.click('#daily')
    for (let i = 0; i < 3; i++) { await ready(); if (!i) { await page.waitForTimeout(700); await shot('daily') } check(await solve() === 'won', `today, room ${i + 1}`); await past(); if (i < 2) await pick('Next room') }
    await shot('today'); await pick('Done'); check(await page.isDisabled('#daily'), 'today can be done once')
    await page.click('#endless'); let left = 0
    for (let i = 0; i < 8; i++) { await ready(); if (i === 3) { await page.evaluate(() => { __three.choose(__three.R.crew[0]); __three.commit('w'); __three.tick(0.4) }); const a = await page.evaluate(() => JSON.stringify(__three.G.view.foes)); await page.reload(); await page.click('#resume'); left = await page.evaluate((a) => JSON.stringify(__three.G.view.foes) === a && __three.R.n === 3 && __three.phase === 'play', a); await page.evaluate(() => { __three.undo(); __three.undo() }) } if (i === 6) { await page.waitForTimeout(700); await shot('endless') } const r = await solve(); if (r !== 'won') { check(false, `endless ${i + 1}: ${r}`); break } await past(); if (i < 7) await pick('Next room') }
    check(left, 'closing the app mid-loop loses nothing'); check(await page.evaluate(() => __three.save.get('far') === 8), 'eight endless rooms, a boss among them')
  },
  async lose() {
    const { page, shot, phase, solve, past, pick, ready, waste } = await make(); await page.click('#play'); await waste(); check(await phase() === 'failed', 'spending every loop asks what to change'); await shot('failed')
    await pick('Relive Edge'); check(await page.evaluate(() => __three.phase === 'play' && __three.G.cur.i === 0 && __three.G.order.length === 2), 'one self can be relived, for nothing'); await waste(); check(await phase() === 'failed', 'and it comes back to the same choice')
    await page.reload(); await page.click('#resume'); check(await phase() === 'failed', 'even after closing the app'); await pick('A hint'); check(await page.evaluate(() => __three.G.order.length === 1 && __three.phase === 'choose'), 'the tower goes first'); check(await solve() === 'won', 'and the rest can be played'); await past(); check(await page.evaluate(() => __three.save.get('solved').two.s === 0), 'without a star')
    await pick('Next: '); await waste(); await pick('Show me'); await page.evaluate(() => __three.skipReplay()); check(await page.evaluate(() => __three.phase === 'choose' && !__three.G.order.length && !__three.save.get('solved').gate), 'watching gives the room back unsolved')
    await page.evaluate(() => [...document.querySelectorAll('#bar button')].at(-1).click()); check(await phase() === 'hours', 'a room can be left'); await page.click('#hours-close'); await page.click('#endless'); await ready()
    for (let i = 0; i < 4; i++) { await waste(); if (await phase() !== 'failed') break; check(await page.evaluate(() => __three.R.lives) === 3 - i, `endless: ${3 - i} lights`); await pick('Start the minute over') }
    check(await page.isVisible('#over'), 'with no light left the run ends'); await shot('over'); await page.click('#to-title'); check(!(await page.isVisible('#resume')), 'and nothing is left to continue')
  },
  async fingers() { // a held tile previews, a dragged timeline scrubs, a tapped beat goes back, kept minutes play
    const { page, shot, solve, past, pick } = await make(); await page.click('#play'); await solve(); await past(); await pick('All the rooms'); await page.click('#hours-close'); await page.click('#kept'); await page.waitForTimeout(900); check(await page.evaluate(() => __three.phase === 'gallery'), 'finished minutes are kept to look at'); await page.click('#bar .go'); await page.waitForTimeout(600); check(await page.evaluate(() => __three.phase === 'replay'), 'and can be played again'); await page.mouse.click(180, 300); await page.waitForTimeout(100); await page.evaluate(() => [...document.querySelectorAll('#bar button')].at(-1).click())
    await page.evaluate(() => { __three.openHour(0); __three.choose('edge') }); await page.waitForTimeout(900); const px = (x, y) => page.evaluate(([x, y]) => __three.tilePx(x, y), [x, y])
    await page.mouse.click(...await px(3, 5)); await page.waitForTimeout(450); check(await page.evaluate(() => __three.G.view.selves[0].y === 5), 'tapping a tile steps onto it')
    await page.mouse.click(...await px(3, 4)); await page.waitForTimeout(450); const ln = await page.evaluate(() => __three.line); await page.mouse.move(ln.x0 + ln.cw * 1.5, ln.y0 + 8); await page.mouse.down(); await page.mouse.move(ln.x0 + ln.cw * 4.5, ln.y0 + 8, { steps: 4 }); await page.waitForTimeout(200); await shot('scrub'); await page.mouse.up(); check(await page.evaluate(() => __three.G.cur.rec.length === 2), 'dragging the timeline changes nothing'); await page.mouse.click(ln.x0 + ln.cw * 0.5, ln.y0 + 8); check(await page.evaluate(() => __three.G.cur.rec.length === 0), 'tapping a beat goes back to it')
  },
}
const one = parts[process.argv[2]], run = one ? [one] : Object.values(parts); await Promise.all(run.map((f) => f().catch((e) => check(false, e.message.split('\n')[0])))); await h.done(fails)
