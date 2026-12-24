import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { decode } from '../tools/geometry.mjs'
const root = new URL('../', import.meta.url)
const file = (path) => readFileSync(new URL(path, root), 'utf8')
const read = (base) => JSON.parse(file('data/' + base + '.json'))
const svg = file('evidence.svg'),
  q = read('survey'),
  wire = { ...read('surface'), ...read('below') }
const frames = [
  ['world', [-250, -270, 370, 250], [94, 234, 855, 717]],
  ['yard', [-110, -232, -42, -151], [1078, 228, 330, 393]],
  ['gap', [-77, -182, -64, -170], [1448, 228, 286, 264]],
]
const paths = (id) => {
  const part = svg.split('data-viewport="' + id + '">')[1].split('</g>')[0]
  return Array.from(
    part.matchAll(/<path d="M([^"]+)"[^>]+data-survey="([^"]+)" data-status="([^"]+)"/g),
    ([, coords, edge, status]) => ({
      edge,
      status,
      ps: coords.split(' ').map((v) => v.split(',').map(Number)),
    }),
  )
}
test('evidence overview reproduces every XZ point with one isotropic scale per view', () => {
  execFileSync(process.execPath, ['tools/evidence.mjs'], { cwd: root })
  assert(svg.includes(q.build.sha256))
  assert.doesNotMatch(
    svg,
    /<(?:image|script|foreignObject|iframe|object)\b|(?:href|onload)=|NaN|Infinity|undefined|\/workspace\//i,
  )
  for (const [id, [x0, z0, x1, z1], [x, y, w, h]] of frames) {
    const k = Math.min(w / (x1 - x0), h / (z1 - z0)),
      a = x + (w - k * (x1 - x0)) / 2,
      b = y + (h - k * (z1 - z0)) / 2
    const strokes = paths(id)
    assert(strokes.length > 0)
    for (const { edge, ps } of strokes) {
      const src = decode(wire[edge])
      assert.equal(src.length, ps.length)
      for (const [i, [, X, , Z]] of src.entries()) {
        assert(Math.abs(ps[i][0] - a - (X - x0) * k) < 0.000051, edge)
        assert(Math.abs(ps[i][1] - b - (Z - z0) * k) < 0.000051, edge)
      }
    }
  }
})
test('two R8 witnesses are separate from each other, from projected registration and from any earlier lap', () => {
  const lines = paths('world').filter((p) => p.status !== 'halo')
  const ids = (kind) =>
    lines
      .filter((p) => p.status === kind)
      .map((p) => p.edge)
      .sort()
  const length = (kind, layer) =>
    q.edges
      .filter((e) => ids(kind).includes(e.id) && (!layer || layer === e.layer))
      .reduce((s, e) => s + e.lengthM, 0)
  assert.deepEqual(ids('shaft'), ['H01'])
  assert.deepEqual(ids('yard'), ['K01', 'K02', 'P02'])
  assert.deepEqual(ids('quarantined'), ['Y01', 'Y02'])
  assert(Math.abs(length('yard') - q.evidence.yard.travelM) < 1e-6)
  assert(Math.abs(length('shaft') - q.evidence.shaft.reportedFixedHighM) < 1e-6)
  assert(Math.abs(length('registered', 'L0') - 825.749642) < 1e-6)
  assert(Math.abs(length('registered', 'L-2') - 32.308308) < 1e-6)
  assert(Math.abs(length('forge') - 1040.450733) < 1e-6)
  assert.deepEqual(
    q.edges
      .filter((e) => !lines.some((p) => p.edge === e.id))
      .map((e) => e.id)
      .sort(),
    ['B01', 'T03'],
  )
  assert(!paths('gap').some((p) => p.status === 'yard' || p.status === 'shaft'))
  assert(!svg.includes('694.688') && svg.includes('0–5.8 m') && svg.includes('HOLD'))
})
