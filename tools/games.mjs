// One place that names every game: drives manifests, icons and the launcher.
// icon: SVG body drawn on a 100x100 canvas.
export const GAMES = [
  {
    id: 'lunge', name: 'Lunge', bg: '#0e0c16', color: '#3d8bff', orientation: 'portrait',
    blurb: 'Hex tactics roguelike. Every step is a spear strike. Plan three turns ahead.',
    tags: 'turn-based · tactics',
    icon: `<rect width="100" height="100" fill="#0e0c16"/>
      <polygon points="50,12 83,31 83,69 50,88 17,69 17,31" fill="#24212f" stroke="#3d8bff" stroke-width="4"/>
      <circle cx="44" cy="56" r="15" fill="#4fb3ff" stroke="#d6f0ff" stroke-width="3"/>
      <line x1="52" y1="68" x2="76" y2="24" stroke="#e8d9b0" stroke-width="6" stroke-linecap="round"/>
      <circle cx="76" cy="24" r="5" fill="#fff"/>`,
  },
]
