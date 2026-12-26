// Breakwater's world: a 120×120 block of ground, water, lava, ice, plants and fire,
// plus whatever is walking on it. simulate() runs one whole turn and returns every
// frame of it. The game shows those frames as foresight and then plays the very
// same frames back, so the future you were shown is the one you get.
import { CARDS, CHARGE } from './cards.js'
export const N = 120, M = N * N, DT = 1 / 30, PRE = 14, MAIN = 192, KEY = 4, SEA = 4
export const LAYERS = ['g', 'w', 'l', 'c', 'v', 'f', 'r', 'fx', 'fy'] // r: how much of the ground is rock
export const DRY = 1.1 // flow (depth × speed) that turns a wheel
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
export function rng(s) { s >>>= 0; const r = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }; r.pick = (a) => a[Math.floor(r() * a.length)]; return r }
const hash = (a, b) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); return ((h ^ (h >>> 13)) >>> 0) / 4294967296 }

// ford: how deep it can stand. mass: how hard it is to sweep away. climb: slope per
// cell it walks without digging. dig: ground it claws away per second when stuck.
// The Greenhand's forest comes back by itself, but only this thick. It takes 0.7 to hold anything.
export const THIN = 0.62
export const FOES = {
  wader: { name: 'Wader', hp: 1, speed: 3.7, ford: 1.3, mass: 1, climb: 1.2, dig: 1.5, size: 1, color: '#7fd6c2', text: 'Walks out of the sea at the nearest roof. Sweeps away easily, and drowns out of its depth.' },
  skitter: { name: 'Skitter', hp: 1, speed: 4.4, ford: 0.9, mass: 0.6, climb: 1.4, dig: 0.8, size: 0.6, color: '#f2b8d8', text: 'Tiny, and never alone. One good hit clears a crowd of them.' },
  stilt: { name: 'Stilt', hp: 2, speed: 3, ford: 4.6, mass: 1.6, climb: 2.4, dig: 1, size: 1.5, color: '#c9b6ff', text: 'Long legs. Deep water means nothing to it, but it falls badly.' },
  shell: { name: 'Shellback', hp: 4, speed: 2.3, ford: 2.4, mass: 6, climb: 1, dig: 3.2, size: 1.7, color: '#ffb27a', text: 'Too heavy to wash away. Goes through walls rather than over them.' },
  ember: { name: 'Cinderling', hp: 2, speed: 4.2, ford: 0.3, mass: 0.7, climb: 1.7, dig: 0.8, size: 0.9, hot: true, color: '#ff7a4d', maker: 'fire', text: 'Throws itself into thick forest near your buildings. A grove standing apart fools it. Water kills it.' },
  delver: { name: 'Delver', hp: 2, speed: 3, ford: 99, mass: 3, climb: 9, dig: 0, size: 1.2, maker: 'canal', color: '#e8bd7e', text: 'Cuts a canal to your lowest building, and the sea follows. Rock stops it.' },
  mason: { name: 'Mason', hp: 2, speed: 3.1, ford: 2, mass: 1.6, climb: 1.2, dig: 0, size: 1.1, maker: 'dam', color: '#d3cbb8', text: 'Dams your wheel’s stream, walls in the volcano, and ramps over walls.' },
  eel: { name: 'Eel', hp: 2, speed: 5.6, ford: 99, mass: 2.2, climb: 0.7, dig: 0, size: 1.2, swim: true, color: '#6fb7ff', text: 'Swims anywhere there is water and bites from it. Dies on dry ground.' },
  bell: { name: 'Tide Bell', hp: 3, speed: 0, ford: 99, mass: 99, climb: 0, dig: 0, size: 1.4, still: true, color: '#ffe08a', text: 'Rings the sea half a step higher every turn it stands.' },
  crab: { name: 'Old Barnacle', hp: 15, speed: 2.5, ford: 6, mass: 30, climb: 1.4, dig: 6, size: 4, boss: true, color: '#ff9a8a', text: 'It has eaten nine lighthouses. Too heavy to move. Drop it, burn it, or bring down lightning.' },
}
export const blank = () => { const S = {}; for (const k of LAYERS) S[k] = new Float32Array(M); return Object.assign(S, { sea: SEA, turn: 0, seed: 1, uid: 1, things: [], builds: [], script: [], springs: [], vents: [], way: null, gift: 0, kept: 0, combos: 0, adrift: [], saved: [], echo: [], dead: {}, from: 0, biome: 0, goal: 'hold', turns: 5, peak: null, kills: 0, relics: [] }) }
export function clone(S) { const o = { ...S, things: S.things.map((t) => ({ ...t })), builds: S.builds.map((b) => ({ ...b })), adrift: (S.adrift || []).map((b) => ({ ...b })), saved: (S.saved || []).slice(), springs: S.springs.map((q) => ({ ...q })), vents: (S.vents || []).map((q) => ({ ...q })), echo: (S.echo || []).slice() }; for (const k of LAYERS) o[k] = S[k].slice(); return o }
// Saved at 16 bits. simulate() rounds the same way at the end of each turn, so a
// reloaded island behaves exactly like one that was never closed.
const Q = { g: 1000, w: 1000, l: 1000, c: 1000, v: 10000, f: 10000, r: 10000, fx: 400, fy: 400 }
export function settle(S) { for (const k of LAYERS) { const a = S[k], q = Q[k]; for (let i = 0; i < M; i++) a[i] = clamp(Math.round(a[i] * q), -32767, 32767) / q } return S }
export function pack(S) { const o = { ...S }; for (const k of LAYERS) { const a = new Int16Array(M), q = Q[k]; for (let i = 0; i < M; i++) a[i] = Math.round(S[k][i] * q); const b = new Uint8Array(a.buffer); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); o[k] = btoa(s) } return o }
export function unpack(o) { const S = { ...o }; for (const k of LAYERS) { const s = atob(o[k]), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); const a = new Int16Array(b.buffer), q = Q[k]; S[k] = Float32Array.from(a, (x) => x / q) } return S }

const ix = (x, y) => clamp(Math.round(y), 0, N - 1) * N + clamp(Math.round(x), 0, N - 1)
export const at = (S, k, x, y) => S[k][ix(x, y)]
export function ground(S, x, y) { // walkable top, smoothed between cells
  x = clamp(x, 0, N - 1.001); y = clamp(y, 0, N - 1.001); const X = x | 0, Y = y | 0, a = x - X, b = y - Y, i = Y * N + X, h = (j) => S.g[j] + S.c[j]
  return (h(i) * (1 - a) + h(i + 1) * a) * (1 - b) + (h(i + N) * (1 - a) + h(i + N + 1) * a) * b
}

