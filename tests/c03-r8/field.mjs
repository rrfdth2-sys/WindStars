import assert from 'node:assert/strict'
// All actions are actual HUD presses, joystick motions, a wheel and look drag.
// Contact step labels describe the input cadence. HP is tested separately in
// the full native host with a practice target. No enemy is inserted in the app.
export async function play(mode, io) {
  const { record, advance, step, point, tap, down, end, stick, send, zoom, drag, hud } = io
  const expect = (row, name) => assert.equal(row.anim, name, row.label + ' ' + row.anim + ' expected ' + name)
  const contact = [14, 37, 64, 101],
    touches = [0, 23, 48, 75]
  const combo = async (full) => {
    const picks =
      mode === 'aligned'
        ? contact
        : full
          ? [8, 10, 14, 23, 32, 34, 37, 49, 56, 64, 76, 79, 89, 92, 97, 101, 115, 125, 155]
          : [14, 37, 64, 79, 101, 155]
    const label = (k) => 'chain-' + String(k).padStart(3, '0')
    const start = record.frames.at(-1).tick
    const ticks = full
      ? Array.from({ length: 155 }, (_, i) => i + 1)
      : [...new Set([...picks, ...touches.slice(1)])].sort((a, b) => a - b)
    let prev = 0
    for (const n of ticks) {
      if (touches.includes(prev)) await tap('#attack')
      const key = picks.includes(n) ? label(n) : null
      const obs = full ? await step(1, key, true, !!key, n) : await advance(n - prev, key)
      assert.equal(obs.tick, start + n)
      if (full) assert.equal(obs.skinCount, 1, 'skin upload at ' + n)
      if (contact.includes(n)) {
        expect(obs, 'slash' + (contact.indexOf(n) + 1))
        assert(obs.grounded)
      }
      prev = n
    }
    expect(record.frames.at(-1), 'idle')
    record.marks.push({ sequence: 'four-cuts', start, touches, contact, renderEveryStep: full })
  }
  const run = async () => {
    await stick(0, -0.98)
    const a = await advance(33, 'run')
    expect(a, 'run')
    await send('touchMove', await point('#stick', 11, 0, 0.98))
    for (const [dt, name] of [
      [4, 'pivot-start'],
      [6, 'pivot'],
      [22, 'return-run'],
    ])
      await advance(dt, name)
    await end()
    const b = await advance(48, 'recovered')
    expect(b, 'idle')
    const seq = record.frames.slice(record.frames.indexOf(a)).map((f) => f.anim)
    assert(seq.includes('turn') && seq.includes('run'))
    assert(Math.abs(b.p[2] - a.p[2]) > 1)
  }
  const charge = async () => {
    await down('#attack')
    for (const [n, stage] of [
      [31, 1],
      [35, 2],
      [37, 3],
    ]) {
      const row = await advance(n, 'charge-' + stage)
      expect(row, 'charge')
      assert.equal(row.charge, stage)
      assert.equal(row.meter, stage)
    }
    await hud('charge-hud')
    await end()
    const heavy = await advance(30, 'heavy')
    expect(heavy, 'heavy')
    expect(await advance(80), 'idle')
  }
  const skill = async () => {
    await tap('#Q')
    expect(await advance(12, 'drive'), 'lunge')
    await tap('#Q')
    await advance(15, 'follow-start')
    await advance(10, 'follow')
    assert(record.frames.slice(-6).some((r) => r.anim === 'thrust'))
    await advance(84)
    await tap('#E')
    expect(await advance(16, 'riser'), 'riser')
    for (let i = 1; i <= 3; i++) {
      await tap('#Q')
      await advance(17, 'aerial-' + i)
    }
    await advance(32, 'descend')
    await advance(30, 'land')
    const final = await advance(109, 'rest')
    expect(final, 'idle')
    const states = record.frames.map((r) => r.anim)
    for (const action of ['lunge', 'thrust', 'riser', 'chase', 'returnCut', 'wheelCut'])
      assert(states.includes(action), action)
  }
  // The first six-step interval on the normal route reaches the game's
  // 100 ms clamp. With one warm-up step the extra 10 microseconds in the
  // display timestamp survive the clamp, away from the floating point edge.
  // The time of each tap, the total lead-in and the game are unchanged.
  if (mode === 'aligned') await step(1)
  const initial = await advance(mode === 'aligned' ? 35 : 36, 'spawn')
  expect(initial, 'idle')
  await hud('spawn-hud')
  await zoom(-650)
  await advance(6, 'near')
  await zoom(180)
  await drag(mode === 'crystal' ? -140 : 120, 23)
  await advance(12, 'shoulder')
  if (mode === 'threshold') {
    const start = record.frames.at(-1).tick
    for (let i = 0; i < 125; i++) {
      if ([0, 6, 28, 54].includes(i)) await tap('#attack')
      await step(1, [14, 34, 59, 95].includes(i + 1) ? 'early-' + (i + 1) : null)
    }
    record.marks.push({ sequence: 'early', start, touches: [0, 6, 28, 54] })
    return
  }
  await combo(mode === 'surface' || mode === 'aligned')
  if (mode === 'aligned') return
  if (mode === 'preview') return
  await drag(mode === 'crystal' ? 140 : -120, -23)
  await advance(12)
  if (mode === 'surface') await charge()
  await run()
  if (mode === 'surface') await skill()
  if (mode === 'crystal') {
    // Deliberately early button releases, using the original e74case.
    // Observe the action name, not a fictitious target in the cave.
    const early = [0, 6, 28, 54],
      watch = [14, 34, 59, 95]
    const initial = record.frames.at(-1).tick
    let prev = 0
    for (const n of [...watch, ...early.slice(1), 155].sort((a, b) => a - b)) {
      if (early.includes(prev)) await tap('#attack')
      await advance(n - prev, watch.includes(n) ? 'early-' + n : null)
      prev = n
    }
    const part = record.frames.filter((f) => f.tick > initial)
    const slashes = [...new Set(part.filter((f) => /^slash/.test(f.anim)).map((f) => f.anim))]
    record.marks.push({ sequence: 'early', start: initial, touches: early, watch, slashes })
    expect(part.at(-1), 'idle')
  }
}
