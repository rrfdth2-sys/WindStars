// Replay c8c6189's original R8 field or stationary boarding cases in a fresh, private directory.
// Adapt only the two input version fingerprints, capture after the unchanged
// game tick, retain the original assertions and retain known air and ramp failures as HOLD.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync as read, realpathSync } from 'node:fs'
import { join } from 'node:path'
import { entries, summary, fresh, save } from '../../forge/c03-r8/prepare.mjs'
import { sha } from '../../forge/c03-character-art-motion/glb.mjs'
const [h, s, w, r, fixture, output, lane = 'field'] = process.argv.slice(2)
assert(['field', 'yard'].includes(lane))
assert(output, 'node native.mjs C03_c8c6189 SOURCE WEB RECOVERY SEED NEW_WORK [field|yard]')
const [control, source, web, rec, seed] = [h, s, w, r, fixture].map((p) => realpathSync(p))
const work = fresh(output, control, source, web, rec)
const sourceHash = summary(entries(source, true)).sha256
const model = sha(read(join(web, 'liora.glb')))
const receipt = JSON.parse(read(web + '.receipt.json'))
const list = entries(web),
  inventory = summary(list)
assert.deepEqual(inventory, receipt.result)
assert.equal(receipt.source.c03Model.sha256, model)
const untouched = summary(
  list.filter((f) => !f.name.startsWith('assets/') && !['index.html', 'liora.glb', 'sw.js'].includes(f.name)),
)
assert.equal(untouched.sha256, '4934be87c4b3db3c72daa99ee460c51d5ea7b9e350583c84ef5e5cf6121130ae')
const original = 'c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588'
if (model === original) {
  assert.equal(sourceHash, '0ec8935293a380b551ed2b8566168a1c0eaa0015f5a42e966d361f7227557a86')
  assert.equal(inventory.sha256, '702ffd66be297602fcedd1a36360d513b10940f0d348a2144ede69025f69803b')
} else {
  assert.equal(model, 'cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826')
  assert.equal(receipt.c03.profile, 'R8-c8c6189')
  assert.equal(receipt.c03.sourceHash, sourceHash)
  assert.equal(
    receipt.c03.baseline.sha256,
    '702ffd66be297602fcedd1a36360d513b10940f0d348a2144ede69025f69803b',
  )
}
const take = (name, key) => {
  const b = read(join(control, 'tests/c03-world-motion', name))
  assert.equal(
    createHash('sha1')
      .update('blob ' + b.length + '\0')
      .update(b)
      .digest('hex'),
    key,
    name,
  )
  return b.toString()
}
let driver = take('yard.mjs', '48436f42aa5ddc78ac0a0c7528b9b9da9d1e726a')
const host = take('host.ts', 'd2fb3e3d8ff2d493700f4fd387ae0efb9ffa16d9')
const field = take('field.mjs', 'b41aae7fd2d196b4d5a924cfd478523e07c0b54a')
function exact(a, b) {
  assert.equal(driver.split(a).length, 2)
  driver = driver.replace(a, () => b)
}
exact(original, model)
exact('72eaf861ab7037f0e7b4f7d47fc77b2d1f3f3343cebc7b6fa0c3bdb29be5e98d', inventory.sha256)
const end = '        hero.root.updateMatrixWorld(true);'
exact(end, end + '\n        logPose(hero,game,phys,report.ticks);')
driver =
  'import {writeFileSync} from "node:fs";\nconst poses=[], samples=[];\n' + logPose.toString() + '\n' + driver
