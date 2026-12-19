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
  {
    id: 'deckbound', name: 'Deckbound', bg: '#16121c', color: '#ffcf7a', orientation: 'portrait',
    blurb: 'Deckbuilding roguelike. Climb a branching Spire over three acts, with relics, shops, story events and ascension levels.',
    tags: 'cards · turn-based · resumable runs',
    icon: `<rect width="100" height="100" fill="#16121c"/>
      <rect x="18" y="22" width="40" height="58" rx="6" fill="#23161a" stroke="#c8553d" stroke-width="4" transform="rotate(-12 38 51)"/>
      <rect x="42" y="20" width="40" height="58" rx="6" fill="#241e14" stroke="#d6a83d" stroke-width="4" transform="rotate(10 62 49)"/>
      <circle cx="62" cy="46" r="11" fill="#ffcf7a"/><circle cx="62" cy="46" r="17" fill="none" stroke="#ffcf7a" stroke-width="2" stroke-dasharray="3 4"/>`,
  },
  {
    id: 'parry', name: 'Parry', bg: '#1b1030', color: '#ff8a5c', orientation: 'any',
    blurb: 'Sunset samurai duels against a ladder of ten. Perfect parries, feints, unblockables and deathblows. Pure timing.',
    tags: 'action · skill · short duels',
    icon: `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1030"/><stop offset=".6" stop-color="#d9603b"/><stop offset="1" stop-color="#f2b25c"/></linearGradient></defs>
      <rect width="100" height="100" fill="url(#g)"/><circle cx="50" cy="70" r="22" fill="#ffe6aa"/><rect y="70" width="100" height="30" fill="#120a0c"/>
      <line x1="18" y1="78" x2="62" y2="30" stroke="#d8d8e0" stroke-width="4" stroke-linecap="round"/>
      <line x1="82" y1="78" x2="38" y2="30" stroke="#d8d8e0" stroke-width="4" stroke-linecap="round"/>
      <path d="M50 38 l4 8 l9 1 l-7 5 l2 9 l-8 -5 l-8 5 l2 -9 l-7 -5 l9 -1z" fill="#fff"/>`,
  },
  {
    id: 'ember-road', name: 'Ember Road', bg: '#1a1412', color: '#ffb36b', orientation: 'portrait',
    blurb: 'Story RPG. Carry the last flame across four regions. Branching roads, companions, food and lantern oil, and four endings shaped by what you did.',
    tags: 'story · choices · light RPG combat',
    icon: `<defs><radialGradient id="g" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#7a3a14"/><stop offset="1" stop-color="#1a1412"/></radialGradient></defs>
      <rect width="100" height="100" fill="url(#g)"/><path d="M10 92 Q50 60 46 40 L54 40 Q50 60 90 92z" fill="#3a2a22"/>
      <rect x="40" y="26" width="20" height="26" rx="4" fill="none" stroke="#c9a27a" stroke-width="3"/><path d="M44 26 Q50 16 56 26" fill="none" stroke="#c9a27a" stroke-width="3"/>
      <path d="M50 30 Q57 40 50 48 Q43 40 50 30z" fill="#ffc27a"/><circle cx="50" cy="42" r="14" fill="#ffa040" opacity=".25"/>`,
  },
]
