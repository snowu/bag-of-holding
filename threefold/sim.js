// Threefold's rules, free of drawing and timing so the game, the solver and the
// tests share them. A room is a start state. Each beat every living self acts
// (oldest first), then charges go off, then declared blows land, then enemies
// move or declare the next blow. Everything is deterministic: replaying the same
// actions always gives the same minute.
export const N = 7
export const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]]
const HAND = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]]
// tile codes in s.g
export const FLOOR = 0, WALL = 1, PIT = 2, CRACK = 3, SHUT = 4, OPEN = 5, BELL = 6
export const HEAT = 4 // beats a self can hold the flame
export const ASPECTS = {
  edge: { name: 'Edge', color: '#7fe3d0', hp: 1, cd: 3, dirs: true, skill: 'Dash', text: 'Dash up to 3 tiles, cutting everything you pass through.' },
  reach: { name: 'Reach', color: '#ffb86b', hp: 1, cd: 3, dirs: true, skill: 'Shot', text: 'Shoot the first thing in a line for 2. Rings bells too.' },
  ward: { name: 'Ward', color: '#ff7ea8', hp: 2, cd: 4, dirs: false, skill: 'Beckon', text: 'Every enemy comes for you for 2 beats, and nothing hurts you on this one. Your strikes shove.' },
  ember: { name: 'Ember', color: '#ff6a4a', hp: 1, cd: 3, dirs: false, skill: 'Charge', text: 'Leave a charge underfoot. Two beats later it blows for 2, one tile each way.' },
  hook: { name: 'Hook', color: '#a99bff', hp: 1, cd: 2, dirs: true, skill: 'Haul', text: 'Drag the first enemy in a line up to you and daze it.' },
  veil: { name: 'Veil', color: '#6fb1ff', hp: 1, cd: 2, dirs: true, skill: 'Swap', text: 'Trade places with the first enemy or self in a line. Blows already raised still land.' },
  still: { name: 'Still', color: '#e6edf7', hp: 1, cd: 5, dirs: false, skill: 'Hold', text: 'No enemy moves or strikes this beat. Raised blows hang in the air.' },
  choir: { name: 'Choir', color: '#ffe066', hp: 1, cd: 3, dirs: false, skill: 'Encore', text: 'Every self that acted before you this beat does it again. Send Choir late.' },
}
export const FOES = {
  husk: { name: 'Husk', hp: 1, cost: 1, text: 'Walks up, raises an arm, strikes the tile you were on.' },
  needle: { name: 'Needle', hp: 1, cost: 1.6, text: 'Aims down a row or column. The bolt hits the first thing in its way, friend or not.' },
  maul: { name: 'Maul', hp: 3, cost: 2.4, text: 'Slow. Smashes all eight tiles around it.' },
  mirror: { name: 'Mirror', hp: 2, cost: 2.2, text: 'Faces the nearest self and cannot be hurt from that side. Come from two sides at once.' },
  twin: { name: 'Twin', hp: 1, cost: 1.5, pair: true, text: 'Gets back up unless its twin falls within a beat of it.' },
  caller: { name: 'Caller', hp: 1, cost: 2, one: true, text: 'Keeps away. Calls a husk every third beat.' },
  grudge: { name: 'Grudge', hp: 2, cost: 1.8, text: 'Hunts only the oldest self in the room, whoever else is near. Lead it by the nose.' },
  flicker: { name: 'Flicker', hp: 1, cost: 1.6, text: 'Only half here. You can hurt it on every other beat, when it is solid.' },
  lantern: { name: 'Lantern', hp: 2, cost: 2, one: true, text: 'Harmless. But nothing beside it can be hurt while it burns.' },
  fuse: { name: 'Fuse', hp: 1, cost: 1.5, text: 'One beat after it dies, it blows for 2 on all eight tiles around it. Everyone is included.' },
  hour: { name: 'The Hour', hp: 9, boss: true, text: 'Its hands sweep round the room. It never moves. It never stops.' },
  under: { name: 'The Understudy', hp: 9, boss: true, text: 'Does whatever your first self does, turned about. When that one uses a skill, it smashes everything near it.' },
  midnight: { name: 'Midnight', hp: 12, boss: true, text: 'One blow only makes it ring. Two selves on the same beat make it crack.' },
}
export const GOALS = {
  slay: { name: 'Hunt', icon: '⚔', text: 'Put every enemy down before the minute is spent.' },
  bells: { name: 'Bells', icon: '🔔', text: 'Ring every bell on the same beat. Walk into a bell to ring it.' },
  flame: { name: 'Relay', icon: '🔥', text: 'Carry the flame to the altar. It burns whoever holds it past 3 steps, and no self may hold it twice. Walk into the holder to take it.' },
  boss: { name: 'Boss', icon: '☠', text: '' },
}
export const BOONS = [
  { id: 'dash4', for: 'edge', name: 'Long Edge', text: 'Dash reaches 5 tiles.' },
  { id: 'cleave', for: 'edge', name: 'Cleave', text: 'Edge strikes and dashes hit for 1 more.' },
  { id: 'slip', for: 'edge', name: 'Slipstream', text: 'Nothing hurts Edge on a beat it dashes.' },
  { id: 'pierce', for: 'reach', name: 'Through and Through', text: 'Shots pierce everything in line.' },
  { id: 'pin', for: 'reach', name: 'Pinned', text: 'Shots daze whatever they hit.' },
  { id: 'thorns', for: 'ward', name: 'Thorns', text: 'Whatever strikes Ward takes 1.' },
  { id: 'stout', for: 'ward', name: 'Stout', text: 'Ward has 1 more health.' },
  { id: 'shove', for: 'ward', name: 'Shoulder', text: 'Ward shoves 2 tiles and always hurts.' },
  { id: 'bang', for: 'ember', name: 'Big Night', text: 'Charges also blast the diagonals.' },
  { id: 'cool', for: 'ember', name: 'Cool Ash', text: 'Charges never hurt your own selves.' },
  { id: 'barb', for: 'hook', name: 'Barbs', text: 'Haul deals 1.' },
  { id: 'reel', for: 'hook', name: 'Reel In', text: 'Haul at an empty line and it pulls you to the wall instead.' },
  { id: 'cut', for: 'veil', name: 'Parting Cut', text: 'Swapping with an enemy deals 1.' },
  { id: 'long', for: 'still', name: 'Long Breath', text: 'Hold lasts 2 beats.' },
  { id: 'loud', for: 'choir', name: 'Fortissimo', text: 'Encore strikes hit for 1 more.' },
  { id: 'quick', name: 'Quick Hands', text: 'Every skill recharges 1 beat faster.' },
  { id: 'beat', name: 'Borrowed Beat', text: 'Every loop is one beat longer.', max: 2 },
  { id: 'hush', name: 'Hush', text: 'Enemies sleep through the first beat.' },
  { id: 'last', name: 'Last Words', text: 'A self that falls strikes everything beside it for 1.' },
  { id: 'loudly', name: 'Resonance', text: 'Chords hit for 1 more.' },
  { id: 'crowd', name: 'Safe in Company', text: 'Selves sharing a tile cannot be hurt.' },
  { id: 'elder', name: 'Eldest', text: 'Your first self has 1 more health.' },
  { id: 'youth', name: 'Youngest', text: 'Your third self strikes for 1 more.' },
  { id: 'rest', name: 'Catch Your Breath', text: 'Waiting recharges skills by 1 extra beat.' },
  { id: 'glove', name: 'Oven Glove', text: 'The flame can be held 1 beat longer.' },
  { id: 'scar', name: 'Head Start', text: 'One enemy in each room starts 1 health down, or gone.' },
  { id: 'gild', name: 'Gilded Hands', text: 'Every room pays 2 more sand.' },
]
export const key = (x, y) => y * N + x
export const inside = (x, y) => x >= 0 && y >= 0 && x < N && y < N
export const at = (s, x, y) => (inside(x, y) ? s.g[key(x, y)] : WALL)
export function clone(s) {
  return { ...s, g: s.g.slice(), selves: s.selves.map((o) => ({ ...o })), foes: s.foes.map((o) => ({ ...o })), marks: s.marks.slice(), bombs: s.bombs.length ? s.bombs.map((o) => ({ ...o })) : [], bells: s.bells.length ? s.bells.map((o) => ({ ...o })) : s.bells, flame: s.flame && { ...s.flame }, did: s.did.slice() }
}
export const pack = (s) => ({ ...s, g: Array.from(s.g), h: Array.from(s.h) })
export const unpack = (s) => ({ ...s, g: Uint8Array.from(s.g), h: Uint8Array.from(s.h || new Uint8Array(N * N)) })
// Ledges. Nobody climbs alone: a self goes up only from a tile it shares with another
// self, which gives it a boost. Going down is free.
export const hi = (s, x, y) => (inside(x, y) ? s.h[key(x, y)] : 0)
export const lifted = (s, u) => s.selves.some((o) => o !== u && o.hp > 0 && o.x === u.x && o.y === u.y)
export const reachOf = (s, u) => hi(s, u.x, u.y) + (lifted(s, u) ? 1 : 0)
const solid = (s, x, y) => { const c = at(s, x, y); return c === WALL || c === SHUT || c === BELL }
export const barred = (s, x, y) => { const c = at(s, x, y); return c === WALL || c === SHUT || c === BELL || c === PIT }
export const foeAt = (s, x, y) => s.foes.find((f) => f.hp > 0 && !f.down && f.x === x && f.y === y)
export const selfAt = (s, x, y) => s.selves.find((f) => f.hp > 0 && f.x === x && f.y === y)
export const cdOf = (s, a) => ASPECTS[a].cd - (s.up.quick ? 1 : 0)
export const heatOf = (up) => HEAT + (up.glove ? 1 : 0)
export const flickerSolid = (s, f) => (s.beat + f.id) % 2 === 0

