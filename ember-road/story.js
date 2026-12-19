// Ember Road: content. Events read and write G (the run) through api `a`.
// choice: { label, req?(G), tag?, run(G, a) → string | { text, fight, after } }

export const CLASSES = {
  knight: { name: 'Knight', icon: '🛡️', hp: 42, atk: 6, def: 2, skill: { name: 'Cleave', cd: 2, text: 'Hit every enemy.' }, note: 'Tough. Cleave hits every enemy. Guarding draws all attacks.' },
  witch: { name: 'Witch', icon: '🔥', hp: 30, atk: 5, def: 0, skill: { name: 'Fireball', cd: 3, text: '10 damage to every enemy.' }, note: 'Fragile. Fireball scorches whole packs. Reads old runes.' },
  thief: { name: 'Thief', icon: '🗡️', hp: 34, atk: 6, def: 1, skill: { name: 'Backstab', cd: 2, text: 'Triple damage to one enemy.' }, note: 'Backstab deletes one foe. +30% gold, and picks locks.' },
}

export const COMPANIONS = {
  bram: { name: 'Bram', icon: '🐕', hp: 18, atk: 4, role: 'Bites. Sniffs out food at camp.' },
  ilse: { name: 'Sister Ilse', icon: '🕯️', hp: 22, atk: 3, role: 'Heals whoever is hurt worst.' },
  corvo: { name: 'Corvo', icon: '🏹', hp: 20, atk: 5, role: 'Shoots twice at the weakest foe.' },
  mott: { name: 'Mott', icon: '🔧', hp: 20, atk: 3, role: 'Throws sparking gadgets at everyone. Halves oil use.' },
}

export const FOES = {
  bandit: { name: 'Bandit', icon: '🥷', hp: 14, atk: 5, def: 0 },
  archer: { name: 'Bandit Archer', icon: '🏹', hp: 10, atk: 6, def: 0 },
  wolf: { name: 'Ash Wolf', icon: '🐺', hp: 11, atk: 4, def: 0, fast: true },
  hollis: { name: 'Red Hollis', icon: '🤠', hp: 60, atk: 7, def: 1, heavy: true, boss: true },
  spider: { name: 'Bog Spider', icon: '🕷️', hp: 12, atk: 5, def: 0, fast: true },
  hag: { name: 'Mire Hag', icon: '🧌', hp: 20, atk: 6, def: 1, healer: true },
  drowned: { name: 'The Drowned', icon: '🧟', hp: 22, atk: 6, def: 1 },
  mother: { name: 'The Mire Mother', icon: '🐸', hp: 90, atk: 8, def: 1, heavy: true, healer: true, boss: true },
  gear: { name: 'Clockwork Guard', icon: '🤖', hp: 26, atk: 7, def: 3, heavy: true },
  crow: { name: 'Iron Crow', icon: '🐦‍⬛', hp: 10, atk: 6, def: 1, fast: true },
  sentinel: { name: 'The Last Sentinel', icon: '🗿', hp: 120, atk: 10, def: 3, heavy: true, boss: true },
  ghoul: { name: 'Ghoul', icon: '👹', hp: 24, atk: 8, def: 1, fast: true },
  shade: { name: 'Lampless Shade', icon: '👤', hp: 30, atk: 9, def: 2, healer: true },
  herald: { name: 'The Hollow Herald', icon: '🎺', hp: 160, atk: 11, def: 2, heavy: true, healer: true, boss: true },
}

