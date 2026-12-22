// Parry's rules: a duel is a song in four-bar rounds.
//   listen  the foe plays a phrase
//   parry   the same phrase arrives as blows; answer each on its beat and side
//   plan    the foe raises its guard over some steps of the bar
//   cut     your bar: cut on open steps. You only get as many as you earned.
// A weak answer earns nothing, and the next phrase starts straight away.
// Pure logic, driven by an external clock in seconds, so tests can run it dry.
export const PERFECT = 0.055, GOOD = 0.115
export function rng(seed) { let a = seed >>> 0; const f = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }; f.pick = (l) => l[Math.floor(f() * l.length)]; return f }

// steps: grid slots per bar, div: slots per beat, bpm in beats
export const FOES = {
  reed: { name: 'Reed', steps: 8, div: 2, bpm: 92, hp: 34, notes: [3, 5], color: '#8fd6a0', scale: [0, 2, 4, 7, 9], root: 57, voice: 'flute', line: 'Teaches everyone their first song.', trick: 'Listen for one bar, then parry it back.' },
  drum: { name: 'Old Thunder', steps: 12, div: 3, bpm: 80, hp: 58, notes: [4, 8], color: '#ff8a5c', scale: [0, 3, 5, 7, 10], root: 45, voice: 'drum', line: 'Counts in threes. Always has.', trick: 'Triplets: three steps to every beat.' },
  waltz: { name: 'Madame Trois', steps: 12, div: 2, bpm: 132, hp: 58, notes: [4, 8], color: '#ff9ed2', scale: [0, 2, 3, 7, 8], root: 57, voice: 'box', line: 'Will not duel anyone who cannot dance.', trick: 'Three beats to the measure, two measures to the bar.' },
  mirror: { name: 'Looking-Glass', steps: 8, div: 2, bpm: 100, hp: 64, notes: [4, 7], swap: true, color: '#9fd8ff', scale: [0, 2, 4, 6, 9], root: 62, voice: 'glass', line: 'Left is right. Right is left.', trick: 'Every blow lands on the opposite side from the one you heard.' },
  liar: { name: 'The Fibber', steps: 8, div: 2, bpm: 104, hp: 58, notes: [4, 7], hollow: 0.4, color: '#c6a3ff', scale: [0, 1, 4, 5, 7], root: 58, voice: 'reedy', line: 'Never means more than half of it.', trick: 'Hollow notes are feints. Let them go by.' },
  bell: { name: 'Sister Bronze', steps: 8, div: 2, bpm: 88, hp: 64, notes: [3, 5], hold: 0.5, color: '#ffd76a', scale: [0, 2, 5, 7, 9], root: 50, voice: 'bell', line: 'Lets nothing go until it has finished ringing.', trick: 'Long notes: press, hold, and let go where the tail ends.' },
  moth: { name: 'Moth', steps: 8, div: 2, bpm: 98, hp: 70, notes: [4, 7], fade: true, color: '#e9dcc0', scale: [0, 2, 3, 5, 7], root: 60, voice: 'flute', line: 'Eats the page while you are reading it.', trick: 'The marks vanish before the blows come. Remember the tune.' },
  crab: { name: 'Admiral Crab', steps: 8, div: 2, bpm: 94, hp: 76, notes: [4, 7], back: true, color: '#ff7a6e', scale: [0, 2, 4, 5, 7], root: 53, voice: 'reedy', line: 'Goes home the way he came.', trick: 'The phrase comes back in reverse. Watch the hand turn round.' },
  maestro: { name: 'The Conductor', steps: 14, div: 2, bpm: 128, hp: 130, notes: [6, 10], boss: true, color: '#fff1d0', scale: [0, 2, 3, 6, 7, 8, 11], root: 57, voice: 'strings', line: 'Wrote every song you have just survived.', trick: 'Seven beats to the bar. Then he starts borrowing tricks.' },
}
export const TIERS = [['reed'], ['drum', 'waltz'], ['mirror', 'liar'], ['bell', 'moth'], ['crab', 'mirror', 'liar'], ['drum', 'bell', 'moth'], ['maestro']]
export const TECHS = [
  { id: 'steady', name: 'Steady Hand', text: 'The perfect window is wider.' },
  { id: 'breath', name: 'Long Breath', text: 'Bank up to 2 more cuts per round.' },
  { id: 'thorn', name: 'Thorns', text: 'Every third perfect parry in a row deals 2.' },
  { id: 'wind', name: 'Second Wind', text: 'A flawless answer heals 1.' },
  { id: 'down', name: 'Downbeat', text: 'Cuts on the first step of the bar deal 3 more.' },
  { id: 'off', name: 'Offbeat', text: 'Cuts between the beats deal 1 more.' },
  { id: 'encore', name: 'Grace Note', text: 'The first two blows you miss in each duel do nothing.' },
  { id: 'lantern', name: 'Lantern', text: 'Foes guard two fewer steps.' },
  { id: 'cresc', name: 'Crescendo', text: 'Each flawless answer adds 1 to all your cuts for the rest of the duel.' },
  { id: 'palm', name: 'Open Palm', text: 'Good parries earn as much as perfect ones.' },
  { id: 'heart', name: 'Fermata', text: '3 more hearts, now and forever.' },
  { id: 'quote', name: 'Quotation', text: 'Cutting on steps the foe just played deals 1 more.' },
]
// Ways to shape a riposte. Checked when your bar ends.
export const FIGURES = [
  { id: 'full', name: 'Full Measure', dmg: 2, text: 'use every cut you earned', test: (c, d) => c.length >= 3 && c.length === d.earned },
  { id: 'weave', name: 'Weave', dmg: 2, text: 'change hands on every cut', test: (c) => c.length >= 3 && c.every((x, i) => !i || x.side !== c[i - 1].side) },
  { id: 'last', name: 'Last Word', dmg: 3, text: 'cut on the final step', test: (c, d) => c.length >= 2 && c.at(-1).step === d.foe.steps - 1 },
  { id: 'gallop', name: 'Gallop', dmg: 3, text: 'three steps in a row', test: (c) => c.some((x, i) => i > 1 && x.step === c[i - 1].step + 1 && x.step === c[i - 2].step + 2) },
]

