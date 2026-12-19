import { $, rng, store, sfx, buzz, offline, installButton } from '../shared/core.js'
import { CLASSES, COMPANIONS, FOES, CHAPTERS, HINTS, EVENTS } from './story.js'

offline('../')
installButton($('#install'))
const save = store('ember-road')
const app = $('#app')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])
const STEPS = 6
let G = null, C = null, R = rng()

function persist() { if (G) save.set('run', G) }
function reseed(x = 0) { R = rng(G.seed + G.ch * 1000 + G.step * 37 + x) }
function newRun(cls) {
  const k = CLASSES[cls]
  G = { cls, hp: k.hp, maxHp: k.hp, atk: k.atk, def: k.def, lvl: 1, xp: 0, gold: 20, food: 6, oil: 6, potions: 1, bombs: 0, party: {}, ch: 0, step: 0, flags: { kind: 0, cruel: 0 }, seen: [], seed: (Math.random() * 2 ** 31) | 0, options: null, lost: [] }
  persist()
  chapterIntro()
}

// ---------- shared UI ----------
function hud() {
  const comp = Object.entries(G.party).map(([id, p]) => `<span>${COMPANIONS[id].icon} ${p.hp}/${p.maxHp}</span>`).join('')
  return `<div class="hud">
    <span>${CLASSES[G.cls].icon} <b>${G.hp}/${G.maxHp}</b></span>${comp}
    <span>🍞 <b class="${G.food <= 1 ? 'warn' : ''}">${G.food}</b></span><span>🛢️ <b class="${G.oil <= 1 ? 'warn' : ''}">${G.oil}</b></span><span>🪙 <b>${G.gold}</b></span>
    <span class="sm">Lv${G.lvl} ⚔️${G.atk} 🛡${G.def} 🧪${G.potions} 💣${G.bombs}</span></div>`
}
function screen(inner, cls = '') {
  app.innerHTML = `<div class="screen ${cls}" style="--chbg:${CHAPTERS[Math.min(G?.ch ?? 0, 3)].bg}">${inner}</div>`
  app.firstChild.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' })
}
function page(title, text, buttons) {
  screen(`${G ? hud() : ''}<div class="page"><h2>${esc(title)}</h2><p class="prose">${text}</p><div class="choices">${buttons}</div></div>`)
}
function onChoices(handlers) { app.querySelectorAll('[data-c]').forEach((b) => b.onclick = () => { sfx.click(); handlers[+b.dataset.c]() }) }
function btn(i, label, note = '', disabled = false) { return `<button class="choice" data-c="${i}" ${disabled ? 'disabled' : ''}><b>${label}</b>${note}</button>` }

