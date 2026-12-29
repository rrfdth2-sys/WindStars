// Instrument a fresh, offline copy of the actual play.mjs --high entry.
// Preserve the scheduler's timestamp, native input handlers, solver and adaptive quality.
import assert from 'node:assert/strict'
import { readFileSync as read, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { identity, sha, save, json, report, manifest } from '../../forge/c03-four/verify.mjs'
const [job, out] = process.argv.slice(2, 4).map((p) => resolve(p))
const root = join(job, 'review'),
  launcher = join(root, 'play.mjs'),
  proof = json(join(job, 'build/receipt.json'))
assert.equal(sha(read(launcher)), proof.launcher)
assert.equal(manifest(join(root, 'runtime')).sha256, identity.runtime)
assert.equal(sha(read(join(root, 'web/liora.glb'))), identity.model)
const host = await import(pathToFileURL(launcher))
assert.equal(host.validate().length, 101)
assert.equal(host.expected, proof.web)
const { chromium } = createRequire(launcher)('./runtime/index.js')
const original = chromium.launchPersistentContext.bind(chromium)
function observe(entry) {
  if (location.href !== entry) return
  const records = (window.__c03Trace = { active: false, frames: [], touch: [], shots: {}, bad: [] })
  let matrix = null,
    uploads = 0
  for (const name of ['texSubImage2D', 'texImage2D']) {
    const gl = WebGL2RenderingContext.prototype,
      fn = gl[name]
    gl[name] = function (...args) {
      const a = args[8]
      if (records.active && a instanceof Float32Array && a.length === 1600 && a[15] === 1 && a[1039] === 1) {
        matrix = a.slice(0, 1040)
        uploads++
      }
      return fn.apply(this, args)
    }
  }
  for (const name of ['pointerdown', 'pointerup', 'pointercancel']) {
    document.addEventListener(
      name,
      (e) => {
        if (!records.active) return
        const el = e.target.closest('button,#stick') || e.target
        records.touch.push({
          event: name,
          id: el.id,
          label: el.getAttribute('aria-label') || el.id,
          source: e.pointerType,
          trusted: e.isTrusted,
          after: records.frames.length,
          x: e.clientX,
          y: e.clientY,
        })
      },
      true,
    )
  }
  const raf = requestAnimationFrame.bind(window)
  window.requestAnimationFrame = (fn) =>
    raf((ts) => {
      const result = fn(ts)
      if (!records.active || !matrix) return result
      const c = document.querySelector('#world'),
        q = c.c03ReadOnly
      const step = c.__p0SealedRead().steps
      const yard = JSON.parse(c.dataset.m02UnifiedYard),
        receiver = yard.receiver
      const closed =
        !yard.routeGrant &&
        receiver.closed &&
        receiver.bufferEnabled &&
        receiver.bufferSolid &&
        !receiver.authority &&
        !receiver.donorMounted
      const { anim, action, age, pose, grounded, p, renderer, charge, busy } = q
      const poseIndex = records.frames.length
      let draws = null
      if (c.dataset.wsRenderOwnerAudit && records.audit) {
        const audit = JSON.parse(c.dataset.wsRenderOwnerAudit)
        draws = audit.owners
          .filter(
            (a) =>
              a.examples.some((x) => x.includes('Liora')) ||
              (a.triangles >= 169202 && a.triangles % 169202 === 0),
          )
          .map((a) => [a.uniqueObjects, a.draws, a.triangles])
        records.audit = false
      }
      if (
        !closed ||
        busy ||
        uploads !== 1 ||
        !q.courtSkills ||
        q.bones !== 65 ||
        q.clips.length !== 28 ||
        renderer.calls <= 0
      )
        records.bad.push({ poseIndex, closed, busy, uploads })
      const mat = btoa(String.fromCharCode(...new Uint8Array(matrix.buffer)))
      records.frames.push({
        tick: poseIndex + 1,
        poseIndex,
        ts,
        step,
        anim,
        action,
        age,
        pose,
        grounded,
        p,
        charge,
        closed,
        busy,
        renderer,
        draws,
        uploads,
        quality: document.querySelector('#quality').selectedIndex,
        dimensions: [c.width, c.height],
        mat,
      })
      matrix = null
      uploads = 0
      if (
        [
          'idle',
          'run',
          'sprint',
          'jump',
          'air',
          'fall',
          'land',
          'hard',
          'lunge',
          'thrust',
          'riser',
          'chase',
          'dodge',
          'slash1',
          'returnCut',
          'wheelCut',
          'plunge',
        ].includes(anim) &&
        !records.shots[anim] &&
        (anim !== 'run' || age >= 0.06) &&
        (anim !== 'idle' || grounded) &&
        (anim !== 'air' || records.shots.jump)
      ) {
        records.shots[anim] = { index: poseIndex, png: c.toDataURL('image/png').split(',')[1] }
      }
      return result
    })
}
chromium.launchPersistentContext = async (dir, opts) => {
  assert.equal(dir, join(out, 'Profile'))
  const ctx = await original(dir, { ...opts, hasTouch: true, isMobile: true, locale: 'zh-CN' })
  await ctx.addInitScript(observe, host.entry)
  return ctx
}
mkdirSync(out, { mode: 0o700 })
const browser = process.env.CHROMIUM_BIN
const engine = sha(read(browser))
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
const viewport = { width: 844, height: 390 }
const { ctx, page, fresh, errors, seen } = await host.openWorld({
  high: true,
  test: { directory: out, browser, viewport, args },
})
let failure = null,
  start
try {
  assert(fresh && page.url() === host.entry && seen.has('liora.glb'))
  page.setDefaultTimeout(100000)
  await page.mouse.move(412, 164)
  await page.mouse.wheel(0, -630)
  start = await page.evaluate(() => {
    const c = document.querySelector('#world'),
      q = c.c03ReadOnly,
      gl = c.getContext('webgl2'),
      ext = gl.getExtension('WEBGL_debug_renderer_info')
    const points = {}
    for (const id of ['stick', 'jump', 'run', 'Q', 'E', 'attack', 'dodge']) {
      const el = document.getElementById(id),
        r = el.getBoundingClientRect()
      const x = Math.round(r.left + r.width / 2),
        y = Math.round(r.top + r.height * (id === 'stick' ? 0.12 : 0.5))
      const target = document.elementFromPoint(x, y)
      points[id] = { x, y, visible: !!target && el.contains(target), target: target?.closest('[id]')?.id }
    }
    const t = window.__c03Trace
    t.active = true
    if (c.requestRenderOwnerAudit) {
      c.requestRenderOwnerAudit()
      t.audit = true
    }
    return {
      points,
      engine: gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
      bones: q.bones,
      clips: q.clips,
      skills: q.courtSkills,
      services: JSON.parse(c.dataset.m02DualTrains).length,
      forgeClosed: !JSON.parse(c.dataset.m02RecoveredForge).routable,
      colliders: q.colliders,
      bodies: q.bodies,
      quality: document.querySelector('#quality').selectedIndex,
      screen: [innerWidth, innerHeight],
      initial: q.p,
    }
  })
  console.log('spawn', JSON.stringify(start))
  assert(
    start.bones === 65 &&
      start.clips.length === 28 &&
      start.skills &&
      start.quality === 2 &&
      start.services === 3 &&
      start.forgeClosed,
  )
  const cdp = await ctx.newCDPSession(page)
  const point = (id, n) => {
    const { x, y, visible, target } = start.points[id]
    assert(visible, id + ' covered by ' + target)
    return { x, y, id: n }
  }
  const send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  const tap = async (id) => {
    const { x, y } = point(id, 1)
    await page.touchscreen.tap(x, y)
  }
  async function until(names, count = 1, after = 0) {
    const obs = await page.waitForFunction(
      ({ names, count, after }) => {
        const a = window.__c03Trace.frames.slice(after),
          hit = a.filter((f) => names.includes(f.anim))
        if (hit.length < count && a.length < 32) return false
        const f = hit[count - 1] || a.at(-1)
        return [hit.length >= count, f.tick, f.step, f.anim, f.age]
      },
      { names, count, after },
      { polling: 70, timeout: 125000 },
    )
    const [ok, tick, ...info] = await obs.jsonValue()
    console.log(names.join('|'), ok, tick, ...info)
    await obs.dispose()
    if (!ok) throw Error('Did not see ' + names)
    return tick
  }
  const idle = await until(['idle'], 2)
  const stick = point('stick', 1)
  await send('touchStart', stick)
  const run = await until(['run'], 3, idle)
  await send('touchStart', stick, point('run', 2))
  const sprint = await until(['sprint'], 2, run)
  await send('touchStart', stick, point('run', 2), point('jump', 3))
  await send('touchEnd')
  const jump = await until(['jump', 'air'], 1, sprint)
  const land = await until(['land', 'hard'], 1, jump)
  const settled = await until(['idle'], 1, land)
  await tap('Q')
  const lunge = await until(['lunge'], 4, settled)
  await tap('Q')
  const thrust = await until(['thrust'], 1, lunge)
  const ready = await until(['idle'], 1, thrust)
  await tap('E')
  const rise = await until(['riser'], 3, ready)
  await tap('Q')
  const chase = await until(['chase'], 1, rise)
  const down = await until(['idle'], 1, chase)
  await tap('dodge')
  await until(['dodge'], 2, down)
} catch (err) {
  failure = String(err).split('\n')[0]
  console.error(failure)
} finally {
  try {
    const data = await page.evaluate(() => {
      const t = window.__c03Trace
      t.active = false
      return t
    })
    const { frames, shots, touch, bad } = data,
      raw = [],
      images = {}
    for (const [key, { index, png }] of Object.entries(shots)) {
      const bytes = Buffer.from(png, 'base64')
      save(join(out, key + '.png'), bytes)
      images[key] = { tick: index + 1, step: frames[index].step, sha256: sha(bytes), bytes: bytes.length }
    }
    for (const f of frames) {
      const buf = Buffer.from(f.mat, 'base64')
      assert.equal(buf.length, 4160)
      raw.push(buf)
      delete f.mat
    }
    const poses = Buffer.concat(raw)
    save(join(out, 'poses.bin'), poses)
    report(join(out, 'capture.json'), {
      variant: proof.variant,
      source: proof.source,
      model: proof.model,
      web: proof.web,
      launcher: proof.launcher,
      runtime: proof.runtime,
      engine,
      entry: host.entry,
      viewport,
      fresh,
      mode: 'world',
      start,
      frames,
      poseCount: frames.length,
      poseHash: sha(poses),
      touch,
      images,
      loaded: seen.size,
      bad,
      failure,
      errors,
    })
    console.log(
      'recorded',
      frames.length,
      Object.keys(images),
      'bad',
      bad.length,
      'errors',
      errors.length,
      'draws',
      frames.find((f) => f.draws)?.draws,
    )
    assert(
      !failure &&
        !errors.length &&
        !bad.length &&
        frames.length &&
        frames.every((f) => f.quality === 2) &&
        touch.every((e) => e.trusted && e.source === 'touch'),
    )
  } finally {
    await ctx.close()
  }
}
