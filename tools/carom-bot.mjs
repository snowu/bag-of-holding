// Plays whole Carom runs. "sharp" picks the best of many simulated shots, "decent"
// does the same with human aim error, "wild" just flings. Flinging must not win.
import { harness } from './harness.mjs'
const h = await harness(), n = +process.argv[2] || 4
const page = await h.open('carom')
let fails = 0
for (const [style, tries, err] of [['sharp', 70, 0], ['decent', 30, 0.035], ['wild', 1, 0]]) {
  const out = []
  for (let i = 0; i < n; i++) out.push(await page.evaluate(({ tries, err }) => {
    const L = window.__carom; L.hideAll(); L.newRun(false)
    let shots = 0, guard = 0
    while (guard++ < 40000) {
      const over = document.querySelector('#over'); if (!over.hidden) break
      const map = document.querySelector('#map'), rew = document.querySelector('#reward'), shop = document.querySelector('#shop'), rest = document.querySelector('#rest')
      if (!map.hidden) { const o = [...document.querySelectorAll('#map-host .node.open')]; o[Math.floor(Math.random() * o.length)].onclick(); continue }
      if (!rew.hidden) { rew.querySelector('.choice').click(); if (!L.B && map.hidden && over.hidden) throw Error('stuck after reward'); if (!map.hidden) rew.hidden = true; continue }
      if (!shop.hidden) { const b = shop.querySelector('.choice:not(:disabled)'); if (b) b.click(); else document.querySelector('#shop-leave').click(); continue }
      if (!rest.hidden) { rest.querySelector('.choice').click(); continue }
      const B = L.B; if (!B) throw Error('nowhere')
      if (B.phase === 'aim' && !B.over) {
        let best = null, bs = -1e9
        for (let k = 0; k < tries; k++) {
          const a = Math.random() * 6.283, p = 0.45 + Math.random() * 0.55
          if (tries === 1) { best = { a, p }; break }
          const r = L.simShot(a, p), s = r.dmg + r.kills * 4 - r.took * 3 - r.left.filter((e) => Math.hypot(e.x - r.x, e.y - r.y) < e.reach).length * 1.5
          if (s > bs) { bs = s; best = { a, p } }
        }
        L.shoot(best.a + (Math.random() + Math.random() - 1) * err * 2, best.p); shots++
      }
      L.tick(0.25)
    }
    const G = L.G
    return { floor: G.floor, act: G.act + 1, won: /beat the House/.test(document.querySelector('#over-title').textContent), shots, best: G.stats.best, relics: G.relics.length }
  }, { tries, err }))
  const wins = out.filter((r) => r.won).length
  console.log(`${style.padEnd(7)} wins ${wins}/${n} · floors ${out.map((r) => r.floor).join(' ')} · shots ${out.map((r) => r.shots).join(' ')} · best shot ${Math.max(...out.map((r) => r.best))}`)
  if (style === 'wild' && wins) fails++
}
// a look at it
await page.evaluate(() => { const L = window.__carom; L.hideAll(); L.newRun(false); L.G.act = +(new URLSearchParams(location.search).get('act') || 0); L.G.relics = ['hot', 'keg', 'static']; L.hideAll(); L.setup('elite') })
await page.waitForTimeout(700)
await page.mouse.move(200, 560); await page.mouse.down(); await page.mouse.move(150, 680, { steps: 4 }); await page.waitForTimeout(150)
await page.screenshot({ path: '.shots/carom-aim.png' }); await page.mouse.up(); await page.waitForTimeout(350); await page.screenshot({ path: '.shots/carom-roll.png' })
await page.evaluate(() => { const L = window.__carom; L.G.act = 1; L.setup('boss'); L.tick(1) }); await page.waitForTimeout(200); await page.screenshot({ path: '.shots/carom-boss.png' })
await page.evaluate(() => { window.__carom.newRun(false) }); await page.waitForTimeout(100); await page.screenshot({ path: '.shots/carom-map.png' })
await page.reload(); await page.waitForTimeout(400); await page.screenshot({ path: '.shots/carom-title.png' })
await h.done(fails)
