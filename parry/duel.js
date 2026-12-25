// Parry's rules. One endless lane, eight steps to the bar, two sides.
//   blows   come at you on the beat: tap their side. Clean parries give breath.
//   gaps    are yours: spend breath to leave a note there. It then plays itself,
//           every bar, and every time it sounds it cuts them.
//   guards  move to wherever your loop hurts most, and blows are aimed at it.
//   weak    spots move every verse too: a note there hits twice as hard.
//   solo    a full meter stops them for two bars while you play your own loop by hand.
// Tapping at nothing lets the next blow on that side through, so mashing loses.
// Pure logic on an external clock in seconds, so tests can run it dry.
export const PERFECT = 0.06, GOOD = 0.12, N = 8, COST = 3, FULL = 24
export function rng(seed) { let a = seed >>> 0; const f = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }; f.pick = (l) => l[Math.floor(f() * l.length)]; return f }
const base = { steps: N, div: 2 }
export const FOES = {
  reed: { bpm: 92, hp: 550, n: [2, 4], color: '#8fd6a0', scale: [0, 2, 4, 7, 9], root: 57, voice: 'flute', name: 'Reed', line: 'Teaches everyone their first song.', trick: 'Plain and steady.' },
  cuckoo: { bpm: 96, hp: 740, n: [2, 7], grow: true, color: '#8fc7b0', scale: [0, 2, 4, 7, 9], root: 60, voice: 'box', name: 'The Cuckoo', line: 'Knows one tune, and adds to it.', trick: 'Always the same phrase, one blow longer every verse.' },
  drum: { bpm: 88, hp: 780, n: [3, 5], swing: 0.3, color: '#ff8a5c', scale: [0, 3, 5, 7, 10], root: 45, voice: 'drum', name: 'Old Thunder', line: 'Has never hurried in his life.', trick: 'Swings: every second step lands late. So do your notes.' },
  hiccup: { bpm: 94, hp: 740, n: [3, 5], off: true, color: '#b8e05a', scale: [0, 2, 4, 7, 9], root: 55, voice: 'reedy', name: 'Hiccup', line: 'Has never once arrived on time.', trick: 'Strikes between the beats, and leaves the beats to you.' },
  liar: { bpm: 100, hp: 820, n: [4, 6], hollow: 0.35, color: '#c6a3ff', scale: [0, 1, 4, 5, 7], root: 58, voice: 'reedy', name: 'The Fibber', line: 'Never means more than half of it.', trick: 'Hollow blows are feints. Let them go by.' },
  bell: { bpm: 90, hp: 820, n: [3, 4], hold: 0.55, color: '#ffd76a', scale: [0, 2, 5, 7, 9], root: 50, voice: 'bell', name: 'Sister Bronze', line: 'Lets nothing go until it has finished ringing.', trick: 'Long blows: press, hold, and let go at the tail.' },
  moth: { bpm: 100, hp: 850, n: [4, 5], eat: true, color: '#e9dcc0', scale: [0, 2, 3, 5, 7], root: 60, voice: 'flute', name: 'Moth', line: 'Eats the page while you are reading it.', trick: 'Eats your oldest note every verse, unless you got through it unhurt.' },
  crab: { bpm: 98, hp: 920, n: [4, 5], shift: true, color: '#ff7a6e', scale: [0, 2, 4, 5, 7], root: 53, voice: 'reedy', name: 'Admiral Crab', line: 'Everything a little to the left, please.', trick: 'Drags your whole loop one step along, every verse.' },
  mirror: { bpm: 104, hp: 960, n: [4, 6], copy: true, color: '#9fd8ff', scale: [0, 2, 4, 6, 9], root: 62, voice: 'glass', name: 'Looking-Glass', line: 'Left is right. Right is left.', trick: 'Throws your own loop back at you, one step late, on the other side.' },
  duo: { bpm: 98, hp: 1410, n: [3, 5], boss: true, pairs: 2, wall: true, color: '#ffb45c', scale: [0, 2, 3, 7, 9], root: 52, voice: 'drum', name: 'The Brothers Duo', line: 'Share one shadow and no manners.', trick: 'They strike together, and take turns to wall off a whole side.' },
  metro: { bpm: 92, hp: 1890, n: [4, 5], boss: true, rush: 0.05, color: '#ff6f9c', scale: [0, 2, 3, 5, 7], root: 48, voice: 'glass', name: 'The Metronome', line: 'Has somewhere to be. Has always had somewhere to be.', trick: 'Faster every verse. Your loop speeds up too.' },
  maestro: { bpm: 108, hp: 2600, n: [4, 6], boss: true, color: '#fff1d0', scale: [0, 2, 3, 6, 7, 8, 11], root: 57, voice: 'strings', name: 'The Conductor', line: 'Wrote every song you have just survived.', trick: 'Borrows everyone’s tricks. Then he plays you the loops you wrote tonight.' },
}
for (const id in FOES) Object.assign(FOES[id], base, { id })
export const PEDALS = [
  { id: 'chord', name: 'Chorus', text: 'Notes on both sides of one step deal 2 more each.' },
  { id: 'off', name: 'Offbeat', text: 'Notes between the beats deal 2 more.' },
  { id: 'down', name: 'Downbeat', text: 'Notes on the first step of the bar deal 4 more.' },
  { id: 'long', name: 'Longer Tape', text: 'Your loop holds 10 notes, not 7.' },
  { id: 'few', name: 'Minimalist', text: 'While your loop has 4 notes or fewer, they deal double.' },
  { id: 'run', name: 'Arpeggio', text: 'Three steps in a row with notes on them: 2 more each.' },
  { id: 'reply', name: 'Call and Response', text: 'A note one step after a blow you parried deals 3 more.' },
  { id: 'fuzz', name: 'Distortion', text: 'Guards no longer stop your notes. They only halve them.' },
  { id: 'delay', name: 'Delay', text: 'Each note sounds again one step later for 2, if that gap is empty.' },
  { id: 'forge', name: 'Hammer-on', text: 'A perfect parry on top of your own note strengthens it twice.' },
  { id: 'thorn', name: 'Thorns', text: 'Perfect parries deal 2.' },
  { id: 'big', name: 'Big Finish', text: 'Notes played in a solo deal 4 times as much, not 3.' },
  { id: 'crowd', name: 'Crowd Pleaser', text: 'The solo meter fills half again as fast.' },
  { id: 'wind', name: 'Second Wind', text: 'A solo with nothing dropped heals 2 hearts.' },
  { id: 'hook', name: 'Earworm', text: 'Carry 5 notes to the next duel, not 3.' },
  { id: 'grace', name: 'Grace Note', text: 'The first two blows you miss in each duel do nothing.' },
  { id: 'air', name: 'Circular Breath', text: 'Good parries give as much breath as perfect ones.' },
]
export const cell = (k, side) => k * 2 + side
export class Duel {
  constructor(id, { pedals = [], hp = 10, maxHp = 10, seed = 1, level = 0, speed = 1, tough = 1, guard = 0, narrow = 0, wide = 1, hook = [], past = [], lesson = false, on = () => {} } = {}) {
    const F = FOES[id]; Object.assign(this, { id, F, pedals, hp, maxHp, level, on, lesson, past, moreGuard: guard })
    const h = Math.round(F.hp * (1 + level * 0.12) * tough); this.foe = { hp: h, max: h }
    this.patience = lesson ? 99 : F.boss ? 10 : 6 // verses before they stop being polite
    this.r = rng(seed); this.bpm = F.bpm * speed; this.pw = PERFECT * wide - narrow; this.gw = GOOD * wide; this.gone = new Map(); this.cap = this.has('long') ? 10 : 7
    this.notes = new Map(); this.age = 0; for (const n of hook) this.notes.set(n.c, { ...n, lv: Math.min(n.lv, 1), born: this.age++, hook: true })
    this.breath = 3; this.meter = 0; this.grace = this.has('grace') ? 2 : 0; this.streak = 0; this.over = null; this.stage = lesson ? 0 : 9; this.did = 0
    this.stats = { perfect: 0, good: 0, miss: 0, stray: 0, off: [], best: 0, placed: 0, along: 0, solos: 0, loop: 0 }
    this.bars = [{ i: -1, t: 0, step: this.stepAt(0), blows: [], guard: new Set(), done: new Set(), along: new Set(), count: true }]; this.phrase = []; this.guard = new Set(); this.hurtVerse = 0; this.wantSolo = 0; this.t = 0
    this.write(); this.write()
  }
  has(id) { return this.pedals.includes(id) }
  stepAt(v) { return 30 / this.bpm * (this.F.rush ? Math.max(0.7, 1 - this.F.rush * v) : 1) }
  time(b, k) { return b.t + (k + (k % 2 ? this.F.swing || 0 : 0)) * b.step }
  end(b) { return b.t + b.step * N }
  get bar() { return this.bars.find((b) => this.t < this.end(b)) || this.bars.at(-1) }
  // ---- the foe writes two bars ahead ----
  trick(v) { if (this.id !== 'maestro') return this.F; return { ...this.F, ...[{}, { hollow: 0.3 }, { hold: 0.4 }, { pairs: 1 }, { off: true }][v % 5], echo: v > 1 && v % 2 === 0 && this.past.length > 0 } }
  compose(v) {
    const T = this.trick(v), r = this.r, early = this.lesson && this.stage < 3, want = early ? 2 : Math.min(T.n[1] + (this.level > 5 ? 1 : 0), T.n[0] + Math.floor(v * (T.grow ? 1 : 0.5)) + (this.level > 3 ? 1 : 0)) + (v >= this.patience ? 1 : 0)
    this.quote = false
    const free = (m, k, side) => k >= 0 && k < N && !m.some((n) => n.side === side && (n.k === k || (n.len && k > n.k && k <= n.k + n.len)))
    let m = []
    if (T.copy && this.notes.size > 2 && v) { for (const c of [...this.notes.keys()].slice(-6)) { const k = ((c >> 1) + 1) % N, s = 1 - (c & 1); if (free(m, k, s)) m.push({ k, side: s }) } if (m.length > 2) return m }
    if (T.echo) { this.quote = true; for (const c of this.past[(v >> 1) % this.past.length].slice(0, 7)) m.push({ k: c >> 1, side: c & 1 }); if (m.length > 2) return m; this.quote = false; m = [] }
    if (T.grow) m = this.phrase.map((n) => ({ ...n }))
    const mine = [...this.notes.keys()]
    for (let g = 0; m.length < want && g < 300; g++) {
      let k = Math.floor(r() * N), side = +(r() < 0.5)
      if (mine.length && !early && r() < 0.45) { const c = r.pick(mine); k = c >> 1; side = c & 1 } // aimed at your loop
      if (T.off ? k % 2 === 0 && r() < 0.85 : k % 2 && r() < (early ? 1 : 0.4)) continue
      if (!free(m, k, side)) continue
      if (m.some((n) => n.k === k) && !T.pairs) continue
      if (m.filter((n) => n.side === side && Math.abs(n.k - k) === 1).length) continue // never the same thumb twice in a row
      const n = { k, side }; if (T.hold && r() < T.hold && k + 2 < N && [1, 2, 3].every((q) => k + q >= N || free(m, k + q, side))) n.len = 2
      m.push(n)
    }
    if (T.pairs) { let q = T.pairs; for (const n of [...m]) if (q && !n.len && free(m, n.k, 1 - n.side) && free(m, n.k - 1, 1 - n.side) && free(m, n.k + 1, 1 - n.side)) { m.push({ k: n.k, side: 1 - n.side }); q-- } }
    if (T.hollow) for (const n of m) if (r() < T.hollow && m.filter((q) => !q.hollow).length > 2) n.hollow = true
    return m
  }
  guards(v) { // where your loop hurts most
    if (this.lesson && this.stage < 9) return new Set(); if (v < 1) return new Set()
    if (this.F.wall) return new Set(Array.from({ length: N }, (_, k) => cell(k, v & 1)))
    const g = new Set(), want = Math.min(6, 1 + Math.floor((v + this.level) / 2) + this.moreGuard), mine = [...this.notes].map(([c, n]) => [this.damage(c, n) + this.r() * 0.5, c]).sort((a, b) => b[0] - a[0])
    for (const [, c] of mine.slice(0, Math.ceil(want / 2))) g.add(c)
    for (let q = 0; g.size < want && q < 60; q++) g.add(Math.floor(this.r() * N * 2)); return g
  }
  weaks(v) { const w = new Set(), n = this.lesson && this.stage < 9 ? 0 : 3; for (let q = 0; w.size < n && q < 80; q++) { const c = Math.floor(this.r() * N * 2); if (!this.guard.has(c) && !this.phrase.some((p) => p.side === (c & 1) && (c >> 1) >= p.k && (c >> 1) <= p.k + (p.len || 0))) w.add(c) } return w } // never under a blow: these are for taking
  write() {
    const p = this.bars.at(-1), i = p.i + 1, v = Math.floor(i / 4), b = { i, v, t: this.end(p), step: this.stepAt(v), done: new Set(), along: new Set() }
    if (i % 4 === 0) { this.phrase = this.compose(v); this.guard = this.guards(v); this.weak = this.weaks(v) }
    let ph = this.phrase
    if (i % 4 >= 2 && !this.F.grow && !(this.lesson && this.stage < 3)) { // the second half answers with one blow moved
      if (i % 4 === 2) { const l = ph.filter((n) => !n.len), n = l.length ? this.r.pick(l) : null, k = n && [n.k + 1, n.k - 1].find((q) => q >= 0 && q < N && !ph.some((o) => o !== n && ((o.k === q) || (o.side === n.side && Math.abs(o.k - q) < 2 + (o.len || 0))))); this.phrase = ph = ph.map((o) => (o === n && k != null ? { ...o, k } : o)) }
    }
    b.guard = this.guard; b.weak = this.weak; b.quote = this.quote; b.blows = ph.map((n) => ({ ...n, t: this.time(b, n.k), t1: this.time(b, n.k + (n.len || 0)), res: null })).sort((x, y) => x.t - y.t)
    if (this.soloLeft) { this.soloLeft--; b.solo = true; b.blows = []; b.guard = new Set() }
    this.bars.push(b); if (this.bars.length > 6) this.bars.shift(); this.on('bar', b)
  }
  // ---- your loop ----
  touching(c) { const k = c >> 1; let n = +this.notes.has(c ^ 1); for (const q of [k - 1, k + 1]) if (q >= 0 && q < N) n += this.notes.has(cell(q, 0)) + this.notes.has(cell(q, 1)); return n }
  damage(c, n, b) { // notes that touch make each other louder, and are harder to play along with
    const k = c >> 1, H = (q) => this.notes.has(q); let d = 1 + n.lv + Math.min(3, this.touching(c))
    if (this.has('chord') && H(c ^ 1)) d += 2; if (this.has('off') && k % 2) d += 2; if (this.has('down') && !k) d += 4
    if (this.has('run') && [[-2, -1], [-1, 1], [1, 2]].some(([x, y]) => [x, y].every((q) => k + q >= 0 && k + q < N && (H(cell(k + q, 0)) || H(cell(k + q, 1)))))) d += 2
    if (this.has('reply') && b && b.blows.some((q) => q.k === k - 1 && (q.res === 'perfect' || q.res === 'good' || q.res === 'held'))) d += 3
    if (this.has('few') && this.notes.size <= 4) d *= 2
    if (b?.weak?.has(c)) d *= 2
    return d
  }
  sound(b, c, n) { // a note of yours comes round
    b.done.add(c); let d = this.damage(c, n, b); if (b.guard.has(c)) d = this.has('fuzz') ? Math.floor(d / 2) : 0
    if (!d) return this.on('blocked', { c }); this.strike(d, { c, n })
  }
  get oldest() { let o = null; for (const [c, n] of this.notes) if (o == null || n.born < this.notes.get(o).born) o = c; return o }
  place(c, b, perfect) { // a full loop forgets its oldest note
    this.breath -= COST; this.stats.placed++; this.did++
    if (this.notes.size >= this.cap) { const o = this.oldest; this.lose(o); this.on('dropped', { c: o }) }
    const n = { lv: 0, born: this.age++ }; this.notes.set(c, n); this.stats.loop = Math.max(this.stats.loop, this.notes.size); this.on('placed', { c, perfect }); this.sound(b, c, n)
  }
  fill(n) { if (this.soloing || this.wantSolo) return; const was = this.meter; this.meter = Math.max(0, Math.min(FULL, this.meter + n * (n > 0 && this.has('crowd') ? 1.5 : 1))); if (was < FULL && this.meter >= FULL) this.on('ready') }
  inhale(n) { const over = this.breath + n - 8; this.breath = Math.min(8, this.breath + n); if (over > 0) this.fill(over) } // more than you can hold goes to the solo
  get soloing() { return !!this.bar.solo }
  solo() { // from the next bar line they can only watch
    if (this.over || this.meter < FULL || this.notes.size < 3) return false
    this.meter = 0; this.stats.solos++; const cur = this.bar, l = this.bars.filter((b) => b.i > cur.i && b.t - this.t > 0.25).slice(0, 2); this.soloLeft = 2 - l.length
    for (const b of l) { b.solo = true; b.blows = []; b.guard = new Set() } this.dropped = 0; this.wantSolo = l[0]?.i ?? cur.i + 1; this.on('solo'); return true
  }
  strike(d, info) { if (this.over) return; this.foe.hp = Math.max(this.lesson && this.stage < 9 ? 1 : 0, this.foe.hp - d); this.on('cut', { d, ...info }); if (!this.foe.hp) { this.over = 'won'; this.on('over', 'won') } }
  lose(c) { this.notes.delete(c); this.gone.set(c, this.t) }
  heal(n) { const h = Math.min(n, this.maxHp - this.hp); if (h > 0) { this.hp += h; this.on('heal', h) } }
  wound(n) {
    if (this.over) return; this.streak = 0; this.hurtVerse++; const c = cell(n.k, n.side)
    if (this.notes.has(c) && n.res === 'miss') { this.lose(c); this.on('knocked', { c }) }
    if (this.grace > 0) { this.grace--; return this.on('grace', n) } this.fill(-4)
    if (this.lesson && this.stage < 9) return this.on('wound', n)
    this.hp -= this.bar.v >= this.patience ? 2 : 1; this.on('wound', n); if (this.hp <= 0) { this.hp = 0; this.over = 'lost'; this.on('over', 'lost') }
  }
  miss(n) { if (n.res === 'miss') return; n.res = 'miss'; this.stats.miss++; this.wound(n) }
  // The lesson moves on when you have done the thing, not when the clock says so.
  learn() { if (!this.lesson || this.stage > 3) return; const s = this.stage; if (s === 0 && this.stats.perfect + this.stats.good >= 5) this.stage = 1; else if (s === 1 && this.stats.placed >= 2) this.stage = 2, this.seen = this.bar.i; else if (s === 2 && this.bar.i > this.seen + 2) this.stage = 3; else if (s === 3 && this.stats.along >= 3) this.stage = 9; if (s !== this.stage) this.on('stage', this.stage) }
  update(t) {
    this.t = t; this.learn()
    while (!this.over && this.bars.at(-1).t < t + this.bars.at(-1).step * N * 1.2) {
      const nx = this.bars.at(-1).i + 1; if (nx % 4 === 0 && nx) this.verse(nx / 4); this.write()
    }
    for (const b of this.bars) {
      if (this.over) return; if (b.t > t + 0.2 || b.count) continue
      for (const n of b.blows) { if (n.res === null && t > n.t + this.gw) { if (n.hollow) { n.res = 'let'; this.on('let', n) } else this.miss(n) } if (n.res === 'held' && t > n.t1 + this.gw) { n.res = 'good' } if (this.over) return }
      if (b.solo) { if (!b.closed && t > this.end(b) + this.gw) { b.closed = true; for (const c of this.notes.keys()) if (!b.done.has(c)) this.dropped++; if (!this.bars.some((q) => q.solo && !q.closed)) { this.wantSolo = 0; const clean = !this.dropped; if (clean && this.has('wind')) this.heal(2); this.on('soloed', { clean }) } } continue }
      for (const [c, n] of [...this.notes]) if (!b.done.has(c) && t >= this.time(b, c >> 1)) { if (t - this.time(b, c >> 1) > 0.3) b.done.add(c); else this.sound(b, c, n); if (this.over) return }
      if (this.has('delay')) for (const [c] of [...this.notes]) { const e = c + 2, k = e >> 1; if (k < N && !this.notes.has(e) && !b.guard.has(e) && !b.done.has(100 + e) && t >= this.time(b, k)) { b.done.add(100 + e); if (t - this.time(b, k) < 0.3) this.strike(2, { c: e, soft: true }); if (this.over) return } }
    }
  }
  verse(v) {
    if (this.F.eat && this.hurtVerse && this.notes.size > 2) { const [c] = [...this.notes].sort((a, b) => a[1].born - b[1].born)[0]; this.lose(c); this.on('eaten', { c }) }
    if (v === this.patience) this.on('fury')
    this.shiftNext = this.F.shift && v > 0; this.hurtVerse = 0
    if (this.shiftNext) { const m = new Map(); for (const [c, n] of this.notes) m.set((c + 2) % (N * 2), n); this.notes = m; for (const b of this.bars) if (b.t <= this.t) for (const c of m.keys()) b.done.add(c); this.on('shifted') }
  }
  near(t) { let q = null; for (const b of this.bars) if (!b.count) for (let k = 0; k < N; k++) { const o = t - this.time(b, k); if (!q || Math.abs(o) < Math.abs(q.off)) q = { b, k, off: o } } return q }
  press(side, t) {
    this.update(t); if (this.over) return
    const c = this.bars.flatMap((b) => b.blows).filter((n) => n.res === null && n.side === side && Math.abs(t - n.t) <= this.gw).sort((x, y) => Math.abs(t - x.t) - Math.abs(t - y.t))[0]
    if (c) {
      const off = t - c.t, own = this.notes.get(cell(c.k, side)); if (c.hollow) { c.res = 'fooled'; this.on('fooled', c); return this.wound(c) }
      this.stats.off.push(off); const p = Math.abs(off) <= this.pw; c.res = c.len ? 'held' : p ? 'perfect' : 'good'; c.how = p ? 'perfect' : 'good'
      if (p) { this.stats.perfect++; this.streak++; this.stats.best = Math.max(this.stats.best, this.streak); if (own && own.lv < 2) { own.lv = Math.min(2, own.lv + (this.has('forge') ? 2 : 1)); this.on('forged', { c: cell(c.k, side), lv: own.lv }) } } else { this.stats.good++; this.streak = 0 }
      this.inhale(p || this.has('air') ? 1 : 0.5); this.fill(p ? 1 : 0.4); this.on('parry', { ...c, p, off }); if (p && this.has('thorn')) this.strike(2, { thorn: true }); return
    }
    const q = this.near(t), id = q && cell(q.k, side), ok = q && Math.abs(q.off) <= Math.min(0.125, q.b.step * 0.42)
    if (!q || t < this.bars[0].t) return; if (this.bars[0].count && t < this.end(this.bars[0]) - 0.13) return
    if (!ok) { // a blow you only just missed has already cost you; anything else off the beat costs a breath
      if (this.bars.some((b) => b.blows.some((n) => n.side === side && n.res === 'miss' && !n.spoiled && t - n.t < 0.24 && t > n.t))) return
      if (this.breath >= 1) { this.breath--; this.streak = 0; this.stats.stray++; return this.on('stray', { side, why: 'off' }) } return this.stray(side, t, 'off') } const n = this.notes.get(id), p = Math.abs(q.off) <= this.pw
    if (q.b.solo) { if (!n || q.b.along.has(id)) { this.dropped++; return this.on('stray', { side, why: 'solo' }) } q.b.along.add(id); q.b.done.add(id); this.stats.off.push(q.off); return this.strike(this.damage(id, n, q.b) * (this.has('big') ? 4 : 3) + (p ? 1 : 0), { c: id, n, solo: true, p }) }
    if (n) { if (q.b.along.has(id)) return this.stray(side, t, 'twice'); q.b.along.add(id); this.stats.along++; this.stats.off.push(q.off); this.fill(p ? 0.6 : 0.3); this.on('along', { c: id, p }); if (!q.b.guard.has(id)) this.strike(this.damage(id, n, q.b), { c: id, along: true }); return }
    if (t - (this.gone.get(id) ?? -9) < q.b.step * N) return // you were playing along with a note that has only just gone
    if (q.b.guard.has(id)) return this.stray(side, t, 'guard')
    if (this.lesson && this.stage < 1) return
    if (this.breath < COST) return this.stray(side, t, 'breath')
    this.stats.off.push(q.off); this.place(id, q.b, p)
  }
  stray(side, t, why) { // the next blow on that side gets through
    this.stats.stray++; this.streak = 0; const nx = this.bars.flatMap((b) => b.blows).filter((n) => n.res === null && !n.hollow && n.side === side && n.t > t).sort((a, b) => a.t - b.t)[0]
    this.on('stray', { side, why }); if (nx && nx.t < t + this.bar.step * N) { nx.spoiled = true; this.miss(nx) }
  }
  release(side, t) {
    if (this.over) return; const n = this.bars.flatMap((b) => b.blows).find((o) => o.res === 'held' && o.side === side); if (!n) return
    if (t < n.t1 - 0.17) { this.on('early', n); this.miss(n) } else { n.res = n.how; this.inhale(1); this.fill(1); this.on('released', n) }
  }
  // Coming back from a pause: everything unanswered moves to after a fresh count-in.
  resume(t) { if (this.over) return; const i = this.bar.i, st = this.bar.step; this.bars = [{ i: Math.max(-1, i - 1), t, step: st, blows: [], guard: new Set(), done: new Set(), along: new Set(), count: true }]; this.soloLeft = this.wantSolo ? 2 : 0; this.t = t; this.write(); this.write() }
}
