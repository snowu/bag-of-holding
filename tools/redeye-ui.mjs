// Red-Eye by button: clicks through whole nights, saves, resumes, reaches the ending.
import { harness } from './harness.mjs'
import { FACTS } from '../red-eye/story.js'
const h = await harness(); let fails = 0; const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) fails++ }
const page = await h.open('red-eye'); await page.waitForTimeout(500); await page.screenshot({ path: '.shots/red-title.png' }); await page.click('#play')
let n = 0; for (; n < 260; n++) { const r = await page.evaluate(() => { if (!document.querySelector('#end').hidden) { document.querySelector('#end-go').click(); return 0 } const b = [...document.querySelectorAll('#acts button')]; if (!b.length) return 'stuck'; const f = b.filter((x) => !x.classList.contains('quiet') && !x.classList.contains('old')); (f.length && Math.random() < 0.8 ? f[Math.floor(Math.random() * f.length)] : b[Math.floor(Math.random() * b.length)]).click(); return 0 }); if (r) { check(false, 'no way on'); break } }
const s = await page.evaluate(() => ({ ...__redeye.st })); check(s.night > 3 && s.known.length > 12, `${n} clicks: night ${s.night}, ${s.known.length} facts known`)
await page.reload(); await page.waitForTimeout(200); await page.click('#resume'); check(await page.evaluate(() => __redeye.st.night) === s.night, 'the notebook survives closing the app')
await page.evaluate((f) => { const s = __redeye.st; s.known = f; s.night = 9; s.t = 1; s.done = [] }, Object.keys(FACTS))
const shot = async (p, t, name) => { await page.evaluate(([p, t]) => { __redeye.st.t = t; __redeye.go(p) }, [p, t]); await page.waitForTimeout(900); await page.screenshot({ path: `.shots/red-${name}.png` }) }
await shot('front', 2, 'ines'); await shot('middle', 4, 'tamm'); await shot('rear', 2, 'bram'); await shot('galley', 5, 'odile'); await shot('back', 5, 'back')
await page.click('#nb'); await page.waitForTimeout(150); await page.screenshot({ path: '.shots/red-book.png' }); await page.click('#book-close')
// the perfect night, by its real buttons
await page.evaluate(() => { __redeye.st.t = 1; __redeye.st.done = []; __redeye.aisle() })
const act = (txt) => page.evaluate((t) => { const b = [...document.querySelectorAll('#acts button')].find((x) => x.textContent.startsWith(t)); if (!b) throw Error('no button ' + t); b.click() }, txt)
const night = [['Row 9', '“It’s called', 'Tell her about'], ['Row 31', 'Hum him'], ['Your seat', 'Write back'], ['The flight deck', 'Tell her Odile'], ['The galley', '“The captain is'], ['Row 14', 'Give him'], ['The flight deck', '“They’re ready']]
for (const [p, ...l] of night) { await act(p); for (const q of l) await act(q); if (p === 'The flight deck' && l[0].startsWith('Tell')) { await page.waitForTimeout(700); await page.screenshot({ path: '.shots/red-captain.png' }) } if (!l.at(-1).startsWith('“They’re')) await act(p === 'Your seat' ? 'Get up' : 'Move on') }
check((await page.textContent('#end-title')) === 'Arrivals', 'the perfect night, tapped through, lands the plane'); await page.waitForTimeout(2500); await page.screenshot({ path: '.shots/red-end.png' }); await h.done(fails)
