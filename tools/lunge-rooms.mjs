// Builds a lot of chambers and proves the promises they make: every tile can be
// reached, every suture can be sewn, every cyst can be fenced in.
import * as L from '../lunge/sim.js'
let fails = 0; const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) fails++ }
const N = +process.argv[2] || 400, { key, cellOf, DIR } = L; let cut = 0, sut = 0, two = 0, cysts = 0, cyBad = 0; const steps = [], sutBad = []
const blocked = (s, q, r) => L.wall(s, q, r) || L.pit(s, q, r)
function path(s, from, to, not) { const back = { [from]: -1 }, Q = [from]; for (let i = 0; i < Q.length; i++) { if (Q[i] === to) { const p = []; for (let k = to; k !== from; k = back[k]) p.unshift(k); return p } const [q, r] = cellOf(Q[i]); for (const [x, y] of DIR) { const k = key(q + x, r + y); if (blocked(s, q + x, r + y) || L.lvl(s, q + x, r + y) - L.lvl(s, q, r) > 1 || back[k] != null || not.includes(k)) continue; back[k] = Q[i]; Q.push(k) } } return null }
const go = (s, k) => { const [q, r] = cellOf(k); s.me.hp = 9; s.me.webbed = false; const d = DIR.findIndex(([x, y]) => x === q - s.me.q && y === r - s.me.r); return (d >= 0 && L.act(s, { a: 'step', d })) || [] }
for (let i = 0; i < N; i++) for (const room of ['fight', 'suture', 'chase']) {
  const s = L.newRun(i * 131 + 3, ['spear', 'scythe']); s.depth = i % 14; if ((s.depth + 1) % 5 === 0) s.depth++; const org = Object.keys(L.ORGANS)[i % 7]; L.enter(s, room, org); const me = key(s.me.q, s.me.r)
  if (L.CELLS.some(([q, r]) => !blocked(s, q, r) && key(q, r) !== me && (!path(s, me, key(q, r), []) || !path(s, key(q, r), me, [])))) cut++
  for (const f of s.foes) if (f.k === 'cyst') { // walk its open neighbours in order
    cysts++; const c = L.clone(s); c.room = 'fight'; c.foes = c.foes.filter((g) => g.id === f.id); c.flow = {}; c.organ = 'skin'; let ring = DIR.map(([x, y]) => [f.q + x, f.r + y]); const st = ring.findIndex((a, j) => !blocked(c, ...a) && blocked(c, ...ring[(j + 5) % 6])); if (st > 0) ring = [...ring.slice(st), ...ring.slice(0, st)]; ring = ring.filter((a) => !blocked(c, ...a)).map((a) => key(...a))
    let ok = false; const at = path(c, me, ring[0], [key(f.q, f.r), ...ring.slice(1)]) || path(c, me, ring[0], [key(f.q, f.r)]); for (const k of [...(at || []), ...ring.slice(1), ...ring.slice(0, 2)]) if (k !== key(c.me.q, c.me.r) && go(c, k).some((e) => e.t === 'pull')) { ok = true; break } if (!ok) cyBad++ }
  if (room !== 'suture') continue
  sut++; if (s.stitch.length < 3) two++; let ok = false
  const [A, B, C] = s.stitch.map(cellOf), rt = (...x) => (L.route(s, ...x) || []).reverse(), one = rt(A, B, []), two2 = C ? rt(B, C, one) : [], all = [...one, ...two2.slice(1)]
  for (const legs of [all, [...all].reverse()]) { const c = L.clone(s); c.organ = 'skin'; const pre = L.route(s, [s.me.q, s.me.r], cellOf(legs[0]), legs.slice(1)); if (!pre) continue; let n = 0; for (const k of [...pre.reverse().slice(1), ...legs.slice(1)]) { c.foes = []; n++; if (go(c, k).some((e) => e.t === 'sutured')) { ok = true; steps.push(n); break } } if (ok) break }
  if (!ok) { sutBad.push([i, s.depth]) }
}
check(cut === 0, 'every tile can be reached'); check(sutBad.length === 0, `${sut} sutures, all sewable${sutBad.length ? ` except ${sutBad.length}: ${JSON.stringify(sutBad.slice(0, 5))}` : ''} · about ${steps.sort((a, b) => a - b)[steps.length >> 1]} steps · ${two} with only two stitches`)
check(cyBad === 0, `${cysts} cysts, all can be fenced in${cyBad ? ` except ${cyBad}` : ''}`)
// Nothing you stand beside may be untouchable: every weapon, every creature, every side, within a few plain strikes.
const proof = []; for (const w in L.WEAPONS) for (const k in L.FOES) { if (L.FOES[k].boss || k === 'sac') continue; for (let d = 0; d < 6; d++) {
  const s = L.newRun(5, [w, w === 'spear' ? 'bow' : 'spear']); L.travel(s, 1); s.h.fill(0); s.walls = []; s.pits = []; s.hole = []; s.mus = []; s.nodes = []; s.flow = {}; s.webs = []; s.marks = []; s.me.q = s.me.r = s.me.focus = 0; s.thread = [key(0, 0)]; const [x, y] = DIR[d], hp = L.FOES[k].hp
  s.foes = [{ id: 99, k, q: x, r: y, hp, max: hp, n: 0, face: (d + 3) % 6, up: true }]; let hurt = false
  for (let n = 0; n < 2 && !hurt; n++) { const f = s.foes[0]; f.q = x; f.r = y; s.me.q = s.me.r = 0; s.me.hp = 6; if (!L.act(s, { a: 'hit', d })) break; const g = s.foes.find((o) => o.id === 99); hurt = !g || g.hp < hp }
  if (!hurt) proof.push(w + '/' + k) } }
check(!proof.length, 'every weapon can hurt every creature standing beside it' + (proof.length ? ': not ' + [...new Set(proof)].join() : ''))
// The map: every chamber can be reached, and none is a dead end.
let bad = 0, none = 0; for (let i = 0; i < 300; i++) { const m = L.newRun(i * 77, ['spear', 'bow']).map; let on = [0, 1, 2]; m.forEach((row, d) => { if (on.length < row.length) bad++; on = [...new Set(on.flatMap((j) => row[j]?.to || []))].filter((j) => m[d + 1]?.[j]) }); if (!m.slice(1, 4).some((r) => r.some((n) => n.k === 'spring')) || !m[2].some((n) => n.k === 'memory')) none++ }
check(!bad && !none, '300 maps: every chamber reachable, a memory and a spring in every act')
process.exit(fails ? 1 : 0)
