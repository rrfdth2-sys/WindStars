// R20 court harness. Keep all rendered PNGs in the private output directory.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
const [source, dest] = process.argv.slice(2)
assert(source && dest, 'node web.mjs PRIVATE_R20 PRIVATE_OUTPUT')
const root = resolve(source),
  out = resolve(dest)
const sha = (b) => createHash('sha256').update(b).digest('hex')
mkdirSync(out, { recursive: true })
process.chdir(root)
process.env.VITE_C03_COURT = '1'
const { withBrowser, manual } = await import(pathToFileURL(join(root, 'tests/browser.mjs')))
const data = { model: sha(readFileSync('public/liora.glb')), files: {}, frames: [], taps: [], hits: [] }
function store(name, bytes) {
  writeFileSync(join(out, name + '.png'), bytes)
  data.files[name] = sha(bytes)
}
await withBrowser(
  async (page, context, url, browser) => {
    data.browser = browser.version()
    // Software WebGL under shared load can take minutes to finish a readback.
    page.setDefaultTimeout(360000)
    await manual(page)
    await page.addInitScript(() => {
      let seed = 7093
      Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
    })
    await page.goto('/', { timeout: 280000 })
    await page.waitForFunction(() => window.debug && window.tick, null, { timeout: 180000 })
    await page.evaluate(() => {
      window.now = 1e7
      tick(now)
    })
    await page.waitForFunction(() => document.body.dataset.ready === '1')
    data.start = await page.evaluate(() => {
      const { game: g, hero, renderer: r } = debug,
        gl = r.getContext()
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      window.hits = []
      window.skinFrames = []
      const imp = g.impact.bind(g)
      g.impact = (...args) => {
        const hp = g.foes.map((f) => f.hp)
        const v = imp(...args)
        hits.push([g.anim, g.time, hp.reduce((n, x, i) => n + x - g.foes[i].hp, 0)])
        return v
      }
      return {
        renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null,
        viewport: [innerWidth, innerHeight],
        buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
        player: g.p.toArray(),
        bones: hero.actor.getObjectByName('Liora').skeleton.bones.length,
        clips: hero.clips.size,
      }
    })
    assert.equal(data.start.bones, 65)
    assert.equal(data.start.clips, 28)
    // Render the native posed character once per orthographic review angle.
    // Reattach at the original child index before advancing the game clock.
    async function study(views) {
      const frames = await page.evaluate(async (views) => {
        const T = await import('/node_modules/three/build/three.module.js')
        const { hero } = debug,
          root = hero.root,
          parent = root.parent,
          index = parent.children.indexOf(root)
        const scene = new T.Scene(),
          camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 30)
        const gl = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
        const sun = new T.DirectionalLight(0xfff2e3, 2.12)
        sun.position.set(-3, 5, -4)
        scene.background = new T.Color(0x243349)
        scene.add(sun, sun.target, new T.HemisphereLight(0xfffaff, 0xabb7e2, 1.95), root)
        camera.layers.enable(1)
        let results = []
        try {
          for (const [name, angle, focus, span, w, h] of views) {
            const p =
              typeof focus === 'string'
                ? hero.bone(focus).getWorldPosition(new T.Vector3())
                : root.position.clone().add(new T.Vector3(...focus))
            Object.assign(camera, {
              left: (-span * w) / h / 2,
              right: (span * w) / h / 2,
              top: span / 2,
              bottom: -span / 2,
            })
            camera.position.copy(p).add(new T.Vector3(5 * Math.sin(angle), 0, -5 * Math.cos(angle)))
            camera.lookAt(p)
            camera.updateProjectionMatrix()
            gl.setSize(w, h, false)
            gl.render(scene, camera)
            results.push([
              name,
              gl.domElement.toDataURL().split(',')[1],
              gl.info.render.calls,
              gl.info.render.triangles,
            ])
          }
        } finally {
          parent.add(root)
          parent.children.splice(parent.children.indexOf(root), 1)
          parent.children.splice(index, 0, root)
          gl.dispose()
          gl.forceContextLoss()
        }
        return results
      }, views)
      for (const [name, png, calls, triangles] of frames) {
        store(name, Buffer.from(png, 'base64'))
        data.study = { calls, triangles }
      }
    }
    const advance = async (n, draw = false) =>
      page.evaluate(
        ({ n, draw }) => {
          const { renderer: r, game: g, hero, camera } = debug,
            orig = r.render
          let samples = []
          try {
            for (let k = 0; k < n; k++) {
              r.render = draw && k === n - 1 ? orig : () => {}
              tick((now += 1000 / 60))
              hero.root.updateMatrixWorld(true)
              const b = hero.bone('blade'),
                p = hero.root.position
              const mesh = hero.actor.getObjectByName('Liora'),
                sk = mesh.skeleton
              sk.update()
              const matrices = []
              for (let m = 0; m < sk.bones.length; m++) {
                const matrix = mesh.bindMatrix
                  .clone()
                  .fromArray(sk.boneMatrices, m * 16)
                  .multiply(mesh.bindMatrix)
                  .premultiply(mesh.bindMatrixInverse)
                  .premultiply(mesh.matrixWorld)
                matrix.elements[12] -= p.x
                matrix.elements[13] -= p.y
                matrix.elements[14] -= p.z
                matrices.push(...matrix.elements)
              }
              skinFrames.push(matrices)
              const world = (name, y = 0) =>
                hero
                  .bone(name)
                  .localToWorld(p.clone().set(0, y, 0))
                  .sub(p)
                  .toArray()
              const joint = (name, x, y, z) => hero.bone(name).localToWorld(p.clone().set(x, y, z))
              const toe = (s) => joint('foot' + s, 0, -0.164, -0.158)
              const knee = (s) => -hero.bone('calf' + s).rotation.x
              const palm = (s) => joint('hand' + s, s * 0.002, -0.046, -0.017)
              samples.push({
                t: g.time,
                a: g.anim,
                age: g.motion.age,
                draw: g.motion.draw,
                q: g.queue.length,
                blade: world('blade'),
                player: g.p.toArray(),
                yaw: g.yaw,
                palm: palm(1).distanceTo(joint('blade', 0, 0, 0)),
                support: palm(-1).distanceTo(joint('blade', 0, -0.088, 0)),
                toes: [-1, 1].map((s) => toe(s).toArray()),
                bend: Math.max(knee(1), knee(-1)),
                wrist: hero.bone('hand1').quaternion.angleTo(b.quaternion.clone().identity()),
                alpha: g.fx.swing.visible ? g.fx.swing.geometry.attributes.stroke.getZ(0) : 0,
                hit: hits.length,
                tip: world('blade', 1.085),
                pelvis: world('pelvis'),
                left: world('foot-1'),
                right: world('foot1'),
                trail: g.fx.swing.visible,
                root: p.toArray(),
                camera: [...camera.position.toArray(), ...camera.quaternion.toArray(), camera.fov],
                render: r.render === orig ? [r.info.render.calls, r.info.render.triangles] : null,
              })
            }
          } finally {
            r.render = orig
          }
          return samples
        },
        { n, draw },
      )
    const photo = async (name) => store(name, await page.screenshot({ timeout: 360000 }))
    const tap = async (id) => page.locator('#' + id).tap()
    await tap('home')
    data.idle = (await advance(36, true)).at(-1)
    await photo('court')
    await study([
      ['front', 0, [0, 0.95, 0], 2.06, 580, 1100],
      ['side', Math.PI / 2, [0, 0.95, 0.26], 2.06, 780, 1100],
      ['back', Math.PI, [0, 0.95, 0], 2.06, 580, 1100],
      ['face', 0, [0, 1.632, -0.08], 0.4, 680, 680],
      ['braid', Math.PI, [0, 1.38, 0.15], 0.96, 882, 890],
      ['hand', 0.46, 'hand1', 0.28, 520, 520],
      ['hem', -0.36, [0, 1.05, 0], 0.58, 680, 560],
    ])
    const stops = new Set([
      5, 9, 12, 14, 18, 27, 33, 37, 39, 54, 60, 62, 64, 69, 86, 96, 99, 101, 106, 116, 132,
    ])
    const input = [0, 23, 48, 75]
    await page.evaluate(() => {
      skinFrames.splice(0, skinFrames.length - 1)
    })
    let i = 0
    while (i < 155) {
      if (input.includes(i)) {
        await tap('attack')
        data.taps.push([
          i,
          await page.evaluate(() => [debug.game.anim, debug.game.motion.age, debug.game.queue.length]),
        ])
      }
      let end = i + 1
      while (end < 155 && !stops.has(end) && !input.includes(end)) end++
      data.frames.push(...(await advance(end - i, stops.has(end))))
      i = end
      if (stops.has(i)) await photo('slash-' + i)
      if ([14, 37, 64, 101].includes(i))
        await study([
          ['grip-' + i, 0.87, 'hand1', 0.3, 600, 600],
          ['strike-' + i, 1.25, [0, 1.03, -0.42], 2.7, 1000, 780],
          ['chase-' + i, Math.PI - 0.57, [0, 1.08, 0], 2.33, 780, 800],
        ])
    }
    data.hits = await page.evaluate(() => hits)
    data.label = await page.locator('#en').textContent()
    const matrixBytes = Buffer.from(
      await page.evaluate(() => {
        const arr = new Uint8Array(new Float32Array(skinFrames.flat()).buffer)
        let text = ''
        for (let i = 0; i < arr.length; i += 0x6000)
          text += String.fromCharCode(...arr.subarray(i, i + 0x6000))
        return btoa(text)
      }),
      'base64',
    )
    assert.equal(matrixBytes.length, 156 * 65 * 16 * 4)
    writeFileSync(join(out, 'poses.bin'), matrixBytes, { mode: 0o600 })
    data.poseHash = sha(matrixBytes)
    // Use the original touch orbit control and current game camera.
    const cdp = await page.context().newCDPSession(page)
    data.orbit = {}
    for (const [name, target] of [
      ['front', 628],
      ['quarter', 471],
      ['side', 314],
      ['rear', 157],
    ]) {
      // KeyT is the court's reset action. Check the observed angle before
      // dragging because a prior touch click can be coalesced by the browser.
      await page.keyboard.press('KeyT')
      const startPose = (await advance(26)).at(-1)
      const azimuth = (point, player) => Math.atan2(point[0] - player[0], point[2] - player[2])
      const from = azimuth(startPose.camera, startPose.player)
      assert(Math.abs(from) < 1e-6, 'court did not reset to rear view')
      const px = Math.round(target + from / 0.005)
      const start = 100
      for (const [type, x] of [
        ['touchStart', start],
        ['touchMove', start + px],
        ['touchEnd', 0],
      ])
        await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: 100 }] : [] })
      data.orbit[name] = (await advance(10, true)).at(-1).camera
      assert(
        Math.abs(azimuth(data.orbit[name], startPose.player) + target * 0.005) < 1e-6,
        'wrong orbit angle',
      )
      await photo('court-' + name)
    }
    console.log(data.start, data.study, data.hits, data.label)
    writeFileSync(join(out, 'capture.json'), JSON.stringify(data, null, 2) + '\n')
    assert.deepEqual(
      data.hits.map((r) => r[2]),
      [19, 24, 29, 34],
    )
    assert.match(data.label, /命中 4/)
  },
  { viewport: { width: 1060, height: 540 }, deviceScaleFactor: 1 },
)
