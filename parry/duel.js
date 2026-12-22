// Parry's rules: a duel is a song in four-bar rounds.
//   listen  the foe plays a phrase. If you know the tune, tap along (unison).
//   parry   the same phrase arrives as blows; answer each on its beat and side
//   plan    pick a move: your own rhythm, or a riff you stole from somebody
//   cut     perform it. Moves cost breath, and clean parries are the only breath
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
  hiccup: { name: 'Hiccup', steps: 8, div: 2, bpm: 90, hp: 50, notes: [3, 5], off: true, color: '#b8e05a', scale: [0, 2, 4, 7, 9], root: 55, voice: 'reedy', line: 'Has never once arrived on time.', trick: 'Most of it falls between the beats.' },
  cuckoo: { name: 'The Cuckoo', steps: 12, div: 3, bpm: 78, hp: 62, notes: [3, 9], grow: true, color: '#8fc7b0', scale: [0, 2, 4, 7, 9], root: 60, voice: 'box', line: 'Knows one tune, and adds to it.', trick: 'Always the same tune, one note longer. Good to tap along with.' },
  duo: { name: 'The Brothers Duo', steps: 8, div: 2, bpm: 96, hp: 92, notes: [4, 6], boss: true, pairs: 0.5, color: '#ffb45c', scale: [0, 2, 3, 7, 9], root: 52, voice: 'drum', line: 'Share one shadow and no manners.', trick: 'One brother for each hand. Often both.' },
  metro: { name: 'The Metronome', steps: 8, div: 2, bpm: 84, hp: 118, notes: [4, 7], boss: true, rush: 0.045, color: '#ff6f9c', scale: [0, 2, 3, 5, 7], root: 48, voice: 'glass', line: 'Has somewhere to be. Has always had somewhere to be.', trick: 'A little faster every round. End it quickly.' },
  maestro: { name: 'The Conductor', steps: 14, div: 2, bpm: 128, hp: 130, notes: [6, 10], boss: true, color: '#fff1d0', scale: [0, 2, 3, 6, 7, 8, 11], root: 57, voice: 'strings', line: 'Wrote every song you have just survived.', trick: 'Seven beats to the bar. He borrows tricks. Then he borrows yours.' },
}
// A stolen riff keeps the manners of whoever wrote it.
export const MANNERS = {
  reed: ['Refrain', 'Clean: 2 breath back.'], drum: ['Thunder', 'Smashes straight through guards.'], waltz: ['Whirl', 'Every third note deals 3 more.'],
  mirror: ['Echo', 'Clean: it repeats by itself for 1 a note.'], liar: ['Half-truth', 'Guarded notes can be skipped.'], bell: ['Toll', 'Clean: the next wound does nothing.'],
  moth: ['Dust', 'Clean: heal 1.'], crab: ['Sidestep', 'Costs 2 less breath.'], hiccup: ['Kick', 'Notes between beats deal 2 more.'], cuckoo: ['Round', 'Clean: 1 stronger for the rest of the duel.'],
  duo: ['Double act', 'First and last notes deal 4 more.'], metro: ['Hurry', '1 stronger for every 2 rounds gone, up to 3.'], maestro: ['Baton', 'Clean bonus is doubled.'],
}
const NAMES = [['Small', 'Crooked', 'Salt', 'Paper', 'Borrowed', 'Midnight', 'Left-handed', 'Barefoot', 'Copper', 'Last', 'Unpaid', 'Velvet', 'Rainy', 'Honest'], ['Rain', 'Staircase', 'Waltz', 'Alibi', 'Lantern', 'Goodbye', 'Pigeon', 'Oyster', 'Apology', 'Window', 'Ferry', 'Knuckle', 'Errand', 'Sunday']]
export const riffCost = (f, techs = []) => Math.max(1, f.notes.length - (f.from === 'crab' ? 2 : 0) - (techs.includes('thief') ? 1 : 0))
// A riff bends to whatever metre it is played in: notes keep their place in the bar.
export function fit(riff, N) { const seen = new Set(), out = []; for (const n of riff.notes) { const s = Math.round(n.p * N) % N; if (!seen.has(s)) { seen.add(s); out.push({ s, side: n.side, deg: n.deg }) } } return out.sort((a, b) => a.s - b.s) }
export const TECHS = [
  { id: 'steady', name: 'Steady Hand', text: 'The perfect window is wider.' },
  { id: 'breath', name: 'Long Breath', text: 'Hold 11 breath, not 8, and start duels with 2.' },
  { id: 'thorn', name: 'Thorns', text: 'Every third perfect parry in a row deals 2.' },
  { id: 'wind', name: 'Second Wind', text: 'A flawless answer heals 1.' },
  { id: 'down', name: 'Downbeat', text: 'Cuts on the first step of the bar deal 3 more.' },
  { id: 'off', name: 'Offbeat', text: 'Cuts between the beats deal 1 more.' },
  { id: 'encore', name: 'Grace Note', text: 'The first two blows you miss in each duel do nothing.' },
  { id: 'lantern', name: 'Lantern', text: 'Foes guard two fewer steps.' },
  { id: 'cresc', name: 'Crescendo', text: 'Each flawless answer adds 1 to every cut for the rest of the duel, up to 3.' },
  { id: 'palm', name: 'Open Palm', text: 'Good parries earn as much as perfect ones.' },
  { id: 'heart', name: 'Fermata', text: '3 more hearts, now and forever.' },
  { id: 'voice', name: 'Second Voice', text: 'Tapping along with their phrase earns double.' },
  { id: 'thief', name: 'Light Fingers', text: 'Riffs cost 1 less breath.' },
  { id: 'bravura', name: 'Bravura', text: 'Clean riffs deal 4 more.' },
  { id: 'medley', name: 'Medley', text: 'A riff you have not played yet this duel deals 1 more a note.' },
  { id: 'quote', name: 'Quotation', text: 'Cutting on steps the foe just played deals 1 more.' },
]
// Ways to shape a riposte. Checked when your bar ends.
export const FIGURES = [
  { id: 'full', name: 'Full Measure', dmg: 4, text: 'five cuts in one bar', test: (c) => c.length >= 5 },
  { id: 'weave', name: 'Weave', dmg: 2, text: 'change hands on every cut', test: (c) => c.length >= 3 && c.every((x, i) => !i || x.side !== c[i - 1].side) },
  { id: 'last', name: 'Last Word', dmg: 3, text: 'cut on the final step', test: (c, d) => c.length >= 2 && c.at(-1).step === d.foe.steps - 1 },
  { id: 'gallop', name: 'Gallop', dmg: 3, text: 'three steps in a row', test: (c) => c.some((x, i) => i > 1 && x.step === c[i - 1].step + 1 && x.step === c[i - 2].step + 2) },
]

