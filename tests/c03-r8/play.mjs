// Unmodified production index. All browser network requests are fulfilled
// from a verified Web tree. This test does not call a game/debug method.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { readFileSync as read, mkdirSync, realpathSync } from 'node:fs'
import { join, extname, resolve, sep } from 'node:path'
import { entries, summary, fresh, save } from '../../forge/c03-r8/prepare.mjs'
import { sha } from '../../forge/c03-character-art-motion/glb.mjs'
const [mode, webArg, fixture, dest, option] = process.argv.slice(2)
const handsOn = option === '--open'
assert(
  (process.argv.length === 6 && !option) ||
    (process.argv.length === 7 && handsOn && ['surface', 'crystal', 'yard'].includes(mode)),
  'node play.mjs SCENE WEB FIXTURE NEW_PRIVATE_DIR [--open]',
)
const web = realpathSync(webArg),
  out = fresh(dest, web, realpathSync(resolve(fixture, '..')))
const origin = 'https://appassets.androidplatform.net',
  viewport = { width: 1280, height: 840 }
const files = entries(web),
  manifest = summary(files),
  receipt = JSON.parse(read(web + '.receipt.json'))
assert.deepEqual(manifest, receipt.result)
assert.equal(receipt.source.world, '5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4')
assert(
  ['surface', 'crystal', 'yard', 'preview', 'pilot', 'smoke', 'threshold', 'realtime', 'aligned'].includes(
    mode,
  ),
)
const model = sha(read(join(web, 'liora.glb')))
assert.equal(model, receipt.source.c03Model.sha256)
const seed = read(fixture, 'utf8')
assert.equal(sha(seed), 'c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0')
const sample = JSON.parse(seed)
if (mode === 'crystal')
  sample.position = { region: 'windstars.base.selenite', layer: 'L-1', xyz: [0, 0.015, 1], yaw: 0 }
else if (!['yard', 'smoke', 'realtime'].includes(mode)) sample.position = null
const old = {
  'windstars.save.2': JSON.stringify(sample),
  'wind-stars-v1': '{"open":[0,1],"found":[5,20]}',
  'windstars.backup.pre2': '{"open":[0],"found":[5]}',
  'windstars.backup.import': seed,
  'windstars.u01-g-copy-v2.windstars.save.2': seed,
  'windstars.u01-g-ridge-link-copy-v2.windstars.save.2': seed,
}
const script = files.filter((f) => /^assets\/index-[\w-]+\.js$/.test(f.name))
assert.equal(script.length, 1)
const owners = new Set(
  [...read(join(web, script[0].name), 'utf8').matchAll(/requestAnimationFrame\(([\w$]+)\)/g)].map(
    (m) => m[1],
  ),
)
assert.equal(owners.size, 1)
const manual = !handsOn && mode !== 'realtime'
const deviceScaleFactor = +process.env.C03_DPR || 0.82
const record = {
  mode,
  state: 'HOLD',
  model,
  manifest,
  viewport,
  deviceScaleFactor,
  manual,
  images: {},
  frames: [],
  faults: [],
  ignored: [],
  marks: [],
  touches: [],
}
const matrices = [],
  loaded = new Set()
