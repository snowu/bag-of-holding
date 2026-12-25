// Photographs each game for its launcher tile, with the buttons hidden.
// Needs a build first. Usage: node tools/tiles.mjs [id]
import { harness } from './harness.mjs'
import { HOURS } from '../threefold/hours.js'
const h = await harness(), only = process.argv[2]
const SCENES = {
  async breakwater(p) {
    const ready = () => p.waitForFunction(() => __bw.mode === 'plan' && !__bw.busy && __bw.F, null, { timeout: 60000 })
    await p.click('#play'); await ready(); await p.evaluate(() => { __bw.S.hand = [{ id: 'skyfall', up: false, great: true }]; __bw.S.charge = 4; __bw.select(0) }); await p.mouse.click(215, 390); await p.waitForTimeout(200); await ready()
    await p.evaluate(() => { __bw.gfx.quality(0.5); __bw.commit(); __bw.speed = 0.3; document.querySelector('#o').style.opacity = 0 }); await p.waitForTimeout(3600); await p.evaluate(() => { __bw.gfx.quality(1); __bw.speed = 0.02 }); await p.waitForTimeout(1500)
    return [0, 185, 540, 405]
  },
  async carom(p) {
    await p.evaluate(() => { const C = __carom; C.save.set('taught', true); const R = C.U.newRun(4244, 'ivory'); R.act = 2; R.floor = 5; R.shape = 'waves'; R.mates = ['coal']; R.at = { layer: 3, i: 0 }; R.charms = []; R.stage = 'map'; C.R = R; C.sit('fight'); C.B.balls.forEach((b, i) => { if (b.foe) b[['fire', 'frost', 'volt'][i % 3]] = 2 }); C.fire(-1.4, 0.9) }); await p.waitForTimeout(800); return [0, 90, 540, 405]
  },
  async threefold(p) {
    await p.evaluate((i) => { const L = __three; L.openHour(i); const w = L.G.way; L.choose(w.order[0]); for (const a of w.recs[0]) { if (L.phase !== 'play') break; L.commit(a); L.tick(0.3) } while (L.phase === 'play') { L.commit('w'); L.tick(0.3) } L.tick(3); L.doRewind(); L.tick(2); L.choose(w.order[1]); for (const a of w.recs[1].slice(0, 3)) { L.commit(a); L.tick(0.4) } }, HOURS.findIndex((q) => q.id === 'tower')); await p.waitForTimeout(1500); return [0, 90, 540, 405]
  },
  async parry(p) {
    await p.evaluate(() => { __parry.clock = 0; __parry.R = __parry.U.newRun(3, { at: 2, pedals: [], song: [{ loop: [{ c: 1 }, { c: 4 }, { c: 9 }, { c: 12 }] }] }); __parry.begin({ id: 'duo', pedals: [] }); const L = __parry; let c = 0; while (L.t < 14.35 && c < 30) { c += 0.01; L.clock = c; L.update(0.01) } }); await p.waitForTimeout(200); return [0, 30, 540, 405]
  },
}
await Promise.all(Object.entries(SCENES).filter(([id]) => !only || id === only).map(async ([id, set]) => {
  const p = await h.open(id, { width: 540, height: 800 }, { deviceScaleFactor: 2 }), [x, y, width, height] = await set(p)
  await p.addStyleTag({ content: 'body > *:not(canvas), body *:not(canvas) { visibility: hidden !important } canvas { visibility: visible !important }' }); await p.waitForTimeout(400)
  await p.screenshot({ path: `shared/tiles/${id}.jpg`, type: 'jpeg', quality: 80, clip: { x, y, width, height } }); await p.screenshot({ path: `.shots/tile-${id}.png` })
}))
await h.done()
