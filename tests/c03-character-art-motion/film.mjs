// Private comparison recording. Every PNG is rendered by the R20 game canvas.
// A manual clock keeps identical pose samples. This is not a real-time FPS test.
import assert from 'node:assert/strict'
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
const [source, folder, reference] = process.argv.slice(2)
const out = resolve(folder),
  src = resolve(source)
const prior = reference ? JSON.parse(readFileSync(resolve(reference))) : null
mkdirSync(out, { mode: 0o700 })
process.chdir(src)
process.env.VITE_C03_COURT = '1'
const { withBrowser, manual } = await import(pathToFileURL(join(src, 'tests/browser.mjs')))
const sha = (b) => createHash('sha256').update(b).digest('hex')
const result = {
  model: sha(readFileSync('public/liora.glb')),
  taps: [0, 23, 48, 75],
  frames: [],
  checksums: [],
}
await withBrowser(
  async (page) => {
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
    await page.keyboard.press('KeyT')
    const client = await page.context().newCDPSession(page)
    for (const [type, x] of [
      ['touchStart', 100],
      ['touchMove', 486],
      ['touchEnd', 0],
    ]) {
      await client.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: 112 }] : [] })
    }
    result.view = await page.evaluate(() => {
      const { game: g, renderer: r, camera } = debug,
        draw = r.render
      try {
        r.render = () => {}
        for (let i = 0; i < 36; i++) tick((now += 1000 / 60))
      } finally {
        r.render = draw
      }
      const resolve = g.impact.bind(g)
      window.resolves = []
      g.impact = (...args) => {
        const hp = g.foes.reduce((n, f) => n + f.hp, 0),
          v = resolve(...args)
        resolves.push([window.index, g.anim, hp - g.foes.reduce((n, f) => n + f.hp, 0)])
        return v
      }
      return {
        yaw: Math.atan2(camera.position.x - g.p.x, camera.position.z - g.p.z),
        size: [r.domElement.width, r.domElement.height],
      }
    })
    assert(Math.abs(result.view.yaw + 1.93) < 1e-6)
    console.log('camera', result.view)
    for (let i = 0; i < 155; i++) {
      if (result.taps.includes(i)) await page.locator('#attack').tap()
      const { payload, state } = await page.evaluate((i) => {
        window.index = i + 1
        tick((now += 1000 / 60))
        const { renderer: r, camera, game: g } = debug
        return {
          payload: r.domElement.toDataURL('image/png').split(',')[1],
          state: [
            g.time,
            g.anim,
            g.motion.age,
            resolves.length,
            ...g.p.toArray(),
            ...camera.position.toArray(),
            ...camera.quaternion.toArray(),
            camera.fov,
          ],
        }
      }, i)
      if (prior) assert.deepEqual(state, prior.frames[i])
      const bytes = Buffer.from(payload, 'base64')
      writeFileSync(join(out, String(i + 1).padStart(3, '0') + '.png'), bytes, { mode: 0o600 })
      result.frames.push(state)
      result.checksums.push(sha(bytes))
      if ((i + 1) % 25 === 0) console.log('frame', i + 1, 'of 155')
    }
    result.hits = await page.evaluate(() => resolves)
    assert.deepEqual(result.hits, [
      [14, 'slash1', 19],
      [37, 'slash2', 24],
      [64, 'slash3', 29],
      [101, 'slash4', 34],
    ])
    if (prior) assert.deepEqual(result.hits, prior.hits)
    writeFileSync(join(out, 'film.json'), JSON.stringify(result) + '\n')
    console.log('verified', result.hits, sha(JSON.stringify(result.frames)))
  },
  { viewport: { width: 1070, height: 654 }, deviceScaleFactor: 1 },
)
