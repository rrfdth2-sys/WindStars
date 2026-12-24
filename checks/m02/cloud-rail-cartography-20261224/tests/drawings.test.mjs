import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { manifest, near, dist, dot } from '../tools/source.mjs'
import { decode } from '../tools/geometry.mjs'
const root = new URL('../', import.meta.url)
const path = (x) => new URL(x, root)
const read = (x) => JSON.parse(readFileSync(path('data/' + x + '.json')))
const files = readdirSync(path('drawings/'))
  .filter((x) => x.endsWith('.svg'))
  .sort()
const sheets = files.map((x) => readFileSync(path('drawings/' + x), 'utf8'))
const q = read('survey'),
  wire = { ...read('surface'), ...read('below') }
const paths = (index, attr = 'edge') =>
  Array.from(
    sheets[index - 1].matchAll(new RegExp('<path d="M([^"]+)"[^>]*?data-' + attr + '="([^"]+)"', 'g')),
    (m) => [m[2], m[1].split(' ').map((pair) => pair.split(',').map(Number))],
  )
test('Twelve vector sheets rebuild identically without private data or writes', () => {
  assert.equal(files.length, 12)
  for (const [i, svg] of sheets.entries()) {
    assert.match(svg, /viewBox="0 0 1800 1200"/)
    assert(svg.includes(manifest))
    assert(
      !/<(?:image|script|foreignObject|iframe|object)\b|(?:href|onload)=|NaN|Infinity|undefined|\/workspace\//i.test(
        svg,
      ),
    )
    assert(svg.includes('共 12 张'))
    assert(svg.includes([9, 11].includes(i) ? '不并入 R8' : '本次新增 0 m'))
  }
  execFileSync(process.execPath, ['tools/draw.mjs', '--check'], { cwd: root })
})
function checkProjection(i, select, transform, scale) {
  const pathsHere = paths(i),
    edges = q.edges.filter(select)
  assert.equal(pathsHere.length, edges.length * 2)
  let offset
  for (const e of edges) {
    const matching = pathsHere.filter(([key]) => key === e.id)
    assert.equal(matching.length, 2)
    assert.deepEqual(matching[0], matching[1])
    const plot = matching[0][1],
      samples = decode(wire[e.id])
    assert.equal(plot.length, samples.length)
    for (const [k, [, x, y, z]] of samples.entries()) {
      const a = transform(x, y, z).map((v) => v * scale)
      if (!offset) offset = a.map((v, j) => plot[k][j] - v)
      near(
        dist(
          a.map((v, j) => v + offset[j]),
          plot[k],
        ),
        0,
        0.00015,
      )
      assert(plot[k][0] > 52 && plot[k][0] < 1242 && plot[k][1] > 166 && plot[k][1] < 1110)
    }
  }
}
test('All world XYZ points and each layer project at a single scale, including both sides of every cut', () => {
  const axon = (x, y, z) => [(Math.sqrt(3) / 2) * (x + z), (z - x) / 2 - y],
    plan = (x, y, z) => [x, z]
  checkProjection(1, () => true, axon, 1110 / (550 * Math.sqrt(3)))
  checkProjection(2, (e) => e.layer === 'L0', plan, 852 / 525)
  checkProjection(3, (e) => e.layer === 'L-1', plan, 845 / 375)
  checkProjection(4, (e) => e.layer === 'L-2', plan, 845 / 375)
  checkProjection(5, (e) => e.line === 'F', axon, 1010 / (425 * Math.sqrt(3)))
})
test('All longitudinal traces have correct stationing, orientation, elevations and exaggeration', () => {
  for (const [k, i, x0, top, w, h, lo, hi] of [
    ['F', 6, 146, 286, 1522, 315, -40, -10],
    ['R', 9, 133, 234, 1080, 112, 5, 25],
    ['I', 9, 133, 472, 1080, 112, 0, 15],
    ['M', 9, 133, 710, 1080, 112, 15, 35],
    ['H', 9, 133, 948, 1080, 112, 27, 36],
  ]) {
    const line = q.lines.find((l) => l.id === k)
    const map = new Map(paths(i, 'profile'))
    for (const e of q.edges.filter((e) => e.line === k)) {
      const pts = decode(wire[e.id]),
        trace = map.get(e.id)
      assert.equal(trace.length, pts.length)
      for (const [j, [s, , y]] of pts.entries()) {
        near(trace[j][0], x0 + (w * s) / line.lengthM, 0.000051)
        near(trace[j][1], top + (h * (hi - y)) / (hi - lo), 0.000051)
      }
    }
  }
  const grade = read('forge-profile')
  near((grade.series.length - 1) * grade.stationStepM, grade.lengthM)
  assert(grade.stationStepM <= 0.5 && grade.series.length === 2082)
  assert.equal(Math.max(...grade.series.map((p) => Math.abs(p[1]))), 1200)
  assert(grade.series.every((p) => Math.abs(p[0]) <= 1561))
})
test('Box cut is orthogonal to track, double overlap is physical and nominal heads back-project to XYZ', () => {
  const cut = q.crossSection,
    d = read('forge-section')
  assert.equal(d.sM, cut.sM)
  assert.equal(d.registeredBoxes, 52211)
  assert.equal(d.parts.length, 31)
  for (const [name, n] of [
    ['footing', 2],
    ['wall', 4],
    ['roof', 2],
    ['steel', 12],
    ['tie', 1],
  ]) {
    assert.equal(d.parts.filter((p) => p.kind === name).length, n)
  }
  for (const p of d.parts) {
    assert(p.points.length >= 3 && p.points.flat().every(Number.isFinite))
  }
  const [a, b] = d.basis
  near(dot(a, b), 0)
  near(dot(cut.tangent, a), 0)
  near(dot(cut.tangent, b), 0)
  for (const [j, [x, y]] of d.nominalHeads.entries()) {
    const pts = cut.origin.map((v, k) => v + a[k] * x + b[k] * y)
    near(dist(pts, cut.heads[j]), 0)
  }
  near(dist(...d.nominalHeads), 1.06)
  near(d.nominalHeads[1][1] - d.nominalHeads[0][1], -Math.sin(Math.PI / 15) * 1.06)
  assert(cut.deltaYM > d.nominalHeads[1][1] - d.nominalHeads[0][1])
})
test('No donor bridge path, historic or template geometry on primary layers', () => {
  const independent = new Set(Object.keys(read('independent')))
  for (const i of [1, 2, 3, 4, 5, 8, 12])
    for (const [key] of paths(i)) {
      assert(!independent.has(key) && key in wire)
    }
  assert.deepEqual(new Set(paths(10).map(([key]) => key)), independent)
  assert.equal(
    paths(8).filter(
      ([key]) => !['H', 'T', 'B', 'Y', 'D', 'P', 'E', 'K'].includes(q.edges.find((e) => e.id === key).line),
    ).length,
    0,
  )
  assert(sheets[7].includes('NO-GO') && sheets[7].includes('5.44'))
  const count = paths(12).reduce((s, [key]) => s + q.edges.find((e) => e.id === key).lengthM / 2, 0)
  near(count + q.circuit.deckIncludedM, q.circuit.travelM)
  assert(sheets[11].includes('b8c2930') && sheets[11].includes('d014c50'))
})
