// Cards, relics, enemies and events for Deckbound.
// A card's numbers come from v(u, base, upgraded); play(c, u, target) uses the
// combat API c (see game.js).
export const v = (u, a, b) => (u ? b : a)

export const CARDS = {
  strike: { name: 'Strike', cost: 1, type: 'atk', rarity: 'start', target: 'enemy', text: (u) => `Deal ${v(u, 6, 9)} damage.`, play: (c, u, t) => c.attack(t, v(u, 6, 9)) },
  defend: { name: 'Defend', cost: 1, type: 'skl', rarity: 'start', text: (u) => `Gain ${v(u, 5, 8)} Block.`, play: (c, u) => c.block(v(u, 5, 8)) },
  bash: { name: 'Bash', cost: 2, type: 'atk', rarity: 'start', target: 'enemy', text: (u) => `Deal ${v(u, 8, 10)} damage. Apply ${v(u, 2, 3)} Vulnerable.`, play: (c, u, t) => { c.attack(t, v(u, 8, 10)); c.apply(t, 'vuln', v(u, 2, 3)) } },

  cleave: { name: 'Cleave', cost: 1, type: 'atk', rarity: 'c', target: 'all', text: (u) => `Deal ${v(u, 8, 11)} damage to ALL enemies.`, play: (c, u) => c.attackAll(v(u, 8, 11)) },
  twin: { name: 'Twin Strike', cost: 1, type: 'atk', rarity: 'c', target: 'enemy', text: (u) => `Deal ${v(u, 5, 7)} damage twice.`, play: (c, u, t) => c.attack(t, v(u, 5, 7), 2) },
  quick: { name: 'Quick Slash', cost: 1, type: 'atk', rarity: 'c', target: 'enemy', text: (u) => `Deal ${v(u, 8, 11)} damage. Draw 1.`, play: (c, u, t) => { c.attack(t, v(u, 8, 11)); c.draw(1) } },
  ironwave: { name: 'Iron Wave', cost: 1, type: 'atk', rarity: 'c', target: 'enemy', text: (u) => `Gain ${v(u, 5, 7)} Block. Deal ${v(u, 5, 7)} damage.`, play: (c, u, t) => { c.block(v(u, 5, 7)); c.attack(t, v(u, 5, 7)) } },
  shrug: { name: 'Shrug It Off', cost: 1, type: 'skl', rarity: 'c', text: (u) => `Gain ${v(u, 8, 11)} Block. Draw 1.`, play: (c, u) => { c.block(v(u, 8, 11)); c.draw(1) } },
  backflip: { name: 'Backflip', cost: 1, type: 'skl', rarity: 'c', text: (u) => `Gain ${v(u, 5, 8)} Block. Draw 2.`, play: (c, u) => { c.block(v(u, 5, 8)); c.draw(2) } },
  stab: { name: 'Poisoned Stab', cost: 1, type: 'atk', rarity: 'c', target: 'enemy', text: (u) => `Deal ${v(u, 6, 8)} damage. Apply ${v(u, 3, 4)} Poison.`, play: (c, u, t) => { c.attack(t, v(u, 6, 8)); c.apply(t, 'poison', v(u, 3, 4)) } },
  deadly: { name: 'Deadly Poison', cost: 1, type: 'skl', rarity: 'c', target: 'enemy', text: (u) => `Apply ${v(u, 5, 7)} Poison.`, play: (c, u, t) => c.apply(t, 'poison', v(u, 5, 7)) },
  neutral: { name: 'Neutralize', cost: 0, type: 'atk', rarity: 'c', target: 'enemy', text: (u) => `Deal ${v(u, 3, 4)} damage. Apply ${v(u, 1, 2)} Weak.`, play: (c, u, t) => { c.attack(t, v(u, 3, 4)); c.apply(t, 'weak', v(u, 1, 2)) } },
  anger: { name: 'Anger', cost: 0, type: 'atk', rarity: 'c', target: 'enemy', text: (u) => `Deal ${v(u, 6, 8)} damage. Add a copy of this card to your discard pile.`, play: (c, u, t) => { c.attack(t, v(u, 6, 8)); c.addCard('anger', u, 'discard') } },
  clothes: { name: 'Clothesline', cost: 2, type: 'atk', rarity: 'c', target: 'enemy', text: (u) => `Deal ${v(u, 12, 14)} damage. Apply ${v(u, 2, 3)} Weak.`, play: (c, u, t) => { c.attack(t, v(u, 12, 14)); c.apply(t, 'weak', v(u, 2, 3)) } },
  thunder: { name: 'Thunderclap', cost: 1, type: 'atk', rarity: 'c', target: 'all', text: (u) => `Deal ${v(u, 4, 7)} damage and apply 1 Vulnerable to ALL enemies.`, play: (c, u) => { c.attackAll(v(u, 4, 7)); c.applyAll('vuln', 1) } },
  deflect: { name: 'Deflect', cost: 0, type: 'skl', rarity: 'c', text: (u) => `Gain ${v(u, 4, 7)} Block.`, play: (c, u) => c.block(v(u, 4, 7)) },
  bloodlet: { name: 'Bloodletting', cost: 0, type: 'skl', rarity: 'c', text: (u) => `Lose 3 HP. Gain ${v(u, 2, 3)} Energy.`, play: (c, u) => { c.loseHp(3); c.energy(v(u, 2, 3)) } },
  sprint: { name: 'Sprint', cost: 1, type: 'skl', rarity: 'c', text: (u) => `Draw ${v(u, 2, 3)} cards. Gain 1 Energy.`, exhaust: true, play: (c, u) => { c.draw(v(u, 2, 3)); c.energy(1) } },
  spray: { name: 'Dagger Spray', cost: 1, type: 'atk', rarity: 'c', target: 'all', text: (u) => `Deal ${v(u, 4, 6)} damage to ALL enemies twice.`, play: (c, u) => c.attackAll(v(u, 4, 6), 2) },

  uppercut: { name: 'Uppercut', cost: 2, type: 'atk', rarity: 'u', target: 'enemy', text: (u) => `Deal 13 damage. Apply ${v(u, 1, 2)} Weak and ${v(u, 1, 2)} Vulnerable.`, play: (c, u, t) => { c.attack(t, 13); c.apply(t, 'weak', v(u, 1, 2)); c.apply(t, 'vuln', v(u, 1, 2)) } },
  whirl: { name: 'Whirlwind', cost: 'X', type: 'atk', rarity: 'u', target: 'all', text: (u) => `Deal ${v(u, 5, 8)} damage to ALL enemies X times.`, play: (c, u, t, x) => c.attackAll(v(u, 5, 8), x) },
  catalyst: { name: 'Catalyst', cost: 1, type: 'skl', rarity: 'u', target: 'enemy', exhaust: true, text: (u) => `${v(u, 'Double', 'Triple')} an enemy's Poison. Exhaust.`, play: (c, u, t) => c.apply(t, 'poison', (t.st.poison || 0) * v(u, 1, 2)) },
  flask: { name: 'Bouncing Flask', cost: 2, type: 'skl', rarity: 'u', text: (u) => `Apply 3 Poison to a random enemy ${v(u, 3, 4)} times.`, play: (c, u) => { for (let i = 0; i < v(u, 3, 4); i++) c.apply(c.randomEnemy(), 'poison', 3) } },
  footwork: { name: 'Footwork', cost: 1, type: 'pow', rarity: 'u', text: (u) => `Gain ${v(u, 2, 3)} Dexterity.`, play: (c, u) => c.applySelf('dex', v(u, 2, 3)) },
  inflame: { name: 'Inflame', cost: 1, type: 'pow', rarity: 'u', text: (u) => `Gain ${v(u, 2, 3)} Strength.`, play: (c, u) => c.applySelf('str', v(u, 2, 3)) },
  metal: { name: 'Metallicize', cost: 1, type: 'pow', rarity: 'u', text: (u) => `At the end of your turn, gain ${v(u, 3, 4)} Block.`, play: (c, u) => c.applySelf('metal', v(u, 3, 4)) },
  fumes: { name: 'Noxious Fumes', cost: 1, type: 'pow', rarity: 'u', text: (u) => `At the start of your turn, apply ${v(u, 2, 3)} Poison to ALL enemies.`, play: (c, u) => c.applySelf('fumes', v(u, 2, 3)) },
  spikes: { name: 'Spiked Armor', cost: 1, type: 'pow', rarity: 'u', text: (u) => `Whenever you are attacked, deal ${v(u, 3, 5)} damage back.`, play: (c, u) => c.applySelf('thorns', v(u, 3, 5)) },
  entrench: { name: 'Entrench', cost: 2, upCost: 1, type: 'skl', rarity: 'u', text: () => 'Double your Block.', play: (c) => c.block(c.player.block, true) },
  heavy: { name: 'Heavy Blade', cost: 2, type: 'atk', rarity: 'u', target: 'enemy', text: (u) => `Deal 14 damage. Strength affects this ${v(u, 3, 5)} times.`, play: (c, u, t) => c.attack(t, 14 + (c.player.st.str || 0) * (v(u, 3, 5) - 1)) },
  carnage: { name: 'Carnage', cost: 2, type: 'atk', rarity: 'u', target: 'enemy', text: (u) => `Deal ${v(u, 20, 28)} damage.`, play: (c, u, t) => c.attack(t, v(u, 20, 28)) },
  trance: { name: 'Battle Trance', cost: 0, type: 'skl', rarity: 'u', exhaust: true, text: (u) => `Draw ${v(u, 3, 4)} cards. Exhaust.`, play: (c, u) => c.draw(v(u, 3, 4)) },
  hunker: { name: 'Hunker Down', cost: 1, type: 'skl', rarity: 'u', text: (u) => `Gain ${v(u, 8, 11)} Block. Block is kept next turn.`, play: (c, u) => { c.block(v(u, 8, 11)); c.player.keepBlock = true } },
  feast: { name: 'Bloodfeast', cost: 1, type: 'atk', rarity: 'u', target: 'enemy', exhaust: true, text: (u) => `Deal ${v(u, 10, 12)} damage. If this kills, gain ${v(u, 3, 4)} max HP. Exhaust.`, play: (c, u, t) => { c.attack(t, v(u, 10, 12)); if (t.hp <= 0) c.gainMaxHp(v(u, 3, 4)) } },
  rampage: { name: 'Riposte', cost: 1, type: 'atk', rarity: 'u', target: 'enemy', text: (u) => `Deal damage equal to your Block${v(u, '', ' +5')}.`, play: (c, u, t) => c.attack(t, c.player.block + v(u, 0, 5)) },
  shiv: { name: 'Blade Dance', cost: 1, type: 'atk', rarity: 'u', target: 'enemy', text: (u) => `Deal 4 damage to a random enemy ${v(u, 3, 4)} times.`, play: (c, u) => { for (let i = 0; i < v(u, 3, 4); i++) { const e = c.randomEnemy(); if (e) c.attack(e, 4) } } },

  demon: { name: 'Demon Form', cost: 3, type: 'pow', rarity: 'r', text: (u) => `At the start of each turn, gain ${v(u, 2, 3)} Strength.`, play: (c, u) => c.applySelf('demon', v(u, 2, 3)) },
  barricade: { name: 'Barricade', cost: 3, upCost: 2, type: 'pow', rarity: 'r', text: () => 'Block is no longer removed at the start of your turn.', play: (c) => c.applySelf('barricade', 1) },
  limit: { name: 'Limit Break', cost: 1, type: 'skl', rarity: 'r', text: (u) => `Double your Strength.${v(u, ' Exhaust.', '')}`, exhaustIf: (u) => !u, play: (c) => c.applySelf('str', c.player.st.str || 0) },
  bludgeon: { name: 'Bludgeon', cost: 3, type: 'atk', rarity: 'r', target: 'enemy', text: (u) => `Deal ${v(u, 32, 42)} damage.`, play: (c, u, t) => c.attack(t, v(u, 32, 42)) },
  envenom: { name: 'Envenom', cost: 2, upCost: 1, type: 'pow', rarity: 'r', text: () => 'Whenever an attack deals unblocked damage, apply 1 Poison.', play: (c) => c.applySelf('envenom', 1) },
  offering: { name: 'Offering', cost: 0, type: 'skl', rarity: 'r', exhaust: true, text: (u) => `Lose 6 HP. Gain 2 Energy. Draw ${v(u, 3, 5)}. Exhaust.`, play: (c, u) => { c.loseHp(6); c.energy(2); c.draw(v(u, 3, 5)) } },
  impervious: { name: 'Impervious', cost: 2, type: 'skl', rarity: 'r', exhaust: true, text: (u) => `Gain ${v(u, 30, 40)} Block. Exhaust.`, play: (c, u) => c.block(v(u, 30, 40)) },
  reaper: { name: 'Reaper', cost: 2, type: 'atk', rarity: 'r', target: 'all', exhaust: true, text: (u) => `Deal ${v(u, 4, 5)} damage to ALL enemies. Heal for unblocked damage. Exhaust.`, play: (c, u) => c.attackAll(v(u, 4, 5), 1, true) },
  burst: { name: 'Corpse Bloom', cost: 2, type: 'skl', rarity: 'r', target: 'enemy', text: (u) => `Apply ${v(u, 6, 9)} Poison. When the enemy dies, deal its max HP to ALL enemies.`, play: (c, u, t) => { c.apply(t, 'poison', v(u, 6, 9)); t.st.bloom = 1 } },

  slime: { name: 'Slimed', cost: 1, type: 'status', rarity: 'none', exhaust: true, text: () => 'Exhaust.', play: () => {} },
  burn: { name: 'Burn', cost: 'U', type: 'status', rarity: 'none', text: () => 'Unplayable. At end of turn, take 2 damage.' },
  daze: { name: 'Dazed', cost: 'U', type: 'status', rarity: 'none', ethereal: true, text: () => 'Unplayable. Vanishes at end of turn.' },
  regret: { name: 'Regret', cost: 'U', type: 'curse', rarity: 'none', text: () => 'Unplayable. At end of turn, lose 1 HP per card in hand.' },
}

