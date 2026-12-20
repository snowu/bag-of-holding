// Plays Parry with scripted bots to check the combat rules:
//  1. timing sweep: parry at fixed offsets from impact → perfect/block/hit bands
//  2. masher: strike spam must not stun-lock a foe (it gets deflected and hit)
//  2b. parry / dodge / random spammers must win no duels
//  3. expert: perfect reads + punishes beat every opponent
//  4. --human: win rates for a bot with human timing noise
// Usage: node tools/build.mjs && node tools/parry-bot.mjs
import { createServer } from 'node:http'
import { readFileSync, existsSync, statSync } from 'node:fs'
import { join, extname } from 'node:path'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const site = new URL('../_site', import.meta.url).pathname
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' }
const srv = createServer((q, r) => { let p = q.url.split('?')[0].replace(/^\/carry-on/, ''); let f = join(site, p); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html'); if (!existsSync(f)) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': types[extname(f)] || '' }); r.end(readFileSync(f)) }).listen(4190)
const browser = await chromium.launch()
let fails = 0
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++ }

async function run(fn, arg, ms) {
  const page = await browser.newPage({ viewport: { width: 420, height: 800 } })
  const errs = []; page.on('pageerror', (e) => errs.push(e.message))
  await page.goto('http://localhost:4190/carry-on/parry/'); await page.waitForTimeout(300)
  await page.evaluate(() => { localStorage.setItem('carry-on:mute', '1') })
  const res = await page.evaluate(fn, { ...arg, ms })
  if (errs.length) { fails++; console.log('page errors:', errs) }
  await page.close()
  return res
}

// 1. timing sweep against a ronin, player immortal
const sweep = await run(async ({ ms, offsets }) => {
  const G = window.__parry, out = {}
  for (const off of offsets) {
    G.start(false); G.nextDuel('ronin'); G.P.hp = 999; G.P.maxHp = 999
    const F = () => G.F
    F().d = { ...F().d, moves: [[{ w: 0.6 }]] }
    let pressedFor = -1
    const tally = { perfect: 0, block: 0, hit: 0 }
    const t0 = performance.now()
    await new Promise((res) => {
      const iv = setInterval(() => {
        const f = F(), P = G.P
        P.posture = 0; f.posture = 0; f.hp = 99
        if (f.state === 'windup' && !f.judged && pressedFor !== f.impactAt && G.nowPrecise() >= f.impactAt + off / 1000) { pressedFor = f.impactAt; P.state = 'idle'; P.parryAt = -9; G.parry() }
        if (performance.now() - t0 > ms) { clearInterval(iv); res() }
      }, 2)
    })
    out[off] = { perfect: G.P.duel.perfect, block: G.P.duel.block, hit: G.P.duel.hit }
  }
  return out
}, { offsets: [-320, -180, -110, -60, -20, 0, 35, 65, 130] }, 6000)
for (const [off, r] of Object.entries(sweep)) {
  const o = +off, tot = r.perfect + r.block + r.hit
  const expect = o >= -70 && o <= 40 ? 'perfect' : o >= -200 && o <= 70 ? 'block' : 'hit'
  check(tot > 0 && r[expect] / tot >= 0.8, `parry at ${o}ms → ${JSON.stringify(r)} (expect ${expect})`)
}

// 2. masher: spam quick strikes, never defend
const mash = await run(async ({ ms }) => {
  const G = window.__parry
  G.start(false); G.nextDuel('ronin')
  const hp0 = G.F.hp
  let strikes = 0
  const t0 = performance.now()
  await new Promise((res) => {
    const iv = setInterval(() => {
      if (G.mode !== 'duel' || performance.now() - t0 > ms) { clearInterval(iv); res(); return }
      G.beginCharge(); G.releaseCharge(); strikes++
    }, 110)
  })
  return { ev: G.events, mode: G.mode, foeHpLost: hp0 - G.F.hp, foeHp0: hp0, deflected: G.P.totals.deflected, hitsTaken: G.P.totals.hit, playerHp: G.P.hp, strikes }
}, {}, 20000)
console.log('masher:', JSON.stringify(mash))
check(mash.deflected >= 1 || mash.hitsTaken >= 3, 'masher gets deflected or countered')
check(mash.hitsTaken >= 2, 'masher gets hit back')
check(mash.mode !== 'won', 'masher cannot win by mashing')

