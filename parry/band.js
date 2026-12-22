// The band. Everything is synthesised and scheduled on the audio clock, and the
// same clock judges your timing. Without audio it falls back to the page clock.
let ac = null, out = null, noiseB = null, off = null, muted = () => false
export function start(isMuted) {
  muted = isMuted
  if (!ac) try {
    ac = new AudioContext({ latencyHint: 'interactive' }); const comp = ac.createDynamicsCompressor(); out = ac.createGain(); out.connect(comp); comp.connect(ac.destination)
    noiseB = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  } catch { ac = null }
  volume()
  if (!ac || ac.state === 'running') return Promise.resolve()
  // The clock must not be read until the context really runs, or time would jump.
  return Promise.race([ac.resume(), new Promise((r) => setTimeout(r, 600))]).then(() => { off = null })
}
export const volume = () => { if (out) out.gain.value = muted() ? 0 : 0.8 }
export const suspend = () => ac?.suspend()
// Seconds, matched to what is being heard right now. Smoothed: the raw audio
// clock moves in blocks, which are coarse on some phones.
export function clock() {
  const p = performance.now() / 1000
  if (!ac || ac.state !== 'running') return p + (off ?? 0)
  const d = ac.currentTime - (ac.outputLatency || ac.baseLatency || 0) - p
  off = off == null || Math.abs(d - off) > 0.06 ? d : off + (d - off) * 0.04
  return p + off
}
const lat = () => (ac ? ac.outputLatency || ac.baseLatency || 0 : 0)
const at = (t) => Math.max(ac.currentTime, t) // t is in audio-clock time
function env(g, t, a, v, d) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d) }
function osc(type, f, t, d, v, { f2, a = 0.004, lp, det = 0 } = {}) {
  if (!ac) return; t = at(t); const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = det
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); env(g, t, a, v, d)
  if (lp) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = lp; o.connect(q); q.connect(g) } else o.connect(g)
  g.connect(out); o.start(t); o.stop(t + a + d + 0.05)
}
function hiss(t, d, v, f, type = 'highpass', q = 0.7) { if (!ac) return; t = at(t); const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseB; b.type = type; b.frequency.value = f; b.Q.value = q; env(g, t, 0.002, v, d); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.05) }
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12)
export const pitch = (F, deg) => F.root + 12 + F.scale[deg % F.scale.length] + 12 * Math.floor(deg / F.scale.length)
export function lead(F, deg, t, v = 1, len = 0) {
  const f = hz(pitch(F, deg)), d = 0.35 + len
  if (F.voice === 'flute') { osc('sine', f, t, d, 0.26 * v, { a: 0.02 }); osc('triangle', f * 2, t, d * 0.6, 0.05 * v); hiss(t, 0.05, 0.05 * v, f * 2, 'bandpass', 3) }
  else if (F.voice === 'drum') { osc('sine', f * 0.75, t, 0.3, 0.5 * v, { f2: f * 0.5 }); osc('triangle', f, t, 0.14, 0.2 * v); hiss(t, 0.06, 0.2 * v, 900, 'bandpass') }
  else if (F.voice === 'box') { osc('sine', f * 2, t, 0.7 + len, 0.2 * v); osc('sine', f * 5.04, t, 0.18, 0.06 * v) }
  else if (F.voice === 'glass') { osc('sine', f, t, 0.8, 0.2 * v); osc('sine', f * 2.76, t, 0.5, 0.07 * v); osc('sine', f, t + 0.12, 0.6, 0.06 * v) }
  else if (F.voice === 'reedy') { osc('sawtooth', f, t, d, 0.12 * v, { lp: 1600, a: 0.012 }); osc('square', f / 2, t, d, 0.05 * v, { lp: 900 }) }
  else if (F.voice === 'bell') { for (const [k, a] of [[1, 0.2], [2.01, 0.1], [2.98, 0.07], [4.2, 0.04]]) osc('sine', f * k, t, 1.1 + len - k * 0.15, a * v) }
  else { osc('sawtooth', f, t, d, 0.09 * v, { lp: 2200, a: 0.02 }); osc('sawtooth', f, t, d, 0.09 * v, { lp: 2200, a: 0.02, det: 9 }) }
}
export const hollow = (F, deg, t) => { osc('triangle', hz(pitch(F, deg)) / 2, t, 0.12, 0.16); hiss(t, 0.16, 0.12, 500, 'bandpass', 2) }
// Your blade answers at once; the note it rings completes the phrase.
export const now = () => (ac ? ac.currentTime : 0)
export function clang(F, deg, perfect) { const t = now(); if (perfect) { hiss(t, 0.09, 0.3, 6500); osc('square', 2900, t, 0.06, 0.05, { f2: 2300 }); osc('sine', 4100, t, 0.25, 0.05); lead(F, deg, t, 1.25) } else { hiss(t, 0.06, 0.2, 2500, 'bandpass'); osc('triangle', 420, t, 0.08, 0.18, { f2: 260 }) } }
export function pluck(F, deg, t = now(), v = 1) { const f = hz(pitch(F, deg)); osc('triangle', f, t, 0.5, 0.3 * v); osc('sawtooth', f, t, 0.16, 0.1 * v, { lp: 3000 }); hiss(t, 0.03, 0.12 * v, 5000) }
export function thud() { const t = now(); osc('sine', 130, t, 0.22, 0.5, { f2: 45 }); hiss(t, 0.12, 0.3, 500, 'lowpass') }
export function clank() { const t = now(); osc('square', 190, t, 0.09, 0.16, { f2: 120, lp: 1200 }) }
export function click(t, hi) { osc('sine', hi ? 1500 : 1000, t, 0.05, 0.35) }
export function finale(F, won) { const t = now(); if (won) { [0, 2, 4, 7].forEach((d, i) => lead(F, d, t + i * 0.09, 1, 0.8)); osc('sine', hz(F.root - 12), t, 1.4, 0.5); hiss(t, 1.2, 0.2, 5000) } else [4, 2, 1, 0].forEach((d, i) => osc('triangle', hz(pitch(F, d) - 12), t + i * 0.2, 0.5, 0.2)) }
export function flourish(F) { const t = now(); [2, 4, 7].forEach((d, i) => pluck(F, d, t + i * 0.05, 0.8)) }
const PROG = [0, -4, 3, -2]
// One grid step of the backing. kind is the bar it falls in, heat 0..1 rises as the foe weakens.
export function groove(F, s, t, kind, heat, round, step) {
  if (!ac) return
  const beat = s % F.div === 0, b = s / F.div, bars = F.steps / F.div, tri = F.id === 'waltz', root = F.root - 12 + (kind === 'cut' ? 0 : PROG[round % 4])
  const strong = bars === 7 ? [0, 2, 4].includes(b) : tri ? b % 3 === 0 : b % 2 === 0
  if (s === 0 && kind !== 'count') for (const k of [0, 7, F.scale.includes(4) ? 16 : 15]) osc('sawtooth', hz(root + 12 + k), t, F.steps * step * 0.9, kind === 'parry' ? 0.018 : 0.026, { lp: 500 + heat * 900, a: 0.25 })
  if (kind === 'count') { if (beat) click(t, b === 0); return }
  if (kind === 'plan') { if (beat) hiss(t, 0.03, 0.09, 7000); if (s >= F.steps - F.div) hiss(t, 0.08, 0.18, 1800, 'bandpass'); return }
  if (beat && strong) { osc('sine', 120, t, 0.16, 0.55, { f2: 42 }); osc('triangle', hz(root), t, step * F.div * 0.9, 0.24, { lp: 700 }) }
  if (beat && !strong && kind !== 'cut') { hiss(t, 0.1, 0.13 + heat * 0.06, 1900, 'bandpass'); if (heat > 0.35) osc('triangle', hz(root + (b % 3 === 2 ? 7 : 0)), t, step * F.div * 0.6, 0.15, { lp: 600 }) }
  if (kind !== 'listen' || heat > 0.5) hiss(t, 0.025, beat ? 0.07 : 0.045 + heat * 0.03, 8500)
}
export const toAudio = (t) => t + lat()
