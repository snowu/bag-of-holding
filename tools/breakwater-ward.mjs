// The Greenhand's forest takes one blow for the building it stands around. In the rules, then on screen.
import { harness } from './harness.mjs'
import { simulate, N } from '../breakwater/sim.js'
import * as H from '../breakwater/home.js'
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++ }
const stage = `(H, R, S, N) => { const at = []; for (const id of ['light', 'house']) { let z = null; for (let x = 20; x < 100; x += 2) for (let y = 20; y < 100; y += 2) if (!H.cannot(R, S, id, x, y)) { const v = Math.hypot(x - 60, y - 60) + (at[0] ? Math.abs(Math.hypot(x - at[0].x, y - at[0].y) - 16) * 3 : 0); if (!z || v < z.v) z = { v, x, y } } H.build(R, S, id, z.x, z.y); at.push(z) } return at[1] }`
const grove = `(S, N, b, on) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (Math.hypot(x - b.x, y - b.y) < 5) S.v[y * N + x] = on ? 1 : 0 }`
for (const [way, on, want] of [['green', 1, 0], ['green', 0, 1], ['tide', 1, 1]]) {
  const { R, S } = H.newHome(77, 0, way), b = eval(stage)(H, R, S, N); H.begin(R, S, H.choices(R, S)[0]); S.script = []; eval(grove)(S, N, b, on); const id = S.builds.find((q) => q.k === 'house').id
  S.things.push({ id: 9999, foe: true, k: 'stilt', x: b.x + 1.8, y: b.y, z: S.g[Math.round(b.y) * N + Math.round(b.x + 1.8)], vz: 0, vx: 0, vy: 0, hp: 9, max: 9, ang: 0, cd: 0.4, wet: 0, burn: 0, ice: 0, st: 0 })
  const { ev } = simulate(S, []), first = ev.find((e) => (e.type === 'ward' || e.type === 'hurt') && e.id === id); ok(first && (first.type === 'hurt') === !!want, `${way}, ${on ? 'in thick forest' : 'bare ground'}: the first blow ${want ? 'lands' : 'is taken by the trees'}`)
}
const h = await harness(), p = await h.open('breakwater', { width: 360, height: 640 }, { deviceScaleFactor: 2 }); await p.evaluate(() => { __bw.save.set('taught', true); __bw.gfx.quality(0.4) }); await p.click('#play'); await p.click('#pick-list .choice >> text=Greenhand'); await p.click('#pick-list .choice'); await p.waitForFunction(() => __bw.mode === 'dusk')
await p.evaluate(([stage, grove, N]) => { const b = __bw, z = eval(stage)(b.H, b.R, b.S, N); window.Z = z; eval(grove)(b.S, N, z, 1); b.dusk() }, [stage, grove, N]); await p.click('#go'); await p.waitForFunction(() => __bw.F && !__bw.busy && __bw.mode === 'plan', null, { timeout: 40000 })
await p.evaluate(([grove, N]) => { const { S } = __bw, b = S.builds.find((q) => q.k === 'house'); eval(grove)(S, N, b, 1); S.things.push({ id: 9999, foe: true, k: 'stilt', x: b.x + 1.8, y: b.y, z: b.z, vz: 0, vx: 0, vy: 0, hp: 9, max: 9, ang: 0, cd: 2.5, wet: 0, burn: 0, ice: 0, st: 0 }); __bw.ask() }, [grove, N]); await p.waitForTimeout(300); await p.waitForFunction(() => __bw.F && !__bw.busy)
ok(await p.evaluate(() => __bw.F.ev.some((e) => e.type === 'ward')), 'the forecast shows it too'); await p.evaluate(() => { window.W8 = __bw.F.ev.find((e) => e.type === 'ward').t }); await p.click('#go'); await p.waitForFunction(() => __bw.mode === 'play' && __bw.view > W8 * 7.5 + 1, null, { polling: 30, timeout: 40000 }); await p.screenshot({ path: '.shots/bw-ward.png' }); await h.done(bad)