exact(
  '  phys?.world.free();',
  [
    '  const binary=Buffer.concat(poses);',
    '  report.poseHash=sha(binary);report.frames=samples.length;',
    '  writeFileSync(new URL("poses.bin",import.meta.url),binary,{flag:"wx",mode:0o600});',
    '  writeFileSync(new URL("samples.json",import.meta.url),JSON.stringify(samples),{flag:"wx",mode:0o600});',
    '  phys?.world.free();',
  ].join('\n'),
)
// Preserve the exact bytes used by the diagnostic driver and its SHA-256.
// prettier-ignore
function logPose(hero,g,phys,tick){
  const skin=hero.actor.getObjectByName('Liora').skeleton
  // Three stores bone matrices in world space for this identity bind.
  skin.update()
  const slice=skin.boneMatrices.slice(0,65*16)
  assert(slice.every(Number.isFinite))
  poses.push(Buffer.from(slice.buffer))
  const point=(name,x=0,y=0,z=0)=>hero.bone(name).localToWorld(g.p.clone().set(x,y,z)).sub(g.p)
  const grip=point('hand1',.002,-.046,-.017).distanceTo(point('blade'))
  const hand=point('hand-1',-.002,-.046,-.017)
  const lengths=['fore1','fore-1','hand1','hand-1'].map(k=>hero.bone(k).position.length())
  const energy=g.motion.draw
  const pose={tick,anim:g.anim,age:g.motion.age,grounded:phys.grounded,draw:energy,p:g.p.toArray(),
    v:g.v.toArray(),yaw:g.yaw,grip,lengths,tip:point('blade',0,1.078).toArray(),
    left:hand.toArray(),right:point('hand1').toArray(),mane:point('mane').toArray(),
    ends:point('tips',0,-.24,.06).toArray()}
  samples.push(pose)
}
// For the original stationary boarding suite, take the same post-pose
// samples and independently hash all fixed ticks, including the empty summon.
if (lane === 'yard') {
  exact('const poses=[], samples=[];', 'const poses=[], samples=[], travel=[];')
  exact(
    '      const a = status();',
    [
      '      const a = status();',
      '      const seat = a.dock.seat;',
      '      travel.push([report.ticks,game.p.toArray(),game.v.toArray(),game.yaw,game.anim,game.motion.age,',
      '        phys.grounded,phys.capsule.isEnabled(),a.s,a.v,a.mine.moving,a.occupiedAvatar,seat,',
      '        a.dock.physicalPlate,a.dock.cabinFooting,a.dock.bodyFixed]);',
      '      if (samples.at(-1)?.tick === report.ticks) samples.at(-1).seat = seat;',
    ].join('\n'),
  )
  exact(
    '  report.poseHash=sha(binary);report.frames=samples.length;',
    [
      '  report.poseHash=sha(binary);report.frames=samples.length;',
      '  report.travelHash=sha(JSON.stringify(travel));',
      '  writeFileSync(new URL("travel.json",import.meta.url),JSON.stringify(travel),{flag:"wx",mode:0o600});',
    ].join('\n'),
  )
}
mkdirSync(work, { mode: 0o700 })
for (const [name, txt] of Object.entries({ 'yard.mjs': driver, 'host.ts': host, 'field.mjs': field }))
  save(join(work, name), txt)
const run = spawnSync(
  process.execPath,
  [
    join(work, 'yard.mjs'),
    source,
    web,
    join(rec, 'field-habitat-v1/districts.json'),
    join(rec, 'flora.json'),
    seed,
    lane,
  ],
  { stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8', maxBuffer: 4e6 },
)
const lines = run.stdout.split('\n').filter((s) => s.startsWith('C03_REPORT '))
assert.equal(lines.length, 1)
const raw = JSON.parse(lines[0].slice(11))
save(
  join(work, 'capture.json'),
  JSON.stringify({ model, sourceHash, exit: run.status, ...raw }, null, 2) + '\n',
)
if (lane === 'yard') {
  console.log('Boarding', run.status, raw.state, raw.ticks, raw.frames)
  // The c8c6189 reference itself does not clear the plate with its old
  // 0.34 m exit. This is a comparison against the original failed assertion.
  const priorFile = read(join(control, 'checks/cloud-c03-control-20261226/yard-final.json'))
  assert.equal(sha(priorFile), 'a238b63ddc621754c47643dd448464d9390ef5607cb6aebe431be28417b4aa1e')
  const prior = JSON.parse(priorFile)
  assert.equal(run.status, 1)
  assert.equal(raw.state, 'HOLD')
  assert.equal(raw.ticks, 1272)
  assert.equal(raw.frames, 696)
  assert.match(raw.error, /assert\(!status\(\)\.dock\.open\)/)
  for (const key of ['state', 'main', 'events', 'ticks', 'contacts', 'error'])
    assert.deepEqual(raw[key], prior[key], key)
  for (const key of ['world', 'flora', 'seed', 'cold', 'shaft'])
    assert.equal(raw.inputs[key], prior.inputs[key], key)
  console.log('Expected stationary suite HOLD retained. No checks after the old retraction assertion ran.')
} else {
  console.log('Observed', run.status, raw.frames, raw.pass, raw.total, raw.trajectory)
  assert.equal(raw.frames, 2700)
  assert.equal(raw.ticks, 2700)
  assert.equal(raw.events[0].owners, 3)
  assert.equal(raw.events[0].colliders, 66100)
  assert.equal(raw.events.at(-1).protectedKeys, 6)
  assert.equal(raw.events.at(-1).copyReopened, true)
  assert.deepEqual(
    raw.cases[3].hits.map((c) => [c.step, c.lost]),
    [
      [14, 19],
      [37, 24],
      [64, 29],
      [101, 34],
    ],
  )
  assert.equal(raw.cases[3].lost, 106)
  assert.equal(raw.cases[4].lost, 126)
  assert.equal(raw.cases[5].lost, 45)
  assert.deepEqual(
    raw.cases[6].hits.map((c) => c.lost),
    [32, 46],
  )
  assert.deepEqual(
    raw.cases.map((c, i) => (c.ok ? null : i)).filter((i) => i !== null),
    [7, 10],
  )
  assert.deepEqual(
    raw.cases.slice(7, 11).map((c) => c.lost),
    [196, 241, 241, 99],
  )
  assert.equal(raw.state, 'HOLD')
  assert.equal(run.status, 1)
  console.log('Expected original two air-geometry holds preserved. No gameplay assertions removed.')
}
