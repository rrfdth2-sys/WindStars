// Original high-quality production entry. External input only. Keep test output in a new directory.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync as read, writeFileSync as write, appendFileSync as append, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'

const [base, out] = process.argv.slice(2, 4).map((x) => resolve(x))
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
const emit = (name, bytes) => write(join(out, name), bytes, { flag: 'wx', mode: 0o600 })
const launcher = join(base, 'play.mjs')
const identity = {
  commit: '63de75b59f15aaf1cebbc80daa60313360e010ab',
  web: 'c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06',
  launcher: '647b797d0bbc33dfe15cd4480c93fc97de7715c207150233fbe2c34b4179c749',
  model: 'cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826',
  runtime: 'a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99',
}
const variant='Quad'
identity.parent=identity.commit
identity.commit='dcc47be9d6c7a30ff1467c9febf69632a9633967'
identity.web='01f37f28c3a75cd0cd1179f24f0bf39033cd682602745a1e5342adce8bacf1ce'
identity.launcher='34cfde9a9b015bdba1ceb5044a5eb520c765fe50b3fd61458756f27d63eb758b'
assert.equal(sha(read(launcher)), identity.launcher)
const host = await import(pathToFileURL(launcher))
assert.equal(host.expected, identity.web)
assert.equal(host.validate().length, 101)
assert.equal(sha(read(join(base, 'web/liora.glb'))), identity.model)
assert.equal(sha(JSON.stringify(host.inventory(join(base, 'runtime')))), identity.runtime)
mkdirSync(out, { mode: 0o700 })
const browser = process.env.CHROMIUM_BIN
const engine = sha(read(browser))
const viewport = { width: 844, height: 390 }
const args = [
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  '--disable-background-networking',
  '--disable-background-timer-throttling',
  '--disable-renderer-backgrounding',
  '--disable-audio-output',
  '--disable-dev-shm-usage',
  '--enable-angle-features=enableParallelCompileAndLink',
]
const { chromium } = createRequire(launcher)('./runtime/index.js')
const launch = chromium.launchPersistentContext.bind(chromium)
chromium.launchPersistentContext = async (dir, opts) => {
  assert.equal(dir, join(out, 'Profile'))
  return launch(dir, { ...opts, hasTouch: true, isMobile: true, locale: 'zh-CN' })
}
const { ctx, page, errors, fresh, seen } = await host.openWorld({
  high: true,
  test: { directory: out, browser, viewport, args },
})
chromium.launchPersistentContext = launch

// A Playwright JSHandle keeps the observer outside the game's objects. Neither frame
// scheduler nor event handlers are replaced. No private instance, save or enemy reads.
function observe() {
  const el = (id) => document.getElementById(id)
  const canvas = el('world')
  const readStep = () => canvas.__p0SealedRead().steps
  const initial = canvas.c03ReadOnly
  const events = [],
    rows = [],
    points = {}
  for (const id of ['stick', 'jump', 'run', 'attack', 'dodge', 'Q', 'E']) {
    const e = el(id),
      rect = e.getBoundingClientRect()
    const x = Math.round(rect.left + rect.width / 2),
      y = Math.round(rect.top + rect.height / 2)
    points[id] = { x, y, w: rect.width, h: rect.height, visible: e.contains(document.elementFromPoint(x, y)) }
  }
  for (const [id, x, y] of [
    ['pan', 538, 146],
    ['end', 453, 146],
  ]) {
    points[id] = { x, y, visible: document.elementFromPoint(x, y) === canvas }
  }
  const start = {
    p: initial.p,
    bones: initial.bones,
    clips: initial.clips,
    skills: initial.courtSkills,
    colliders: initial.colliders,
    bodies: initial.bodies,
    points,
    screen: [innerWidth, innerHeight],
    quality: el('quality').selectedIndex,
    step: readStep(),
    services: JSON.parse(canvas.dataset.m02DualTrains).length,
  }
  const listen = (e) => {
    const b = e.target.closest('button,#stick') || e.target
    const { anim, age } = canvas.c03ReadOnly
    events.push({
      type: e.type,
      source: e.pointerType,
      trusted: e.isTrusted,
      id: e.pointerId,
      control: b.id,
      label: b.getAttribute('aria-label') || b.id,
      x: e.clientX,
      y: e.clientY,
      at: e.timeStamp, received: performance.now(),
      step: readStep(),
      anim,
      age,
      after: rows.length,
    })
  }
  const names = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'lostpointercapture']
  for (const name of names) document.addEventListener(name, listen, { capture: true, passive: true })
  let active = true,
    resolveNext
  function readFrame(ts) {
    if (!active) return
    const step = readStep()
    const { p, anim, action, age, grounded, charge, busy, renderer } = canvas.c03ReadOnly
    const meter = el('charge-meter'),
      toast = el('toast')
    const yard = JSON.parse(canvas.dataset.m02UnifiedYard),
      r = yard.receiver
    const closed =
      !yard.routeGrant && r.closed && r.bufferEnabled && r.bufferSolid && !r.authority && !r.donorMounted
    rows.push({
      n: rows.length + 1,
      buffers: canvas.__p0SealedRead().buffers,
      observed: performance.now(),
      ts,
      step,
      p,
      anim,
      action,
      age,
      grounded,
      charge,
      hp: parseFloat(el('hp').style.width),
      stamina: parseFloat(el('bar').style.width),
      hint: meter.hidden ? '' : meter.textContent,
      hintBox: meter.getClientRects().length > 0,
      toast: toast.textContent,
      toastVisible: Number(getComputedStyle(toast).opacity) > 0.01,
      stick: el('stick').firstElementChild.style.transform,
      q: el('Q').getAttribute('aria-label'),
      e: el('E').getAttribute('aria-label'),
      busy,
      closed,
      quality: el('quality').selectedIndex,
      px: [canvas.width, canvas.height],
      renderer,
    })
    if (resolveNext) {
      resolveNext(rows.at(-1))
      resolveNext = null
    }
    requestAnimationFrame(readFrame)
  }
  requestAnimationFrame(readFrame)
  return {
    start,
    rows,
    events,
    step: readStep,
    next: (n) => {
      if (rows.length > n) return rows.at(-1)
      return new Promise((ok, fail) => {
        const timer = setTimeout(() => fail(new Error('No new displayed frame for 180 s')), 180000)
        resolveNext = (v) => {
          clearTimeout(timer)
          ok(v)
        }
      })
    },
    end: () => {
      active = false
      for (const name of names) document.removeEventListener(name, listen, true)
      return { start, rows, events }
    },
  }
}
let trace,
  failure = null,
  last,
  phase = 'begin'
