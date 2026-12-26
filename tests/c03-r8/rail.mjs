// Touch-only inspection of the original stationary boarding route. The call
// runs the real empty vehicle. No in-motion rider, schedule or route grant.
import assert from 'node:assert/strict'
export async function play(mode, io) {
  const { record, page, advance, step, hud, gate, stick, tap, end, zoom, drag, point } = io
  const state = async () =>
    page.evaluate(() => JSON.parse(document.querySelector('#world').dataset.m02UnifiedYard))
  const control = (name) => '#m02-unified-yard-controls [data-yard="' + name + '"]'
  const press = async (name) => {
    assert.equal(await page.locator(control(name)).isDisabled(), false, 'disabled ' + name)
    // This panel consumes native trusted clicks. Deliver one browser tap
    // without inserting a CDP round trip between down and up under CPU load.
    // Listen passively so an undelivered tap cannot count as a game failure.
    const key = control(name),
      p = await point(key, 7)
    const prior = await state()
    const bench = prior.dock.bench
    const support = bench
      ? [bench.benchSupported, bench.standSupported, bench.standingClear, bench.torsoClear]
      : null
    await page.locator(key).evaluate((button) => {
      window.wsYardClick = []
      button.addEventListener('click', (event) => window.wsYardClick.push(event.isTrusted), {
        once: true,
        passive: true,
        capture: true,
      })
    })
    await page.touchscreen.tap(p.x, p.y)
    await page.waitForFunction(() => window.wsYardClick.length > 0, null, { polling: 80, timeout: 120000 })
    const result = await page.evaluate(() => window.wsYardClick)
    assert.deepEqual(result, [true])
    record.panelClicks ??= []
    record.panelClicks.push({ name, tick: record.frames.at(-1).tick, trusted: result[0], support })
    console.error('panel-click', name, result[0], support)
  }
  if (mode === 'realtime') {
    // A second check without stepping, seeding Math.random, intercepting skin
    // uploads or requesting any per-object render diagnostic.
    await page.waitForFunction(() => document.querySelector('#world').c03ReadOnly.grounded, null, {
      polling: 100,
    })
    await hud('live-idle')
    await page.evaluate(() => {
      window.liveActions = []
      const read = () => {
        const c = document.querySelector('#world'),
          q = c.c03ReadOnly,
          y = JSON.parse(c.dataset.m02UnifiedYard)
        window.liveActions.push({
          anim: q.anim,
          closed: !y.routeGrant && y.receiver.closed && y.receiver.bufferSolid,
          draws: q.renderer.calls,
        })
        if (window.liveActions.length < 120) requestAnimationFrame(read)
      }
      requestAnimationFrame(read)
    })
    await tap('#attack')
    await page.waitForFunction(() => window.liveActions.some((q) => q.anim === 'slash1'), null, {
      polling: 80,
      timeout: 125000,
    })
    await page.waitForFunction(
      () =>
        window.liveActions
          .slice(window.liveActions.findIndex((q) => q.anim === 'slash1'))
          .some((q) => q.anim === 'idle'),
      null,
      { polling: 150 },
    )
    const actions = await page.evaluate(() => window.liveActions)
    assert(actions.every((q) => q.closed && q.draws > 0))
    gate((await state()).receiver)
    record.marks.push({
      sequence: 'ordinary-rAF',
      states: [...new Set(actions.map((q) => q.anim))],
      readbacks: actions.length,
    })
    return
  }
  await advance(36, 'station')
  const base = await state()
  assert(base.grounded && !base.occupiedAvatar && !base.routeGrant && !base.dock.open && !base.dock.bodyFixed)
  assert(await page.locator(control('deploy')).isDisabled())
  await hud('station-hud')
  if (mode === 'smoke') {
    await tap('#attack')
    assert.equal((await advance(14, 'cut')).anim, 'slash1')
    assert.equal((await advance(56, 'reset')).anim, 'idle')
    return
  }
  const read = async () => {
    const s = await state()
    gate(s.receiver)
    assert.equal(s.routeGrant, false)
    assert.equal(s.mine.id, base.mine.id)
    assert.deepEqual(s.passenger, base.passenger)
    assert.equal(s.dock.serial, base.dock.serial)
    return s
  }
  const until = async (label, test, limit, by = 6, observe) => {
    for (let j = 0; j < limit; j += by) {
      await step(by)
      const s = await read()
      if (j === 0 || (j + by) % 120 === 0)
        console.error('rail-progress', label, j + by, s.status, s.mine.moving, s.occupiedAvatar)
      if (test(s)) return s
      if (observe) await observe(s)
    }
    throw Error('timeout ' + label)
  }
  const mark = async (name, n) => {
    const row = await advance(n, name)
    const s = await read(),
      d = s.dock
    const observation = {
      sequence: name,
      tick: row.tick,
      phase: d.seat.phase,
      revision: d.seat.revision,
      capsule: d.seat.capsule,
      occupied: s.occupiedAvatar,
      fixed: d.bodyFixed,
      plate: d.physicalPlate,
      footing: d.cabinFooting,
      grounded: d.grounded,
      stopped: s.v === 0 && !s.mine.moving,
      visible: !!row.avatar?.length && row.skinCount === 1,
    }
    record.marks.push(observation)
    console.error('rail', name, d.seat.phase, observation.visible)
    return s
  }
  await press('call')
  const arrival = await until(
    'arrival',
    (a) => a.status === 'rider-confirmation' && a.v === 0 && !a.mine.moving,
    1900,
  )
  assert(Math.abs(arrival.s - base.s) > 16 && !arrival.occupiedAvatar)
  await mark('arrival', 6)
  await press('deploy')
  const opened = await mark('open', 6)
  const { dock } = opened
  assert(dock.open && dock.bodyFixed && dock.physicalPlate && opened.v === 0 && !dock.cabinFooting)
  assert(
    dock.bench.benchSupported &&
      dock.bench.standSupported &&
      dock.bench.standingClear &&
      dock.bench.torsoClear,
  )
  assert.deepEqual(opened.mine, arrival.mine)
  const x = dock.sill[0] - dock.edge[0],
    z = dock.sill[2] - dock.edge[2],
    span = Math.hypot(x, z),
    dx = x / span,
    dz = z / span
  assert(span > 0.75 && span < 0.81)
  const along = (p) => (p[0] - dock.edge[0]) * dx + (p[2] - dock.edge[2]) * dz
  const gap = (d) => Math.hypot(d.player[0] - d.bench.stand[0], d.player[2] - d.bench.stand[2])
  const walk = async (direction, test, limit = 390) => {
    let seen = false
    await stick(direction * 0.41 * dx, direction * 0.41 * dz)
    try {
      return await until(
        'walk ' + direction,
        (s) => test(s.dock),
        limit,
        6,
        async (s) => {
          assert(s.dock.open && s.dock.bodyFixed && s.dock.physicalPlate)
          const d = along(s.dock.player)
          if (!seen && d >= 0 && d <= span) {
            seen = true
            await mark(direction > 0 ? 'boarding' : 'exiting', 1)
          }
        },
      )
    } finally {
      await end()
    }
  }
  await walk(1, (d) => d.cabinFooting && along(d.player) > span + 0.22)
  await advance(18)
  let d = (await read()).dock
  assert(d.cabinFooting && d.grounded)
  if (gap(d) > 0.22) {
    const scale = 0.34 / gap(d)
    await stick((d.bench.stand[0] - d.player[0]) * scale, (d.bench.stand[2] - d.player[2]) * scale)
    try {
      await until('bench', (s) => gap(s.dock) < 0.16, 120, 3)
    } finally {
      await end()
    }
    await advance(16)
  }
  d = (await mark('in-cabin', 3)).dock
  assert(gap(d) <= 0.37 && d.cabinFooting && d.grounded)
  await press('sit')
  assert.equal((await mark('sitting', 13)).dock.seat.phase, 'sit')
  const seat = await mark('seated', 21)
  assert.deepEqual(seat.mine, arrival.mine)
  assert(
    seat.occupiedAvatar &&
      seat.dock.seat.phase === 'seated' &&
      !seat.dock.seat.capsule &&
      seat.dock.seat.revision === 1,
  )
  assert(await page.locator(control('retract')).isDisabled())
  await hud('seat-hud')
  await drag(255, -32)
  await zoom(-520)
  const side = await mark('seat-side', 12)
  assert.deepEqual(side.mine, arrival.mine)
  assert(side.occupiedAvatar && side.dock.seat.phase === 'seated')
  // Keep both camera directions even if the game culls the rider in either view.
  for (const [x, y, name] of [
    [320, 40, 'seat-front'],
    [-575, -8, null],
    [-255, 0, 'seat-other'],
  ]) {
    await drag(x, y)
    if (name) {
      const s = await mark(name, 12)
      assert.deepEqual(s.mine, arrival.mine)
      assert(s.occupiedAvatar && s.dock.seat.phase === 'seated' && !s.dock.seat.capsule)
    } else await advance(6)
  }
  await drag(255, 0)
  await zoom(520)
  await advance(12)
  // Compare the same occupied interval without retrying the blocked
  // original stand control. The explicit cut must remain visible in reports.
  if (process.env.C03_STOP_AT_SEAT === '1') {
    record.stopAtSeat = true
    const end = await read()
    assert(end.occupiedAvatar && end.dock.seat.phase === 'seated' && !end.dock.seat.capsule)
    return
  }
  await press('stand')
  assert.equal((await mark('standing', 13)).dock.seat.phase, 'stand')
  const released = await mark('released', 25)
  assert.deepEqual(released.mine, arrival.mine)
  assert(
    !released.occupiedAvatar &&
      released.dock.seat.phase === 'walk' &&
      released.dock.seat.capsule &&
      released.dock.seat.revision === 2,
  )
  assert(released.dock.cabinFooting && released.dock.grounded)
  await walk(-1, (d) => d.grounded && along(d.player) < -0.83 && !d.cabinFooting)
  const outer = await mark('back', 20)
  assert(outer.dock.grounded && !outer.dock.cabinFooting)
  await press('retract')
  const shut = await mark('closed', 6)
  assert.deepEqual(shut.mine, arrival.mine)
  assert(
    !shut.dock.open &&
      !shut.dock.bodyFixed &&
      !shut.dock.physicalPlate &&
      !shut.occupiedAvatar &&
      shut.v === 0,
  )
  assert(shut.dock.bench === null && shut.dock.grounded)
  record.marks.push({
    sequence: 'stationary-boarding',
    rampM: +span.toFixed(3),
    sameVehicle: true,
    deployedAndStowed: true,
    passengerLineUnchanged: true,
    noNewRoute: true,
  })
}
