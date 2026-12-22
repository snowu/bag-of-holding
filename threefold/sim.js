// Threefold's rules, free of drawing and timing so the game, the solver and the
// tests share them. A room is a start state. Each beat every living self acts
// (oldest first), then the enemies' declared blows land, then enemies move or
// declare the next blow. Everything is deterministic: replaying the same actions
// always gives the same night.
export const N = 7
export const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]]
export const ASPECTS = {
  edge: { name: 'Edge', color: '#7fe3d0', hp: 1, cd: 3, dirs: true, skill: 'Dash', text: 'Dash up to 3 tiles, cutting everything you pass through.' },
  reach: { name: 'Reach', color: '#ffb86b', hp: 1, cd: 3, dirs: true, skill: 'Shot', text: 'Shoot the first enemy in a line for 2.' },
  ward: { name: 'Ward', color: '#ff7ea8', hp: 2, cd: 4, dirs: false, skill: 'Beckon', text: 'Every enemy comes for you for 2 beats, and nothing hurts you on this one. Your strikes shove.' },
  ember: { name: 'Ember', color: '#ff6a4a', hp: 1, cd: 3, dirs: false, skill: 'Charge', text: 'Leave a charge underfoot. Two beats later it blows for 2, one tile each way.' },
  hook: { name: 'Hook', color: '#a99bff', hp: 1, cd: 2, dirs: true, skill: 'Haul', text: 'Drag the first enemy in a line up to you and daze it.' },
}
export const FOES = {
  husk: { name: 'Husk', hp: 1, cost: 1, text: 'Walks up, raises an arm, strikes the tile you were on.' },
  needle: { name: 'Needle', hp: 1, cost: 1.6, text: 'Aims down a row or column. The bolt hits the first thing in its way, friend or not.' },
  maul: { name: 'Maul', hp: 3, cost: 2.4, text: 'Slow. Smashes all eight tiles around it.' },
  mirror: { name: 'Mirror', hp: 2, cost: 2.2, text: 'Faces the nearest self and cannot be hurt from that side. Come from two sides at once.' },
  twin: { name: 'Twin', hp: 1, cost: 1.5, pair: true, text: 'Gets back up unless its twin falls within a beat of it.' },
  caller: { name: 'Caller', hp: 1, cost: 2, text: 'Calls a husk every third beat.' },
  hour: { name: 'The Hour', hp: 9, cost: 9, text: 'Its hands sweep round the room. It never moves. It never stops.' },
}
export const BOONS = [
  { id: 'dash4', for: 'edge', name: 'Long Edge', text: 'Dash reaches 5 tiles.' },
  { id: 'dashcd', for: 'edge', name: 'Quick Edge', text: 'Dash recharges 1 beat faster.' },
  { id: 'cleave', for: 'edge', name: 'Cleave', text: 'Edge strikes hit for 2.' },
  { id: 'pierce', for: 'reach', name: 'Through and Through', text: 'Shots pierce everything in line.' },
  { id: 'shotcd', for: 'reach', name: 'Quick Hands', text: 'Shot recharges 1 beat faster.' },
  { id: 'thorns', for: 'ward', name: 'Thorns', text: 'Whatever strikes Ward takes 1.' },
  { id: 'stout', for: 'ward', name: 'Stout', text: 'Ward has 1 more health.' },
  { id: 'shove', for: 'ward', name: 'Shoulder', text: 'Ward shoves 2 tiles and always hurts.' },
  { id: 'bang', for: 'ember', name: 'Big Night', text: 'Charges also blast the diagonals.' },
  { id: 'barb', for: 'hook', name: 'Barbs', text: 'Haul deals 1.' },
  { id: 'beat', name: 'Borrowed Beat', text: 'Every loop is one beat longer.' },
  { id: 'hush', name: 'Hush', text: 'Enemies sleep through the first beat.' },
  { id: 'last', name: 'Last Words', text: 'A self that dies strikes everything beside it for 1.' },
  { id: 'chord', name: 'Chord', text: 'An enemy hurt by two selves on the same beat takes 1 more.' },
  { id: 'scar', name: 'Head Start', text: 'One random enemy in each room starts 1 health down, or dead.' },
]
const key = (x, y) => y * N + x
export const inside = (x, y) => x >= 0 && y >= 0 && x < N && y < N
export function clone(s) { return { ...s, selves: s.selves.map((o) => ({ ...o })), foes: s.foes.map((o) => ({ ...o })), marks: s.marks.slice(), bombs: s.bombs.map((o) => ({ ...o })) } }
const wall = (s, x, y) => !inside(x, y) || s.walls.has(key(x, y))
export const foeAt = (s, x, y) => s.foes.find((f) => f.hp > 0 && !f.down && f.x === x && f.y === y)
export const selfAt = (s, x, y) => s.selves.find((f) => f.hp > 0 && f.x === x && f.y === y)
export const alive = (s) => s.foes.filter((f) => f.hp > 0)
export const cdOf = (s, a) => ASPECTS[a].cd - ((a === 'edge' && s.up.dashcd) || (a === 'reach' && s.up.shotcd) ? 1 : 0)
export const beatsOf = (up) => 7 + (up.beat || 0)

