// Three hands to play with. Each has a law that changes how the island behaves, a touch
// that is free once a turn, a building, some groundwork, and gestures nobody else learns.
export const WAYS = {
  tide: { name: 'The Tidehand', icon: '🌊', color: '#6fd0ff', touch: ['swell', 'drawback'], build: 'wheel', work: 'well', great: 'tsunami', deck: ['spate', 'spate', 'frost', 'spark', 'spring', 'current', 'ridge', 'cloudburst'], own: ['spring', 'spate', 'current', 'cloudburst'],
    text: 'Once a turn, move the whole sea up or down.', law: 'Drown them on your own beaches. Your roofs are on stilts. But moving water eats the island.', vows: [['springtide', 'riptide'], ['millrace', 'lastbreath']] },
  cinder: { name: 'The Cinderhand', icon: '🌋', color: '#ff9a4d', touch: ['beckon'], build: 'kiln', work: 'levee', great: 'skyfall', deck: ['flare', 'flare', 'vent', 'pillar', 'gale', 'spark', 'spring', 'fissure'], own: ['vent', 'pillar', 'fissure', 'flare'],
    text: 'Once a turn, call the mountain’s lava to a place.', law: 'They walk straight into it, and what cools is new land. Buildings on rock never burn. The rest do.', vows: [['mouths', 'steam'], ['newland', 'stonework']] },
  green: { name: 'The Greenhand', icon: '🌳', color: '#8fe07a', touch: ['sow'], build: 'hive', work: 'plant', great: 'wild', deck: ['bramble', 'bramble', 'bloom', 'wake', 'spring', 'gale', 'frost', 'quake'], own: ['bramble', 'bloom', 'wake', 'spring'],
    text: 'Once a turn, spread the forest from where it already grows.', law: 'Dark, thick green grabs what walks in, for 1 damage, and tears. Around a roof or the light it takes one blow for them, and tears. It grows back thin: only what you tend is thick enough. It also burns.', vows: [['thorns', 'sprout'], ['oldgrowth', 'orchard']] },
}
export const COMMON = ['ridge', 'trench', 'gale', 'spark', 'frost', 'lift', 'quake']
export const VOWS = {
  springtide: { name: 'Spring Tide', icon: '🌕', text: 'Your touch moves the sea much further.' },
  riptide: { name: 'Riptide', icon: '🪝', text: 'Whatever is swept off its feet takes 1 damage, once a turn.' },
  millrace: { name: 'Millrace', icon: '🎡', text: 'Every wheel that turned on the last turn of the night earns 3 oil and mends itself.' },
  lastbreath: { name: 'Last Breath', icon: '🫧', text: 'When something drowns, you have 1 more flame next turn.' },
  mouths: { name: 'Open Mouths', icon: '👄', text: 'Your vents never close. Two at most.' },
  steam: { name: 'Scald', icon: '♨️', text: 'Where lava meets water, the steam burns everything close by.' },
  newland: { name: 'New Land', icon: '🗺️', text: 'Every dawn, 1 oil for each patch of new rock above the sea, up to 10.' },
  stonework: { name: 'Stonework', icon: '🧱', text: 'All your roofs have 1 more hit, and nothing you own catches fire.' },
  thorns: { name: 'Thorns', icon: '🌹', text: 'The green does 2 damage, and holds twice as long.' },
  sprout: { name: 'Good Soil', icon: '🌱', text: 'Whatever dies on dry land becomes a grove.' },
  oldgrowth: { name: 'Old Growth', icon: '🌲', text: 'Fire creeps through your forest instead of racing.' },
  orchard: { name: 'Orchard', icon: '🍎', text: 'Every roof with green around it earns 2 more oil, and mends by 1 at dawn.' },
}