export const CHAPTERS = [
  { name: 'The Ashen Fields', intro: 'Grey snow that is not snow. You tuck the lantern under your coat and step onto the old king\'s road. Four hundred miles to the Last City, where they are waiting for what you carry: the last true flame in the world.', foes: [['bandit', 'bandit'], ['wolf', 'wolf', 'wolf'], ['bandit', 'archer'], ['wolf', 'bandit']], boss: ['hollis', 'bandit'], bg: '#3a3330' },
  { name: 'The Drowned Wood', intro: 'The road sinks into black water and the trees close overhead. Your lantern is the only colour for miles. Things in the water have noticed.', foes: [['spider', 'spider'], ['hag', 'drowned'], ['drowned', 'spider'], ['spider', 'spider', 'spider']], boss: ['mother', 'spider'], bg: '#1d2b24' },
  { name: 'The Iron Pass', intro: 'Snow, real snow, and the ruins of a machine kingdom built to keep travellers out. Some of its guardians never got the order to stop.', foes: [['gear'], ['crow', 'crow', 'crow'], ['gear', 'crow'], ['crow', 'gear']], boss: ['sentinel'], bg: '#252a36' },
  { name: 'The Last City', intro: 'Below the pass, a city of a million dark windows. The walls still stand. Something hollow walks the streets outside them, and it is coming toward your light.', foes: [['ghoul', 'ghoul'], ['shade', 'ghoul'], ['ghoul', 'ghoul', 'ghoul'], ['shade', 'shade']], boss: ['herald', 'shade'], bg: '#2a1d2e' },
]

// Destination hints shown on the road, by node type.
export const HINTS = {
  fight: ['Tracks in the ash. Fresh.', 'Voices ahead, arguing.', 'A shortcut through a ravine.', 'Smoke above the trees.', 'Something howling, far off.'],
  event: ['A ruined chapel.', 'A light in a window.', 'A cart on its side.', 'A crossroads with a shrine.', 'A sound like singing.', 'An old well.'],
  camp: ['A sheltered hollow.', 'A dry cave.', 'A burnt-out inn with one good wall.'],
  town: ['A walled village with its gate open.'],
}

