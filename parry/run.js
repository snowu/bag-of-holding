// The night: three acts of a carnival, a branching street map, strangers with
// opinions, and the rules for later shows. No drawing in here.
import { makeMap } from '../shared/map.js'
import { FOES, TECHS, rng } from './duel.js'
export const ACTS = [
  { name: 'The Canal', text: 'Everyone in this city duels in song. You arrived this evening without one.', boss: 'duo' },
  { name: 'The Theatre', text: 'The posters all have the same name on them: THE CONDUCTOR. Nobody remembers buying a ticket.', boss: 'metro' },
  { name: 'The Roof', text: 'Up here you can hear the whole city at once. It is all one piece. Someone is writing it down.', boss: 'maestro' },
]
export const LAYERS = 5
export const KINDS = {
  duel: { icon: '⚔️', name: 'Duel', color: '#ffb45c', prize: 'a riff or a technique' }, star: { icon: '⭐', name: 'Star turn', color: '#ff7a9c', prize: 'both, and more coins' },
  story: { icon: '🎭', name: 'Stranger', color: '#c6a3ff', prize: 'who knows' }, rest: { icon: '🕯️', name: 'Green room', color: '#8ff0c0', prize: 'heal or practise' },
  shop: { icon: '🎻', name: 'Luthier', color: '#ffe08a', prize: 'spend coins' }, boss: { icon: '👑', name: 'Headliner', color: '#fff1d0' },
}
// Late show n switches on the first n of these.
export const LATE = ['Everyone has a quarter more health.', 'Foes guard one more step.', 'You catch your breath less between duels.', 'The whole city plays a little faster.', 'You arrive with 2 fewer hearts.', 'The perfect window is narrower.']
const late = (R, n) => (R.late || 0) >= n
const POOL = [['reed', 'drum', 'hiccup', 'cuckoo', 'waltz'], ['mirror', 'liar', 'bell', 'waltz', 'cuckoo', 'drum'], ['moth', 'crab', 'liar', 'mirror', 'bell', 'hiccup']]
export function newRun(seed, o = {}) { const n = (o.late >= 5 ? 8 : 10) + (o.slow ? 4 : 0); return { v: 3, seed: seed >>> 0, late: 0, slow: false, hp: n, max: n, act: 0, map: newMap(seed), at: { layer: -1, i: 0 }, path: [], techs: [], riffs: [], coins: 0, kind: 0, cruel: 0, seen: [], beaten: [], song: [], perfect: 0, notes: 0, duets: 0, stage: 'map', ...o } }
export function newMap(seed) {
  const r = rng(seed); let row = -1, used = []
  return makeMap(r, LAYERS, (l) => {
    if (l !== row) { row = l; used = [] }
    if (l === LAYERS - 1) return 'boss'; if (l === 0) return 'duel'
    const all = [[], ['duel', 'story', 'duel'], ['star', 'story', 'shop', 'duel'], ['rest', 'duel', 'star', 'shop']][l], from = all.filter((k) => !used.includes(k)), k = r.pick(from.length ? from : all); used.push(k); return k
  })
}
// Who stands at this node, and how hard they play.
export function foeAt(R, layer, i, type) {
  if (type === 'boss') return { id: ACTS[R.act].boss }
  const r = rng(R.seed + R.act * 7001 + layer * 607 + i * 53); if (R.act === 0 && layer === 0) return { id: ['reed', 'cuckoo', 'drum'][i] }
  const p = POOL[R.act], fresh = p.filter((f) => !R.beaten.includes(f)), id = r.pick(fresh.length > 1 ? fresh : p); if (type !== 'star') return { id }
  const F = FOES[id]; return { id, borrow: r.pick(['swap', 'hollow', 'back', 'fade'].filter((k) => !F[k] && !(k === 'hollow' && F.hold))) }
}
export const BORROW = { swap: 'and swaps your sides', hollow: 'and tells lies', back: 'and plays it backwards', fade: 'and hides the page' }
export function duelOpts(R, foe, layer) {
  return { techs: R.techs, riffs: R.riffs, hp: R.hp, maxHp: R.max, borrow: foe.borrow || null, level: R.act * 2 + (layer > 2 ? 1 : 0), tough: late(R, 1) ? 1.25 : 1, guard: late(R, 2) ? 1 : 0, speed: (late(R, 4) ? 1.07 : 1) * (R.slow ? 0.85 : 1), narrow: late(R, 6) ? 0.012 : 0 }
}
export const recover = (R) => (late(R, 3) ? 1 : 2) + (R.slow ? 2 : 0)
export const pay = (s, star) => 4 + Math.round(6 * s.perfect / Math.max(1, s.perfect + s.good + s.miss)) + s.duets * 2 + (star ? 6 : 0)
export const techOffers = (R, n, salt = 0) => { const r = rng(R.seed + salt * 977 + R.beaten.length * 31 + R.act * 13 + 5); return TECHS.filter((t) => !R.techs.includes(t.id) && !(['thief', 'bravura', 'medley'].includes(t.id) && !R.riffs.length)).map((t) => [r(), t]).sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]) }
export function addTech(R, id) { R.techs.push(id); if (id === 'heart') { R.max += 3; R.hp += 3 } }
export const practise = (R, i) => { R.riffs[i].up++ }

