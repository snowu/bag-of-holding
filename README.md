# Bag of Holding

Quick games, more of them than should fit. They install on a phone and work offline. Play: https://snowu.github.io/bag-of-holding/

Until 2026-12-25 this was `carry-on`. The storage keys still start with `carry-on:` on purpose, so saves made at the old address are still there: don't rename them. Adding a game: a folder, an entry in `tools/games.mjs`, a scene in `tools/tiles.mjs`, then the three asset tools below.

| Game | What it is | Rules (no drawing) | Tests |
|---|---|---|---|
| Carom | 3D billiards roguelike; balls ray-traced in the shader | `carom/sim.js`, `table.js`, `run.js` | `carom-bot`, `carom-duel` (monster wits, bosses), `carom-ui` |
| Threefold | 3D puzzles solved beside your own past selves | `threefold/sim.js` (rules and solver), `hours.js` (the 24 hand-drawn rooms), `ways.js` (their answers, written by `WRITE=1 node tools/threefold-hours.mjs`), `run.js` (daily and endless rooms), `gfx.js` | `threefold-hours`, `threefold-rooms`, `threefold-bot`, `threefold-look`, `threefold-hurt` (lost 3D, broken frames) |
| Breakwater | 3D tactics roguelike: one simulated island kept for nine nights; the foresight is the turn | `breakwater/sim.js` (the physics and the combos), `cards.js` (gestures, charms, keepsakes), `home.js` (the run), `ways.js` (the three hands), `isle.js` (lesson and toy islands), `beasts.js` (the creatures), `ink.js` (every picture in the interface), `why.js` (cause and effect in words) | `breakwater-bot` (whole runs), `breakwater-ui` (fingers, lesson, day, run, seas, ways, old, makers, learnt, combos, pieces), `breakwater-makers` (the digging and burning creatures), `breakwater-adrift` (rafts: how often they come, what brings them in), `breakwater-crest` (leaders, and nights that do not wait), `breakwater-frame` (is the whole island on screen, on a phone and a PC), `breakwater-ground` (Lightning needs water or fuel, a Quake needs a slope), `breakwater-labels` (no label on the island covers another, or hops), `breakwater-words` (does all text fit, on a phone and a PC?), `breakwater-lineup` (pictures of every creature, close up and on a phone), `breakwater-why` (does it say what caused what?), `breakwater-gestures` (is every gesture worth having?) |

**Breakwater has one idea: the island is the weapon.** You change the ground, and water, lava, forest or a drop does the rest. Anything new has to change the island in a way you can see, or ask you to. No bonuses that only touch cards, flame or oil. Things that were cut are mapped to what replaced them in `NOW` and `NOW_CHARM` (`cards.js`), and `adopt()` (`home.js`) converts saved runs.

No build step for the games. `node tools/assets.mjs` regenerates manifests, icons and `games.js` from `tools/games.mjs`; `node tools/fonts.mjs` the typefaces; `node tools/tiles.mjs [id]` its screenshots (after a build). `node tools/build.mjs` writes `_site/` with a service worker that precaches everything. `node tools/smoke.mjs [id]` pokes a game at random and fails on any error. `node tools/offline.mjs` cuts the network and opens every game. The bots live in `tools/`; the `-ui` ones and the Threefold bot need a build first. CI builds and deploys to Pages on every push to main.

Retired games: the first arcade (Swarmfall, Deckbound, Ember Road) and the dropped Lunge and Red-Eye are in the git history.
