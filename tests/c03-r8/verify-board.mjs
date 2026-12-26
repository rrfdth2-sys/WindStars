// Compare every native tick in the original stationary suite. The old
// 0.34 m exit fails the retraction check on the original host. Retain that HOLD.
// Keep raw coordinates, transforms and diagnostics private.
import assert from 'node:assert/strict'
import { readFileSync as read, realpathSync } from 'node:fs'
import { fresh, save } from '../../forge/c03-r8/prepare.mjs'
import { join } from 'node:path'
import { sha } from '../../forge/c03-character-art-motion/glb.mjs'
const [before, b, d, output] = process.argv.slice(2)
assert(d, 'node verify-board.mjs BASE_DIR B_DIR D_DIR [NEW_SEAT_SLICES]')
const load = (dir, file) => JSON.parse(read(join(dir, file)))
const labels = ['mounted', 'world-restored', 'arrived', 'ramp-open', 'walked-in', 'seated', 'stood']
const inspect = (dir) => {
  const report = load(dir, 'capture.json'),
    samples = load(dir, 'samples.json'),
    travel = load(dir, 'travel.json')
  const skin = read(join(dir, 'poses.bin'))
  const { frames, ticks, model, poseHash, travelHash, main, sourceHash, test, events } = report
  assert.equal(report.exit, 1)
  assert.equal(report.ticks, 1272)
  assert.equal(report.frames, 696)
  assert.match(report.error, /assert\(!status\(\)\.dock\.open\)/)
  assert.equal(report.state, 'HOLD')
  assert.deepEqual(
    events.map((q) => q.s),
    labels,
  )
  assert.deepEqual(report.contacts, [])
  assert.equal(events[0].owners, 3)
  assert(events[0].closedShaft && events[0].closedForge && events[2].metres > 16)
  assert(events[3].bench && events[3].physical && events[4].standOffsetM <= 0.37)
  assert(events[5].chargeCleared && events[5].capsuleDisabled && events[5].safeAnchor)
  assert(events[6].movedM < 0.005 && events[6].grounded)
  assert.deepEqual(events[6].seatQueue, [])
  assert.deepEqual(events[6].contacts, [])
  assert.equal(travel.at(-1)[13], true)
  assert.equal(travel.at(-1)[11], false)
  assert.equal(samples.length, frames)
  assert.equal(travel.length, ticks)
  assert.equal(sha(JSON.stringify(travel)), travelHash)
  assert.equal(sha(skin), poseHash)
  assert.equal(skin.length, frames * 65 * 64)
  assert(new Float32Array(skin.buffer, skin.byteOffset, skin.length / 4).every(Number.isFinite))
  const phases = []
  let moves = 0,
    taken = 0,
    disabled = 0
  const stale = []
  for (const [i, row] of travel.entries()) {
    const [
      tick,
      p,
      v,
      yaw,
      anim,
      age,
      grounded,
      capsule,
      s,
      speed,
      moving,
      busy,
      seat,
      plate,
      inside,
      fixed,
    ] = row
    assert.equal(tick, i + 1)
    assert([...p, ...v, yaw, speed, s, age].every(Number.isFinite))
    assert.equal(typeof grounded, 'boolean')
    assert.equal(typeof anim, 'string')
    const { phase, revision } = seat
    assert.equal(busy, phase !== 'walk')
    assert.equal(seat.capsule, !busy)
    if (capsule !== seat.capsule) stale.push([tick, phase, capsule, seat.capsule])
    if (!capsule) {
      disabled++
      assert(busy && plate && fixed && speed === 0 && !moving)
    }
    if (busy) {
      taken++
      assert(!moving && speed === 0 && plate && fixed)
    }
    if (moving) moves++
    if (phases.at(-1)?.[0] !== phase) phases.push([phase, tick, revision, capsule])
  }
  assert.equal(moves, 639)
  assert.equal(taken, 57)
  assert.equal(disabled, 56)
  // The UI status consumed by the historical suite lags the actual enabled
  // capsule by one tick at stand-up. Record both, never fill one from the other.
  assert.deepEqual(stale, [[1051, 'stand', true, false]])
  assert.deepEqual(
    phases.map(([p, , r]) => [p, r]),
    [
      ['walk', 0],
      ['sit', 1],
      ['seated', 1],
      ['stand', 1],
      ['walk', 2],
    ],
  )
  assert.equal(phases[2][1], events[5].tick)
  let last = 0
  const fixedSamples = samples.map(({ tick, p, v, anim, age, yaw, grounded, seat, draw, lengths }) => {
    assert(tick > last)
    last = tick
    const row = travel[tick - 1]
    assert.deepEqual(row.slice(0, 7), [tick, p, v, yaw, anim, age, grounded])
    assert.deepEqual(row[12], seat)
    assert([draw, ...lengths].every(Number.isFinite))
    return [tick, draw, lengths]
  })
  assert.equal(samples.filter((q) => q.seat.phase !== 'walk').length, taken)
  assert.equal(last, ticks)
  return {
    report,
    skin,
    travel,
    samples,
    fixedSamples,
    phases,
    moves,
    taken,
    disabled,
    stale,
    summary: {
      sourceHash,
      model,
      poseHash,
      manifest: report.inputs.manifest,
      test,
    },
  }
}
const [A, B, D] = [before, b, d].map(inspect)
assert.equal(A.report.model, 'c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588')
assert.equal(B.report.model, 'cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826')
assert.equal(B.report.model, D.report.model)
for (const run of [B, D]) {
  for (const k of ['world', 'flora', 'seed', 'cold', 'shaft'])
    assert.equal(run.report.inputs[k], A.report.inputs[k])
  for (const k of ['events', 'main', 'ticks', 'frames', 'travelHash', 'contacts', 'state', 'error'])
    assert.deepEqual(run.report[k], A.report[k], k)
  assert.deepEqual(run.travel, A.travel)
  assert.deepEqual(run.fixedSamples, A.fixedSamples)
}
const occupiedChannels = new Set(),
  allChannels = new Set()