export class Duel {
  constructor(id, { techs = [], riffs = [], hp = 10, maxHp = 10, seed = 1, level = 0, speed = 1, borrow = null, tough = 1, guard = 0, narrow = 0, on = () => {} } = {}) {
    const F = FOES[id]; Object.assign(this, { id, F, techs, riffs, hp, maxHp, level, borrow, on, moreGuard: guard })
    const h = Math.round((F.hp + level * 9) * tough * (borrow ? 1.2 : 1)); this.foe = { hp: h, max: h, steps: F.steps, div: F.div }
    this.r = rng(seed); this.seed = seed; this.bpm = F.bpm * speed; this.round = 0; this.nextStep = this.stepAt(1)
    this.bars = []; this.over = null; this.stats = { perfect: 0, good: 0, miss: 0, stray: 0, off: [], flawless: 0, best: 0, duets: 0, unison: 0, clean: 0 }
    this.streak = 0; this.grace = techs.includes('encore') ? 2 : 0; this.cresc = 0; this.shield = false; this.lastCuts = []; this.motif = null; this.stolen = []; this.played = {}; this.takes = []; this.echo = []
    this.cap = techs.includes('breath') ? 11 : 8; this.breath = techs.includes('breath') ? 2 : 0; this.sel = -1; this.uniEarn = 0
    this.pw = PERFECT + (techs.includes('steady') ? 0.02 : 0) - narrow
    const len = this.nextStep * F.steps; this.push({ kind: 'count', t: 0, len, step: this.nextStep }); this.prepare(len)
  }
  stepAt(round) { return 60 / this.bpm / this.F.div * (this.F.rush ? Math.max(0.68, 1 - this.F.rush * (round - 1)) : 1) }
  get step() { return this.now.step }
  push(b) { b.t1 = b.t + b.len; this.bars.push(b); this.on('bar', b); return b }
  add(kind, t, step, o) { return this.push({ kind, t, step, len: step * this.F.steps, ...o }) }
  trick() { // which habits apply this round
    const F = this.F, own = { swap: F.swap, hollow: F.hollow, fade: F.fade, back: F.back }, low = this.foe.hp < this.foe.max * 0.5
    if (this.id === 'duo') return low && this.round % 2 ? { swap: true } : {}
    if (this.id === 'maestro') return this.foe.hp > this.foe.max * 0.85 || this.quoting ? {} : [{ swap: true }, { hollow: 0.35 }, { fade: true }, { back: true }][Math.floor(this.round / 2) % 4]
    if (this.borrow) own[this.borrow] = this.borrow === 'hollow' ? 0.3 : true
    return own
  }
  // Rounds come in threes: a new tune, the same tune again, then one note moved.
  phrase() {
    const F = this.F, r = this.r, k = F.grow ? (this.round > 1 ? 1 : 0) : (this.round - 1) % 3; this.quoting = null
    if (this.id === 'maestro' && this.riffs.length && this.foe.hp < this.foe.max * 0.7 && this.round % 2 === 0) {
      const q = this.riffs[(this.round >> 1) % this.riffs.length]; this.quoting = q; this.mood = 'yours'; return fit(q, F.steps).map((n) => ({ ...n, kind: 'hit' }))
    }
    const T = this.trick(), st = this.nextStep, fast = st < 0.3; this.mood = ['new', 'again', 'moved'][k]
    const want = Math.min(F.notes[1] + Math.floor(this.level / 3), F.notes[0] + (F.grow ? this.round - 1 : Math.floor(this.round * 0.6)))
    let m = k && this.motif ? this.motif.map((n) => ({ ...n })) : []; if (!m.length) this.deg = Math.floor(r() * F.scale.length)
    const max = k === 1 ? Math.min(want, m.length + 1) : want
    if (k === 2 && m.length > 2) m.splice(1 + Math.floor(r() * (m.length - 1)), 1)
    const fresh = []
    for (let g = 0; m.length < max && g < 200; g++) {
      const s = m.length || F.off ? Math.floor(r() * F.steps) : 0
      if (F.off ? s % F.div === 0 && r() < 0.8 : s % F.div && r() < 0.45) continue
      if (m.some((n) => n.s === s || (n.len && s > n.s && s <= n.s + n.len))) continue
      if (m.filter((n) => Math.abs(n.s - s) === 1).length > (this.round > 3 ? 1 : 0) && fast) continue
      const prev = m.filter((n) => n.s < s).sort((a, b) => b.s - a.s)[0], side = prev && s - prev.s === 1 && fast ? 1 - prev.side : +(r() < 0.5)
      const n = { s, side, deg: -1, kind: 'hit' }
      if (F.hold && r() < F.hold && !m.some((q) => q.s > s && q.s <= s + 3) && s + 2 < F.steps) { n.kind = 'hold'; n.len = 2 }
      m.push(n); fresh.push(n)
    }
    m.sort((a, b) => a.s - b.s)
    // same hand never needs two blows on neighbouring fast steps
    for (let i = 1; i < m.length; i++) if (m[i].s - m[i - 1].s === 1 && fast && m[i].side === m[i - 1].side) m[i].side = 1 - m[i].side
    for (const n of m) if (n.deg < 0) n.deg = this.deg = Math.max(0, Math.min(9, this.deg + Math.floor(r() * 5) - 2))
    if (k !== 1) {
      for (const n of m) { if (n.kind === 'hollow' || T.hollow) n.kind = n.len && !T.hollow ? 'hold' : 'hit'; if (T.hollow) n.len = 0; n.both = false }
      if (T.hollow) { const c = m.slice(1); let q = Math.max(1, Math.round(m.length * T.hollow)); while (q-- > 0 && c.length) c.splice(Math.floor(r() * c.length), 1)[0].kind = 'hollow' }
      const tw = F.pairs ? 2 : this.round > 1 && !T.hollow && r() < 0.6 ? 1 : 0
      for (let i = 0; i < tw; i++) { const c = m.filter((n) => n.kind === 'hit' && !n.both && !m.some((q) => Math.abs(q.s - n.s) === 1)); if (c.length) r.pick(c).both = true }
    }
    this.motif = m; return m.map((n) => ({ ...n }))
  }
  // The next phrase is written a bar ahead so the music can be scheduled on time.
  prepare(t) { if (!this.next) { this.round++; this.nextStep = this.stepAt(this.round); const ph = this.phrase(); this.next = { T: this.trick(), ph, mood: this.mood, quote: this.quoting, step: this.nextStep } } this.on('cue', { t, ...this.next }) }
  startRound(t) {
    if (!this.next) this.prepare(t)
    const c = (this.cur = this.next); this.next = null
    if (this.echo.length) { const st = c.step; this.echo.forEach((e) => { e.t = t + e.s * st }) }
    this.add('listen', t, c.step, { ph: c.ph, T: c.T, mood: c.mood, quote: c.quote, uni: new Set(), broke: false })
  }
  // After an interruption: count in again and replay the round that was cut short.
  resume(t) { if (this.over) return; if (this.cur && this.now.kind !== 'count' && !this.next) this.next = this.cur; this.nextStep = this.next?.step || this.nextStep; for (const e of this.echo) e.t = Infinity; const b = this.add('count', t, this.nextStep); this.prepare(b.t1) }
  startParry(t) {
    const { ph, T, step } = this.cur, notes = []
    for (const n of ph) {
      const s = T.back ? this.F.steps - 1 - n.s : n.s
      const base = { s, t: t + s * step, kind: n.kind, deg: n.deg, res: null, len: n.len || 0, t1: t + (s + (n.len || 0)) * step }
      for (const side of n.both ? [0, 1] : [T.swap ? 1 - n.side : n.side]) notes.push({ ...base, side, pair: !!n.both })
    }
    notes.sort((a, b) => a.t - b.t); this.earn = this.uniEarn; this.uniEarn = 0; this.hurt = 0; this.sharp = 0
    this.add('parry', t, step, { ph, T, notes, quote: this.cur.quote })
  }
  steal(ph, T, swap) { // what your hands just played, kept as a riff
    const N = this.F.steps, l = ph.filter((n) => n.kind !== 'hollow').map((n) => ({ p: (T.back ? N - 1 - n.s : n.s) / N, side: swap && T.swap ? 1 - n.side : n.side, deg: n.deg })).sort((a, b) => a.p - b.p); if (l.length < 3 || this.cur.quote) return
    const sig = l.map((n) => n.p.toFixed(2) + n.side).join(), k = this.seed + this.round * 7
    if (!this.stolen.some((q) => q.sig === sig)) this.stolen.push({ sig, from: this.id, up: 0, notes: l.slice(0, 7), name: NAMES[0][k % NAMES[0].length] + ' ' + NAMES[1][(k * 5 >> 1) % NAMES[1].length] })
  }
  finishListen(b) { // knew it by heart? then the blows never come
    const total = b.ph.filter((n) => n.kind !== 'hollow').reduce((q, n) => q + (n.both ? 2 : 1), 0)
    if (b.broke || b.uni.size < 3 || b.uni.size < total - 1) return this.startParry(b.t1)
    this.stats.duets++; this.stats.flawless++; this.steal(b.ph, b.T, false); this.uniEarn = 0; this.hurt = 0; this.rewards(); this.take(total); this.on('duet', { n: total }); this.plan(b.t1)
  }
  rewards() { if (this.techs.includes('wind')) this.heal(1); if (this.techs.includes('cresc')) this.cresc = Math.min(3, this.cresc + 1) }
  take(n) { this.earned = Math.min(6, Math.floor(n + 1e-6)); this.breath = Math.min(this.cap, this.breath + this.earned) }
  finishParry(b) {
    const real = b.notes.filter((n) => n.kind !== 'hollow'), flawless = !this.hurt
    if (flawless) { this.stats.flawless++; this.rewards(); if (this.sharp >= real.length * 0.5) this.steal(b.ph, b.T, true) }
    this.take(this.earn); this.on('answered', { flawless, earned: this.earned, n: real.length })
    if (this.earned < 1) { this.add('rest', b.t1, b.step); return this.prepare(this.now.t1) }
    this.plan(b.t1)
  }
  plan(t) { // guard: whatever you cut last time, plus some of its own
    const N = this.F.steps, lan = this.techs.includes('lantern'), guard = new Set(this.lastCuts), want = Math.round(N * 0.4) + this.moreGuard - (lan ? 2 : 0)
    if (lan) for (const s of [...guard].slice(0, 2)) guard.delete(s)
    for (let g = 0; guard.size < want && g < 99; g++) guard.add(Math.floor(this.r() * N))
    if (!this.canPlay(this.sel)) this.sel = -1
    this.guard = guard; this.add('plan', t, this.cur.step, { guard })
  }
  cost(i) { return i < 0 ? 1 : riffCost(this.riffs[i], this.techs) }
  canPlay(i) { return i >= -1 && i < this.riffs.length && this.breath >= this.cost(i) }
  choose(i) { if (this.over || this.now.kind !== 'plan' || !this.canPlay(i)) return false; this.sel = i; this.on('choose', i); return true }
  startCut(b) {
    this.cuts = []; this.broken = false; const riff = this.sel >= 0 ? this.riffs[this.sel] : null
    const c = this.add('cut', b.t1, b.step, { guard: b.guard, riff }); this.left = riff ? 0 : Math.min(5, this.breath)
    if (riff) { this.breath -= this.cost(this.sel); c.notes = fit(riff, this.F.steps).map((n) => ({ ...n, t: c.t + n.s * c.step, res: null })) }
    this.prepare(c.t1); return c
  }
  endCut(b) {
    if (b.riff) {
      const clean = !this.broken && b.notes.every((n) => n.res === 'hit' || (n.res === 'skip')), id = b.riff.sig
      if (clean) {
        const m = b.riff.from, n = b.notes.length; this.stats.clean++; this.strike((n + (this.techs.includes('bravura') ? 4 : 0)) * (m === 'maestro' ? 2 : 1), { clean: b.riff })
        if (m === 'reed') this.breath = Math.min(this.cap, this.breath + 2); if (m === 'bell') this.shield = true; if (m === 'moth') this.heal(1)
        if (m === 'mirror') this.echo = b.notes.map((q) => ({ s: q.s, deg: q.deg, t: Infinity })); if (m === 'cuckoo') this.grown = { ...this.grown, [id]: ((this.grown || {})[id] || 0) + 1 }
      }
      this.played[id] = (this.played[id] || 0) + 1
    } else for (const f of FIGURES) if (!this.broken && f.test(this.cuts, { foe: this.foe })) this.strike(f.dmg, { figure: f })
    this.lastCuts = this.cuts.map((c) => c.step); if (this.cuts.length > 1) this.takes.push(this.cuts.map((c) => ({ p: c.step / this.F.steps, deg: c.deg ?? Math.floor(c.step * 9 / this.F.steps), v: b.riff ? b.riff.from : null, side: c.side })))
  }
  heal(n) { const h = Math.min(n, this.maxHp - this.hp); if (h > 0) { this.hp += h; this.on('heal', h) } }
  wound(n, note) {
    if (this.over) return
    this.hurt++; this.streak = 0
    if (this.shield) { this.shield = false; this.on('grace', note); return } if (this.grace > 0) { this.grace--; this.on('grace', note); return }
    this.hp -= n; this.on('wound', note); if (this.hp <= 0) { this.hp = 0; this.over = 'lost'; this.on('over', 'lost') }
  }
  strike(d, info) { if (this.over) return; this.foe.hp = Math.max(0, this.foe.hp - d); this.on('cut', { d, ...info }); if (!this.foe.hp) { this.over = 'won'; if (this.now.kind === 'cut' && this.cuts.length > 1) this.takes.push(this.cuts.map((c) => ({ p: c.step / this.F.steps, deg: c.deg ?? Math.floor(c.step * 9 / this.F.steps), v: this.now.riff ? this.now.riff.from : null, side: c.side }))); this.on('over', 'won') } }
  get now() { return this.bars[this.bars.length - 1] }
  update(t) {
    for (let g = 0; g < 50 && !this.over; g++) {
      const b = this.now
      while (this.echo.length && t >= this.echo[0].t && !this.over) { const e = this.echo.shift(); this.strike(1, { echo: true, deg: e.deg }) } if (this.over) return
      if (b.kind === 'parry') {
        for (const n of b.notes) {
          if (n.res === null && t > n.t + GOOD) { if (n.kind === 'hollow') { n.res = 'let'; this.on('let', n) } else this.miss(n, b) }
          if (n.res === 'held' && t > n.t1 + GOOD) { n.res = 'good'; this.gain(0.5, n) }
          if (this.over) return
        }
        if (b.notes.every((n) => n.res !== null && n.res !== 'held') && t >= b.t1 - 0.02) this.finishParry(b)
        else if (t >= b.t1 + GOOD) this.finishParry(b)
        else return
      } else {
        if (b.kind === 'cut' && b.riff) for (const n of b.notes) if (n.res === null && t > n.t + GOOD) { n.res = b.riff.from === 'liar' && b.guard.has(n.s) ? 'skip' : 'miss'; if (n.res === 'miss') this.on('dropped', n) }
        if (t < b.t1 + (b.kind === 'cut' ? 0.09 : 0)) return
        if (b.kind === 'count' || b.kind === 'rest') this.startRound(b.t1)
        else if (b.kind === 'listen') this.finishListen(b)
        else if (b.kind === 'plan') this.startCut(b)
        else { this.endCut(b); if (!this.over) this.startRound(b.t1) }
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
    if (b.kind === 'listen' && t > b.t1 - Math.min(GOOD, b.step / 2)) { this.finishListen(b); b = this.now }
    if (b.kind === 'plan' && t > b.t1 - 0.09) b = this.startCut(b)
    if (b.kind === 'listen') { // singing along: one wrong tap and you have lost the tune
      if (b.broke) return
      const i = b.ph.findIndex((n, j) => n.kind !== 'hollow' && (n.both || n.side === side) && !b.uni.has(j * 2 + side) && Math.abs(t - b.t - n.s * b.step) <= GOOD)
      if (i < 0) { b.broke = true; this.on('lostit'); return }
      b.uni.add(i * 2 + side); this.stats.unison++; this.uniEarn += this.techs.includes('voice') ? 1 : 0.5; this.on('unison', { ...b.ph[i], side }); return
    }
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
        this.stats.perfect++; this.sharp++; this.streak++; this.stats.best = Math.max(this.stats.best, this.streak); c.res = c.len ? 'held' : 'perfect'
        this.gain(1, c); this.on('perfect', { ...c, off })
        if (this.techs.includes('thorn') && this.streak % 3 === 0) this.strike(2, { thorn: true })
      } else { this.stats.good++; this.streak = 0; c.res = c.len ? 'held' : 'good'; this.gain(this.techs.includes('palm') ? 1 : 0.5, c); this.on('good', { ...c, off }) }
      return
    }
    if (b.kind !== 'cut' || this.broken) return
    if (b.riff) {
      const n = b.notes.filter((q) => q.res === null && q.side === side && Math.abs(t - q.t) <= GOOD).sort((x, y) => Math.abs(t - x.t) - Math.abs(t - y.t))[0]
      if (!n) { this.broken = true; this.on('fumble', {}); return }
      n.res = 'hit'; const from = b.riff.from, i = b.notes.indexOf(n), perfect = Math.abs(t - n.t) <= this.pw, blocked = b.guard.has(n.s) && from !== 'drum'
      const c = { step: n.s, side, perfect, deg: n.deg }; this.cuts.push(c)
      if (blocked) { this.on('guarded', { step: n.s }); return }
      let d = this.base(n.s, perfect) + b.riff.up + ((this.grown || {})[b.riff.sig] || 0) + (this.techs.includes('medley') && !this.played[b.riff.sig] ? 1 : 0)
      if (from === 'waltz' && i % 3 === 2) d += 3; if (from === 'hiccup' && n.s % this.F.div) d += 2; if (from === 'duo' && (!i || i === b.notes.length - 1)) d += 4; if (from === 'metro') d += Math.min(3, this.round >> 1)
      return this.strike(d, { ...c, riff: b.riff })
    }
    if (this.left <= 0) { this.on('spent'); return }
    const k = Math.round((t - b.t) / b.step), off = t - b.t - k * b.step
    if (k < 0 || k >= this.F.steps) return
    if (Math.abs(off) > Math.min(0.095, b.step * 0.42) || this.cuts.some((c) => c.step === k)) { this.broken = true; this.on('fumble', { step: k }); return }
    this.left--; this.breath--
    if (b.guard.has(k)) { this.on('guarded', { step: k }); return }
    const c = { step: k, side, perfect: Math.abs(off) <= this.pw }; this.cuts.push(c)
    this.strike(this.base(k, c.perfect), c)
  }
  base(k, perfect) {
    return (perfect ? 2 : 1) + this.cresc + (k === 0 && this.techs.includes('down') ? 3 : 0) + (k % this.F.div && this.techs.includes('off') ? 1 : 0) + (this.techs.includes('quote') && this.cur.ph.some((n) => n.s === k) ? 1 : 0)
  }
  release(side, t) {
    if (this.over || this.now.kind !== 'parry') return
    const n = this.now.notes.find((o) => o.res === 'held' && o.side === side); if (!n) return
    if (t < n.t1 - 0.16) { n.res = 'miss'; this.stats.miss++; this.on('spoil', n); this.wound(1, n) } else { n.res = 'perfect'; this.sharp++; this.gain(1, n); this.on('released', n) }
  }
}
