// Builds rooms the solver has actually beaten, off the main thread.
import { makeRoom, solve } from './sim.js'
onmessage = ({ data: { id, seed, budget, pool, up, boss, roster } }) => {
  let b = budget, out = null
  for (let k = 0; k < 40 && !out; k++) {
    const room = makeRoom(seed + k * 7919, b, pool, up, boss)
    const way = room.foes.length && solve(room, roster, 20, seed + k)
    if (way && !(way.selves === 1 && budget > 5.5 && k < 6)) out = { room, way }
    if (k % 5 === 4) b = Math.max(2, b - 0.7)
  }
  postMessage({ id, ...(out || { room: makeRoom(seed, 2, ['husk'], up), way: null }) })
}
