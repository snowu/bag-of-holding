// Builds a table: a shape for the ground, holes, furniture, and who is standing on it.
import { W, H, FOES, HEROES, ground, ball, foe, mate, free, rng, heightAt, startTurn, step, awake } from './sim.js'
const PO = { six: [[5, 5], [95, 5], [3.5, 75], [96.5, 75], [5, 145], [95, 145]], four: [[5, 5], [95, 5], [5, 145], [95, 145]], mid: [[50, 4], [3.5, 58], [96.5, 58], [50, 146]], top: [[5, 5], [50, 4], [95, 5], [3.5, 100], [96.5, 100]], pit: [[50, 62], [5, 5], [95, 5], [5, 145], [95, 145]] }
// Each shape: the land, which hole sets suit it, and furniture it always brings.
export const SHAPES = {
  flat: { name: 'Level cloth', po: ['six', 'six', 'four'], f: () => [] },
  mound: { name: 'The mound', po: ['six', 'four', 'mid'], f: (r) => [{ k: 'hill', x: 50, y: 66, s: 24 + r() * 5, h: 8 + r() * 3 }] },
  twins: { name: 'Twin hills', po: ['six', 'four'], f: () => [{ k: 'hill', x: 26, y: 78, s: 15, h: 7.5 }, { k: 'hill', x: 74, y: 56, s: 15, h: 7.5 }] },
  crater: { name: 'The crater', po: ['pit'], f: () => [{ k: 'ring', x: 50, y: 62, R: 30, s: 9, h: 5.5 }, { k: 'bowl', x: 50, y: 62 }] },
  shelf: { name: 'The shelf', po: ['six', 'four', 'top'], f: (r) => [{ k: 'step', y: 74, s: 24, h: 9, bend: (r() - 0.5) * 34 }] },
  valley: { name: 'The gutter', po: ['mid', 'six'], f: () => [{ k: 'hill', x: -4, y: 62, s: 34, h: 9 }, { k: 'hill', x: 104, y: 62, s: 34, h: 9 }] },
  ridge: { name: 'The ridge', po: ['six', 'four'], f: (r) => { const g = r() < 0.5; return [{ k: 'wall', x0: g ? 0 : 38, y0: 84, x1: g ? 62 : 100, y1: 74, s: 8, h: 6.5 }] } },
  waves: { name: 'Swell', po: ['six', 'four'], f: (r) => [{ k: 'wave', s: 11, h: 2.1, p: r() * 6 }] },
  dish: { name: 'The dish', po: ['pit', 'mid'], f: () => [{ k: 'dish', h: 7 }] },
  jump: { name: 'The jump', po: ['six', 'top'], f: () => [{ k: 'wall', x0: 28, y0: 86, x1: 72, y1: 86, s: 9, h: 6 }], pads: [{ k: 'boost', x: 50, y: 104, r: 9, a: -Math.PI / 2 }] },
}
const ACT = [['flat', 'mound', 'twins', 'ridge', 'shelf'], ['crater', 'valley', 'shelf', 'jump', 'twins', 'waves'], ['dish', 'crater', 'waves', 'jump', 'mound', 'valley']]
export const POOL = [['bully', 'imp', 'spit', 'fuse', 'ember', 'shell'], ['bully', 'spit', 'jelly', 'nurse', 'shell', 'lode', 'rime', 'coil', 'hopper'], ['shell', 'wisp', 'lode', 'jelly', 'ember', 'rime', 'coil', 'hopper', 'nurse', 'fuse']]
const BOSS = ['eight', 'queen', 'house']
export function makeTable(R, kind) {
  const act = R.act, hero = HEROES.find((h) => h.id === R.hero)
  const B = { rs: (R.seed ^ Math.imul(R.floor + 7, 2654435761)) >>> 0, kind, act, hero: R.hero, ch: R.charms, hp: R.hp, maxHp: R.maxHp, shield: R.charms.includes('pad') ? 3 : 0, turn: 0, t: 0, clock: 0, phase: 'set', tilt: [0, 0], line: [], lvl: R.late, balls: [], posts: [], spin: [], pads: [], warps: [], boom: [], ev: [], out: [], combo: 0, heat: 0, rails: 0, hits: 0, skill: 1, dealt: 0, took: 0, kills: 0, pots: 0, pay: 0, fell: 0, shots: 0, best: 0, over: null }
  const r = () => rng(B), pick = (a) => a[(r() * a.length) | 0], boss = kind === 'boss' && BOSS[act]
  B.shape = R.shape || (kind === 'boss' ? ['flat', 'mound', 'flat'][act] : R.floor === 1 ? 'mound' : pick(ACT[act])); const S = SHAPES[B.shape]
  B.feats = S.f(r).filter((f) => f.k !== 'bowl'); B.T = ground(B.feats); B.pockets = PO[boss ? 'four' : pick(S.po)].map(([x, y]) => ({ x, y, r: 6.8 }))
  B.me = ball({ me: true, x: 50, y: 124, r: 5, m: (hero.m || 1.15) * (R.charms.includes('core') ? 1.8 : 1) }); B.balls.push(B.me)
  for (const p of S.pads || []) B.pads.push({ ...p })
  const spot = (q, a, b) => free(B, q, a, b, 0.3)
  if (kind !== 'trick') {
    // furniture: something to use on every table, more of it further in
    const kit = act === 0 ? ['fire', 'post', 'sand', 'fire', 'spring'] : act === 1 ? ['fire', 'volt', 'ice', 'spin', 'warp', 'spring', 'frost'] : ['fire', 'volt', 'frost', 'spin', 'warp', 'ice', 'boost', 'spring']
    for (let i = 0, n = (boss ? 1 : 2) + (act > 0) + (r() < 0.4); i < n; i++) { const k = i || act ? pick(kit) : 'fire'
      if (k === 'spin') { if (B.spin.length) continue; const [x, y] = spot(15, 46, 92); B.spin.push({ x, y, L: 13, a: r() * 6, w: (r() < 0.5 ? -1 : 1) * (1 + r() * 0.5) }) }
      else if (k === 'warp') { if (B.warps.length) continue; const [x, y] = spot(7, 90, 112); B.warps.push({ x, y, r: 6, to: 1 }); const [u, v] = spot(7, 18, 50); B.warps.push({ x: u, y: v, r: 6, to: 0 }) }
      else if (['sand', 'ice', 'boost', 'spring'].includes(k)) { const [x, y] = spot(9, 36, 104); B.pads.push({ k, x, y, r: k === 'spring' ? 6 : 13, a: r() * 6.283 }) }
      else { const [x, y] = spot(6, 34, 100); B.posts.push({ x, y, r: k === 'post' ? 4.6 : 3.6, el: k === 'post' ? null : k }) } }
    if (R.charms.includes('whip')) for (let i = 0; i < 2; i++) { const [x, y] = spot(6, 40, 100); B.posts.push({ x, y, r: 4.6 }) }
  }
  const lvl = act + (R.late >= 1 ? 1 : 0) + (kind === 'elite' ? 1 : 0)
  if (boss) { B.balls.push(foe(B, boss, 50, 44, (R.late >= 3 ? 4 : 0))); for (const t of [['imp', 'imp'], ['bully', 'spit'], ['coil', 'ember']][act]) B.balls.push(foe(B, t, ...free(B, 6, 14, 80), act)) }
  else if (kind === 'trick') { B.tries = 3; B.stars = 3; for (let i = 0; i < 3; i++) { // each star waits within reach of a hole of its own
    let x, y, n = 0; const p = B.pockets[(i * 2 + (R.floor % 2)) % B.pockets.length]; do [x, y] = free(B, 4.6, 20, 100); while (n++ < 40 && (Math.hypot(x - p.x, y - p.y) > 34 || Math.hypot(x - p.x, y - p.y) < 15)); const b = ball({ star: true, x, y, r: 4.6 }); b.z = heightAt(B, x, y) + b.r; B.balls.push(b) } }
  else if (kind !== 'toy') { let left = (R.floor === 1 ? 3.4 : 5.6) + act * 2.6 + Math.max(0, R.at.layer) * 0.95 + (kind === 'elite' ? 3 : 0) + (R.late >= 2 ? 2 : 0), n = 0; const used = {}, pool = POOL[act].concat('imp')
    while (left > 1.3 && n < 8) { const o = pool.filter((t) => FOES[t].cost <= left + 0.4 && (used[t] || 0) < (t === 'nurse' ? 1 : t === 'imp' ? 3 : 2)); if (!o.length) break; const t = pick(o); used[t] = (used[t] || 0) + 1; left -= FOES[t].cost; n++; B.balls.push(foe(B, t, ...free(B, FOES[t].r, 13, 92), lvl)) } }
  // somebody who lost here, waiting near a hole. Pot them before the last monster falls.
  if ((kind === 'fight' || kind === 'elite') && R.floor > 1 && r() < 0.6) { let x, y, n = 0; const p = pick(B.pockets); do [x, y] = free(B, 4.4, 18, 118); while (n++ < 40 && (Math.hypot(x - p.x, y - p.y) > 36 || Math.hypot(x - p.x, y - p.y) < 16)); const b = ball({ soul: true, x, y, r: 4.4, no: 1 + ((r() * 15) | 0) }); b.z = heightAt(B, x, y) + b.r; B.balls.push(b) }
  for (const t of kind === 'trick' ? [] : R.mates) B.balls.push(mate(B, t, ...free(B, 5, 62, 112)))
  // let everything settle, so nobody starts on a slope it would roll off
  B.quiet = true; for (let i = 0; i < 700 && (i < 30 || awake(B)); i++) step(B); B.quiet = false; B.ev = []; B.out = []; B.clock = 0; B.me = B.balls.find((b) => b.me)
  for (const b of B.balls) { b.drop = null; b.fire = b.frost = b.volt = 0 }
  if (!B.balls.some((b) => b.foe) && kind !== 'trick' && kind !== 'toy') B.balls.push(foe(B, 'bully', ...free(B, 6, 14, 80), lvl))
  startTurn(B); B.hp = R.hp; return B
}