export const EVENTS = [
  { id: 'dog', title: 'The Dog in the Cart', ch: [0, 1], once: true, req: (G) => !G.party.bram && Object.keys(G.party).length < 2,
    text: 'An overturned cart. Under it, a big grey dog guarding a body that has been dead for days. It growls, then sees your lantern and goes quiet.',
    choices: [
      { label: 'Share your food (−2 food)', req: (G) => G.food >= 2, run: (G, a) => { G.food -= 2; a.join('bram'); return 'He eats like he has not eaten in a week. When you leave, he follows. You call him Bram.' } },
      { label: 'Search the cart', run: (G, a) => { G.gold += 12; G.oil += 1; return 'Twelve gold and a flask of oil. The dog watches you the whole time.' } },
      { label: 'Leave him be', run: () => 'You walk on. Behind you, a single bark, and then nothing.' }] },
  { id: 'sister', title: 'The Candle Chapel', ch: [0, 2], once: true, req: (G) => !G.party.ilse && Object.keys(G.party).length < 2,
    text: 'A chapel with every candle lit and no one praying. A woman in grey sits by the altar, pouring the last of her oil into a lamp that will not stay lit. "That flame," she says, looking at your coat. "It\'s real, isn\'t it?"',
    choices: [
      { label: 'Light her lamp from the Ember', run: (G, a) => { a.join('ilse'); G.flags.kind++; return 'Her lamp catches and burns gold. She cries a little, then picks up her bag. "I am Ilse. I am coming with you. Do not argue."' } },
      { label: 'Trade: oil for prayers (+2 oil, heal 10)', run: (G, a) => { G.oil += 2; a.healAll(10); return 'She gives you her oil and a blessing, and wishes you well.' } }] },
  { id: 'archer', title: 'The Hanged Man\'s Tree', ch: [0, 2], once: true, req: (G) => !G.party.corvo && Object.keys(G.party).length < 2,
    text: 'A man dangles by his ankles from a tree, a broken bow beneath him. "Bandits," he says, upside down and very calm. "Cut me down and I\'ll put an arrow in every one of them for you."',
    choices: [
      { label: 'Cut him down', run: (G, a) => { a.join('corvo'); return 'He lands on his head, swears, restrings his bow with your spare twine, and falls in beside you. "Corvo. Pleasure."' } },
      { label: 'Take his boots and go', run: (G) => { G.gold += 8; G.flags.cruel++; return 'Good boots. They sell for eight gold. You try not to think about him.' } }] },
  { id: 'tinker', title: 'The Talking Machine', ch: [1, 3], once: true, req: (G) => !G.party.mott && Object.keys(G.party).length < 2,
    text: 'A pile of gears with a small, soot-black person inside it, wrenching furiously. "Lantern! You! Hold that over here!" They fix something with a clank. "Excellent. I\'m Mott. Where are we going?"',
    choices: [
      { label: '"We?" (let Mott join)', run: (G, a) => { a.join('mott'); return '"We," says Mott firmly, already walking.' } },
      { label: 'Ask for supplies instead', run: (G) => { G.oil += 3; return 'Mott sighs and hands over three cans of machine oil. "It burns, mostly."' } }] },
  { id: 'well', title: 'The Wishing Well', ch: [0, 3],
    text: 'A well, deep enough that you cannot hear the bottom. Coins glitter on the rim, left by people who wanted things.',
    choices: [
      { label: 'Throw in 10 gold and wish', req: (G) => G.gold >= 10, run: (G, a) => { G.gold -= 10; if (a.chance(0.6)) { a.healAll(99); return 'Warmth rises out of the dark. Every wound you have closes.' } return 'Nothing happens. Wells are like that.' } },
      { label: 'Take the coins', run: (G, a) => { G.gold += 15; G.flags.cruel++; if (a.chance(0.4)) { a.hurt(6); return 'Fifteen gold. Something below hisses, and the well-rope lashes your arm.' } return 'Fifteen gold. Nobody stops you.' } },
      { label: 'Draw water and rest', run: (G, a) => { a.healAll(6); return 'Cold, clean water. You feel human again.' } }] },
  { id: 'refugees', title: 'Refugees', ch: [0, 3],
    text: (G) => `A family huddles in a ditch: two adults, three children, no fire. They stare at the glow under your coat like it is food. You have ${G.food} food.`,
    choices: [
      { label: 'Give them 3 food', req: (G) => G.food >= 3, run: (G, a) => { G.food -= 3; G.flags.kind++; a.xp(8); return 'The youngest presses a carved wooden bird into your hand. You keep it.' } },
      { label: 'Warm them at the Ember (−1 oil)', req: (G) => G.oil >= 1, run: (G) => { G.oil -= 1; G.flags.kind++; return 'An hour by the lantern. The children fall asleep. You go before they wake.' } },
      { label: 'Keep walking', run: () => 'You do not look back. The road is long, and your food is your own.' }] },
  { id: 'hollis_spy', title: 'A Wanted Poster', ch: [0, 0], once: true,
    text: 'Nailed to a dead tree: RED HOLLIS. WANTED. 200 CROWNS. Below, someone has scrawled: "he is not as bad as they say". Below that: "yes he is".',
    choices: [
      { label: 'Take the poster', run: (G) => { G.flags.poster = 1; return 'You fold it into your pack. Know your enemy.' } },
      { label: 'Leave it', run: () => 'Not your problem. Probably.' }] },
  { id: 'runes', title: 'The Rune Stone', ch: [0, 3],
    text: 'A standing stone carved with spirals that seem to move when you are not looking at them directly.',
    choices: [
      { label: '[Witch] Read the runes', req: (G) => G.cls === 'witch', run: (G, a) => { G.atk += 2; return 'Old fire-words. You feel them settle into your fingers. +2 attack.' } },
      { label: 'Touch the stone', run: (G, a) => { if (a.chance(0.5)) { G.maxHp += 5; G.hp += 5; return 'A jolt. Then a warmth that stays. +5 max HP.' } a.hurt(8); return 'It bites like frost. You lose 8 HP and learn nothing.' } },
      { label: 'Walk around it', run: () => 'Some things are better left unread.' }] },
  { id: 'chest', title: 'The Locked Chest', ch: [0, 3],
    text: 'A soldier\'s footlocker, half-buried, with a heavy lock rusted shut.',
    choices: [
      { label: '[Thief] Pick the lock', req: (G) => G.cls === 'thief', run: (G, a) => { G.gold += 30; G.potions++; return 'Click. Thirty gold and a healing draught.' } },
      { label: '[Mott] Let Mott at it', req: (G) => G.party.mott, run: (G) => { G.gold += 25; G.bombs++; return 'Mott takes it apart in a minute and keeps the hinges. Twenty-five gold and a bomb.' } },
      { label: 'Smash it open', run: (G, a) => { if (a.chance(0.5)) { G.gold += 20; return 'Twenty gold, and a sore shoulder.' } a.hurt(5); return 'The lid snaps back on your fingers. Empty anyway.' } }] },
  { id: 'ambush_talk', title: 'Toll Road', ch: [0, 1],
    text: 'Three bandits block a narrow bridge. "Toll\'s twenty gold, or the lantern. Your choice, friend."',
    choices: [
      { label: 'Pay 20 gold', req: (G) => G.gold >= 20, run: (G) => { G.gold -= 20; return 'They take the money and step aside. One tips his hat.' } },
      { label: 'Mention Red Hollis', req: (G) => G.flags.poster, run: (G) => { G.flags.hollisRespect = 1; return '"You know the boss?" They look at each other and let you pass. Word will get around.' } },
      { label: 'Draw steel', run: () => ({ text: 'They draw too.', fight: ['bandit', 'bandit', 'archer'] }) }] },
  { id: 'storm', title: 'The Ash Storm', ch: [0, 2],
    text: 'The sky goes black and the wind fills with grit. You need shelter or light, fast.',
    choices: [
      { label: 'Burn oil to see the way (−2 oil)', req: (G) => G.oil >= 2, run: (G) => { G.oil -= 2; return 'The lantern blazes and you find a gully to wait it out in.' } },
      { label: 'Push through blind', run: (G, a) => { a.hurtAll(6); G.food = Math.max(0, G.food - 1); return 'You stagger through. Everyone is scraped raw, and a food sack is gone.' } },
      { label: '[Bram] Follow the dog', req: (G) => G.party.bram, run: () => 'Bram leads you straight to a badger sett, abandoned and dry. Good dog.' }] },
  { id: 'merchant', title: 'The Peddler', ch: [0, 3],
    text: 'A peddler with a mule and too many pots. "Everything must go! The world is ending!"',
    choices: [
      { label: 'Buy 3 food (15 gold)', req: (G) => G.gold >= 15, run: (G) => { G.gold -= 15; G.food += 3; return 'Hard bread and harder cheese. Food.' } },
      { label: 'Buy 2 oil (15 gold)', req: (G) => G.gold >= 15, run: (G) => { G.gold -= 15; G.oil += 2; return 'Two flasks, sloshing.' } },
      { label: 'Buy a potion (20 gold)', req: (G) => G.gold >= 20, run: (G) => { G.gold -= 20; G.potions++; return 'It glows faintly. Probably fine.' } },
      { label: 'Wave goodbye', run: () => '"Your loss!" he calls. It is, a bit.' }] },
  { id: 'drowned_bell', title: 'The Sunken Bell', ch: [1, 1],
    text: 'A church tower rises from the black water. Its bell, half-submerged, rings by itself, slowly.',
    choices: [
      { label: 'Swim out and silence it', run: (G, a) => { a.hurt(6); G.flags.bell = 1; a.xp(10); return 'You wrap it in your cloak. The ringing stops. Something under the water exhales, and lets you go.' } },
      { label: 'Ring it back', run: () => ({ text: 'You strike the bell with a stone. The water boils with hands.', fight: ['drowned', 'drowned'] }) },
      { label: 'Go around', run: (G) => { G.oil -= 1; return 'A long way round. It costs you lantern oil.' } }] },
  { id: 'hag_bargain', title: 'The Hag\'s Kettle', ch: [1, 1],
    text: 'An old woman stirs a kettle on a raft. "Pretty light, pretty light. Give old Gammer a little sip of it and I\'ll tell you a secret of the Mire Mother."',
    choices: [
      { label: 'Give her a spark (−2 oil)', req: (G) => G.oil >= 2, run: (G) => { G.oil -= 2; G.flags.motherSecret = 1; return '"She cannot heal if you burn her eggs," she cackles. "Strike hard and fast." You will remember.' } },
      { label: 'Refuse', run: () => ({ text: '"Then I\'ll take it!" Gammer\'s face splits open.', fight: ['hag', 'spider'] }) }] },
  { id: 'frozen_knight', title: 'The Frozen Knight', ch: [2, 2],
    text: 'A knight frozen mid-stride in the ice, sword raised toward the pass. Their eyes follow your lantern.',
    choices: [
      { label: 'Thaw them with the Ember (−3 oil)', req: (G) => G.oil >= 3, run: (G, a) => { G.oil -= 3; G.flags.knightFreed = 1; G.potions += 2; return '"Thank you," they whisper, and give you two draughts from their belt before walking back down the mountain. "Tell the Sentinel that Dame Orra sends her regards."' } },
      { label: 'Take the sword', run: (G) => { G.atk += 2; G.flags.cruel++; return 'It snaps free of their frozen hand. It is a very good sword. +2 attack.' } }] },
  { id: 'automaton', title: 'The Little Automaton', ch: [2, 2],
    text: 'A clockwork child sits by the road, winding down. "Is it morning yet?" it asks. "I am supposed to wait until morning."',
    choices: [
      { label: '[Mott] Fix it', req: (G) => G.party.mott, run: (G, a) => { G.flags.automaton = 1; a.xp(10); return 'Mott winds it, oils it, and tightens its heart-spring. It follows you, ticking happily, and you notice the iron crows give you a wider berth.' } },
      { label: 'Tell it morning is coming', run: (G) => { G.flags.kind++; return '"Oh good," it says, and closes its eyes, and stops.' } },
      { label: 'Salvage it', run: (G) => { G.gold += 20; G.bombs++; return 'Twenty gold of parts and a spring-bomb. It does not resist.' } }] },
  { id: 'ghost_mother', title: 'The Woman at the Gate', ch: [3, 3],
    text: 'A woman stands outside the city wall holding a lamp with no flame. "My son went out to find a light," she says. "Did you see him on the road? He had a carved bird for luck."',
    choices: [
      { label: 'Give her the carved bird', req: (G) => G.flags.kind >= 2, run: (G, a) => { G.flags.peace = 1; a.healAll(99); return 'She holds it to her chest, and fades like breath on glass. The air feels lighter. Every wound closes.' } },
      { label: '"I\'m sorry. No."', run: (G) => 'She nods, as if she has heard it many times, and keeps waiting.' }] },
  { id: 'shrine', title: 'Roadside Shrine', ch: [0, 3],
    text: 'A little shrine to a saint of travellers. There is room on the offering plate.',
    choices: [
      { label: 'Offer 1 food', req: (G) => G.food >= 1, run: (G, a) => { G.food--; a.healAll(8); return 'A small blessing. Everyone feels steadier.' } },
      { label: 'Offer 10 gold', req: (G) => G.gold >= 10, run: (G, a) => { G.gold -= 10; G.def += 1; return 'You feel watched over. +1 defense.' } },
      { label: 'Pray and pass on', run: () => 'You say the old words. They help a little.' }] },
  { id: 'deserters', title: 'Deserters', ch: [1, 3],
    text: 'Two soldiers in the colours of the Last City sit by a fire. "Turn back," says one. "There\'s nothing there worth dying for."',
    choices: [
      { label: 'Show them the Ember', run: (G) => { G.flags.soldiers = 1; G.food += 2; return 'They stare. Then they stand, kick out their fire, and give you their rations. "We\'ll go back and tell them you are coming."' } },
      { label: 'Ask about the road', run: (G) => { G.flags.scouted = 1; return 'They tell you the safest paths. Your next fights will be easier to spot coming.' } }] },
]
