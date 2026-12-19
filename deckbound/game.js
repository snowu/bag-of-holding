import { $, rng, store, sfx, buzz, offline, installButton } from '../shared/core.js'
import { CARDS, RELICS, ENEMIES, ENCOUNTERS, ACTS, EVENTS } from './cards.js'

offline('../')
installButton($('#install'))
const save = store('deckbound')
const app = $('#app')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])
let uidN = 1
const uid = () => uidN++

let R = null // run
let C = null // combat
let rand = rng()

// ---------- run ----------
function newRun(asc = 0) {
  const seed = (Math.random() * 2 ** 31) | 0
  R = { seed, asc, hp: 75 - asc * 2, maxHp: 75 - asc * 2, gold: 99, act: 0, floor: 0, deck: [], relics: [], map: null, pos: null, removeCost: 75, attacks: 0, node: null, kills: 0, seen: [] }
  for (const id of ['strike', 'strike', 'strike', 'strike', 'strike', 'defend', 'defend', 'defend', 'defend', 'bash']) R.deck.push({ id, up: false, uid: uid() })
  R.relics.push('blood')
  R.map = makeMap()
  persist()
  story(ACTS[0].name, ACTS[0].intro, () => showMap())
}
function persist() { if (R) save.set('run', R) }
function reseed(extra = 0) { rand = rng(R.seed + R.floor * 7919 + R.act * 104729 + extra) }
const has = (id) => R.relics.includes(id)

// ---------- map ----------
const ROWS = 15, COLS = 7
function makeMap() {
  const r = rng(R ? R.seed + R.act * 31 : 1)
  const nodes = {}, edges = new Set()
  const k = (row, col) => row + ':' + col
  const starts = []
  for (let p = 0; p < 6; p++) {
    let col = p < 2 ? (p === 0 ? r.int(0, 2) : r.int(4, 6)) : r.int(0, COLS - 1)
    starts.push(col)
    for (let row = 0; row < ROWS; row++) {
      nodes[k(row, col)] = nodes[k(row, col)] || { row, col, type: null, jx: r.float(-10, 10), jy: r.float(-8, 8) }
      if (row < ROWS - 1) {
        const nc = Math.max(0, Math.min(COLS - 1, col + r.int(-1, 1)))
        edges.add(k(row, col) + '>' + k(row + 1, nc))
        col = nc
      }
    }
  }
  for (const n of Object.values(nodes)) {
    if (n.row === 0) n.type = 'fight'
    else if (n.row === 8) n.type = 'treasure'
    else if (n.row === ROWS - 1) n.type = 'rest'
    else {
      const opts = [{ t: 'fight', w: 46 }, { t: 'event', w: 24 }, { t: 'shop', w: n.row > 2 ? 6 : 0 }, { t: 'elite', w: n.row >= 5 ? 10 : 0 }, { t: 'rest', w: n.row >= 5 && n.row !== ROWS - 2 ? 12 : 0 }]
      n.type = r.weighted(opts.map((o) => ({ ...o }))).t
    }
  }
  return { nodes, edges: [...edges] }
}
const ICON = { fight: '⚔️', elite: '😈', rest: '🔥', shop: '💰', event: '❓', treasure: '🎁', boss: '👑' }
function reachable() {
  const M = R.map
  if (!R.pos) return Object.values(M.nodes).filter((n) => n.row === 0)
  if (R.pos.row === ROWS - 1) return [{ boss: true }]
  const from = R.pos.row + ':' + R.pos.col
  return M.edges.filter((e) => e.startsWith(from + '>')).map((e) => M.nodes[e.split('>')[1]])
}

function header() {
  return `<div class="hud"><span>❤️ <b>${R.hp}/${R.maxHp}</b></span><span>💰 <b>${R.gold}</b></span><span class="tap" data-act="deck">🂠 <b>${R.deck.length}</b></span><span>Act ${R.act + 1} · Floor ${R.floor}</span></div>
  <div class="relics">${R.relics.map((id) => `<span class="relic" data-relic="${id}">${RELICS[id].icon}</span>`).join('')}</div>`
}

function showMap() {
  C = null
  const M = R.map, reach = reachable()
  const rowH = 74
  const W = Math.min(window.innerWidth, 520)
  const colW = (W - 40) / COLS
  const posOf = (n) => ({ x: 20 + colW * (n.col + 0.5) + n.jx, y: (ROWS - n.row) * rowH + n.jy + 40 })
  let lines = ''
  for (const e of M.edges) {
    const [a, b] = e.split('>').map((k) => M.nodes[k])
    const pa = posOf(a), pb = posOf(b)
    const done = R.visited?.includes(a.row + ':' + a.col) && R.visited?.includes(b.row + ':' + b.col)
    lines += `<line x1="${pa.x}" y1="${pa.y}" x2="${pb.x}" y2="${pb.y}" stroke="${done ? '#e8c37a' : 'rgba(255,255,255,.18)'}" stroke-width="${done ? 3 : 2}" stroke-dasharray="${done ? '' : '4 6'}"/>`
  }
  let html = `<div class="mapwrap" style="height:${(ROWS + 1) * rowH + 80}px;width:${W}px"><svg width="${W}" height="${(ROWS + 1) * rowH + 80}">${lines}</svg>`
  const bossReach = reach.some((n) => n.boss)
  html += `<button class="node boss ${bossReach ? 'reach' : ''}" data-boss="1" style="left:${W / 2 - 34}px;top:${8}px">${ENEMIES[ACTS[R.act].boss].icon}</button>`
  for (const n of Object.values(M.nodes)) {
    const p = posOf(n), isReach = reach.includes(n), cur = R.pos && R.pos.row === n.row && R.pos.col === n.col
    const vis = R.visited?.includes(n.row + ':' + n.col)
    html += `<button class="node ${isReach ? 'reach' : ''} ${cur ? 'cur' : ''} ${vis ? 'vis' : ''}" data-node="${n.row}:${n.col}" style="left:${p.x - 22}px;top:${p.y - 22}px">${ICON[n.type]}</button>`
  }
  html += '</div>'
  app.innerHTML = `<div class="screen map">${header()}<div class="mapscroll" id="mapscroll">${html}</div>
    <div class="legend">⚔️ fight · 😈 elite · ❓ event · 🔥 rest · 💰 shop · 🎁 treasure</div></div>`
  const sc = $('#mapscroll')
  const target = R.pos ? (ROWS - R.pos.row) * rowH - sc.clientHeight / 2 : 1e5
  sc.scrollTop = target
  sc.onclick = (e) => {
    const b = e.target.closest('.node.reach'); if (!b) return
    sfx.click()
    if (b.dataset.boss) return enterNode({ type: 'boss' })
    const [row, col] = b.dataset.node.split(':').map(Number)
    R.pos = { row, col }
    R.visited = [...(R.visited || []), row + ':' + col]
    enterNode(M.nodes[row + ':' + col])
  }
}

