// Offline consistency check for the published summary files. No private input,
// installed dependencies, Web browser or GPU required. This does not rerun the game.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
const root = new URL('../../', import.meta.url)
const get = (p) => readFileSync(new URL(p, root))
const digest = (p) => createHash('sha256').update(get(p)).digest('hex')
const reports = new Set()
const take = (name) => {
  reports.add(name)
  return JSON.parse(get('checks/c03-r8-20261226/' + name + '.json'))
}
const main = 'R8-c8c6189',
  other = 'R8-P0-54'
const jobs = ['B', 'C', 'D', '54B', '54D']
const src = Object.fromEntries(jobs.map((k) => [k, take('source-' + k)]))
const built = Object.fromEntries(jobs.map((k) => [k, take('web-' + k)]))
const action = 'src/animation/actions.ts'
const shape = src.B.model
assert.equal(shape.original, 'c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588')
assert.equal(shape.candidate, 'cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826')
assert.deepEqual(
  [shape.bones, shape.clips, shape.vertices, shape.triangles, shape.materials, shape.delta],
  [65, 28, 91612, 169202, 1, 1616],
)
for (const k of jobs) {
  const profile = k.startsWith('54') ? other : main
  const origin = profile === main ? 'B' : '54B'
  const pin = src[origin],
    s = src[k],
    w = built[k],
    original = built[origin]
  assert.equal(s.profile, profile)
  assert.equal(w.profile, profile)
  for (const f of ['source', 'preserved', 'unchanged', 'effects']) assert.deepEqual(s[f], pin[f])
  assert.deepEqual(s.model, shape)
  assert.equal(s.candidate.files, s.source.files + 1)
  assert.equal(s.effects.existingSkillsRetained, profile === main)
  assert(!s.effects.appliedToMain)
  assert.equal(s.effects.exactReversibleHunks, 3)
  assert.deepEqual(Object.keys(s.files), Object.keys(pin.files))
  assert.equal(Object.keys(s.files).length, 5)
  for (const [path, hash] of Object.entries(pin.files)) if (path !== action) assert.equal(s.files[path], hash)
  assert.equal(s.files[action], src[k.slice(-1)].files[action])
  assert.equal(s.files['src/effects.ts'], profile === main ? s.effects.both : s.effects.C03B)
  if (k !== origin) {
    const curve = 'forge/c03-r8/follow' + (k === 'C' ? '' : '-D') + '.json'
    assert.equal(s.follow.curve, digest(curve))
    assert.equal(s.follow.base, pin.files[action])
    assert.equal(s.follow.joint, 'mane')
    const guard = take(k === 'C' ? 'follow-guard' : k + '-guard')
    assert.equal(guard.host, s.candidate.sha256)
    assert.equal(guard.curve, s.follow.curve)
    assert.equal(guard.otherSourceFiles, pin.candidate.files - 1)
    assert.equal(guard.rejected.length, k === 'C' ? 14 : 20)
    assert.equal(guard.results.length, 8)
  }
  assert.equal(w.sourceHash, s.candidate.sha256)
  assert.equal(w.sourceGLB, shape.original)
  assert.equal(w.bakedGLB, shape.candidate)
  assert.deepEqual(w.baseline, original.baseline)
  assert.deepEqual(w.unchangedStatic, original.unchangedStatic)
  assert.equal(w.rebuilt.files, w.baseline.files)
  assert.equal(w.result.files, w.baseline.files)
  assert.equal(w.result.bytes - w.rebuilt.bytes, shape.delta)
  assert.equal(w.js.delta, w.js.after.bytes - w.js.before.bytes)
  assert.equal(w.js.gzipDelta, w.js.after.gzip - w.js.before.gzip)
  assert.equal(w.rebuilt.bytes - w.baseline.bytes, w.js.delta)
  assert.equal(w.android, 'NOT RUN')
  assert.equal(w.signing, 'NOT RUN')
}
for (const f of ['controls', 'physics', 'character']) {
  const path = 'src/' + f + '.ts'
  assert.equal(src.B.preserved[path], src['54B'].preserved[path])
}
const start = take('pilot')
assert.equal(start.state, 'PASS')
assert.equal(start.manifest.sha256, built.B.result.sha256)
const hits = [
  [14, 19],
  [37, 24],
  [64, 29],
  [101, 34],
]
const active = take('native-D'),
  intermediate = take('native')