export class Duel {
  constructor(id, { techs = [], hp = 10, maxHp = 10, seed = 1, level = 0, speed = 1, on = () => {} } = {}) {
    const F = FOES[id]; Object.assign(this, { id, F, techs, hp, maxHp, level, on })
    this.foe = { hp: F.hp + level * 8, max: F.hp + level * 8, steps: F.steps, div: F.div }
    this.r = rng(seed); this.bpm = F.bpm * speed; this.step = 60 / this.bpm / F.div; this.bar = this.step * F.steps
    this.round = 0; this.bars = []; this.over = null; this.stats = { perfect: 0, good: 0, miss: 0, stray: 0, off: [], flawless: 0, best: 0 }
    this.streak = 0; this.grace = techs.includes('encore') ? 2 : 0; this.cresc = 0; this.lastCuts = []; this.melody = []; this.motif = null
    this.pw = PERFECT + (techs.includes('steady') ? 0.02 : 0)
    this.push({ kind: 'count', t: 0, len: this.bar }); this.prepare(this.bar)
  }
  push(b) { b.t1 = b.t + b.len; this.bars.push(b); this.on('bar', b); return b }
  trick() { // which of the foe's habits apply this round
    const F = this.F; if (!F.boss) return F
    const k = Math.floor(this.round / 2) % 5
    return [{}, { swap: true }, { hollow: 0.35 }, { fade: true }, { back: true }][this.foe.hp > this.foe.max * 0.85 ? 0 : k]
  }
  phrase() {
    const F = this.F, r = this.r, k = this.round % 3, T = this.trick()
    const want = Math.min(F.notes[1] + Math.floor(this.level / 2), F.notes[0] + Math.floor(this.round * 0.7))
    let m = this.motif
    if (!m || k === 0) { m = []; this.deg = Math.floor(r() * F.scale.length) }
    m = m.map((n) => ({ ...n }))
    if (k && m.length > 2) m.splice(1 + Math.floor(r() * (m.length - 1)), 1) // same tune, one note moved
    for (let g = 0; m.length < want && g < 200; g++) {
      const s = m.length ? Math.floor(r() * F.steps) : 0
      if (m.some((n) => n.s === s || (n.len && s > n.s && s <= n.s + n.len))) continue
      if (s % F.div && r() < 0.45) continue
      const crowd = m.filter((n) => Math.abs(n.s - s) === 1).length; if (crowd > (this.round > 3 ? 1 : 0) && this.step < 0.3) continue
      const prev = m.filter((n) => n.s < s).sort((a, b) => b.s - a.s)[0]
      const side = prev && s - prev.s === 1 && this.step < 0.3 ? 1 - prev.side : +(r() < 0.5)
      const n = { s, side, deg: 0, kind: 'hit' }
      if (F.hold && r() < F.hold && !m.some((q) => q.s > s && q.s <= s + 3) && s + 2 < F.steps) { n.kind = 'hold'; n.len = 2 }
      m.push(n)
    }
    m.sort((a, b) => a.s - b.s)
    // same hand never needs two blows on neighbouring fast steps
    for (let i = 1; i < m.length; i++) if (m[i].s - m[i - 1].s === 1 && this.step < 0.3 && m[i].side === m[i - 1].side) m[i].side = 1 - m[i].side
    for (const n of m) { this.deg += Math.floor(r() * 5) - 2; n.deg = this.deg = Math.max(0, Math.min(9, this.deg)); if (T.hollow) n.kind = 'hit' }
    this.motif = m
    const out = m.map((n) => ({ ...n }))
    if (T.hollow) { const c = out.slice(1); let q = Math.max(1, Math.round(out.length * T.hollow)); while (q-- > 0 && c.length) c.splice(Math.floor(r() * c.length), 1)[0].kind = 'hollow' }
    if (this.round > 1 && !T.hollow && r() < 0.6) { const c = out.filter((n) => n.kind === 'hit' && !out.some((q) => Math.abs(q.s - n.s) === 1)); if (c.length) r.pick(c).both = true }
    return out
  }
  // The next phrase is written a bar ahead so the music can be scheduled on time.
  prepare(t) { if (!this.next) { this.round++; const T = this.trick(); this.next = { T, ph: this.phrase() } } this.on('cue', { t, step: this.step, ...this.next }) }
  startRound(t) {
    if (!this.next) this.prepare(t)
    const { ph, T } = (this.cur = this.next); this.next = null
    this.push({ kind: 'listen', t, len: this.bar, ph, T })
  }
  // After an interruption: count in again and replay the round that was cut short.
  resume(t) { if (this.over) return; if (this.cur && this.now.kind !== 'count' && !this.next) this.next = this.cur; const b = this.push({ kind: 'count', t, len: this.bar }); this.prepare(b.t1) }
  startParry(t) {
    const { ph, T } = this.cur, notes = []
    for (const n of ph) {
      const s = T.back ? this.F.steps - 1 - n.s : n.s
      const base = { s, t: t + s * this.step, kind: n.kind, deg: n.deg, res: null, len: n.len || 0, t1: t + (s + (n.len || 0)) * this.step }
      for (const side of n.both ? [0, 1] : [T.swap ? 1 - n.side : n.side]) notes.push({ ...base, side, pair: !!n.both })
    }
    notes.sort((a, b) => a.t - b.t); this.earn = 0; this.hurt = 0
    this.push({ kind: 'parry', t, len: this.bar, ph, T, notes })
  }
  finishParry(b) {
    const real = b.notes.filter((n) => n.kind !== 'hollow'), flawless = !this.hurt
    if (flawless) { this.stats.flawless++; if (this.techs.includes('wind')) this.heal(1); if (this.techs.includes('cresc')) this.cresc++ }
    const cap = 5 + (this.techs.includes('breath') ? 2 : 0)
    this.earned = Math.min(cap, Math.floor(this.earn + 1e-6))
    this.on('answered', { flawless, earned: this.earned, n: real.length })
    if (this.earned < 1) { this.push({ kind: 'rest', t: b.t1, len: this.bar }); return this.prepare(b.t1 + this.bar) }
    // guard: whatever you cut last time, plus some of its own
    const N = this.F.steps, guard = new Set(this.lastCuts); let want = Math.round(N * 0.4) - (this.techs.includes('lantern') ? 2 : 0)
    if (this.techs.includes('lantern')) for (const s of [...guard].slice(0, 2)) guard.delete(s)
    for (let g = 0; guard.size < want && g < 99; g++) guard.add(Math.floor(this.r() * N))
    this.guard = guard; this.push({ kind: 'plan', t: b.t1, len: this.bar, guard })
  }
  heal(n) { const h = Math.min(n, this.maxHp - this.hp); if (h > 0) { this.hp += h; this.on('heal', h) } }
  wound(n, note) {
    if (this.over) return
    this.hurt++; this.streak = 0
    if (this.grace > 0) { this.grace--; this.on('grace', note); return }
    this.hp -= n; this.on('wound', note); if (this.hp <= 0) { this.hp = 0; this.over = 'lost'; this.on('over', 'lost') }
  }
  strike(d, info) { if (this.over) return; this.foe.hp = Math.max(0, this.foe.hp - d); this.on('cut', { d, ...info }); if (!this.foe.hp) { this.over = 'won'; this.on('over', 'won') } }
  get now() { return this.bars[this.bars.length - 1] }
  update(t) {
    for (let g = 0; g < 50 && !this.over; g++) {
      const b = this.now
      if (b.kind === 'parry') {
        for (const n of b.notes) {
          if (n.res === null && t > n.t + GOOD) { if (n.kind === 'hollow') { n.res = 'let'; this.on('let', n) } else this.miss(n, b) }
          if (n.res === 'held' && t > n.t1 + GOOD) { n.res = 'good'; this.gain(0.5, n) }
          if (this.over) return
        }
        if (b.notes.every((n) => n.res !== null && n.res !== 'held') && t >= b.t1 - 0.02) this.finishParry(b)
        else if (t >= b.t1 + GOOD) this.finishParry(b)
        else return
      } else if (t < b.t1) return
      else if (b.kind === 'count' || b.kind === 'rest') this.startRound(b.t1)
      else if (b.kind === 'listen') this.startParry(b.t1)
      else if (b.kind === 'plan') { this.cuts = []; this.left = this.earned; this.broken = false; this.push({ kind: 'cut', t: b.t1, len: this.bar, guard: b.guard }); this.prepare(b.t1 + this.bar) }
      else if (b.kind === 'cut') {
        if (t < b.t1 + 0.09) return
        for (const f of FIGURES) if (!this.broken && f.test(this.cuts, { earned: this.earned, foe: this.foe })) this.strike(f.dmg, { figure: f })
        if (this.cuts.length) { this.lastCuts = this.cuts.map((c) => c.step); this.melody = this.cuts.map((c) => ({ ...c })) } else this.lastCuts = []
        if (!this.over) this.startRound(b.t1)
      }
    }
  }
  miss(n, b) {
    n.res = 'miss'; this.stats.miss++
    const twin = n.pair && b.notes.find((o) => o !== n && o.pair && o.t === n.t)
    if (twin && twin.res === 'miss') return
    this.wound(1, n)
  }
  gain(k, n) { this.earn += n.pair ? k * 0.75 : k }
  press(side, t) {
    this.update(t); if (this.over) return
    let b = this.now
    if (b.kind === 'listen' && t > b.t1 - GOOD) { this.early = { side, t }; this.startParry(b.t1); b = this.now }
    if (b.kind === 'plan' && t > b.t1 - 0.09) { this.cuts = []; this.left = this.earned; this.broken = false; b = this.push({ kind: 'cut', t: b.t1, len: this.bar, guard: b.guard }); this.prepare(b.t1) }
    if (b.kind === 'parry') {
      const c = b.notes.filter((n) => n.res === null && n.side === side && Math.abs(t - n.t) <= GOOD).sort((x, y) => Math.abs(t - x.t) - Math.abs(t - y.t))[0]
      if (!c) { // swinging at nothing: the next blow on that side gets through
        this.stats.stray++; this.streak = 0
        const nx = b.notes.find((n) => n.res === null && n.side === side && n.kind !== 'hollow' && n.t > t)
        if (nx) { nx.res = 'miss'; nx.spoiled = true; this.stats.miss++; this.on('spoil', nx); this.wound(1, nx) } else this.on('stray', { side })
        return
      }
      const off = t - c.t
      if (c.kind === 'hollow') { c.res = 'fooled'; this.on('fooled', c); this.wound(1, c); return }
      this.stats.off.push(off)
      if (Math.abs(off) <= this.pw) {
        this.stats.perfect++; this.streak++; this.stats.best = Math.max(this.stats.best, this.streak); c.res = c.len ? 'held' : 'perfect'
        this.gain(1, c); this.on('perfect', { ...c, off })
        if (this.techs.includes('thorn') && this.streak % 3 === 0) this.strike(2, { thorn: true })
      } else { this.stats.good++; this.streak = 0; c.res = c.len ? 'held' : 'good'; this.gain(this.techs.includes('palm') ? 1 : 0.5, c); this.on('good', { ...c, off }) }
      return
    }
    if (b.kind === 'cut' && !this.broken) {
      if (this.left <= 0) { this.on('spent'); return }
      const k = Math.round((t - b.t) / this.step), off = t - b.t - k * this.step
      if (k < 0 || k >= this.F.steps) return
      if (Math.abs(off) > 0.095 || this.cuts.some((c) => c.step === k)) { this.broken = true; this.on('fumble', { step: k }); return }
      this.left--
      if (b.guard.has(k)) { this.on('guarded', { step: k }); return }
      const perfect = Math.abs(off) <= this.pw
      let d = (perfect ? 2 : 1) + this.cresc
      if (k === 0 && this.techs.includes('down')) d += 3
      if (k % this.F.div && this.techs.includes('off')) d++
      if (this.techs.includes('quote') && this.cur.ph.some((n) => n.s === k)) d++
      const c = { step: k, side, perfect }; this.cuts.push(c); this.strike(d, c)
    }
  }
  release(side, t) {
    if (this.over || this.now.kind !== 'parry') return
    const n = this.now.notes.find((o) => o.res === 'held' && o.side === side); if (!n) return
    if (t < n.t1 - 0.16) { n.res = 'miss'; this.stats.miss++; this.on('spoil', n); this.wound(1, n) } else { n.res = 'perfect'; this.gain(1, n); this.on('released', n) }
  }
}