// ---------- journey ----------
function chapterIntro() {
  const ch = CHAPTERS[G.ch]
  screen(`<div class="page center"><div class="chap">Chapter ${G.ch + 1}</div><h1>${ch.name}</h1><p class="prose">${esc(ch.intro)}</p><button class="btn" id="go">Set out</button></div>`, 'intro')
  $('#go').onclick = () => { sfx.click(); road() }
}
function makeOptions() {
  reseed(1)
  if (G.step >= STEPS) return [{ type: 'boss', hint: 'The road ends at something waiting for you.' }]
  const n = R.chance(0.4) ? 3 : 2
  const types = []
  const pool = [{ t: 'fight', w: 38 }, { t: 'event', w: 40 }, { t: 'camp', w: 14 }]
  if (G.step === 3) types.push('town')
  while (types.length < n) { const t = R.weighted(pool).t; if (!(t === 'camp' && types.includes('camp'))) types.push(t) }
  return R.shuffle(types).map((t) => ({ type: t, hint: R.pick(HINTS[t]) }))
}
const NODE_ICON = { fight: '⚔️', event: '❔', camp: '⛺', town: '🏘️', boss: '☠️' }
function road() {
  if (!G.options) { G.options = makeOptions(); persist() }
  const dark = G.oil <= 0
  const track = Array.from({ length: STEPS + 1 }, (_, i) => `<span class="${i < G.step ? 'done' : i === G.step ? 'now' : ''}">${i === STEPS ? '☠️' : '●'}</span>`).join('')
  const opts = G.options.map((o, i) => {
    const showType = !dark || G.flags.scouted || o.type === 'boss'
    return `<button class="road" data-c="${i}"><span class="ricon">${showType ? NODE_ICON[o.type] : '❓'}</span><span>${dark && o.type !== 'boss' ? 'Something in the dark.' : esc(o.hint)}</span></button>`
  }).join('')
  screen(`${hud()}<div class="page"><div class="chap">${CHAPTERS[G.ch].name}</div><div class="track">${track}</div>
    <p class="prose">${dark ? 'Your lantern is dry. Only the Ember\'s own faint glow shows the way, and the dark shows itself back.' : G.step === 0 ? 'The road begins.' : 'The road forks.'}</p>
    <div class="choices">${opts}</div>
    <div class="row small"><button class="btn ghost small" id="use-potion" ${G.potions && G.hp < G.maxHp ? '' : 'disabled'}>Drink potion</button></div></div>`)
  app.querySelectorAll('[data-c]').forEach((b) => b.onclick = () => { sfx.step(); travel(G.options[+b.dataset.c]) })
  $('#use-potion').onclick = () => { G.potions--; G.hp = Math.min(G.maxHp, G.hp + 18); sfx.pickup(); persist(); road() }
}
function travel(o) {
  const msgs = []
  if (o.type !== 'boss') {
    G.food -= 1
    if (G.food < 0) { G.food = 0; hurtAll(4); msgs.push('Hunger gnaws at all of you (−4 HP).') }
    const useOil = !G.party.mott || G.step % 2 === 0
    if (useOil) G.oil = Math.max(0, G.oil - 1)
  }
  G.step++
  G.options = null
  G.node = o.type
  persist()
  if (G.hp <= 0) return gameOver('starved on the road')
  reseed(2)
  const pre = msgs.length ? `<p class="note">${msgs.join(' ')}</p>` : ''
  if (o.type === 'fight') {
    const ch = CHAPTERS[G.ch]
    const group = [...R.pick(ch.foes)]
    if (G.oil <= 0) group.push(R.pick(ch.foes)[0])
    fight(group, pre)
  } else if (o.type === 'event') event(pre)
  else if (o.type === 'camp') camp(pre)
  else if (o.type === 'town') town(pre)
  else if (o.type === 'boss') bossIntro()
}
function hurtAll(n) { G.hp -= n; for (const p of Object.values(G.party)) p.hp = Math.max(1, p.hp - n) }
function healAll(n) { G.hp = Math.min(G.maxHp, G.hp + n); for (const p of Object.values(G.party)) p.hp = Math.min(p.maxHp, p.hp + n) }
function join(id) { const c = COMPANIONS[id]; G.party[id] = { hp: c.hp, maxHp: c.hp, atk: c.atk }; sfx.power() }
function gainXp(n) {
  G.xp += n
  let ups = 0
  while (G.xp >= G.lvl * 12) { G.xp -= G.lvl * 12; G.lvl++; G.maxHp += 5; G.hp += 5; G.atk += 1; for (const p of Object.values(G.party)) { p.maxHp += 3; p.hp += 3; p.atk += (G.lvl % 2) } ups++ }
  if (ups) sfx.power()
  return ups
}
const api = () => ({
  chance: (p) => R.chance(p), join, healAll, hurtAll,
  hurt: (n) => { G.hp -= n },
  xp: (n) => gainXp(n),
})