for (const [run, label] of [
  [intermediate, 'C'],
  [active, 'D'],
]) {
  assert.equal(run.main, src.B.preserved['src/main.ts'])
  assert.equal(run.parity, 'PASS')
  assert.equal(run.originalVerdict, 'HOLD')
  assert.deepEqual(
    [run.passed, run.total, run.exitPerHost, run.allTicks, run.oldSyntheticSlots],
    [10, 12, 1, 2700, 6],
  )
  assert.equal(run.trajectory, '12aa670b4b527d38cebcffcb8578b37c62da72550e59a9635f0704325e6890d3')
  for (const k of ['base', 'B', label]) {
    const h = run[k]
    assert.equal(h.manifest, k === 'base' ? built.B.baseline.sha256 : built[k].result.sha256)
    assert.deepEqual(
      h.impacts.map((i) => [i.step, i.lost]),
      hits,
    )
  }
  assert.deepEqual(run[label + 'vsB'].differingJoints, [4, 5])
  assert(run[label + 'vsB'].sameHandsAndBlade)
  assert.deepEqual(run.B.impacts, run[label].impacts)
}
for (const prop of ['base', 'B', 'cases', 'contactHash', 'fullSampleHash'])
  assert.deepEqual(intermediate[prop], active[prop])
const field = take('field-D'),
  rate = take('rates'),
  joints = take('joints')
for (const data of [field, rate]) assert.equal(data.script, digest('tests/c03-r8/overlap.py'))
assert.deepEqual(
  field.runs.map((r) => r.poseHash),
  [active.base, active.B, intermediate.C, active.D].map((k) => k.poseHash),
)
assert.deepEqual(
  field.runs.map((r) => r.fourCuts.overlaps.armsCuffsHands.frames),
  [61, 28, 1, 0],
)
assert.deepEqual(
  field.runs.map((r) => r.overlaps.armsCuffsHands.frames),
  [764, 644, 617, 221],
)
for (const r of field.runs) {
  assert.equal(r.reversals, 0)
  assert.equal(r.frames, 2700)
  for (const [part, metric] of [
    ['sampled', r.frames],
    ['contacts', r.overlaps.armsCuffsHands.frames],
    ['sum', r.overlaps.armsCuffsHands.sum],
  ]) {
    assert.equal(
      Object.values(r.armByAction).reduce((t, v) => t + v[part], 0),
      metric,
    )
  }
}
assert.equal(joints.B, active.B.poseHash)
assert.equal(joints.D.matrices, active.D.poseHash)
assert.equal(joints.C.matrices, intermediate.C.poseHash)
assert.deepEqual(joints.D.changed, [4, 5])
assert(joints.D.maxLocalChangeDeg < 6)
assert.deepEqual(
  rate.windows.map((q) => q.firstLinkedAgeTick),
  [5, 7, 10],
)
assert.deepEqual(
  rate.contactSteps,
  hits.map((q) => q[0]),
)
assert.equal(
  rate.rates.reduce((n, r) => n + r.count, 0),
  rate.perRun,
)
assert.equal(rate.perRun, 656)
assert.deepEqual(
  rate.rates.map((r) => r.hz).sort((x, y) => x - y),
  [10, 15, 20, 30, 60, 120],
)
assert.deepEqual(
  rate.totals.map((q) => q.overlaps.armsCuffsHands.frames),
  [110, 16, 0],
)
const clear = (contacts) => {
  for (const [k, c] of Object.entries(contacts)) if (k !== 'otherLocks') assert.equal(c.frames, 0, k)
}
clear(field.runs[3].fourCuts.overlaps)
clear(rate.totals[2].overlaps)
function court(label) {
  const c = take('court-' + label)
  assert.equal(c.frames, 156)
  assert.deepEqual(c.differingJoints, [4, 5])
  assert.deepEqual(
    c.hits.map((q) => [q.frame, q.damage]),
    hits,
  )
  for (const k of ['base', 'B', label]) {
    assert.equal(c[k].peakCalls, 974)
    assert.equal(c[k].peakTriangles, 1129416)
  }
  clear(c[label].overlaps)
  return c
}
const prior = court('C')

