// Plays Lunge with a greedy bot that trusts the hold-to-preview, and checks the preview never lies:
// every kill it promised happens, nothing it didn't promise dies, you land where it said, and you
// never take more hits than it warned. Usage: node tools/build.mjs && node tools/lunge-bot.mjs [runs]
import { createServer } from 'node:http'
import { readFileSync, existsSync, statSync } from 'node:fs'
import { join, extname } from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const site = new URL('../_site', import.meta.url).pathname
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' }
const srv = createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]).replace(/^\/carry-on/, '')
  let f = join(site, p)
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html')
  if (!existsSync(f)) { res.writeHead(404); return res.end() }
  res.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f))
}).listen(4175)

const runs = +process.argv[2] || 8
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 390, height: 780 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message + '\n' + e.stack))
await page.goto('http://localhost:4175/carry-on/lunge/')
await page.waitForTimeout(300)

const results = []
for (let run = 0; run < runs; run++) {
  const oath = ['hoplite', 'skirmisher', 'phalanx'][run % 3]
  const r = await page.evaluate(async ({ oath }) => {
    localStorage.setItem('carry-on:lunge:best', '20') // unlock every oath
    localStorage.setItem('carry-on:lunge:oath', JSON.stringify(oath))
    const L = window.__lunge
    document.querySelector('#title').hidden = true
    L.start(false)
    const lies = [], seen = { kinds: {}, types: {}, bought: 0, overWarn: 0 }
    const dist = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.q + a.r - b.q - b.r) + Math.abs(a.r - b.r)) / 2
    let turns = 0
    while (!L.G.over && turns < 900 && L.G.depth < 14) {
      L.tick(0.6)
      if (L.altar) { for (let i = 0; i < 3; i++) if (L.altar.buy(i)) seen.bought++; L.altar.leave(); continue }
      if (L.busy) continue
      const G = L.G
      for (const e of G.enemies) seen.types[e.type] = 1
      const stairs = [...G.cells.values()].find((c) => c.type === 'stairs')
      let best = null, bs = -1e9
      for (const c of G.cells.values()) {
        if (dist(c, G.player) > 6) continue
        const plan = L.planFor(c)
        const pv = L.simulate(plan)
        if (!pv) continue
        let s = pv.kills.size * 12 + [...pv.hits.values()].reduce((a, b) => a + b, 0) * 5 + pv.stuns.size * 2 - pv.eff * 40
        if (stairs) s -= dist(pv.dest, stairs) * (G.enemies.length > 2 && G.hp > 1 ? 0.6 : 3)
        if (pv.descend) s += G.enemies.length <= 1 || G.hp <= 1 ? 30 : 4
        if (plan.kind === 'leap' && !pv.kills.size && !pv.stuns.size && !pv.eff) s -= 6
        s += Math.random() * 1.5
        if (s > bs) { bs = s; best = { plan, pv } }
      }
      if (!best) break
      const { plan, pv } = best
      const dmg0 = G.stats.damage
      const promised = new Set([...pv.kills].map((e) => e.id))
      L.commit(plan)
      seen.kinds[plan.kind] = (seen.kinds[plan.kind] || 0) + 1
      const last = L.last
      const gone = new Set(last.gone)
      for (const id of promised) if (!gone.has(id)) lies.push(`promised kill ${id} missed (${plan.kind})`)
      for (const id of gone) if (!promised.has(id)) lies.push(`unpromised kill ${id} (${plan.kind})`)
      if (last.pos.q !== pv.dest.q || last.pos.r !== pv.dest.r) lies.push(`landed elsewhere (${plan.kind})`)
      const taken = L.G.stats.damage - dmg0
      if (taken > pv.eff) lies.push(`took ${taken} hits, preview warned ${pv.eff} (${plan.kind}, depth ${L.G.depth})`)
      if (taken < pv.eff) seen.overWarn++
      turns++
    }
    const G = L.G
    return { oath, depth: G.depth, kills: G.kills, turns, over: !!G.over, hp: G.hp, favor: G.stats.favorEarned, bosses: G.stats.bosses, taken: G.taken, lies: lies.slice(0, 8), nLies: lies.length, seen }
  }, { oath })
  results.push(r)
  console.log(`${r.oath.padEnd(10)} depth ${String(r.depth).padStart(2)} kills ${String(r.kills).padStart(3)} turns ${String(r.turns).padStart(3)} bosses ${r.bosses} favor ${r.favor} ${r.over ? 'died' : 'alive'} · lies ${r.nLies} overwarn ${r.seen.overWarn} · ${Object.keys(r.seen.types).join(',')}`)
  if (r.nLies) console.log('  ' + r.lies.join('\n  '))
}
const lies = results.reduce((a, r) => a + r.nLies, 0)
console.log(`\n${errors.length} page errors, ${lies} preview lies, mean depth ${(results.reduce((a, r) => a + r.depth, 0) / results.length).toFixed(1)}`)
if (errors.length) console.log(errors.slice(0, 5).join('\n---\n'))
await browser.close(); srv.close()
process.exit(errors.length || lies ? 1 : 0)
