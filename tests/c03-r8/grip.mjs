// Recover the object's local pivot from each uploaded skin matrix and the
// original inverse bind. Compare against actual joint probes before measuring
// matched frames. Do not infer an attack hit or damage from these distances.
import assert from 'node:assert/strict'
import { readFileSync as read } from 'node:fs'
import { join } from 'node:path'
import { Matrix4, Vector3 } from 'three'
import { readGLB, sha } from '../../forge/c03-character-art-motion/glb.mjs'
import { compareSeat } from './check-seat.mjs'
const [model, ref, ...pairs] = process.argv.slice(2)
assert(ref && pairs.length % 2 === 0, 'node grip.mjs D_GLB NATIVE_D [BASE_WEB_CAPTURE D_WEB_CAPTURE] ...')
const expected = 'cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
const bytes = read(model)
assert.equal(sha(bytes), expected)
const glb = readGLB(bytes),
  skin = glb.json.skins[0]
const list = skin.joints.map((i) => glb.json.nodes[i].name)
const accessor = glb.json.accessors[skin.inverseBindMatrices]
assert.equal(accessor.type, 'MAT4')
assert.equal(accessor.count, 65)
assert.equal(accessor.byteOffset, 0)
const ibm = glb.read(accessor.bufferView, Float32Array)
const bind = list.map((_, i) => new Matrix4().fromArray(ibm, i * 16).invert())
const mm = (n) => +(n * 1000).toFixed(5)
const get = (dir, file) => JSON.parse(read(join(dir, file)))
function load(folder) {
  const report = get(folder, 'capture.json')
  const file = read(join(folder, 'poses.bin'))
  assert.equal(sha(file), report.poseHash)
  const samples = Array.isArray(report.frames)
    ? report.frames.filter((q) => q.poseIndex !== undefined)
    : get(folder, 'samples.json')
  const data = new Float32Array(new Uint8Array(file).buffer)
  assert.equal(data.length, samples.length * 65 * 16)
  assert(data.every(Number.isFinite))
  const rows = samples.map((f, i) => {
    if (Array.isArray(report.frames)) assert.equal(f.poseIndex, i)
    const point = (name, x = 0, y = 0, z = 0) => {
      const j = list.indexOf(name)
      assert(j >= 0)
      return new Vector3(x, y, z)
        .applyMatrix4(bind[j])
        .applyMatrix4(new Matrix4().fromArray(data, (65 * i + j) * 16))
    }
    const palm = point('hand1', 0.002, -0.046, -0.017)
    const left = point('hand-1', -0.002, -0.046, -0.017)
    const blade = point('blade')
    const grip = palm.distanceTo(blade)
    const support = left.distanceTo(point('blade', 0, -0.088))
    return { f, grip, support, point, blade, left }
  })
  return { report, rows }
}
const native = load(ref)
assert.equal(native.report.model, expected)
assert.equal(native.report.poseHash, '165244bad145137a81a402386469a415bf6212f08c6cf293ddb789c1f1d78198')
assert.equal(native.rows.length, 2700)
const residual = []
for (const { f, point, grip, left } of native.rows) {
  const player = new Vector3(...f.p)
  residual.push(Math.abs(grip - f.grip))
  for (const [label, value] of [
    ['right', point('hand1')],
    ['left', left],
    ['tip', point('blade', 0, 1.078)],
    ['mane', point('mane')],
    ['ends', point('tips', 0, -0.24, 0.06)],
  ])
    residual.push(value.sub(player).distanceTo(new Vector3(...f[label])))
}
const calibration = Math.max(...residual)
console.error('R8 calibration', residual.length, mm(calibration), 'mm')
assert(calibration < 0.00005)
const result = {
  scope:
    'Skin uploads at four named steps in each production run. Right palm to grip. Left support only in cuts 3 and 4. No HP or device measurement.',
  nativeFrames: native.rows.length,
  nativeReconstructionChecks: residual.length,
  nativeMaxResidualMm: mm(calibration),
  observations: [],
}
function contacts(run) {
  const { report, rows } = run
  const marks = report.marks.find((q) => q.sequence === 'four-cuts')
  assert.deepEqual(marks.contact, [14, 37, 64, 101])
  const impact = marks.contact.map((step, i) => {
    const row = rows.find((t) => t.f.label === 'chain-' + String(step).padStart(3, '0'))
    assert(row && row.f.tick === marks.start + step && row.f.anim === 'slash' + (i + 1))
    const { grip, support } = row
    assert(grip < 0.00005)
    if (i > 1) assert(support < 0.0005)
    return { step, rightPalmMm: mm(grip), ...(i > 1 ? { supportMm: mm(support) } : {}) }
  })
  return { matrices: report.poseHash, impact }
}
for (let i = 0; i < pairs.length; i += 2) {
  const a = load(pairs[i]),
    b = load(pairs[i + 1])
  if (b.report.stopAtSeat) compareSeat(a.report, b.report)
  else for (const x of [a, b]) assert.equal(x.report.state, 'PASS')
  assert.equal(a.report.model, 'c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588')
  assert.equal(b.report.model, expected)
  assert.equal(a.report.mode, b.report.mode)
  const mode = a.report.mode
  assert(['surface', 'crystal', 'yard', 'aligned'].includes(mode))
  const delta = []
  const names = new Set()
  const skip = a.report.marks.find((m) => m.sequence === 'early')?.start ?? Infinity
  for (const ar of a.rows) {
    if (!ar.f.label || ar.f.tick > skip || ar.f.anim.startsWith('slash') || ar.f.label?.startsWith('chain-'))
      continue
    const br = b.rows.find((r) => r.f.tick === ar.f.tick)
    assert(br && br.f.anim === ar.f.anim && br.f.label === ar.f.label)
    const shifts = ['pelvis', 'hand1', 'hand-1', 'foot1', 'foot-1', 'blade'].map((name) =>
      ar.point(name).distanceTo(br.point(name)),
    )
    const peak = Math.max(...shifts)
    delta.push(peak)
    if (peak > 0.00005) names.add(ar.f.label)
  }
  assert(delta.length)
  result.observations.push({
    mode,
    ...(mode !== 'yard' ? { base: contacts(a), candidate: contacts(b) } : {}),
    outsideComboVisiblePairs: delta.length,
    outsideComboMaxJointChangeMm: mm(Math.max(...delta)),
    outsideComboChangesAbovePoint05Mm: [...names],
  })
}
console.log(JSON.stringify(result, null, 2))
