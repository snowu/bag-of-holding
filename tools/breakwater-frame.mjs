// Is the whole island on screen, clear of the desk and the header, on a phone, a tablet
// and a PC? Fails if land or a landing place hides, or if the island is small for no reason.
// Also times a frame. Screenshots go to .shots/fr-*.png
import { harness } from './harness.mjs'
const h = await harness(); let bad = 0
const one = async (n, vp, night, way, o) => {
  const p = await h.open('breakwater', vp, o); await p.evaluate(() => { __bw.gfx.quality(0.12); __bw.save.set('taught', true) }); await p.click('#play'); await p.locator('#pick-list .choice').nth(way).click(); await p.click('#pick-list .choice'); await p.waitForFunction(() => __bw.mode === 'dusk')
  await p.evaluate((night) => { const b = __bw, { R, S, H } = b; const put = (id) => { let z = null; for (let x = 16; x < 104; x += 3) for (let y = 16; y < 104; y += 3) if (!H.cannot(R, S, id, x, y)) { const v = Math.hypot(x - 60, y - 60); if (!z || v < z.v) z = { v, x, y } } if (z) H.build(R, S, id, z.x, z.y) }; for (const k of ['light', 'house', 'house']) put(k); R.night = night; b.dusk() }, night)
  await p.click('#go'); await p.waitForFunction(() => __bw.F && !__bw.busy && __bw.mode === 'plan', null, { timeout: 50000 }); await p.waitForTimeout(1500)
  await p.evaluate(() => new Promise((done) => { const C = __bw.gfx.cam; let was = 0, n = 0; const t = setInterval(() => { const q = C.dist + C.cy * 100 + C.tx; n = Math.abs(q - was) < 0.05 ? n + 1 : 0; was = q; if (n > 5) { clearInterval(t); done() } }, 120) })) // until the camera has come to rest
  const r = await p.evaluate(() => { const g = __bw.gfx, t = innerWidth >= 1000 ? 10 : document.querySelector('#top').getBoundingClientRect().bottom, b = document.querySelector('#bot').getBoundingClientRect().top; let a = 1e9, z = -1e9, u = 1e9, d = -1e9; for (let y = 2; y < 118; y += 2) for (let x = 2; x < 118; x += 2) if (g.landAt(x, y) > 3.9) { const q = g.project(x, g.landAt(x, y), y); a = Math.min(a, q[0]); z = Math.max(z, q[0]); u = Math.min(u, q[1]); d = Math.max(d, q[1]) } for (const e of __bw.S.script) if (e.k === 'spawn') { const q = g.project(e.x, 4, e.y); a = Math.min(a, q[0]); z = Math.max(z, q[0]); u = Math.min(u, q[1]); d = Math.max(d, q[1]) } return { left: a, right: innerWidth - z, top: u - t, bottom: b - d, w: (z - a) / innerWidth, h: (d - u) / (b - t) } })
  const ok = r.left > -10 && r.right > -10 && r.top > -14 && r.bottom > -14 && Math.max(r.w, r.h) > 0.72; bad += !ok
  console.log((ok ? 'ok  ' : 'FAIL') + ` ${n}: ${Object.entries(r).map(([k, v]) => k + ' ' + v.toFixed(k.length > 1 ? 0 : 2)).join(', ')}`); await p.evaluate(() => __bw.gfx.quality(1)); await p.waitForTimeout(300); await p.screenshot({ path: `.shots/fr-${n}.png` }); await p.context().close() }
// `node tools/breakwater-frame.mjs pc 4` looks at four islands on a PC only
const all = { phone: ['phone', { width: 360, height: 640 }, 1, 0], tall: ['tall', { width: 412, height: 915 }, 7, 2], pc: ['pc', { width: 1366, height: 768 }, 4, 1, { hasTouch: false }] }, only = all[process.argv[2]]
if (only) for (let i = 0; i < (+process.argv[3] || 1); i++) await one(...only); else await Promise.all(Object.values(all).map((a) => one(...a)))
await h.done(bad)
