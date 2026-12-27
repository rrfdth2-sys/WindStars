// Test driver only. The exact R8-69 desktop launcher (new inventory pin) opens
// the complete offline world with an empty profile. No debugger or save seed.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync as read, mkdirSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { save } from '../../forge/c03-r8/prepare.mjs'
import { sha } from '../../forge/c03-character-art-motion/glb.mjs'
const [job, out] = process.argv.slice(2).map((p) => resolve(p))
const dir = join(job, 'review'),
  launcher = join(dir, 'play.mjs')
const proof = JSON.parse(read(join(job, 'build.json')))
const host = await import(pathToFileURL(launcher))
assert.equal(
  sha(
    read(launcher, 'utf8').replace(
      host.expected,
      '809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a',
    ),
  ),
  proof.stockLauncher,
)
const files = host.validate()
assert.equal(host.expected, proof.review.sha256)
const main = files.filter((f) => /^assets\/index-.*\.js$/.test(f.name))
assert.equal(main.length, 1)
const owners = [
  ...new Set(
    [...read(join(dir, 'web', main[0].name), 'utf8').matchAll(/requestAnimationFrame\(([\w$]+)\)/g)].map(
      (m) => m[1],
    ),
  ),
]
assert.equal(owners.length, 1)
const { chromium } = createRequire(launcher)('./runtime/index.js')
const launch = chromium.launchPersistentContext.bind(chromium)
chromium.launchPersistentContext = async (...args) => {
  const cx = await launch(...args)
  await cx.addInitScript(
    ({ owner, entry }) => {
      if (location.href !== entry) return
      let seed = 7093
      Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
      const raf = requestAnimationFrame.bind(window)
      let first = true,
        clock = 0,
        anim = null
      window.requestAnimationFrame = (f) => {
        if (f.name !== owner) return raf(f)
        if (first) {
          first = false
          return raf(() => f(1e7))
        }
        if (anim) throw Error('Two frames queued')
        anim = f
        return 0
      }
      window.c03Next = (n) => {
        const f = anim
        if (!f) throw Error('No frame queued')
        anim = null
        clock += n
        f(1e7 + (clock * 1000) / 60 + 0.01)
        return clock
      }
      for (const op of ['texImage2D', 'texSubImage2D']) {
        const gl = WebGL2RenderingContext.prototype,
          old = gl[op]
        gl[op] = function (...args) {
          const a = args[8]
          if (a instanceof Float32Array && a.length === 1600 && a[15] === 1 && a[1039] === 1) {
            window.upload = a.slice(0, 1040)
            window.uploads = (window.uploads || 0) + 1
          }
          return old.apply(this, args)
        }
      }
    },
    { owner: owners[0], entry: host.entry },
  )
  return cx
}
mkdirSync(out, { mode: 0o700 })
const args = [
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  '--disable-background-networking',
  '--disable-background-timer-throttling',
  '--disable-renderer-backgrounding',
  '--disable-audio-output',
  '--disable-dev-shm-usage',
  '--enable-angle-features=enableParallelCompileAndLink',
]
const viewport = { width: 672, height: 420 }
const { page, ctx, seen, errors, fresh } = await host.openWorld({
  test: { directory: out, browser: process.env.CHROMIUM_BIN || '/usr/bin/chromium', viewport, args },
})
try {
  assert(fresh && page.url() === host.entry && seen.has('liora.glb'))
  const start = await page.evaluate(() => {
    const world = document.querySelector('#world'),
      q = world.c03ReadOnly
    const gl = world.getContext('webgl2'),
      ext = gl.getExtension('WEBGL_debug_renderer_info')
    world.dispatchEvent(new WheelEvent('wheel', { deltaY: -670, bubbles: true }))
    return {
      engine: gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
      bones: q.bones,
      clips: q.clips.length,
      skills: q.courtSkills,
      colliders: q.colliders,
      services: JSON.parse(world.dataset.m02DualTrains).length,
      forgeClosed: !JSON.parse(world.dataset.m02RecoveredForge).routable,
      quality: document.querySelector('#quality').selectedIndex,
      dimensions: [world.width, world.height],
      buffer: world.__p0SealedRead().steps,
    }
  })
  console.log('spawn', start)
  assert(
    start.bones === 65 && start.clips === 28 && start.skills && start.forgeClosed && start.services === 3,
  )
  const poses = [],
    frames = [],
    images = {}
  async function advance(n, label = null) {
    const result = await page.evaluate(
      ({ n, label }) => {
        const c = document.querySelector('#world')
        window.uploads = 0
        if (label) c.requestRenderOwnerAudit()
        const tick = window.c03Next(n),
          q = c.c03ReadOnly,
          yard = JSON.parse(c.dataset.m02UnifiedYard)
        const receiver = yard.receiver
        const draws = label
          ? JSON.parse(c.dataset.wsRenderOwnerAudit)
              .owners.filter(
                (a) =>
                  a.examples.some((x) => x.includes('Liora')) ||
                  (a.triangles >= 169202 && a.triangles % 169202 === 0),
              )
              .map((a) => [a.uniqueObjects, a.draws, a.triangles])
          : null
        return {
          label,
          tick,
          n,
          step: c.__p0SealedRead().steps,
          anim: q.anim,
          action: q.action,
          age: q.age,
          p: q.p,
          grounded: q.grounded,
          pose: q.pose,
          charge: q.charge,
          renderer: q.renderer,
          draws,
          closed:
            !yard.routeGrant &&
            receiver.closed &&
            receiver.bufferEnabled &&
            receiver.bufferSolid &&
            !receiver.authority &&
            !receiver.donorMounted,
          uploads: window.uploads,
          matrix: window.uploads ? btoa(String.fromCharCode(...new Uint8Array(window.upload.buffer))) : null,
          png: label ? c.toDataURL('image/png').split(',')[1] : null,
        }
      },
      { n, label },
    )
    const { matrix, png, ...row } = result
    console.log(row.tick, row.step, row.label, row.anim, row.age, row.uploads, JSON.stringify(row.draws))
    assert(row.closed && row.uploads === 1 && row.renderer.calls > 0)
    row.poseIndex = frames.length
    poses.push(Buffer.from(matrix, 'base64'))
    if (label) {
      const bytes = Buffer.from(png, 'base64')
      save(join(out, label + '.png'), bytes)
      images[label] = sha(bytes)
    }
    frames.push(row)
    return row
  }
  for (const n of [1, 5, 5, 5, 5]) await advance(n)
  await advance(5, 'idle')
  await page.keyboard.down('w')
  for (let i = 1; i <= 10; i++) await advance(4, i === 6 ? 'run-a' : i === 9 ? 'run-b' : null)
  await page.keyboard.up('w')
  await page.keyboard.press('Space')
  for (let i = 1; i <= 17; i++)
    await advance(4, { 2: 'jump', 6: 'apex', 10: 'fall-a', 13: 'fall-b', 16: 'recover' }[i] || null)
  for (let i = 0; i < 6 && !frames.at(-1).grounded; i++) await advance(5, i === 2 ? 'late-fall' : null)
  await advance(4, 'land')
  await advance(5, 'settle')
  const bytes = Buffer.concat(poses)
  save(join(out, 'poses.bin'), bytes)
  const report = {
    mode: 'R8-69',
    variant: proof.variant,
    model: proof.model,
    entry: page.url(),
    manualClock: true,
    viewport,
    start,
    web: host.expected,
    loaded: seen.size,
    errors,
    poseCount: poses.length,
    poseHash: sha(bytes),
    frames,
    marks: [],
    images,
  }
  save(join(out, 'capture.json'), JSON.stringify(report, null, 2) + '\n')
  assert.deepEqual(errors, [])
  for (const name of ['idle', 'run', 'jump', 'fall'])
    assert(
      frames.some((r) => r.anim === name),
      name,
    )
  // Medium quality includes shadow casting. The body is submitted twice, the outline once.
  assert.equal(start.quality, 1)
  for (const r of frames.filter((r) => r.label))
    assert.deepEqual(r.draws, [
      [1, 2, 338404],
      [1, 1, 169202],
    ])
  console.log('PASS', report.variant, report.poseCount, report.poseHash)
} finally {
  await ctx.close()
}
