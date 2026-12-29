// Optional offline check. Requires the existing Four dependencies and near LOD pavilion.
// Count oriented crossings along local +X, then use the nearest surface in 3D.
// A point inside architectural detail is a warning, not a rendered visibility test.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync as read } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gunzipSync } from 'node:zlib'

const [coach, file] = process.argv.slice(2)
assert(coach && file, 'Usage: node house.mjs COACH_DIR PAVILION_GLB')
const load = createRequire(resolve(coach, 'package.json'))
const three = pathToFileURL(load.resolve('three'))
const T = await import(new URL('three.module.js', three))
const { MeshoptDecoder } = await import(pathToFileURL(load.resolve('three/addons/libs/meshopt_decoder.module.js')))
const { GLTFLoader } = await import(pathToFileURL(load.resolve('three/addons/loaders/GLTFLoader.js')))

const dir = new URL('../../checks/c03-metal-20261229/', import.meta.url)
const expected = JSON.parse(read(new URL('house.json', dir)))
const raw = gunzipSync(read(new URL('motion.jsonl.gz', dir)))
const buf = read(file)
assert.equal(createHash('sha256').update(buf).digest('hex'), expected.mesh)
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const glb = await loader.parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length), '')
const mesh = glb.scene.children[0]
assert(mesh.isMesh && !mesh.isSkinnedMesh)
mesh.material.side = T.DoubleSide
mesh.updateWorldMatrix(true, true)
assert.deepEqual(mesh.matrixWorld.toArray(), new T.Matrix4().toArray())

const vertices = mesh.geometry.getAttribute('position')
const indices = mesh.geometry.index
const tri = new T.Triangle()
const closest = new T.Vector3()
const scale = .74
const up = new T.Vector3(0, 1, 0)
const ray = new T.Raycaster()
const axis = new T.Vector3(1, 0, 0)

function nearest(p) {
  let min = Infinity
  for (let i = 0; i < indices.count; i += 3) {
    tri.a.fromBufferAttribute(vertices, indices.getX(i))
    tri.b.fromBufferAttribute(vertices, indices.getX(i+1))
    tri.c.fromBufferAttribute(vertices, indices.getX(i+2))
    tri.closestPointToPoint(p, closest)
    min = Math.min(min, p.distanceToSquared(closest))
  }
  return scale * Math.sqrt(min)
}

function sample(row, box) {
  const center = new T.Vector3(29, box.at[1] - 3.97 * scale, 84)
  const body = new T.Vector3().fromArray(row.p)
  return row.joints.slice(0, 2).map(joint => {
    const p = new T.Vector3().fromArray(joint).applyAxisAngle(up, row.yawHero).add(body)
    p.sub(center).applyAxisAngle(up, -.27).multiplyScalar(1 / scale)
    ray.set(new T.Vector3(-6, p.y, p.z), axis)
    const hits = ray.intersectObject(mesh, false)
    const near = hits.length ? scale * (p.x - hits[0].point.x) : null
    let level = 0
    for (const hit of hits)
      if (hit.point.x < p.x) level -= Math.sign(hit.face.normal.x)
    return { near, level, distance: level > 0 ? nearest(p) : null }
  })
}

const records = new Map()
for (const line of raw.toString().trimEnd().split('\n')) {
  const entry = JSON.parse(line)
  if (entry.name !== 'through') continue
  if (entry.base) entry.rows.unshift(...records.get(entry.base).rows.slice(0, entry.shared))
  assert.equal(entry.rows.length, 541)
  records.set('through-' + entry.variant, entry)
}
for (const [variant, samples] of Object.entries(expected.samples)) {
  const entry = records.get('through-' + variant)
  const points = entry.rows.slice(367, 443).map(r => [r.t, ...sample(r, entry.shapes[1])])
  assert.deepEqual(JSON.parse(JSON.stringify(points)), samples)
  console.log(variant, points.length, 'contact samples match')
}
