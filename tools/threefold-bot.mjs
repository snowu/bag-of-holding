// Climbs the tower by feeding each room the solver's own answer through the real
// UI, so a win proves the game and the rules agree. Also checks undo and failing.
import { harness } from './harness.mjs'
const h = await harness(); let fails = 0
const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) fails++ }
const page = await h.open('threefold')
await page.screenshot({ path: '.shots/three-title.png' })
await page.click('#play'); await page.click('#help-close')
const click = (sel) => page.evaluate((s) => document.querySelector(s)?.click(), sel)
const pars = []; let shots = 0
for (let guard = 0; guard < 400; guard++) {
  const st = await page.evaluate(() => ({ phase: __three.phase, pick: !document.querySelector('#pick').hidden, n: document.querySelectorAll('#pick-list .choice').length, over: !document.querySelector('#over').hidden, floor: __three.R.floor }))
  if (st.over) break
  if (st.pick) { if (st.n) { if (st.floor === 3) await page.screenshot({ path: `.shots/three-pick.png` }); await click('#pick-list .choice') } else await page.waitForTimeout(80); continue }
  if (st.phase === 'choose') {
    const r = await page.evaluate(() => {
      const L = __three, w = L.G.way; if (!w) return null
      w.order.forEach((a, k) => { L.choose(a); if (k === 0) { L.commit('w'); L.tick(0.4); L.undo() } for (const x of w.recs[k]) { if (L.phase !== 'play') break; L.commit(x); L.tick(0.3) } if (k < w.order.length - 1) { L.tick(3); L.doRewind(); L.tick(2) } })
      return { par: w.selves, phase: L.phase, floor: L.R.floor }
    })
    check(r && r.phase === 'won', `landing ${r?.floor + 1}: solved with ${r?.par}`); if (!r || r.phase !== 'won') break
    pars.push(r.par); if ((r.floor === 4 || r.floor === 8 || r.floor === 5) && shots++ < 3) await page.screenshot({ path: `.shots/three-${r.floor}.png` })
    await page.waitForTimeout(950)
  } else await page.waitForTimeout(60)
}
check((await page.textContent('#over-title')).includes('Midnight'), `tower climbed, selves per room ${pars.join('')}`)
// waste every loop: a candle must go out, and the tower's way can be watched
await page.click('#again'); await page.waitForFunction(() => __three.phase === 'choose')
await page.evaluate(() => { const L = __three; for (const a of L.R.roster) { L.choose(a); for (let i = 0; i < 9 && L.phase === 'play'; i++) { L.commit('m2'); L.tick(0.3) } L.tick(2); if (L.phase === 'ended') { L.doRewind(); L.tick(2) } } })
check(await page.evaluate(() => __three.R.candles) === 2, 'three wasted loops cost one candle')
await page.evaluate(() => { document.querySelectorAll('#pick-list .choice')[1].click(); __three.tick(9) }); await page.waitForTimeout(1500)
check(await page.evaluate(() => __three.phase === 'choose' || __three.phase === 'doors'), 'watching the answer leads to a new room')
await h.done(fails)
