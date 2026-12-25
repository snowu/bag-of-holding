// Opens the launcher once, cuts the network, then opens every game.
import { harness } from './harness.mjs'
import { GAMES } from './games.mjs'
const h = await harness()
const p = await h.open('.', { width: 390, height: 960 }, { serviceWorkers: 'allow' })
await p.waitForSelector('#status.ok', { timeout: 20000 })
await p.screenshot({ path: '.shots/launcher.png' })
await p.context().setOffline(true)
let bad = 0
for (const g of GAMES) {
  await p.goto(h.base + g.id + '/')
  await p.waitForTimeout(400)
  const ok = (await p.title()) === g.name && (await p.isVisible('#play'))
  console.log(ok ? 'ok  ' : 'FAIL', 'offline', g.id)
  if (!ok) bad++
}
await p.goto(h.base + 'lunge/'); await p.waitForTimeout(300)
const home = p.url() === h.base && (await p.locator('a[href*="breakwater"]').count()) > 0; console.log(home ? 'ok   a retired game opens the launcher' : 'FAIL retired game: ' + p.url()); if (!home) bad++
await p.goto(h.base + 'threefold/')
await p.click('#endless')
await p.waitForFunction(() => window.__three.phase === 'choose' && window.__three.G.way, { timeout: 8000 })
console.log('ok   threefold builds rooms offline')
await h.done(bad)
