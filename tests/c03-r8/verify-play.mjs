// Read-only paired browser review. All full records, raw input coordinates,
// frames and joint textures stay in the private work directory.
import assert from 'node:assert/strict'
import { readFileSync as read } from 'node:fs'
import { join } from 'node:path'
import { sha } from '../../forge/c03-character-art-motion/glb.mjs'
import { compareSeat, pastAttempts } from './check-seat.mjs'
const [before, after, flag, first, second] = process.argv.slice(2)
const bounded = flag === '--seat'
assert(!flag || bounded)
if (bounded) assert(after && !!first === !!second)
assert(before, 'node verify-play.mjs ORIGINAL [CANDIDATE] or node verify-play.mjs SMOKE')
const hash = (obj) => sha(JSON.stringify(obj))
const original = 'c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588'
const art = 'cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
const web = {
  54: '957d26f7391dfa9db045e61dad8312ba9a2ae423a18bec48e89c02b689c3089c',
  c8c6189: '702ffd66be297602fcedd1a36360d513b10940f0d348a2144ede69025f69803b',
  B: 'c542aed38ec4d34b164b506be8329c41ebba107cf07d825a919afd4e9fd12750',
  D: '07a62d95fbf8e6d917a9a6c4d8b4eeb396cca607c829372e89b24070096f2808',
  P54B: '0e8c1a3f0a680af7e345bf741ac402f09b5313663a6cd489c15a1d2706748ca1',
  P54D: '6a227247113c63293b4d98016c9d4cdf64edba311111e73346b38b07e8d86f88',
}
function inspect(folder) {
  const r = JSON.parse(read(join(folder, 'capture.json')))
  const { start: s, frames, mode } = r
  if (bounded) assert.equal(r.mode, 'yard')
  else {
    assert(!r.stopAtSeat)
    assert.equal(r.state, 'PASS')
    assert.equal(r.legacyProtected, 6)
  }
  assert.deepEqual(r.faults, [])
  assert([original, art].includes(r.model))
  const version = Object.keys(web).find((k) => web[k] === r.manifest.sha256)
  assert(version, 'unreviewed web manifest')
  assert.equal(r.model, version === 'c8c6189' || version === '54' ? original : art)
  assert(
    s.noRoute &&
      s.receiver.closed &&
      s.receiver.bufferSolid &&
      !s.receiver.authority &&
      !s.receiver.donorMounted,
  )
  assert.equal(s.owners, 3)
  assert.equal(s.bones, 65)
  assert.equal(s.clips.length, 28)
  for (const [key, digest] of Object.entries(r.images)) {
    assert(/^[\w-]+$/.test(key))
    assert.equal(sha(read(join(folder, key + '.png'))), digest)
  }
  if (r.film) {
    assert.equal(r.film.length, 155)
    const seq = r.marks.find((t) => t.sequence === 'four-cuts')
    for (const [i, { name, tick, sha256 }] of r.film.entries()) {
      assert.equal(tick, seq.start + i + 1)
      assert.equal(name, String(i + 1).padStart(3, '0') + '.jpg')
      assert.equal(sha(read(join(folder, 'film', name))), sha256)
    }
  }
  const common = {
    mode,
    version,
    browser: r.browser,
    gpu: s.gpu,
    controlledRAF: r.manual,
    viewport: r.viewport,
    dpr: r.deviceScaleFactor,
    buffer: s.buffer,
    model: r.model,
    manifest: r.manifest.sha256,
    loaded: r.loaded,
    layer: s.layer,
    initialColliders: s.colliders,
    owners: s.owners,
    closed: true,
    protectedSlots: r.legacyProtected ?? null,
    bones: s.bones,
    clips: s.clips.length,
    clipNamesHash: hash(s.clips),
    pngCount: Object.keys(r.images).length,
    pngDigest: hash(r.images),
    filmCount: r.film?.length ?? 0,
    filmDigest: r.film && hash(r.film),
  }
  if (mode === 'realtime') {
    assert(!r.manual)
    assert(r.marks[0].states.includes('slash1'))
    return { r, safe: { ...common, action: r.marks[0].states, legacyUnchanged: true } }
  }
  const upload = frames.filter((t) => t.poseIndex !== undefined)
  const bytes = read(join(folder, 'poses.bin'))
  assert.equal(bytes.length, r.poseCount * 65 * 64)
  assert.equal(r.poseHash, sha(bytes))
  assert.equal(upload.length, r.poseCount)
  assert(upload.every((v, j) => v.poseIndex === j && v.skinCount === 1))
  for (let i = 0; i < bytes.length; i += 64) {
    const m = new Float32Array(bytes.buffer, bytes.byteOffset + i, 16)
    assert(m.every(Number.isFinite) && m[15] === 1 && m[3] === 0 && m[7] === 0 && m[11] === 0)
  }
  const projected = frames.filter((f) => f.label)
  const hidden = []
  for (const [i, f] of frames.entries()) {
    assert(f.closed && f.calls > 0 && f.triangles > 0 && f.p.every(Number.isFinite))
    assert.equal(f.tick, (frames[i - 1]?.tick || 0) + f.n)
    if (!f.label) continue
    assert(Object.hasOwn(r.images, f.label))
    if (f.avatar?.length === 0) {
      assert.equal(f.skinCount, 0)
      hidden.push(f.label)
      continue
    }
    assert.equal(f.skinCount, 1)
    assert.deepEqual(
      f.avatar?.map(({ uniqueObjects, draws, triangles }) => [uniqueObjects, draws, triangles]),
      [
        [1, 1, 169202],
        [1, 1, 169202],
      ],
    )
  }
  const seq = r.marks.find((t) => t.sequence === 'four-cuts')
  const early = r.marks.find((t) => t.sequence === 'early')
  const standard = frames.filter((f) => !early || f.tick <= early.start)
  const labeled = (name) => frames.find((f) => f.label === name)
  if (mode === 'smoke') {
    assert.equal(labeled('station').anim, 'idle')
    assert.equal(labeled('cut').anim, 'slash1')
    assert.equal(labeled('reset').anim, 'idle')
  }
  if (['surface', 'crystal', 'aligned'].includes(mode)) {
    assert.equal(s.layer, mode === 'crystal' ? 'L-1' : 'L0')
    assert.deepEqual(seq.touches, [0, 23, 48, 75])
    assert.deepEqual(
      seq.contact.map((k) => frames.find((f) => f.tick === seq.start + k).anim),
      ['slash1', 'slash2', 'slash3', 'slash4'],
    )
  }
  if (mode === 'surface' || mode === 'crystal') {
    assert.equal(labeled('run').anim, 'run')
    assert.equal(labeled('pivot').anim, 'turn')
    assert.equal(labeled('return-run').anim, 'run')
    assert.equal(labeled('recovered').anim, 'idle')
  }
  let clock
  if (mode === 'surface' || mode === 'aligned') {
    const poses = upload.filter((f) => f.tick >= seq.start && f.tick <= seq.start + 155)
    assert.deepEqual(
      poses.map((f) => f.tick),
      Array.from({ length: 156 }, (_, i) => seq.start + i),
    )
    const increments = poses.slice(1).map((q, i) => {
      if (q.anim !== poses[i].anim) return 'switched'
      const elapsed = (q.age - poses[i].age) * 60
      assert(Math.abs(elapsed - Math.round(elapsed)) < 1e-6)
      return Math.round(elapsed)
    })
    clock = {
      nominalDisplayIntervals: increments.length,
      switches: increments.filter((k) => k === 'switched').length,
      noAgeAdvance: increments.filter((k) => k === 0).length,
      oneStep: increments.filter((k) => k === 1).length,
      twoSteps: increments.filter((k) => k === 2).length,
    }
    assert.equal(clock.switches + clock.noAgeAdvance + clock.oneStep + clock.twoSteps, 155)
    if (mode === 'aligned') {
      assert.equal(clock.noAgeAdvance, 0)
      assert.equal(clock.twoSteps, 0)
      assert.equal(clock.switches, 5)
      assert.equal(poses[1].anim, 'slash1')
    }
  }
  if (mode === 'surface') {
    for (const stage of [1, 2, 3]) {
      const f = labeled('charge-' + stage)
      assert.equal(f.anim, 'charge')
      assert.equal(f.charge, stage)
      assert.equal(f.meter, stage)
    }
    for (const anim of ['heavy', 'lunge', 'thrust', 'riser', 'chase', 'returnCut', 'wheelCut', 'plungeLand'])
      assert(
        frames.some((f) => f.anim === anim),
        anim,
      )
  }
  if (mode === 'yard' && !bounded) {
    const panel = r.panelClicks
    assert.deepEqual(
      panel.map((q) => q.name),
      ['call', 'deploy', 'sit', 'stand', 'retract'],
    )
    assert(panel.every((q) => q.trusted && Number.isInteger(q.tick)))
    assert(panel.every((q, k) => k === 0 || q.tick > panel[k - 1].tick))
    assert.deepEqual(panel[2].support, [true, true, true, true])
    assert.deepEqual(panel[3].support, [true, true, true, true])
    const terminal = r.marks.at(-1)
    assert(
      terminal.deployedAndStowed &&
        terminal.sameVehicle &&
        terminal.noNewRoute &&
        terminal.passengerLineUnchanged,
    )
    assert(r.marks.slice(0, -1).every((t) => t.stopped))
    const by = (name) => r.marks.find((x) => x.sequence === name)
    assert(by('sitting').phase === 'sit' && by('standing').phase === 'stand')
    assert(by('seated').occupied && !by('seated').capsule && by('seated').revision === 1)
    assert(
      !by('released').occupied &&
        by('released').capsule &&
        by('released').footing &&
        by('released').revision === 2,
    )
    assert(!by('closed').plate && !by('closed').fixed && by('closed').grounded)
    assert(by('back').grounded && !by('back').footing)
    assert.deepEqual([by('seated').phase, by('released').phase], ['seated', 'walk'])
    for (const m of r.marks.slice(0, -1)) {
      assert.equal(m.visible, !hidden.includes(m.sequence))
      assert(!m.occupied || (m.stopped && m.plate && m.fixed && !m.capsule))
    }
  }
  const state = standard.map(({ n, tick, anim, action, age, p, busy, grounded, charge, meter }) => [
    n,
    tick,
    anim,
    action,
    age,
    p,
    busy,
    grounded,
    charge,
    meter,
  ])
  const safe = {
    ...common,
    displayed: frames.length,
    clock,
    simSteps: frames.at(-1).tick,
    packedPoses: r.poseCount,
    poseHash: r.poseHash,
    standardReadbacks: state.length,
    standardStateHash: hash(state),
    peakSceneDraws: Math.max(...frames.map((f) => f.calls)),
    peakSceneTriangles: Math.max(...frames.map((f) => f.triangles)),
    peakStandardDraws: Math.max(...standard.map((f) => f.calls)),
    peakStandardTriangles: Math.max(...standard.map((f) => f.triangles)),
    ownerChecks: projected.length,
    hidden,
    visibleChecks: projected.length - hidden.length,
    visibleActorPasses: 2,
    visibleActorTriangles: 338404,
    observations: projected.map((f) => [f.tick, f.label, f.anim, f.charge]),
    rail:
      mode === 'yard'
        ? r.marks.map((m) => [m.sequence, m.phase, m.capsule, m.footing, m.visible])
        : undefined,
    boarding:
      mode === 'yard' && !bounded
        ? {
            trustedClicks: r.panelClicks.map((q) => [q.name, q.tick]),
            supportedAtSeatAndStand: true,
            sameVehicle: r.marks.at(-1).sameVehicle,
            rampM: r.marks.at(-1).rampM,
            exitThresholdM: 0.83,
            passengerLineUnchanged: r.marks.at(-1).passengerLineUnchanged,
            stoppedThroughoutOccupancy: true,
            revision: r.marks
              .filter((q) => ['seated', 'released'].includes(q.sequence))
              .map((q) => q.revision),
            closed: r.marks.at(-1).deployedAndStowed,
          }
        : undefined,
    early: early && {
      taps: early.touches,
      observe: early.watch.map((n) => [n, labeled('early-' + n).anim]),
      slashes: early.slashes,
    },
  }
  return { r, safe, state }
}
const a = inspect(before),
  out = { scope: 'Local production index, SwiftShader. No HP inference, hardware or frame-time claim.' }