function event(pre = '') {
  const pool = EVENTS.filter((e) => G.ch >= e.ch[0] && G.ch <= e.ch[1] && !(e.once && G.seen.includes(e.id)) && (!e.req || e.req(G)) && !G.recent?.includes(e.id))
  const ev = R.pick(pool.length ? pool : EVENTS.filter((e) => !e.once))
  G.seen.push(ev.id); G.recent = [...(G.recent || []).slice(-4), ev.id]
  const text = typeof ev.text === 'function' ? ev.text(G) : ev.text
  page(ev.title, pre + esc(text), ev.choices.map((c, i) => btn(i, esc(c.label), '', c.req && !c.req(G))).join(''))
  onChoices(ev.choices.map((c) => () => {
    const res = c.run(G, api())
    const r = typeof res === 'string' ? { text: res } : res
    persist()
    if (G.hp <= 0) return gameOver(`fell at ${ev.title}`)
    if (r.fight) { page(ev.title, esc(r.text), btn(0, 'Fight!')); onChoices([() => fight(r.fight)]); return }
    page(ev.title, esc(r.text), btn(0, 'Continue'))
    onChoices([() => road()])
  }))
}
function camp(pre = '') {
  page('Camp', pre + 'You find shelter and get a fire going from the Ember\'s glow. For a little while, nothing is hunting you.',
    btn(0, 'Rest', 'Everyone heals 35% of max HP.') + btn(1, 'Forage', `Find ${G.party.bram ? 3 : 2} food.`) + btn(2, 'Tend the lantern', 'Render fat into 2 oil. Costs 1 food.', G.food < 1))
  onChoices([
    () => { healAll(Math.ceil(G.maxHp * 0.35)); finishNode('You sleep. You wake a little more whole.') },
    () => { G.food += G.party.bram ? 3 : 2; finishNode(G.party.bram ? 'Bram flushes out a rabbit and you find roots besides.' : 'Roots, a bird\'s nest, a tin of beans in a ruin.') },
    () => { G.food -= 1; G.oil += 2; finishNode('Smoky, smelly, and it will burn.') },
  ])
}
function finishNode(text) { persist(); page('Camp', esc(text), btn(0, 'Move on')); onChoices([() => road()]) }
function town(pre = '') {
  const items = [
    { l: '3 food', p: 12, f: () => { G.food += 3 } },
    { l: '3 oil', p: 15, f: () => { G.oil += 3 } },
    { l: 'Potion (heal 18)', p: 18, f: () => { G.potions++ } },
    { l: 'Bomb (8 to all foes)', p: 15, f: () => { G.bombs++ } },
    { l: 'Whetstone: +2 attack', p: 40, f: () => { G.atk += 2 } },
    { l: 'Mail: +1 defense', p: 40, f: () => { G.def += 1 } },
    { l: 'Inn: heal everyone fully', p: 15, f: () => healAll(999) },
  ]
  const draw = () => {
    page('A walled village', pre + 'Shutters crack open as your light passes. Trade is slow at the end of the world, but it is trade.',
      items.map((it, i) => btn(i, `${it.l} — ${it.p} gold`, '', G.gold < it.p)).join('') + btn(items.length, 'Leave'))
    pre = ''
    onChoices([...items.map((it) => () => { G.gold -= it.p; it.f(); sfx.coin(); persist(); draw() }), () => road()])
  }
  draw()
}

