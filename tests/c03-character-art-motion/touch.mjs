// Real court HUD buttons, including the release immediately before each
// measured boundary. No queue writes or direct Adventure.press() calls here.
import { writeFileSync, existsSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const [src, out] = process.argv.slice(2)
const destination = resolve(out),
  root = resolve(src)
process.chdir(root)
const candidate = existsSync('src/animation/c03Grounded.ts')
process.env.VITE_C03_COURT = '1'
const { withBrowser, manual } = await import(pathToFileURL(join(root, 'tests/browser.mjs')))
const result = { candidate, scenarios: [] }
await withBrowser(async (page) => {
  await manual(page)
  await page.goto('/', { timeout: 280000 })
  await page.waitForFunction(() => window.debug && window.tick, null, { timeout: 180000 })
  await page.evaluate(() => {
    window.now = 1e7
    tick(now)
  })
  await page.waitForFunction(() => document.body.dataset.ready === '1')
  const step = async (n) =>
    page.evaluate((n) => {
      const { renderer, game } = debug
      const render = renderer.render
      try {
        renderer.render = () => {}
        for (let i = 0; i < n; i++) {
          tick((now += 1000 / 60))
          if (window.record) {
            record.index++
            record.maxQ = Math.max(record.maxQ, game.queue.length)
            const a = game.anim
            if (a.startsWith('slash') && record.moves.at(-1)?.[1] !== a) record.moves.push([record.index, a])
          }
        }
      } finally {
        renderer.render = render
      }
    }, n)
  await page.evaluate(() => {
    const g = debug.game,
      impact = g.impact.bind(g)
    g.impact = (...args) => {
      const hp = g.foes.reduce((n, f) => n + f.hp, 0)
      const v = impact(...args)
      if (window.record)
        record.hits.push([record.index + 1, g.anim, hp - g.foes.reduce((n, f) => n + f.hp, 0)])
      return v
    }
  })
  for (const [name, times, expected] of [
    ['original', [0, 23, 48, 75], 4],
    ['earliest chain', [0, 6, 28, 54], candidate ? 4 : 3],
    ['before first', [0, 5], 1],
    ['at first', [0, 6], candidate ? 2 : 1],
    ['before second', [0, 23, 30], 2],
    ['at second', [0, 23, 31], candidate ? 3 : 2],
    ['before third', [0, 23, 48, 58], 3],
    ['at third', [0, 23, 48, 59], candidate ? 4 : 3],
    ['repeated releases', [0, 0, 0, 6, 6, 6, 28, 28, 28, 54, 54, 54], candidate ? 4 : 3],
  ]) {
    await page.locator('#home').tap()
    await step(42)
    await page.evaluate(() => {
      window.record = { hits: [], moves: [], maxQ: 0, index: 0 }
    })
    let at = 0
    const taps = []
    for (const t of times) {
      await step(t - at)
      at = t
      await page.locator('#attack').tap()
      taps.push(
        await page.evaluate(() => {
          const g = debug.game
          return [record.index, g.anim, Math.round(g.motion.age * 60), g.queue.length]
        }),
      )
    }
    await step(218 - at)
    const row = await page.evaluate(() => {
      const g = debug.game
      const data = {
        ...window.record,
        ended: g.anim,
        left: g.queue.length,
        draw: g.motion.draw,
        label: document.querySelector('#en').textContent,
      }
      window.record = null
      return data
    })
    console.log(
      name,
      taps.map((x) => x[0]),
      row.hits,
      row.label,
    )
    result.scenarios.push({ name, taps, ...row })
    assert.equal(row.hits.length, expected)
    assert.deepEqual(
      row.hits.map((x) => x[2]),
      [19, 24, 29, 34].slice(0, expected),
    )
    assert.equal(row.ended, 'idle')
    assert(row.label.includes('命中 ' + expected) && row.maxQ <= 1 && !row.left && !row.draw)
    if (name.startsWith('before') && candidate) assert.equal(taps.at(-1)[3], 0)
    if (name.startsWith('at ') && candidate) assert.equal(taps.at(-1)[3], 1)
  }
  writeFileSync(destination, JSON.stringify(result, null, 2) + '\n')
})
