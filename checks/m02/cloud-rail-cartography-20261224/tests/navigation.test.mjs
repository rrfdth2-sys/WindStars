// Branch-only checks. No renderer, WebView or game installation needed.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { harness } from './ui-fixture.mjs'
import { originalSource } from '../navigation/host.mjs'
import { createRailPanel } from '../navigation/panel.mjs'
import { sha } from '../tools/source.mjs'
import { decode } from '../tools/geometry.mjs'
import {
  activeStops,
  dim,
  distanceHint,
  fitLayer,
  fallbackCamera,
  gesture,
  isChartTarget,
  levels,
  nearest,
  station,
  survey,
  token,
  unpack,
} from '../navigation/model.mjs'
const get = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const json = (p) => JSON.parse(get(p + '.json'))
const input = json('navigation/chart'),
  m = survey(input),
  q = json('data/survey')
const title = (h) => h.css('card').children[0].textContent
const coords = (h) => h.css('card').children[1].textContent
const hint = (h) => h.css('distance').textContent
const active = (h, k) => h.action(k).getAttribute('aria-pressed') === 'true'
const standalone = (size = 510) => {
  const h = harness(null, size)
  h.standalone()
  h.start.onclick()
  return h
}
const near = (a, b, eps = 1e-8) => assert(Math.abs(a - b) <= eps, a + ' vs ' + b)

test('explicit opt-in only, including the standalone bundle', () => {
  const probe = (v) =>
    new Proxy(
      { enabled: v },
      {
        get(t, k) {
          assert.equal(k, 'enabled')
          return t[k]
        },
      },
    )
  for (const enabled of [null, 0, 1, undefined, '1', 'true', false]) {
    assert.equal(originalSource(probe(enabled)), null)
    assert.equal(createRailPanel(probe(enabled)), null)
  }
  const h = harness()
  h.standalone()
  assert.equal(h.reads, 0)
  assert.equal(h.paintCount, 0)
  assert.equal(h.slot.children.length, 0)
  h.start.onclick()
  h.start.onclick()
  assert.equal(h.reads, 1)
  assert.equal(h.slot.children.length, 1)
  assert.equal(h.front.hidden, true)
  assert(!h.alarms.size && !active(h, 'works') && active(h, 'L0'))
  h.tap('works')
  h.tap('S17')
  const c = h.canvas()
  h.tap('close')
  assert(!h.front.hidden && !h.slot.children.length && h.focus === h.start)
  for (const key of [
    'onpointerdown',
    'onpointermove',
    'onpointerup',
    'onpointercancel',
    'onlostpointercapture',
    'onwheel',
    'onkeydown',
  ])
    assert.equal(c[key], null)
  h.start.onclick()
  assert.equal(h.reads, 2)
  assert(active(h, 'L0') && !active(h, 'works') && h.action('focus').disabled)
  h.tap('close')
})

