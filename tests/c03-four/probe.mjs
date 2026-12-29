// The 127K Four controller on an isolated floor. Capture every 60 Hz pose. No saves.
// Sample both arm swings and two launches with opposite leading legs.
import assert from 'node:assert/strict'
import { readFileSync as read, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve, join, dirname } from 'node:path'
import { createServer } from 'vite'
import * as T from 'three'
import { sha, source, save, identity } from '../../forge/c03-four/verify.mjs'
const [job, pack, out] = process.argv.slice(2, 5).map((p) => resolve(p))
const set = process.argv[5] || 'pair'
assert(['pair', 'variation', 'skills', 'stationary'].includes(set))
const root = join(job, 'coach'),
  req = createRequire(join(root, 'package.json'))
const info = JSON.parse(read(join(job, 'source.json')))
assert.equal(info.parent, identity.source)
assert.equal(source(root).sha256, info.source)
const bytes = read(join(pack, 'web/liora.glb'))
assert.equal(sha(bytes), identity.model)
const { createCanvas } = req('@napi-rs/canvas')
globalThis.document = { createElement: () => createCanvas(4, 4) }
globalThis.window = new EventTarget()
globalThis.self = globalThis
globalThis.ProgressEvent ??= class extends Event {
  constructor(type, data) {
    super(type)
    Object.assign(this, data)
  }
}
let seed = 7093
Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
const server = await createServer({
  root,
  configFile: false,
  envFile: false,
  mode: 'production',
  logLevel: 'error',
  resolve: {
    alias: {
      '@dimforge/rapier3d-compat': join(dirname(req.resolve('@dimforge/rapier3d-compat')), 'rapier.es.js'),
    },
  },
  server: { middlewareMode: true, watch: null, hmr: false },
  optimizeDeps: { noDiscovery: true, include: [] },
  define: { __WS_PRIVATE_CREEK__: 'false', __WS_PRIVATE_FACADES__: 'false' },
})
try {
  const mod = (name) => server.ssrLoadModule('/src/' + name + '.ts')
  const { Physics, initPhysics, step } = await mod('physics'),
    { Adventure } = await mod('game')
  const { Character } = await mod('character'),
    { Resources } = await mod('assets')
  await initPhysics()
  assert.equal(step, 1 / 60)
  mkdirSync(out, { mode: 0o700 })
  const frames = [],
    mats = [],
    all = []
  const trials =
    set === 'pair'
      ? [63, 81]
      : set === 'variation'
        ? [0, 42, 52, 68, 76, 92, 108, 126]
        : set === 'skills'
          ? [62, 80]
          : [0]
  for (const runLength of trials) {
    const phys = new Physics()
    try {
      const scene = new T.Scene(),
        g = new Adventure(
          scene,
          phys,
          { gate: { position: new T.Vector3(0, -300, 0) }, unlock() {} },
          () => {},
        )
      g.courtSkills = true
      phys.box(0, 99.5, 0, 72, 1, 90)
      g.warp(0, 100, 12, 0)
      const loader = new Resources().gltf
      loader.register(() => ({ name: 'NO_HEADLESS_ATLAS', loadTexture: async () => new T.Texture() }))
      const glb = await loader.parseAsync(
        bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
        '',
      )
      const hero = new Character(scene, glb, new T.DirectionalLight())
      const rig = hero.actor.getObjectByName('Liora').skeleton
      assert.equal(rig.bones.length, 65)
      assert.equal(hero.clips.size, 28)
      const dir = new T.Vector3()
      let startFall = 0,
        land = 0
      for (let k = 1; k <= runLength + 155; k++) {
        const n = k - 36,
          air = n - runLength
        let command = ''
        if (set === 'skills' || set === 'stationary') {
          if (runLength === 62) command = { 1: 'Q', 34: 'Q', 95: 'dodge' }[air] || ''
          else command = { 1: 'E', 23: 'Q', 45: 'Q', 71: 'Q' }[air] || ''
        } else if (air === 1) command = 'jump'
        if (command) g.press(command)
        const moving =
          n > 0 &&
          air <=
            (set === 'variation'
              ? [0, 26, 48, 4, 80, 19, 76, 33][trials.indexOf(runLength)]
              : set === 'skills'
                ? 0
                : 14)
        const turn =
          set === 'variation' && [76, 108].includes(runLength)
            ? Math.min(Math.max(0, n - 15) * 0.021, 1.23)
            : 0
        dir.set(moving ? Math.sin(turn) : 0, 0, moving ? -Math.cos(turn) : 0)
        g.tick(dir, set === 'variation' && [52, 92].includes(runLength), false, 0)
        hero.root.position.copy(g.p)
        hero.root.rotation.y = g.yaw
        hero.update(
          step,
          g.time,
          g.anim,
          Math.hypot(g.v.x, g.v.z),
          phys,
          !g.air,
          g.traversalAnim,
          g.motion,
          1,
        )
        hero.root.updateMatrixWorld(true)
        const m = g.motion
        all.push([
          runLength,
          k,
          g.anim,
          g.action,
          m.age,
          g.p.toArray(),
          g.v.toArray(),
          g.yaw,
          phys.grounded,
          m.phase,
          m.contact,
          m.jumpLead,
        ])
        if (g.anim === 'fall' && !startFall) startFall = k
        if (g.anim === 'land' && !land) land = k
        // The old 53 checkpoints remain a secondary slice of the full recording.
        const legacy =
          set === 'pair' &&
          ((runLength === 63 && n === 0) ||
            (runLength === 63 && g.anim === 'run' && n % 3 === 0) ||
            (air > 0 && g.anim === 'jump' && air % 3 === 1) ||
            (startFall && [0, 7, 14, 21, 28, 33].includes(k - startFall) && g.anim === 'fall') ||
            (land && [0, 3, 6, 9, 15].includes(k - land) && g.anim === 'land'))
        rig.update()
        const buf = rig.boneMatrices.slice(0, 1040)
        assert(buf.every(Number.isFinite))
        frames.push({
          runLength,
          k,
          tick: all.length,
          anim: g.anim,
          command,
          action: g.action,
          grounded: phys.grounded,
          speed: m.speed,
          legacy: Boolean(legacy),
          time: g.time,
          contact: m.contact,
          turn: m.turn,
          lift: hero.attacks.motionLift,
          lag: hero.attacks.motionLag,
          age: m.age,
          phase: m.phase,
          lead: m.jumpLead,
          poseIndex: mats.length,
        })
        mats.push(Buffer.from(buf.buffer))
      }
      if (set === 'pair') assert(startFall && land)
    } finally {
      phys.world.free()
    }
  }
  const bin = Buffer.concat(mats),
    report = {
      mode: set,
      variant: info.variant,
      model: sha(bytes),
      marks: [],
      frames,
      poseCount: mats.length,
      poseHash: sha(bin),
      steps: all.length,
      timing: sha(JSON.stringify(all)),
      source: info.source,
      legacyHash: sha(Buffer.concat(mats.filter((_, i) => frames[i].legacy))),
      legacyCount: frames.filter((f) => f.legacy).length,
    }
  if (set === 'pair') {
    assert.equal(all.length, 454)
    assert.equal(report.legacyCount, 53)
    assert.equal(report.timing, 'c97cf1f45fd76ed38abf10d420ff4195c7d7ca8816046098ed68d17e355c42a3')
  }
  assert.equal(all.length, frames.length)
  save(join(out, 'poses.bin'), bin)
  save(join(out, 'capture.json'), JSON.stringify(report, null, 2) + '\n')
  console.log(report.variant, report.mode, report.steps, report.timing, report.legacyCount, report.legacyHash)
} finally {
  await server.close()
}
