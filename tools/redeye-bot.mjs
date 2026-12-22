// Proves Red-Eye can be finished: random readers find every fact, an informed
// one finishes in a single night, every ending opens, and nobody gets stuck.
import * as S from '../red-eye/story.js'
let fails = 0; const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) fails++ }
const places = Object.keys(S.PLACES), facts = Object.keys(S.FACTS)
let lens = [], used = new Set(), ends = new Set(), long = 0, stuck = 0
const R = (l) => l[Math.floor(Math.random() * l.length)]
const visit = (st, p) => { for (let i = 0; i < 3; i++) { const l = S.scene(st, p).topics.filter((t) => !t.ending || t.ending === 'arrivals'); if (!l.length) return; const t = l.find((t) => t.gold) || R(l.filter((t) => S.fresh(st, t)).length ? l.filter((t) => S.fresh(st, t)) : l); used.add(t.q); long = Math.max(long, t.a.length); if (t.ending) return t.ending; S.choose(st, t) } }
for (let g = 0; g < 300; g++) { // goes where there is something new to do or say, if it can think of anywhere
  const st = S.newGame(); let end = null
  while (st.night < 60 && !end) { const good = places.filter((p) => S.scene(st, p).topics.some((t) => t.gold)), fresh = places.filter((p) => S.scene(st, p).topics.some((t) => S.fresh(st, t)))
    end = visit(st, Math.random() < 0.25 ? R(places) : good.length && Math.random() < 0.7 ? R(good) : R(fresh.length ? fresh : places)); if (!end && S.pass(st)) S.dawn(st) }
  lens.push(st.night); if (end) ends.add(end); if (!facts.every((f) => st.known.includes(f)) && !end) stuck++
}
lens.sort((a, b) => a - b); check(!stuck && ends.has('arrivals') && lens[270] < 60, `curious readers get home: median night ${lens[150]}, quickest ${lens[0]}, slowest ${lens.at(-1)}`)
// knowing everything, search for one good night
const all = () => { const st = S.newGame(); st.known = [...facts, 'sea']; st.night = 5; return st }
let best = 99, routes = 0; const go = (st, path) => { if (path.length > S.CHIMES) return
  for (const p of places) { const q = structuredClone(st); let gold = 0, end = false; for (let i = 0; i < 3; i++) { const t = S.scene(q, p).topics.find((x) => x.gold); if (!t) break; if (t.ending === 'arrivals') { end = true; break } S.choose(q, t); gold++ } if (end) { routes++; best = Math.min(best, path.length + 1); continue } if (!gold && p !== 'seat') continue; if (!gold && path.at(-1) === 'wait') continue; if (S.pass(q)) continue; go(q, [...path, gold ? p : 'wait']) } }
go(all(), []); check(best <= S.CHIMES, `one perfect night exists: ${best} of ${S.CHIMES} chimes at best, ${routes} routes`)
const a = all(); a.done = ['you!']; const l = S.scene(a, 'deck').topics.map((t) => t.ending); check(l.includes('alone') && l.includes('stay'), 'the two quieter endings open'); const s = S.newGame(); for (let i = 0; i < 8; i++) S.pass(s, false); check(S.dawn(s), 'sleeping through the night is noticed')
console.log(`     ${facts.length} facts, ${used.size} things to say, longest passage ${long} characters`); process.exit(fails ? 1 : 0)
