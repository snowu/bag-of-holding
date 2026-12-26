// Cause and effect, in words. The forecast already knows what hits what and why;
// this says it, and compares two futures to find what your last gesture changed.
import { FOES } from './sim.js'
import { BUILDS, DRIFT } from './home.js'
export const WHY = { drown: ['🌊', 'drowned'], flood: ['🌊', 'flooded'], riptide: ['🌀', 'torn by the current'], dry: ['☀️', 'stranded'], quench: ['💧', 'put out'], fall: ['⬇️', 'dropped'], slam: ['🧱', 'slammed'], fire: ['🔥', 'burned'], lava: ['🌋', 'in lava'], steam: ['♨️', 'scalded'], green: ['🌿', 'strangled'], lightning: ['⚡', 'struck'], shatter: ['🧊', 'shattered'], quake: ['💥', 'shaken'], slide: ['🏔️', 'buried'], rout: ['👑', 'lost their leader'], spent: ['🔥', 'burned itself out'], roof: ['🏚️', 'a roof fell'] }
export const icon = (w) => WHY[w]?.[0] || (FOES[w] ? '👊' : '💥')
const by = (w) => WHY[w]?.[1] || (FOES[w] ? `hit by ${/^[aeiou]/i.test(FOES[w].name) ? 'an' : 'a'} ${FOES[w].name}` : 'hit')
// What becomes of everything: id → { k, n: damage, dies, why, x, y, t }, plus what floats.
export function fates(S, F) {
  const a = {}, home = new Map(S.builds.map((b) => [b.id, b.k]))
  for (const e of F.ev) {
    if (e.type === 'hurt') { const o = a[e.id] ||= { k: home.get(e.id) || null, home: home.has(e.id), n: 0, t: e.t }; o.n += e.n; o.why = o.home && o.why ? o.why : e.why; o.x = e.x; o.y = e.y; if (e.hp <= 0) e.why === 'spent' ? o.spent = 1 : o.dies = 1 }
    if (e.type === 'death' && a[e.id]) a[e.id].k = e.k
    if (e.type === 'flee') for (const id of e.ids) (a[id] ||= { k: null, home: false, n: 0, t: e.t }).fled = 1
    if (e.type === 'ashore' || e.type === 'sunk') a['d' + e.k] = { drift: e.k, safe: e.type === 'ashore', x: e.x, y: e.y, t: e.t }
  }
  return a
}
const name = (o) => o.k === 'light' ? 'the light' : o.k === 'house' ? 'a roof' : 'the ' + BUILDS[o.k].name.toLowerCase().replace(/^the /, '')
const group = (l) => { const n = {}; for (const o of l) n[o.why] = (n[o.why] || 0) + 1; return Object.entries(n).sort((p, q) => q[1] - p[1]) }
const causes = (l) => group(l).map(([w, n]) => `${icon(w)} ${group(l).length > 1 ? n + ' ' : ''}${by(w)}`).join(', ')
const and = (l) => l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l[0]
const RED = (t) => `<span class="bad">${t}</span>`, GREEN = (t) => `<span class="good">${t}</span>`
// What one more gesture changed. `at` lists the things whose fate moved, to draw lines to.
export function verdict(card, was, now) {
  const good = [], bad = [], at = [], ids = new Set([...Object.keys(was), ...Object.keys(now)]), kill = [], live = [], hurt = [], save = [], lose = [], run = [], stay = []
  for (const id of ids) {
    const a = was[id], b = now[id], o = b || a; if (a?.spent && b?.spent) continue // a Cinderling that burns itself out is nobody's kill
    if (o.drift) { if (!!b?.safe !== !!a?.safe) { at.push({ ...o, good: !!b?.safe, icon: DRIFT[o.drift].icon }); (b?.safe ? good : bad).push(`${b?.safe ? 'brings in' : 'loses'} the ${DRIFT[o.drift].name.toLowerCase()}`) } continue }
    const d = (b?.n || 0) - (a?.n || 0); if (!o.home) { const p = !!b?.fled && !b.dies, q = !!a?.fled && !a.dies; if (p && !q) { run.push(b); if (!a?.dies) continue } else if (q && !p && !b?.dies) { stay.push(a); continue } if (p) continue }
    if (o.home) { if (d < 0) { save.push(a); at.push({ ...a, good: 1, icon: '🛡️' }) } else if (d > 0) { lose.push(b); at.push({ ...b, icon: icon(b.why) }) } continue }
    if (!!b?.dies !== !!a?.dies) { (b?.dies ? kill : live).push(o); at.push({ ...o, good: !!b?.dies, icon: b?.dies ? icon(b.why) : '🏃' }) } else if (d > 0 && !b.dies && !b.spent) { hurt.push(b); at.push({ ...b, good: 1, icon: icon(b.why) }) }
  }
  if (kill.length) good.unshift(`kills ${kill.length} (${causes(kill)})`)
  if (hurt.length) good.push(`hurts ${hurt.length}${kill.length ? '' : ` (${causes(hurt)})`}`)
  if (run.length) good.push(`makes ${run.length} flee`)
  if (stay.length) bad.push(`lets ${stay.length} stay and fight`)
  if (save.length) good.push('saves ' + and([...new Set(save.map(name))]))
  if (live.length) bad.push(`lets ${live.length} live`)
  if (lose.length) bad.push(`gets ${and([...new Set(lose.map((o) => `${name(o)} ${icon(o.why)} ${o.why === 'roof' ? 'hurt: a roof fell' : by(o.why)}`))])}`)
  const c = `<b style="--c:${card.color}">${card.name}</b> `
  return { at, any: good.length + bad.length > 0, text: c + (good.length ? GREEN(and(good)) + (bad.length ? ', but ' + RED(and(bad)) : '') : bad.length ? RED(and(bad)) : 'hurts nothing this turn') + '.' }
}
// What still gets through, and why.
export function threats(now) { const l = Object.values(now).filter((o) => o.home); return l.length ? RED(and([...new Set(l.map((o) => `${name(o)}: ${icon(o.why)} ${by(o.why)}`))]).replace(/^./, (c) => c.toUpperCase()) + '.') : '' }
// And afterwards, what did happen.
export function recap(all) { const l = Object.values(all), dead = l.filter((o) => !o.home && !o.drift && o.dies), hit = threats(all); const ran = l.filter((o) => o.fled && !o.dies).length; return dead.length || ran || hit ? `<span><b>That turn:</b> ${dead.length ? GREEN(`${dead.length} dead (${causes(dead)})${ran ? '' : '.'}`) : ''}${ran ? GREEN(`${dead.length ? ', ' : ''}${ran} fled.`) : ''} ${hit}</span>` : '' }
