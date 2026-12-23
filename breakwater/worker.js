import { simulate } from './sim.js'
onmessage = ({ data: { id, S, plays } }) => { const r = simulate(S, plays), buf = []; for (const f of r.out) buf.push(f.A.buffer, f.B.buffer); postMessage({ id, ...r }, buf) }
