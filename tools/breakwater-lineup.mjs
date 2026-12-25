// Every creature side by side, close up and at the size they are in play.
// Usage: breakwater-lineup.mjs [name]  → .shots/line-<name>.png and .shots/line-<name>-phone.png (after a build)
import { harness } from './harness.mjs'
const h = await harness(), n = process.argv[2] || 'now', p = await h.open('breakwater', { width: 1400, height: 700 }, { hasTouch: false })
await p.click('#toy'); await p.waitForFunction(() => __bw.F && !__bw.busy); await p.evaluate(() => { for (const e of document.querySelectorAll('#hud, .home, .mute, #o')) e.style.visibility = 'hidden'; const g = __bw.gfx, d = g.draw, K = ['wader', 'skitter', 'stilt', 'shell', 'ember', 'delver', 'mason', 'eel', 'bell', 'crab'], own = !!g.models?.skitter; const near = true
  g.draw = (o) => { return d({ ...o, fore: 0, night: 0, flash: 0, parts: [], beams: [], ents: K.map((k, i) => ({ k: k === 'skitter' && !own ? 'wader' : k, x: 60 + ((i % 5) - 2) * (near ? 11 : 9), y: 60 + (i > 4 ? 9 : -9), h: 18, ang: 0.45, w: performance.now() / 900 + i, go: k === 'bell' ? 0.1 : 0.9, hit: 0, s: k === 'crab' ? 1.1 : k === 'skitter' ? own ? 1.5 : 1.1 : k === 'stilt' || k === 'bell' ? 1.5 : 1.9, tint: [0.95, 0.72, 0.85], mix: k === 'skitter' && !own ? 0.7 : 0 })) }) } })
const cam = (c) => p.evaluate((c) => Object.assign(__bw.gfx.cam, c), c)
await p.evaluate(() => { __bw.gfx.quality(1) }); await cam({ yaw: 0, pitch: 0.62, dist: 98, tx: 0, tz: 0, ty: 25 }); await p.waitForTimeout(1500); await p.screenshot({ path: `.shots/line-${n}.png` })
// and in play: a phone, a night, a few of each
const f = await h.open('breakwater', { width: 360, height: 640 }, { deviceScaleFactor: 2 }); await f.click('#toy'); await f.waitForFunction(() => __bw.F && !__bw.busy)
await f.evaluate(() => { const g = __bw.gfx, d = g.draw, K = ['wader', 'skitter', 'stilt', 'shell', 'ember', 'delver', 'mason', 'eel', 'crab'], own = !!g.models?.skitter; g.quality(1); g.draw = (o) => d({ ...o, fore: 0, ents: [...o.ents, ...K.map((k, i) => { const x = 44 + (i % 3) * 16, y = 44 + ((i / 3) | 0) * 16; return { k: k === 'skitter' && !own ? 'wader' : k, x, y, h: g.landAt(x, y), ang: i * 0.7 + 0.2, w: performance.now() / 900 + i, go: 0.9, hit: 0, s: k === 'crab' ? 1.4 : !own ? k === 'skitter' ? 1.1 : 2 : k === 'skitter' ? 1.8 : k === 'stilt' ? 1.9 : 2.4 } })] }) })
await f.waitForTimeout(1500); await f.screenshot({ path: `.shots/line-${n}-phone.png` })
await h.done()