const observations = [],
  shots = {},
  pending = []
const log = (tag, data) => {
  const row = { tag, step: last?.step, phase, data }
  observations.push(row)
  console.log(JSON.stringify(row))
  append(join(out, 'steps.jsonl'), JSON.stringify(row) + '\n')
}
try {
  assert(fresh && page.url() === host.entry && seen.has('liora.glb'))
  const cdp = await ctx.newCDPSession(page)
  trace = await page.evaluateHandle(observe)
  const start = await trace.evaluate((t) => t.start)
  const pts = start.points
  log('world', start)
  assert(start.bones === 65 && start.clips.length === 28 && start.skills && start.quality === 2)
  assert(start.colliders === 19636 && start.services === 3 && Math.hypot(start.p[0], start.p[2] - 115) < 0.1)
  assert(
    Object.values(pts).every((p) => p.visible),
    'Control obscured',
  )
  const screen = async (key) => {
    const first = await trace.evaluate((t) => t.step())
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true })
    const end = await trace.evaluate((t) => t.step())
    const bytes = Buffer.from(data, 'base64')
    emit(key + '.png', bytes)
    shots[key] = { first, end, sha256: sha(bytes), bytes: bytes.length }
    log('screen', [key, first, end])
  }
  function snapshot(key) {
    if (!(key in shots)) {
      shots[key] = null
      pending.push(
        screen(key).catch((err) => {
          log('screen-error', key)
          return false
        }),
      )
    }
  }
  async function next() {
    const f = await trace.evaluate((t, n) => t.next(n), last?.n || 0)
    const prev = last
    last = f
    if (!prev || prev.anim !== f.anim || prev.hint !== f.hint || prev.hp !== f.hp || f.n % 10 === 0)
      log('display', [f.anim, +f.age.toFixed(3), f.p.map((x) => +x.toFixed(2)), f.hp, f.hint])
    if(f.anim==='slash4')snapshot('four')
    assert(f.quality === 2 && !f.busy && f.closed && f.renderer.calls > 0 && f.buffers.length===2 && f.buffers.every(Boolean))
    return f
  }
  async function wait(label, test, limit = 25) {
    phase = label
    for (let i = 0; i < limit; i++) if (test(await next())) return true
    log('unseen', label)
    return false
  }
  const ticks = (name, count) => wait(name, (f) => --count <= 0, count)
  const point = (name, id, dx = 0, dy = 0) => ({ x: pts[name].x + dx, y: pts[name].y + dy, id })
  async function touch(type, ...touchPoints) {
    await cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  }
  const down = (...p) => touch('touchStart', ...p)
  const move = (...p) => touch('touchMove', ...p)
  const up = () => touch('touchEnd')
  async function tap(name) {
    log('tap', name)
    const { x, y } = pts[name]
    await page.touchscreen.tap(x, y)
  }
  async function radar(key) {
    const [step, data] = await trace.evaluate((t) => [
      t.step(),
      document.getElementById('radar').toDataURL('image/png'),
    ])
    const bytes = Buffer.from(data.split(',')[1], 'base64')
    shots[key] = { first: step, end: step, sha256: sha(bytes), bytes: bytes.length, radar: true }
    emit(key + '.png', bytes)
  }
  const stick = point('stick', 1),
    forward = point('stick', 1, 0, -Math.round(0.38 * pts.stick.h))
  const pan = point('pan', 2),
    end = point('end', 2),
    run = point('run', 3),
    jump = point('jump', 4)
  await ticks('settle', 3)
  await radar('north')
  await down(stick)
  await move({ ...stick, x: stick.x + 2 })
  await ticks('neutral', 3)
  await down(stick, pan)
  await move(stick, end)
  await ticks('pan', 5)
  await radar('turned')
  await move(forward, end)
  await wait('move', (f) => f.anim === 'run', 8)
  await down(forward, end, run)
  // Approach the same lip with user controls, leave time for browser touch dispatch.
  await wait('sprint', (f) => f.p[2] <= 108.9 || f.anim==='glide' || f.anim==='swim', 11)
  await down(forward, end, run, jump)
  const distance = (f) => Math.hypot(f.p[0] + 10, f.p[2] - 93)
  await wait('approach', (f) => distance(f) < 6.7 || f.hp < 100, 30)
  await up()
  if(last.anim==='glide'){await tap('jump')}
  await wait('stop', (f) => f.grounded && !f.stick || f.anim==='swim', 18)
  await ticks('brake', 2)
  const approach = last
  log('range-to-spawn', distance(approach))
  if (distance(last) > 8.4 && last.hp === 100) {
    await down(forward)
    await wait('walk-closer', (f) => distance(f) < 5 || f.hp < 100, 18)
    await up()
  }
  if (last.hp === 100 && last.grounded) {
    await down(point('attack', 5))
    await wait('charge-interruption', (f) => f.hp < 100, 24)
    if (last.hp === 100) await touch('touchCancel')
    else await up()
  }
  if (last.hp === 100 && distance(last) > 2.2) {
    await down(forward)
    await wait('close', (f) => distance(f) < 2.1 || f.hp < 100, 15)
    await up()
  }
  if (last.hp === 100) await wait('opponent', (f) => f.hp < 100, 14)
  if(last.hp<100 && !last.grounded)await wait('ground', f=>f.grounded, 6)
  if (last.hp < 100 && last.grounded) {
    log('real-contact', last.hp)
    if (last.anim === 'hit') await wait('recover', (f) => f.anim !== 'hit' && f.grounded, 10)
    phase = 'duel'
    await tap('attack')
    for (let i = 1; i <= 3; i++) {
      const admitted = await wait(
        'link-' + i,
        (f) => f.anim === 'slash' + i && Math.round(f.age * 60) >= [0, 9, 10, 12][i],
        9,
      )
      if (!admitted) break
      await tap('attack')
    }
    await wait('finish', (f) => f.anim === 'idle' && f.grounded, 18)
  } else log('duel-NOT-RUN', 'No observed incoming hit')
  if(last.hp>=100)log('no-contact',last.anim)
  if(!last.grounded || last.anim!=='idle')await wait('settled',f=>f.grounded && f.anim==='idle',8)
  if(last.grounded && last.anim==='idle'){
  // An interrupted long hold may extinguish the meter, never release a charged cut.
  await down(point('attack', 6))
  await wait('hold', (f) => f.charge >= 1 || f.anim === 'hit', 9)
  await touch('touchCancel')
  await ticks('cancel', 6)
  await tap('attack')
  if (await wait('slash-withdraw', (f) => f.anim === 'slash1' && f.age >= 0.19, 7)) {
    await tap('dodge')
    await wait('withdraw', (f) => f.anim === 'dodge', 6)
  }
  await wait('reset', (f) => f.anim === 'idle' && f.grounded, 12)
  await tap('Q')
  if (await wait('drive-window', (f) => f.anim === 'lunge' && f.age >= 0.33, 8)) {
    await tap('dodge')
    await wait('drive-cancel', (f) => f.anim === 'dodge', 7)
  }
  await wait('end',f=>f.anim==='idle' && f.grounded,10)
  }else log('cancel-NOT-RUN','No idle ground')
  // Observe an ordinary quick two-finger tap. No change to clocks, drain,
  // input handlers, render scheduling, throttling or the game world.
  await Promise.all(pending)
  await ticks('quiet',3)
  if(last.grounded && last.anim==='idle' && !last.stick){
    phase='direction'
    log('direction-start',last.p)
    await Promise.all([down(point('stick',8,42,0),point('dodge',9)),up()])
    await ticks('direction',8)
    log('direction-end',last.p)
  }else log('direction-NOT-RUN','No idle ground')
} catch (err) {
  failure = String(err).split('\n')[0]
  log('error', failure)
} finally {
  try {
    await Promise.all(pending)
    const record = trace ? await trace.evaluate((t) => t.end()) : {}
    const result = {
      variant,
      identity,
      engine,
      entry: host.entry,
      viewport,
      fresh,
      loaded: seen.size,
      driver: sha(read(fileURLToPath(import.meta.url))),
      ...record,
      test: "fresh-production-quad",
      observations,
      shots,
      failure,
      errors,
    }
    emit('record.json', JSON.stringify(result, null, 2) + '\n')
    console.log(
      'Recorded',
      record.rows?.length,
      'events',
      record.events?.length,
      'shots',
      Object.keys(shots),
      'errors',
      errors.length,
    )
    assert(!failure && !errors.length)
  } finally {
    await ctx.close()
  }
}