// 2b. spammers: hammer parry, or dodge, or everything at once, and cut whenever they are open
for (const style of ['parry', 'dodge', 'chaos']) {
  const r = await run(async ({ ms, style }) => {
    const G = window.__parry, out = { won: 0, lost: 0, foes: [] }
    for (const id of ['ronin', 'duelist', 'brute', 'exec', 'twins']) {
      G.start(false); G.nextDuel(id)
      const t0 = performance.now()
      await new Promise((res) => {
        const iv = setInterval(() => {
          if (G.mode !== 'duel' || performance.now() - t0 > ms) { clearInterval(iv); res(); return }
          const f = G.F
          if (style === 'parry') { G.parry(); if (f.state === 'open' || f.state === 'broken') { G.beginCharge(); G.releaseCharge() } }
          else if (style === 'dodge') { G.dodge(Math.random() < 0.5 ? 1 : -1); if (f.state === 'open' || f.state === 'broken') { G.beginCharge(); G.releaseCharge() } }
          else { const k = Math.random(); if (k < 0.4) G.parry(); else if (k < 0.6) G.dodge(k < 0.5 ? 1 : -1); else { G.beginCharge(); G.releaseCharge() } }
        }, 70)
      })
      out.foes.push(id + ':' + G.mode + ' foeHp ' + G.F.hp + '/' + G.F.maxHp + ' hp ' + G.P.hp + ' perfect ' + G.P.totals.perfect + ' block ' + G.P.totals.block)
      if (G.mode === 'won') out.won++; else out.lost++
    }
    return out
  }, { style }, 25000)
  console.log(`${style} spammer:`, JSON.stringify(r))
  check(r.won === 0, `${style} spam wins no duels`)
}

// 3. expert bot vs every foe
const foes = ['ronin', 'brute', 'duelist', 'spear', 'twins', 'exec', 'kunoichi', 'saint']
const expert = await run(async ({ ms, foes }) => {
  const G = window.__parry, out = {}
  for (const id of foes) {
    G.start(false); G.nextDuel(id); G.P.hp = 99
    let handled = -1, cuts = 0, lastOpen = null
    const t0 = performance.now()
    await new Promise((res) => {
      const iv = setInterval(() => {
        const f = G.F, P = G.P, now = G.nowPrecise()
        if (G.mode !== 'duel' || performance.now() - t0 > ms) { clearInterval(iv); res(); return }
        if (f.state === 'windup' && !f.judged && handled !== f.impactAt) {
          const k = f.kind
          if ((k === 's') && now >= f.impactAt - 0.08) { handled = f.impactAt; P.state = 'idle'; G.dodge(-1) }
          else if (k === 't' && now >= f.impactAt - 0.12) { handled = f.impactAt; P.state = 'idle'; G.dodge(1) }
          else if (k !== 's' && k !== 't' && now >= f.impactAt - 0.015) { handled = f.impactAt; if (P.state === 'parry') P.state = 'idle'; P.parryAt = -9; G.parry() }
          return
        }
        if (f.state !== lastOpen) { lastOpen = f.state; cuts = 0 }
        if ((f.state === 'open' || f.state === 'broken' || f.state === 'stagger') && P.state === 'idle' && cuts < 2) { cuts++; G.beginCharge(); G.releaseCharge() }
      }, 2)
    })
    out[id] = { won: G.mode === 'won', secs: Math.round((performance.now() - t0) / 100) / 10, hit: G.P.totals.hit, perfect: G.P.totals.perfect, mikiri: G.P.totals.mikiri }
  }
  return out
}, { foes }, 70000)
for (const [id, r] of Object.entries(expert)) check(r.won && r.hit <= 1, `expert vs ${id}: ${JSON.stringify(r)}`)

// 4. a decent human: ±55ms timing noise, reads red attacks right 80% of the time. Reported, not asserted. Slow: --human
if (process.argv.includes('--human')) {
const human = await run(async ({ ms, foes }) => {
  const G = window.__parry, out = {}
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 2 * 0.055
  for (const id of foes) {
    let wins = 0
    for (let n = 0; n < 3; n++) {
      G.start(false); G.nextDuel(id)
      let handled = -1, plan = null, cuts = 0, lastOpen = null
      const t0 = performance.now()
      await new Promise((res) => {
        const iv = setInterval(() => {
          const f = G.F, P = G.P, now = G.nowPrecise()
          if (G.mode !== 'duel' || performance.now() - t0 > ms) { clearInterval(iv); res(); return }
          if (f.state === 'windup' && !f.judged && handled !== f.impactAt) {
            if (!plan || plan.at !== f.impactAt) {
              const read = Math.random() < 0.8, peril = f.kind === 's' || f.kind === 't'
              plan = { at: f.impactAt, act: peril === read ? (f.kind === 't' ? 'in' : f.kind === 's' ? 'back' : 'parry') : (peril ? 'parry' : 'back'), off: gauss() - 0.02 }
            }
            if (now >= f.impactAt + plan.off - (plan.act === 'parry' ? 0 : 0.08)) { handled = f.impactAt; if (plan.act === 'parry') G.parry(); else G.dodge(plan.act === 'in' ? 1 : -1) }
            return
          }
          if (f.state !== lastOpen) { lastOpen = f.state; cuts = 0 }
          if ((f.state === 'open' || f.state === 'broken') && P.state === 'idle' && cuts < 2 && Math.random() < 0.15) { cuts++; G.beginCharge(); G.releaseCharge() }
        }, 4)
      })
      if (G.mode === 'won') wins++
    }
    out[id] = wins + '/3'
  }
  return out
}, { foes }, 45000)
console.log('decent human win rate (full HP, single duel):', JSON.stringify(human))
}

await browser.close(); srv.close()
process.exit(fails ? 1 : 0)
