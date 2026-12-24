// Usage: node tools/lunge-bot.mjs [runs] [nightmare level] [organs]   STYLE=think|greedy FROM=seed for a share of the work
// Plays Lunge headless. "think" looks two turns ahead, "greedy" one, "random" none.
// Every action is played on a clone first: preview and reality must match.
import * as L from '../lunge/sim.js'
import { strangerFor } from '../lunge/story.js'
let fails = 0; const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) fails++ }
const dry = false, N = +process.argv[2] || 14, NIGHT = +process.argv[3] || 0, W = Object.keys(L.WEAPONS)
// How nearly each creature is fenced in: the bot's idea of thread play.
const fenced = (s) => { let v = 0; for (const f of s.foes) { if (f.k === 'sac') continue; let n = 0; for (const [x, y] of L.DIR) { const q = f.q + x, r = f.r + y; if (L.wall(s, q, r) || L.pit(s, q, r) || s.thread.includes(L.key(q, r))) n++ } v += n * n * (f.k === 'cyst' ? 0.9 : 0.12) } return v }
const goal = (s) => {
  if (s.room === 'chase') return -L.dist(s.foes.find((f) => f.k === 'mote') || s.me, s.me) * 4
  if (s.room !== 'suture') return 0
  return Math.max(...[[0, 1, 2], [2, 1, 0]].map((o) => { let v = 0, at = -1; for (const i of o) { const k = s.stitch[i], p = s.thread.indexOf(k); if (p > at) { v += 40; at = p; continue } const c = L.cellOf(k); return v - L.dist({ q: c[0], r: c[1] }, s.me) * 5 } return v }))
}
const value = (s) => { const m = s.me; if (m.hp <= 0) return -1e6; let v = m.hp * 30 + m.focus * 3; if (s.cleared) return v + (s.lost ? 0 : 200); v += fenced(s) + goal(s); for (const f of s.foes) if (f.k !== 'sac') v -= f.hp * 7 + (f.spawned ? 2 : 14) + L.dist(f, m) * 0.6; if (s.marks.some((k) => k.q === m.q && k.r === m.r)) v -= 5; if (m.webbed) v -= 6; v += L.lvl(s, m.q, m.r) * 2; const om = L.omen(s); if (om && L.inHarm(s, m.q, m.r, om)) v -= 8; return v - s.turn * 0.1 }
const swaps = (s) => { const b = L.clone(s); L.act(b, { a: 'swap' }); return [[s, null], [b, 1]] }
function best(s, depth) { let b = null; for (const [t, sw] of swaps(s)) for (const x of L.actions(t)) { const c = L.clone(t); L.act(c, x); let v = value(c); if (depth > 1 && !c.cleared && c.me.hp > 0) v = Math.max(...L.actions(c).map((y) => { const e = L.clone(c); L.act(e, y); return value(e) })) * 0.9 + v * 0.1; v += Math.random() * 2; if (!b || v > b.v) b = { v, x, sw } } return b }
const rooms = {}; let cur = null, mismatch = 0, stuck = 0; const reached = {}
const STYLES = process.env.STYLE ? [process.env.STYLE] : ['think', 'greedy', 'random'], FROM = +process.env.FROM || 0, WATCH = STYLES[0]
for (const style of STYLES) {
  const res = []; const t0 = Date.now()
  for (let i = FROM; i < FROM + N * (style === 'random' ? 3 : 1); i++) {
    const s = L.newRun(i * 911 + 7, [W[i % 7], W[(i * 3 + 1) % 7 === i % 7 ? (i + 1) % 7 : (i * 3 + 1) % 7]], NIGHT); let turns = 0, at = 0
    while (s.me.hp > 0 && s.depth <= L.DEPTHS && turns++ < 1200) {
      if (!s.depth || s.cleared) {
        if (s.depth) {
          if (!dry) { const g = (n) => { for (let j = 0; j < n; j++) { const o = L.graftOffers(s, 3)[0]; if (o) L.addGraft(s, o.id) } }, heal = (n) => { s.me.hp = Math.min(s.me.max, s.me.hp + n) }
            if (s.room === 'spring') heal(L.springHeal(s)); else if (s.room === 'memory') { if (i % 2 && s.me.hp > 2) L.mend(s); else L.tear(s, L.darkOffers(s)[0]?.id) }
            else if (s.room === 'stranger') { const e = strangerFor(s, Math.floor((s.depth - 1) / 5)); if (e) { s.met.push(e.id); for (const w of L.deal(s, e.opts[i % 2].do)) { if (w === 'graft') g(1); if (w === 'dark') { const o = L.darkOffers(s)[0]; if (o) L.addGraft(s, o.id) } } } }
            else if (s.room !== 'armory' && !s.lost) { if (s.room === 'suture') heal(1); if (s.room === 'boss') heal(L.bossHeal(s)); g(s.room === 'chase' ? 2 : 1) } }
          if (s.depth === L.DEPTHS) { s.depth++; break }
        }
        const w = L.ways(s), hurtin = s.me.hp <= 3, lane = (hurtin && w.find((j) => ['spring', 'armory', 'memory', 'stranger'].includes(s.map[s.depth][j].k))) ?? w[Math.floor(L.roll(s) * w.length)]
        L.travel(s, lane === false ? w[0] : lane); continue
      }
      let x; if (style === 'random') { const a = L.actions(s); x = a[Math.floor(L.roll(s) * a.length)] } else { const b = best(s, style === 'think' ? 2 : 1); if (b.sw) L.act(s, { a: 'swap' }); x = b.x }
      if (style === WATCH) { const r = (rooms[s.room !== 'boss' && process.argv[4] ? s.organ + (s.depth > 10 ? 3 : s.depth > 5 ? 2 : 1) : s.room === 'boss' ? s.foes.map((f) => f.k).find((k) => L.FOES[k].boss) || 'boss' : s.room] ||= { n: 0, t: 0, ts: [], h: 0, nooses: 0, dead: 0, lost: 0, p: 0 }); if (at !== s.depth) { at = s.depth; r.n++; r.ts.push(0) } r.t++; r.ts[r.ts.length - 1]++; cur = r }
      if (s.turn === 120) console.log('     120 turns:', style, s.room, 'depth', s.depth, s.foes.map((f) => f.k + f.hp + (f.spawned ? '*' : '')).join(), 'hp', s.me.hp, s.me.w.join('+'))
      const was = s.pulls, hp = s.me.hp
      const p = L.clone(s); L.act(p, x); const ev = L.act(s, x); if (JSON.stringify(p) !== JSON.stringify(s)) mismatch++
      if (style === WATCH) { cur.p += s.pulls - was; cur.h += Math.max(0, hp - s.me.hp); if (ev.some((e) => e.t === 'noose')) cur.nooses++; if (s.me.hp <= 0) cur.dead++; if (s.lost) cur.lost++ }
      if (s.foes.some((f, i) => s.foes.some((g, j) => j > i && g.q === f.q && g.r === f.r) || (f.q === s.me.q && f.r === s.me.r))) stuck++
    }
    if (turns >= 1200) console.log('     stalled at depth', s.depth, s.foes.map((f) => f.k).join())
    res.push(s.depth)
  }
  reached[style] = res.reduce((a, b) => a + b) / res.length
  console.log(`     ${style.padEnd(6)} average depth ${reached[style].toFixed(1)} · woke the giant ${res.filter((d) => d > L.DEPTHS).length}/${res.length} · ${res.join(' ')} · ${((Date.now() - t0) / 1000).toFixed(0)}s`)
}
for (const k in rooms) { const r = rooms[k]; console.log(`     ${k.padEnd(7)} ${r.n} played · ${r.ts.sort((a, b) => a - b)[r.ts.length >> 1]} turns (longest ${r.ts.at(-1)}) · ${(r.h / r.n).toFixed(1)} wounds · ${r.dead} deaths · ${(r.p / r.n).toFixed(1)} pulls${r.nooses ? ` · ${(r.nooses / r.n).toFixed(1)} nooses` : ''}${r.lost ? ` · ${r.lost} got away` : ''}`) }
check(mismatch === 0, 'the preview always matches what happens'); check(stuck === 0, 'nothing ever shares a tile')
if (STYLES.length > 1) check(reached.think > reached.greedy && reached.greedy > reached.random && reached.random < 3, 'planning beats greed beats flailing')
process.exit(fails ? 1 : 0)