test('portable bundle uses just the chart and viewer, never a remote or game endpoint', () => {
  const doc = get('navigation/preview.html')
  assert(Buffer.byteLength(doc) < 100000)
  assert.match(doc, /default-src 'none'/)
  assert.deepEqual(JSON.parse(doc.match(/id="data">([^]*?)<\/script>/)[1]), input)
  assert(!doc.includes('originalSource'))
  const src = [
    doc,
    ...['panel.mjs', 'paint.mjs', 'host.mjs', 'model.mjs', 'panel.css'].map((n) => get('navigation/' + n)),
  ].join('\n')
  assert.doesNotMatch(
    src,
    /https?:\/\/|\bfetch\s*\(|XMLHttpRequest|WebSocket|localStorage|sessionStorage|indexedDB|postMessage|document\.cookie|\.innerHTML\b|requestAnimationFrame|setInterval|addEventListener|mountRailWorldPainter|bindM02Maps|resolveAtlasTravel|\.teleport\b/,
  )
  assert.doesNotMatch(get('navigation/panel.css'), /@import|url\s*\(/)
})

test('the survey is R8 only, with 11 station markers, 6 inspection points and no dynamic report', () => {
  assert.equal(input.manifest, token)
  assert.equal(token, q.build.sha256)
  assert.deepEqual(
    levels.map((l) => activeStops(m, l, false).length),
    [0, 0, 9, 0, 2],
  )
  assert.deepEqual(
    levels.map((l) => activeStops(m, l, true).length),
    [0, 0, 15, 0, 2],
  )
  assert.equal(m.network.length, 109)
  assert.equal(
    m.network.reduce((n, e) => n + e.points.length, 0),
    1042,
  )
  assert.equal(m.stations.filter(isChartTarget).length, 10)
  assert(
    !m.live && !m.walking.length && !m.route.length && !m.vehicles.length && !m.player && m.state === 'open',
  )
  assert.deepEqual(
    m.stations.map((s) => [s.code, s.title, s.layer, s.kind, s.x, s.y, s.z]),
    q.stations.map((s) => [s.code, s.title, s.layer, s.visibility, ...s.xyz]),
  )
  for (const r of m.stations) assert(!('travel' in r))
  for (const input of [null, {}, [0], [1, 2, 3], [1, 2, 3, NaN], [1, 2, 3, 0.01]])
    assert.throws(() => unpack(input))
  assert.throws(() => survey({ ...input, manifest: 'different' }))
  assert.throws(() => survey({ ...input, stations: [...input.stations.slice(0, -1), input.stations[0]] }))
  assert.throws(() => survey({ ...input, network: [['L-1', 0, [0, 0, 1, 1]]] }))
})

test('all 4,484 supplementary points follow the original measured edges to the nearest millimetre', () => {
  const wire = { ...json('data/surface'), ...json('data/below') }
  let count = 0
  assert.equal(m.works.length, 69)
  assert.equal(new Set(m.works.map((e) => e.id)).size, m.works.length)
  const nodes = new Map(q.nodes.map((n) => [n.id, n]))
  for (const { layer, id, points } of m.works) {
    const edge = q.edges.find((e) => e.id === id)
    assert(edge && edge.layer === layer)
    assert(!['T', 'B', 'N', 'M', 'H', 'I'].includes(edge.line))
    const start = nodes.get(edge.u).sM
    if (edge.line === 'Y') assert(start >= 5)
    if (edge.line === 'J') assert(start >= q.shared.donors[2][2] - 1e-6)
    if (edge.line === 'R') assert(start >= q.shared.donors[1][1] - 1e-6)
    const src = decode(wire[id])
    assert.equal(points.length, src.length)
    for (const [i, [, x, , z]] of src.entries()) {
      near(points[i][0], x, 0.00050001)
      near(points[i][1], z, 0.00050001)
      count++
    }
  }
  assert.equal(count, 4484)
  assert.deepEqual(
    m.works.filter((e) => e.id.startsWith('F')).map((e) => e.id),
    q.edges.filter((e) => e.line === 'F').map((e) => e.id),
  )
  for (const s of m.symbols) {
    if (s.type === 'lift') {
      const h = q.shafts.find((h) => h.id === s.node)
      assert.deepEqual(
        s.heights.map((y) => [s.x, y, s.z]),
        h.axis,
      )
    } else assert.deepEqual([s.x, s.y, s.z], nodes.get(s.node).xyz)
  }
  assert.equal(m.symbols.filter((p) => p.type === 'switch').length, 6)
  assert.equal(m.symbols.filter((p) => p.type === 'buffer').length, 4)
  assert.equal(new Set(m.symbols.filter((p) => p.type === 'lift').map((p) => p.node)).size, 2)
  assert.equal(m.symbols.find((p) => p.node.startsWith('Y-')).node, 'Y-5440000')
})

test('all level fits include every measured station and every selected geometry', () => {
  for (const layer of levels)
    for (const engineering of [false, true]) {
      const f = fitLayer(m, layer, engineering)
      const wires = [...m.network, ...(engineering ? m.works : [])].filter((e) => e.layer === layer)
      const anchors = activeStops(m, layer, engineering).map((s) => [s.x, s.z])
      for (const [x, z] of [...wires.flatMap((e) => e.points), ...anchors]) {
        const [u, v] = fallbackCamera.project(f, x, z)
        assert(Math.max(Math.abs(u), Math.abs(v)) < dim / 2 - 43)
        const [X, Z] = fallbackCamera.unproject(f, u, v)
        near(X, x)
        near(Z, z)
      }
    }
  const f = fitLayer(m, 'L-1', false)
  assert.deepEqual(fallbackCamera.project(f, ...m.shaft), [0, 0])
  const g = gesture(f, { u: 39, v: -74, gap: 100 }, { u: 86, v: -32, gap: 200 })
  const old = fallbackCamera.unproject(f, 39, -74),
    next = fallbackCamera.unproject(g, 86, -32)
  near(old[0], next[0])
  near(old[1], next[1])
  near(g.zoom, f.zoom * 2)
  assert.throws(() => fitLayer(m, 'L5', false))
  assert.equal(gesture(f, { u: 1, v: 2, gap: 1 }, { u: 34, v: 21, gap: 100 }).zoom, 30)
  assert.equal(gesture(f, { u: 1, v: 2, gap: 123 }, { u: 2, v: 0, gap: 1 }).zoom, 0.45)
  assert.equal(gesture(f, { u: NaN, v: 1, gap: 2 }, { u: 3, v: 2, gap: 4 }), f)
})

test('read-only station search, bearing and explicit limits work in the packed file', () => {
  const h = standalone()
  assert.equal(h.css('rows').children.length, 9)
  assert(h.action('S14') && !h.action('S17', true) && h.css('equipment').hidden)
  h.tap('S14')
  assert.match(title(h), /岩台北站/)
  assert.match(coords(h), /X -113\.586/)
  h.reference('S01')
  h.tap('S02')
  assert.match(hint(h), /相对银月南麓站 · 东 · 平面直线 40\.1 m/)
  h.search(' 潮汐 ')
  assert.equal(h.css('rows').children.length, 1)
  h.tap('S12')
  assert(active(h, 'L-2'))
  assert.match(hint(h), /跨层路线未验证/)
  h.search('')
  h.tap('S11')
  assert.match(hint(h), /不停靠/)
  assert.equal(h.action('S11').dataset.readonly, 'true')
  assert(!h.css('ref').children.some((p) => p.value === 'S11'))
  assert.match(h.css('caption').textContent, /活动段留空/)
  h.tap('clear')
  assert(h.action('clear').disabled)
  for (const layer of ['L+1', 'L+2']) {
    h.tap(layer)
    assert(h.pen.labels.includes('本层无已登记铁路'))
    assert.match(h.css('count').textContent, / · 0$/)
  }
  h.tap('shaft')
  assert(active(h, 'L-1'))
  assert(h.pen.labels.some((t) => t.includes('井轴位置')))
  h.search('S17')
  assert.match(h.css('count').textContent, / · 0$/)
  h.tap('works')
  h.tap('S17')
  assert(active(h, 'L0'))
  assert.match(hint(h), /仅供核对/)
  assert.match(title(h), /银岭换乘站/)
  assert(!h.css('equipment').hidden)
  h.tap('works')
  assert(h.action('focus').disabled && h.css('equipment').hidden)
  h.tap('close')
})

test('engineering equipment picker never invents a shaft platform at an intermediate Y', () => {
  const h = standalone(284)
  h.tap('works')
  assert.equal(h.css('pick').children.length, 15)
  for (const [i, s] of m.symbols.entries()) {
    h.equipment(String(i))
    assert(active(h, s.layer))
    assert.equal(title(h), s.title + ' · ' + s.layer)
    assert(coords(h).includes(s.x.toFixed(3)) && coords(h).includes(s.z.toFixed(3)))
    if (s.type === 'lift') {
      assert(coords(h).includes(s.heights.map((a) => a.toFixed(3)).join(' 至 ')))
      assert.match(hint(h), /无换层授权/)
    } else assert(coords(h).includes(s.y.toFixed(3)))
    if (s.node.startsWith('Y-')) assert.match(hint(h), /0–5.8 m 封存 · 新轨 0 m · 保留挡架/)
    h.tap('fit')
    h.tap('focus')
  }
  h.tap('works')
  assert(h.action('focus').disabled)
  h.tap('close')
})

test('same-layer bearings are straight XZ offsets, never an itinerary', () => {
  const p = station(m, 'S02'),
    to = (dx, dz) => distanceHint(p, { ...p, x: p.x + dx, z: p.z + dz })
  for (const [i, name] of ['东', '东南', '南', '西南', '西', '西北', '北', '东北'].entries()) {
    assert.equal(
      to(10 * Math.cos((i * Math.PI) / 4), 10 * Math.sin((i * Math.PI) / 4)),
      name + ' · 平面直线 10.0 m',
    )
  }
  assert.match(to(1, 1), /附近/)
  assert.doesNotMatch(distanceHint(station(m, 'S12'), p), /平面直线/)
  assert.doesNotMatch(distanceHint(p, station(m, 'S11')), /平面直线/)
  assert.doesNotMatch(distanceHint(p, station(m, 'S17')), /平面直线/)
  assert.equal(
    nearest(
      [
        { u: 2, v: 2, code: 'a' },
        { u: 12, v: 2, code: 'b' },
      ],
      2,
      2,
    ).code,
    'a',
  )
  assert.deepEqual(
    nearest(
      [
        { u: 0, v: 0, code: 'a' },
        { u: 18, v: 0, code: 'b' },
      ],
      9,
      0,
    ).ambiguous,
    ['a', 'b'],
  )
})

test('tap, drag, cancellation, two pointers, keyboard and anchored wheel stay local', () => {
  for (const size of [284, 510, 710]) {
    const h = standalone(size)
    const p = station(m, 'S03'),
      frame = fitLayer(m, 'L0', false)
    const [u, v] = fallbackCamera.project(frame, p.x, p.z)
    const pointer = (name, id = 1, x = u, y = v) => h.point(name, id, x, y)
    pointer('down')
    pointer('cancel')
    assert(h.action('focus').disabled)
    pointer('down')
    pointer('move', 1, u + 40, v)
    pointer('up', 1, u + 40, v)
    assert(h.action('focus').disabled)
    pointer('down')
    pointer('down', 2, u + 60, v)
    pointer('move', 2, u + 95, v)
    pointer('up', 2, u + 95, v)
    pointer('up')
    assert(h.action('focus').disabled)
    for (const k of ['+', '=', '-', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home']) h.key(k)
    h.wheel(-120, u, v)
    pointer('down')
    pointer('up')
    assert.match(title(h), /S03/)
    assert.equal(h.canvas().capture, 1)
    h.tap('clear')
    h.tap('plus')
    h.tap('minus')
    h.tap('fit')
    h.tap('close')
  }
})

test('component disposes its private resize listener, handlers and all held pointers', () => {
  const h = harness()
  let active = 0,
    redraw
  class Observer {
    constructor(cb) {
      redraw = cb
    }
    observe(c) {
      assert(c.tag === 'canvas')
      active++
    }
    disconnect() {
      active--
    }
  }
  const panel = createRailPanel({
    enabled: true,
    document: h.document,
    chart: input,
    ResizeObserver: Observer,
    clock: h.clock,
  })
  h.slot.append(panel.element)
  h.point('down', 3, 50, 20)
  const before = h.paintCount
  redraw()
  assert.equal(before + 1, h.paintCount)
  assert.equal(active, 1)
  panel.dispose()
  panel.dispose()
  panel.refresh()
  redraw()
  assert(!active && !h.alarms.size && !h.slot.children.length && h.paintCount === before + 1)
})

test('published source replay matches this offline bundle and preserves the five original views', () => {
  const result = json('data/navigation-check')
  assert.equal(result.manifest, token)
  assert.equal(result.chartSHA256, sha(get('navigation/chart.json')))
  assert.equal(result.portableSHA256, sha(get('navigation/preview.html')))
  assert.equal(result.portableBytes, Buffer.byteLength(get('navigation/preview.html')))
  assert.equal(result.allOriginalCoordinatesChecked, 3135)
  assert.equal(result.allOriginalCoordinatesChecked, json('data/map-audit').crossCheck.samplesIncludingStates)
  assert.equal(
    result.portablePointsCompared,
    m.network.reduce((n, e) => n + e.points.length, 0),
  )
  assert(result.maximumPortablePlanErrorMM <= 0.708)
  const states = result.layersByTurnout
  for (const layer of levels)
    assert.equal(states.open[layer].segments, m.network.filter((e) => e.layer === layer).length)
  assert.deepEqual(
    ['open', 'main', 'west'].map((k) => states[k]['L-2'].points),
    [36, 40, 41],
  )
  assert.equal(result.invalidWholeReportsCleared, 11)
  assert.equal(result.invalidOwnerReportsHidden, 8)
  assert.equal(result.selectedLocalStrokes, result.reverseLocalStrokes)
  assert(result.selectedLocalStrokes > 0 && !result.deniedBoundaryStrokes && !result.shaftSelectedStrokes)
  assert.deepEqual(result.waypointPrefix, { native: 3, shownOnSameLayer: 2 })
  assert.deepEqual(result.shaftMidpointAfterFit, [0, 0])
  assert.equal(result.receiptShaftPoses, 3)
  assert.deepEqual(result.originalComparison, {
    matchedAtlasViews: 5,
    matchedRadarViews: 5,
    sharedCatalogUnchanged: true,
    frozenInputsUnchanged: true,
  })
  assert.equal(result.portableComparison.matchedCanvases, 27)
  assert.equal(result.timer.remainingAfterClose, 0)
  assert(result.timer.lateCallbackIgnored && !result.timer.polling)
  assert(!result.grants && !result.webGestureRun && !result.androidRun && !result.drivesPerformed)
  const png = Buffer.from(readFileSync(new URL('../navigation/sample.png', import.meta.url)))
  assert.equal(png.readUInt32BE(16), 1160)
  assert.equal(png.readUInt32BE(20), 1492)
})
