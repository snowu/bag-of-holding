// Does the game say what caused what? Plays gestures, and checks the words against the two futures.
import { harness } from './harness.mjs'
const h = await harness(); let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++ }
await Promise.all([[{ width: 360, height: 640 }, {}, 'phone'], [{ width: 1366, height: 768 }, { hasTouch: false }, 'pc']].map(async ([vp, o, tag]) => {
  const p = await h.open('breakwater', vp, o); await p.evaluate(() => { localStorage.setItem('carry-on:breakwater', JSON.stringify({ taught: true, landed: 1 })) }); await p.reload(); await p.waitForFunction(() => window.__bw)
  await p.evaluate(() => __bw.school()); await p.waitForFunction(() => __bw.F && !__bw.busy); await p.waitForTimeout(300)
  const f0 = await p.evaluate(() => { const f = __bw.F.fate, o = Object.values(f).find((q) => q.home); return { why: o?.why, n: Object.keys(f).length } }); ok(f0.why, `${tag}: the forecast knows why the roof is hit (${f0.why})`)
  const foe = await p.evaluate(() => { const b = __bw, u = b.F.out[Math.round(b.view)].u[0]; return { x: u[2], y: u[3], id: u[0] } })
  await p.evaluate((f) => { const b = __bw; b.select(b.S.hand.findIndex((c) => c.id === 'frost')); b.play([[f.x, f.y]]) }, foe); await p.waitForFunction(() => __bw.F && !__bw.busy)
  await p.evaluate((f) => { const b = __bw; b.select(b.S.hand.findIndex((c) => c.id === 'spark')); b.play([[f.x, f.y]]) }, foe); await p.waitForFunction(() => __bw.F && __bw.F.n === 2 && !__bw.busy); await p.waitForTimeout(2600)
  const r = await p.evaluate((f) => { const w = __bw.because; return { text: w?.text.replace(/<[^>]*>/g, ''), at: w?.at.length, fate: __bw.F.fate[f.id], tip: document.querySelector('#tip').textContent } }, foe); console.log('     ' + r.text + ' | ' + r.tip)
  ok(r.fate?.dies && /kills 1|hurts 1/.test(r.text) && r.at >= 1, `${tag}: the last gesture is credited with what it did`); await p.screenshot({ path: `.shots/why-${tag}.png` })
  // a real, crowded night: aim at whoever is nearest home, and read every verdict
  const q = await h.open('breakwater', vp, o), ready = () => q.waitForFunction(() => __bw.mode === 'plan' && __bw.F && !__bw.busy, null, { timeout: 20000 }); await q.evaluate(() => { __bw.gfx.quality(0.12) }); await q.evaluate(() => __bw.save.set('taught', true)); await q.click('#play'); await q.click('#pick-list .choice'); await q.waitForTimeout(150); await q.click('#pick-list .choice'); await q.waitForFunction(() => __bw.mode === 'dusk')
  await q.evaluate(() => { const b = __bw, { R, S, H } = b, put = (id) => { let z = null; for (let x = 16; x < 104; x += 3) for (let y = 16; y < 104; y += 3) if (!H.cannot(R, S, id, x, y)) { const v = Math.hypot(x - 60, y - 60); if (!z || v < z.v) z = { v, x, y } } if (z) H.build(R, S, id, z.x, z.y) }; for (const k of ['light', 'house', 'house', 'house']) put(k); R.night = 4; b.dusk() })
  await q.click('#go'); await ready(); const said = []
  for (let turn = 0; turn < 3; turn++) {
    for (let k = 0; k < 3; k++) { const had = await q.evaluate((k) => { const b = __bw, i = b.S.hand.findIndex((c, j) => !c.used && !c.touch && !c.great); if (i < 0 || !b.S.things.length) return 0; const H = b.S.builds, t = [...b.S.things].sort((p, q) => Math.min(...H.map((h) => Math.hypot(h.x - p.x, h.y - p.y))) - Math.min(...H.map((h) => Math.hypot(h.x - q.x, h.y - q.y))))[k % b.S.things.length]; b.S.energy = 9; b.select(i); const d = Math.atan2(t.y - 60, t.x - 60); b.play([[t.x - Math.cos(d) * 6, t.y - Math.sin(d) * 6], [t.x, t.y], [t.x + Math.cos(d) * 5, t.y + Math.sin(d) * 5]]); return b.plays.length }, k); if (!had) break; await ready(); said.push(await q.evaluate(() => { const b = __bw, l = b.F.ev.filter((e) => e.type === 'death' && e.why !== 'spent').length; return { t: b.because?.text.replace(/<[^>]*>/g, ''), at: b.because?.at.length, tip: document.querySelector('#tip').textContent, l, d: Object.values(b.F.fate).filter((o) => o.dies && !o.home).length } })) }
    if (turn === 1) { await q.evaluate(() => { __bw.gfx.quality(1) }); await q.waitForTimeout(1700); await q.screenshot({ path: `.shots/why-night-${tag}.png` }); await q.evaluate(() => { __bw.gfx.quality(0.12) }) }
    await q.evaluate(() => { __bw.commit(); __bw.view = 1e9 }); await q.waitForFunction((n) => __bw.mode !== 'play', null, { timeout: 20000 }); if (await q.evaluate(() => __bw.mode !== 'plan')) break; await ready(); said.push({ recap: await q.evaluate(() => document.querySelector('#tip').textContent) })
  }
  for (const z of said) console.log('     ' + (z.recap || z.t + '  || ' + z.tip)); const v = said.filter((z) => z.t); ok(v.length >= 3 && v.every((z) => z.t && !/undefined|null/.test(z.tip) && z.l === z.d), `${tag}: ${v.length} verdicts on a real night, and every death counted once`)
}))
await h.done(bad)
