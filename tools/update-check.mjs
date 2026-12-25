// A phone holding an old launcher, on a connection so slow the update takes over
// 15 seconds: the new game list must still appear by itself. Then the update prompt in each game.
import { createServer } from 'node:http'
import { readFileSync, existsSync, statSync } from 'node:fs'
import { join, extname } from 'node:path'
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')
const site = new URL('../_site', import.meta.url).pathname, types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' }
let old = true, stamp = ''
const srv = createServer(async (q, r) => {
  let p = q.url.split('?')[0].replace(/^\/bag-of-holding/, ''), f = join(site, p); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html')
  if (!existsSync(f)) { r.writeHead(404); return r.end() }
  let b = readFileSync(f); if (old && p === '/games.js') b = b.toString().replace(/"id": ?"breakwater"/, '"id":"old-one"').replace(/id: ?'breakwater'/, "id: 'old-one'"); if (old && p === '/sw.js') b = b.toString().replace(/const VERSION = '\w+'/, "const VERSION = 'old'")
  if (stamp && p === '/sw.js') b = b.toString().replace(/const VERSION = '\w+'/, `const VERSION = '${stamp}'`)
  if (!stamp && !old && p === '/games.js') await new Promise((d) => setTimeout(d, 17000))
  r.writeHead(200, { 'content-type': types[extname(f)] || '' }); r.end(b)
}).listen(0); await new Promise((d) => srv.once('listening', d))
const b = await chromium.launch(), p = await (await b.newContext()).newPage(), url = `http://localhost:${srv.address().port}/bag-of-holding/`
const has = () => p.evaluate(() => !!document.querySelector('a[href*="breakwater"]')).catch(() => false)
await p.goto(url); await p.waitForFunction(() => /✓/.test(document.querySelector('#status').textContent)); const before = await has()
old = false; await p.goto(url); const first = await has(); let t = Date.now(), ok = false; while (Date.now() - t < 32000 && !(ok = await has())) await p.waitForTimeout(500)
const pass = !before && !first && ok; console.log(`${pass ? 'ok  ' : 'FAIL'} old launcher updates itself after a slow download (${((Date.now() - t) / 1000).toFixed(0)}s)`)
// An installed game brought back from the background, days later: it must notice, wait for a
// safe moment, ask, and only then reload.
let bad = pass ? 0 : 1; const say = (v, s) => { console.log((v ? 'ok   ' : 'FAIL ') + s); bad += !v }
for (const [game, vp] of [['breakwater', { width: 360, height: 640 }], ['carom', { width: 360, height: 640 }], ['threefold', { width: 360, height: 640 }], ['breakwater', { width: 1366, height: 768 }]]) {
  stamp = 'one'; const q = await (await b.newContext({ viewport: vp })).newPage(); await q.addInitScript(() => { let hid = false; const real = Date.now; window.__skew = 0; Date.now = () => real() + window.__skew; Object.defineProperty(document, 'hidden', { get: () => hid }); window.__away = (h) => { hid = h; if (!h) window.__skew += 2 * 864e5; document.dispatchEvent(new Event('visibilitychange')) } })
  await q.goto(url + game + '/'); await q.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 20000 }); await q.waitForTimeout(600); await q.mouse.click(4, vp.height - 4); await q.evaluate(() => { window.__same = 1; __away(true) }); stamp = 'two'
  const early = await q.locator('.fresh').count(); await q.evaluate(() => __away(false)); const seen = await q.waitForSelector('.fresh', { timeout: 15000 }).then(() => 1, () => 0), box = seen && await q.evaluate(() => { const r = document.querySelector('.fresh').getBoundingClientRect(), y = document.querySelector('.fresh [data-yes]').getBoundingClientRect(), t = document.elementFromPoint(y.x + y.width / 2, y.y + y.height / 2); return r.left >= 0 && r.right <= innerWidth && y.height >= 40 && !!t?.closest('[data-yes]') })
  say(!early && seen && box, `${game} ${vp.width}: asks after coming back from the background`); await q.screenshot({ path: `.shots/fresh-${game}-${vp.width}.png` }); if (!seen) continue
  await q.click('.fresh [data-no]'); await q.waitForTimeout(900); const gone = !(await q.locator('.fresh').count()) && await q.evaluate(() => window.__same); await q.evaluate(() => { __away(true); __away(false) }); await q.waitForSelector('.fresh', { timeout: 5000 }); await q.click('.fresh [data-yes]'); await q.waitForFunction(() => !window.__same && document.readyState === 'complete'); const v = await q.evaluate(() => caches.keys()); say(gone && v.length === 1 && /two/.test(v[0]), `${game} ${vp.width}: "not now" is respected, "Update" loads the new version`); await q.context().close()
}
await b.close(); srv.close(); process.exit(bad ? 1 : 0)