export function addSelf(s, aspect) {
  const a = ASPECTS[aspect]
  s.selves.push({ i: s.selves.length, a: aspect, x: s.start[0], y: s.start[1], hp: a.hp + (aspect === 'ward' && s.up.stout ? 1 : 0), cd: 0, lure: 0, safe: 0 })
  return s
}
// dir: side the blow comes FROM, as a DIR index, or -1 for no side
function hurt(s, f, n, from, by, ev) {
  if (!f || f.hp <= 0 || f.down) return false
  if (f.k === 'mirror' && from >= 0 && f.face === from && !f.daze) { ev.push({ t: 'block', x: f.x, y: f.y }); return false }
  if (s.up.chord && by >= 0 && f.hitBeat === s.beat && f.hitBy !== by && f.hitBy >= 0) n++
  f.hitBeat = s.beat; f.hitBy = by
  f.hp -= n; ev.push({ t: 'hit', x: f.x, y: f.y, n, by })
  if (f.hp <= 0) {
    if (f.k === 'twin') {
      const o = s.foes.find((g) => g !== f && g.pair === f.pair)
      if (o && o.hp > 0 && !o.down) { f.hp = 1; f.down = 2; ev.push({ t: 'down', x: f.x, y: f.y }); return true }
      if (o && o.down) { o.hp = 0; o.down = 0; ev.push({ t: 'die', x: o.x, y: o.y, k: 'twin' }) }
    }
    f.hp = 0; ev.push({ t: 'die', x: f.x, y: f.y, k: f.k, by })
  }
  return true
}
function wound(s, u, f, ev) {
  if (u.hp <= 0) return
  if (u.safe) { ev.push({ t: 'block', x: u.x, y: u.y }); return }
  u.hp--; ev.push({ t: 'wound', x: u.x, y: u.y, i: u.i })
  if (u.a === 'ward' && s.up.thorns && f) hurt(s, f, 1, -1, u.i, ev)
  if (u.hp <= 0) { ev.push({ t: 'fall', x: u.x, y: u.y, i: u.i }); if (s.up.last) for (const [dx, dy] of DIR) hurt(s, foeAt(s, u.x + dx, u.y + dy), 1, -1, u.i, ev) }
}
function shove(s, f, d, n, ev) {
  let moved = 0
  for (; moved < n; moved++) { const x = f.x + DIR[d][0], y = f.y + DIR[d][1]; if (f.k === 'hour' || wall(s, x, y) || foeAt(s, x, y) || selfAt(s, x, y)) break; f.x = x; f.y = y }
  return moved
}
// action: 'w' wait, 'm0'..'m3' step or strike, 's' or 's0'..'s3' skill
function act(s, u, a, ev) {
  if (u.hp <= 0 || !a) return
  u.safe = 0; if (u.cd > 0) u.cd--
  if (a === 'w') return
  const d = +a[1], [dx, dy] = DIR[d] || [0, 0], back = (d + 2) % 4
  if (a[0] === 'm') {
    const x = u.x + dx, y = u.y + dy, f = foeAt(s, x, y)
    if (f) {
      ev.push({ t: 'strike', i: u.i, x: u.x, y: u.y, d })
      if (u.a === 'ward') { const n = s.up.shove ? 2 : 1, m = shove(s, f, d, n, ev); f.daze = Math.max(f.daze || 0, 1); clearMarks(s, f); if (m < n || s.up.shove) hurt(s, f, 1, -1, u.i, ev) } else hurt(s, f, u.a === 'edge' && s.up.cleave ? 2 : 1, back, u.i, ev)
    } else if (!wall(s, x, y)) { u.x = x; u.y = y } else ev.push({ t: 'bump', i: u.i, d })
    return
  }
  if (u.cd > 0) { ev.push({ t: 'fizzle', x: u.x, y: u.y }); return }
  u.cd = cdOf(s, u.a) + 0
  if (u.a === 'edge') {
    const max = s.up.dash4 ? 5 : 3; let end = 0
    for (let k = 1; k <= max; k++) { const x = u.x + dx * k, y = u.y + dy * k; if (wall(s, x, y)) break; if (!foeAt(s, x, y)) end = k }
    ev.push({ t: 'dash', i: u.i, x: u.x, y: u.y, x2: u.x + dx * end, y2: u.y + dy * end })
    for (let k = 1; k < end; k++) hurt(s, foeAt(s, u.x + dx * k, u.y + dy * k), 1 + (s.up.cleave ? 1 : 0), back, u.i, ev)
    u.x += dx * end; u.y += dy * end
  } else if (u.a === 'reach') {
    let x = u.x, y = u.y, hit = false
    for (;;) { x += dx; y += dy; if (wall(s, x, y)) break; const f = foeAt(s, x, y); if (f) { hurt(s, f, 2, back, u.i, ev); hit = true; if (!s.up.pierce) break } }
    ev.push({ t: 'shot', i: u.i, x: u.x, y: u.y, x2: hit && !s.up.pierce ? x : x - dx, y2: hit && !s.up.pierce ? y : y - dy })
  } else if (u.a === 'ward') { u.lure = 2; u.safe = 1; ev.push({ t: 'lure', x: u.x, y: u.y }) }
  else if (u.a === 'ember') { s.bombs.push({ x: u.x, y: u.y, n: 2, i: u.i }); ev.push({ t: 'lay', x: u.x, y: u.y }) }
  else if (u.a === 'hook') {
    let x = u.x, y = u.y, f = null
    for (;;) { x += dx; y += dy; if (wall(s, x, y)) break; if ((f = foeAt(s, x, y))) break }
    ev.push({ t: 'haul', i: u.i, x: u.x, y: u.y, x2: x, y2: y })
    if (f && f.k !== 'hour') { f.x = u.x + dx; f.y = u.y + dy; f.daze = 1; clearMarks(s, f); if (s.up.barb) hurt(s, f, 1, -1, u.i, ev) }
  }
}
function clearMarks(s, f) { s.marks = s.marks.filter((m) => m.f !== f.id); f.aim = false }
function nearest(s, f) {
  let best = null, bd = 99
  for (const u of s.selves) { if (u.hp <= 0) continue; const d = Math.abs(u.x - f.x) + Math.abs(u.y - f.y) - (u.lure ? 50 : 0); if (d < bd) { bd = d; best = u } }
  return best
}
const distBuf = new Int8Array(N * N), queue = new Int8Array(N * N)
function flow(s, x, y) { // distances to (x,y) around walls
  distBuf.fill(99); let a = 0, b = 0; distBuf[key(x, y)] = 0; queue[b++] = key(x, y)
  while (a < b) { const k = queue[a++], cx = k % N, cy = (k / N) | 0; for (const [dx, dy] of DIR) { const X = cx + dx, Y = cy + dy; if (wall(s, X, Y)) continue; const q = key(X, Y); if (distBuf[q] === 99) { distBuf[q] = distBuf[k] + 1; queue[b++] = q } } }
  return distBuf
}
const faceTo = (f, u) => { const dx = u.x - f.x, dy = u.y - f.y; return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0) }
const HAND = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]]
function foeTurn(s, f, ev) {
  if (f.hp <= 0 || f.down) return
  if (f.daze) { f.daze--; return }
  const u = nearest(s, f); if (!u) return
  if (f.k === 'hour') {
    f.n = (f.n || 0) + 1
    const arms = f.hp <= 4 ? [f.n, f.n + 4, f.n + 2] : [f.n, f.n + 4]
    for (const h of arms) { const [dx, dy] = HAND[h % 8]; for (let k = 1; k <= 4; k++) { const x = f.x + dx * k, y = f.y + dy * k; if (!inside(x, y)) break; s.marks.push({ x, y, f: f.id }) } }
    return
  }
  f.face = faceTo(f, u)
  if (f.k === 'caller') { f.n = (f.n || 0) + 1; if (f.n % 3 === 0) for (const [dx, dy] of DIR) { const x = f.x + dx, y = f.y + dy; if (!wall(s, x, y) && !foeAt(s, x, y) && !selfAt(s, x, y)) { s.foes.push({ id: s.nid++, k: 'husk', x, y, hp: 1, max: 1, face: 2, daze: 0 }); ev.push({ t: 'call', x, y }); break } } }
  const dx = u.x - f.x, dy = u.y - f.y, man = Math.abs(dx) + Math.abs(dy)
  if (f.k === 'needle' && (dx === 0 || dy === 0) && man > 0) {
    const d = faceTo(f, u); let ok = true
    for (let k = 1; k < man; k++) if (wall(s, f.x + DIR[d][0] * k, f.y + DIR[d][1] * k)) ok = false
    if (ok) { f.aim = true; for (let k = 1; ; k++) { const x = f.x + DIR[d][0] * k, y = f.y + DIR[d][1] * k; if (wall(s, x, y)) break; s.marks.push({ x, y, f: f.id, line: k, d }) } return }
  } else if (f.k === 'maul') {
    if (Math.max(Math.abs(dx), Math.abs(dy)) <= 1) { for (const [hx, hy] of HAND) if (!wall(s, f.x + hx, f.y + hy)) s.marks.push({ x: f.x + hx, y: f.y + hy, f: f.id }); f.aim = true; return }
    f.n = (f.n || 0) + 1; if (f.n % 2 === 0) return
  } else if (f.k !== 'needle' && f.k !== 'caller' && man === 1) { s.marks.push({ x: u.x, y: u.y, f: f.id }); f.aim = true; return }
  // walk
  const D = flow(s, u.x, u.y); let best = null, bs = f.k === 'caller' ? -D[key(f.x, f.y)] : D[key(f.x, f.y)]
  for (let d = 0; d < 4; d++) {
    const x = f.x + DIR[d][0], y = f.y + DIR[d][1]
    if (wall(s, x, y) || foeAt(s, x, y) || selfAt(s, x, y) || s.foes.some((g) => g.down && g.x === x && g.y === y)) continue
    let v = D[key(x, y)]; if (f.k === 'caller') v = -Math.min(4, v); if (f.k === 'needle') v = (x === u.x || y === u.y ? 0 : 3) + Math.abs(v - 3) * 0.5
    if (f.k === 'needle' && best === null) bs = 99
    if (v < bs) { bs = v; best = [x, y] }
  }
  if (best) { f.x = best[0]; f.y = best[1]; f.face = faceTo(f, u) }
}
// Advance one beat. acts[i] is self i's action. Returns the events, for drawing.
export function beat(s, acts) {
  const ev = []
  for (const u of s.selves) act(s, u, acts[u.i], ev)
  for (const b of s.bombs) b.n--
  for (const b of s.bombs) if (b.n <= 0) {
    ev.push({ t: 'boom', x: b.x, y: b.y })
    const area = [[0, 0], ...(s.up.bang ? HAND : DIR)]
    for (const [dx, dy] of area) { const x = b.x + dx, y = b.y + dy; hurt(s, foeAt(s, x, y), 2, -1, b.i, ev); for (const u of s.selves) if (u.hp > 0 && u.x === x && u.y === y) wound(s, u, null, ev) }
  }
  s.bombs = s.bombs.filter((b) => b.n > 0)
  // declared blows land
  const marks = s.marks; s.marks = []
  const spent = new Set()
  for (const m of marks) {
    const f = s.foes.find((g) => g.id === m.f)
    if (!f || f.hp <= 0 || f.down || f.daze || spent.has(m.f)) continue
    const from = m.line ? (m.d + 2) % 4 : -1
    const us = s.selves.filter((u) => u.hp > 0 && u.x === m.x && u.y === m.y), g = foeAt(s, m.x, m.y)
    if (!m.line) ev.push({ t: 'blow', x: m.x, y: m.y, k: f.k, fx: f.x, fy: f.y })
    for (const u of us) wound(s, u, f, ev)
    if (g && g !== f) hurt(s, g, 1, from, -1, ev)
    if (m.line && (us.length || g)) { spent.add(m.f); ev.push({ t: 'bolt', x: f.x, y: f.y, x2: m.x, y2: m.y }) }
    else if (m.line && !marks.some((o) => o.f === m.f && o.line > m.line)) ev.push({ t: 'bolt', x: f.x, y: f.y, x2: m.x, y2: m.y })
  }
  for (const f of s.foes) f.aim = false
  for (const f of s.foes) if (f.down) { f.down--; if (!f.down) { if (foeAt(s, f.x, f.y) || selfAt(s, f.x, f.y)) f.down = 1; else ev.push({ t: 'rise', x: f.x, y: f.y }) } }
  if (!(s.up.hush && s.beat === 0)) for (const f of s.foes.slice()) foeTurn(s, f, ev)
  for (const u of s.selves) if (u.lure) u.lure--
  s.beat++
  return ev
}
export const won = (s) => s.foes.every((f) => f.hp <= 0)
export const lostSelf = (s) => { const u = s.selves[s.selves.length - 1]; return !u || u.hp <= 0 }