export const RELICS = {
  blood: { name: 'Ember Blood', icon: '🩸', text: 'Heal 6 HP after each combat.', start: true },
  anchor: { name: 'Anchor', icon: '⚓', text: 'Start each combat with 10 Block.' },
  lantern: { name: 'Lantern', icon: '🏮', text: 'Gain 1 extra Energy on the first turn.' },
  prep: { name: 'Bag of Prep', icon: '🎒', text: 'Draw 2 extra cards on the first turn.' },
  vajra: { name: 'Vajra', icon: '🔱', text: 'Start each combat with 1 Strength.' },
  stone: { name: 'Smooth Stone', icon: '🪨', text: 'Start each combat with 1 Dexterity.' },
  scales: { name: 'Bronze Scales', icon: '🐉', text: 'Start each combat with 3 Thorns.' },
  skull: { name: 'Snake Skull', icon: '💀', text: 'Whenever you apply Poison, apply 1 more.' },
  nib: { name: 'Pen Nib', icon: '🖋️', text: 'Every 10th Attack you play deals double damage.' },
  kunai: { name: 'Kunai', icon: '🗡️', text: 'Every 3 Attacks in a turn, gain 1 Dexterity.' },
  shuriken: { name: 'Shuriken', icon: '✴️', text: 'Every 3 Attacks in a turn, gain 1 Strength.' },
  meat: { name: 'Meat on the Bone', icon: '🍖', text: 'If HP is at or below 50% after combat, heal 12.' },
  marbles: { name: 'Bag of Marbles', icon: '🔮', text: 'Apply 1 Vulnerable to ALL enemies at the start of combat.' },
  orichal: { name: 'Orichalcum', icon: '🛡️', text: 'If you end your turn without Block, gain 6 Block.' },
  flower: { name: 'Happy Flower', icon: '🌼', text: 'Every 3 turns, gain 1 Energy.' },
  berry: { name: 'Strawberry', icon: '🍓', text: 'Raise max HP by 7.', onGet: (R) => { R.maxHp += 7; R.hp += 7 } },
  fang: { name: 'Wolf Fang', icon: '🐺', text: 'Your first attack each combat deals 8 more damage.' },
  // boss relics
  core: { name: 'Ember Heart', icon: '❤️‍🔥', text: '+1 Energy each turn. Lose 6 max HP.', boss: true, onGet: (R) => { R.maxHp -= 6; R.hp = Math.min(R.hp, R.maxHp) } },
  coffee: { name: 'Coffee Dripper', icon: '☕', text: '+1 Energy each turn. You can no longer rest at campfires.', boss: true },
  pyramid: { name: 'Runic Pyramid', icon: '🔺', text: 'You no longer discard your hand at the end of turn.', boss: true },
  philo: { name: "Philosopher's Stone", icon: '🟥', text: '+1 Energy each turn. Enemies start with 1 Strength.', boss: true },
}

