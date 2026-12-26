// Lightning needs water or fuel, and a quake needs a slope: neither hurts anything by itself.
import * as H from '../breakwater/home.js'
import { simulate, ground, N, M } from '../breakwater/sim.js'
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++ }
const field = (shape, foes) => { const { R, S } = H.newHome(5, 0, 'tide'); S.builds = []; for (let i = 0; i < M; i++) { const [g, w, v] = shape(i % N, (i / N) | 0); S.g[i] = g; S.w[i] = w; S.v[i] = v; S.r[i] = S.f[i] = S.l[i] = S.c[i] = S.fx[i] = S.fy[i] = 0 } S.springs = []; S.goal = 'toy'; S.turns = 99; S.script = []; S.builds.push({ id: S.uid++, k: 'light', x: 100, y: 100, z: 8, hp: 9, max: 9 }); for (const [kind, x, y] of foes) S.things.push({ id: S.uid++, foe: true, k: kind, x, y, z: ground(S, x, y), vz: 0, vx: 0, vy: 0, hp: 4, max: 4, ang: 0, cd: 9, wet: 0, burn: 0, ice: 0, st: 0 }); return S }
const cast = (S, id, x, y) => { const q = simulate(S, [{ id, up: false, cost: 0, pts: [[x, y]] }], { frames: false }), n = {}; for (const e of q.ev) if (e.type === 'hurt') (n[e.why] ||= []).push(e.id); return { q, n, first: q.ev.filter((e) => e.type === 'hurt' && e.t < 0.7) } }
const flat = () => [8, 0, 0], pond = (x, y) => (Math.hypot(x - 60, y - 60) < 9 ? [7, 1, 0] : [8, 0, 0]), wood = (x, y) => [8, 0, Math.hypot(x - 60, y - 60) < 9 ? 1 : 0], cliff = (x) => [x < 60 ? 8 : 13, 0, 0]
{ const a = cast(field(flat, [['stilt', 60, 60]]), 'spark', 60, 60); ok(!a.n.lightning, 'lightning on dry ground strikes nobody') }
{ const a = cast(field(pond, [['stilt', 56, 60], ['stilt', 64, 62], ['stilt', 75, 60]]), 'spark', 60, 58); ok(a.n.lightning?.length === 2, `in a pond it reaches the two in the water, not the one beside it (${a.n.lightning?.length})`) }
{ const a = cast(field(wood, [['stilt', 60, 62]]), 'spark', 60, 60); ok((a.n.fire || []).length, 'in a forest it starts a fire, and the fire burns them') }
{ const a = cast(field(flat, [['stilt', 60, 60]]), 'quake', 60, 60); ok(!Object.keys(a.n).length, 'a quake on the flat hurts nobody') }
{ const a = cast(field(cliff, [['stilt', 57.5, 60], ['stilt', 53, 60]]), 'quake', 58, 60); ok(a.n.slide?.length === 1, `under a cliff it buries the one below it, not the one standing clear (${a.n.slide?.length || 0})`) }
{ const S = field(flat, [['stilt', 60, 60]]), q = simulate(S, [{ id: 'ridge', up: false, cost: 0, pts: [[55, 63], [65, 63]] }, { id: 'quake', up: false, cost: 0, pts: [[60, 61]] }], { frames: false }); ok(q.ev.some((e) => e.type === 'hurt' && e.why === 'slide'), 'raise a ridge, then bring it down on them') }
process.exit(fails ? 1 : 0)
