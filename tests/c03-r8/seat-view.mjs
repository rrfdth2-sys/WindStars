// Offline visual check of the native stationary transfer. This never starts
// the game or calls a vehicle controller. Reuse the real GLB, Character
// material and uploaded native poses. No reconstructed frames or stage mesh.
import assert from 'node:assert/strict'
import { readFileSync as read, realpathSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { Vector3 } from 'three'
import { readGLB, sha } from '../../forge/c03-character-art-motion/glb.mjs'
import { entries, summary, fresh, save } from '../../forge/c03-r8/prepare.mjs'
const [source, baseModel, dModel, slices, dest] = process.argv.slice(2)
assert(dest, 'node seat-view.mjs D_SOURCE ORIGINAL_GLB D_GLB SEAT_SLICES NEW_DIR')
const host = realpathSync(source),
  root = realpathSync(slices),
  out = fresh(dest, host, root)
assert.equal(
  summary(entries(host, true)).sha256,
  '5f09f5e4a4f1d43d97e40f766ce515920f008feec83b0b93c9166adf0d00beeb',
)
const character = sha(read(join(host, 'src/character.ts')))
assert.equal(character, '7ac2bd2be618e8d22632826a5e4d98090398b3be6777a9a92e0994ee1d02ff14')
const first = 995,
  last = 1058,
  n = last - first + 1,
  width = 736,
  height = 776
const milestones = [995, 1007, 1021, 1026, 1032, 1038, 1045, 1051, 1052, 1058]
const take = (name, path, digest, poseHash) => {
  const glb = read(path)
  assert.equal(sha(glb), digest)
  const desc = JSON.parse(read(join(root, name, 'capture.json')))
  assert.deepEqual(
    [desc.mode, desc.state, desc.model, desc.poseHash],
    ['native-seat', 'HOLD', digest, poseHash],
  )
  const bytes = read(join(root, name, 'poses.bin'))
  assert.equal(sha(bytes), poseHash)
  assert.equal(bytes.length, 129 * 65 * 64)
  for (const [k, row] of desc.frames.entries()) assert.deepEqual([k, row.tick], [row.poseIndex, 964 + k])
  const subset = bytes.subarray((first - 964) * 65 * 64, (last - 963) * 65 * 64)
  const f32 = new Float32Array(subset.buffer, subset.byteOffset, subset.length / 4)
  assert(f32.every(Number.isFinite))
  return { name, glb, digest, poseHash, f32, subset }
}
const original = take(
  'original',
  baseModel,
  'c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588',
  '366f9ac09404f67a81124e05f0cf4826f4ff84ecdeaf64617a0eb0aa3e30e4ca',
)
const candidate = take(
  'D',
  dModel,
  'cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826',
  '4b601ae829c1739e3f9f04fdb784b16ff36c629517d5eb4c7d1aa0c9825ee039',
)
const models = [original, candidate]
// One fixed camera fit across both clips. Retain all world translations.
// Compute the full bounds on the CPU before touching the rendering stages.
const rootAt = (1021 - first) * 65 * 16
const column = (i) => new Vector3().fromArray(candidate.f32, rootAt + 4 * i)
const eye = column(0).multiplyScalar(Math.sin(1.22)).addScaledVector(column(2), -Math.cos(1.22))
eye.y = 0.08
eye.normalize()
const right = new Vector3().crossVectors(new Vector3(0, 1, 0), eye).normalize(),
  up = eye.clone().cross(right)
const min = new Vector3(Infinity, Infinity, Infinity),
  max = new Vector3(-Infinity, -Infinity, -Infinity)
function fit({ glb, f32: m }) {
  const g = readGLB(glb),
    p = g.read(2, Float32Array),
    j = g.read(5, Uint16Array),
    w = g.read(6, Float32Array)
  assert.equal(p.length, 91612 * 3)
  const v = new Vector3(),
    q = new Vector3()
  for (let step = 0; step < n; step++) {
    for (let i = 0; i < 91612; i++) {
      const x = p[3 * i],
        y = p[3 * i + 1],
        z = p[3 * i + 2]
      v.set(0, 0, 0)
      for (let u = 4 * i; u < 4 * i + 4; u++) {
        if (!w[u]) continue
        const a = (step * 65 + j[u]) * 16
        v.x += w[u] * (m[a] * x + m[a + 4] * y + m[a + 8] * z + m[a + 12])
        v.y += w[u] * (m[a + 1] * x + m[a + 5] * y + m[a + 9] * z + m[a + 13])
        v.z += w[u] * (m[a + 2] * x + m[a + 6] * y + m[a + 10] * z + m[a + 14])
      }
      q.set(v.dot(right), v.dot(up), v.dot(eye))
      min.min(q)
      max.max(q)
    }
  }
}
models.forEach(fit)
const fitCenter = min.clone().lerp(max, 0.5),
  target = right
    .clone()
    .multiplyScalar(fitCenter.x)
    .addScaledVector(up, fitCenter.y)
    .addScaledVector(eye, fitCenter.z)
const heightM = 1.09 * Math.max(max.y - min.y, ((max.x - min.x) * height) / width)
assert(heightM > 1.6 && heightM < 3.9)
const camera = { width, height, eye: eye.toArray(), aim: target.toArray(), heightM }
const imports = [
  'import * as T from "three"',
  'import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"',
  'import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js"',
  'import { Character } from "./src/character.ts"',
]
const packed = await build({
  stdin: { contents: imports.join('\n') + '\nwindow.present=' + present.toString(), resolveDir: host },
  bundle: true,
  platform: 'browser',
  format: 'iife',
  write: false,
  define: { 'import.meta.env': '{}', __WS_PRIVATE_CREEK__: 'false', __WS_PRIVATE_FACADES__: 'false' },
  logLevel: 'silent',
})
function present() {
  return async ({ camera: c, frames: count }) => {
    const canvas = document.createElement('canvas')
    const renderer = new T.WebGLRenderer({ canvas, preserveDrawingBuffer: true, antialias: true })
    renderer.setSize(c.width, c.height)
    const gl = renderer.getContext()
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const gpu = gl.getParameter(info.UNMASKED_RENDERER_WEBGL)
    const scene = new T.Scene(),
      sun = new T.DirectionalLight(0xfff6ec, 1.82)
    const fill = new T.HemisphereLight(0xe6f4ff, 0x99a5cd, 1.63)
    scene.background = new T.Color(0x152d40)
    const aim = new T.Vector3(...c.aim),
      eye = new T.Vector3(...c.eye)
    sun.position
      .copy(eye)
      .multiplyScalar(2.7)
      .add(new T.Vector3(-1.95, 3.2, 2.2))
    sun.layers.enableAll()
    fill.layers.enableAll()
    scene.add(sun, fill)
    const half = c.heightM / 2,
      horizontal = (half * c.width) / c.height
    const camera = new T.OrthographicCamera(-horizontal, horizontal, half, -half, 0.01, 20)
    camera.position.copy(aim).addScaledVector(eye, 6)
    camera.lookAt(aim)
    camera.layers.set(1)
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    const avatar = await loader.loadAsync('/model.glb')
    const actor = new Character(scene, avatar, sun)
    const mesh = actor.actor.getObjectByName('Liora')
    const joints = mesh.skeleton
    if (joints.bones.length !== 65 || actor.clips.size !== 28) throw Error('unexpected rig')
    if (!mesh.bindMatrix.equals(new T.Matrix4())) throw Error('unexpected mesh bind')
    const poses = new Float32Array(await (await fetch('/slice.bin')).arrayBuffer())
    if (poses.length !== count * 1040) throw Error('slice length')
    joints.computeBoneTexture()
    let current, checked
    joints.update = () => {
      joints.boneMatrices.set(current)
      joints.boneTexture.needsUpdate = true
    }
    for (const op of ['texImage2D', 'texSubImage2D']) {
      const raw = gl[op]
      gl[op] = function (...args) {
        const j = args[8]
        if (j instanceof Float32Array && j.length === 1600) {
          const original = new Uint32Array(current.buffer, current.byteOffset, 1040)
          const upload = new Uint32Array(j.buffer, j.byteOffset, 1040)
          if (!original.every((x, i) => upload[i] === x)) throw Error('changed joint data')
          checked++
        }
        return raw.apply(this, args)
      }
    }
    window.capture = (i, png) => {
      current = poses.subarray(i * 1040, (i + 1) * 1040)
      checked = 0
      renderer.render(scene, camera)
      const { calls, triangles } = renderer.info.render
      if (checked !== 1 || calls !== 2 || triangles !== 338404)
        throw Error('unexpected render ' + [checked, calls, triangles])
      return {
        jpg: canvas.toDataURL('image/jpeg', 0.94).split(',')[1],
        png: png ? canvas.toDataURL('image/png').split(',')[1] : null,
      }
    }
    return gpu
  }
}
const site = 'https://seat.invalid'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_BIN || '/usr/bin/chromium',
  headless: true,
  args: [
    '--disable-dev-shm-usage',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
  ],
})
const report = {
  scope:
    'Diagnostic native pose replay in isolation. Same Character materials. Fixed new camera and lighting, no game world, carriage, controls or expression updates.',
  character,
  first,
  last,
  framesPerActor: n,
  width,
  height,
  cameraShared: true,
  draws: 2,
  triangles: 338404,
  verifiedUploads: 0,
  browser: browser.version(),
  observations: {},
}
try {
  for (const run of models) {
    const cx = await browser.newContext({ serviceWorkers: 'block' }),
      page = await cx.newPage(),
      errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 300))
    })
    const contents = new Map([
      [site + '/', ['text/html', '<!doctype html><meta charset="utf-8"><script src="/look.js"></script>']],
      [site + '/look.js', ['text/javascript', packed.outputFiles[0].contents]],
      [site + '/model.glb', ['model/gltf-binary', run.glb]],
      [site + '/slice.bin', ['application/octet-stream', run.subset]],
    ])
    await cx.route('**/*', async (route) => {
      const row = contents.get(route.request().url())
      if (!row) {
        errors.push('unexpected request')
        return route.abort()
      }
      await route.fulfill({
        status: 200,
        contentType: row[0],
        body: typeof row[1] === 'string' ? row[1] : Buffer.from(row[1]),
      })
    })
    await page.goto(site + '/', { timeout: 180000 })
    assert.deepEqual(errors, [])
    const gpu = await page.evaluate((arg) => window.present()(arg), { camera, frames: n })
    assert(gpu.includes('SwiftShader'))
    const images = {},
      film = []
    for (let i = 0; i < n; i++) {
      const tick = i + first
      const { jpg, png } = await page.evaluate(
        ([i, keep]) => window.capture(i, keep),
        [i, milestones.includes(tick)],
      )
      assert.deepEqual(errors, [])
      const name = String(i + 1).padStart(3, '0') + '.jpg',
        bytes = Buffer.from(jpg, 'base64')
      save(join(out, run.name, 'film', name), bytes)
      film.push({ tick, name, sha256: sha(bytes) })
      if (png) {
        const raw = Buffer.from(png, 'base64')
        images[tick] = sha(raw)
        save(join(out, run.name, tick + '.png'), raw)
      }
      report.verifiedUploads++
    }
    await cx.close()
    const raw = { mode: 'native-seat-view', state: 'DIAGNOSTIC', images, film }
    save(join(out, run.name, 'capture.json'), JSON.stringify(raw, null, 2) + '\n')
    report.observations[run.name] = {
      gpu,
      model: run.digest,
      seatPoseHash: run.poseHash,
      interval: sha(run.subset),
      filmDigest: sha(JSON.stringify(film)),
      pngDigest: sha(JSON.stringify(images)),
      pngCount: milestones.length,
    }
  }
} finally {
  await browser.close()
}
assert.equal(report.verifiedUploads, 2 * n)
console.log(JSON.stringify(report, null, 2))