// Enemy moves: each enemy's ai(e, turn, rand) returns its next intent.
// intent: { kind: 'atk'|'def'|'buff'|'debuff'|'mix'|'sleep', dmg, times, block, str, weak, vuln, add, frail, label }
export const ENEMIES = {
  louse: { name: 'Louse', icon: '🐛', hp: [11, 16], ai: (e, t, r) => r.chance(0.7) ? { kind: 'atk', dmg: e.base } : { kind: 'buff', str: 3 }, init: (e, r) => { e.base = r.int(5, 7) } },
  cultist: { name: 'Cultist', icon: '🧙', hp: [48, 54], ai: (e, t) => t === 1 ? { kind: 'buff', ritual: 3, label: 'Incantation' } : { kind: 'atk', dmg: 6 } },
  jaw: { name: 'Jaw Worm', icon: '🪱', hp: [40, 44], ai: (e, t, r) => t === 1 ? { kind: 'atk', dmg: 11 } : r.pick([{ kind: 'atk', dmg: 11 }, { kind: 'mix', dmg: 7, block: 5 }, { kind: 'buff', str: 3, block: 6 }]) },
  slime: { name: 'Acid Slime', icon: '🟢', hp: [28, 32], ai: (e, t, r) => r.chance(0.6) ? { kind: 'atk', dmg: 10, add: 'slime' } : { kind: 'debuff', weak: 1, dmg: 7 } },
  fungi: { name: 'Fungi Beast', icon: '🍄', hp: [22, 28], spore: true, ai: (e, t, r) => r.chance(0.6) ? { kind: 'atk', dmg: 6 } : { kind: 'buff', str: 3 } },
  gremlin: { name: 'Gremlin', icon: '👺', hp: [12, 15], ai: (e, t, r) => r.chance(0.65) ? { kind: 'atk', dmg: 4 } : { kind: 'def', blockAll: 6 } },
  // elites
  nob: { name: 'Gremlin Nob', icon: '👹', hp: [82, 86], elite: true, enrage: 2, ai: (e, t, r) => t === 1 ? { kind: 'buff', label: 'Bellow', enrage: 2 } : r.chance(0.65) ? { kind: 'atk', dmg: 14 } : { kind: 'mix', dmg: 6, vuln: 2 } },
  sleeper: { name: 'Sleeper', icon: '🗿', hp: [108, 112], elite: true, block0: 8, ai: (e, t) => e.asleep ? { kind: 'sleep', label: 'Sleeping' } : ((t - e.woke) % 3 === 2 ? { kind: 'debuff', label: 'Siphon', drainStr: 1, drainDex: 1 } : { kind: 'atk', dmg: 18 }) },
  sentry: { name: 'Sentry', icon: '🏛️', hp: [38, 42], elite: true, ai: (e, t) => ((t + e.slot) % 2 ? { kind: 'atk', dmg: 9 } : { kind: 'debuff', add: 'daze', addN: 2, label: 'Bolt' }) },
  // bosses
  wraith: { name: 'Ember Wraith', icon: '👻', hp: [250, 250], boss: true, ai: (e, t) => [
    { kind: 'atk', dmg: 6, add: 'burn', label: 'Sear' },
    { kind: 'atk', dmg: 5, times: 2 },
    { kind: 'buff', str: 2, block: 12, label: 'Inflame' },
    { kind: 'atk', dmg: 6, add: 'burn', label: 'Sear' },
    { kind: 'atk', dmg: 3, times: 6, add: 'burn', addN: 3, label: 'Inferno' }][(t - 1) % 5] },
  warden: { name: 'Iron Warden', icon: '🤖', hp: [300, 300], boss: true, ai: (e, t) => [
    { kind: 'def', block: 20, label: 'Fortify' },
    { kind: 'atk', dmg: 12, times: 2 },
    { kind: 'mix', dmg: 18, vuln: 2, label: 'Crush' },
    { kind: 'buff', str: 3, block: 10 },
    { kind: 'atk', dmg: 36, label: 'Hammer' }][(t - 1) % 5] },
  king: { name: 'Hollow King', icon: '👑', hp: [380, 380], boss: true, ai: (e, t) => [
    { kind: 'debuff', weak: 2, vuln: 2, add: 'regret', label: 'Decree' },
    { kind: 'atk', dmg: 10, times: 3 },
    { kind: 'buff', summon: 'gremlin', label: 'Summon', block: 15 },
    { kind: 'atk', dmg: 30 },
    { kind: 'buff', str: 4, label: 'Hunger' }][(t - 1) % 5] },
}
export const ENCOUNTERS = {
  easy: [['louse', 'louse'], ['cultist'], ['jaw'], ['slime', 'louse'], ['fungi', 'fungi']],
  hard: [['gremlin', 'gremlin', 'gremlin'], ['cultist', 'louse'], ['jaw', 'fungi'], ['slime', 'slime'], ['fungi', 'louse', 'louse'], ['jaw', 'louse']],
  elite: [['nob'], ['sleeper'], ['sentry', 'sentry', 'sentry']],
  boss: [['wraith'], ['warden'], ['king']],
}
export const ACTS = [
  { name: 'The Cinder Stair', intro: 'The sun went out a year ago. They say its last ember sleeps at the top of the Spire. You start to climb.', boss: 'wraith' },
  { name: 'The Iron Galleries', intro: 'The stair gives way to clanking halls, built by whoever came before you, and guarded still.', boss: 'warden' },
  { name: 'The Hollow Crown', intro: 'Above, a throne. On it, a king who ate the sun and is still hungry.', boss: 'king' },
]

