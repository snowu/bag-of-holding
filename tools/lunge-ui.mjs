// Lunge through real taps: every tap must do what the simulation says, including
// hold-to-preview, the second tap for wounds, saving and resuming.
import { harness } from './harness.mjs'
const h = await harness(); let fails = 0; const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) fails++ }
const page = await h.open('lunge'); await page.waitForTimeout(300); await page.screenshot({ path: '.shots/lunge-title.png' })
await page.click('#play'); await page.click('#help-close'); await page.screenshot({ path: '.shots/lunge-arms.png' }); await page.click('#arms-go'); await page.waitForTimeout(900)
let taps = 0, wrong = 0, seen = 0
for (let i = 0; i < 160 && !(await page.isVisible('#over')); i++) {
  const st = await page.evaluate(() => { const { S, L, P, busy } = __lunge; const c = document.querySelector('#pick:not([hidden]) .choice'); if (c) { c.click(); return { ui: 1 } } if (busy || !S || S.me.hp <= 0) return { wait: 1 }
    if (S.cleared) { const e = S.exits[0], D = L.CELLS.filter(([q, r]) => L.dist({ q, r }, S.me) === 1 && !L.wall(S, q, r)).sort((a, b) => L.dist({ q: a[0], r: a[1] }, e) - L.dist({ q: b[0], r: b[1] }, e)); const g = Math.random() < 0.75 ? D[0] : D[Math.floor(Math.random() * D.length)]; return { p: P(...g), free: 1 } }
    let b = null; for (const x of L.actions(S)) { if (x.a === 'art') continue; const c = L.clone(S); L.act(c, x); let v = c.me.hp * 30 + (c.cleared ? 99 : 0) + Math.random(); for (const f of c.foes) v -= f.hp * 8 + 10 + L.dist(f, c.me); if (!b || v > b.v) b = { v, x, c } } const t = b.x.a === 'wait' ? [S.me.q, S.me.r] : [S.me.q + L.DIR[b.x.d][0], S.me.r + L.DIR[b.x.d][1]]; return { p: P(...t), want: JSON.stringify([b.c.me.q, b.c.me.r, b.c.me.hp, b.c.foes.map((f) => [f.k, f.q, f.r, f.hp])]), hurt: b.c.me.hp < S.me.hp, depth: S.depth, n: S.foes.length } })
  if (st.p) { taps++; if (!st.free && seen < 1 && st.n > 2) { seen++; await page.mouse.move(...st.p); await page.mouse.down(); await page.waitForTimeout(450); await page.screenshot({ path: '.shots/lunge-hold.png' }); await page.mouse.up() } else { await page.mouse.click(...st.p); if (st.hurt) { await page.waitForTimeout(40); await page.mouse.click(...st.p) } }
    if (st.want) { const got = await page.evaluate(() => JSON.stringify([__lunge.S.me.q, __lunge.S.me.r, __lunge.S.me.hp, __lunge.S.foes.map((f) => [f.k, f.q, f.r, f.hp])])); if (got !== st.want) wrong++ } }
  await page.waitForTimeout(90)
}
check(taps > 20 && wrong === 0, `${taps} taps, ${wrong} did something other than predicted`)
// boss rooms and resume
for (const [d, n] of [[4, 'worm'], [14, 'eye']]) { await page.evaluate((d) => { document.querySelectorAll('.overlay').forEach((o) => { o.hidden = true }); __lunge.start(5); __lunge.S.depth = d; __lunge.L.enter(__lunge.S, 'boss'); __lunge.arrive(); for (let i = 0; i < 4; i++) { const c = __lunge.L.clone(__lunge.S); __lunge.L.act(__lunge.S, { a: 'wait' }) } __lunge.S.me.hp = 5 }, d); await page.waitForTimeout(900); await page.screenshot({ path: `.shots/lunge-${n}.png` }) }
await page.evaluate(() => { __lunge.perform({ a: 'wait' }) }); await page.waitForTimeout(500); const before = await page.evaluate(() => JSON.stringify(__lunge.S)); await page.reload(); await page.waitForTimeout(300); await page.click('#resume'); check(before === await page.evaluate(() => JSON.stringify(__lunge.S)), 'closing the app mid-fight loses nothing')
await h.done(fails)