let movingHair = 0,
  occupiedSamples = 0
for (let i = 0; i < D.samples.length; i++) {
  const { ends: oldEnds, ...beforeSample } = B.samples[i],
    { ends: newEnds, ...afterSample } = D.samples[i]
  assert.deepEqual(beforeSample, afterSample)
  const busy = afterSample.seat.phase !== 'walk'
  if (busy) occupiedSamples++
  let moved = false
  for (let j = 0; j < 65; j++) {
    const offset = 64 * (65 * i + j)
    const span = (run) => run.skin.subarray(offset, offset + 64)
    if (!span(B).equals(span(D))) {
      assert(j === 4 || j === 5)
      allChannels.add(j)
      if (busy) occupiedChannels.add(j)
      moved = true
    }
  }
  if (moved) movingHair++
}
assert.equal(occupiedSamples, A.taken)
const { events, ticks, frames, main, travelHash } = A.report
// Give the unmodified Blender probe a lossless contiguous run from the
// original boarding fixture. This is a native slice, never a Web recording.
// Classify the two transitions by the driver's observed UI phase.
const slices = output && fresh(output, ...[before, b, d].map((p) => realpathSync(p)))
const first = events[4].tick + 1,
  lastTick = events[6].tick
assert.deepEqual([first, lastTick], [964, 1092])
for (const [name, run] of Object.entries({ original: A, B, D })) {
  const start = run.samples.findIndex((r) => r.tick === first),
    end = run.samples.findIndex((r) => r.tick === lastTick) + 1
  assert(start >= 0 && end - start === 129)
  const rows = run.samples.slice(start, end).map(({ tick, anim, seat }, poseIndex) => {
    assert.equal(tick, first + poseIndex)
    return {
      tick,
      anim,
      poseIndex,
      phase: seat.phase !== 'walk' ? seat.phase : tick < run.phases[1][1] ? 'before' : 'after',
    }
  })
  const bytes = run.skin.subarray(start * 65 * 64, end * 65 * 64)
  run.summary.seatPoseHash = sha(bytes)
  const take = {
    mode: 'native-seat',
    state: 'HOLD',
    parentPoseHash: run.report.poseHash,
    model: run.report.model,
    frames: rows,
    poseCount: rows.length,
    poseHash: run.summary.seatPoseHash,
    marks: [],
  }
  if (slices) {
    save(join(slices, name, 'capture.json'), JSON.stringify(take) + '\n')
    save(join(slices, name, 'poses.bin'), bytes)
  }
}
console.log(
  JSON.stringify(
    {
      scope:
        'Original R8 c8c6189 native yard, simulated DOM. Empty summon only. No GPU, rider in motion or device.',
      state: 'HOLD',
      parity: 'PASS',
      exitPerHost: 1,
      failure: 'assert(!status().dock.open)',
      main,
      ticks,
      frames,
      travelHash,
      profiles: { original: A.summary, B: B.summary, D: D.summary },
      seatPoseTicks: [first, lastTick],
      sameEvents: true,
      sameTravel: true,
      sameDrawAndLengths: true,
      checkpoints: events.map(({ s, tick }) => [s, tick]),
      owners: events[0].owners,
      colliders: events[0].colliders,
      phases: A.phases,
      emptyMovingTicks: A.moves,
      occupiedUiTicks: A.taken,
      disabledTicks: A.disabled,
      uiCapsuleLag: A.stale,
      occupiedMovingTicks: 0,
      changedBtoD: [...allChannels].sort(),
      changedBtoDOccupied: [...occupiedChannels].sort(),
      samplesChangedBtoD: movingHair,
      chargeCleared: events[5].chargeCleared,
      emptyQueue: true,
      stationaryDriftMm: +(events[6].movedM * 1000).toFixed(4),
      contactsThroughHold: A.report.contacts,
      plateClosed: false,
      receiverClosed: true,
      publicRoute: false,
      freshAttack: 'NOT REACHED',
      copyReopened: 'NOT REACHED',
    },
    null,
    2,
  ),
)