// Events: text plus choices. Each choice: { label, note, ok?(R), run(R, api) → result text }
export const EVENTS = [
  { title: 'The Weeping Shrine', text: 'A statue cries molten wax. A voice in the wax offers you a gift — at a price you will carry.',
    choices: [
      { label: 'Pray', note: 'Gain a relic. Add a Regret curse.', run: (R, a) => { const r = a.randomRelic(); a.addCard('regret'); return `The wax hardens into ${r}. Something heavy settles in your pack.` } },
      { label: 'Leave', note: '', run: () => 'You leave the statue to its grief.' }] },
  { title: 'The Ferryman', text: 'A hooded figure poles a boat across a river of ash. "Fifty gold, and I will sharpen what you carry."',
    choices: [
      { label: 'Pay 50 gold', note: 'Upgrade 2 random cards.', ok: (R) => R.gold >= 50, run: (R, a) => { R.gold -= 50; const n = a.upgradeRandom(2); return `He works through the night. ${n} cards gleam.` } },
      { label: 'Swim', note: 'Lose 7 HP.', run: (R, a) => { a.hurt(7); return 'The ash burns, but you make it across.' } }] },
  { title: 'The Mirror Pool', text: 'Still water shows you a version of yourself who fights a little differently.',
    choices: [
      { label: 'Reach in', note: 'Duplicate a card in your deck.', run: (R, a) => a.pickCard('Duplicate a card', (c) => a.addCard(c.id, c.up), 'You pull a twin from the water.') },
      { label: 'Shatter it', note: 'Remove a card from your deck.', run: (R, a) => a.pickCard('Remove a card', (c) => a.removeCard(c), 'The reflection breaks, and takes something with it.') }] },
  { title: 'The Burning Library', text: 'Shelves of scrolls curl in green flame. A few might still be read.',
    choices: [
      { label: 'Grab the brightest', note: 'Gain a random rare card. Take 8 damage.', run: (R, a) => { a.hurt(8); const c = a.gainRandomCard('r'); return `You snatch "${c}" from the fire.` } },
      { label: 'Search carefully', note: 'Choose 1 of 3 cards. Take 3 damage.', run: (R, a) => { a.hurt(3); return a.cardReward('You find three that survived.') } },
      { label: 'Leave', note: '', run: () => 'Knowledge burns. You walk on.' }] },
  { title: 'A Hungry Wolf', text: 'A grey wolf watches you from the rubble, ribs showing. It does not growl.',
    choices: [
      { label: 'Share your rations', note: 'Lose 6 max HP. Gain Wolf Fang.', ok: (R) => !R.relics.includes('fang'), run: (R, a) => { R.maxHp -= 6; R.hp = Math.min(R.hp, R.maxHp); a.giveRelic('fang'); return 'The wolf eats, then falls in beside you. It bites first, now.' } },
      { label: 'Back away', note: '', run: () => 'It watches you go.' }] },
  { title: 'The Old Bonfire', text: 'Someone left a fire burning. Their bedroll is still warm.',
    choices: [
      { label: 'Rest', note: 'Heal 15 HP.', run: (R, a) => { a.heal(15); return 'You sleep an hour. It is the best hour in a year.' } },
      { label: 'Burn something', note: 'Remove a card from your deck.', run: (R, a) => a.pickCard('Burn a card', (c) => a.removeCard(c), 'You feed it to the flames.') }] },
  { title: 'The Fallen Knight', text: 'A knight in sun-gilded armour lies across the stair. His hammer is still in his hand.',
    choices: [
      { label: 'Take the hammer', note: 'Gain Bludgeon. Lose 5 max HP.', run: (R, a) => { a.addCard('bludgeon'); R.maxHp -= 5; R.hp = Math.min(R.hp, R.maxHp); return 'It is heavier than it looks, and so is the guilt.' } },
      { label: 'Bury him', note: 'Gain 6 max HP.', run: (R) => { R.maxHp += 6; R.hp += 6; return 'You are stronger for having done it.' } }] },
  { title: 'Strange Mushrooms', text: 'Glowing caps sprout from a corpse. They smell like bread.',
    choices: [
      { label: 'Eat them', note: 'Heal 25. Add a Regret curse.', run: (R, a) => { a.heal(25); a.addCard('regret'); return 'Delicious. Your dreams will be strange for a while.' } },
      { label: 'Gather spores', note: 'Gain Deadly Poison+.', run: (R, a) => { a.addCard('deadly', true); return 'You fill a vial. Carefully.' } }] },
  { title: 'Toll Bridge', text: 'Two gremlins have strung a rope across the bridge. "Toll!" they shriek. "Gold or blood!"',
    choices: [
      { label: 'Pay 35 gold', note: '', ok: (R) => R.gold >= 35, run: (R) => { R.gold -= 35; return 'They count it twice and let you pass.' } },
      { label: 'Fight through', note: 'Take 10 damage, gain 40 gold.', run: (R, a) => { a.hurt(10); R.gold += 40; return 'You throw them off the bridge, and their purse with them. Mostly.' } }] },
  { title: 'The Gambler', text: 'A skeleton in a fine coat rattles dice. "Double or nothing, friend?"',
    choices: [
      { label: 'Bet 40 gold', note: '50%: win 80. 50%: lose it.', ok: (R) => R.gold >= 40, run: (R, a) => { if (a.rand.chance(0.5)) { R.gold += 40; return 'Sevens! He tips his hat.' } R.gold -= 40; return 'Snake eyes. His grin is permanent anyway.' } },
      { label: 'Bet your blood', note: 'Lose 8 HP: gain a random relic.', run: (R, a) => { a.hurt(8); return `He cuts you a fair deal: ${a.randomRelic()}.` } },
      { label: 'Walk away', note: '', run: () => '"Coward," he says, fondly.' }] },
]
