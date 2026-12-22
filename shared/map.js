// A branching route map, drawn as SVG. A map is a list of layers; each layer is
// a list of {type, x, next:[index in the following layer]}.
export function makeMap(rnd, layers, pickType) {
  const map = []
  for (let l = 0; l < layers; l++) {
    const n = l === layers - 1 ? 1 : 2 + (rnd() < 0.55 ? 1 : 0)
    const row = []
    for (let i = 0; i < n; i++) row.push({ type: pickType(l, layers, i), x: (i + 0.5) / n + (n > 1 ? (rnd() - 0.5) * 0.12 : 0), next: [] })
    map.push(row)
  }
  for (let l = 0; l < layers - 1; l++) {
    const a = map[l], b = map[l + 1]
    a.forEach((p) => { let best = 0; b.forEach((q, j) => { if (Math.abs(q.x - p.x) < Math.abs(b[best].x - p.x)) best = j }); p.next.push(best) })
    b.forEach((q, j) => { if (!a.some((p) => p.next.includes(j))) { let best = 0; a.forEach((p, i) => { if (Math.abs(q.x - p.x) < Math.abs(a[best].x - q.x)) best = i }); a[best].next.push(j) } })
    a.forEach((p) => { if (p.next.length < 2 && b.length > 1 && rnd() < 0.5) { const j = p.next[0] + (rnd() < 0.5 ? 1 : -1); if (b[j] && !p.next.includes(j)) p.next.push(j) } })
  }
  return map
}
// at: {layer, i} of the node just finished (layer -1 before the first).
export function renderMap(host, map, at, kinds, onPick, path = []) {
  const W = 320, rowH = 74, H = map.length * rowH + 10
  const pos = (l, i) => [map[l][i].x * W, H - 38 - l * rowH]
  const open = (l, i) => l === at.layer + 1 && (at.layer < 0 || map[at.layer][at.i].next.includes(i))
  const walked = (l, i) => path[l] === i
  let s = `<svg viewBox="0 0 ${W} ${H}" class="routemap">`
  map.forEach((row, l) => row.forEach((n, i) => n.next.forEach((j) => {
    const [x1, y1] = pos(l, i), [x2, y2] = pos(l + 1, j)
    const on = walked(l, i) && (walked(l + 1, j) || (l === at.layer && i === at.i))
    s += `<path d="M${x1} ${y1} C${x1} ${y1 - 34} ${x2} ${y2 + 34} ${x2} ${y2}" class="edge${on ? ' on' : ''}"/>`
  })))
  map.forEach((row, l) => row.forEach((n, i) => {
    const [x, y] = pos(l, i), k = kinds[n.type]
    s += `<g class="node${open(l, i) ? ' open' : ''}${walked(l, i) ? ' done' : ''}" data-l="${l}" data-i="${i}" transform="translate(${x} ${y})"><circle r="21" style="--k:${k.color}"/><text y="7" text-anchor="middle">${k.icon}</text><text y="34" text-anchor="middle" class="lbl">${k.name}</text></g>`
  }))
  host.innerHTML = s + '</svg>'
  host.querySelectorAll('.node.open').forEach((g) => { g.onclick = () => onPick(+g.dataset.l, +g.dataset.i) })
}
