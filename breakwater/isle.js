// Small islands for the title, the lesson and the toy box. The real one is in home.js.
import { N, M, SEA, blank, rng, clamp, ground, settle, FOES } from './sim.js'
export function noise(r) { const p = Array.from({ length: 289 }, () => r()), q = (x, y) => p[(((y % 17) + 17) % 17) * 17 + (((x % 17) + 17) % 17)], s = (t) => t * t * (3 - 2 * t); return (x, y) => { const X = Math.floor(x), Y = Math.floor(y), a = s(x - X), b = s(y - Y); return (q(X, Y) * (1 - a) + q(X + 1, Y) * a) * (1 - b) + (q(X, Y + 1) * (1 - a) + q(X + 1, Y + 1) * a) * b } }
export const SHAPES = { // height in 0..1 from centred coords (-1..1)
  hill: (x, y, n) => Math.exp(-(x * x + y * y) * 2.6) * 0.95,
  twins: (x, y) => Math.max(Math.exp(-((x + 0.36) ** 2 + (y - 0.2) ** 2) * 7), Math.exp(-((x - 0.36) ** 2 + (y + 0.2) ** 2) * 7)) * 0.9 + Math.exp(-(x * x + y * y) * 2.4) * 0.35,
  atoll: (x, y) => { const d = Math.hypot(x, y); return Math.exp(-(((d - 0.5) / 0.17) ** 2)) * (0.62 + 0.25 * Math.sin(Math.atan2(y, x) * 2)) + 0.1 },
  valley: (x, y) => Math.exp(-(x * x + y * y) * 1.9) * (0.35 + 0.75 * Math.min(1, Math.abs(x + 0.25 * Math.sin(y * 4)) * 2.4)),
  mesa: (x, y) => { const d = Math.max(Math.abs(x) * 1.05, Math.abs(y) * 1.2); return clamp((0.62 - d) * 5, 0, 0.6) + Math.exp(-(x * x + y * y) * 2) * 0.22 },
  spine: (x, y) => Math.exp(-((y - 0.3 * Math.sin(x * 3)) ** 2) * 14) * clamp(1.2 - Math.abs(x) * 1.25, 0, 1) * 0.85 + Math.exp(-(x * x + y * y) * 3) * 0.2,
  peak: (x, y) => { const d = Math.hypot(x, y); return d < 0.1 ? 1.02 - (0.1 - d) * 3.4 : 1.15 * Math.exp(-d * 2.5) + 0.06 },
}
export const BIOMES = [{ name: 'The Shoals' }, { name: 'The Cinders' }, { name: 'The Rime' }]
const POOL = [[['wader', 1], ['stilt', 1.7], ['eel', 1.5]], [['wader', 1], ['ember', 1.3], ['shell', 2.4], ['stilt', 1.6]], [['wader', 1], ['shell', 2.4], ['eel', 1.5], ['stilt', 1.6], ['bell', 2]]]
export const GOALS = {
  hold: { name: 'Hold', text: (S) => `${S.turns - S.turn} ${S.turns - S.turn === 1 ? 'turn' : 'turns'} until dawn.` }, surge: { name: 'Surge', text: (S) => `A great wave lands on turn ${S.big + 1}. Get ready for it.` },
  crab: { name: 'Old Barnacle', text: (S) => `Kill it, or last until dawn: ${S.turns - S.turn} more turns.` },
  peak: { name: 'The Mountain', text: (S) => `Leave water standing in the crater at the end of 3 turns, or last ${S.turns - S.turn} more.` }, moon: { name: 'The Moon', text: (S) => `The sea will not stop rising. Keep the light above it for ${S.turns - S.turn} more turns.` },
}
export function makeIsle(seed, { act = 0, layer = 0, goal = 'hold', light = 10, maxLight = 10, relics = [], late = 0 } = {}) {
  const r = rng(seed), n1 = noise(r), n2 = noise(r), S = blank(), shape = goal === 'peak' ? 'peak' : goal === 'moon' ? 'hill' : act === 1 && r() < 0.5 ? 'peak' : r.pick(['hill', 'twins', 'atoll', 'valley', 'mesa', 'spine']), rot = r() * 6.28, cs = Math.cos(rot), sn = Math.sin(rot)
  Object.assign(S, { seed, biome: act, goal, shape, relics, turns: 5 }); const amp = goal === 'moon' ? 15 : shape === 'peak' ? 13 : 9.5
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = (x / (N - 1) * 2 - 1), Y = (y / (N - 1) * 2 - 1), a = X * cs - Y * sn, b = X * sn + Y * cs, i = y * N + x, wob = (n1(x / 11, y / 11) - 0.5) * 0.24
    const e = Math.max(Math.abs(X), Math.abs(Y)), fall = clamp((0.98 - e) * 5.5, 0, 1); let h = SHAPES[shape](a + wob, b + wob * 0.8, 0) * 1.0
    h = 1.6 + (h * amp + (n2(x / 7, y / 7) - 0.5) * 2 + (n1(x / 3.2, y / 3.2) - 0.5) * 0.6) * fall; S.g[i] = Math.max(0.6, h)
  }
  for (let q = 0; q < 2; q++) for (let y = 1; y < N - 1; y++) for (let x = 1, i = y * N + 1; x < N - 1; x++, i++) S.g[i] = (S.g[i] * 4 + S.g[i - 1] + S.g[i + 1] + S.g[i - N] + S.g[i + N]) / 8
  for (let i = 0; i < M; i++) { S.w[i] = Math.max(0, SEA - S.g[i]); const h = S.g[i] - SEA, x = i % N, y = (i / N) | 0; S.v[i] = h > 0.5 && h < 6.5 ? clamp((n1(x / 5 + 7, y / 5) - (act === 1 ? 0.5 : act === 2 ? 0.45 : 0.3)) * 1.9, 0, 1) : 0; if (act === 2 && h > -0.4 && h < 0 && n2(x / 6, y / 6) > 0.5) S.v[i] = 0 }
  if (shape === 'peak') { let bi = 0, b = -1; for (let y = N / 2 - 14; y < N / 2 + 14; y++) for (let x = N / 2 - 14; x < N / 2 + 14; x++) { let q = 0; for (let dy = -6; dy <= 6; dy += 3) for (let dx = -6; dx <= 6; dx += 3) q += S.g[(y + dy) * N + x + dx]; if (q > b) { b = q; bi = y * N + x } } const px = bi % N, py = (bi / N) | 0; S.peak = { x: px, y: py }; const top = Math.max(...[...Array(81)].map((_, q) => S.g[(py - 4 + ((q / 9) | 0)) * N + px - 4 + q % 9])); for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) { const d = Math.hypot(dx, dy), i = (py + dy) * N + px + dx; if (d < 3) { S.g[i] = top - 2.2; if (goal !== 'peak') S.l[i] = 0.25 } else if (d < 6) S.g[i] = Math.max(S.g[i], top + 0.3 - Math.abs(d - 4) * 0.9); if (d < 7) S.v[i] = 0 } }
  // homes: gentle ground, above the tide, apart from one another
  const spots = []; for (let y = 14; y < N - 14; y++) for (let x = 14; x < N - 14; x++) { const h = ground(S, x, y), sl = Math.max(Math.abs(ground(S, x + 2, y) - ground(S, x - 2, y)), Math.abs(ground(S, x, y + 2) - ground(S, x, y - 2))); if (h > SEA + 0.9 && sl < 2.6 && !(S.peak && Math.hypot(x - S.peak.x, y - S.peak.y) < 13)) spots.push({ x, y, h, sl, q: r() }) }
  const far = (o, d) => S.builds.every((b) => Math.hypot(b.x - o.x, b.y - o.y) > d), place = (k, hp, max, l) => { const o = l.find((q) => far(q, k === 'basin' ? 13 : 9)) || l.find((q) => far(q, 5)); if (!o) return null; const b = { id: S.uid++, k, x: o.x, y: o.y, z: 0, hp, max }; S.builds.push(b); return b }
  place('light', light, maxLight, spots.filter((o) => goal !== 'peak' || Math.hypot(o.x - S.peak.x, o.y - S.peak.y) > 23).sort((a, b) => (goal === 'moon' ? b.h - a.h : b.h * 0.5 + b.q * 3 - a.h * 0.5 - a.q * 3)))
  const mixed = [...spots].sort((a, b) => a.q - b.q), homes = goal === 'moon' ? 3 : 3 + (r() < 0.5 ? 1 : 0); for (let i = 0; i < homes; i++) place('house', 3, 3, mixed)
  for (const b of S.builds) { const deep = b.k === 'basin', h = ground(S, b.x, b.y); for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.hypot(dx, dy), i = Math.round(b.y + dy) * N + Math.round(b.x + dx); if (d < 3) { S.g[i] += (h - S.g[i]) * (d < 1.6 ? 1 : 0.6); S.v[i] *= 0.2 } if (deep) { if (d < 2) S.g[i] = h - 1.6; else if (d < 3.2) S.g[i] = h + 0.2; S.v[i] = d < 3.6 ? 0 : S.v[i] } } b.z = ground(S, b.x, b.y) }
  // the forecast: everything the sea will do, decided now and shown to you
  const beach = () => { for (let q = 0; q < 200; q++) { const s = Math.floor(r() * 4), t = 12 + r() * (N - 24), x = [t, N - 10, t, 9][s], y = [9, t, N - 10, t][s]; if (S.script.every((e) => e.k !== 'spawn' || Math.hypot(e.x - x, e.y - y) > 4)) return { x, y } } return { x: N / 2, y: 9 } }
  const hard = act * 1.5 + layer * 0.45 + (late >= 1 ? 0.8 : 0), group = (turn, budget) => { const at = beach(), pool = POOL[act].filter(([k]) => (act || layer > 0 || k === 'wader') && !(k === 'bell' && turn > 3)); let q = 0; while (budget >= 0.9 && q < 5) { const l = pool.filter((p) => p[1] <= budget + 0.2); if (!l.length) break; const [k, c] = r.pick(l); budget -= c; let p = q === 0 ? at : { x: clamp(at.x + (r() - 0.5) * 12, 4, N - 5), y: clamp(at.y + (r() - 0.5) * 12, 4, N - 5) }; if (k === 'bell') { const w = [...Array(60)].map(() => ({ x: 10 + r() * (N - 20), y: 10 + r() * (N - 20) })).find((o) => { const h = ground(S, o.x, o.y); return h < SEA - 0.6 && h > 1 && far(o, 14) }); if (w) p = w } S.script.push({ k: 'spawn', kind: k, turn, x: p.x, y: p.y }); q++ } }
  const wave = (turn, h) => S.script.push({ k: 'wave', turn, side: Math.floor(r() * 4), h })
  const T = S.turns
  if (goal === 'hold' || goal === 'basin') { for (let t = 0; t < T - 1; t++) group(t, (goal === 'basin' ? 0.9 : 1.6) + hard * 0.8 + t * 0.45); if (layer > 0) { const t = 2 + Math.floor(r() * 2), k = act === 0 ? r.pick(['wave', 'rain']) : act === 1 && S.peak ? 'erupt' : r.pick(['wave', 'rain', 'wave']); if (k === 'wave') wave(t, 2.8 + act * 0.7); else if (k === 'rain') S.script.push({ k: 'rain', turn: t, p: 0.16 + act * 0.05 }); else { S.script.push({ k: 'erupt', turn: t, p: 2.2, for: 3.6 }); S.script.push({ k: 'erupt', turn: t + 1, p: 1.6, for: 3 }) } } }
  if (goal === 'surge') { S.big = 3; const s = Math.floor(r() * 4), h = 6.4 + act * 0.9 + (late >= 2 ? 0.8 : 0); S.script.push({ k: 'wave', turn: 1, side: s, h: 1.8 }, { k: 'wave', turn: S.big, side: s, h }, { k: 'wave', turn: S.big, side: (s + (r() < 0.5 ? 1 : 3)) % 4, h: h * 0.75 }); for (const t of [0, 2]) group(t, 1.2 + hard * 0.6) }
  if (late >= 3) S.sea += 0.4; if (late >= 4) for (const b of S.builds) if (b.k === 'house') b.hp = b.max = 2
  S.name = r.pick(['Little', 'Old', 'Saint', 'Far', 'Lost', 'Widow’s', 'Low', 'Gull', 'Candle', 'Salt']) + ' ' + r.pick(['Orrin', 'Skerry', 'Marrow', 'Hythe', 'Ness', 'Tamsin', 'Holm', 'Wick', 'Pell', 'Anstey'])
  return settle(S)
}
export const forecast = (S, turn) => S.script.filter((e) => e.turn === turn)
export { FOES }
