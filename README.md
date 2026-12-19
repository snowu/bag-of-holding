# Carry-On Arcade

Offline, installable roguelikes. Play: https://snowu.github.io/carry-on/

No build step for the games. `node tools/assets.mjs` regenerates manifests, icons and `games.js` from `tools/games.mjs`; `node tools/build.mjs` writes `_site/` with a service worker that precaches everything; `node tools/smoke.mjs` plays each game with random taps and fails on any error; `node tools/parry-bot.mjs` checks Parry's timing bands, that mashing loses, and that clean play beats every opponent. CI runs the build and deploys to Pages on every push to main.
