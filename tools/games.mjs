// One place that names every game: drives manifests, icons and the launcher.
// icon: SVG body drawn on a 100x100 canvas.
export const GAMES = [
  {
    id: 'breakwater', name: 'Breakwater', bg: '#0b1a30', color: '#6fd0ff', orientation: 'portrait',
    blurb: 'One island, nine nights, a rising sea. Drown them, burn them or let the forest have them. Everything you do to the ground stays, and you see the future first.',
    tags: '3D · tactics roguelike · see the future',
    icon: `<rect width="100" height="100" fill="#0b1a30"/><circle cx="74" cy="24" r="12" fill="#fff1c9"/><path d="M41 30 L59 30 L64 70 L36 70 Z" fill="#fff3e0"/><path d="M39.6 41 L60.4 41 L61.7 51 L38.3 51 Z M37 61 L63 61 L64 70 L36 70 Z" fill="#e0523c"/><rect x="42" y="19" width="16" height="11" fill="#ffd98a"/><path d="M39 20 L50 10 L61 20 Z" fill="#22304a"/><path d="M0 66 Q14 54 28 66 T56 68 T84 66 T112 68 V100 H0 Z" fill="#2f8fc0"/><path d="M0 80 Q14 70 28 80 T56 80 T84 80 T112 80 V100 H0 Z" fill="#8fe0ff"/>`,
  },
  {
    id: 'lunge', name: 'Lunge', bg: '#0b1016', color: '#ff6b5e', orientation: 'portrait',
    blurb: 'A needle inside a sleeping giant. Every step strikes, high ground hits harder, and your thread is a snare.',
    tags: '3D hex tactics · living rooms · hold to see the future',
    icon: `<rect width="100" height="100" fill="#0b1016"/><polygon points="50,12 83,31 83,69 50,88 17,69 17,31" fill="#16222c" stroke="#ff6b5e" stroke-width="5"/><path d="M28 68 L70 30 L64 44 M70 30 L56 33" fill="none" stroke="#fff3dc" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="33" cy="63" r="9" fill="#ff6b5e"/>`,
  },
  {
    id: 'carom', name: 'Carom', bg: '#0b0807', color: '#ffd76a', orientation: 'portrait',
    blurb: 'You are the cue ball. Real spin, tables with hills, and fire, ice and lightning that pass by touch. Turn the monsters on each other.',
    tags: '3D · billiards roguelike · real physics',
    icon: `<rect width="100" height="100" fill="#14544c"/><circle cx="82" cy="18" r="17" fill="#050304"/><path d="M8 92 L34 66" stroke="#e4b878" stroke-width="7" stroke-linecap="round"/><circle cx="42" cy="58" r="17" fill="#f5efdf"/><circle cx="39" cy="54" r="3.5" fill="#17121c"/><circle cx="50" cy="51" r="3.5" fill="#17121c"/><circle cx="68" cy="34" r="13" fill="#e2574c"/><path d="M60 28 l6 3 M76 26 l-5 4" stroke="#4a1210" stroke-width="3" stroke-linecap="round"/><circle cx="65" cy="35" r="2.6" fill="#fff"/><circle cx="73" cy="34" r="2.6" fill="#fff"/>`,
  },
  {
    id: 'threefold', name: 'Threefold', bg: '#10121f', color: '#7fe3d0', orientation: 'portrait',
    blurb: 'Three of you, one minute, on top of a clocktower. Hold a gate for yourself, boost yourself up a ledge, and keep every minute you win as a sculpture.',
    tags: '3D · time-loop tactics · every room solvable',
    icon: `<rect width="100" height="100" fill="#10121f"/><g stroke-width="5" fill="none"><path d="M50 14 L78 66 L22 66z" stroke="#7fe3d0"/><path d="M50 26 L82 82 L18 82z" stroke="#ffb86b" opacity=".75"/><path d="M50 40 L74 82 L26 82z" stroke="#ff7ea8" opacity=".9"/></g><circle cx="50" cy="60" r="7" fill="#fff"/>`,
  },
  {
    id: 'parry', name: 'Parry', bg: '#160d1f', color: '#ff8a5c', orientation: 'portrait',
    blurb: 'Every duel is a song. Parry theirs, steal the best of it, and play it back at the next one. One night, three acts, three endings.',
    tags: 'rhythm roguelike · headphones welcome',
    icon: `<rect width="100" height="100" fill="#160d1f"/><circle cx="50" cy="50" r="33" fill="none" stroke="#ff8a5c" stroke-width="6"/><circle cx="50" cy="17" r="8" fill="#ffe6b0"/><circle cx="83" cy="50" r="8" fill="#6fd3ff"/><circle cx="27" cy="74" r="8" fill="#ffe6b0"/><path d="M34 66 L66 34 M34 34 L66 66" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`,
  },
  {
    id: 'red-eye', name: 'Red-Eye', bg: '#0c1424', color: '#ff9fb0', orientation: 'portrait',
    blurb: 'A story for one seat. The night flight never lands, and everyone aboard has forgotten why. You remember.',
    tags: 'story · mystery · several endings',
    icon: `<rect width="100" height="100" fill="#0c1424"/><rect x="24" y="14" width="52" height="72" rx="26" fill="#1c2c4c" stroke="#e8dfd0" stroke-width="6"/><circle cx="56" cy="40" r="11" fill="#ffe9b8"/><circle cx="61" cy="36" r="9" fill="#1c2c4c"/><path d="M27 66 Q50 54 73 66" stroke="#ff9fb0" stroke-width="4" fill="none"/>`,
  },
]