// ---------- rooms ----------
export function rng(seed) { let a = seed >>> 0; const f = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }; f.pick = (l) => l[Math.floor(f() * l.length)]; return f }
export function makeRoom(seed, budget, pool, up, boss) {
  const r = rng(seed)
  for (;;) {
    const s = { walls: new Set(), selves: [], foes: [], marks: [], bombs: [], beat: 0, nid: 1, up, start: [3, 6], budget }
    const nw = boss ? 4 : 3 + Math.floor(r() * 6), sym = r() < 0.7
    for (let i = 0; i < nw; i++) { const x = Math.floor(r() * N), y = Math.floor(r() * (N - 2)) + (boss ? 0 : 0); if (boss && Math.max(Math.abs(x - 3), Math.abs(y - 3)) < 3) continue; s.walls.add(key(x, y)); if (sym) s.walls.add(key(N - 1 - x, y)) }
    const D = flow(s, 3, 6).slice(); let open = 0
    for (let k = 0; k < N * N; k++) if (!s.walls.has(k)) { if (D[k] === 99) s.walls.add(k); else open++ }
    if (open < 32 || s.walls.has(key(3, 6))) continue
    const spots = []; for (let k = 0; k < N * N; k++) if (!s.walls.has(k) && D[k] >= 4) spots.push([k % N, (k / N) | 0])
    const put = (k, at, extra) => { const f = { id: s.nid++, k, x: at[0], y: at[1], hp: FOES[k].hp, max: FOES[k].hp, face: 2, daze: 0, ...extra }; s.foes.push(f); return f }
    const spot = () => { const i = Math.floor(r() * spots.length); return spots.splice(i, 1)[0] }
    if (boss) { put('hour', [3, 3], { hp: boss, max: boss }); for (let i = spots.length - 1; i >= 0; i--) if (spots[i][0] === 3 && spots[i][1] === 3) spots.splice(i, 1) }
    let b = budget
    while (b >= 1 && spots.length > 3 && s.foes.length < 8) {
      const opts = pool.filter((k) => FOES[k].cost * (FOES[k].pair ? 2 : 1) <= b + 0.3 && !(k === 'caller' && s.foes.some((f) => f.k === 'caller')) && !(k === 'twin' && s.foes.some((f) => f.k === 'twin')))
      if (!opts.length) break
      const k = r.pick(opts); b -= FOES[k].cost * (FOES[k].pair ? 2 : 1)
      if (FOES[k].pair) { const p = s.nid; put(k, spot(), { pair: p }); put(k, spot(), { pair: p }) } else put(k, spot())
    }
    if (up.scar && s.foes.length > 1) { const f = r.pick(s.foes); f.hp--; if (f.hp <= 0) s.foes = s.foes.filter((g) => g !== f && !(f.pair && g.pair === f.pair && (g.pair = 0))) }
    return s
  }
}

