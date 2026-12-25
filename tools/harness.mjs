// Shared by the bots: serves _site under /bag-of-holding/ and opens pages that fail loudly.
import { createServer } from 'node:http'
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs'
import { join, extname } from 'node:path'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const site = new URL('../_site', import.meta.url).pathname
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.json': 'application/json' }
export const shotDir = process.env.SHOTS || join(site, '..', '.shots')
export async function harness() {
  const srv = createServer((q, r) => { let f = join(site, decodeURIComponent(q.url.split('?')[0]).replace(/^\/bag-of-holding/, '')); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html'); if (!existsSync(f)) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': types[extname(f)] || '' }); r.end(readFileSync(f)) }).listen(0)
  await new Promise((r) => srv.once('listening', r))
  const base = `http://localhost:${srv.address().port}/bag-of-holding/`
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] })
  const errors = []
  mkdirSync(shotDir, { recursive: true })
  return {
    base, browser, errors,
    async open(id, vp = { width: 390, height: 800 }, opts = {}) {
      const ctx = await browser.newContext({ viewport: vp, hasTouch: true, serviceWorkers: 'block', ...opts })
      const page = await ctx.newPage()
      page.on('pageerror', (e) => errors.push(`${id}: ${e.stack}`))
      page.on('console', (m) => { if (m.type() === 'error') errors.push(`${id}: ${m.text()}`) })
      await page.goto(base + id + '/'); await page.waitForTimeout(300)
      return page
    },
    async done(fails = 0) { await browser.close(); srv.close(); if (errors.length) console.log('PAGE ERRORS\n' + errors.slice(0, 6).join('\n---\n')); process.exit(fails || errors.length ? 1 : 0) },
  }
}
