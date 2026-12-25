// Pictures of Threefold for a person to judge: every hour as it is first seen, with
// the first self already in it. Usage: node tools/threefold-look.mjs [id,...]
import { harness } from './harness.mjs'
import { HOURS } from '../threefold/hours.js'
const h = await harness(), ids = process.argv[2]?.split(',') || HOURS.map((q) => q.id), W = 3
await Promise.all(Array.from({ length: W }, async (_, k) => {
  const p = await h.open('threefold', { width: 360, height: 640 }); await p.evaluate(() => __three.gfx.quality(0.6))
  for (const id of ids.filter((_, i) => i % W === k)) {
    await p.evaluate((i) => { const L = __three; L.openHour(i); const w = L.G.way; L.choose(w.order[0]); for (const a of w.recs[0]) { if (L.phase !== 'play') break; L.commit(a); L.tick(0.3) } while (L.phase === 'play') { L.commit('w'); L.tick(0.3) } L.tick(3); L.doRewind(); L.tick(2); L.choose(w.order[1]); L.commit(w.recs[1][0]); L.tick(0.4) }, HOURS.findIndex((q) => q.id === id))
    await p.waitForTimeout(700); await p.screenshot({ path: `.shots/hr-${id}.png` })
  }
}))
await h.done()