const heal = (R, n) => { R.hp = Math.min(R.max, R.hp + n) }, wound = (R, n) => { R.hp = Math.max(1, R.hp - n) }
// Each choice runs do(R) and answers with a line. need(R) hides it.
export const STORIES = [
  { id: 'busker', title: 'A busker with three strings', text: 'She is playing a song that keeps stopping in the same place. “It had an end,” she says. “He took it for the finale. They were only small notes. I didn’t think I would miss them.”', opts: [
    { t: 'Give her some of yours', sub: 'Lose 8 coins', need: (R) => R.coins >= 8, do: (R) => { R.coins -= 8; R.kind++; heal(R, 3); return 'Not coins, she says, but takes them. She plays you out of the square. It is a good walk. You feel better. +3 hearts.' } },
    { t: 'Finish the song for her', sub: 'Lose 2 hearts', do: (R) => { wound(R, 2); R.kind++; return 'It takes most of an hour and something out of you. She plays it through once without stopping, then again, faster, to be sure.' } },
    { t: 'Take the song as it is', sub: 'Gain 12 coins', do: (R) => { R.cruel++; R.coins += 12; return 'You hum it to a man with a notebook two streets away. He pays by the bar.' } }] },
  { id: 'child', title: 'A boy with a wooden sword', text: '“Duel me,” he says. His mask is a paper plate. He knows four notes and he plays them all at once.', opts: [
    { t: 'Lose, beautifully', sub: 'Lose 1 heart', do: (R) => { wound(R, 1); R.kind++; return 'You die for a very long time, against a wall, with a speech. A crowd gathers. He is carried home on somebody’s shoulders.' } },
    { t: 'Teach him the first song', sub: 'Practise a riff', need: (R) => R.riffs.length > 0, do: (R) => { practise(R, 0); return `Teaching it, you finally understand it. ${R.riffs[0].name} is 1 stronger.` } },
    { t: 'Win', sub: 'Gain 6 coins', do: (R) => { R.cruel++; R.coins += 6; return 'His friends pay up. He takes off the plate and looks at it.' } }] },
  { id: 'prompter', title: 'The prompter’s box', text: 'Under the stage there is a woman with a candle and every script there has ever been. “You are not in tonight’s,” she says, turning pages. “I could write you in. Or I could tell you how it ends.”', opts: [
    { t: 'Write me in', sub: 'A technique, and lose 2 hearts', do: (R) => { wound(R, 2); const t = techOffers(R, 1, 9)[0]; if (t) addTech(R, t.id); return t ? `She writes slowly, and it hurts a little. You find you have always known ${t.name}. ${t.text}` : 'She writes slowly. There is nothing left to add.' } },
    { t: 'How does it end?', sub: 'Gain 1 heart, for good', do: (R) => { R.max++; heal(R, 1); return '“He plays your own songs at you,” she says, “so I should pick ones you know well.”' } }] },
  { id: 'cat', title: 'The theatre cat', text: 'It sits on the only dry step and looks at your sword, then at your supper.', opts: [
    { t: 'Share your supper', sub: 'Lose 1 heart', do: (R) => { wound(R, 1); R.kind++; R.coins += 9; return 'It eats, considers, and leads you behind a flat where somebody has hidden a purse. +9 coins.' } },
    { t: 'Eat, and be looked at', sub: 'Gain 3 hearts', do: (R) => { heal(R, 3); return 'It is an excellent supper. You are looked at throughout.' } }] },
  { id: 'poster', title: 'A poster with your face on it', text: 'TONIGHT ONLY. The likeness is good. The ink is dry and the paper is yellow, and it has been up for years.', opts: [
    { t: 'Tear it down', sub: 'Lose all your coins, gain 2 hearts for good', do: (R) => { R.coins = 0; R.max += 2; heal(R, 2); return 'Behind it is another, with somebody else’s face. Behind that, another. You stop. The bill-sticker’s fine is everything you have.' } },
    { t: 'Sign it', sub: 'Gain 10 coins', do: (R) => { R.coins += 10; return 'Somebody buys it off the wall before the ink runs.' } }] },
  { id: 'oldmaster', title: 'A man with no instrument', text: '“I was the one before,” he says. “I beat him, you know. He gave me the baton. It is very hard to put down.” His hands are still beating time.', opts: [
    { t: 'Hold his hands still', sub: 'Lose 2 hearts', do: (R) => { wound(R, 2); R.kind++; return 'It takes a while. When they stop, he sleeps, right there on the tiles, for what he says later was the first time.' } },
    { t: 'Ask him how he won', sub: 'Practise your last riff twice', need: (R) => R.riffs.length > 0, do: (R) => { const i = R.riffs.length - 1; practise(R, i); practise(R, i); return `He shows you, in the air, without looking. ${R.riffs[i].name} is 2 stronger.` } },
    { t: 'Ask what the baton was worth', sub: 'Gain 14 coins', do: (R) => { R.cruel++; R.coins += 14; return 'He laughs until he coughs, and gives you the case it came in. The case sells.' } }] },
]
export function storyFor(R) { const r = rng(R.seed + R.act * 41 + R.at.layer * 7 + R.at.i), l = STORIES.filter((s) => !R.seen.includes(s.id)); return l.length ? r.pick(l) : null }
export const FINALE = { title: 'He puts down the baton', text: 'The mask comes off, and he is only tired. “Every song in the city goes through this stick,” he says. “They sleep better. They sing worse. It is yours now, or it is nobody’s.”' }
export const ENDINGS = {
  baton: { name: 'The new Conductor', opt: 'Take the baton', text: 'It fits your hand. The city goes quiet, all at once, and waits. You had not realised how badly you wanted that. Far below, somebody without a song of their own is stepping off a boat.' },
  snap: { name: 'A terrible noise', opt: 'Break it', text: 'It snaps like a carrot. For one second there is nothing. Then every window opens, and everyone in the city plays at the same time, in every key, for the first time in a hundred years. It is awful. Nobody stops.' },
  gift: { name: 'Everyone’s song', opt: 'Give the songs back', text: 'You go down through the streets and hand them out like post. The busker gets her ending. A boy gets four notes, in the right order. The old man asks for nothing, so you play him to sleep. By morning you are out of songs, and people keep stopping you in the street to teach you theirs.' },
}
