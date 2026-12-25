// Parry in a real browser. lesson: the first duel by touch against the live audio
// clock, paused once. night: nine duels through the menus on a hand-turned clock,
// with a reload. looks: every foe mid-song.  node tools/parry-ui.mjs [lesson|night|looks]
import { harness } from './harness.mjs'
import { FOES } from '../parry/duel.js'
const h = await harness(); let fails = 0; const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) fails++ }
const part = process.argv[2] || 'all', is = (p) => part === 'all' || part === p
const player = () => { // sees what is on the lane and answers it exactly
  window.__due = (d, t, S) => { S.seen ||= new Set(); S.q ||= []; const N = 8
    for (const b of d.bars) for (const n of b.blows) if (!S.seen.has(n) && n.t < t + 0.3) { S.seen.add(n); if (n.hollow) continue; S.q.push({ t: n.t, s: n.side }); if (n.len) S.q.push({ t: n.t1, s: n.side, up: 1 }) }
    for (const b of d.bars) if (!b.count) for (let k = 0; k < N; k++) { const T = d.time(b, k), id = b.i * 100 + k; if (T - t > 0.17 || T < t || S.seen.has(id)) continue; S.seen.add(id); let room = Math.floor(d.breath / 3)
      for (const s of [0, 1]) { const c = k * 2 + s; if (b.blows.some((q) => q.side === s && q.k <= k && k <= q.k + (q.len || 0))) continue; if (d.notes.has(c)) S.q.push({ t: T, s }); else if (!b.solo && room && !b.guard.has(c) && d.notes.size < d.cap && d.stage > 0) { room--; S.q.push({ t: T, s }) } } }
    const now = S.q.filter((p) => t >= p.t); S.q = S.q.filter((p) => t < p.t); return now }
  window.__fast = (stop) => { const L = __parry; let c = L.clock, S = {}; const d0 = L.D; for (let i = 0; i < 40000 && L.D === d0; i++) { c += 0.01; L.clock = c; L.update(0.01); const d = L.D; if (!d) break; if (d.over) continue; if (stop && L.t > stop && d.notes.size > 3 && d.bar.blows.length > 1) break; for (const p of __due(d, L.t, S)) L.tapped(p.s, p.up); if (d.meter >= 24 && !stop) d.solo() } return d0.over }
}
const page = await h.open('parry', { width: 360, height: 640 }), shot = (n) => page.screenshot({ path: `.shots/parry-${n}.png` }); await page.waitForTimeout(200); await page.evaluate(player)
if (is('lesson')) {
  await shot('title'); const client = await page.context().newCDPSession(page); await page.click('#play'); await page.waitForFunction(() => __parry.D)
  await page.evaluate(() => { // real pointer events, on the live clock
    const S = {}, cv = document.querySelector('#c'), send = (s, up) => cv.dispatchEvent(new PointerEvent(up ? 'pointerup' : 'pointerdown', { bubbles: true, pointerId: 10 + s, clientX: s ? 280 : 80, clientY: 560 }))
    window.__stages = new Set(); const tick = () => { const L = __parry, d = L.D; if (d && !d.over && document.querySelector('#pause').hidden) { __stages.add(d.stage); for (const p of __due(d, L.t, S)) { send(p.s, p.up); if (!p.up && !p.hold) setTimeout(() => { if (!d.bars.some((b) => b.blows.some((n) => n.res === 'held' && n.side === p.s))) send(p.s, true) }, 60) } if (d.meter >= 24 && d.stage === 9) { const [x, y] = L.soloAt(); cv.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 5, clientX: x, clientY: y })) } } setTimeout(tick, 3) }; tick() })
  const seen = {}; let paused = false, solo = false
  for (const end = Date.now() + 75000; Date.now() < end;) { const s = await page.evaluate(() => ({ D: !!__parry.D, st: __parry.D?.stage, i: __parry.D?.bar.i, solo: __parry.D?.soloing, n: __parry.D?.notes.size, over: __parry.D?.over })); if (!s.D) break
    if (!seen[s.st] && s.i > (seen.last ?? -1)) { seen[s.st] = 1; seen.last = s.i; await shot('stage' + s.st) } if (s.solo && !solo && !s.over) { solo = true; await page.waitForTimeout(500); await shot('solo') }
    if (s.st === 2 && !paused) { paused = true; await page.click('#hold'); await page.waitForTimeout(500); await shot('pause'); await page.click('#unpause') } await page.waitForTimeout(120) }
  const r = await page.evaluate(() => ({ title: document.querySelector('#pick-title').textContent, text: document.querySelector('#pick-text').textContent, stages: [...__stages].join(), calib: __parry.calib, at: __parry.R?.at })); await shot('won')
  check(r.at === 1 && r.stages === '0,1,2,3,9' && paused, `the lesson, by touch on the live clock, paused once: ${r.title}, ${r.text}, stages ${r.stages}, solo ${solo}, correction ${(r.calib * 1000).toFixed(0)}ms`)
}
if (is('night')) {
  await page.evaluate(() => { __parry.save.del('run'); __parry.save.set('taught', true); __parry.title(); __parry.clock = 0 }); await page.click('#play'); await shot('tonight'); await page.click('#pick-list .choice'); let reloaded = false, duels = 0, shown = {}
  for (let i = 0; i < 80; i++) {
    const s = await page.evaluate(() => ({ D: !!__parry.D, done: __parry.R?.done, at: __parry.R?.at, st: __parry.R?.stage, title: document.querySelector('#pick-title').textContent })); if (s.done) break
    if (s.D) { const o = await page.evaluate(() => __fast()); duels++; if (o !== 'won') { check(false, `the flawless player ${o} duel ${s.at + 1}`); break } continue }
    if (s.at === 4 && !reloaded) { reloaded = true; await page.reload(); await page.waitForTimeout(300); await page.evaluate(player); await page.evaluate(() => { __parry.clock = 0 }); await page.click('#resume'); check(await page.evaluate(() => __parry.R.at === 4 && __parry.R.pedals.length > 0 && __parry.R.hook.length >= 3), 'the night survives a reload, loop and all'); continue }
    const k = s.st + (s.at % 3 === 2 ? 'boss' : ''); if (!shown[k]) { shown[k] = 1; await page.waitForTimeout(120); await shot('at-' + k) } const b = await page.$$('#pick-list .choice'); if (!b.length) { check(false, 'stuck'); break } await b[i % b.length].click({ position: { x: 20, y: 14 } }); await page.waitForTimeout(20)
  }
  const end = await page.evaluate(() => ({ done: __parry.R?.done, n: __parry.R?.song.length, p: __parry.R?.pedals.length, late: __parry.save.get('late', 0) })); await shot('ending'); check(end.done && end.late === 1 && end.n === 9, `a whole night by the menus: ${duels} duels, ${end.p} pedals`)
  await page.evaluate(() => { __parry.clock = null }); await page.click('#pick-list .choice'); await page.waitForTimeout(2500); await shot('song'); check(await page.evaluate(() => !!__parry.song), 'the night plays back as a song'); await page.mouse.click(180, 560); await page.waitForTimeout(100); check(await page.isVisible('#pick'), 'and stops on a tap')
}
if (is('looks')) for (const id of Object.keys(FOES)) { await page.evaluate((id) => { __parry.clock = 0; __parry.R = __parry.U.newRun(3, { at: { reed: 0, cuckoo: 0, drum: 1, hiccup: 1, duo: 2, liar: 3, bell: 4, moth: 4, crab: 5, metro: 5, mirror: 7, maestro: 8 }[id], pedals: ['chord'], song: [{ loop: [{ c: 1 }, { c: 4 }, { c: 9 }, { c: 12 }] }] }); __parry.begin({ id, pedals: [] }) }, id); await page.waitForTimeout(40); await page.evaluate(() => __fast(24)); await page.waitForTimeout(150); await shot('foe-' + id) }
await h.done(fails)
