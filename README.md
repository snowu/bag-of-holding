# Carry-On Arcade

Six offline, installable games. Play: https://snowu.github.io/carry-on/

| Game | What it is | Rules (no drawing) | Tests |
|---|---|---|---|
| Lunge | 3D hex tactics on living ground; every step strikes, and your thread is a snare | `lunge/sim.js`, `story.js`, `gfx.js`, `giant.js` (the map) | `lunge-bot`, `lunge-rooms`, `lunge-ui` (taps, story, lost 3D), `lunge-look` |
| Carom | 3D billiards roguelike; balls ray-traced in the shader | `carom/sim.js`, `table.js`, `run.js` | `carom-bot`, `carom-duel` (monster wits, bosses), `carom-ui` |
| Threefold | 3D tactics beside your own past selves | `threefold/sim.js` (rules and solver), `run.js` (the climb), `gfx.js` | `threefold-rooms`, `threefold-bot`, `threefold-look`, `threefold-hurt` (lost 3D, broken frames) |
| Breakwater | 3D tactics roguelike: one simulated island kept for nine nights; the foresight is the turn | `breakwater/sim.js`, `cards.js`, `home.js` (the run), `ways.js` (the three hands), `isle.js` (lesson and toy islands) | `breakwater-bot` (whole runs), `breakwater-ui` (fingers, lesson, day, run, seas, ways, old, makers, learnt, pieces), `breakwater-makers` (the digging, damming and burning creatures), `breakwater-gestures` (is every gesture worth having?) |
| Parry | rhythm roguelike: steal phrases from each duel and play them at the next | `parry/duel.js`, `parry/run.js` | `parry-bot`, `parry-ui` |
| Red-Eye | time-loop story | `red-eye/story.js` | `redeye-bot`, `redeye-ui` |

No build step for the games. `node tools/assets.mjs` regenerates manifests, icons and `games.js` from `tools/games.mjs`. `node tools/build.mjs` writes `_site/` with a service worker that precaches everything. `node tools/smoke.mjs [id]` pokes a game at random and fails on any error. `node tools/offline.mjs` cuts the network and opens every game. The bots live in `tools/`; the `-ui` ones and the Threefold bot need a build first. CI builds and deploys to Pages on every push to main.

The first arcade (Swarmfall, Deckbound, Ember Road, and the older Lunge and Parry) is in the git history.