function enterNode(n) {
  R.floor++
  R.node = n.type
  persist()
  reseed()
  if (n.type === 'fight') startCombat(R.floor <= 3 ? 'easy' : 'hard')
  else if (n.type === 'elite') startCombat('elite')
  else if (n.type === 'boss') startCombat('boss')
  else if (n.type === 'rest') showRest()
  else if (n.type === 'shop') showShop()
  else if (n.type === 'event') showEvent()
  else if (n.type === 'treasure') { const r = randomRelic(); reward({ gold: rand.int(20, 40), relic: r, cards: false, title: 'Treasure' }) }
}
function finishNode() { R.node = null; persist(); showMap() }

// ---------- generic helpers ----------
function randomRelic(boss = false) {
  const pool = Object.keys(RELICS).filter((id) => !RELICS[id].start && !!RELICS[id].boss === boss && !R.relics.includes(id))
  if (!pool.length) { R.gold += 50; return null }
  return rand.pick(pool)
}
function giveRelic(id) { if (!id) return; R.relics.push(id); RELICS[id].onGet && RELICS[id].onGet(R); sfx.power() }
function rollCard(elite) {
  const roll = rand.next()
  const rar = roll < (elite ? 0.2 : 0.07) ? 'r' : roll < (elite ? 0.6 : 0.4) ? 'u' : 'c'
  const pool = Object.keys(CARDS).filter((id) => CARDS[id].rarity === rar)
  return rand.pick(pool)
}
function cardHtml(c, extra = '') {
  const d = CARDS[c.id], cost = c.up && d.upCost != null ? d.upCost : d.cost
  return `<div class="card t-${d.type} ${c.up ? 'up' : ''} ${extra}" data-uid="${c.uid ?? ''}">
    <div class="cost">${cost === 'U' ? '' : cost}</div><div class="cname">${esc(d.name)}${c.up ? '+' : ''}</div>
    <div class="ctype">${{ atk: 'Attack', skl: 'Skill', pow: 'Power', status: 'Status', curse: 'Curse' }[d.type]}</div>
    <div class="ctext">${esc(d.text(c.up))}${d.exhaust && !/Exhaust/.test(d.text(c.up)) ? ' Exhaust.' : ''}</div></div>`
}
function overlay(html) {
  const o = document.createElement('div'); o.className = 'overlay'; o.innerHTML = html
  document.body.appendChild(o); return o
}
function pickCard(title, filter, cb, cancelable = true) {
  const list = R.deck.filter(filter || (() => true))
  const o = overlay(`<h2>${esc(title)}</h2><div class="grid">${list.map((c) => cardHtml(c, 'pick')).join('')}</div>${cancelable ? '<button class="btn ghost" data-x>Cancel</button>' : ''}`)
  o.onclick = (e) => {
    if (e.target.closest('[data-x]')) { o.remove(); cb(null); return }
    const el = e.target.closest('.card'); if (!el) return
    const c = R.deck.find((x) => String(x.uid) === el.dataset.uid)
    o.remove(); cb(c)
  }
}
function viewDeck(list = R.deck, title = 'Your deck') {
  const o = overlay(`<h2>${title} (${list.length})</h2><div class="grid">${[...list].sort((a, b) => a.id.localeCompare(b.id)).map((c) => cardHtml(c)).join('')}</div><button class="btn">Close</button>`)
  o.querySelector('.btn').onclick = () => o.remove()
}
function story(title, text, next) {
  app.innerHTML = `<div class="screen center story"><h1>${esc(title)}</h1><p>${esc(text)}</p><button class="btn" id="go">Climb</button></div>`
  $('#go').onclick = () => { sfx.click(); next() }
}
document.addEventListener('click', (e) => {
  const r = e.target.closest('[data-relic]')
  if (r) { const d = RELICS[r.dataset.relic]; toast(`${d.icon} ${d.name}: ${d.text}`) }
  if (e.target.closest('[data-act="deck"]')) viewDeck()
})
let toastT
function toast(s) { let t = $('#toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600) }

// ---------- rewards / rest / shop / event ----------
function reward({ gold = 0, relic = null, cards = true, elite = false, title = 'Victory' }) {
  R.gold += gold
  if (relic) giveRelic(relic)
  persist()
  const choices = cards ? [...new Set(Array.from({ length: 6 }, () => rollCard(elite)))].slice(0, 3) : []
  app.innerHTML = `<div class="screen center">${header()}<h2>${title}</h2>
    ${gold ? `<p>+${gold} gold</p>` : ''}${relic ? `<p class="tap" data-relic="${relic}">${RELICS[relic].icon} <b>${RELICS[relic].name}</b>: ${RELICS[relic].text}</p>` : ''}
    ${choices.length ? `<p class="sub">Add a card to your deck</p><div class="row cards">${choices.map((id) => cardHtml({ id, up: false, uid: id })).join('')}</div>` : ''}
    <button class="btn ghost" id="skip">${choices.length ? 'Skip' : 'Continue'}</button></div>`
  app.querySelectorAll('.cards .card').forEach((el) => el.onclick = () => { R.deck.push({ id: el.dataset.uid, up: false, uid: uid() }); sfx.card(); finishNode() })
  $('#skip').onclick = () => finishNode()
}
function showRest() {
  const canRest = !has('coffee')
  app.innerHTML = `<div class="screen center">${header()}<h1>🔥</h1><h2>A campfire</h2><p>The stair is quiet here, for once.</p>
    <div class="choices"><button class="choice" id="rest" ${canRest ? '' : 'disabled'}><b>Rest</b>Heal ${Math.floor(R.maxHp * 0.3)} HP.${canRest ? '' : ' (Coffee Dripper)'}</button>
    <button class="choice" id="smith"><b>Smith</b>Upgrade a card.</button></div></div>`
  $('#rest').onclick = () => { R.hp = Math.min(R.maxHp, R.hp + Math.floor(R.maxHp * 0.3)); sfx.power(); finishNode() }
  $('#smith').onclick = () => pickCard('Upgrade a card', (c) => !c.up && CARDS[c.id].rarity !== 'none', (c) => { if (!c) return; c.up = true; sfx.power(); finishNode() })
}
function showShop() {
  const stock = []
  for (let i = 0; i < 5; i++) { const id = rollCard(i === 4); const r = CARDS[id].rarity; stock.push({ kind: 'card', id, price: Math.round({ c: 50, u: 75, r: 150 }[r] * rand.float(0.9, 1.1)) }) }
  for (let i = 0; i < 2; i++) { const id = randomRelic(); if (id) stock.push({ kind: 'relic', id, price: rand.int(140, 200) }) }
  const draw = () => {
    app.innerHTML = `<div class="screen center">${header()}<h2>💰 The Peddler</h2><p class="sub">"Everything's for sale. Even me, if the price is right."</p>
      <div class="row cards">${stock.map((s, i) => s.kind === 'card' ? `<div class="ware ${s.sold || R.gold < s.price ? 'dim' : ''}" data-i="${i}">${cardHtml({ id: s.id, up: false })}<span>${s.sold ? 'sold' : s.price + 'g'}</span></div>` : '').join('')}</div>
      <div class="choices">${stock.map((s, i) => s.kind === 'relic' ? `<button class="choice" data-i="${i}" ${s.sold || R.gold < s.price ? 'disabled' : ''}><b>${RELICS[s.id].icon} ${RELICS[s.id].name} — ${s.sold ? 'sold' : s.price + 'g'}</b>${RELICS[s.id].text}</button>` : '').join('')}
      <button class="choice" id="remove" ${R.gold < R.removeCost || R.removed ? 'disabled' : ''}><b>Card removal — ${R.removeCost}g</b>Remove a card from your deck.</button></div>
      <button class="btn ghost" id="leave">Leave</button></div>`
    app.querySelectorAll('[data-i]').forEach((el) => el.onclick = () => {
      const s = stock[+el.dataset.i]; if (s.sold || R.gold < s.price) return
      R.gold -= s.price; s.sold = true; sfx.coin()
      if (s.kind === 'card') R.deck.push({ id: s.id, up: false, uid: uid() }); else giveRelic(s.id)
      persist(); draw()
    })
    $('#remove').onclick = () => pickCard('Remove a card', null, (c) => { if (!c) return; R.deck = R.deck.filter((x) => x !== c); R.gold -= R.removeCost; R.removeCost += 25; R.removed = true; sfx.coin(); persist(); draw() })
    $('#leave').onclick = () => { R.removed = false; finishNode() }
  }
  draw()
}
function eventApi(done) {
  return {
    rand,
    randomRelic: () => { const id = randomRelic(); giveRelic(id); return id ? RELICS[id].name : '50 gold' },
    addCard: (id, up = false) => R.deck.push({ id, up, uid: uid() }),
    removeCard: (c) => { R.deck = R.deck.filter((x) => x !== c) },
    upgradeRandom: (n) => { const c = rand.shuffle(R.deck.filter((c) => !c.up && CARDS[c.id].rarity !== 'none')).slice(0, n); c.forEach((x) => (x.up = true)); return c.length },
    hurt: (n) => { R.hp = Math.max(1, R.hp - n); sfx.hurt() },
    heal: (n) => { R.hp = Math.min(R.maxHp, R.hp + n) },
    giveRelic,
    gainRandomCard: (rar) => { const id = rand.pick(Object.keys(CARDS).filter((k) => CARDS[k].rarity === rar)); R.deck.push({ id, up: false, uid: uid() }); return CARDS[id].name },
    pickCard: (title, fn, msg) => { pickCard(title, (c) => CARDS[c.id].rarity !== 'none' || title.includes('Remove') || title.includes('Burn'), (c) => { if (c) fn(c); done(c ? msg : 'You think better of it.') }, false); return null },
    cardReward: (msg) => { setTimeout(() => reward({ cards: true, title: msg }), 0); return undefined },
  }
}
function showEvent() {
  const pool = EVENTS.filter((e) => !R.seen.includes(e.title))
  const ev = rand.pick(pool.length ? pool : EVENTS)
  R.seen.push(ev.title)
  app.innerHTML = `<div class="screen center">${header()}<h2>${esc(ev.title)}</h2><p>${esc(ev.text)}</p>
    <div class="choices">${ev.choices.map((ch, i) => `<button class="choice" data-i="${i}" ${ch.ok && !ch.ok(R) ? 'disabled' : ''}><b>${esc(ch.label)}</b>${esc(ch.note)}</button>`).join('')}</div></div>`
  const done = (msg) => {
    persist()
    app.innerHTML = `<div class="screen center">${header()}<h2>${esc(ev.title)}</h2><p>${esc(msg)}</p><button class="btn" id="go">Continue</button></div>`
    $('#go').onclick = () => finishNode()
    if (R.hp <= 0) gameOver()
  }
  app.querySelectorAll('.choice').forEach((b) => b.onclick = () => {
    const ch = ev.choices[+b.dataset.i]; sfx.click()
    const msg = ch.run(R, eventApi(done))
    if (typeof msg === 'string') done(msg)
  })
}

// ---------- combat ----------
const ACT_HP = [1, 1.45, 1.95], ACT_DMG = [1, 1.3, 1.6]
function makeEnemy(id, slot) {
  const d = ENEMIES[id]
  const mult = ACT_HP[R.act] * (1 + R.asc * 0.06)
  const hp = Math.round(rand.int(d.hp[0], d.hp[1]) * (d.boss ? 1 + R.act * 0.15 : mult))
  const e = { uid: uid(), id, name: d.name, icon: d.icon, hp, maxHp: hp, block: d.block0 || 0, st: {}, slot, turn: 0, dmgMul: ACT_DMG[R.act] * (1 + R.asc * 0.05) * (d.boss ? 1 : 1) }
  if (d.init) d.init(e, rand)
  if (id === 'sleeper') { e.asleep = 3; e.st.metal = 8 }
  if (has('philo')) e.st.str = 1
  return e
}
function startCombat(kind) {
  let group
  if (kind === 'boss') group = [ACTS[R.act].boss]
  else group = rand.pick(ENCOUNTERS[kind])
  C = {
    kind, enemies: group.map((id, i) => makeEnemy(id, i)),
    p: { block: 0, st: {}, energy: 0, keepBlock: false },
    draw: rand.shuffle(R.deck.map((c) => ({ ...c, uid: uid() }))), hand: [], discard: [], exhaust: [],
    turn: 0, atkTurn: 0, selected: null, busy: true, firstAttack: true, over: false,
  }
  if (has('anchor')) C.p.block = 10
  if (has('vajra')) C.p.st.str = 1
  if (has('stone')) C.p.st.dex = 1
  if (has('scales')) C.p.st.thorns = 3
  if (has('marbles')) C.enemies.forEach((e) => (e.st.vuln = 1))
  for (const e of C.enemies) e.intent = nextIntent(e)
  buildCombatDom()
  startTurn()
}
function nextIntent(e) {
  e.turn++
  const d = ENEMIES[e.id]
  const it = d.ai(e, e.turn, rand)
  if (it.dmg) it.dmg = Math.round(it.dmg * e.dmgMul)
  return it
}
function dmgPreview(e, it) {
  let d = it.dmg + (e.st.str || 0)
  if (e.st.weak) d *= 0.75
  if (C.p.st.vuln) d *= 1.5
  return Math.max(0, Math.floor(d))
}
function intentHtml(e) {
  const it = e.intent; if (!it) return ''
  let s = ''
  if (it.kind === 'sleep') return '<span class="int sleep">💤</span>'
  if (it.dmg) s += `<span class="int atk">🗡️${dmgPreview(e, it)}${it.times > 1 ? '×' + it.times : ''}</span>`
  if (it.block || it.blockAll) s += '<span class="int def">🛡️</span>'
  if (it.str || it.ritual || it.enrage || it.summon) s += '<span class="int buff">💪</span>'
  if (it.weak || it.vuln || it.add || it.drainStr) s += '<span class="int debuff">🌀</span>'
  return s + (it.label ? `<small>${esc(it.label)}</small>` : '')
}
const ST = { str: ['💪', 'Strength: +damage on attacks'], dex: ['🦶', 'Dexterity: +Block from cards'], vuln: ['💔', 'Vulnerable: takes 50% more attack damage'], weak: ['🥀', 'Weak: deals 25% less attack damage'], poison: ['☠️', 'Poison: loses that much HP each turn, then 1 less'], metal: ['⚙️', 'Metallicize: Block at end of turn'], thorns: ['🌵', 'Thorns: damages attackers'], fumes: ['🌫️', 'Noxious Fumes'], demon: ['😈', 'Demon Form: Strength each turn'], barricade: ['🧱', 'Barricade: Block persists'], envenom: ['🐍', 'Envenom'], ritual: ['🕯️', 'Ritual: gains Strength each turn'], enrage: ['😡', 'Enrage: gains Strength when you play a Skill'], bloom: ['🌸', 'Corpse Bloom'] }
function statusHtml(st) {
  return Object.entries(st).filter(([, n]) => n).map(([k, n]) => `<span class="st" title="${ST[k]?.[1] || k}" data-st="${k}">${ST[k]?.[0] || k}${n}</span>`).join('')
}

function buildCombatDom() {
  app.innerHTML = `<div class="screen combat" id="combat">
    ${header()}
    <div class="enemies" id="enemies"></div>
    <div class="prow">
      <div class="orb" id="energy">3</div>
      <div class="pbox"><div class="bar"><div class="fill" id="php"></div><span id="phpt"></span></div><div class="pstat"><span id="pblock"></span><span id="pst"></span></div></div>
      <button class="endturn" id="endturn">End turn</button>
    </div>
    <div class="hint" id="hint"></div>
    <div class="hand" id="hand"></div>
    <div class="piles"><span class="tap" id="drawpile">Draw 0</span><span class="tap" id="discpile">Discard 0</span><span class="tap" id="exhpile">Exhaust 0</span></div>
  </div>`
  $('#endturn').onclick = () => endTurn()
  $('#hand').onclick = (e) => onCardTap(e)
  $('#enemies').onclick = (e) => { const el = e.target.closest('.enemy'); if (el) onEnemyTap(el) }
  $('#combat').addEventListener('click', (e) => { if (!e.target.closest('.card, .enemy, button, .tap, .st') && C.selected) { C.selected = null; renderCombat() } })
  $('#combat').addEventListener('click', (e) => { const s = e.target.closest('.st'); if (s) toast(ST[s.dataset.st]?.[1] || s.dataset.st) })
  $('#drawpile').onclick = () => viewDeck(C.draw, 'Draw pile (shuffled order hidden)')
  $('#discpile').onclick = () => viewDeck(C.discard, 'Discard pile')
  $('#exhpile').onclick = () => viewDeck(C.exhaust, 'Exhausted')
}
function renderCombat() {
  if (!C) return
  const box = $('#enemies')
  for (const e of C.enemies) {
    let el = box.querySelector(`[data-e="${e.uid}"]`)
    if (!el) { el = document.createElement('div'); el.className = 'enemy'; el.dataset.e = e.uid; el.innerHTML = `<div class="intent"></div><div class="sprite">${e.icon}</div><div class="ename">${esc(e.name)}</div><div class="bar"><div class="fill"></div><span></span></div><div class="est"></div>`; box.appendChild(el) }
    el.querySelector('.intent').innerHTML = intentHtml(e)
    el.querySelector('.fill').style.width = Math.max(0, e.hp / e.maxHp * 100) + '%'
    el.querySelector('.bar span').textContent = `${Math.max(0, e.hp)}/${e.maxHp}${e.block ? ' 🛡️' + e.block : ''}`
    el.querySelector('.bar').classList.toggle('blocked', e.block > 0)
    el.querySelector('.est').innerHTML = statusHtml(e.st)
    const sel = C.selected && CARDS[C.selected.id].target === 'enemy'
    el.classList.toggle('targetable', !!sel)
  }
  for (const el of box.querySelectorAll('.enemy')) if (!C.enemies.find((e) => String(e.uid) === el.dataset.e) && !el.classList.contains('dying')) { el.classList.add('dying'); setTimeout(() => el.remove(), 450) }
  $('#energy').textContent = C.p.energy
  $('#php').style.width = (R.hp / R.maxHp * 100) + '%'
  $('#phpt').textContent = `${R.hp}/${R.maxHp}`
  $('#pblock').textContent = C.p.block ? `🛡️ ${C.p.block}` : ''
  $('#pst').innerHTML = statusHtml(C.p.st)
  $('#drawpile').textContent = `Draw ${C.draw.length}`
  $('#discpile').textContent = `Discard ${C.discard.length}`
  $('#exhpile').textContent = `Exhaust ${C.exhaust.length}`
  const n = C.hand.length
  const cw = Math.min(92, (window.innerWidth - 16) / 4.2)
  const ov = n > 1 ? Math.min(4, (window.innerWidth - 16 - n * cw) / (n - 1)) : 0
  $('#hand').style.setProperty('--cw', cw + 'px'); $('#hand').style.setProperty('--ov', ov + 'px')
  $('#hand').innerHTML = C.hand.map((c, i) => cardHtml(c, `${playable(c) ? 'ok' : 'no'} ${C.selected === c ? 'sel' : ''}`).replace('class="card', `style="--i:${i - (n - 1) / 2}" class="card`)).join('')
  $('#endturn').disabled = C.busy
  const sel = C.selected
  $('#hint').textContent = sel ? (CARDS[sel.id].target === 'enemy' ? 'Tap an enemy' + (C.enemies.length === 1 ? ' (or the card again)' : '') : 'Tap the card again to play') : ''
  document.querySelector('.hud').innerHTML = header().match(/<div class="hud">([\s\S]*?)<\/div>/)[1]
}
function costOf(c) { const d = CARDS[c.id]; return c.up && d.upCost != null ? d.upCost : d.cost }
function playable(c) { const k = costOf(c); if (k === 'U') return false; if (k === 'X') return true; return k <= C.p.energy }

function onCardTap(e) {
  if (!C || C.busy) return
  const el = e.target.closest('.card'); if (!el) return
  const c = C.hand.find((x) => String(x.uid) === el.dataset.uid); if (!c) return
  if (!playable(c)) { toast(costOf(c) === 'U' ? 'Unplayable' : 'Not enough energy'); sfx.click(); return }
  if (C.selected === c) {
    const d = CARDS[c.id]
    if (d.target === 'enemy') { if (C.enemies.length === 1) return play(c, C.enemies[0]); return }
    return play(c, null)
  }
  C.selected = c; sfx.card(); renderCombat()
}
function onEnemyTap(el) {
  if (!C || C.busy || !C.selected) return
  const c = C.selected, d = CARDS[c.id]
  if (d.target !== 'enemy') return play(c, null)
  const e = C.enemies.find((x) => String(x.uid) === el.dataset.e)
  if (e) play(c, e)
}

// combat API used by card play()
const api = {
  get player() { return C.p },
  attack(t, base, times = 1, lifesteal = false) {
    for (let i = 0; i < times; i++) {
      if (!t || t.hp <= 0) return
      let d = base + (C.p.st.str || 0)
      if (C.fangBonus) d += 8
      if (C.p.st.weak) d *= 0.75
      if (t.st.vuln) d *= 1.5
      if (C.nibActive) d *= 2
      d = Math.max(0, Math.floor(d))
      const unblocked = damageEnemy(t, d)
      if (lifesteal && unblocked) R.hp = Math.min(R.maxHp, R.hp + unblocked)
    }
  },
  attackAll(base, times = 1, lifesteal = false) { for (let i = 0; i < times; i++) for (const e of [...C.enemies]) api.attack(e, base, 1, lifesteal) },
  block(n, raw) { const b = raw ? n : Math.max(0, n + (C.p.st.dex || 0)); C.p.block += b; floatAt($('.pbox'), `+${b}🛡️`, '#8fd3ff'); sfx.block() },
  draw(n) { drawCards(n) },
  apply(t, s, n) { if (!t) return; if (s === 'poison' && has('skull')) n++; t.st[s] = (t.st[s] || 0) + n },
  applyAll(s, n) { for (const e of C.enemies) api.apply(e, s, n) },
  applySelf(s, n) { C.p.st[s] = (C.p.st[s] || 0) + n },
  energy(n) { C.p.energy += n },
  loseHp(n) { R.hp -= n; floatAt($('.pbox'), `-${n}`, '#ff4d6d'); if (R.hp <= 0) setTimeout(gameOver, 300) },
  addCard(id, up, where) { const c = { id, up, uid: uid() }; (where === 'draw' ? C.draw : C.discard).push(c) },
  randomEnemy() { return C.enemies.length ? rand.pick(C.enemies) : null },
  gainMaxHp(n) { R.maxHp += n; R.hp += n },
}

function damageEnemy(e, d) {
  const blocked = Math.min(e.block, d)
  e.block -= blocked
  const un = d - blocked
  e.hp -= un
  const el = document.querySelector(`[data-e="${e.uid}"]`)
  if (el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); floatAt(el, un ? `-${un}` : 'blocked', un ? '#fff' : '#8fd3ff') }
  sfx.hit(); buzz(10)
  if (un > 0) {
    if (C.p.st.envenom) e.st.poison = (e.st.poison || 0) + 1
    if (e.asleep) { e.asleep = 0; e.woke = e.turn; e.st.metal = 0; e.intent = { kind: 'atk', dmg: Math.round(18 * e.dmgMul), label: 'Awake!' } }
  }
  if (e.hp <= 0) killEnemy(e)
  return Math.max(0, un)
}
function killEnemy(e) {
  if (!C.enemies.includes(e)) return
  C.enemies = C.enemies.filter((x) => x !== e)
  R.kills++
  sfx.kill(); buzz(25)
  if (ENEMIES[e.id].spore) { C.p.st.vuln = (C.p.st.vuln || 0) + 2; toast('Spores! You are Vulnerable.') }
  if (e.st.bloom) for (const o of [...C.enemies]) damageEnemy(o, e.maxHp)
}

function drawCards(n) {
  for (let i = 0; i < n; i++) {
    if (C.hand.length >= 10) return
    if (!C.draw.length) { if (!C.discard.length) return; C.draw = rand.shuffle(C.discard); C.discard = [] }
    C.hand.push(C.draw.pop())
  }
}

async function play(c, target) {
  const d = CARDS[c.id]
  C.busy = true; C.selected = null
  let x = 0
  const k = costOf(c)
  if (k === 'X') { x = C.p.energy; C.p.energy = 0 } else C.p.energy -= k
  C.hand = C.hand.filter((h) => h !== c)
  // fly animation
  const el = document.querySelector(`#hand .card[data-uid="${c.uid}"]`)
  if (el) {
    const r = el.getBoundingClientRect(), clone = el.cloneNode(true)
    clone.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;margin:0;z-index:50;transform:none`
    document.body.appendChild(clone)
    const tEl = target && document.querySelector(`[data-e="${target.uid}"]`)
    const tr = tEl ? tEl.getBoundingClientRect() : { left: window.innerWidth / 2 - r.width / 2, top: window.innerHeight * 0.35, width: r.width, height: r.height }
    clone.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${tr.left + tr.width / 2 - r.left - r.width / 2}px, ${tr.top + tr.height / 2 - r.top - r.height / 2}px) scale(.6) rotate(${d.type === 'atk' ? 12 : 0}deg)`, opacity: 0.2 }], { duration: 220, easing: 'cubic-bezier(.3,.7,.4,1)' }).onfinish = () => clone.remove()
  }
  sfx.card()
  renderCombat()
  await sleep(170)
  if (d.type === 'atk') {
    R.attacks++
    C.atkTurn++
    C.nibActive = has('nib') && R.attacks % 10 === 0
    C.fangBonus = has('fang') && C.firstAttack
    C.firstAttack = false
    sfx.swing()
  }
  if (d.type === 'skl') for (const e of C.enemies) if (e.st.enrage) { e.st.str = (e.st.str || 0) + e.st.enrage }
  d.play && d.play(api, c.up, target, x)
  C.nibActive = false; C.fangBonus = false
  if (d.type === 'atk' && C.atkTurn % 3 === 0) { if (has('kunai')) api.applySelf('dex', 1); if (has('shuriken')) api.applySelf('str', 1) }
  if (d.type === 'pow') { /* powers vanish */ }
  else if (d.exhaust || (d.exhaustIf && d.exhaustIf(c.up))) C.exhaust.push(c)
  else C.discard.push(c)
  renderCombat()
  if (R.hp <= 0) return
  if (!C.enemies.length) return winCombat()
  C.busy = false
  renderCombat()
}