// ---------- solver: beam search over one self at a time ----------
function acts(u) { const A = ['m0', 'm1', 'm2', 'm3', 'w']; if (u.cd <= 1) { if (ASPECTS[u.a].dirs) A.push('s0', 's1', 's2', 's3'); else A.push('s') } return A }
function score(s) {
  let v = 0; const u = s.selves[s.selves.length - 1]
  for (const f of s.foes) if (f.hp > 0) { v += 12 + f.hp * 9 - (f.down ? 6 : 0); if (u && u.hp > 0) v += Math.min(8, Math.abs(f.x - u.x) + Math.abs(f.y - u.y)) * 0.35 }
  if (u && u.hp <= 0) v += 7
  if (u && u.hp > 0 && s.marks.some((m) => m.x === u.x && m.y === u.y)) v += 2
  return v
}
function sig(s) { let h = ''; for (const u of s.selves) h += u.hp > 0 ? u.x + '.' + u.y + '.' + u.cd + ';' : 'x;'; for (const f of s.foes) if (f.hp > 0) h += f.x + ',' + f.y + ',' + f.hp + (f.down || '') + (f.daze || '') + ';'; return h + s.marks.length }
function beam(room, recs, order, width, T, jitter) {
  const s0 = clone(room); s0.selves = []; for (const a of order) addSelf(s0, a)
  const me = order.length - 1; let live = [{ s: s0, rec: [] }], best = null; const ends = []
  for (let b = 0; b < T; b++) {
    const next = new Map()
    for (const n of live) for (const a of n.s.selves[me].hp > 0 ? acts(n.s.selves[me]) : ['w']) {
      const s = clone(n.s), al = recs.map((r) => r[b]); al[me] = a
      beat(s, al); const rec = [...n.rec, a]
      if (won(s)) return { win: true, rec }
      const g = sig(s), v = score(s) + jitter() * 1.5
      const old = next.get(g); if (!old || old.v > v) next.set(g, { s, rec, v })
    }
    live = [...next.values()].sort((a, b) => a.v - b.v).slice(0, width)
    if (!live.length) break
  }
  for (const n of live.slice(0, 5)) ends.push(n)
  return { win: false, ends, best }
}
// Returns {selves, order, recs} for the fewest selves found, or null.
export function solve(room, roster, width = 26, seed = 1) {
  const T = beatsOf(room.up), j = rng(seed)
  let front = [{ order: [], recs: [] }]
  for (let k = 0; k < Math.min(3, roster.length); k++) {
    const next = []
    for (const f of front) for (const a of roster) {
      if (f.order.includes(a)) continue
      const order = [...f.order, a], r = beam(room, f.recs, order, width, T, j)
      if (r.win) return { selves: k + 1, order, recs: [...f.recs, r.rec] }
      for (const e of r.ends) next.push({ order, recs: [...f.recs, e.rec], v: e.v })
    }
    front = next.sort((a, b) => a.v - b.v).slice(0, 5)
  }
  return null
}
