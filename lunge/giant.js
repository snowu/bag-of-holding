// The giant, asleep on her back under the valley, as a few thousand hexagonal columns.
// She is the title screen, the map, and what your run looks like when it is over.
const hyp = Math.hypot, clamp = (v) => Math.max(0, Math.min(1, v)), S = 0.5
const dome = (x, z, cx, cz, rx, rz, h, p = 0.5) => { const d = ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2; return d < 1 ? h * (1 - d) ** p : 0 }
const limb = (x, z, a, b, r, h) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)), d = hyp(x - a[0] - dx * t, z - a[1] - dz * t) / r; return d < 1 ? h * Math.sqrt(1 - d * d) : 0 }
const rand = (x, z) => { const v = Math.sin(x * 127.1 + z * 311.7) * 43758.5; return v - Math.floor(v) }
function body(x, z) {
  const face = dome(x, z, 0, -11.4, 2.7, 3.5, 2.9, 0.42); let h = 0.22 + 0.2 * Math.sin(x * 0.7 + z * 0.4) * Math.cos(z * 0.5) + clamp((hyp(x * 1.5, z * 0.72) - 12.5) / 6) * 2.4, k = 'grass'
  const cloth = Math.max(dome(x, z, 0, -3.4, 4.3, 4.6, 2.6), dome(x, z, 0, 1.6, 3.6, 4.4, 2.1), dome(x, z, 0, 5, 3.8, 3, 1.9), limb(x, z, [-1.7, 5], [-1.9, 13], 1.7, 1.75), limb(x, z, [1.7, 5], [1.9, 13], 1.7, 1.75)); if (cloth > h) { h = cloth + Math.max(0, Math.sin(x * 2.2 + z * 0.6)) * 0.1; k = 'cloth' }
  const arms = Math.max(limb(x, z, [4.1, -5], [5.6, 0], 1.25, 1.9), limb(x, z, [5.6, 0], [1.6, 1.1], 1.05, 3), limb(x, z, [-4.1, -5], [-6, 0.4], 1.25, 1.9), limb(x, z, [-6, 0.4], [-6.3, 5.4], 1.05, 1.5)); if (arms > h) { h = arms; k = 'skin' }
  const hands = Math.max(dome(x, z, 0.9, 0.7, 1.35, 1, 3), dome(x, z, -6.3, 6.6, 1.3, 1.4, 1), ...[0, 1, 2, 3].map((i) => limb(x, z, [-6.9 + i * 0.52, 7.2], [-7.3 + i * 0.72, 8.9], 0.32, 0.85))); if (hands > h) { h = hands; k = 'skin' }
  const feet = Math.max(dome(x, z, -2, 14, 1.1, 1.1, 2.5), dome(x, z, 2, 14, 1.1, 1.1, 2.5), dome(x, z, 0, -7.6, 1.5, 1.6, 1.7)); if (feet > h) { h = feet; k = 'skin' }
  if (z < -10.4 && hyp(x / 4.7, (z + 11.6) / 4.6) < 1) { const g = 1.5 + 0.35 * Math.sin(x * 3 + z * 1.6); if (g > h) { h = g; k = 'hair' } }
  if (face > 0.9 && face > h - 0.7) { h = face; k = 'skin'; h += dome(x, z, 0, -10.8, 0.5, 1.15, 1); h -= dome(x, z, -1.05, -12, 0.72, 0.45, 0.4) + dome(x, z, 1.05, -12, 0.72, 0.45, 0.4); if (Math.abs(z + 11.75) < 0.24 && Math.abs(Math.abs(x) - 1.05) < 0.6) k = 'lash'; if (Math.abs(z + 9.35) < 0.3 && Math.abs(x) < 0.75) { k = 'lip'; h -= 0.05 } if (z < -13.6) k = 'hair' }
  return [Math.max(0.12, h), k]
}
const INK = { grass: [0.13, 0.25, 0.16], cloth: [0.2, 0.32, 0.24], skin: [0.66, 0.4, 0.33], hair: [0.13, 0.08, 0.12], lash: [0.1, 0.05, 0.07], lip: [0.62, 0.16, 0.2] }
export function landscape() { const out = []; for (let j = -38; j <= 40; j++) for (let i = -19; i <= 19; i++) { const x = (i + (j & 1) / 2) * S, z = j * S * 0.866, [h, k] = body(x, z), v = 0.86 + rand(x, z) * 0.28; out.push([x, z, h, S * 0.985, INK[k].map((c) => c * v)]) } return out }
export const heightAt = (x, z) => body(x, z)[0]
// Where row d (1 to 15), lane i of three sits on her.
const ROWS = [12.6, 10.6, 8.6, 6.6, 4.4, 2.5, 0.5, -1.4, -3.2, -5.2, -7.2, -8.6, -9.9, -10.9, -12.7]
export const spotOf = (d, i, n = 3) => { const z = ROWS[d - 1], w = d > 10 ? 1.45 : d > 5 ? 2.1 : 1.9; return [n < 3 ? 0 : (i - 1) * w, z + (n < 3 ? 0 : Math.abs(i - 1) * 0.25)] }
// Extras that sit on the landscape: trees on the valley floor, a village by her open hand.
export const EXTRAS = (() => { const out = []; for (let i = 0; i < 260 && out.length < 60; i++) { const x = (rand(i, 3) - 0.5) * 18, z = (rand(i, 7) - 0.5) * 32, [h, k] = body(x, z); if (k === 'grass' && h < 1.4 && !(x < -4.6 && z > 7)) out.push(['tree', x, z, h, 0.5 + rand(i, 1) * 0.5]) } for (const [x, z] of [[-5.2, 9.7], [-6.2, 10.4], [-7.3, 9.9], [-4.4, 10.8], [-5.6, 11.6], [-7, 11.7], [-8.1, 10.9], [-4.7, 12.4]]) out.push(['house', x, z, body(x, z)[0] - 0.05, 0.85 + rand(x, z) * 0.3]); return out })()
