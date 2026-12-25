// Serves _site/ and plays every game for a few seconds with random taps,
// failing on any page error. Usage: node tools/build.mjs && node tools/smoke.mjs [id] [--shots]
import { createServer } from 'node:http'
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'
import { join, extname } from 'node:path'
import { createRequire } from 'node:module'
import { GAMES } from './games.mjs'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const site = new URL('../_site', import.meta.url).pathname
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.json': 'application/json' }
const server = createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]).replace(/^\/bag-of-holding/, '')
  let f = join(site, p)
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html')
  if (!existsSync(f)) { res.writeHead(404); return res.end() }
  res.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream' })
  res.end(readFileSync(f))
}).listen(0)

const only = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const shots = process.argv.includes('--shots')
const shotDir = '/tmp/claude-0/s/478532320676/scratchpad/shots'
if (shots) mkdirSync(shotDir, { recursive: true })
const browser = await chromium.launch()
let failed = 0
await Promise.all(GAMES.filter((g) => !only.length || only.includes(g.id)).map(async (g) => { // all at once
  const ctx = await browser.newContext({ viewport: g.orientation === 'landscape' ? { width: 800, height: 380 } : { width: 390, height: 780 }, hasTouch: true })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message + '\n' + e.stack))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  await page.goto(`http://localhost:${server.address().port}/bag-of-holding/${g.id}/`)
  await page.waitForTimeout(400)
  const play = await page.$('#play')
  if (play) await play.click()
  await page.waitForTimeout(300)
  const vp = page.viewportSize()
  for (let i = 0, end = Date.now() + 40000; i < 120 && Date.now() < end; i++) { // 3D is slow without a GPU
    // click any visible choice/button in an overlay, else tap the canvas
    const btn = (await page.$$('.overlay:not([hidden]) button:not([hidden]):not(:disabled):not(#to-title):not(#install), #acts button, #bar:not([hidden]) button:not(:disabled)')).sort(() => Math.random() - 0.5)[0]
    if (btn && Math.random() < 0.8) { await btn.click({ timeout: 400 }).catch(() => {}) }
    else {
      const x = Math.random() * vp.width, y = 80 + Math.random() * (vp.height - 160)
      await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(30 + Math.random() * 120)
      await page.mouse.move(x + (Math.random() - 0.5) * 120, y + (Math.random() - 0.5) * 120); await page.mouse.up()
    }
    await page.waitForTimeout(60)
    if (shots && i === 40) await page.screenshot({ path: `${shotDir}/${g.id}.png` })
  }
  console.log(`${g.id}: ${errors.length ? 'FAIL' : 'ok'}`)
  if (errors.length) { failed++; console.log(errors.slice(0, 5).join('\n---\n')) }
  await ctx.close()
}))
await browser.close(); server.close()
process.exit(failed ? 1 : 0)