// One picture of the world, in the shape the renderer eats.
export function shot(S, sea = S.sea, t = 0) {
  const { g, w, l, c, v, f, r, fx, fy } = S, A = new Float32Array(M * 4), B = new Uint8Array(M * 4), C = new Uint8Array(M), srf = new Float32Array(M)
  for (let i = 0; i < M; i++) srf[i] = w[i] > 0.05 ? g[i] + c[i] + l[i] + w[i] : -99
  for (let i = 0; i < M; i++) {
    let s = srf[i]; const top = g[i] + c[i] + l[i]
    if (s < -50) { let q = 0, n = 0; const x = i % N, y = (i / N) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const h = srf[Y * N + X]; if (h > -50) { q += h; n++ } } s = n ? Math.min(top - 0.04, q / n) : top - 0.7 }
    const o = i * 4; A[o] = g[i]; A[o + 1] = s; A[o + 2] = l[i]; A[o + 3] = c[i]; const dd = Math.max(0.35, w[i]); B[o] = v[i] * 255; B[o + 1] = f[i] * 255; B[o + 2] = clamp(128 + fx[i] / dd * 12, 0, 255); B[o + 3] = clamp(128 + fy[i] / dd * 12, 0, 255); C[i] = r[i] * 255
  }
  return { t, A, B, C, sea, u: S.things.filter((t) => t.hp > 0).map((t) => [t.id, t.k, t.x, t.y, t.z, t.hp, t.ang, t.st, t.goal || null, t.lead || 0]), d: (S.adrift || []).filter((o) => o.hp > 0).map((o) => [o.id, o.k, o.x, o.y, o.z, o.ang, o.hp]), b: S.builds.map((b) => [b.id, b.k, b.x, b.y, b.z, b.hp, b.on ? 1 : 0]) }
}

