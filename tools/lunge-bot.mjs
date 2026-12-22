// Usage: node tools/lunge-bot.mjs [runs] [nightmare level]
// Plays Lunge headless. "think" looks two turns ahead, "greedy" one, "random" none.
// Every action is played on a clone first: preview and reality must match.
import * as L from '../lunge/sim.js'
let fails = 0; const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) fails++ }
const N = +process.argv[2] || 14, NIGHT = +process.argv[3] || 0, W = Object.keys(L.WEAPONS)
const value = (s) => { const m = s.me; if (m.hp <= 0) return -1e6; let v = m.hp * 30 + m.focus * 3; if (s.cleared) return v + 200; for (const f of s.foes) v -= f.hp * 7 + (f.spawned ? 2 : 14) + L.dist(f, m) * 0.6; if (s.marks.some((k) => k.q === m.q && k.r === m.r)) v -= 5; if (m.webbed) v -= 6; return v - s.turn * 0.1 }
const swaps = (s) => { const b = L.clone(s); L.act(b, { a: 'swap' }); return [[s, null], [b, 1]] }
function best(s, depth) { let b = null; for (const [t, sw] of swaps(s)) for (const x of L.actions(t)) { const c = L.clone(t); L.act(c, x); let v = value(c); if (depth > 1 && !c.cleared && c.me.hp > 0) v = Math.max(...L.actions(c).map((y) => { const e = L.clone(c); L.act(e, y); return value(e) })) * 0.9 + v * 0.1; v += Math.random() * 2; if (!b || v > b.v) b = { v, x, sw } } return b }
let mismatch = 0, stuck = 0; const reached = {}
for (const style of ['think', 'greedy', 'random']) {
  const res = []; const t0 = Date.now()
  for (let i = 0; i < N * (style === 'random' ? 3 : 1); i++) {
    const s = L.newRun(i * 911 + 7, [W[i % 7], W[(i * 3 + 1) % 7 === i % 7 ? (i + 1) % 7 : (i * 3 + 1) % 7]], NIGHT); let turns = 0
    while (s.me.hp > 0 && s.depth <= L.DEPTHS && turns++ < 900) {
      if (s.cleared) {
        if (!s.taken) { s.taken = true; if (s.room === 'spring') s.me.hp = Math.min(s.me.max, s.me.hp + L.springHeal(s)); else if (s.room !== 'armory') { const g = L.graftOffers(s, s.room === 'fight' ? 3 : 4)[0]; if (g) L.addGraft(s, g.id) } if (s.room === 'boss') s.me.hp = Math.min(s.me.max, s.me.hp + L.bossHeal(s)) }
        if (s.depth === L.DEPTHS) { s.depth++; break }
        const e = s.exits[Math.floor(L.roll(s) * s.exits.length)]; s.taken = false; L.enter(s, s.me.hp < 3 && s.exits.some((x) => x.k === 'spring') ? 'spring' : e.k); continue
      }
      let x; if (style === 'random') { const a = L.actions(s); x = a[Math.floor(L.roll(s) * a.length)] } else { const b = best(s, style === 'think' ? 2 : 1); if (b.sw) L.act(s, { a: 'swap' }); x = b.x }
      const p = L.clone(s); L.act(p, x); L.act(s, x); if (JSON.stringify(p) !== JSON.stringify(s)) mismatch++
      if (s.foes.some((f, i) => s.foes.some((g, j) => j > i && g.q === f.q && g.r === f.r) || (f.q === s.me.q && f.r === s.me.r))) stuck++
    }
    if (turns >= 900) console.log('     stalled at depth', s.depth, s.foes.map((f) => f.k).join())
    res.push(s.depth)
  }
  reached[style] = res.reduce((a, b) => a + b) / res.length
  console.log(`     ${style.padEnd(6)} average depth ${reached[style].toFixed(1)} · woke the giant ${res.filter((d) => d > L.DEPTHS).length}/${res.length} · ${res.join(' ')} · ${((Date.now() - t0) / 1000).toFixed(0)}s`)
}
check(mismatch === 0, 'the preview always matches what happens'); check(stuck === 0, 'nothing ever shares a tile')
check(reached.think > reached.greedy && reached.greedy > reached.random && reached.random < 3, 'planning beats greed beats flailing')
process.exit(fails ? 1 : 0)
