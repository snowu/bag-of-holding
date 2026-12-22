// Parry in a real browser: a scripted player wins a duel against the live audio
// clock, then every foe is drawn mid-song.
import { harness } from './harness.mjs'
import { FOES } from '../parry/duel.js'
const h = await harness(); let fails = 0; const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) fails++ }
const page = await h.open('parry'); await page.waitForTimeout(200); await page.screenshot({ path: '.shots/parry-title.png' })
const autoplay = () => { const L = __parry; let bar, plan = []; const tick = () => { const d = L.D; if (d && !d.over) { const b = d.now, t = L.t; if (b !== bar) { bar = b; plan = b.kind === 'parry' ? b.notes.filter((n) => n.kind !== 'hollow').flatMap((n) => [{ t: n.t, s: n.side }, ...(n.len ? [{ t: n.t1, s: n.side, up: 1 }] : [])]) : b.kind === 'cut' ? [...Array(d.F.steps).keys()].filter((s) => !b.guard.has(s)).slice(0, d.earned).map((s, i) => ({ t: b.t + s * d.step, s: i & 1 })) : [] } for (const p of plan) if (!p.done && t >= p.t - 0.004) { p.done = 1; L.tapped(p.s, p.up) } } window.__auto = setTimeout(tick, 2) }; tick() }
await page.click('#play'); await page.click('#help-close'); await page.evaluate(autoplay); await page.click('#pick-list .choice')
const shots = { listen: 0, parry: 0, plan: 0, cut: 0 }
for (let i = 0; i < 560; i++) { const s = await page.evaluate(() => ({ k: __parry.D?.now.kind, p: __parry.D ? (__parry.t - __parry.D.now.t) / __parry.D.now.len : 0, r: __parry.D?.round })); if (!s.k) break; if (s.k in shots && !shots[s.k] && s.p > 0.55) { shots[s.k] = 1; await page.screenshot({ path: `.shots/parry-${s.k}.png` }) } if (i === 30) { await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); delete document.hidden; document.dispatchEvent(new Event('visibilitychange')) }); await page.waitForTimeout(1500); await page.click('#unpause') } await page.waitForTimeout(90) }
const r = await page.evaluate(() => ({ title: document.querySelector('#pick-title').textContent, text: document.querySelector('#pick-text').textContent, hp: __parry.R.hp })); await page.screenshot({ path: '.shots/parry-won.png' })
check(/bows/.test(r.title) && r.hp >= 9, `live duel, paused once mid-song: "${r.title}", ${r.text}, ♥${r.hp}`)
for (const id of Object.keys(FOES).slice(1)) { await page.evaluate((id) => { clearTimeout(window.__auto); __parry.begin(id) }, id); await page.waitForTimeout(id === 'maestro' ? 4800 : 900); if (['drum', 'waltz', 'crab', 'moth', 'maestro'].includes(id)) await page.screenshot({ path: `.shots/parry-foe-${id}.png` }) }
await h.done(fails)