const film = manual && ['surface', 'aligned'].includes(mode) && process.env.C03_FILM === '1'
const jpegQuality = mode === 'aligned' ? 0.92 : 0.965
if (film) {
  record.film = []
  record.jpegQuality = jpegQuality
}
mkdirSync(out, { mode: 0o700 })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_BIN || '/usr/bin/chromium',
  headless: !handsOn,
  args: handsOn
    ? []
    : [
        '--disable-dev-shm-usage',
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--disable-background-timer-throttling',
        '--disable-renderer-backgrounding',
        '--disable-backgrounding-occluded-windows',
      ],
})
const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gltf': 'model/gltf+json',
  '.glb': 'model/gltf-binary',
}
try {
  record.browser = browser.version()
  const cx = await browser.newContext({
    viewport,
    deviceScaleFactor,
    isMobile: true,
    hasTouch: true,
    serviceWorkers: 'block',
  })
  await cx.addInitScript(
    ({ origin, old, owner, manual }) => {
      if (location.origin !== origin) return
      for (const [k, v] of Object.entries(old)) localStorage.setItem(k, v)
      if (!manual) return
      let seed = 7093
      Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
      const raf = window.requestAnimationFrame.bind(window)
      window.requestAnimationFrame = (f) => {
        if (f.name !== owner) return raf(f)
        if (window.wsNext && window.wsNext !== f) throw Error('second RAF owner')
        window.wsNext = f
        return 0
      }
      // WebGL2 receives Three's 20x20 RGBA float joint texture. Copy only.
      for (const op of ['texImage2D', 'texSubImage2D']) {
        const raw = WebGL2RenderingContext.prototype[op]
        WebGL2RenderingContext.prototype[op] = function (...args) {
          const src = args[8]
          if (src instanceof Float32Array && src.length === 1600 && src[15] === 1 && src[1039] === 1) {
            window.wsSkin = src.slice(0, 1040)
            window.wsSkinCount = (window.wsSkinCount || 0) + 1
          }
          return raw.apply(this, args)
        }
      }
      window.wsStep = (steps) => {
        const fn = window.wsNext
        if (!fn) throw Error('no requestAnimationFrame queued')
        window.wsNext = null
        window.wsTick = (window.wsTick || 0) + steps
        fn(10000000 + (window.wsTick * 1000) / 60 + (window.wsTick ? 0.01 : 0))
      }
    },
    { origin, old, owner: [...owners][0], manual },
  )
  await cx.route('**/*', async (route) => {
    const u = new URL(route.request().url())
    if (u.origin !== origin) {
      record.faults.push('nonlocal request')
      return route.abort()
    }
    const name = decodeURIComponent(u.pathname),
      path = resolve(web, '.' + name)
    assert(path.startsWith(web + sep))
    if (['/favicon.ico', '/sw.js', '/__windstars_installed_build.json'].includes(name)) {
      record.ignored.push(name)
      return route.fulfill({ status: 404 })
    }
    const entry = files.find((f) => f.name === name.slice(1))
    if (!entry) {
      record.faults.push(name)
      return route.fulfill({ status: 404 })
    }
    const body = read(path)
    assert.equal(sha(body), entry.sha256)
    loaded.add(name)
    return route.fulfill({
      status: 200,
      body,
      contentType: mime[extname(path)] || 'application/octet-stream',
    })
  })
  const page = await cx.newPage(),
    cdp = await cx.newCDPSession(page)
  page.setDefaultTimeout(900000)
  page.on('pageerror', (e) => record.faults.push(e.message.slice(0, 180)))
  page.on('crash', () => record.faults.push('renderer crash'))
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('404')) console.error('console', m.text().slice(0, 140))
  })
  await page.goto(origin + '/index.html', { waitUntil: 'domcontentloaded' })
  if (manual) {
    await page.waitForFunction(
      () => !!window.wsNext || document.getElementById('loading')?.textContent.includes('失败'),
      null,
      { polling: 200 },
    )
    await page.evaluate(() => {
      if (!window.wsNext) throw Error(document.getElementById('loading').innerText)
      window.wsStep(0)
    })
  }
  await page.waitForFunction(
    () =>
      document.body.dataset.ready === '1' || document.querySelector('#loading')?.textContent.includes('失败'),
    null,
    { polling: 200 },
  )
  record.start = await page.evaluate(() => {
    if (document.body.dataset.ready !== '1') throw Error(document.getElementById('loading').innerText)
    const c = document.querySelector('#world'),
      gl = c.getContext('webgl2'),
      ext = gl.getExtension('WEBGL_debug_renderer_info')
    const q = c.c03ReadOnly,
      s = JSON.parse(c.dataset.m02RecoveredForge),
      yard = JSON.parse(c.dataset.m02UnifiedYard)
    return {
      gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      buffer: [c.width, c.height],
      position: q.p,
      clips: q.clips,
      bones: q.bones,
      tail: q.tail,
      actor: q.actor,
      colliders: q.colliders,
      skills: q.courtSkills,
      owners: JSON.parse(c.dataset.m02DualTrains).length,
      noRoute: !s.routable && !yard.routeGrant,
      receiver: yard.receiver,
      layer: JSON.parse(localStorage.getItem('windstars.u01-g-m02-unified-copy-v2.windstars.save.2')).position
        ?.layer,
    }
  })
  const s = record.start
  console.error('boot', mode, s.position, s.layer, s.owners, s.colliders, s.gpu)
  assert(
    s.bones === 65 &&
      s.clips.length === 28 &&
      s.skills &&
      s.owners === 3 &&
      s.noRoute &&
      loaded.has('/liora.glb'),
  )
  const gate = (a) => assert(a.closed && a.bufferEnabled && a.bufferSolid && !a.authority && !a.donorMounted)
  gate(s.receiver)
  if (mode === 'crystal') assert.equal(s.layer, 'L-1')
  if (sample.position === null) assert.equal(s.layer, 'L0')
  if (handsOn) {
    // A local reviewer drives the untouched game. Never count an unscripted
    // session as automated proof or silently reuse a persistent browser profile.
    record.interactive = true
    console.log('Local review ready. Close this tab to discard the temporary session.')
    await page.waitForEvent('close', { timeout: 0 })
    record.state = 'CLOSED_BY_REVIEWER'
  } else {
    const shot = (id, body) => {
      assert(!record.images[id])
      save(join(out, id + '.png'), body)
      record.images[id] = sha(body)
    }
    const hud = async (id) => shot(id, await page.screenshot({ type: 'png' }))
    const step = async (n = 1, label = null, savePose = false, audit = false, ordinal = 0) => {
      assert(manual && n > 0 && n <= 6)
      const frame = await page.evaluate(
        ({ n, label, savePose, audit, film, quality }) => {
          const canvas = document.querySelector('#world')
          window.wsSkinCount = 0
          if (audit) canvas.requestRenderOwnerAudit()
          wsStep(n)
          const q = canvas.c03ReadOnly,
            yard = JSON.parse(canvas.dataset.m02UnifiedYard)
          const auditData = audit ? JSON.parse(canvas.dataset.wsRenderOwnerAudit) : null
          const avatar = auditData?.owners.filter(
            (o) =>
              o.examples.some((x) => x.includes('Liora')) ||
              (o.triangles >= 169202 && o.triangles % 169202 === 0),
          )
          const row = {
            tick: window.wsTick,
            n,
            label,
            anim: q.anim,
            action: q.action,
            age: q.age,
            p: q.p,
            busy: q.busy,
            charge: q.charge,
            meter: +document.querySelector('#charge-meter').dataset.stage,
            grounded: q.grounded,
            pose: q.pose,
            calls: q.renderer.calls,
            triangles: q.renderer.triangles,
            skinCount: window.wsSkinCount,
            avatar,
            closed:
              !yard.routeGrant &&
              yard.receiver.closed &&
              yard.receiver.bufferEnabled &&
              yard.receiver.bufferSolid &&
              !yard.receiver.authority &&
              !yard.receiver.donorMounted,
          }
          if (savePose && window.wsSkin && window.wsSkinCount)
            row.buf = btoa(String.fromCharCode(...new Uint8Array(window.wsSkin.buffer)))
          if (label) row.png = canvas.toDataURL('image/png').split(',')[1]
          if (film) row.jpeg = canvas.toDataURL('image/jpeg', quality).split(',')[1]
          return row
        },
        { n, label, savePose, audit, film: film && ordinal > 0, quality: jpegQuality },
      )
      const { png, buf, jpeg, ...row } = frame
      if (jpeg) {
        assert.equal(ordinal, record.film.length + 1)
        const name = String(ordinal).padStart(3, '0') + '.jpg',
          bytes = Buffer.from(jpeg, 'base64')
        assert.equal(bytes.readUInt16BE(0), 0xffd8)
        save(join(out, 'film', name), bytes)
        record.film.push({ name, tick: row.tick, sha256: sha(bytes) })
      }
      assert(row.closed && row.calls > 0 && row.triangles > 0 && row.p.every(Number.isFinite))
      if (buf) {
        row.poseIndex = matrices.length
        matrices.push(Buffer.from(buf, 'base64'))
      }
      if (label) {
        console.error(
          'frame',
          row.tick,
          label,
          row.anim,
          row.charge,
          row.skinCount,
          row.calls,
          JSON.stringify(row.avatar || []).slice(0, 220),
        )
        shot(label, Buffer.from(png, 'base64'))
      }
      record.frames.push(row)
      return row
    }
    const advance = async (n, label, max = 6) => {
      while (n > max) {
        await step(max)
        n -= max
      }
      return step(n, label, Boolean(label), Boolean(label))
    }
    const point = async (selector, id, x = 0, y = 0) => {
      const b = await page.locator(selector).boundingBox()
      assert(b && b.width > 0 && b.height > 0, selector + ' missing')
      const p = { id, x: b.x + b.width * (0.5 + 0.355 * x), y: b.y + b.height * (0.5 + 0.355 * y) }
      const hit = await page.evaluate(
        ({ selector, p }) => {
          const h = document.elementFromPoint(p.x, p.y)
          return h?.closest(selector) ? true : h?.id || h?.tagName
        },
        { selector, p },
      )
      assert.equal(hit, true, selector + ' obscured by ' + hit)
      record.touches.push([record.frames.at(-1)?.tick ?? 0, selector, x, y])
      return p
    }
    const send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    const end = () => send('touchEnd')
    const down = async (selector) => send('touchStart', await point(selector, 7))
    const tap = async (selector) => {
      await down(selector)
      await end()
    }
    const zoom = async (delta) => {
      const xy = await point('#world', 2)
      await page.mouse.move(xy.x, xy.y)
      await page.mouse.wheel(0, delta)
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      )
    }
    const stick = async (x, y) => send('touchStart', await point('#stick', 11, x, y))
    const drag = async (dx, dy) => {
      const p = await point('#world', 9)
      await send('touchStart', p)
      await send('touchMove', { ...p, x: p.x + dx, y: p.y + dy })
      await end()
    }
    const io = { out, record, step, advance, point, hud, zoom, drag, down, tap, end, stick, send, gate, page }
    if (mode === 'pilot') {
      await advance(36, 'spawn')
      await hud('spawn-hud')
      await zoom(-650)
      await advance(6, 'near')
      await tap('#attack')
      const q = await advance(14, 'cut')
      assert.equal(q.anim, 'slash1')
      await hud('cut-hud')
      console.error('sample', JSON.stringify(q).slice(0, 900))
    } else {
      const { play } = await import(
        './' + (['yard', 'smoke', 'realtime'].includes(mode) ? 'rail' : 'field') + '.mjs'
      )
      await play(mode, io)
    }
    record.legacyProtected = await page.evaluate(
      (old) => Object.keys(old).filter((k) => localStorage.getItem(k) === old[k]).length,
      old,
    )
    assert.equal(record.legacyProtected, 6)
    if (film) assert.equal(record.film.length, 155)
    assert.deepEqual(record.faults, [])
    record.state = 'PASS'
  }
} catch (e) {
  console.error(e.stack?.slice(0, 850))
  record.error = e.message.slice(0, 260)
  process.exitCode = 1
} finally {
  await browser.close()
  record.loaded = loaded.size
  if (matrices.length) {
    const bytes = Buffer.concat(matrices)
    record.poseHash = sha(bytes)
    record.poseCount = matrices.length
    save(join(out, 'poses.bin'), bytes)
  }
  save(join(out, 'capture.json'), JSON.stringify(record, null, 2) + '\n')
  console.log(record.state, mode, record.frames.length, record.poseCount, record.faults)
}