if (after) {
  const b = inspect(after)
  assert.equal(a.r.model, original)
  assert.equal(b.r.model, art)
  if (a.safe.version === '54') {
    assert.equal(a.r.mode, 'smoke')
    assert(['P54B', 'P54D'].includes(b.safe.version))
  } else {
    assert.equal(a.safe.version, 'c8c6189')
    assert.equal(b.safe.version, 'D')
  }
  if (bounded) {
    out.seat = compareSeat(a.r, b.r)
    if (first) out.attempts = pastAttempts(first, second, before, a.r)
  } else assert.deepEqual(a.r.touches, b.r.touches)
  for (const k of ['mode', 'viewport', 'deviceScaleFactor', 'browser', 'manual'])
    assert.deepEqual(a.r[k], b.r[k], k)
  assert.deepEqual(a.r.start, b.r.start, 'same start and host readback')
  assert.deepEqual(a.state, b.state, 'movement and standard actions')
  if (a.r.mode === 'yard') {
    assert.deepEqual(a.r.marks, b.r.marks)
    assert.deepEqual(a.r.panelClicks, b.r.panelClicks)
  }
  assert.deepEqual(a.safe.hidden, b.safe.hidden, 'same visibility')
  assert.equal(a.safe.ownerChecks, b.safe.ownerChecks)
  assert.equal(a.safe.visibleChecks, b.safe.visibleChecks)
  out.pairedInput = true
  out.standardTelemetryEqual = true
  out.visibleCharacterCostEqual = true
  out.scenePeakDrawDelta = b.safe.peakSceneDraws - a.safe.peakSceneDraws
  out.scenePeakTriangleDelta = b.safe.peakSceneTriangles - a.safe.peakSceneTriangles
  out.before = a.safe
  out.candidate = b.safe
} else out.single = a.safe
console.log(JSON.stringify(out, null, 2))
