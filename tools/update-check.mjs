// A phone holding an old launcher, on a connection so slow the update takes over
// 15 seconds: the new game list must still appear by itself.
import { createServer } from 'node:http'
import { readFileSync, existsSync, statSync } from 'node:fs'
import { join, extname } from 'node:path'
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')
const site = new URL('../_site', import.meta.url).pathname, types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' }
let old = true
const srv = createServer(async (q, r) => {
  let p = q.url.split('?')[0].replace(/^\/bag-of-holding/, ''), f = join(site, p); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html')
  if (!existsSync(f)) { r.writeHead(404); return r.end() }
  let b = readFileSync(f); if (old && p === '/games.js') b = b.toString().replace(/"id": ?"breakwater"/, '"id":"old-one"').replace(/id: ?'breakwater'/, "id: 'old-one'"); if (old && p === '/sw.js') b = b.toString().replace(/const VERSION = '\w+'/, "const VERSION = 'old'")
  if (!old && p === '/games.js') await new Promise((d) => setTimeout(d, 17000))
  r.writeHead(200, { 'content-type': types[extname(f)] || '' }); r.end(b)
}).listen(0); await new Promise((d) => srv.once('listening', d))
const b = await chromium.launch(), p = await (await b.newContext()).newPage(), url = `http://localhost:${srv.address().port}/bag-of-holding/`
const has = () => p.evaluate(() => !!document.querySelector('a[href*="breakwater"]')).catch(() => false)
await p.goto(url); await p.waitForFunction(() => /✓/.test(document.querySelector('#status').textContent)); const before = await has()
old = false; await p.goto(url); const first = await has(); let t = Date.now(), ok = false; while (Date.now() - t < 32000 && !(ok = await has())) await p.waitForTimeout(500)
const pass = !before && !first && ok; console.log(`${pass ? 'ok  ' : 'FAIL'} old launcher updates itself after a slow download (${((Date.now() - t) / 1000).toFixed(0)}s)`); await b.close(); srv.close(); process.exit(pass ? 0 : 1)