export function addSelf(s, aspect) {
  const i = s.selves.length
  s.selves.push({ i, a: aspect, x: s.start[0], y: s.start[1], hp: ASPECTS[aspect].hp + (aspect === 'ward' && s.up.stout ? 1 : 0) + (i === 0 && s.up.elder ? 1 : 0), cd: 0, lure: 0, safe: 0 })
  s.did.push(null)
  return s
}
// Anything standing on a plate holds its gate; nothing can be shut in a doorway.
function gates(s) {
  if (!s.gates.length) return
  for (const t of s.gates) {
    const held = s.plates.some((p) => p.g === t.g && (selfAt(s, p.x, p.y) || foeAt(s, p.x, p.y)))
    s.g[key(t.x, t.y)] = held || selfAt(s, t.x, t.y) || foeAt(s, t.x, t.y) ? OPEN : SHUT
  }
}
function leave(s, x, y, ev) { const k = key(x, y); if (s.g[k] === CRACK && !selfAt(s, x, y) && !foeAt(s, x, y)) { s.g[k] = PIT; ev.push({ t: 'crumble', x, y }) } }
function move(s, u, x, y, ev) { const X = u.x, Y = u.y; u.x = x; u.y = y; if (X !== x || Y !== y) leave(s, X, Y, ev) }
function ring(s, x, y, by, ev) { const b = s.bells.find((o) => o.x === x && o.y === y); if (b) { b.r = s.beat; ev.push({ t: 'ring', x, y, by }) } }
function die(s, f, by, ev, x = f.x, y = f.y) {
  f.hp = 0; f.down = 0; ev.push({ t: 'die', x, y, k: f.k, by })
  if (f.k === 'fuse') s.bombs.push({ x, y, n: s.fin ? 1 : 2, i: by, all: 1 })
}
// from: side the blow comes FROM, as a DIR index, or -1 for no side
function hurt(s, f, n, from, by, ev) {
  if (!f || f.hp <= 0 || f.down) return false
  if (f.k === 'mirror' && from >= 0 && f.face === from && !f.daze) { ev.push({ t: 'block', x: f.x, y: f.y }); return false }
  if (f.k === 'flicker' && !flickerSolid(s, f)) { ev.push({ t: 'miss', x: f.x, y: f.y }); return false }
  if (f.k !== 'lantern' && s.foes.some((g) => g.k === 'lantern' && g.hp > 0 && Math.max(Math.abs(g.x - f.x), Math.abs(g.y - f.y)) === 1)) { ev.push({ t: 'shade', x: f.x, y: f.y }); return false }
  // a chord: another self already hit this one on this beat
  const bit = by >= 0 ? 1 << by : 0; if (f.hb !== s.beat) { f.hb = s.beat; f.hm = 0 }
  const chord = bit && f.hm && !(f.hm & bit); f.hm |= bit
  if (chord) { n += 1 + (s.up.loudly ? 1 : 0); s.chords++; ev.push({ t: 'chord', x: f.x, y: f.y }) }
  if (f.k === 'midnight') { if (!chord) { ev.push({ t: 'toll', x: f.x, y: f.y }); return false } n++ }
  f.hp -= n; ev.push({ t: 'hit', x: f.x, y: f.y, n, by })
  if (f.hp <= 0) {
    if (f.k === 'twin') {
      const o = s.foes.find((g) => g !== f && g.pair === f.pair)
      if (o && o.hp > 0 && !o.down) { f.hp = 1; f.down = 2; ev.push({ t: 'down', x: f.x, y: f.y }); return true }
      if (o && o.down) die(s, o, by, ev)
    }
    die(s, f, by, ev)
  }
  return true
}
function wound(s, u, f, ev) {
  if (u.hp <= 0) return
  if (u.safe || (s.up.crowd && s.selves.some((o) => o !== u && o.hp > 0 && o.x === u.x && o.y === u.y))) { ev.push({ t: 'block', x: u.x, y: u.y }); return }
  u.hp--; ev.push({ t: 'wound', x: u.x, y: u.y, i: u.i })
  if (u.a === 'ward' && s.up.thorns && f) hurt(s, f, 1, -1, u.i, ev)
  if (u.hp <= 0) {
    ev.push({ t: 'fall', x: u.x, y: u.y, i: u.i }); if (s.flame && s.flame.by === u.i) s.flame.by = -1
    if (s.up.last) for (const [dx, dy] of DIR) hurt(s, foeAt(s, u.x + dx, u.y + dy), 1, -1, u.i, ev)
  }
}
const heavy = (f) => FOES[f.k].boss
function tumble(s, f, by, ev) { ev.push({ t: 'drop', x: f.x, y: f.y }); hurt(s, f, 1, -1, by, ev); if (f.hp > 0 && !heavy(f)) { f.daze = Math.max(f.daze || 0, 1); clearMarks(s, f) } }
function shove(s, f, d, n, ev) { // returns tiles moved; a pit ends it
  let moved = 0
  for (; moved < n; moved++) {
    const x = f.x + DIR[d][0], y = f.y + DIR[d][1]
    if (heavy(f) || solid(s, x, y) || foeAt(s, x, y) || selfAt(s, x, y)) break
    if (hi(s, x, y) > hi(s, f.x, f.y)) break
    if (at(s, x, y) === PIT) { const X = f.x, Y = f.y; f.x = x; f.y = y; ev.push({ t: 'plunge', x, y }); die(s, f, -1, ev); leave(s, X, Y, ev); return n }
    const drop = hi(s, f.x, f.y) > hi(s, x, y); move(s, f, x, y, ev)
    if (drop) { tumble(s, f, -1, ev); return n }
  }
  return moved
}
function clearMarks(s, f) { s.marks = s.marks.filter((m) => m.f !== f.id); f.aim = false }
function flameTouch(s, u, ev) { // pick it up, or take it from whoever is on this tile
  const l = s.flame; if (!l || u.hp <= 0) return
  if (l.by !== u.i && !(l.had & (1 << u.i))) {
    const o = l.by >= 0 ? s.selves[l.by] : l
    if (o.x === u.x && o.y === u.y) { l.by = u.i; l.had |= 1 << u.i; l.heat = 0; ev.push({ t: 'take', x: u.x, y: u.y, by: u.i }) }
  }
  if (l.by === u.i) { l.x = u.x; l.y = u.y; if (s.altar[0] === u.x && s.altar[1] === u.y) { s.done = true; ev.push({ t: 'lit', x: u.x, y: u.y }) } }
}
// action: 'w' wait, 'm0'..'m3' step or strike, 's' or 's0'..'s3' skill. free: an encore.
export function act(s, i, a, ev, free) {
  const u = s.selves[i]; if (!free) s.did[i] = a
  if (u.hp <= 0 || !a || s.done) return
  if (!free) { u.safe = 0; if (u.cd > 0) u.cd--; if (a === 'w' && s.up.rest && u.cd > 0) u.cd-- }
  if (a !== 'w') deed(s, u, a, ev, free)
  gates(s); flameTouch(s, u, ev)
}
function deed(s, u, a, ev, free) {
  const d = +a[1], [dx, dy] = DIR[d] || [0, 0], back = (d + 2) % 4, H = reachOf(s, u); let plus = (free && s.up.loud ? 1 : 0) + (u.i === 2 && s.up.youth ? 1 : 0)
  if (a[0] === 'm') {
    const x = u.x + dx, y = u.y + dy, f = foeAt(s, x, y)
    if (hi(s, x, y) > H && at(s, x, y) !== WALL) { ev.push({ t: 'high', i: u.i, x, y, d }); return }
    if (hi(s, u.x, u.y) > hi(s, x, y)) plus++ // from above
    if (f) {
      ev.push({ t: 'strike', i: u.i, x: u.x, y: u.y, d })
      if (u.a === 'ward') { const n = s.up.shove ? 2 : 1, m = shove(s, f, d, n, ev); if (f.hp > 0) { if (!heavy(f)) { f.daze = Math.max(f.daze || 0, 1); clearMarks(s, f) } if (m < n || s.up.shove) hurt(s, f, 1 + plus, -1, u.i, ev) } } else hurt(s, f, 1 + plus + (u.a === 'edge' && s.up.cleave ? 1 : 0), back, u.i, ev)
    } else if (at(s, x, y) === BELL) { ev.push({ t: 'strike', i: u.i, x: u.x, y: u.y, d }); ring(s, x, y, u.i, ev) } else if (!barred(s, x, y)) move(s, u, x, y, ev); else ev.push({ t: 'bump', i: u.i, d })
    return
  }
  if ((u.cd > 0 && !free) || (ASPECTS[u.a].dirs && !DIR[d])) { ev.push({ t: 'fizzle', x: u.x, y: u.y }); return }
  if (!free) u.cd = cdOf(s, u.a)
  if (u.a === 'edge') {
    const max = s.up.dash4 ? 5 : 3, x0 = u.x, y0 = u.y; let end = 0, bell = null
    for (let k = 1; k <= max; k++) { const x = x0 + dx * k, y = y0 + dy * k; if (hi(s, x, y) > H) break; if (solid(s, x, y)) { if (at(s, x, y) === BELL) bell = [x, y]; break } if (!foeAt(s, x, y) && at(s, x, y) !== PIT) end = k }
    ev.push({ t: 'dash', i: u.i, x: x0, y: y0, x2: x0 + dx * end, y2: y0 + dy * end }); if (s.up.slip) u.safe = 1
    for (let k = 1; k < end; k++) hurt(s, foeAt(s, x0 + dx * k, y0 + dy * k), 1 + plus + (s.up.cleave ? 1 : 0), back, u.i, ev)
    move(s, u, x0 + dx * end, y0 + dy * end, ev)
    if (bell && Math.abs(bell[0] - u.x) + Math.abs(bell[1] - u.y) === 1) ring(s, ...bell, u.i, ev)
  } else if (u.a === 'reach') {
    let x = u.x, y = u.y, hit = false
    for (;;) { x += dx; y += dy; if (hi(s, x, y) > H) break; if (solid(s, x, y)) { if (at(s, x, y) === BELL) { ring(s, x, y, u.i, ev); hit = true } break } const f = foeAt(s, x, y); if (f) { if (hurt(s, f, 2 + plus, back, u.i, ev) && s.up.pin && f.hp > 0 && !heavy(f)) { f.daze = 1; clearMarks(s, f) } hit = true; if (!s.up.pierce) break } }
    const end = hit && (!s.up.pierce || at(s, x, y) === BELL); ev.push({ t: 'shot', i: u.i, x: u.x, y: u.y, x2: end ? x : x - dx, y2: end ? y : y - dy })
  } else if (u.a === 'ward') { u.lure = 2; u.safe = 1; ev.push({ t: 'lure', x: u.x, y: u.y }) }
  else if (u.a === 'ember') { s.bombs.push({ x: u.x, y: u.y, n: 3, i: u.i }); ev.push({ t: 'lay', x: u.x, y: u.y }) }
  else if (u.a === 'still') { s.hold = s.up.long ? 2 : 1; ev.push({ t: 'still', x: u.x, y: u.y }) }
  else if (u.a === 'choir') { ev.push({ t: 'encore', x: u.x, y: u.y }); for (let j = 0; j < u.i; j++) if (s.did[j] && s.did[j] !== 'w' && s.selves[j].a !== 'choir') act(s, j, s.did[j], ev, true) }
  else { // hook and veil look for the first body in a line
    let x = u.x, y = u.y, f = null
    for (;;) { x += dx; y += dy; if (solid(s, x, y)) break; if ((f = foeAt(s, x, y) || (u.a === 'veil' && selfAt(s, x, y)))) break; if (hi(s, x, y) > H) { x += dx; y += dy; break } }
    if (u.a === 'hook') {
      ev.push({ t: 'haul', i: u.i, x: u.x, y: u.y, x2: x, y2: y })
      if (f && !heavy(f)) { let X = u.x + dx, Y = u.y + dy; f.daze = 1; clearMarks(s, f); const X0 = f.x, Y0 = f.y, fell = hi(s, X0, Y0) > hi(s, X, Y); f.x = X; f.y = Y; f.perch = false; if (X !== X0 || Y !== Y0) leave(s, X0, Y0, ev); if (at(s, X, Y) === PIT) { ev.push({ t: 'plunge', x: X, y: Y }); die(s, f, u.i, ev) } else if (fell) { tumble(s, f, u.i, ev); if (s.up.barb) hurt(s, f, 1, -1, u.i, ev) } else if (s.up.barb) hurt(s, f, 1, -1, u.i, ev) }
      else if (!f && s.up.reel) { x -= dx; y -= dy; while ((x !== u.x || y !== u.y) && at(s, x, y) === PIT) { x -= dx; y -= dy } move(s, u, x, y, ev) }
    } else if (f && !(f.k && heavy(f))) {
      const X = u.x, Y = u.y; ev.push({ t: 'swap', x: X, y: Y, x2: f.x, y2: f.y }); u.x = f.x; u.y = f.y; f.x = X; f.y = Y; if (f.k) f.perch = false
      if (f.k) { if (s.up.cut) hurt(s, f, 1, -1, u.i, ev) } else flameTouch(s, f, ev)
    } else ev.push({ t: 'fizzle', x: u.x, y: u.y })
  }
}
function target(s, f) {
  if (f.k === 'grudge') { const o = s.selves.find((u) => u.hp > 0 && u.lure) || s.selves.find((u) => u.hp > 0); return o }
  let best = null, bd = 99
  for (const u of s.selves) { if (u.hp <= 0) continue; const d = Math.abs(u.x - f.x) + Math.abs(u.y - f.y) - (u.lure ? 50 : 0) - (s.flame && s.flame.by === u.i ? 25 : 0); if (d < bd) { bd = d; best = u } }
  return best
}
const distBuf = new Int8Array(N * N), queue = new Int8Array(N * N)
function flow(s, x, y, free) { // steps to (x,y) round everything that cannot be walked
  distBuf.fill(99); let a = 0, b = 0; distBuf[key(x, y)] = 0; queue[b++] = key(x, y)
  while (a < b) { const k = queue[a++], cx = k % N, cy = (k / N) | 0; for (const [dx, dy] of DIR) { const X = cx + dx, Y = cy + dy; if (barred(s, X, Y) || (!free && s.h[k] > s.h[key(X, Y)])) continue; const q = key(X, Y); if (distBuf[q] === 99) { distBuf[q] = distBuf[k] + 1; queue[b++] = q } } }
  return distBuf
}
const faceTo = (f, u) => { const dx = u.x - f.x, dy = u.y - f.y; return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0) }
const smash = (s, f) => { for (const [hx, hy] of HAND) if (at(s, f.x + hx, f.y + hy) !== WALL) s.marks.push({ x: f.x + hx, y: f.y + hy, f: f.id }); f.aim = true }
const spawn = (s, x, y, ev) => { s.foes.push({ id: s.nid++, k: 'husk', x, y, hp: 1, max: 1, face: 2, daze: 0 }); ev.push({ t: 'call', x, y }) }
const vacant = (s, x, y) => !barred(s, x, y) && !foeAt(s, x, y) && !selfAt(s, x, y) && !s.foes.some((g) => g.down && g.x === x && g.y === y)
function foeTurn(s, f, ev) {
  if (f.hp <= 0 || f.down) return
  if (f.daze) { f.daze--; return }
  if (f.k === 'lantern') return
  if (f.k === 'hour' || f.k === 'midnight') {
    f.n = (f.n || 0) + 1; const low = f.hp <= f.max / 2
    const arms = f.k === 'hour' ? (low ? [f.n, f.n + 4, f.n + 2] : [f.n, f.n + 4]) : low ? [-f.n, 4 - f.n] : [-f.n]
    for (const h of arms) { const [dx, dy] = HAND[((h % 8) + 8) % 8]; for (let k = 1; k <= 4; k++) { const x = f.x + dx * k, y = f.y + dy * k; if (!inside(x, y)) break; s.marks.push({ x, y, f: f.id }) } }
    return
  }
  if (f.k === 'under') { // your first self, turned about
    f.n = (f.n || 0) + 1; const a = s.did[0], u = s.selves[0]
    if (u && u.hp > 0 && a && a !== 'w') {
      if (a[0] === 's') { smash(s, f); return }
      const d = (+a[1] + 2) % 4, x = f.x + DIR[d][0], y = f.y + DIR[d][1]; f.face = d
      const o = selfAt(s, x, y); if (o) { ev.push({ t: 'blow', x, y, k: f.k, fx: f.x, fy: f.y }); for (const q of s.selves) if (q.hp > 0 && q.x === x && q.y === y) wound(s, q, f, ev) } else if (vacant(s, x, y) && hi(s, x, y) <= hi(s, f.x, f.y)) move(s, f, x, y, ev)
    } else if (s.selves.some((o) => o.hp > 0 && Math.max(Math.abs(o.x - f.x), Math.abs(o.y - f.y)) === 1)) smash(s, f)
    return
  }
  const u = target(s, f); if (!u) return
  f.face = faceTo(f, u)
  if (f.k === 'caller') { f.n = (f.n || 0) + 1; if (f.n % 3 === 0) for (const [dx, dy] of DIR) if (vacant(s, f.x + dx, f.y + dy) && hi(s, f.x + dx, f.y + dy) <= hi(s, f.x, f.y)) { spawn(s, f.x + dx, f.y + dy, ev); break } }
  const dx = u.x - f.x, dy = u.y - f.y, man = Math.abs(dx) + Math.abs(dy), h0 = hi(s, f.x, f.y)
  if (f.k === 'needle' && (dx === 0 || dy === 0) && man > 0) {
    const d = faceTo(f, u); let ok = true
    for (let k = 1; k <= man; k++) { const x = f.x + DIR[d][0] * k, y = f.y + DIR[d][1] * k; if ((k < man && solid(s, x, y)) || hi(s, x, y) > h0) ok = false }
    if (ok) { f.aim = true; for (let k = 1; ; k++) { const x = f.x + DIR[d][0] * k, y = f.y + DIR[d][1] * k; if (solid(s, x, y) || hi(s, x, y) > h0) break; s.marks.push({ x, y, f: f.id, line: k, d }) } return }
  } else if (f.k === 'maul') {
    if (Math.max(Math.abs(dx), Math.abs(dy)) <= 1) { smash(s, f); return }
    f.n = (f.n || 0) + 1; if (f.n % 2 === 0) return
  } else if (f.k !== 'needle' && f.k !== 'caller' && man === 1 && hi(s, u.x, u.y) <= h0) { s.marks.push({ x: u.x, y: u.y, f: f.id }); f.aim = true; return }
  let D = flow(s, u.x, u.y); if (D[key(f.x, f.y)] === 99) D = flow(s, u.x, u.y, true); let best = null, bs = f.k === 'caller' ? -Math.min(4, D[key(f.x, f.y)]) : f.k === 'needle' ? 98 : D[key(f.x, f.y)]
  for (let d = 0; d < 4; d++) {
    const x = f.x + DIR[d][0], y = f.y + DIR[d][1]; if (!vacant(s, x, y) || hi(s, x, y) > h0 || (f.perch && hi(s, x, y) < h0)) continue
    let v = D[key(x, y)]; if (v === 99) continue
    if (f.k === 'caller') v = -Math.min(4, v); if (f.k === 'needle') v = (x === u.x || y === u.y ? 0 : 3) + Math.abs(v - 3) * 0.5
    if (v < bs) { bs = v; best = [x, y] }
  }
  if (best) { move(s, f, best[0], best[1], ev); f.face = faceTo(f, u) }
}
// Everything after the selves have acted.
export function finish(s, ev) {
  s.fin = true
  for (const b of s.bombs) b.n--
  for (const b of s.bombs.slice()) if (b.n <= 0) {
    ev.push({ t: 'boom', x: b.x, y: b.y, all: b.all })
    for (const [dx, dy] of [[0, 0], ...(b.all || s.up.bang ? HAND : DIR)]) {
      const x = b.x + dx, y = b.y + dy; hurt(s, foeAt(s, x, y), 2, -1, b.i, ev); if (at(s, x, y) === BELL) ring(s, x, y, b.i, ev)
      if (!(s.up.cool && !b.all)) for (const u of s.selves) if (u.hp > 0 && u.x === x && u.y === y) wound(s, u, null, ev)
    }
  }
  s.bombs = s.bombs.filter((b) => b.n > 0)
  if (s.bells.length && s.bells.every((b) => b.r === s.beat)) { s.done = true; ev.push({ t: 'peal' }) }
  if (s.hold) s.hold--
  else if (!s.done) {
    const marks = s.marks; s.marks = []; const spent = new Set()
    for (const m of marks) {
      const f = s.foes.find((g) => g.id === m.f)
      if (!f || f.hp <= 0 || f.down || f.daze || spent.has(m.f)) continue
      const us = s.selves.filter((u) => u.hp > 0 && u.x === m.x && u.y === m.y), g = foeAt(s, m.x, m.y)
      if (!m.line) ev.push({ t: 'blow', x: m.x, y: m.y, k: f.k, fx: f.x, fy: f.y })
      for (const u of us) wound(s, u, f, ev)
      if (g && !(g === f && m.line)) hurt(s, g, 1, m.line ? (m.d + 2) % 4 : -1, -1, ev)
      if (m.line && (us.length || g || !marks.some((o) => o.f === m.f && o.line > m.line))) { spent.add(m.f); ev.push({ t: 'bolt', x: f.x, y: f.y, x2: m.x, y2: m.y }) }
    }
    for (const f of s.foes) f.aim = false
    for (const f of s.foes) if (f.down) { f.down--; if (!f.down) { if (foeAt(s, f.x, f.y) || selfAt(s, f.x, f.y)) f.down = 1; else ev.push({ t: 'rise', x: f.x, y: f.y }) } }
    if (!(s.up.hush && s.beat === 0)) for (const f of s.foes.slice()) foeTurn(s, f, ev)
    for (const u of s.selves) if (u.lure) u.lure--
  }
  const l = s.flame
  if (l && l.by >= 0 && !s.done && ++l.heat > heatOf(s.up)) { const u = s.selves[l.by]; ev.push({ t: 'burn', x: u.x, y: u.y }); l.by = -1; l.heat = 0; wound(s, u, null, ev) }
  gates(s); s.fin = false; s.beat++
  return ev
}
// Advance one beat. acts[i] is self i's action. Returns the events, for drawing.
export function beat(s, acts) { const ev = []; for (let i = 0; i < s.selves.length; i++) act(s, i, acts[i], ev); return finish(s, ev) }
export const won = (s) => s.done || (s.goal === 'slay' && s.foes.every((f) => f.hp <= 0)) || (s.goal === 'boss' && s.foes.every((f) => f.hp <= 0 || !FOES[f.k].boss))
export const usable = (s, i) => { const u = s.selves[i]; return u.cd <= 1 }

