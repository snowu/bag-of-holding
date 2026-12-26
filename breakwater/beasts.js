// What comes out of the sea. Low-poly, but each is one clear shape you can name from far off:
// a hunched drowned man, a heron on stilts, a walking boulder, a lit match, a mole, a stonecutter.
// Front is +z. b is the vertex shader's [movement, pivot height, pivot or phase, rate].
const STILL = [0, 0, 0, 0], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l) }
const GLOW = [1, .86, .5], BONE = [.93, .87, .74], INK = [.1, .11, .17]
export function sculptor() {
  const v = []; let n = 0
  const tri = (a, b, c, col, bn, em) => { const m = unit(cross(sub(b, a), sub(c, a))), j = em ? 1 : 0.93 + ((n++ * 37) % 11) / 11 * 0.14; for (const p of [a, b, c]) v.push(...p, ...m, col[0] * j, col[1] * j, col[2] * j, em, ...bn) }
  const o = { v,
    // A tapering, many-sided body along a line of [x, y, z, half width, half height, colour?]
    loft(l, k, col, bn = STILL, em = 0, turn = 0) {
      const rings = l.map((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], t = unit(sub(b, a)), s = unit(cross(Math.abs(t[1]) > 0.93 ? [0, 0, 1] : [0, 1, 0], t)), u = cross(t, s); return Array.from({ length: k }, (_, q) => { const g = (q + turn) / k * 6.28319, c = Math.cos(g) * p[3], d = Math.sin(g) * (p[4] ?? p[3]); return [p[0] + s[0] * c + u[0] * d, p[1] + s[1] * c + u[1] * d, p[2] + s[2] * c + u[2] * d] }) })
      for (let i = 0; i + 1 < l.length; i++) for (let q = 0; q < k; q++) { const r = (q + 1) % k, A = rings[i][q], B = rings[i][r], C = rings[i + 1][r], D = rings[i + 1][q], c = l[i][5] || col; if (l[i][3] > 0.005) tri(A, B, C, c, bn, em); if (l[i + 1][3] > 0.005) tri(A, C, D, c, bn, em) }
      for (const [e, f] of [[0, 1], [l.length - 1, 0]]) if (l[e][3] > 0.005) for (let q = 1; q + 1 < k; q++) { const R = rings[e]; f ? tri(R[0], R[q + 1], R[q], l[e][5] || col, bn, em) : tri(R[0], R[q], R[q + 1], l[e][5] || col, bn, em) }
      return o
    },
    // hip, knee and foot, with a flat toe
    leg(x, z, hip, knee, foot, w, col, phase, rate, toe = 0.3) { const b = [phase, hip, 0, rate]; return o.loft([[x, hip, z, w], [x + knee[0], hip * knee[2], z + knee[1], w * 0.72], [x + foot[0], 0.12, z + foot[1], w * 0.5]], 5, col, b).loft([[x + foot[0], 0.1, z + foot[1] - w * 0.6, w * 0.8, 0.1], [x + foot[0], 0.07, z + foot[1] + toe, w * 0.5, 0.05]], 5, col, b) },
    spike(x, y, z, w, dx, dy, dz, col, bn = STILL, em = 0, k = 4) { return o.loft([[x, y, z, w], [x + dx, y + dy, z + dz, 0]], k, col, bn, em) },
    eyes(x, y, z, r, col = GLOW, bn = STILL) { for (const s of [-1, 1]) o.loft([[s * x, y, z - r * .5, r, r * .8], [s * x * 1.02, y, z + r * .35, r * .55, r * .45]], 6, col, bn, 1); return o },
  }
  return o
}
const ARM = (y, z = 0, swing = 0) => [4, -1, y, swing]
export const BEASTS = {
  wader(b) { // drowned, hunched, arms nearly to the ground, weed for a hood
    const c = [.2, .56, .52], d = [.12, .34, .36], w = [.36, .62, .3]
    for (const s of [-1, 1]) { b.leg(s * .3, -.12, .95, [s * .12, .2, .52], [s * .08, -.05], .2, d, s < 0 ? 1 : 2, 5, .38); const a = ARM(1.75, 0, s * .5); b.loft([[s * .58, 1.75, .12, .24], [s * .98, 1.15, .28, .17], [s * .86, .62, .62, .2]], 5, c, a).loft([[s * .86, .66, .58, .22], [s * .84, .36, .86, .06]], 5, d, a) }
    b.loft([[0, .72, -.12, .34, .3], [0, 1.2, -.14, .5, .4], [0, 1.75, 0, .78, .5], [0, 2.02, .16, .4, .3]], 7, c).loft([[0, 1.72, .2, .34, .34], [0, 1.72, .56, .4, .36], [0, 1.6, .84, .26, .2]], 7, d).eyes(.19, 1.76, .82, .13)
    b.loft([[0, 2.3, .1, .06], [0, 2.12, .22, .5], [0, 1.94, .3, .56]], 7, w); for (const [x, z, h] of [[-.52, .3, .7], [-.38, -.18, 1], [.02, -.3, 1.2], [.4, -.16, .85], [.54, .3, .6]]) b.spike(x, 2.02, z, .13, x * .2, -h, -.12, w)
  },
  skitter(b) { // a flat little thing, all legs, with two pincers up
    const c = [.93, .5, .62], d = [.6, .24, .4]
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const z = (i - 1) * .42, k = (i % 2 ? 1 : 2), p = [s < 0 ? k : 3 - k, .6, i, 9]; b.loft([[s * .4, .5, z, .09], [s * .95, .78, z * 1.4, .08], [s * 1.2, 0, z * 1.8, .03]], 4, d, p) }
    b.loft([[0, .5, -.75, .12, .08], [0, .58, -.4, .6, .27], [0, .6, .1, .7, .34], [0, .52, .6, .36, .18]], 7, c); for (const s of [-1, 1]) b.loft([[s * .34, .5, .55, .1], [s * .55, .62, .95, .12], [s * .42, .98, 1.12, .19], [s * .28, 1.28, 1.1, 0]], 5, d, ARM(.5, 0, s * .4))
    b.eyes(.17, .76, .5, .12, [1, 1, .85])
  },
  stilt(b) { // a heron in a lampshade: tiny body, absurd legs, a long bill
    const c = [.6, .48, .86], d = [.32, .24, .52], e = [.86, .78, 1]
    for (const [x, z, k] of [[-1, 1, 1], [1, 1, 2], [-1, -1, 2], [1, -1, 1]]) { const p = [k, 4.2, 0, 3.2]; b.loft([[x * .35, 4.15, z * .3, .15], [x * 1.25, 4.75, z * .85, .13, .13], [x * 1.05, 2.3, z * .95, .09], [x * 1.3, 0, z * 1.15, .05]], 5, d, p) }
    b.loft([[0, 3.75, 0, .3], [0, 4.05, 0, .82], [0, 4.55, 0, .98], [0, 5.1, -.05, .5], [0, 5.5, -.12, .06]], 8, c).loft([[0, 4.02, 0, .84], [0, 4.2, 0, 1.08], [0, 4.3, 0, .92]], 8, e)
    b.loft([[0, 4.5, .72, .26], [0, 4.4, 1.25, .17], [0, 3.6, 2.15, 0]], 5, BONE, ARM(4.5, 0, 0)).eyes(.36, 4.72, .84, .19)
  },
  shell(b) { // a boulder with a head: low, wide, ridged
    const c = [.86, .47, .27], c2 = [.98, .68, .36], d = [.42, .28, .28]
    for (const [x, z, k] of [[-1, 1, 1], [1, 1, 2], [-1, -1, 2], [1, -1, 1]]) b.leg(x * 1.02, z * .85, .75, [x * .22, .05, .55], [x * .16, .05], .36, d, k, 3.4, .42)
    b.loft([[0, .42, 0, 1.5, 1.72], [0, .72, 0, 1.72, 1.95]], 8, d, STILL, 0, .5).loft([[0, .7, 0, 1.66, 1.88], [0, 1.25, -.04, 1.5, 1.68, c2], [0, 1.42, -.05, 1.34, 1.5], [0, 1.95, -.1, .9, 1], [0, 2.25, -.12, .34, .4]], 8, c, STILL, 0, .5)
    b.spike(0, 2.1, -.12, .34, 0, .75, -.2, BONE); for (const [x, z] of [[-1.25, .1], [1.25, .1], [-.95, -.95], [.95, -.95], [0, -1.35]]) b.spike(x, 1.55, z, .27, x * .5, .55, z * .4, BONE)
    b.loft([[0, .75, 1.5, .42, .36], [0, .92, 2.05, .5, .4], [0, .84, 2.5, .3, .24]], 6, d, [4, -1, .8, 0]).spike(0, 1.1, 2.4, .13, 0, .42, .22, BONE, [4, -1, .8, 0]).eyes(.27, 1.02, 2.38, .11, GLOW, [4, -1, .8, 0])
  },
  ember(b) { // a struck match: coal below, flame for a head
    const k = [.17, .1, .13], h = [1, .4, .1], y = [1, .78, .28], f = (r) => [3, .5, 0, r]
    for (const s of [-1, 1]) b.leg(s * .24, 0, .62, [s * .16, .12, .5], [s * .14, 0], .13, k, s < 0 ? 1 : 2, 8, .3).loft([[s * .36, 1, .06, .12], [s * .78, .78, .22, .09], [s * .92, 1.12, .42, .13]], 4, k, ARM(1, 0, s * .8))
    b.loft([[0, .5, 0, .22], [0, .78, .02, .46], [0, 1.12, .02, .4], [0, 1.28, .02, .3]], 6, k).loft([[0, .74, .1, .36], [0, .86, .1, .43], [0, .96, .1, .37]], 6, h, STILL, .4)
    b.loft([[0, 1.16, 0, .3], [0, 1.5, 0, .56], [0, 1.95, -.08, .42], [0, 2.5, -.3, .16], [0, 2.95, -.2, 0]], 6, h, f(1), .3).loft([[0, 1.3, .16, .2], [0, 1.52, .24, .38], [0, 1.85, .14, .24], [0, 2.2, .02, 0]], 5, y, f(1), .7)
    b.spike(-.42, 1.5, -.05, .2, -.24, .75, -.12, h, f(1), .3).spike(.42, 1.5, -.05, .2, .26, .6, -.1, h, f(1), .3); b.eyes(.18, 1.52, .62, .1, k)
  },
  delver(b) { // a mole: one long wedge, a drill nose and two spades
    const c = [.5, .34, .25], d = [.3, .2, .17], n = [.95, .5, .5]
    for (const s of [-1, 1]) { b.leg(s * .55, -.85, .45, [s * .16, -.1, .6], [s * .1, -.1], .22, d, s < 0 ? 1 : 2, 5, .3); const a = ARM(.8, 0, s * .7); b.loft([[s * .62, .82, .55, .28], [s * 1.12, .62, .85, .24]], 5, d, a).loft([[s * 1.12, .62, .78, .3, .24], [s * 1.18, .5, 1.15, .52, .16], [s * 1.16, .4, 1.42, .46, .07]], 6, c, a); for (let i = -1; i < 2; i++) b.spike(s * 1.16 + i * .3, .42, 1.36, .13, i * .1, -.18, .62, BONE, a) }
    b.loft([[0, .7, -1.7, .1], [0, .8, -1.3, .62, .5], [0, .95, -.5, .96, .82], [0, .92, .35, .84, .74], [0, .82, .95, .5, .42], [0, .74, 1.35, .26, .24]], 8, c).loft([[0, .74, 1.3, .27], [0, .74, 1.5, .3], [0, .72, 1.95, 0]], 6, n)
    b.loft([[0, 1.5, .5, .4, .4], [0, 1.72, .5, .36, .36], [0, 1.9, .46, .16, .16]], 7, [.85, .62, .2]).loft([[0, 1.62, .84, .2], [0, 1.62, 1, .16]], 6, GLOW, STILL, 1).eyes(.32, 1.12, .92, .08, [1, .95, .8])
  },
  eel(b) { // one long line with a jaw at the end of it
    const c = [.16, .36, .76], g = [.4, .72, 1], w = [3, 1, 0, 0]
    b.loft([[0, .1, -3.2, .02], [0, .16, -2.5, .16, .3], [0, .2, -1.5, .34, .4, g], [0, .24, -1.2, .38, .42], [0, .28, -.4, .48, .46, g], [0, .3, -.1, .5, .46], [0, .34, .8, .52, .46], [0, .5, 1.5, .58, .42], [0, .62, 2.1, .42, .26], [0, .62, 2.6, .16, .1]], 7, c, w).loft([[0, .12, 1.3, .4, .16], [0, .06, 2, .36, .12], [0, .16, 2.5, .1, .06]], 6, g, w)
    b.loft([[0, .62, -2, .03, .02], [0, .95, -.9, .05, .42], [0, 1.05, .1, .05, .46], [0, .8, 1, .03, .05]], 4, g, w); for (const s of [-1, 1]) { b.spike(s * .45, .3, .9, .2, s * .75, .1, -.55, g, w); for (const z of [1.75, 2.15]) b.spike(s * .26, .42, z, .06, 0, -.28, .05, BONE, w) } b.eyes(.4, .84, 1.75, .14, GLOW, w)
  },
  crab(b) { // Old Barnacle: it wears the last lighthouse it ate
    const c = [.78, .27, .26], c2 = [.95, .48, .36], d = [.45, .15, .2], cream = [.94, .88, .78], red = [.8, .26, .24]
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const z = (i - 1) * 1.15, k = i % 2 ? 1 : 2; b.loft([[s * 1.9, 1.9, z, .42], [s * 3.3, 2.75, z * 1.35, .33], [s * 3.75, 1.2, z * 1.6, .22], [s * 4.05, 0, z * 1.75, .06]], 5, d, [s < 0 ? k : 3 - k, 1.9, i, 3]) }
    b.loft([[0, 1.15, 0, 1.9, 1.6], [0, 1.75, 0, 2.7, 2.2]], 9, d, STILL, 0, .5).loft([[0, 1.7, 0, 2.75, 2.25, c2], [0, 2.1, -.05, 2.62, 2.1], [0, 2.95, -.2, 1.95, 1.6], [0, 3.4, -.3, .95, .8]], 9, c, STILL, 0, .5)
    for (const [x, z] of [[-1.9, .5], [1.95, .3], [-1.3, -1.3], [1.4, -1.25], [-.9, 1.25], [1, 1.2]]) b.loft([[x, 2.4, z, .42], [x * 1.06, 3.0, z * 1.05, .2]], 6, BONE)
    b.loft([[-.2, 3.2, -.4, .85], [-.35, 4.3, -.55, .72, .72, red], [-.5, 5.1, -.7, .64], [-.64, 5.8, -.85, .58, .58, red], [-.74, 6.3, -.95, .54]], 8, cream).loft([[-.75, 6.3, -.96, .72], [-.79, 6.48, -1, .72]], 8, INK).loft([[-.79, 6.48, -1, .38], [-.88, 7, -1.09, .34]], 6, GLOW, STILL, 1).loft([[-.88, 7, -1.09, .62], [-.98, 7.5, -1.18, 0]], 8, red)
    for (const [s, k] of [[-1, 1], [1, 1.5]]) { const a = ARM(1.9, 0, s * .25), x = s * 2.3; b.loft([[x, 1.9, 1.3, .45], [x + s * .7, 2.1, 2.3, .4], [x + s * .3, 2.1, 3, .5 * k]], 6, d, a).loft([[x + s * .3, 2.1, 2.8, .5 * k, .4 * k], [x + s * .1, 2.2, 3.5, .85 * k, .55 * k], [x - s * .1, 2.4, 4.2, .6 * k, .32 * k], [x - s * .5, 2.6, 4.2 + .9 * k, .05]], 7, c2, a).loft([[x + s * .5, 1.8, 3.5, .4 * k, .2 * k], [x + s * .2, 1.6, 4.3, .3 * k, .14 * k], [x - s * .3, 1.9, 4 + .85 * k, .03]], 5, c, a) }
    for (const s of [-1, 1]) b.loft([[s * .6, 2.6, 1.9, .16], [s * .72, 3.5, 2.35, .11]], 5, d).loft([[s * .72, 3.4, 2.3, .22], [s * .73, 3.62, 2.42, .34], [s * .74, 3.85, 2.5, .2]], 7, GLOW, STILL, 1)
  },
}
// Every corner's own outward direction, shared by the facets that meet there: what the dark outline grows along.
export function outlined(v) { const at = {}, out = [], n = v.length / 14, key = (i) => [0, 1, 2].map((q) => Math.round(v[i * 14 + q] * 500)).join(); for (let i = 0; i < n; i++) { const a = at[key(i)] ||= [0, 0, 0]; for (let q = 0; q < 3; q++) a[q] += v[i * 14 + 3 + q] } for (let i = 0; i < n; i++) out.push(...v.slice(i * 14, i * 14 + 14), ...unit(at[key(i)])); return out }
