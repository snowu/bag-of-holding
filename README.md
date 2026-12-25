# Quick games

Four light games that install on a phone and work offline. The repo, the address and the storage keys keep their old name, `carry-on`, so installed copies and saves carry on working. Play: https://snowu.github.io/carry-on/

| Game | What it is | Rules (no drawing) | Tests |
|---|---|---|---|
| Carom | 3D billiards roguelike; balls ray-traced in the shader | `carom/sim.js`, `table.js`, `run.js` | `carom-bot`, `carom-duel` (monster wits, bosses), `carom-ui` |
| Threefold | 3D puzzles solved beside your own past selves | `threefold/sim.js` (rules and solver), `hours.js` (the 24 hand-drawn rooms), `ways.js` (their answers, written by `WRITE=1 node tools/threefold-hours.mjs`), `run.js` (daily and endless rooms), `gfx.js` | `threefold-hours`, `threefold-rooms`, `threefold-bot`, `threefold-look`, `threefold-hurt` (lost 3D, broken frames) |
| Breakwater | 3D tactics roguelike: one simulated island kept for nine nights; the foresight is the turn | `breakwater/sim.js` (the physics and the combos), `cards.js` (gestures, charms, keepsakes), `home.js` (the run), `ways.js` (the three hands), `isle.js` (lesson and toy islands) | `breakwater-bot` (whole runs), `breakwater-ui` (fingers, lesson, day, run, seas, ways, old, makers, learnt, combos, pieces), `breakwater-makers` (the digging, damming and burning creatures), `breakwater-gestures` (is every gesture worth having?) |
| Parry | rhythm roguelike: notes left in the gaps become a loop that fights for you | `parry/duel.js`, `parry/run.js` (the night) | `parry-bot` (mashers lose, timing, balance), `parry-ui` (lesson by touch, night, looks) |

No build step for the games. `node tools/assets.mjs` regenerates manifests, icons and `games.js` from `tools/games.mjs`; `node tools/fonts.mjs` the launcher's typefaces (after renaming a game); `node tools/tiles.mjs [id]` its screenshots (after a build). `node tools/build.mjs` writes `_site/` with a service worker that precaches everything. `node tools/smoke.mjs [id]` pokes a game at random and fails on any error. `node tools/offline.mjs` cuts the network and opens every game. The bots live in `tools/`; the `-ui` ones and the Threefold bot need a build first. CI builds and deploys to Pages on every push to main.

Retired games: the first arcade (Swarmfall, Deckbound, Ember Road) and the dropped Lunge and Red-Eye are in the git history.