// ---------- rooms ----------
export function rng(seed) { let a = seed >>> 0; const f = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }; f.pick = (l) => l[Math.floor(f() * l.length)]; return f }
const blank = (o) => ({ g: new Uint8Array(N * N), h: new Uint8Array(N * N), selves: [], foes: [], marks: [], bombs: [], bells: [], plates: [], gates: [], flame: null, altar: null, did: [], beat: 0, nid: 1, chords: 0, hold: 0, done: false, up: o.up || {}, T: o.T || 7, start: [3, 6], goal: o.goal || 'slay' })
// layout: open, vault (a wall with gates), chasm (pits), cracked, or a drawn map
export function makeRoom(o) {
  const r = rng(o.seed)
  for (let guard = 0; ; guard++) {
    const s = blank(o), set = (x, y, v) => { if (inside(x, y) && !(x === 3 && y >= 5)) s.g[key(x, y)] = v }
    const boss = o.boss, near = (x, y) => boss && Math.max(Math.abs(x - 3), Math.abs(y - 3)) < 3, L = o.layout
    const sym = r() < 0.7, blob = (n, v) => { for (let i = 0; i < n; i++) { const x = Math.floor(r() * N), y = Math.floor(r() * (N - 1)); if (near(x, y) || s.g[key(x, y)]) continue; set(x, y, v); if (sym) set(N - 1 - x, y, v) } }
    if (L === 'vault') {
      const y = 2 + Math.floor(r() * 2), gs = r() < 0.4 ? [1 + Math.floor(r() * 2), 4 + Math.floor(r() * 2)] : [1 + Math.floor(r() * 5)]
      for (let x = 0; x < N; x++) set(x, y, WALL)
      gs.forEach((x, i) => { s.g[key(x, y)] = SHUT; s.gates.push({ x, y, g: i }) })
      gs.forEach((x, i) => { for (let t = 0; t < 30; t++) { const p = { x: Math.floor(r() * N), y: y + 1 + Math.floor(r() * (N - y - 1)), g: i }; if ((p.x === 3 && p.y === 6) || Math.abs(p.x - x) + Math.abs(p.y - y) < 3 || s.plates.some((q) => q.x === p.x && q.y === p.y)) continue; s.plates.push(p); break } })
      if (s.plates.length < gs.length) continue
      blob(2, WALL)
    } else { blob(boss ? 3 : 2 + Math.floor(r() * 4), WALL); if (L === 'chasm') blob(3 + Math.floor(r() * 3), PIT); if (L === 'cracked') blob(7 + Math.floor(r() * 4), CRACK) }
    if (L === 'tier') { // one plateau, sometimes with a second step across the room
      const w = 2 + Math.floor(r() * 3), d = 2 + Math.floor(r() * 2), x0 = r() < 0.4 ? Math.floor((N - w) / 2) : Math.floor(r() * (N - w + 1)), y0 = r() < 0.75 ? 0 : 1; for (let y = y0; y < y0 + d; y++) for (let x = x0; x < x0 + w; x++) if (s.g[key(x, y)] !== WALL || r() < 0.6) { s.g[key(x, y)] = FLOOR; s.h[key(x, y)] = 1 }
      if (r() < 0.35) { const x = r() < 0.5 ? 0 : N - 1, y = 3 + Math.floor(r() * 2); for (const q of [y, y + 1]) { s.g[key(x, q)] = FLOOR; s.h[key(x, q)] = 1 } }
    }
    const up = (x, y) => L !== 'tier' || hi(s, x, y) === 1
    for (const p of s.plates) s.g[key(p.x, p.y)] = FLOOR
    // everything must be reachable with the gates open
    for (const t of s.gates) s.g[key(t.x, t.y)] = OPEN
    const D = flow(s, 3, 6, true).slice(); let open = 0
    for (let k = 0; k < N * N; k++) if (D[k] === 99) { if (s.g[k] !== PIT) s.g[k] = WALL } else open++
    if (open < (L === 'vault' ? 28 : 31) || s.gates.some((t) => D[key(t.x, t.y)] === 99) || s.plates.some((p) => D[key(p.x, p.y)] === 99)) continue
    for (const t of s.gates) s.g[key(t.x, t.y)] = SHUT
    const wy = s.gates.length ? s.gates[0].y : 9
    const spots = []; for (let k = 0; k < N * N; k++) { const y = (k / N) | 0; if (D[k] >= 4 && D[k] < 99 && s.g[k] !== SHUT && !s.plates.some((p) => key(p.x, p.y) === k)) spots.push([k % N, y]) }
    const spot = (ok = () => true) => { const l = spots.filter(([x, y]) => ok(x, y)); if (!l.length) return null; const q = r.pick(l); spots.splice(spots.indexOf(q), 1); return q }
    if (s.goal === 'bells') {
      const n = o.bells || 3; let fail = false
      for (let i = 0; i < n; i++) {
        const q = spot((x, y) => s.g[key(x, y)] === FLOOR && (i > 0 || up(x, y)) && s.bells.every((b) => Math.abs(b.x - x) + Math.abs(b.y - y) >= 4) && (wy === 9 || i > 0 || y < wy)); if (!q) { fail = true; break }
        s.g[key(q[0], q[1])] = BELL; s.bells.push({ x: q[0], y: q[1], r: -1 })
      }
      for (const t of s.gates) s.g[key(t.x, t.y)] = OPEN
      const E = flow(s, 3, 6, true); let cut = 0; for (let k = 0; k < N * N; k++) if (E[k] === 99 && D[k] < 99 && s.g[k] !== BELL) cut++
      for (const t of s.gates) s.g[key(t.x, t.y)] = SHUT
      if (fail || cut || s.bells.some((b) => !DIR.some(([dx, dy]) => inside(b.x + dx, b.y + dy) && hi(s, b.x + dx, b.y + dy) <= hi(s, b.x, b.y) + 1 && E[key(b.x + dx, b.y + dy)] < 99))) continue
    }
    if (s.goal === 'flame') {
      const a = []; for (let k = 0; k < N * N; k++) if (D[k] >= 2 && D[k] <= 4 && s.g[k] === FLOOR && !s.h[k] && !s.plates.some((p) => key(p.x, p.y) === k)) a.push([k % N, (k / N) | 0]); if (!a.length) continue
      const f = r.pick(a); for (const t of s.gates) s.g[key(t.x, t.y)] = OPEN
      const E = flow(s, f[0], f[1], true).slice(); for (const t of s.gates) s.g[key(t.x, t.y)] = SHUT
      const q = spot((x, y) => s.g[key(x, y)] === FLOOR && up(x, y) && E[key(x, y)] >= (o.far || 4) && E[key(x, y)] < 99 && (wy === 9 || y < wy)); if (!q) continue
      s.flame = { x: f[0], y: f[1], by: -1, had: 0, heat: 0 }; s.altar = q; const i = spots.findIndex((z) => z[0] === f[0] && z[1] === f[1]); if (i >= 0) spots.splice(i, 1)
    }
    const put = (k, q, extra) => { const f = { id: s.nid++, k, x: q[0], y: q[1], hp: FOES[k].hp, max: FOES[k].hp, face: 2, daze: 0, ...extra }; s.foes.push(f); return f }
    if (boss) { const q = boss.k === 'under' ? [3, 1] : [3, 3]; s.g[key(...q)] = FLOOR; put(boss.k, q, { hp: boss.hp, max: boss.hp }); for (let i = spots.length - 1; i >= 0; i--) if (Math.max(Math.abs(spots[i][0] - q[0]), Math.abs(spots[i][1] - q[1])) < 2) spots.splice(i, 1) }
    let b = o.budget
    while (b >= 1 && spots.length > 3 && s.foes.length < 8) {
      const opts = o.pool.filter((k) => FOES[k].cost * (FOES[k].pair ? 2 : 1) <= b + 0.3 && !((FOES[k].one || FOES[k].pair) && s.foes.some((f) => f.k === k)))
      if (!opts.length) break
      const k = r.pick(opts), behind = (x, y) => wy === 9 || y < wy || r() < 0.3; b -= FOES[k].cost * (FOES[k].pair ? 2 : 1)
      const p = s.nid; for (let i = 0; i < (FOES[k].pair ? 2 : 1); i++) { const high = L === 'tier' && !s.foes.length && k !== 'grudge', q = (high && spot(up)) || spot(behind) || spot(); put(k, q, { ...(FOES[k].pair ? { pair: p } : {}), ...(high && hi(s, ...q) ? { perch: true } : {}) }) }
    }
    if (o.tough && s.foes.length) { const f = r.pick(s.foes); f.hp++; f.max++ }
    if (s.up.scar && s.foes.length > 1) { const f = r.pick(s.foes.filter((q) => !FOES[q.k].boss)); f.hp--; if (f.hp <= 0) s.foes = s.foes.filter((q) => q !== f && !(f.pair && q.pair === f.pair)) }
    if (s.goal === 'slay' && !s.foes.length) continue
    gates(s); return s
  }
}
// A hand-drawn room. # wall, o pit, ~ crack, B bell, F flame, A altar, G/H gates, g/h plates, letters for foes.
const LET = { u: 'husk', n: 'needle', m: 'maul', i: 'mirror', t: 'twin', c: 'caller', r: 'grudge', k: 'flicker', l: 'lantern', x: 'fuse' }
export function drawn(rows, o = {}) {
  const s = blank(o)
  rows.forEach((row, y) => [...row].forEach((q, x) => {
    const k = key(x, y)
    if (q === '^' || q === 'D') s.h[k] = 1; if (q === 'D') q = 'B'
    if (q === '#') s.g[k] = WALL; else if (q === 'o') s.g[k] = PIT; else if (q === '~') s.g[k] = CRACK
    else if (q === 'B') { s.g[k] = BELL; s.bells.push({ x, y, r: -1 }) } else if (q === 'F') s.flame = { x, y, by: -1, had: 0, heat: 0 }; else if (q === 'A') s.altar = [x, y]
    else if (q === 'G' || q === 'H') { s.g[k] = SHUT; s.gates.push({ x, y, g: q === 'G' ? 0 : 1 }) } else if (q === 'g' || q === 'h') s.plates.push({ x, y, g: q === 'g' ? 0 : 1 })
    else if (q === '@') s.start = [x, y]
    else if (LET[q]) s.foes.push({ id: s.nid++, k: LET[q], x, y, hp: FOES[LET[q]].hp, max: FOES[LET[q]].hp, face: 2, daze: 0, ...(q === 't' ? { pair: 99 } : {}) })
  }))
  gates(s); return s
}