const replay = court('D')
for (const key of ['base', 'B', 'hits', 'inputFrames']) assert.deepEqual(replay[key], prior[key])
assert(replay.measurementsUnchangedFromB)
const pictures = {}
function auditPair(name, scene = name, variant = 'D') {
  const paired = take(name + '-pair')
  const { before: a, candidate: b } = paired
  assert(paired.pairedInput && paired.standardTelemetryEqual && paired.visibleCharacterCostEqual)
  assert.deepEqual([a.mode, b.mode], [scene, scene])
  const store = built[variant.startsWith('P54') ? variant.slice(1) : variant]
  assert.equal(a.model, shape.original)
  assert.equal(b.model, shape.candidate)
  assert.equal(a.manifest, store.baseline.sha256)
  assert.equal(b.manifest, store.result.sha256)
  assert.deepEqual(a.hidden, b.hidden)
  assert.equal(a.visibleChecks, b.visibleChecks)
  assert.equal(a.standardStateHash, b.standardStateHash)
  for (const q of [a, b]) {
    assert(q.controlledRAF && q.closed && q.gpu.includes('SwiftShader'))
    assert.deepEqual([q.bones, q.clips, q.owners], [65, 28, 3])
    if (scene === 'yard' && q === a) assert.equal(q.protectedSlots, null)
    else assert.equal(q.protectedSlots, 6)
    assert.deepEqual([q.visibleActorPasses, q.visibleActorTriangles], [2, 338404])
    assert(q.visibleChecks > 0 && q.visibleChecks + q.hidden.length === q.ownerChecks)
  }
  assert.equal(b.peakSceneDraws - a.peakSceneDraws, paired.scenePeakDrawDelta)
  assert.equal(b.peakSceneTriangles - a.peakSceneTriangles, paired.scenePeakTriangleDelta)
  if (scene !== 'smoke') {
    const intersections = take(name + '-overlap')
    assert.equal(intersections.script, field.script)
    for (const [i, q] of [a, b].entries()) {
      const skin = intersections.runs[i]
      assert.equal(skin.poseHash, q.poseHash)
      assert.equal(skin.frames, q.packedPoses)
      assert.equal(skin.model, q.model)
      assert.equal(skin.reversals, 0)
    }
    pictures[name] = { a, b, skin: intersections.runs }
  }
  return paired
}
for (const scene of ['surface', 'crystal']) auditPair(scene)
const yard = auditPair('yard')
const surface = pictures.surface,
  crystal = pictures.crystal
