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
    blurb: 'Build a beat out of the gaps between their blows. It keeps playing, it keeps cutting, and they will try to break it. Nine duels a night.',
    tags: 'rhythm roguelike · you write the song',
    icon: `<rect width="100" height="100" fill="#160d1f"/><circle cx="50" cy="50" r="33" fill="none" stroke="#ff8a5c" stroke-width="6"/><circle cx="50" cy="17" r="8" fill="#ffe6b0"/><circle cx="83" cy="50" r="8" fill="#6fd3ff"/><circle cx="27" cy="74" r="8" fill="#ffe6b0"/><path d="M34 66 L66 34 M34 34 L66 66" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`,
  },
]
