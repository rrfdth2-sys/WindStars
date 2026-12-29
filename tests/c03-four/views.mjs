// Full-precision pose replay only. Use the original Character shading, GLB and actor matrices.
// This isolated camera view is separate from raw views of the complete Web world.
import assert from 'node:assert/strict'
import { readFileSync as read, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { identity, sha, save, json, report, source } from '../../forge/c03-four/verify.mjs'
const [work, out] = process.argv.slice(2).map((p) => resolve(p)),
  host = join(work, 'D/coach')
assert.equal(source(host).sha256, identity.source)
const model = read(join(work, 'D/review/web/liora.glb'))
assert.equal(sha(model), identity.model)
assert.equal(sha(read(join(host, 'src/character.ts'))), identity.character)
mkdirSync(out, { mode: 0o700 })
const panels = [
  {
    file: 'movement',
    columns: ['D', 'F', 'J'],
    rows: [
      ['pair', 36, '原地'],
      ['pair', 52, '跑步'],
      ['pair', 100, '起跳'],
      ['pair', 161, '下落'],
      ['pair', 424, '落地'],
    ],
    camera: { width: 300, height: 330, eye: [0.48, 0.11, 1], aim: [0, 1.03, 0], heightM: 2.27 },
  },
  {
    file: 'sleeves',
    columns: ['D', 'J'],
    rows: [
      ['variation', 400, '冲刺'],
      ['pair', 103, '起跳 · 左右换臂'],
      ['pair', 337, '反侧起跳'],
      ['variation', 664, '起跳 · 残留接触'],
      ['pair', 424, '屈膝缓冲'],
      ['stationary', 147, '下劈落地'],
    ],
    camera: { width: 422, height: 300, eye: [-0.44, 0.09, 1], aim: [0, 1.29, 0], heightM: 1.23 },
  },
]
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
    actor.actor.traverse((o) => {
      if (o.isMesh) o.frustumCulled = false
    })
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
      // Track only actor translation. Same orthographic view within a row.
      const center = new T.Vector3(current[12], current[13] + c.aim[1], current[14])
      camera.position.copy(center).addScaledVector(eye, 6)
      camera.lookAt(center)
      mesh.frustumCulled = false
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
const site = 'https://liora.invalid'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_BIN,
  headless: true,
  args: [
    '--disable-dev-shm-usage',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--disable-background-networking',
  ],
})
const outputs = []
try {
  for (const p of panels) {
    const poses = [],
      frames = []
    for (const [mode, tick, label] of p.rows) {
      for (const variant of p.columns) {
        const path = join(work, mode + '-' + variant),
          m = json(join(path, 'capture.json')),
          b = read(join(path, 'poses.bin'))
        assert.equal(m.model, identity.model)
        assert.equal(sha(b), m.poseHash)
        assert.equal(m.variant, variant)
        const f = m.frames[tick - 1]
        assert.equal(f.tick, tick)
        const raw = b.subarray(4160 * (tick - 1), 4160 * tick)
        poses.push(raw)
        frames.push({ mode, tick, label, variant, anim: f.anim, sha256: sha(raw) })
      }
    }
    const ctx = await browser.newContext({ offline: true, serviceWorkers: 'block', locale: 'zh-CN' })
    const page = await ctx.newPage(),
      errors = []
    page.on('pageerror', (e) => errors.push(String(e)))
    const resources = new Map([
      [site + '/', ['text/html', '<!doctype html><meta charset=utf-8><script src="/view.js"></script>']],
      [site + '/view.js', ['text/javascript', packed.outputFiles[0].contents]],
      [site + '/model.glb', ['model/gltf-binary', model]],
      [site + '/slice.bin', ['application/octet-stream', Buffer.concat(poses)]],
    ])
    await ctx.route('**/*', async (route) => {
      const row = resources.get(route.request().url())
      if (!row) return route.abort()
      await route.fulfill({
        status: 200,
        contentType: row[0],
        body: typeof row[1] === 'string' ? row[1] : Buffer.from(row[1]),
      })
    })
    await page.goto(site + '/', { timeout: 90000 })
    const gpu = await page.evaluate((arg) => window.present()(arg), {
      camera: p.camera,
      frames: poses.length,
    })
    assert(gpu.includes('SwiftShader'))
    const image = await page.evaluate(async ({ camera, columns, rows }) => {
      const { width: w, height: h } = camera
      const pad = 10,
        top = 50,
        foot = 38,
        c = document.createElement('canvas')
      c.width = (w + pad) * columns.length + pad
      c.height = top + (h + foot) * rows.length
      const a = c.getContext('2d'),
        family = '"Noto Sans CJK SC",sans-serif'
      a.fillStyle = '#0b1d2a'
      a.fillRect(0, 0, c.width, c.height)
      a.textAlign = 'center'
      a.font = '600 19px ' + family
      const labels = { D: 'D  ·  原版', F: 'F  ·  暂缓', J: 'J  ·  候选' }
      columns.forEach((k, i) => {
        a.fillStyle = k === 'J' ? '#81dfcf' : '#e2ebf4'
        a.fillText(labels[k], pad + (w + pad) * i + w / 2, 32)
      })
      const png = []
      for (let i = 0; i < rows.length; i++) {
        for (let j = 0; j < columns.length; j++) {
          const x = pad + (w + pad) * j,
            y = top + (h + foot) * i
          const data = window.capture(i * columns.length + j, true).png
          const img = new Image()
          img.src = 'data:image/png;base64,' + data
          await img.decode()
          a.drawImage(img, x, y)
          png.push(data)
        }
        a.font = '500 16px ' + family
        a.fillStyle = '#c9d9e8'
        a.fillText(
          rows[i][2] + '    ·    ' + rows[i][0] + '  ' + rows[i][1],
          c.width / 2,
          top + (h + foot) * (i + 1) - 13,
        )
      }
      return { png, board: c.toDataURL('image/jpeg', 0.945).split(',')[1], sizes: [c.width, c.height] }
    }, p)
    assert.deepEqual(errors, [])
    const b = Buffer.from(image.board, 'base64')
    save(join(out, p.file + '.jpg'), b)
    for (let i = 0; i < frames.length; i++) {
      const png = Buffer.from(image.png[i], 'base64')
      frames[i].png = sha(png)
      save(join(out, p.file, String(i) + '.png'), png)
    }
    if (p.file === 'movement') assert.equal(new Set(frames.slice(0, 3).map((x) => x.png)).size, 1)
    outputs.push({
      view: p.file,
      camera: p.camera,
      engine: gpu,
      images: frames,
      size: image.sizes,
      hash: sha(b),
      drawCalls: 2,
      triangles: 338404,
    })
    console.log(p.file, sha(b), b.length, frames.length)
    await ctx.close()
  }
  report(join(out, 'views.json'), { model: identity.model, character: identity.character, outputs })
} finally {
  await browser.close()
}