export function simulate(S0, mine, { frames = true, relics = S0.relics || [] } = {}) {
  const S = clone(S0); S.dead = { ...S.dead }; const way = S.way, { g, w, l, c, v, f, r: rk, fx, fy } = S, has = (r) => relics.includes(r)
  const H = new Float32Array(M), k = new Float32Array(M), ev = [], out = [], fxs = [], scorch = []
  const foresee = S.script.filter((e) => e.turn === S.turn); const boil = new Int32Array(M).fill(-999); let call = null, step = 0, wind = [], blasts = [], combo = {}, pay = [], casting = -1, seaNow = S.sea, field = {}, lastField = {}
  const T = () => step * DT, say = (type, o) => ev.push({ t: T(), type, ...o })
  // what still rings from last turn happens first
  const old = S.echo, plays = [...old, ...mine], again = has('conch') ? mine.find((p) => !CARDS[p.id].touch) : null; S.echo = mine.filter((p) => p.ch === 'echo' || p === again).map(({ id, up, pts, ch }) => ({ id, up, pts, ch: ch === 'echo' ? null : ch })); S.combos = 0
  const total = plays.length * PRE + MAIN, main0 = plays.length * PRE
  const waves = foresee.filter((e) => e.k === 'wave'), rain = foresee.find((e) => e.k === 'rain'), rise = foresee.filter((e) => e.k === 'rise').reduce((a, e) => a + e.d, 0)
  const G = 58 * DT, DAMP = 0.972

  // the Greenhand's thick forest takes a blow for the building it stands around, and is torn out
  function warded(b) { let n = 0; disc(b.x, b.y, 5, (i) => { if (v[i] >= 0.7) n++ }); if (n < 18) return false; disc(b.x, b.y, 5.5, (i) => { v[i] *= 0.15 }); say('ward', { id: b.id, x: b.x, y: b.y }); return true }
  function hurt(o, n, why) { if (o.hp <= 0) return; if (way === 'green' && !o.foe && !['roof', 'fire', 'lava', 'fall'].includes(why) && warded(o)) return; o.hp -= n; say('hurt', { id: o.id, x: o.x, y: o.y, n, why, hp: o.hp }); if (o.hp <= 0) { o.hp = 0; if (o.foe) { S.kills++; S.dead[why] = (S.dead[why] || 0) + 1; const z = ix(o.x, o.y); if (why === 'drown' && has('lastbreath') && !S.breath) { S.breath = 1; S.gift++ } if (has('sprout') && w[z] < 0.5) disc(o.x, o.y, 5, (i) => { if (w[i] < 0.5 && l[i] < 0.02) v[i] = 1 }); say('death', { id: o.id, k: o.k, x: o.x, y: o.y, why }); if (o.lead) { const l = S.things.filter((t) => t.hp > 0 && t.pack === o.pack); if (l.length) say('rout', { x: o.x, y: o.y, n: l.length }); for (const t of l) { hurt(t, 2, 'rout'); t.hold = Math.max(t.hold || 0, 2) } } } else { say('ruin', { id: o.id, k: o.k, x: o.x, y: o.y, why }); const L = o.k === 'house' && way && S.builds.find((b) => b.k === 'light' && b.hp > 0); if (L) hurt(L, S.biome > 1 ? 2 : 1, 'roof') } } } // a lost roof dims the light
  const live = () => S.things.filter((t) => t.hp > 0), stand = () => S.builds.filter((b) => b.hp > 0)
  const near = (x, y, r, fn) => { for (const t of S.things) if (t.hp > 0 && Math.hypot(t.x - x, t.y - y) <= r + FOES[t.k].size * 0.4) fn(t) }
  function disc(x, y, r, fn) { for (let j = Math.max(1, Math.ceil(y - r)); j <= Math.min(N - 2, y + r); j++) for (let i = Math.max(1, Math.ceil(x - r)); i <= Math.min(N - 2, x + r); i++) { const d = Math.hypot(i - x, j - y); if (d <= r) fn(j * N + i, d / r, i, j) } }
  function spawn(kind, x, y, o = {}) { const F = FOES[kind], hp = F.hp + (S.way && !F.boss && !F.still && kind !== 'skitter' ? S.biome : 0) + (o.lead ? 2 : 0); const t = { ...(o.pack ? { pack: o.pack, lead: o.lead } : {}), // each season they come hardier
       id: S.uid++, foe: true, k: kind, x, y, z: ground(S, x, y), vz: 0, vx: 0, vy: 0, hp, max: hp, ang: Math.atan2(N / 2 - y, N / 2 - x), cd: kind === 'skitter' ? 3 : 1.5, wet: 0, burn: 0, ice: 0, st: 0 }; S.things.push(t); say('spawn', { id: t.id, k: kind, x, y }); return t }
  // ---- combos: two gestures, or a gesture and the island, meeting. The first of each
  // kind in a turn pays 1 flame: at once while you are still playing, or next turn if it comes later.
  const more = has('crack') ? 1 : 0
  function react(k, x, y) { const first = !combo[k]; combo[k] = 1; if (first) { S.combos++; S.charge = Math.min(CHARGE, (S.charge || 0) + 1); if (step < main0) pay.push(casting - old.length); else if (S.gift < 3) S.gift++ } say('react', { k, x, y, first, now: step < main0, n: S.combos }) }
  const blast = (x, y, r, s) => blasts.push({ x, y, r, s, from: Math.max(step, main0) })
  function shock(x, y, r) { // a hard knock: ice bursts
    let n = 0; disc(x, y, r, (i) => { if (c[i] > 0.12) n++ }); let cold = 0; near(x, y, r, (t) => { if (t.ice > 0) cold++ }); if (n < 10 && !cold) return
    const z = has('rime') ? r * 2 + 4 : r + 3; disc(x, y, z, (i) => { if (c[i] > 0) { w[i] += c[i] * 0.9; c[i] = 0 } }); react('shatter', x, y); near(x, y, z, (t) => { const q = t.ice > 0 ? 2 : 1; t.ice = 0; hurt(t, q + more, 'shatter') })
  }
  function strike(x, y, n = 2, wide = 1.8, sky = false) { // lightning runs through all the water it can reach
    const hit = new Set(), seen = new Uint8Array(M), st = [], cells = []; disc(x, y, wide, (i) => { if (w[i] > 0.25) st.push(i); if (v[i] > 0.3 && !sky) f[i] = 0.6 })
    while (st.length && cells.length < 4000) { const i = st.pop(); if (seen[i]) continue; seen[i] = 1; if (w[i] <= 0.25) continue; const X = i % N, Y = (i / N) | 0; if (Math.hypot(X - x, Y - y) > 20) continue; cells.push(i); if (X > 1) st.push(i - 1); if (X < N - 2) st.push(i + 1); if (Y > 1) st.push(i - N); if (Y < N - 2) st.push(i + N) }
    near(x, y, wide + 0.4, (t) => hit.add(t)); let wet = 0; for (const t of S.things) { const i = ix(t.x, t.y); if (t.hp > 0 && seen[i] && w[i] > 0.25) { hit.add(t); wet++ } }
    say('bolt', { x, y, wet: cells.filter((_, i) => i % 9 === 0) }); const extra = wet > 1 ? more : 0
    for (const o of S.adrift) if (Math.hypot(o.x - x, o.y - y) < wide + 1 || (seen[ix(o.x, o.y)] && w[ix(o.x, o.y)] > 0.25)) knock(o)
    if (has('copper')) { let a = { x, y }; const far = [...hit]; if (far.length) a = far[far.length - 1]; for (let q = 0; q < 2; q++) { let b = null, bd = 16; for (const t of live()) { const d = Math.hypot(t.x - a.x, t.y - a.y); if (!hit.has(t) && d < bd) { b = t; bd = d } } if (!b) break; hit.add(b); say('leap', { x: a.x, y: a.y, x2: b.x, y2: b.y }); a = b } }
    if (wet > 1) react('wire', x, y); for (const t of hit) hurt(t, n + extra + (n === 2 && Math.hypot(t.x - x, t.y - y) < wide + 1 ? 1 : 0), 'lightning'); shock(x, y, wide + 2.2)
  }
  const clearOf = (r) => { const l = stand(); return (i) => l.every((b) => Math.hypot(b.x - i % N, b.y - ((i / N) | 0)) > r) }
  function soak(x, y, r) { // rain on thick forest: it bursts into growth
    let n = 0; disc(x, y, r, (i) => { if (v[i] > 0.5) n++ }); if (n < 24) return; react('grow', x, y)
    const free = clearOf(4.5); disc(x, y, r + 4, (i, d) => { if (free(i) && l[i] < 0.02 && w[i] < 1.4 && g[i] > seaNow - 0.3) v[i] = Math.max(v[i], d < 0.8 ? 1 : 0.7) }); near(x, y, r + 3, (t) => { if (FOES[t.k].hot || t.k === 'bell') return; t.hold = 3.2; hurt(t, 1 + more, 'green'); say('caught', { x: t.x, y: t.y }) })
  }
  // A charm rides on a gesture and adds itself wherever the gesture went.
  function infuse(p) {
    const C = CARDS[p.id], at = [], big = C.shape === 'spot' ? clamp(C.r, 3, 6) : 2.6; if (C.shape === 'sky') for (const t of live().slice(0, 6)) at.push([t.x, t.y]); else if (p.pts.length < 2) at.push(p.pts[0]); else for (let i = 1; i < p.pts.length; i++) { const [a, b] = [p.pts[i - 1], p.pts[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let q = i > 1 ? 1 : 0; q <= n; q++) at.push([a[0] + (b[0] - a[0]) * q / n, a[1] + (b[1] - a[1]) * q / n]) }
    if (!at.length) return; const cells = new Map(); for (const [x, y] of at) disc(x, y, big, (i, d) => cells.set(i, Math.min(d, cells.get(i) ?? 1))); const mid = at[at.length >> 1], whom = () => { const s = new Set(); for (const [x, y] of at) near(x, y, big, (t) => s.add(t)); return s }; say('charm', { ch: p.ch, x: mid[0], y: mid[1], at })
    if (p.ch === 'fire') { const l2 = [...cells.keys()].filter((i) => stand().every((b) => Math.hypot(b.x - i % N, b.y - ((i / N) | 0)) > 3.4)); fxs.push({ for: 120, run: (q) => { if (q % 3 === 0) for (const i of l2) if (w[i] < 0.06 && c[i] <= 0) f[i] = Math.max(f[i], 0.7) } }) }
    if (p.ch === 'cold') { for (const i of cells.keys()) { c[i] += w[i]; w[i] = fx[i] = fy[i] = f[i] = 0 } for (const t of whom()) t.ice = 4 }
    if (p.ch === 'storm') for (const [x, y] of at.length > 3 ? [at[0], mid, at[at.length - 1]] : [mid]) strike(x, y, 1, 3)
    if (p.ch === 'life') for (const [i, d] of cells) if (w[i] < 0.6 && l[i] < 0.02) v[i] = Math.max(v[i], 1 - d * 0.25)
    if (p.ch === 'tide') { for (const [i, d] of cells) w[i] += 1.1 * (1 - d * d); soak(...mid, Math.max(4, big)) }
    if (p.ch === 'clap') { blast(...mid, 11, 19); shock(...mid, 5) }
  }
  S.gift = 0; S.breath = 0; const api = { S, beckon: (x, y) => { call = { x, y } }, disc, near, hurt, say, spawn, has, hash, scorch, fxs, stand, wind: (o) => wind.push(o), strike, shock, soak, react, blast, sea: (d) => { seaNow += d }, seaLevel: () => seaNow, step: () => step }

  // ---- fluids
  function water(main) {
    const E = N - 1, last = M - N
    for (let i = 0; i < M; i++) H[i] = g[i] + c[i] + l[i] + w[i]
    for (let y = 0; y < N; y++) for (let x = 0, i = y * N; x < N; x++, i++) {
      const a = w[i], h = H[i]
      if (x < E) { const u = fx[i]; if (a + w[i + 1] < 1e-4) { if (u !== 0) fx[i] = 0 } else fx[i] = (u + G * (h - H[i + 1])) * DAMP }
      if (i < last) { const u = fy[i]; if (a + w[i + N] < 1e-4) { if (u !== 0) fy[i] = 0 } else fy[i] = (u + G * (h - H[i + N])) * DAMP }
    }
    for (const q of wind) if (main && step - main0 < q.for) disc(q.x, q.y, q.r, (i, d) => { const p = q.p * (1 - d * d) * Math.min(1, w[i] * 2); fx[i] += q.dx * p; fy[i] += q.dy * p })
    for (let y = 0; y < N; y++) for (let x = 0, i = y * N; x < N; x++, i++) { // no cell gives away more than it has
      const a = w[i]; if (a <= 0) { k[i] = 0; continue } let o = 0, u = fx[i]; if (x < E && u > 0) o = u; if (x > 0 && (u = fx[i - 1]) < 0) o -= u; if (i < last && (u = fy[i]) > 0) o += u; if (i >= N && (u = fy[i - N]) < 0) o -= u; o *= DT; k[i] = o > a ? a / o : 1
    }
    for (let y = 0; y < N; y++) for (let x = 0, i = y * N; x < N; x++, i++) {
      if (x < E) { let u = fx[i]; if (u !== 0) { u *= u > 0 ? k[i] : k[i + 1]; fx[i] = u; u *= DT; w[i] -= u; w[i + 1] += u } }
      if (i < last) { let u = fy[i]; if (u !== 0) { u *= u > 0 ? k[i] : k[i + N]; fy[i] = u; u *= DT; w[i] -= u; w[i + N] += u } }
    }
    // the open sea holds the rim: tide, plus any wave coming in
    const tm = (step - main0) * DT, lv = seaNow + rise * clamp(tm / 4, 0, 1), sw = 0.1 * Math.sin((step + S.turn * 200) * 0.05)
    const rim = (i, side) => { let h = lv + sw; for (const q of waves) if (q.side === side && main) h += q.h * bump(tm); w[i] = Math.max(0, h - g[i] - c[i] - l[i]) }
    for (let q = 0; q < N; q++) for (let d = 0; d < 2; d++) { rim(d * N + q, 0); rim((N - 1 - d) * N + q, 2); rim(q * N + d, 3); rim(q * N + N - 1 - d, 1) }
    if (step % 3 === 0) scour(lv)
    if (rain && main) for (let i = 0; i < M; i++) w[i] += rain.p * DT
    for (let i = 0; i < M; i++) if (w[i] > 0 && w[i] < 0.14 && g[i] > lv - 0.2) w[i] = Math.max(0, w[i] - 0.0016 - v[i] * 0.002) // the ground drinks thin water, roots drink more
  }
  // Fast water carries the ground off with it. Roots hold earth, and rock does not care.
  function scour(lv) {
    for (let y = 1; y < N - 1; y++) for (let x = 1, i = y * N + 1; x < N - 1; x++, i++) {
      if (w[i] < 0.12 || rk[i] > 0.9) continue; const a = (fx[i] + fx[i - 1]) / 2, b = (fy[i] + fy[i - N]) / 2, dp = Math.max(0.35, w[i]), s2 = a * a + b * b; if (s2 < 6.76 * dp * dp) continue
      const s = Math.sqrt(s2) / dp, j = Math.abs(a) > Math.abs(b) ? i + Math.sign(a) : i + Math.sign(b) * N, e = Math.min(0.05, (s - 2.6) * 0.012) * (1 - rk[i]) * (1 - 0.85 * v[i]); if (g[j] > g[i] + w[i] || g[i] < 1) continue
      g[i] -= e; g[j] += e * (g[j] < lv - 1 ? 0.5 : 0.85)
    }
  }
  const bump = (t) => (t < 0.4 || t > 4.2 ? 0 : Math.max(0, Math.sin((t - 0.4) / 3.8 * Math.PI)) ** 0.7)
  function lava() {
    let nb = 0, bx = 0, by = 0
    for (let y = 1; y < N - 1; y++) for (let x = 1, i = y * N + 1; x < N - 1; x++, i++) {
      if (l[i] <= 0) continue
      if (w[i] > 0.02) { const r = Math.min(l[i], w[i] * 1.2, 0.11); l[i] -= r; w[i] = Math.max(0, w[i] - r * 0.8); g[i] += r * (has('basalt') ? 1.6 : 1); rk[i] = Math.min(1, rk[i] + r * 4); if (r > 0.01) boil[i] = step; if (r > 0.045) { nb++; bx += x; by += y }; if (hash(step, i) < 0.03) say('steam', { x, y }) }
      if (c[i] > 0) { const r = Math.min(c[i], 0.2); c[i] -= r; w[i] += r * 0.9 }
      if (v[i] > 0.05) { f[i] = Math.max(f[i], 0.8) }
      for (const j of [i + 1, i - 1, i + N, i - N]) { let d = g[i] + l[i] - g[j] - l[j] - c[j]; if (call) d += 1.5 * (Math.hypot(call.x - x, call.y - y) - Math.hypot(call.x - j % N, call.y - ((j / N) | 0))); if (d > 0.12 && l[i] > 0.05) { const q = Math.min(l[i] * 0.22, d * 0.2); l[i] -= q; l[j] += q } if (v[j] > 0.2 && l[i] > 0.1) f[j] = Math.max(f[j], 0.5) }
      const q = Math.min(l[i], (l[i] < 0.12 ? 0.004 : 0.0011) * (way === 'cinder' ? 0.45 : 1)); l[i] -= q; g[i] += q; rk[i] = Math.min(1, rk[i] + q * 4)
    }
    if (nb >= 12 && !combo.burst) { const x = bx / nb, y = by / nb; react('burst', x, y); near(x, y, 7, (t) => hurt(t, 1 + more, 'steam')); blast(x, y, 9, 15) }
  }
  function burn() {
    for (const q of wind) if (!q.storm) { let n = 0, sx = 0, sy = 0; disc(q.x, q.y, q.r, (i, d, x, y) => { if (f[i] > 0.3) { n++; sx += x; sy += y } }); if (n < 8) continue; q.storm = 1; sx = sx / n + q.dx * 5; sy = sy / n + q.dy * 5; react('storm', sx, sy); disc(sx, sy, 9, (i, d, x, y) => { if (w[i] < 0.06 && stand().every((b) => Math.hypot(b.x - x, b.y - y) > 7)) f[i] = 1 }); near(sx, sy, 9, (t) => { if (!FOES[t.k].hot) hurt(t, 1 + more, 'fire') }) }
    for (let y = 1; y < N - 1; y++) for (let x = 1, i = y * N + 1; x < N - 1; x++, i++) {
      if (f[i] <= 0) continue
      if (w[i] > 0.06) { f[i] = 0; say('steam', { x, y }); continue }
      v[i] = Math.max(0, v[i] - 0.035); if (c[i] > 0) { const r = Math.min(c[i], 0.3); c[i] -= r; w[i] += r * 0.9 }
      f[i] = v[i] > 0.02 ? Math.min(1, f[i] + 0.12) : Math.max(0, f[i] - 0.2)
      if (f[i] > 0.45) { let wx = 0, wy = 0; for (const q of wind) if (Math.hypot(q.x - x, q.y - y) < q.r) { const e = q.r > 99 ? 0.3 : 1; wx += q.dx * e; wy += q.dy * e } for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const j = i + dx + dy * N; if (v[j] > 0.28 && !f[j] && w[j] < 0.05 && hash(step * 7 + S.turn * 991, j) < (has('oldgrowth') ? 0.035 : 0.13) * v[j] + 0.35 * Math.max(0, dx * wx + dy * wy)) f[j] = 0.25 } }
    }
  }
  function slump() { // loose ground will not stand steeper than this
    for (let y = 1; y < N - 1; y++) for (let x = 1, i = y * N + 1; x < N - 1; x++, i++) for (const j of [i + 1, i + N]) { const d = g[i] - g[j], m = d < 3.4 && d > -3.4 ? 9 : rk[d > 0 ? i : j] > 0.5 ? 6 : 3.4; if (d > m) { const q = (d - m) * 0.22; g[i] -= q; g[j] += q } else if (d < -m) { const q = (-d - m) * 0.22; g[i] += q; g[j] -= q } }
  }

  // ---- the walkers. Dijkstra out from every roof; steep, deep and hot ground costs more
  const heapN = new Int32Array(M * 6), heapC = new Float32Array(M * 6)
  // What the makers are after. Worked out again every second, and drawn for the player.
  const aim = {}
  function goal(kind) {
    if (kind === 'delver') { let b = null, v = 1e9; for (const q of stand()) { if (ground(S, q.x, q.y) < S.sea - 1.6) continue; const e = ground(S, q.x, q.y) + (q.k === 'light' ? 3 : 0) + q.id * 0.001; if (e < v) { v = e; b = q } } return b && { x: b.x, y: b.y, k: 'canal' } }
    if (kind === 'mason') {
      let best = null; for (const b of stand()) if (b.k === 'wheel') disc(b.x, b.y, 9, (i, q, x, y) => { if (q < 0.45 || w[i] < 0.06 || g[i] < S.sea + 0.5 || g[i] < ground(S, b.x, b.y)) return; const e = Math.hypot(fx[i], fy[i]); if (e > DRY * 0.7 && (!best || e > best.e)) best = { e, x, y, k: 'dam' } }); if (best) return best
      if (S.peak) { let n = 0; disc(S.peak.x, S.peak.y, 9, (i) => { if (l[i] > 0.05) n++ }); if (n > 12 || way === 'cinder') { disc(S.peak.x, S.peak.y, 8, (i, q, x, y) => { if (q < 0.6 || g[i] < S.sea) return; if (!best || g[i] < best.e) best = { e: g[i], x, y, k: 'dam' } }); if (best && best.e < ground(S, S.peak.x, S.peak.y) + 3) return best } } return null
    }
    let best = null; for (const b of stand()) disc(b.x, b.y, 15, (i, q, x, y) => { if (v[i] < 0.6 || f[i] || w[i] > 0.05 || (x + y) % 2) return; const e = v[i] + (v[i - 1] + v[i + 1] + v[i - N] + v[i + N]) * 0.5 - Math.hypot(x - S.peak.x, y - S.peak.y) * 0.03; if (!best || e > best.e) best = { e, x, y, k: 'fire' } }); return best
  }
  function flow(kind) {
    // Nobody needs the way from tiles further off than the furthest walker, so stop there.
    const F = FOES[kind], D = new Float32Array(M).fill(1e9), done = new Uint8Array(M), want = new Set(); let n = 0, far = 1e9; for (const t of live()) if (t.k === kind) want.add(ix(t.x, t.y))
    const push = (i, d) => { if (n >= heapN.length) return; let q = n++; while (q) { const p = (q - 1) >> 1; if (heapC[p] <= d) break; heapN[q] = heapN[p]; heapC[q] = heapC[p]; q = p } heapN[q] = i; heapC[q] = d }
    const A = aim[kind] = F.maker ? goal(kind) : null; if (A) { const i = ix(A.x, A.y); D[i] = 0; push(i, 0) } else for (const b of stand()) { const i = ix(b.x, b.y); D[i] = b.k === 'light' ? 3 : 0; push(i, D[i]) }
    while (n) {
      const i = heapN[0], d = heapC[0]; n--; if (n) { const li = heapN[n], lc = heapC[n]; let q = 0; for (;;) { let m = q * 2 + 1; if (m >= n) break; if (m + 1 < n && heapC[m + 1] < heapC[m]) m++; if (heapC[m] >= lc) break; heapN[q] = heapN[m]; heapC[q] = heapC[m]; q = m } heapN[q] = li; heapC[q] = lc }
      if (done[i]) continue; done[i] = 1; if (d > far) break; if (want.size && want.delete(i) && !want.size) far = d + 14; const x = i % N, y = (i / N) | 0
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue; const X = x + dx, Y = y + dy; if (X < 1 || Y < 1 || X >= N - 1 || Y >= N - 1) continue
        const j = Y * N + X, s = (g[i] + c[i] - g[j] - c[j]) / (dx && dy ? 1.41 : 1); let q = dx && dy ? 1.41 : 1 // walking j → i, so s is the climb
        if (F.maker === 'canal') { q += Math.max(0, g[j] - S.sea) * 0.2; if (rk[j] > 0.6) continue } else if (F.swim) { if (w[j] < 0.5) q += 26 } else { if (s > F.climb) q += F.dig ? (s - F.climb) * 9 / F.dig + 2 : F.maker === 'dam' ? (s - F.climb) * 3 + 2 : 60; if (s < -3) q += 3; if (w[j] > F.ford) q += 14; q += v[j] * 0.7 }
        if (l[j] > 0.08 && !F.hot) q += way === 'cinder' ? 3 : 25; if (f[j] > 0.2 && !F.hot) q += 5
        const e = Math.fround(d + q); if (e < D[j]) { D[j] = e; push(j, e) }
      }
    }
    return D
  }
  function walk(t) {
    const F = FOES[t.k], i = ix(t.x, t.y), dep = w[i]; t.st = 0
    // the ground may have moved: ride it up, or fall
    const zg = ground(S, t.x, t.y); if (t.z > zg + 0.25) { t.vz -= 26 * DT; t.z += t.vz * DT; t.top = Math.max(t.top ?? t.z, t.z); t.st = 3; if (t.z <= zg) { const drop = t.top - zg; t.z = zg; t.vz = 0; t.top = null; if (drop > 2.4 && dep < 1.6 && !F.swim) { hurt(t, 1 + Math.floor((drop - 2.4) / 1.6) + (F.name === 'Stilt' ? 1 : 0) + (F.boss ? 1 : 0), 'fall'); say('thud', { x: t.x, y: t.y, n: drop }) } } } else { t.z = zg; t.vz = 0; t.top = null }
    if (t.hp <= 0) return
    // the elements
    if (dep < F.ford * 0.8) t.land = 1 // born of the sea: only once ashore can it drown
    if (!F.swim && t.land && dep > F.ford) { t.wet += DT * (has('undertow') ? 1.6 : 1); if (t.wet > 1.1 + S.biome * 0.5) { t.wet = 0; hurt(t, 1, 'drown') } } else if (F.swim && dep < 0.35) { t.wet += DT; if (t.wet > 1.6) { t.wet = 0; hurt(t, 1, 'dry') } } else t.wet = Math.max(0, t.wet - DT)
    const lit = way === 'cinder' ? 0.04 : 0.1; if (F.hot ? dep > 0.3 : l[i] > lit || f[i] > 0.35) { t.burn += DT * (l[i] > lit ? 2.2 : 1); if (t.burn > 0.8) { t.burn = 0; hurt(t, 1, F.hot ? 'quench' : l[i] > lit ? 'lava' : 'fire') } }
    if (has('steam')) { let q = 0; disc(t.x, t.y, 2.6, (z) => { if (step - boil[z] < 20) q++ }); if (q > 1 && (t.scald = (t.scald || 0) + DT) > 0.9) { t.scald = 0; hurt(t, 1, 'steam') } }
    if (way === 'green' && v[i] > 0.7 && dep < 1 && !F.hot && !F.swim && !F.still && !t.caught) { t.caught = 1; t.held = (F.boss ? 0.8 : 2) * (has('thorns') ? 2 : 1); say('caught', { x: t.x, y: t.y }); disc(t.x, t.y, 2.7, (z) => { v[z] *= 0.35 }); hurt(t, has('thorns') ? 2 : 1, 'green') }
    if (t.hp <= 0) return
    if (F.hot && v[i] > 0.1) f[i] = Math.max(f[i], 0.5)
    // swept along
    const ux = (fx[i] + (i % N ? fx[i - 1] : 0)) / 2, uy = (fy[i] + (i >= N ? fy[i - N] : 0)) / 2, dd = Math.max(0.45, dep), wet = clamp(dep / 0.8, 0, 1) * (has('heavy') ? 1.7 : 1)
    let px = clamp(ux / dd, -9, 9) * wet / F.mass, py = clamp(uy / dd, -9, 9) * wet / F.mass; if (Math.hypot(ux, uy) / dd < 1.2) px = py = 0
    for (const q of wind) if (step - main0 < q.for) { const d = Math.hypot(q.x - t.x, q.y - t.y) / q.r; if (d < 1) { px += q.dx * q.shove * (1 - d) / F.mass; py += q.dy * q.shove * (1 - d) / F.mass } }
    for (const q of blasts) if (step - q.from < 24 && step >= q.from) { const d = Math.hypot(q.x - t.x, q.y - t.y); if (d < q.r) { const e = q.s * (1 - d / q.r * 0.6) / F.mass / (d || 1); px += (t.x - q.x) * e; py += (t.y - q.y) * e } }
    if (Math.hypot(px, py) > 1.4) { t.st = 2; if (dep > 0.3 && has('riptide') && !t.torn && (t.rip = (t.rip || 0) + DT) > 0.6) { t.torn = 1; hurt(t, 1, 'riptide') }
      const n = Math.hypot(px, py), up = ground(S, t.x + px / n * 1.5, t.y + py / n * 1.5) - t.z; if (up > 2.1) { px = py = 0; if (!t.slam && !F.still) { t.slam = 1; t.held = Math.max(t.held || 0, 1.6); react('slam', t.x, t.y); hurt(t, 1 + more, 'slam') } } }
    let mx = 0, my = 0
    if (t.ice > 0) { t.ice -= DT; t.st = 4 } else if (t.held > 0) { t.held -= DT; t.st = 6 } else if (!F.still && t.st !== 3) {
      let b = null, bd = 1e9; for (const q of stand()) { const d = Math.hypot(q.x - t.x, q.y - t.y); if (d < bd) { bd = d; b = q } }
      const reach = 1.5 + F.size * 0.55 + (F.swim ? 2.2 : 0), A = aim[t.k]; t.goal = A ? [A.x, A.y, A.k] : null
      if (F.maker === 'canal') { const floor = S.sea - (way === 'tide' ? 2.4 : 1.5); let cut = 0; disc(t.x + Math.cos(t.ang), t.y + Math.sin(t.ang), 1.8, (z) => { if (g[z] > floor && rk[z] < 0.6) { g[z] -= Math.min(g[z] - floor, (way === 'green' ? 8 - 5 * v[z] : 8) * DT); v[z] *= 0.9; cut = 1 } }); if (cut) { t.st = 5; if (step % 12 === 0) say('dig', { x: t.x + Math.cos(t.ang), y: t.y + Math.sin(t.ang) }) } }
      if (A && A.k === 'fire' && Math.hypot(A.x - t.x, A.y - t.y) < 1.8) { disc(t.x, t.y, 2, (z) => { if (v[z] > 0.1) f[z] = Math.max(f[z], 0.6) }); hurt(t, 9, 'spent'); return }
      if (A && A.k === 'dam' && (t.dams || 0) < 2 && Math.hypot(A.x - t.x, A.y - t.y) < 3.4 && !t.site) t.site = [A.x, A.y, 0]
      if (t.site) { const q = t.site; q[2] += DT; t.st = 5; t.ang = Math.atan2(q[1] - t.y, q[0] - t.x); disc(q[0], q[1], 3, (z, d) => { g[z] += 5 * (1 - d * d) * DT / 2.4 }); if (step % 12 === 0) say('dig', { x: q[0], y: q[1] }); if (q[2] > 2.4) { t.site = null; t.dams = (t.dams || 0) + 1; say('dam', { x: q[0], y: q[1] }) } } else if (F.maker !== 'canal' && b && bd < reach && Math.abs(b.z - t.z) < 3.2 + F.size) { t.ang = Math.atan2(b.y - t.y, b.x - t.x); t.st = t.st === 2 ? 2 : 1; t.cd -= DT; if (t.cd <= 0) { t.cd = t.k === 'skitter' ? 9 : 4.2; hurt(b, F.boss ? 2 : 1, t.k); say('bite', { x: b.x, y: b.y }) } } else if (b && t.st !== 2) {
        t.cd = Math.min(t.k === 'skitter' ? 3 : 1.3, Math.max(0.9, t.cd)); const D = field[t.k]; let best = D[i], bx = 0, by = 0; const X = i % N, Y = (i / N) | 0
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x2 = X + dx, y2 = Y + dy; if (x2 < 0 || y2 < 0 || x2 >= N || y2 >= N) continue; const d = D[y2 * N + x2]; if (d < best) { best = d; bx = x2; by = y2 } }
        if (best < D[i]) {
          const a = Math.atan2(by - t.y, bx - t.x), j = by * N + bx, s = (g[j] + c[j] - g[i] - c[i]) / Math.max(1, Math.hypot(bx - X, by - Y)); let da = a - t.ang; da = Math.atan2(Math.sin(da), Math.cos(da)); t.ang += clamp(da, -0.3, 0.3)
          let sp = F.speed * (t.st === 5 && F.maker === 'canal' ? 0.55 : 1) * (dep > 0.5 && !F.swim && F.maker !== 'canal' ? 0.65 : 1) * (1 - 0.35 * v[i]) * (F.swim && dep < 0.4 ? 0.12 : 1)
          if (s > F.climb && !F.swim && F.maker !== 'canal') { sp *= F.maker === 'dam' ? 0.5 : 0.22; t.st = 5; if (F.maker === 'dam') disc(t.x, t.y, 1.7, (z, d) => { if (g[z] < g[j] - 0.2) g[z] += 5 * (1 - d * 0.5) * DT }); const q = F.dig * DT; disc(bx, by, 0.6 + F.size * 0.5, (z) => { if (g[z] + c[z] > g[i] - 0.2) { if (c[z] > 0) c[z] = Math.max(0, c[z] - q); else { g[z] -= q * (1 - 0.7 * rk[z]) } } }); if (step % 12 === 0) say('dig', { x: bx, y: by }) }
          mx = Math.cos(a) * sp; my = Math.sin(a) * sp
        }
      }
    }
    for (const o of S.things) if (o !== t && o.hp > 0) { const d = Math.hypot(o.x - t.x, o.y - t.y), r = (F.size + FOES[o.k].size) * 0.55; if (d < r && d > 0.01) { mx += (t.x - o.x) / d * 1.4; my += (t.y - o.y) / d * 1.4 } }
    if (F.still) mx = my = px = py = 0
    t.x = clamp(t.x + (mx + px) * DT, 0.5, N - 1.5); t.y = clamp(t.y + (my + py) * DT, 0.5, N - 1.5)
  }
  // What floats. It goes where water, wind and blasts take it, and is safe the moment it touches land.
  function knock(o) { if (o.hp <= 0) return; o.hp--; say(o.hp > 0 ? 'bump' : 'sunk', { id: o.id, k: o.k, x: o.x, y: o.y }) }
  function home(from) { // is this dry ground joined to yours, or only a rock in the sea?
    const seen = new Uint8Array(M), st = [from], want = new Set(stand().map((b) => ix(b.x, b.y))); while (st.length) { const i = st.pop(); if (seen[i] || w[i] > 0.6) continue; seen[i] = 1; if (want.has(i)) return true; const x = i % N, y = (i / N) | 0; if (x) st.push(i - 1); if (x < N - 1) st.push(i + 1); if (y) st.push(i - N); if (y < N - 1) st.push(i + N) } return false
  }
  function sail(o) {
    const i = ix(o.x, o.y), dep = w[i], dd = clamp(dep, 0.5, 1.3), wet = clamp(dep / 0.7, 0, 1), bed = g[i] + l[i]; o.z += (bed + c[i] + dep - o.z) * 0.3
    let ux = clamp((fx[i] + fx[i - 1]) / 2 / dd, -9, 9) * wet, uy = clamp((fy[i] + fy[i - N]) / 2 / dd, -9, 9) * wet; if (Math.hypot(ux, uy) < 2.4) ux = uy = 0 // a calm sea only rocks it
    for (const q of wind) if (q.r < 99 && step - main0 < q.for) { const d = Math.hypot(q.x - o.x, q.y - o.y) / q.r; if (d < 1) { ux += q.dx * q.shove * 0.9 * (1 - d); uy += q.dy * q.shove * 0.9 * (1 - d) } }
    for (const q of blasts) if (step - q.from < 24 && step >= q.from) { const d = Math.hypot(q.x - o.x, q.y - o.y); if (d < q.r) { const e = q.s * 0.8 * (1 - d / q.r * 0.6) / (d || 1); ux += (o.x - q.x) * e; uy += (o.y - q.y) * e } }
    if (c[i] > 0.2) ux = uy = 0; o.vx += (ux - o.vx) * 0.14; o.vy += (uy - o.vy) * 0.14; const X = clamp(o.x + o.vx * DT, 4, N - 5), Y = clamp(o.y + o.vy * DT, 4, N - 5), j = ix(X, Y), n = Math.hypot(o.vx, o.vy) || 1, p = ix(o.x + o.vx / n * 1.4, o.y + o.vy / n * 1.4)
    if (n > 0.6) { let a = Math.atan2(o.vy, o.vx) - o.ang; a = Math.atan2(Math.sin(a), Math.cos(a)); o.ang += clamp(a, -0.04, 0.04) }
    const land = (q) => g[q] + l[q] > o.z + 0.1 && c[q] < 0.2; o.dry = (dep < 0.3 && c[i] < 0.2) || land(p) ? (o.dry || 0) + DT : 0; if (!land(j)) { o.x = X; o.y = Y }
    if (l[i] > 0.15 || f[i] > 0.4) return knock(o); let foe = 0; near(o.x, o.y, 2.2, () => { foe = 1 }); o.bit = foe ? (o.bit || 0) + DT : 0; if (o.bit > 1.4) { o.bit = 0; knock(o); if (o.hp <= 0) return }
    if (o.dry > 0.35 && !home(land(p) ? p : i)) { o.dry = 0; if (!o.rock) { o.rock = 1; say('stuck', { id: o.id, x: o.x, y: o.y }) } } else if (o.dry > 0.35) { o.hp = 0; S.saved.push({ id: o.id, k: o.k }); say('ashore', { id: o.id, k: o.k, x: o.x, y: o.y }) }
  }
  function house(b) {
    const i = ix(b.x, b.y), zg = ground(S, b.x, b.y); if (b.hp <= 0) { b.z = zg; return }
    if (b.k === 'wheel' || b.k === 'kiln' || b.k === 'hive') { let q = 0; if (b.k === 'hive') { let n = 0, s = 0; disc(b.x, b.y, 6, (z) => { s += f[z] > 0.2 ? -9 : v[z]; n++ }); q = s / n > 0.55 ? 9 : 0 } else if (b.k === 'wheel') disc(b.x, b.y, 2.7, (z) => { if (w[z] > 0.08) q = Math.max(q, Math.hypot(fx[z], fy[z])) }); else disc(b.x, b.y, 4.2, (z) => { q = Math.max(q, l[z] > 0.06 ? 9 : 0) }); if (q > DRY) b.run += DT; if (!b.on && b.run > 1.5) { b.on = true; say('works', { id: b.id, k: b.k, x: b.x, y: b.y }) } }
    if (b.z > zg + 0.3) { b.vz = (b.vz || 0) - 26 * DT; b.z += b.vz * DT; b.top = Math.max(b.top ?? b.z, b.z); if (b.z <= zg) { if (b.top - zg > 2.6) hurt(b, 1, 'fall'); b.z = zg; b.vz = 0; b.top = null } } else { b.z = zg; b.vz = 0; b.top = null }
    const hit = (key, on, need, why) => { b[key] = on ? (b[key] || 0) + DT : Math.max(0, (b[key] || 0) - DT * 0.5); if (b[key] > need) { b[key] = 0; if (key === 'fire') b.burnt = 1; hurt(b, 1, why) } }
    hit('wet', w[i] > (has('stilts') ? 1.8 : 1) * (way === 'tide' ? 2 : 1) * (b.k === 'wheel' ? 2.6 : 1), 1.8, 'flood'); hit('hot', l[i] > 0.12, way === 'cinder' ? 1.6 : 0.9, 'lava'); hit('fire', !b.burnt && b.k !== 'kiln' && !has('stonework') && !(way === 'cinder' && rk[i] > 0.5) && (f[i] > 0.3 || f[i + 1] > 0.5 || f[i - 1] > 0.5 || f[i + N] > 0.5 || f[i - N] > 0.5), 2.1, 'fire')
  }
  const frame = () => out.push(shot(S, seaNow, T()))

  for (const b of S.builds) { b.run = 0; b.on = false; b.burnt = 0 }
  const fields = () => { field = {}; for (const kd of new Set(live().filter((t) => !FOES[t.k].still).map((t) => t.k))) field[kd] = flow(kd) }
  const talus = () => { if (step % 4 === 0) slump() }, bodies = (move) => { for (const t of S.things) if (t.hp > 0) { if (move) walk(t); else { const zg = ground(S, t.x, t.y); if (t.z < zg) t.z = zg; else if (t.z > zg + 0.25) t.top = Math.max(t.top ?? t.z, t.z) } } for (const b of S.builds) if (move) house(b); else { const zg = ground(S, b.x, b.y); if (b.z < zg) b.z = zg } }
  for (const t of S.things) { t.site = null; t.caught = t.torn = t.slam = t.hold = 0; t.rip = t.held = 0 }
  if (frames) frame()
  for (const e of foresee) if (e.k === 'ebb') seaNow += e.d; else if (e.k === 'freeze') { for (let i = 0; i < M; i++) if (w[i] > 0.03 && w[i] < 2.2 && Math.hypot(i % N - N / 2, ((i / N) | 0) - N / 2) < 50 + 3 * Math.sin(i % N * 0.3) + 3 * Math.cos(((i / N) | 0) * 0.23)) { c[i] += w[i]; w[i] = fx[i] = fy[i] = 0 } say('frost', { x: N / 2, y: N / 2, r: 40 }) } else if (e.k === 'blow') wind.push({ x: N / 2, y: N / 2, r: 110, dx: e.dx, dy: e.dy, p: 0.3, shove: 3.4, for: MAIN })
  for (const p of plays) { casting++; if (CARDS[p.id].great) S.charge = 0 // each card gets half a second of its own, while everything alive holds its breath
    const C = CARDS[p.id]; const mem = {}; say('cast', { card: p.id, x: p.pts[0]?.[0], y: p.pts[0]?.[1] })
    for (let q = 0; q < PRE; q++) { C.apply(api, p, (q + 1) / PRE, 1 / PRE, mem, q === PRE - 1); if (p.ch && q === PRE - 1) infuse(p); water(false); talus(); if (step % 2 === 0) lava(); bodies(false); step++; if (frames && step % KEY === 0) frame() }
  }
  const ready = out.length - 1
  for (const e of foresee) if (e.k === 'spawn') spawn(e.kind, e.x, e.y, e); else if (e.k === 'drift') { S.adrift.push({ id: S.uid++, k: e.kind, x: e.x, y: e.y, z: seaNow, vx: 0, vy: 0, hp: 2, ang: hash(e.turn, 7) * 6 }); say('adrift', { k: e.kind, x: e.x, y: e.y }) } else if (e.k === 'wave' || e.k === 'rain' || e.k === 'erupt') say(e.k, { side: e.side })
  for (const t of S.things) if (t.hold) t.held = Math.max(t.held || 0, t.hold)
  fields()
  for (let q = 0; q < MAIN; q++) {
    if (q === 84) for (const e of foresee) if (e.k === 'bolt') strike(e.x, e.y, 3, 3.4, true); else if (e.k === 'star') { say('star', { x: e.x, y: e.y }); disc(e.x, e.y, 6, (i, d) => { g[i] = Math.max(0.4, g[i] + (d < 0.7 ? -3.4 * (1 - d) : 0.7)); v[i] *= 0.2; if (d < 0.35) rk[i] = 1 }); near(e.x, e.y, 6.5, (t) => hurt(t, 4, 'star')); blast(e.x, e.y, 13, 17); shock(e.x, e.y, 6) }
    for (const p of S.springs) disc(p.x, p.y, 1.9, (i) => { w[i] += p.p })
    for (const p of S.vents) if (q < 110) disc(p.x, p.y, 1.7, (i) => { l[i] += p.p })
    for (const e of foresee) if ((e.k === 'erupt' || e.k === 'ooze') && q < e.for * 30) disc(S.peak.x, S.peak.y, 2.2, (i) => { l[i] += e.p * DT })
    for (const e of fxs) if (q < e.for) e.run(q)
    if (q % 40 === 39) fields()
    water(true); talus(); if (step % 2 === 0) lava(); if (step % 6 === 0) burn(); bodies(true); for (const o of S.adrift) if (o.hp > 0) sail(o); step++
    if (frames && step % KEY === 0) frame()
  }
  // the turn is over: tide keeps its rise, ice thins, bells ring
  S.sea = S.sea + rise; const bells = live().filter((t) => t.k === 'bell').length; if (bells) { S.sea += 0.5 * bells; say('toll', { n: bells }) }
  for (let i = 0; i < M; i++) if (c[i] > 0 && S.biome !== 2) { const r = Math.min(c[i], has('rime') ? 0.4 : 1.2); c[i] -= r; w[i] += r * 0.9 }
  for (let i = 0; i < M; i++) if (v[i] > 0.05 && v[i] < (way === 'green' ? THIN : 0.95) && !f[i] && w[i] < 0.4) v[i] = Math.min(way === 'green' ? THIN : 1, v[i] + 0.06)
  if (way === 'green') { const o = v.slice(); for (let y = 1; y < N - 1; y++) for (let x = 1, i = y * N + 1; x < N - 1; x++, i++) if (o[i] < THIN && !f[i] && w[i] < 0.3 && l[i] <= 0 && g[i] > S.sea && Math.max(o[i - 1], o[i + 1], o[i - N], o[i + N]) > 0.6) v[i] = Math.min(THIN, v[i] + 0.11 * (1 - 0.6 * rk[i])) }
  if (S.peak && S.goal === 'peak') { let q = 0; disc(S.peak.x, S.peak.y, 2.5, (i) => { q += w[i] - l[i] }); if (q / 20 > 0.5) { S.doused = (S.doused || 0) + 1; say('doused', { x: S.peak.x, y: S.peak.y, n: S.doused }) } }
  S.adrift = S.adrift.filter((o) => o.hp > 0); for (const o of S.adrift) { o.vx = o.vy = o.bit = o.dry = o.rock = 0 }
  S.things = live(); for (const t of S.things) { t.vx = t.vy = 0 } S.turn++; settle(S)
  const L = S.builds.find((b) => b.k === 'light')
  const calm = S.goal === 'hold' && S.way && !S.things.length && !S.adrift.length && !S.script.some((e) => e.turn >= S.turn && (e.k === 'spawn' || e.k === 'drift' || e.k === 'wave'))
  S.over = !L || L.hp <= 0 ? 'lost' : S.goal === 'crab' && S.turn > S.from + 1 && !S.things.some((t) => t.k === 'crab') ? 'won' : S.goal === 'peak' && S.doused >= 3 ? 'won' : calm || S.turn >= S.turns ? 'won' : null
  // nobody left, and nothing this coming turn: the next crest does not wait
  if (!S.over && way && S.goal === 'hold') while (!S.things.length && !S.adrift.length && S.turns > S.turn + 1 && !S.script.some((e) => e.turn === S.turn && (e.k === 'spawn' || e.k === 'drift' || e.k === 'wave'))) { S.script = S.script.filter((e) => e.turn !== S.turn).map((e) => (e.turn > S.turn ? { ...e, turn: e.turn - 1 } : e)); S.turns--; S.early = (S.early || 0) + 1; say('hurry', {}) }
  return { S, out, ev, ready, total, pay }
}
// For the forecast and the bots: how good is where this leaves us?
export const worth = (S) => S.builds.reduce((a, b) => a + (b.k === 'light' ? b.hp * 5 : b.k === 'house' ? b.hp * 4 : b.hp * 3 + (b.on ? 1.5 : 0)), 0) - S.things.reduce((a, t) => { const b = Math.min(60, ...S.builds.filter((q) => q.hp > 0).map((q) => Math.hypot(q.x - t.x, q.y - t.y))); return a + t.hp * 0.9 + (60 - b) * 0.05 }, 0) - (S.sea - SEA) * 1.5 + (S.doused || 0) * 8 + (S.saved || []).length * 7 + (S.adrift || []).reduce((a, o) => a + o.hp - Math.hypot(o.x - N / 2, o.y - N / 2) * 0.06, 0)
