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
  {
    id: 'swarmfall', name: 'Swarmfall', bg: '#0d0b14', color: '#9b7bff', orientation: 'any',
    blurb: 'Horde survival. Weapons fire on their own, you dodge. Dash through attacks for a perfect slow-mo.',
    tags: 'action · 10-minute runs · meta upgrades',
    icon: `<rect width="100" height="100" fill="#0d0b14"/>
      <circle cx="20" cy="25" r="8" fill="#9b6bff"/><circle cx="80" cy="30" r="9" fill="#ff6b9b"/><circle cx="25" cy="78" r="10" fill="#6b9bff"/>
      <circle cx="78" cy="76" r="8" fill="#6bff9b"/><circle cx="50" cy="15" r="6" fill="#9b6bff"/><circle cx="88" cy="55" r="6" fill="#ffbb5c"/>
      <circle cx="50" cy="52" r="30" fill="none" stroke="#ff7ad9" stroke-width="3" opacity=".7"/>
      <circle cx="50" cy="52" r="11" fill="#f2f0ff"/><circle cx="55" cy="52" r="4" fill="#7fe0ff"/>
      <path d="M78 52 l5 -9 l5 9 l-5 9z" fill="#ffd34d"/><path d="M12 52 l5 -9 l5 9 l-5 9z" fill="#ffd34d"/>`,
  },
]
