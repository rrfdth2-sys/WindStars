// Smoke the production shell through the real input controls, online and in the cache.
// A fresh browser context is discarded after each build.
import assert from 'node:assert/strict'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { preview } from 'vite'
import { chromium } from 'playwright'
const [host, folder] = process.argv.slice(2)
assert(host && folder)
const root = resolve(host),
  dest = resolve(folder)
mkdirSync(dest, { mode: 0o700 })
const sha = (x) => createHash('sha256').update(x).digest('hex')
const model = sha(readFileSync(join(root, 'dist/liora.glb')))
assert.equal(model, sha(readFileSync(join(root, 'public/liora.glb'))))
const worker = sha(readFileSync(join(root, 'dist/sw.js')))
const server = await preview({
  root,
  configFile: false,
  logLevel: 'error',
  preview: { port: 0, host: '127.0.0.1' },
})
let browser
try {
  const url = 'http://127.0.0.1:' + server.httpServer.address().port + '/'
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: [
      ...(process.env.WS_BROWSER_SANDBOX ? [] : ['--no-sandbox']),
      ...(process.env.WS_GPU ? [] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']),
    ],
  })
  const viewport = { width: 844, height: 390 }
  const ctx = await browser.newContext({ viewport, hasTouch: true, isMobile: true })
  const page = await ctx.newPage()
  const errors = [],
    rows = []
  page.setDefaultTimeout(360000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  for (const offline of [false, true]) {
    if (offline) await ctx.setOffline(true)
    const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 480000 })
    assert(response.ok())
    assert.equal(response.fromServiceWorker(), offline)
    // Software WebGL can spend several minutes compiling and presenting the first frame.
    await page.waitForFunction(
      () =>
        document.body.dataset.ready === '1' ||
        document.querySelector('#loading')?.textContent.includes('加载失败'),
      null,
      { timeout: 480000 },
    )
    const ready = await page.evaluate(() => document.body.dataset.ready === '1')
    if (!ready) throw Error(await page.locator('#loading').textContent())
    console.log('ready', offline ? 'offline' : 'online')
    assert.equal(
      await page.evaluate(() => typeof window.debug === 'undefined' && typeof window.tick === 'undefined'),
      true,
    )
    await page.waitForFunction(() => !!navigator.serviceWorker?.controller)
    await page.locator('#home').tap()
    await page.waitForFunction(() => /命中 0/.test(document.querySelector('#en').textContent))
    await page.locator('#attack').tap()
    await page.waitForFunction(() => /命中 1/.test(document.querySelector('#en').textContent))
    const shot = await page.screenshot({ path: join(dest, offline ? 'offline.png' : 'entry.png') })
    const label = await page.locator('#en').textContent()
    assert.match(label, /命中 1/)
    rows.push({ offline, viaServiceWorker: response.fromServiceWorker(), label, screen: sha(shot) })
    console.log('PASS real-time ' + (offline ? 'offline' : 'online') + ' touch', label)
  }
  assert.deepEqual(errors, [])
  const result = { browser: browser.version(), viewport, model, worker, rows, errors }
  writeFileSync(join(dest, 'entry.json'), JSON.stringify(result, null, 2) + '\n', { mode: 0o600 })
} finally {
  await browser?.close()
  await new Promise((ok, fail) => server.httpServer.close((e) => (e ? fail(e) : ok())))
}