assert.deepEqual([surface.b.displayed, surface.b.packedPoses, surface.b.filmCount], [287, 177, 155])
assert.deepEqual(surface.a.clock, surface.b.clock)
assert.deepEqual(
  surface.skin.map((s) => s.fourCuts.overlaps.armsCuffsHands.frames),
  [62, 0],
)
clear(surface.skin[1].fourCuts.overlaps)
assert.deepEqual(surface.skin[1].intersectedTrianglesPerView, {
  run: { armsCuffsHands: 10 },
  'aerial-3': { armsCuffsHands: 58 },
  descend: { torsoHemLegs: 127 },
})
assert.deepEqual(crystal.a.early.taps, [0, 6, 28, 54])
assert.deepEqual(crystal.b.early.taps, crystal.a.early.taps)
assert.deepEqual(crystal.a.early.slashes, ['slash1', 'slash2', 'slash3'])
assert.deepEqual(crystal.b.early.slashes, [...crystal.a.early.slashes, 'slash4'])
assert.deepEqual(crystal.a.early.observe.at(-1), [95, 'idle'])
assert.deepEqual(crystal.b.early.observe.at(-1), [95, 'slash4'])
assert.deepEqual(
  crystal.skin.map((s) => s.overlaps.armsCuffsHands.frames),
  [8, 1],
)
assert.deepEqual(crystal.skin[1].intersectedTrianglesPerView, { run: { armsCuffsHands: 22 } })
const palms = take('grip')
assert.deepEqual(
  palms.observations.map((o) => o.mode),
  ['surface', 'crystal', 'yard'],
)
assert.equal(palms.nativeFrames, active.allTicks)
assert.equal(palms.nativeReconstructionChecks, 6 * active.allTicks)
assert(palms.nativeMaxResidualMm < 0.05)
for (const entry of palms.observations) {
  if (!entry.base) continue
  const source = pictures[entry.mode]
  assert(source)
  assert.equal(entry.base.matrices, source.a.poseHash)
  assert.equal(entry.candidate.matrices, source.b.poseHash)
  for (const q of [entry.base, entry.candidate]) {
    assert.deepEqual(
      q.impact.map((h) => h.step),
      rate.contactSteps,
    )
    assert(q.impact.every((i) => i.rightPalmMm < 0.05))
    assert(q.impact.slice(2).every((i) => i.supportMm < 0.5))
  }
}

assert.equal(yard.seat.baseline, 'HOLD_NO_STAND_CLICK')
assert.equal(yard.seat.candidate, 'CUT_AT_SEAT')
assert.equal(yard.seat.disembark, 'NOT VERIFIED')
assert.equal(yard.seat.retraction, 'NOT VERIFIED')
assert.deepEqual(yard.seat.trustedControls, ['call', 'deploy', 'sit'])
assert.equal(yard.attempts.baselineRounds, 3)
assert.equal(yard.attempts.samePrefixRenderSamples, 186)
assert.equal(yard.attempts.samePrefixSkinSamples, 10)
assert.equal(yard.seat.matchedInputs, 12)
assert.deepEqual(yard.before.rail, yard.candidate.rail)
assert.deepEqual(
  [yard.candidate.displayed, yard.candidate.packedPoses, yard.candidate.simSteps],
  [186, 10, 1083],
)
assert.equal(yard.candidate.dpr, 0.62)
assert.equal(yard.candidate.visibleChecks, 10)
assert.equal(yard.candidate.rail.filter((x) => x[1] === 'seated').length, 4)
assert.equal(yard.scenePeakDrawDelta, 0)
assert.equal(yard.scenePeakTriangleDelta, 0)
const board = take('board'),
  bench = take('seat-overlap'),
  isolated = take('seat-view')