function startTurn() {
  C.turn++
  if (!C.p.st.barricade && !C.p.keepBlock) C.p.block = 0
  C.p.keepBlock = false
  C.p.energy = 3 + (has('core') ? 1 : 0) + (has('coffee') ? 1 : 0) + (has('philo') ? 1 : 0) + (C.turn === 1 && has('lantern') ? 1 : 0) + (has('flower') && C.turn % 3 === 0 ? 1 : 0)
  C.atkTurn = 0
  if (C.p.st.fumes) api.applyAll('poison', C.p.st.fumes)
  if (C.p.st.demon) api.applySelf('str', C.p.st.demon)
  drawCards(5 + (C.turn === 1 && has('prep') ? 2 : 0))
  C.busy = false
  renderCombat()
  const h = $('#hand'); if (h) h.animate([{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' })
}

async function endTurn() {
  if (!C || C.busy) return
  C.busy = true; C.selected = null
  sfx.click()
  // end-of-turn effects
  for (const c of C.hand) {
    if (c.id === 'burn') { R.hp -= 2; floatAt($('.pbox'), '-2🔥', '#ff9a3d') }
    if (c.id === 'regret') { R.hp -= C.hand.length; floatAt($('.pbox'), `-${C.hand.length}`, '#c07bff') }
  }
  if (C.p.st.metal) C.p.block += C.p.st.metal
  if (has('orichal') && C.p.block === 0) C.p.block += 6
  const keep = has('pyramid')
  for (const c of C.hand) { if (CARDS[c.id].ethereal) C.exhaust.push(c); else if (!keep) C.discard.push(c) }
  C.hand = keep ? C.hand.filter((c) => !CARDS[c.id].ethereal) : []
  for (const s of ['vuln', 'weak']) if (C.p.st[s]) C.p.st[s]--
  renderCombat()
  if (R.hp <= 0) return gameOver()
  await sleep(250)
  // enemy turn
  for (const e of [...C.enemies]) {
    if (!C.enemies.includes(e)) continue
    e.block = 0
    if (e.st.metal) e.block += e.st.metal
    if (e.st.poison) {
      e.hp -= e.st.poison; floatAt(document.querySelector(`[data-e="${e.uid}"]`), `-${e.st.poison}☠️`, '#7bd66b'); e.st.poison--
      if (e.hp <= 0) { killEnemy(e); renderCombat(); await sleep(250); continue }
    }
    await doIntent(e)
    if (R.hp <= 0) return gameOver()
    if (e.st.ritual && e.turn > 1) e.st.str = (e.st.str || 0) + e.st.ritual
    for (const s of ['vuln', 'weak']) if (e.st[s]) e.st[s]--
    if (e.asleep) { e.asleep--; if (!e.asleep) { e.woke = e.turn; e.st.metal = 0 } }
    e.intent = nextIntent(e)
    renderCombat()
    await sleep(160)
  }
  if (!C.enemies.length) return winCombat()
  startTurn()
}

async function doIntent(e) {
  const it = e.intent
  const el = document.querySelector(`[data-e="${e.uid}"]`)
  if (it.kind === 'sleep') { floatAt(el, 'Zzz', '#aaa'); await sleep(250); return }
  if (it.dmg) {
    const times = it.times || 1
    for (let i = 0; i < times; i++) {
      el && el.animate([{ transform: 'none' }, { transform: 'translateY(28px) scale(1.08)' }, { transform: 'none' }], { duration: 200 })
      await sleep(110)
      let d = dmgPreview(e, it)
      const blocked = Math.min(C.p.block, d)
      C.p.block -= blocked; d -= blocked
      R.hp -= d
      floatAt($('.pbox'), d ? `-${d}` : 'blocked', d ? '#ff4d6d' : '#8fd3ff')
      if (d) { sfx.hurt(); buzz(40); const cb = $('#combat'); cb.classList.remove('shake'); void cb.offsetWidth; cb.classList.add('shake') } else sfx.block()
      if (C.p.st.thorns) damageEnemy(e, C.p.st.thorns)
      renderCombat()
      if (R.hp <= 0 || e.hp <= 0) return
      await sleep(times > 1 ? 120 : 160)
    }
  }
  if (it.block) e.block += Math.round(it.block * (1 + R.act * 0.3))
  if (it.blockAll) for (const o of C.enemies) o.block += it.blockAll
  if (it.str) e.st.str = (e.st.str || 0) + it.str
  if (it.ritual) e.st.ritual = (e.st.ritual || 0) + it.ritual
  if (it.enrage) e.st.enrage = it.enrage
  if (it.weak) C.p.st.weak = (C.p.st.weak || 0) + it.weak
  if (it.vuln) C.p.st.vuln = (C.p.st.vuln || 0) + it.vuln
  if (it.drainStr) { C.p.st.str = (C.p.st.str || 0) - 1; C.p.st.dex = (C.p.st.dex || 0) - 1 }
  if (it.add) for (let i = 0; i < (it.addN || 1); i++) api.addCard(it.add, false, it.add === 'daze' ? 'draw' : 'discard')
  if (it.add) { C.draw = rand.shuffle(C.draw); floatAt($('.pbox'), `+${it.addN || 1} ${CARDS[it.add].name}`, '#c07bff') }
  if (it.summon && C.enemies.length < 4) { C.enemies.push(makeEnemy(it.summon, C.enemies.length)); for (const n of C.enemies) if (!n.intent) n.intent = nextIntent(n) }
  if (it.str || it.ritual || it.block || it.enrage) { floatAt(el, it.label || (it.block ? '🛡️' : '💪'), '#ffd34d'); sfx.block() }
  renderCombat()
  await sleep(200)
}

function floatAt(el, text, color) {
  if (!el) return
  const r = el.getBoundingClientRect()
  const f = document.createElement('div'); f.className = 'float'; f.textContent = text; f.style.color = color
  f.style.left = (r.left + r.width / 2 + (Math.random() - 0.5) * 30) + 'px'; f.style.top = (r.top + r.height * 0.3) + 'px'
  document.body.appendChild(f)
  f.animate([{ transform: 'translate(-50%,0) scale(1.3)', opacity: 1 }, { transform: 'translate(-50%,-50px) scale(1)', opacity: 0 }], { duration: 800, easing: 'ease-out' }).onfinish = () => f.remove()
}

async function winCombat() {
  if (C.over) return
  C.over = true
  await sleep(500)
  if (has('blood')) R.hp = Math.min(R.maxHp, R.hp + 6)
  if (has('meat') && R.hp <= R.maxHp / 2) R.hp = Math.min(R.maxHp, R.hp + 12)
  sfx.win()
  const kind = C.kind
  C = null
  if (kind === 'boss') return bossReward()
  if (kind === 'elite') return reward({ gold: rand.int(25, 35), relic: randomRelic(), elite: true, title: 'Elite defeated' })
  reward({ gold: rand.int(10, 20) })
}
function bossReward() {
  if (R.act === 2) return victory()
  const opts = rand.shuffle(Object.keys(RELICS).filter((k) => RELICS[k].boss && !R.relics.includes(k))).slice(0, 3)
  app.innerHTML = `<div class="screen center">${header()}<h1>${ENEMIES[ACTS[R.act].boss].icon}</h1><h2>${ENEMIES[ACTS[R.act].boss].name} falls</h2><p>Choose a boss relic.</p>
    <div class="choices">${opts.map((id) => `<button class="choice" data-id="${id}"><b>${RELICS[id].icon} ${RELICS[id].name}</b>${RELICS[id].text}</button>`).join('')}</div></div>`
  app.querySelectorAll('.choice').forEach((b) => b.onclick = () => {
    giveRelic(b.dataset.id)
    R.act++; R.pos = null; R.visited = []; R.map = makeMap(); R.hp = R.maxHp
    persist()
    story(ACTS[R.act].name, ACTS[R.act].intro, () => showMap())
  })
}
function victory() {
  save.del('run')
  const wins = save.get('wins', 0) + 1
  save.set('wins', wins)
  save.set('asc', Math.max(save.get('asc', 0), R.asc + 1))
  app.innerHTML = `<div class="screen center story"><h1>☀️</h1><h2>The sun rekindled</h2><p>The Hollow King crumbles, and the ember he swallowed rolls free. You carry it out onto the Spire's peak, and the sky remembers how to be blue.</p>
    <p class="sub">Floor ${R.floor} · ${R.kills} foes · ${R.deck.length} cards. Ascension ${R.asc + 1} unlocked.</p><button class="btn" id="go">Again</button></div>`
  R = null
  $('#go').onclick = showTitle
}
function gameOver() {
  if (!R) return
  C && (C.over = true)
  sfx.lose()
  save.del('run')
  save.set('best', Math.max(save.get('best', 0), R.floor + R.act * 100))
  const r = R; R = null; C = null
  setTimeout(() => {
    app.innerHTML = `<div class="screen center story"><h1>💀</h1><h2>The climb ends</h2><p>Act ${r.act + 1}, floor ${r.floor}. ${r.kills} foes fell before you did.</p><button class="btn" id="go">Climb again</button></div>`
    $('#go').onclick = showTitle
  }, 400)
}

// ---------- title ----------
function showTitle() {
  const saved = save.get('run', null)
  const maxAsc = save.get('asc', 0)
  let asc = Math.min(save.get('lastAsc', 0), maxAsc)
  app.innerHTML = `<div class="screen center title"><h1>DECKBOUND</h1><p>A deck of cards, a dead sun, and a Spire to climb. Three acts, branching paths, no two runs alike.</p>
    <p class="sub">Wins ${save.get('wins', 0)}</p>
    ${saved ? '<button class="btn" id="cont">Continue climb</button>' : ''}
    <button class="btn ${saved ? 'ghost' : ''}" id="new">New climb</button>
    ${maxAsc ? `<div class="row"><button class="btn ghost small" id="ascm">−</button><span id="asc">Ascension ${asc}</span><button class="btn ghost small" id="ascp">+</button></div>` : ''}
    <button class="btn ghost" id="install2" hidden>Install app</button></div>`
  installButton($('#install2'))
  if (saved) $('#cont').onclick = () => {
    R = saved; uidN = Math.max(...R.deck.map((c) => c.uid), 0) + 1
    if (R.node) { R.floor--; reseed(); const t = R.node; enterNode(t === 'boss' ? { type: 'boss' } : { type: t }) } else showMap()
  }
  $('#new').onclick = () => { if (saved && !confirm('Abandon the current climb?')) return; save.set('lastAsc', asc); newRun(asc) }
  if (maxAsc) {
    const upd = () => { $('#asc').textContent = `Ascension ${asc}` }
    $('#ascm').onclick = () => { asc = Math.max(0, asc - 1); upd() }
    $('#ascp').onclick = () => { asc = Math.min(maxAsc, asc + 1); upd() }
  }
}
$('#mute').onclick = (e) => { e.currentTarget.textContent = sfx.toggle() ? '🔇' : '🔊' }
$('#mute').textContent = sfx.muted ? '🔇' : '🔊'
showTitle()
