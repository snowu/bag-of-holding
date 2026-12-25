// The night: nine duels in three acts. Before each you pick who to face, and
// what you take from them. No drawing in here.
import { FOES, PEDALS, rng } from './duel.js'
export const ACTS = [
  { name: 'The Canal', text: 'Everyone in this city duels in song.' },
  { name: 'The Theatre', text: 'The posters all have the same name on them.' },
  { name: 'The Roof', text: 'Up here you can hear the whole city at once.' },
]
export const BOSS = { 2: 'duo', 5: 'metro', 8: 'maestro' }
export const LATE = ['Everyone has a quarter more health.', 'Foes guard one more step.', 'You catch your breath less between duels.', 'The whole city plays a little faster.', 'You arrive with 3 fewer hearts.', 'The perfect window is narrower.']
const late = (R, n) => (R.late || 0) >= n
const POOL = [['cuckoo', 'drum', 'hiccup', 'liar'], ['liar', 'bell', 'moth', 'crab', 'drum'], ['mirror', 'crab', 'moth', 'bell', 'liar', 'hiccup']]
export const actOf = (R) => Math.min(2, Math.floor(R.at / 3))
export function newRun(seed, o = {}) { const n = (o.late >= 5 ? 6 : 9) + (o.slow ? 4 : 0); return { v: 4, seed: seed >>> 0, late: 0, slow: false, hp: n, max: n, at: 0, pedals: [], hook: [], beaten: [], song: [], perfect: 0, notes: 0, done: false, stage: 'pick', ...o } }
const fresh = (R, r, n, not = []) => { const l = PEDALS.filter((p) => !R.pedals.includes(p.id) && !not.includes(p.id)).map((p) => [r(), p.id]).sort((a, b) => a[0] - b[0]); return l.slice(0, n).map((x) => x[1]) }
// Two doors. One may be a star turn: tougher, and worth two pedals.
export function offersAt(R) {
  const r = rng(R.seed + R.at * 977 + 5); if (BOSS[R.at]) return [{ id: BOSS[R.at], boss: true, pedals: fresh(R, r, 3) }]
  if (!R.at) return [{ id: 'reed', pedals: fresh(R, r, 1) }, { id: 'cuckoo', pedals: fresh(R, r, 2).slice(1) }]
  const seen = POOL[actOf(R)].filter((id) => !R.beaten.includes(id)), l = (seen.length > 1 ? seen : POOL[actOf(R)]).map((id) => [r(), id]).sort((a, b) => a[0] - b[0]).slice(0, 2).map((x) => x[1]), p = fresh(R, r, 3), kind = Math.floor(r() * 3)
  return [{ id: l[0], pedals: [p[0]] }, kind === 0 ? { id: l[1], star: true, pedals: [p[1], p[2]] } : kind === 1 ? { id: l[1], heal: 4, pedals: [] } : { id: l[1], pedals: [p[1]] }]
}
export const duelOpts = (R, c) => ({ pedals: R.pedals, hp: R.hp, maxHp: R.max, hook: R.hook, past: R.song.map((s) => s.loop.map((n) => n.c)), level: R.at, tough: (c.star ? 1.35 : 1) * (late(R, 1) ? 1.25 : 1), guard: (c.star ? 1 : 0) + (late(R, 2) ? 1 : 0), speed: (late(R, 4) ? 1.07 : 1) * (R.slow ? 0.85 : 1), narrow: late(R, 6) ? 0.012 : 0, wide: R.slow ? 1.3 : 1 })
export const loopOf = (d) => [...d.notes].map(([c, n]) => ({ c, lv: n.lv, born: n.born }))
// Returns a list to choose one from (bosses), or null when the prize was already agreed.
export function win(R, c, d) {
  const l = loopOf(d), keep = R.pedals.includes('hook') || c.pedals.includes('hook') && !c.boss ? 5 : 3
  R.song.push({ id: c.id, loop: l }); R.beaten.push(c.id); R.hook = [...l].sort((a, b) => b.lv - a.lv || a.born - b.born).slice(0, keep)
  R.hp = Math.min(R.max, d.hp + (late(R, 3) ? 1 : 2) + (R.slow ? 2 : 0) + (c.heal || 0) + (c.boss ? 3 : 0)); R.at++
  if (R.at >= 9) { R.done = true; return null } if (c.boss) return c.pedals; for (const p of c.pedals) take(R, p); return null
}
export const take = (R, id) => { if (id && !R.pedals.includes(id)) R.pedals.push(id) }
