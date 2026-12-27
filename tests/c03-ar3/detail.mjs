// Four diagnostic pairs, using unaltered real-world joint uploads, in the
// existing isolated AR2 viewer. There is no simulation, timeline or video.
import assert from 'node:assert/strict'
import { readFileSync as read, realpathSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { Vector3, Matrix4 } from 'three'
import { readGLB, sha } from '../../forge/c03-character-art-motion/glb.mjs'
import { fresh, save } from '../../forge/c03-r8/prepare.mjs'
import { take } from './read.mjs'
const [job, d, f, dest] = process.argv.slice(2)
const host = realpathSync(join(job, 'coach'))
const out = fresh(dest, host, realpathSync(d), realpathSync(f))
const character = sha(read(join(host, 'src/character.ts')))
assert.equal(character, '7ac2bd2be618e8d22632826a5e4d98090398b3be6777a9a92e0994ee1d02ff14')
const model = read(join(job, 'review/web/liora.glb'))
const runs = [take(d, true), take(f, true)]
assert.deepEqual(
  runs.map((a) => a.r.variant),
  ['D', 'F'],
)
assert.deepEqual(runs[0].r.frames, runs[1].r.frames)
for (const a of runs) assert.equal(sha(model), a.r.model)
const g = readGLB(model)
const inv = g.json.accessors[g.json.skins[0].inverseBindMatrices]
const bind = new Matrix4().fromArray(g.read(inv.bufferView, Float32Array), 16).invert()
const steps = [48, 76, 80, 164]
const poses = []
const views = []
for (const step of steps) {
  const f = runs[0].r.frames.find((x) => x.step === step)
  const offset = f.poseIndex * 4160
  const [a, b] = runs.map((x) => x.bytes.subarray(offset, offset + 4160))
  assert(a.subarray(0, 4 * 64).equals(b.subarray(0, 4 * 64)))
  assert(a.subarray(6 * 64).equals(b.subarray(6 * 64)))
  const matrix = new Matrix4().fromArray(new Float32Array(Uint8Array.from(a).buffer), 16)
  const aim = new Vector3()
    .applyMatrix4(bind)
    .applyMatrix4(matrix)
    .add(new Vector3(0, 0.2, 0.06))
    .toArray()
  for (const [i, buf] of [a, b].entries()) {
    poses.push(buf)
    views.push({ name: runs[i].r.variant, step, anim: f.anim, index: f.poseIndex, aim, raw: sha(buf) })
  }
}
// The camera follows only the unchanged chest, keeping direction, magnification,
// exposure and materials the same on both sides. Original AR2 upload checks stay.
const source = read(new URL('../c03-r8/seat-view.mjs', import.meta.url), 'utf8')
const viewer = sha(source)
assert.equal(viewer, 'fedca0b7cf31ab29a2628d80ab144449c2c7baebb9021aa1ba15c43fd8ae9f41')
const present = source
  .slice(source.indexOf('function present()'), source.indexOf("const site = 'https://seat.invalid'"))
  .trim()
  .replace(
    'window.capture = (i, png) => {',
    [
      'window.capture = (i, png, focus) => {',
      'aim.fromArray(focus)',
      'camera.position.copy(aim).addScaledVector(eye,6)',
      'camera.lookAt(aim)',
    ].join('\n'),
  )
assert(present.includes('aim.fromArray(focus)'))
const imports = [
  'import * as T from "three"',
  'import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"',
  'import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js"',
  'import { Character } from "./src/character.ts"',
]
const packed = await build({
  stdin: { contents: imports.join('\n') + '\nwindow.present=' + present, resolveDir: host },
  bundle: true,
  platform: 'browser',
  format: 'iife',
  write: false,
  define: { 'import.meta.env': '{}', __WS_PRIVATE_CREEK__: 'false', __WS_PRIVATE_FACADES__: 'false' },
  logLevel: 'silent',
})
const site = 'https://detail.invalid'
const camera = {
  width: 354,
  height: 384,
  eye: new Vector3(-0.9, 0.055, 0.432).normalize().toArray(),
  aim: views[0].aim,
  heightM: 1.38,
}
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_BIN || '/usr/bin/chromium',
  headless: true,
  args: [
    '--disable-dev-shm-usage',
    '--disable-background-networking',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
  ],
})
try {
  const cx = await browser.newContext({ serviceWorkers: 'block' })
  const page = await cx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 300))
  })
  const files = new Map([
    [site + '/', ['text/html', '<!doctype html><meta charset="utf-8"><script src="/look.js"></script>']],
    [site + '/look.js', ['text/javascript', Buffer.from(packed.outputFiles[0].contents)]],
    [site + '/model.glb', ['model/gltf-binary', model]],
    [site + '/slice.bin', ['application/octet-stream', Buffer.concat(poses)]],
  ])
  await cx.route('**/*', async (route) => {
    const row = files.get(route.request().url())
    if (!row) {
      errors.push('unexpected request')
      return route.abort()
    }
    await route.fulfill({ status: 200, contentType: row[0], body: row[1] })
  })
  await page.goto(site + '/')
  const gpu = await page.evaluate((arg) => window.present()(arg), { camera, frames: views.length })
  assert(gpu.includes('SwiftShader'))
  for (const [i, v] of views.entries()) {
    const data = await page.evaluate(([i, aim]) => window.capture(i, true, aim).png, [i, v.aim])
    const png = Buffer.from(data, 'base64')
    v.image = sha(png)
    save(join(out, v.name + '-' + v.step + '.png'), png)
    assert.deepEqual(errors, [])
  }
  const report = {
    mode: 'isolated AR2 viewer with exact R8-69 world joint uploads',
    model: sha(model),
    character,
    viewer,
    poseHashes: runs.map((r) => r.r.poseHash),
    camera,
    draws: 2,
    triangles: 338404,
    verifiedUploads: views.length,
    gpu,
    views,
  }
  save(join(out, 'detail.json'), JSON.stringify(report, null, 2) + '\n')
  console.log('PASS', views.length, 'verified diagnostic uploads')
} finally {
  await browser.close()
}