// ---------- solver ----------
// All selves are planned together, one beat at a time. That is the same thing as
// playing them one after another, because only the last loop has to come out right;
// valid() then checks each recording could really have been made in its turn.
function options(s, i) { const u = s.selves[i]; if (u.hp <= 0) return ['w']; const A = ['w', 'm0', 'm1', 'm2', 'm3']; if (u.cd <= 1) { if (ASPECTS[u.a].dirs) A.push('s0', 's1', 's2', 's3'); else A.push('s') } return A }
function table(room) { // walking distance between any two tiles, gates open
  const s = clone(room); for (const t of s.gates) s.g[key(t.x, t.y)] = OPEN; for (let k = 0; k < N * N; k++) if (s.g[k] === BELL) s.g[k] = FLOOR
  const D = []; for (let k = 0; k < N * N; k++) D.push(Uint8Array.from(flow(s, k % N, (k / N) | 0, true)))
  if (s.h.some((v) => v)) { // climbing is slow: count it as three extra steps. D[from][to]
    const A = []; for (let k = 0; k < N * N; k++) { const d = new Uint8Array(N * N).fill(99); d[k] = 0; let again = !barred(s, k % N, (k / N) | 0); while (again) { again = false; for (let q = 0; q < N * N; q++) if (d[q] < 99) for (const [dx, dy] of DIR) { const x = (q % N) + dx, y = ((q / N) | 0) + dy; if (barred(s, x, y)) continue; const z = key(x, y), c = d[q] + 1 + (s.h[z] > s.h[q] ? 3 : 0); if (c < d[z]) { d[z] = c; again = true } } } A.push(d) } return A
  }
  return D
}
const PERM = { 1: [[0]], 2: [[0, 1], [1, 0]], 3: [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]] }
function score(s, D, last) {
  let v = 0; const live = s.selves.filter((u) => u.hp > 0), high = s.h.some((v) => v), d = (u, x, y) => { let q = Math.min(15, D[key(u.x, u.y)][key(x, y)]); if (high && q > 2 && !s.h[key(u.x, u.y)] && s.h[key(x, y)] && lifted(s, u)) q -= 2.5; return q }
  v += (s.selves.length - live.length) * 7
  for (const u of live) if (s.marks.some((m) => m.x === u.x && m.y === u.y)) v += last >= 0 && last >= u.i ? 4 : 1.5
  if (s.goal === 'bells') {
    if (live.length < s.bells.length && !s.bombs.length) v += 20
    let best = 99; const n = s.bells.length, P = PERM[Math.min(3, Math.max(n, s.selves.length))]
    for (const p of P) { let c = 0; for (let i = 0; i < n; i++) { const b = s.bells[i], u = s.selves[p[i]]; if (last >= 0 && b.r === s.beat) c -= 5; else c += u && u.hp > 0 ? d(u, b.x, b.y) * 2 + (last >= 0 && u.i <= last && s.bells.some((o) => o.r === s.beat) ? 6 : 0) : 12 } best = Math.min(best, c) }
    return v + best
  }
  if (s.goal === 'flame') {
    const l = s.flame, o = l.by >= 0 ? s.selves[l.by] : l, fresh = live.filter((u) => !(l.had & (1 << u.i))), rem = Math.min(20, D[key(o.x, o.y)][key(...s.altar)]), keep = l.by >= 0 ? Math.max(0, heatOf(s.up) - l.heat) : 0
    v += rem * 4; if (rem > keep) { v += (l.by < 0 ? 4 : 0) + (fresh.length ? 0 : 40); let near = 30; for (const u of fresh) { const dd = d(u, o.x, o.y), da = d(u, ...s.altar); v += Math.max(0, da - Math.max(0, rem - keep)) * 1.2; near = Math.min(near, dd) } if (l.by < 0) v += near * 4; else if (keep < 2) v += near * 3 }
    for (const p of s.plates) if (s.gates.some((t) => t.g === p.g) && live.some((u) => u.x === p.x && u.y === p.y)) v -= 5
    return v
  }
  for (const f of s.foes) if (f.hp > 0) {
    const boss = FOES[f.k].boss; if (s.goal === 'boss' && !boss) { v += 1.5; continue }
    v += (boss ? 0 : 12) + f.hp * 9 - (f.down ? 6 : 0); let m = 99
    for (const u of live) { const q = d(u, f.x, f.y); m = Math.min(m, q); if (boss) v += q * 0.8 }
    v += m * 0.8; if (f.k === 'midnight' && f.hb === s.beat && last >= 0) v -= 4
  }
  if (s.gates.length) for (const t of s.gates) if (s.g[key(t.x, t.y)] === OPEN) v -= 4
  for (const b of s.bombs) if (!b.all) for (const f of s.foes) if (f.hp > 0 && Math.abs(f.x - b.x) + Math.abs(f.y - b.y) <= 1) v -= 7
  return v
}
function sig(s) {
  let h = ''; for (const u of s.selves) h += u.hp > 0 ? String.fromCharCode(40 + key(u.x, u.y), 40 + u.cd, 40 + u.hp + u.lure * 4 + u.safe * 16) : '!'
  for (const f of s.foes) if (f.hp > 0) h += String.fromCharCode(40 + key(f.x, f.y), 40 + f.hp + (f.down || 0) * 16, 40 + (f.daze || 0) + (f.hb === s.beat ? 4 * f.hm : 0))
  for (const b of s.bells) h += b.r === s.beat ? 'R' : 'r'; for (const b of s.bombs) h += 'b' + b.n + key(b.x, b.y); if (s.flame) h += 'f' + s.flame.by + s.flame.had + s.flame.heat + key(s.flame.x, s.flame.y)
  return h + s.marks.length + s.hold + (s.goal === 'boss' ? s.did[0] : '')
}
// Could these recordings be made one loop at a time? Each self must live to give its last order.
export function valid(room, order, recs) {
  for (let j = 0; j < order.length; j++) {
    const s = clone(room); for (let i = 0; i <= j; i++) addSelf(s, order[i])
    let last = -1; recs[j].forEach((a, b) => { if (a !== 'w') last = b })
    for (let b = 0; b < room.T; b++) {
      if (won(s)) return j + 1 // done sooner than planned
      if (b <= last && s.selves[j].hp <= 0) return 0
      beat(s, recs.slice(0, j + 1).map((r) => r[b] || 'w'))
    }
    if (won(s)) return j + 1
  }
  return 0
}
export function plan(room, order, width, seed = 1, D = table(room)) {
  const T = room.T, k = order.length, j = rng(seed), s0 = clone(room); for (const a of order) addSelf(s0, a)
  let live = [{ s: s0, rec: '' }], tries = 0
  const prune = (map, w) => [...map.values()].sort((a, b) => a.v - b.v).slice(0, w)
  for (let b = 0; b < T; b++) {
    for (let i = 0; i < k; i++) {
      const next = new Map()
      for (const n of live) for (const a of options(n.s, i)) {
        const s = clone(n.s), ev = []; act(s, i, a, ev); if (a !== 'w' && ev.length && (ev[0].t === 'bump' || ev[0].t === 'fizzle' || ev[0].t === 'high')) continue
        const g = sig(s), v = score(s, D, i) + j() * 1.5, old = next.get(g); if (!old || old.v > v) next.set(g, { s, rec: n.rec + a + ' ', v })
      }
      live = prune(next, i === k - 1 ? width * 2 : width)
    }
    const next = new Map()
    for (const n of live) {
      const s = n.s; finish(s, [])
      if (won(s)) {
        const l = n.rec.trim().split(' '), recs = order.map((_, i) => Array.from({ length: T }, (_, q) => l[q * k + i] || 'w')), ok = valid(room, order, recs)
        if (ok) return { selves: ok, order: order.slice(0, ok), recs: recs.slice(0, ok), beats: s.beat }
        if (++tries > 12) return null
        continue
      }
      if (s.selves.every((u) => u.hp <= 0)) continue
      const g = sig(s), v = score(s, D, -1) + j() * 1.5, old = next.get(g); if (!old || old.v > v) next.set(g, { s, rec: n.rec, v })
    }
    live = prune(next, width); if (!live.length) break
  }
  return null
}
const pick3 = (l, k) => (k === 0 ? [[]] : l.flatMap((a, i) => pick3(l.slice(i + 1), k - 1).map((r) => [a, ...r])))
// Fewest selves the search can manage with, as {selves, order, recs, beats}, or null.
export function solve(room, roster, width = 50, seed = 1, max = 4) {
  const D = table(room), r = rng(seed)
  for (let k = 1; k <= Math.min(3, roster.length); k++) {
    if (room.goal === 'bells' && k < Math.min(room.bells.length, 2)) continue
    const sets = pick3(roster, k).map((o) => ({ o: o.includes('choir') ? [...o.filter((a) => a !== 'choir'), 'choir'] : o.sort(() => r() - 0.5), q: r() })).sort((a, b) => a.q - b.q).slice(0, k === 3 ? max : 4)
    for (const { o } of sets) { const w = plan(room, o, k === 1 ? width : Math.round(width * (k === 2 ? 0.9 : 1.1)), seed, D); if (w) return w }
  }
  return null
}
// A room somebody can finish: asks for at least o.par selves if it can find one.
export function build(o) {
  let spare = null, b = o.budget, lost = 0, boss = o.boss
  for (let k = 0; k < 60; k++) {
    if (spare && lost >= 9) return spare
    const room = makeRoom({ ...o, seed: o.seed + k * 7919, budget: b, boss, far: o.far && Math.max(4, o.far - Math.floor(lost / 4)) }), way = solve(room, o.roster, o.width || 44, o.seed + k)
    if (way) { if (way.selves >= (o.par || 1)) return { room, way, tries: k + 1 }; if (!spare || way.selves > spare.way.selves) spare = { room, way, tries: k + 1 }; if (k >= (spare.way.selves > 1 ? 6 : 22)) return spare }
    else if (++lost % 3 === 0) { b = Math.max(o.goal === 'slay' ? 1.5 : 0, b - 0.7); if (boss) boss = { ...boss, hp: Math.max(6, Math.round(boss.hp * 0.85)) } }
  }
  if (spare) return spare
  for (let k = 0; ; k++) { const room = makeRoom({ ...o, seed: o.seed + k, goal: 'slay', layout: 'open', boss: null, tough: false, pool: ['husk'], budget: 2 }), way = solve(room, o.roster, 60, k); if (way || k > 20) return { room, way, tries: 60 } }
}
