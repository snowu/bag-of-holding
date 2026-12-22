// Builds rooms the solver has actually beaten, off the main thread.
import { build, pack } from './sim.js'
onmessage = ({ data: { id, spec } }) => { const { room, way } = build(spec); postMessage({ id, room: pack(room), way }) }