assert.equal(board.state, 'HOLD')
assert.equal(board.parity, 'PASS')
assert.equal(board.failure, 'assert(!status().dock.open)')
assert.equal(board.main, src.B.preserved['src/main.ts'])
assert.deepEqual(
  [board.ticks, board.frames, board.owners, board.colliders, board.exitPerHost],
  [1272, 696, 3, 66100, 1],
)
assert.equal(board.travelHash, 'a81d01c26356229ea31afaee618a9887ec4d520bdd2be0c6d75839c2c89c2aee')
assert(board.sameEvents && board.sameTravel && board.sameDrawAndLengths)
assert.deepEqual(board.seatPoseTicks, [964, 1092])
assert.equal(board.emptyMovingTicks, 639)
assert.equal(board.occupiedUiTicks, 57)
assert.equal(board.occupiedMovingTicks, 0)
assert.equal(board.disabledTicks, 56)
assert.deepEqual(board.uiCapsuleLag, [[1051, 'stand', true, false]])
assert.deepEqual(board.changedBtoD, [4, 5])
assert.deepEqual(board.changedBtoDOccupied, [])
assert(
  board.chargeCleared && board.emptyQueue && board.receiverClosed && !board.publicRoute && !board.plateClosed,
)
assert.equal(board.stationaryDriftMm, 0)
assert.equal(board.copyReopened, 'NOT REACHED')
assert.equal(board.freshAttack, 'NOT REACHED')
assert.deepEqual(board.contactsThroughHold, [])
assert.equal(bench.script, field.script)
for (const [i, key] of ['original', 'B', 'D'].entries()) {
  const q = bench.runs[i],
    entry = board.profiles[key]
  const isBase = i === 0
  assert.deepEqual([q.mode, q.frames, q.reversals], ['native-seat', 129, 0])
  assert.equal(q.poseHash, entry.seatPoseHash)
  assert.equal(q.parentPoseHash, entry.poseHash)
  assert.equal(q.model, entry.model)
  assert.equal(entry.model, isBase ? shape.original : shape.candidate)
  assert.equal(entry.manifest, isBase ? built.B.baseline.sha256 : built[key].result.sha256)
  assert.equal(entry.sourceHash, isBase ? src.B.source.sha256 : src[key].candidate.sha256)
  assert.deepEqual(
    Object.values(q.byObservedPhase).map((o) => o.frames),
    [31, 26, 5, 26, 41],
  )
  if (key !== 'B') {
    const replay = isolated.observations[key]
    assert(replay.gpu.includes('SwiftShader'))
    assert.equal(q.poseHash, replay.seatPoseHash)
    assert.equal(q.model, replay.model)
    assert.equal(replay.pngCount, 10)
  }
}
assert.deepEqual(
  bench.runs.map((r) => r.overlaps.armsCuffsHands.frames),
  [2, 2, 0],
)
assert.deepEqual(
  bench.runs.map((r) => r.overlaps.bowTies.frames),
  [129, 0, 0],
)
clear(bench.runs[2].overlaps)
assert.equal(isolated.character, src.B.preserved['src/character.ts'])
assert.deepEqual(
  [isolated.first, isolated.last, isolated.framesPerActor, isolated.verifiedUploads],
  [995, 1058, 64, 128],
)
assert.deepEqual([isolated.draws, isolated.triangles, isolated.cameraShared], [2, 338404, true])

const clock = take('clock')
const calibration = take('aligned-original').single
const [display, original] = clock.observations
assert.deepEqual(clock.taps, [0, 23, 48, 75])
assert.deepEqual(
  clock.contact,
  active.D.impacts.map((q) => q.step),
)
assert.deepEqual(
  clock.observations.map((r) => [
    r.name,
    r.firstDisplaySteps,
    r.equalActionAndAge,
    r.sameAgeAdjacent,
    r.sameClipAtFourMarkers,
    r.markerOffsetInSteps,
  ]),
  [
    ['surface', 6, 103, 52, true, [0, -1, -1, 0]],
    ['aligned', 1, 155, 0, true, [0, 0, 0, 0]],
  ],
)
assert.equal(display.sameAgeAdjacent, surface.b.clock.noAgeAdvance)
assert.notEqual(display.poseClock, clock.reference)
assert.equal(original.poseClock, clock.reference)
assert.deepEqual(
  [calibration.mode, calibration.model, calibration.manifest, calibration.controlledRAF, calibration.layer],
  ['aligned', shape.original, surface.a.manifest, true, 'L0'],
)
assert.deepEqual(
  [
    calibration.filmCount,
    calibration.bones,
    calibration.clips,
    calibration.peakSceneDraws,
    calibration.visibleActorPasses,
  ],
  [155, 65, 28, 2349, 2],
)
assert.deepEqual(calibration.clock, {
  nominalDisplayIntervals: 155,
  switches: 5,
  noAgeAdvance: 0,
  oneStep: 150,
  twoSteps: 0,
})

console.log(
  JSON.stringify(
    {
      scope: 'Offline check of released summaries only. No private assets or runtime execution.',
      reports: reports.size,
      builds: jobs.length,
      summaryConsistency: 'PASS',
      gameplayParity: active.parity,
      retainedAirCases: active.originalVerdict,
      originalPassed: active.passed,
      originalCases: active.total,
      hardware: 'NOT RUN',
    },
    null,
    2,
  ),
)