// ---------- combat ----------
function scaleFoe(id) {
  const f = FOES[id], m = 1 + G.ch * 0.08
  return { id, ...f, hp: Math.round(f.hp * m), maxHp: Math.round(f.hp * m), atk: f.atk, charge: 0, uid: Math.random() }
}
function fight(group, pre = '', boss = false) {
  C = { enemies: group.map(scaleFoe), cd: 0, guard: false, busy: false, boss, log: pre ? pre.replace(/<[^>]+>/g, '') : '' }
  if (boss && G.ch === 1 && G.flags.motherSecret) C.enemies[0].healer = false
  if (boss && G.ch === 2 && G.flags.knightFreed) { const s = C.enemies[0]; s.hp = Math.round(s.hp * 0.7); C.log = 'The Sentinel hesitates at Dame Orra\'s name. Its armour has a crack in it now.' }
  if (boss && G.ch === 2 && G.flags.automaton) C.enemies.forEach((e) => { e.atk -= 1 })
  if (boss && G.ch === 3 && G.flags.hollisSpared) { C.log = 'A gunshot! Red Hollis and his gang burst from an alley. "Told you I\'d pay you back!"'; C.enemies.forEach((e) => { e.hp -= 20 }) }
  if (boss && G.ch === 3 && G.flags.soldiers) { C.log += ' Archers on the wall loose a volley!'; C.enemies.forEach((e) => { e.hp -= 15 }) }
  C.enemies.forEach((e) => { e.hp = Math.max(1, e.hp) })
  for (const e of C.enemies) planIntent(e)
  renderFight()
}
function partyList() { return [{ id: 'hero', name: 'You', icon: CLASSES[G.cls].icon, get hp() { return G.hp }, set hp(v) { G.hp = v }, maxHp: G.maxHp }, ...Object.entries(G.party).map(([id, p]) => ({ id, name: COMPANIONS[id].name, icon: COMPANIONS[id].icon, ref: p, get hp() { return p.hp }, set hp(v) { p.hp = v }, maxHp: p.maxHp }))] }
function planIntent(e) {
  const hurt = C.enemies.find((o) => o.hp < o.maxHp * 0.5)
  if (e.charge === 1) { e.intent = { k: 'smash', dmg: e.atk * 2 }; return }
  if (e.healer && hurt && R.chance(0.45)) { e.intent = { k: 'heal', target: hurt.uid }; return }
  if (e.heavy && R.chance(0.3)) { e.intent = { k: 'charge' }; return }
  const party = partyList(), t = R.pick(party)
  e.intent = { k: 'atk', dmg: e.atk, target: t.id, times: e.fast && R.chance(0.35) ? 2 : 1 }
}
function intentHtml(e) {
  const it = e.intent
  if (it.k === 'atk') { const t = partyList().find((p) => p.id === it.target); return `🗡️${it.dmg}${it.times > 1 ? '×2' : ''} → ${t ? t.icon : ''}` }
  if (it.k === 'smash') return '💥' + it.dmg + ' → you'
  if (it.k === 'charge') return '⏳ winding up'
  if (it.k === 'heal') return '✚ heal'
  return ''
}
function renderFight(sel = null) {
  const k = CLASSES[G.cls]
  const enemies = C.enemies.map((e) => `<div class="foe ${sel === 'target' ? 'targetable' : ''}" data-e="${e.uid}"><div class="intent">${intentHtml(e)}</div><div class="ficon">${e.icon}</div><div class="fname">${e.name}</div><div class="bar"><div style="width:${Math.max(0, e.hp / e.maxHp * 100)}%"></div><span>${Math.max(0, e.hp)}/${e.maxHp}</span></div></div>`).join('')
  const party = partyList().map((p) => `<div class="ally" data-p="${p.id}"><div class="ficon sm">${p.icon}</div><div class="bar g"><div style="width:${Math.max(0, p.hp / p.maxHp * 100)}%"></div><span>${Math.max(0, p.hp)}/${p.maxHp}</span></div>${p.id === 'hero' && C.guard ? '<small>🛡 guarding</small>' : ''}</div>`).join('')
  const busy = C.busy
  screen(`${hud()}<div class="fight"><div class="foes">${enemies}</div><div class="log" id="log">${esc(C.log)}</div><div class="allies">${party}</div>
    <div class="actions">
      <button class="act" data-a="atk" ${busy ? 'disabled' : ''}>⚔️ Attack</button>
      <button class="act" data-a="skill" ${busy || C.cd > 0 ? 'disabled' : ''}>✨ ${k.skill.name}${C.cd ? ` (${C.cd})` : ''}</button>
      <button class="act" data-a="guard" ${busy ? 'disabled' : ''}>🛡 Guard</button>
      <button class="act" data-a="potion" ${busy || !G.potions ? 'disabled' : ''}>🧪 Potion ${G.potions}</button>
      <button class="act" data-a="bomb" ${busy || !G.bombs ? 'disabled' : ''}>💣 Bomb ${G.bombs}</button>
    </div>${sel === 'target' || sel === 'skill-target' ? '<p class="hint">Tap a foe</p>' : ''}</div>`, 'fightscreen')
  app.firstChild.getAnimations().forEach((a) => a.cancel())
  app.querySelectorAll('.act').forEach((b) => b.onclick = () => action(b.dataset.a))
  app.querySelectorAll('.foe').forEach((el) => el.onclick = () => { if (pending) { const e = C.enemies.find((x) => String(x.uid) === el.dataset.e); const f = pending; pending = null; f(e) } })
}
let pending = null
function dmgCalc(atk, def) { return Math.max(1, atk + R.int(-1, 1) - def) }
function float(sel, text, color) {
  const el = app.querySelector(sel); if (!el) return
  const r = el.getBoundingClientRect(), f = document.createElement('div')
  f.className = 'float'; f.textContent = text; f.style.color = color
  f.style.left = r.left + r.width / 2 + 'px'; f.style.top = r.top + r.height * 0.3 + 'px'
  document.body.appendChild(f)
  f.animate([{ transform: 'translate(-50%,0) scale(1.4)', opacity: 1 }, { transform: 'translate(-50%,-46px)', opacity: 0 }], { duration: 750, easing: 'ease-out' }).onfinish = () => f.remove()
  el.animate([{ transform: 'none' }, { transform: 'translateX(-6px)', filter: 'brightness(2)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], { duration: 220 })
}
function hitFoe(e, n) {
  e.hp -= n
  float(`[data-e="${e.uid}"]`, '-' + n, '#fff'); sfx.hit(); buzz(10)
}
function action(a) {
  if (C.busy) return
  if (a === 'atk') { renderFight('target'); pending = (e) => { hitFoe(e, dmgCalc(G.atk, e.def)); afterHero() }; return }
  if (a === 'skill') {
    C.cd = CLASSES[G.cls].skill.cd + 1
    if (G.cls === 'knight') { for (const e of C.enemies) hitFoe(e, dmgCalc(G.atk, e.def)); sfx.swing(); return afterHero() }
    if (G.cls === 'witch') { for (const e of C.enemies) hitFoe(e, 10 + Math.floor(G.lvl / 2)); sfx.boom(); return afterHero() }
    renderFight('target'); pending = (e) => { hitFoe(e, dmgCalc(G.atk * 3, e.def)); sfx.kill(); afterHero() }; return
  }
  if (a === 'guard') { C.guard = true; sfx.block(); return afterHero() }
  if (a === 'potion') {
    const worst = partyList().sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0]
    G.potions--; worst.hp = Math.min(worst.maxHp, worst.hp + 18); float(`[data-p="${worst.id}"]`, '+18', '#7dffb0'); sfx.pickup(); return afterHero()
  }
  if (a === 'bomb') { G.bombs--; for (const e of C.enemies) hitFoe(e, 8); sfx.boom(); return afterHero() }
}
async function afterHero() {
  C.busy = true
  await reap()
  if (!C.enemies.length) return victory()
  renderFight()
  await sleep(380)
  // companions
  for (const [id, p] of Object.entries(G.party)) {
    if (!C.enemies.length) break
    if (id === 'bram') { const e = R.pick(C.enemies); hitFoe(e, dmgCalc(p.atk, e.def)); C.log = 'Bram bites!' }
    if (id === 'corvo') { for (let i = 0; i < 2; i++) { const e = [...C.enemies].sort((a, b) => a.hp - b.hp)[0]; if (e) hitFoe(e, dmgCalc(p.atk - 1, e.def)) } C.log = 'Corvo looses two arrows.' }
    if (id === 'mott') { for (const e of C.enemies) hitFoe(e, 3); C.log = 'Mott throws something that sparks and bangs.' }
    if (id === 'ilse') {
      const worst = partyList().sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0]
      if (worst.hp < worst.maxHp * 0.65) { worst.hp = Math.min(worst.maxHp, worst.hp + 7); float(`[data-p="${worst.id}"]`, '+7', '#7dffb0'); C.log = 'Ilse prays, and a wound closes.' }
      else { const e = R.pick(C.enemies); hitFoe(e, dmgCalc(p.atk, e.def)); C.log = 'Ilse swings her candlestick.' }
    }
    await reap()
    const lg = $('#log'); if (lg) lg.textContent = C.log
    await sleep(320)
  }
  if (!C.enemies.length) return victory()
  // enemies
  for (const e of [...C.enemies]) {
    const it = e.intent
    if (it.k === 'charge') { e.charge = 1; C.log = `${e.name} gathers itself for a huge blow!` }
    else if (it.k === 'heal') { const t = C.enemies.find((o) => o.uid === it.target) || e; t.hp = Math.min(t.maxHp, t.hp + 10); float(`[data-e="${t.uid}"]`, '+10', '#7dffb0'); C.log = `${e.name} mends ${t === e ? 'itself' : t.name}.` }
    else {
      const times = it.times || 1
      for (let i = 0; i < times; i++) {
        let target = it.k === 'smash' ? 'hero' : it.target
        if (C.guard && G.cls === 'knight') target = 'hero'
        const t = partyList().find((p) => p.id === target) || partyList()[0]
        let d = dmgCalc(it.dmg, t.id === 'hero' ? G.def : 0)
        if (t.id === 'hero' && C.guard) d = Math.ceil(d / 2)
        t.hp -= d
        float(`[data-p="${t.id}"]`, '-' + d, '#ff6b7a'); sfx.hurt(); buzz(it.k === 'smash' ? 80 : 30)
        app.querySelector('.fight')?.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${it.k === 'smash' ? 8 : 4}px,2px)` }, { transform: 'none' }], { duration: 180 })
        C.log = it.k === 'smash' ? `${e.name} SMASHES ${t.name}!` : `${e.name} hits ${t.name}.`
        e.charge = 0
        await sleep(240)
      }
    }
    // fallen allies
    for (const [id, p] of Object.entries(G.party)) if (p.hp <= 0) { delete G.party[id]; G.lost.push(id); C.log = `${COMPANIONS[id].name} falls, and does not get up.`; sfx.lose() }
    if (G.hp <= 0) { C = null; return gameOver(`was slain by ${e.name}`) }
    const lg = $('#log'); if (lg) lg.textContent = C.log
    await sleep(200)
  }
  for (const e of C.enemies) planIntent(e)
  C.guard = false
  if (C.cd > 0) C.cd--
  C.busy = false
  persist()
  renderFight()
}
async function reap() {
  const dead = C.enemies.filter((e) => e.hp <= 0)
  if (!dead.length) return
  C.enemies = C.enemies.filter((e) => e.hp > 0)
  sfx.kill()
  for (const e of dead) { const el = app.querySelector(`[data-e="${e.uid}"]`); el && el.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.5) rotate(15deg)' }], { duration: 300, fill: 'forwards' }); C.xp = (C.xp || 0) + Math.ceil(e.maxHp / 3) }
  await sleep(280)
}
function victory() {
  const boss = C.boss, xp = C.xp || 5
  const gold = Math.round(R.int(6, 14) * (boss ? 4 : 1) * (G.cls === 'thief' ? 1.3 : 1))
  const food = R.chance(0.35) ? 1 : 0
  C = null
  G.gold += gold; G.food += food
  const ups = gainXp(xp)
  sfx.win()
  persist()
  if (boss) return afterBoss(gold)
  page('Victory', `+${gold} gold${food ? ', +1 food' : ''}, +${xp} XP.${ups ? ` <b>Level ${G.lvl}!</b> Stronger, tougher.` : ''}`, btn(0, 'Onward'))
  onChoices([() => road()])
}

// ---------- bosses & endings ----------
function bossIntro() {
  const ch = G.ch
  if (ch === 0) {
    page('Red Hollis', `A man in a red coat sits on a heap of stolen crates, a gang around him. "That lantern," he says, "would buy me a kingdom."${G.flags.hollisRespect ? ' He squints. "You\'re the one who used my name at the bridge. Ha! Brass. I\'ll fight you myself, fair and square."' : ''}`,
      btn(0, 'Fight'))
    return onChoices([() => fight(G.flags.hollisRespect ? ['hollis'] : CHAPTERS[0].boss, '', true)])
  }
  if (ch === 1) { page('The Mire Mother', 'The water rises into a shape, a toad the size of a house, with a crown of reeds and a hundred eggs glistening on its back.' + (G.flags.motherSecret ? ' You remember Gammer\'s words: burn the eggs, and she cannot heal.' : ''), btn(0, 'Fight')); return onChoices([() => fight(CHAPTERS[1].boss, '', true)]) }
  if (ch === 2) { page('The Last Sentinel', 'At the top of the pass, a stone giant kneels across the road. It rises as you approach. "NONE PASS," it grinds. "BY ORDER OF A KING WHO IS DEAD."', btn(0, 'Fight')); return onChoices([() => fight(CHAPTERS[2].boss, '', true)]) }
  page('The Hollow Herald', 'Before the city gate, a tall thing with a trumpet for a face. Behind it, a crowd of hollow shapes. It turns toward your light and plays a note that makes the Ember flicker.', btn(0, 'Protect the flame'))
  onChoices([() => fight(CHAPTERS[3].boss, '', true)])
}
function afterBoss() {
  if (G.ch === 0) {
    page('Hollis kneels', 'Red Hollis is on his knees, bleeding, laughing. "Well. Go on, then. Everyone else wants me dead."',
      btn(0, 'Spare him', '"Go home, Hollis."') + btn(1, 'End him', 'The road will be safer.'))
    return onChoices([() => { G.flags.hollisSpared = 1; G.flags.kind++; nextChapter('He stares at you a long time. "I owe you one, lantern-bearer." He limps off into the ash.') },
      () => { G.flags.cruel++; G.gold += 40; nextChapter('It is quick. His gang scatters, leaving 40 gold of loot behind.') }])
  }
  if (G.ch === 3) return ending()
  nextChapter(G.ch === 1 ? 'The Mother sinks back into the black water. The wood is silent, and then, for the first time in a year, a bird sings.' : 'The Sentinel falls to its knees and bows its great head. "PASS," it says, and then is still.')
}
function nextChapter(text) {
  page('The way opens', esc(text) + ' You rest a while before going on.', btn(0, 'Continue'))
  onChoices([() => { healAll(Math.ceil(G.maxHp * 0.5)); G.ch++; G.step = 0; G.options = null; persist(); chapterIntro() }])
}
function ending() {
  const opts = [btn(0, 'Climb the tower and light the great lamp', 'What you came to do.')]
  const fns = [() => epilogue('lamp')]
  if (G.party.ilse) { opts.push(btn(1, 'Give the Ember to Ilse', 'She was always braver than you.')); fns.push(() => epilogue('ilse')) }
  opts.push(btn(fns.length, 'Keep the Ember for yourself', 'It is yours. You carried it.')); fns.push(() => epilogue('keep'))
  page('The Last City', 'The gate opens. A million dark windows. At the centre, a tower with a great glass lamp at its peak, cold for a year. The Ember is warm in your hands. It has never felt heavier.', opts.join(''))
  onChoices(fns)
}
function epilogue(kind) {
  const L = []
  if (kind === 'lamp') L.push('You climb the tower and pour the Ember into the great lamp. Light runs down the streets like water. Window after window wakes. Somewhere, a million people look up.')
  if (kind === 'ilse') L.push('Ilse takes the Ember in her bare hands and does not burn. She climbs the tower singing. When the lamp catches, the light is warmer than it ever was before, and she stays to tend it for the rest of her long life.')
  if (kind === 'keep') L.push(G.flags.cruel >= 2 ? 'You turn your back on the city. Behind you the windows stay dark. You are warm, at least, wherever you go, and that has to be enough.' : 'You cannot do it. You walk away with the Ember under your coat. Years later, travellers speak of a lantern-bearer who appears on the darkest roads and lights the way for whoever is lost. Maybe that is enough.')
  if (G.flags.hollisSpared) L.push('Red Hollis becomes captain of the city watch. He is terrible at it, and beloved.')
  if (G.flags.soldiers) L.push('The two deserters tell your story in every tavern in the city, and it gets better each time.')
  if (G.flags.knightFreed) L.push('Dame Orra comes down from the mountain in spring and asks for you by name.')
  if (G.flags.peace) L.push('A carved wooden bird sits on the windowsill of a quiet house near the gate.')
  if (G.flags.automaton) L.push('A small clockwork child stands in the square, waiting for each morning, and every morning it comes.')
  for (const id of Object.keys(G.party)) L.push({ bram: 'Bram grows fat on city scraps and sleeps by your door.', ilse: kind === 'ilse' ? '' : 'Ilse opens a chapel where every candle is lit.', corvo: 'Corvo wins every archery contest for ten years and never once pays for a drink.', mott: 'Mott builds a machine that does something no one understands, and is very happy.' }[id])
  for (const id of G.lost) L.push(`You think of ${COMPANIONS[id].name} often.`)
  const ending = kind === 'keep' ? (G.flags.cruel >= 2 ? 'The Cold Ending' : 'The Wanderer\'s Ending') : kind === 'ilse' ? 'The Keeper\'s Ending' : 'The Dawn Ending'
  const endings = save.get('endings', [])
  if (!endings.includes(ending)) endings.push(ending)
  save.set('endings', endings); save.set('wins', save.get('wins', 0) + 1); save.del('run')
  sfx.win()
  screen(`<div class="page center"><div class="chap">${ending}</div><h1>☀️</h1>${L.filter(Boolean).map((l) => `<p class="prose">${esc(l)}</p>`).join('')}
    <p class="sub">Endings found: ${endings.length}/4 · ${endings.join(', ')}</p><button class="btn" id="go">Walk the road again</button></div>`, 'intro')
  G = null
  $('#go').onclick = title
}
function gameOver(how) {
  save.del('run')
  sfx.lose()
  const r = G; G = null; C = null
  app.innerHTML = `<div class="screen intro"><div class="page center"><h1>🕯️</h1><h2>The flame gutters out</h2><p class="prose">The lantern-bearer ${esc(how)}, in chapter ${r.ch + 1}, ${CHAPTERS[r.ch].name}. Somewhere ahead, a city keeps waiting.</p><button class="btn" id="go">Try again</button></div></div>`
  $('#go').onclick = title
}

// ---------- title ----------
function title() {
  G = null
  const saved = save.get('run', null)
  const endings = save.get('endings', [])
  app.innerHTML = `<div class="screen intro"><div class="page center"><h1 class="logo">EMBER ROAD</h1>
    <p class="prose">The sun went out. You carry the last true flame across a dead kingdom to the Last City. Every road forks. Every choice is remembered.</p>
    <p class="sub">Endings found: ${endings.length}/4</p>
    ${saved ? '<button class="btn" id="cont">Continue journey</button>' : ''}
    <p class="sub">Choose who carries the Ember:</p>
    <div class="choices">${Object.entries(CLASSES).map(([id, k]) => `<button class="choice" data-cls="${id}"><b>${k.icon} ${k.name}</b>${k.note} ${k.hp} HP.</button>`).join('')}</div>
    <button class="btn ghost" id="install2" hidden>Install app</button></div></div>`
  installButton($('#install2'))
  app.querySelectorAll('[data-cls]').forEach((b) => b.onclick = () => { if (saved && !confirm('Abandon your current journey?')) return; sfx.click(); newRun(b.dataset.cls) })
  if (saved) $('#cont').onclick = () => { G = saved; reseed(); if (G.node && G.node !== 'boss' && G.options == null && G.node !== 'done') { /* resume at the road */ } road() }
}
$('#mute').onclick = (e) => { e.currentTarget.textContent = sfx.toggle() ? '🔇' : '🔊' }
$('#mute').textContent = sfx.muted ? '🔇' : '🔊'
title()
