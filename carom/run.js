// The night: three rooms, a map through each, people at the bar, and the House.
import { makeMap } from '../shared/map.js'
import { CHARMS, MATES, HEROES, rng } from './sim.js'
export const ACTS = [
  { name: 'The Back Room', sub: 'You lost a bet here once. You have been round and white ever since.' },
  { name: 'The Velvet Lounge', sub: 'Everyone in here lost to somebody. Nobody says to whom.' },
  { name: 'The High Table', sub: 'The cloth is blue. The lamp has no cord. The House is already seated.' },
]
export const KINDS = {
  fight: { icon: '🎱', name: 'Table', color: '#e2574c' }, elite: { icon: '💀', name: 'Hustlers', color: '#ff9f43' }, trick: { icon: '⭐', name: 'Trick shot', color: '#ffe07a' },
  shop: { icon: '🪙', name: 'Pawnshop', color: '#ffd76a' }, bar: { icon: '🍹', name: 'Bar', color: '#7bd66b' }, story: { icon: '🚬', name: 'Somebody', color: '#b79cff' }, boss: { icon: '👑', name: 'The big one', color: '#d44fb0' },
}
export const LATE = ['Monsters have 1 more health.', 'Fuller tables.', 'Bosses have 8 more health.', 'You start with 3 less health.', 'Bars mend only 3.']
const roll = (R) => rng(R), pick = (R, a) => a[(roll(R) * a.length) | 0]
export function newRun(seed, hero, late = 0) { const h = HEROES.find((q) => q.id === hero), hp = h.hp - (late >= 4 ? 3 : 0); const R = { seed: seed >>> 0, rs: (seed ^ 0x5bd1e995) >>> 0, hero, late, act: 0, floor: 0, hp, maxHp: hp, chalk: 15, charms: [], mates: [], freed: 0, met: [], at: { layer: -1, i: 0 }, path: [], stats: { shots: 0, best: 0, pots: 0 } }; R.map = map(R); return R }
function map(R) { return makeMap(() => roll(R), 7, (l, n) => (l === n - 1 ? 'boss' : l === 0 ? 'fight' : l === n - 2 ? (roll(R) < 0.65 ? 'bar' : 'shop') : l === 2 ? pick(R, ['story', 'trick', 'shop', 'elite']) : l === 3 ? pick(R, ['fight', 'elite', 'story']) : pick(R, ['fight', 'fight', 'fight', 'trick', 'elite']))) }
export const open = (R) => R.map[R.at.layer + 1].map((_, i) => [R.at.layer + 1, i]).filter(([l, i]) => l === 0 || R.map[R.at.layer][R.at.i].next.includes(i))
export function enter(R, l, i) { R.at = { layer: l, i }; R.path[l] = i; R.floor++; R.trick = 0; return R.map[l][i].type }
export function won(R, B) { if (B.saved) { R.freed++; B.saved = 0; R.sent = true } else R.sent = false; R.hp = Math.max(1, B.hp); R.chalk += B.pay + (B.kind === 'trick' ? (B.over === 'won' ? 20 + B.tries * 12 : 4) : 6 + B.kills); R.stats.shots += B.shots; R.stats.best = Math.max(R.stats.best, B.best); R.stats.pots += B.pots; if (B.kind !== 'boss') return null; if (R.act === 2) return 'end'; R.act++; R.at = { layer: -1, i: 0 }; R.path = []; R.map = map(R); R.hp = Math.min(R.maxHp, R.hp + 6); return 'act' }
const charm = (c) => ({ icon: c.i, name: c.name, text: c.text, get: (R) => { if (!R.charms.includes(c.id)) R.charms.push(c.id) } })
const partner = (id) => ({ icon: MATES[id].icon, name: MATES[id].name, text: MATES[id].text, tag: 'partner ball', c: MATES[id].c, get: (R) => { if (R.mates.length >= 3) R.mates.shift(); R.mates.push(id) } })
const some = (R, a, n) => { a = [...a]; const o = []; while (o.length < n && a.length) o.push(a.splice((roll(R) * a.length) | 0, 1)[0]); return o }
const charmsLeft = (R) => CHARMS.filter((c) => !c.gone && !R.charms.includes(c.id)), matesLeft = (R) => Object.keys(MATES).filter((m) => !R.mates.includes(m))
export function prizes(R, kind) {
  if (kind === 'trick' && !R.trickWon) return []; const n = kind === 'boss' ? 4 : 3, m = R.floor === 1 ? 3 : kind === 'elite' || kind === 'boss' ? 1 : roll(R) < 0.45 ? 1 : 0
  return [...some(R, matesLeft(R), m).map(partner), ...some(R, charmsLeft(R), n - m).map(charm)]
}
export function shop(R) { return [...some(R, matesLeft(R), 1).map((m) => ({ ...partner(m), cost: 34 })), ...some(R, charmsLeft(R), 3).map((c) => ({ ...charm(c), cost: 38 })), { icon: '🩹', name: 'New varnish', text: 'Mend 4.', cost: 18, get: (Q) => { Q.hp = Math.min(Q.maxHp, Q.hp + 4) } }, { icon: '🪨', name: 'Thicker shell', text: '2 more health, for good.', cost: 42, get: (Q) => { Q.maxHp += 2; Q.hp += 2 } }] }
const lose = (R, n) => { R.hp -= n }, gain = (R, n) => { R.hp = Math.min(R.maxHp, R.hp + n) }, one = (R, a) => { const q = pick(R, a); if (q) { const o = typeof q === 'string' ? partner(q) : charm(q); o.get(R); return `${o.icon} ${o.name}. ${o.text}` } return 'Nothing left to give.' }
export const STORIES = [
  { id: 'nine', title: 'The Nine', text: 'A yellow-striped ball sits alone at the bar. “I was a dentist,” it says. “I bet I could sink myself on purpose.”', opts: [
    { name: 'Help it off the table', note: 'Lose 2 health. One soul goes home.', do: (R) => { lose(R, 2); R.freed++; return 'It lands in a coat pocket. The coat stands up, checks its hands, and walks out into the rain.' } },
    { name: 'Ask how the cushions work', note: 'Gain a charm', do: (R) => 'It knows everything about cushions. ' + one(R, charmsLeft(R)) }] },
  { id: 'marker', title: 'The marker', text: 'The man who keeps score has no face, only chalk. He offers to forget something you did.', opts: [
    { name: 'Forget a wound', note: 'Mend 6', do: (R) => { gain(R, 6); return 'He rubs out a line on the board. You feel rounder.' } },
    { name: 'Forget a debt that is not yours', note: 'Pay 20 chalk. One soul goes home.', can: (R) => R.chalk >= 20, do: (R) => { R.chalk -= 20; R.freed++; return 'A name comes off the wall. Upstairs, a door opens and does not close.' } }] },
  { id: 'cue', title: 'A broken cue', text: 'It is leaning in the corner, and it is crying, very quietly, sawdust.', opts: [
    { name: 'Take the tip', note: 'Gain a charm, lose 2 health', do: (R) => { lose(R, 2); return 'It splinters you. ' + one(R, charmsLeft(R)) } },
    { name: 'Sit with it', note: 'Gain a partner ball', do: (R) => 'It tells you who it used to shoot with. ' + one(R, matesLeft(R)) }] },
  { id: 'double', title: 'Double or nothing', text: 'A hand comes out of a pocket, the kind in the table. It holds a coin.', opts: [
    { name: 'Heads', note: 'Even odds: double your chalk, or lose half', do: (R) => { if (roll(R) < 0.5) { R.chalk *= 2; return 'Heads. The hand counts it out slowly, hating it.' } R.chalk = R.chalk >> 1; return 'Tails. The hand waves on its way down.' } },
    { name: 'Shake the hand', note: 'Lose 3 health. One soul goes home.', do: (R) => { lose(R, 3); R.freed++; return 'You pull. Somebody comes up out of the pocket, blinking, wearing an old bowling shirt.' } }] },
  { id: 'waiter', title: 'On the house', text: 'The waiter sets down a drink the size of your whole body. “From the gentleman upstairs,” he says.', opts: [
    { name: 'Drink it', note: '3 more health for good, but you arrive with 3 less', do: (R) => { R.maxHp += 3; lose(R, 3); return 'It tastes of brass. You are heavier now, in the good way.' } },
    { name: 'Send it back', note: 'Gain 25 chalk', do: (R) => { R.chalk += 25; return 'The waiter smiles for the first time in years and slips you his tips.' } }] },
  { id: 'pair', title: 'Two reds', text: 'They were married, before. They are always racked at opposite ends.', opts: [
    { name: 'Knock them together', note: 'Pay 12 chalk. One soul goes home. Two, really.', can: (R) => R.chalk >= 12, do: (R) => { R.chalk -= 12; R.freed++; return 'A small click, the best sound you have made all night. When you look again, the table is empty.' } },
    { name: 'Take one with you', note: 'Gain a partner ball', do: (R) => one(R, matesLeft(R)) }] },
]
export function story(R) { const left = STORIES.filter((s) => !R.met.includes(s.id)), s = pick(R, left.length ? left : STORIES); R.met.push(s.id); return s }
export const NEED = 4
export const FINALE = { title: 'The House stops rolling', text: 'It sits in the middle of its own table, dented, very small under the lamp. “Best of three?” it says. Then, when you do not answer: “What do you want?”' }
export const ENDINGS = {
  out: { name: 'Walk out', title: 'Two feet', text: 'You go down the stairs one at a time, because you have not had stairs in years. It is morning. Behind you, through the window, someone is racking up.' },
  chair: { name: 'Take the chair', title: 'The House', text: 'It fits. The lamp swings round to you and all the little balls turn to look. You will be fairer than the last one. They all say that, someone whispers.' },
  flip: { name: 'Flip the table', title: 'Everybody out', text: 'Those you sent home come back up the stairs, and take a corner each. It goes over slowly, like a ship. Balls everywhere, and then people everywhere, looking for their shoes.' },
}
