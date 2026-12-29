// Only pinned, private inputs are admitted. No save or browser profile access.
import assert from 'node:assert/strict'
import { readFileSync as read, writeFileSync as write, readdirSync, mkdirSync, realpathSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'
export const sha = (b) => createHash('sha256').update(b).digest('hex')
export const json = (p) => JSON.parse(read(p))
export function save(p, b) {
  mkdirSync(dirname(p), { recursive: true, mode: 0o700 })
  write(p, b, { mode: 0o600, flag: 'wx' })
}
export const report = (p, o) => save(p, JSON.stringify(o, null, 2) + '\n')
export const identity = {
  commit: '63de75b59f15aaf1cebbc80daa60313360e010ab',
  source: '701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae',
  web: 'c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06',
  flags: 'c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1',
  archive: '57ea5f16fb6283ec742c7835789a96ab4fd03ee663e4c52723421d16511c5ec4',
  checksums: 'a77d72eb374630f67ea28bada2033cc24de24a02b37555234f5e91c3985d81df',
  launcher: '647b797d0bbc33dfe15cd4480c93fc97de7715c207150233fbe2c34b4179c749',
  runtime: 'a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99',
  model: 'cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826',
  D: 'a19ea4ae877b9905ca404e7cfecbafed2573d068',
  F: '777790d000775312366733f84614427d29933073',
  action: '799e276be576e9b6749f75d51a264411df46e42404c80262993db32bf8b85c28',
  grip: 'f51fe74cbed91f419de53cd443f3cd1074a371929b52d47ba53c95b911e0d974',
  character: '7ac2bd2be618e8d22632826a5e4d98090398b3be6777a9a92e0994ee1d02ff14',
  game: 'ac84fd6d0e41acd43db457ca6394be0f934a5b9b1d683659b950ac512fa2b71c',
  motion: '66bec64a1a9c4a33de28a62a3632eb5f8ac1e19dd01104c6845f4ab81dc9ebb2',
  beats: '1c4a1fa4449c0983eebe823f9820ec689fd2884be8616b897f5961675b1f8b76',
  controls: '56e8d933ff9721ad736b9739b2ffc1e73bb9e213beffbc5bc889fa4594c651f2',
}
export const action = 'src/animation/actions.ts'
export function names(root, skipDeps = false) {
  const a = []
  function list(dir = '') {
    for (const e of readdirSync(join(root, dir), { withFileTypes: true })) {
      if (skipDeps && !dir && e.name === 'node_modules') continue
      const key = join(dir, e.name)
      if (e.isDirectory()) list(key)
      else {
        assert(e.isFile(), key)
        a.push(key)
      }
    }
  }
  list()
  return a.sort()
}
export function source(root, substitute = null) {
  const files = names(root, true)
  const h = createHash('sha256'),
    map = {}
  for (const k of files) {
    const b = k === action && substitute !== null ? substitute : read(join(root, k))
    h.update(k + '\0')
      .update(b)
      .update('\0')
    map[k] = sha(b)
  }
  return { count: files.length, sha256: h.digest('hex'), map }
}
export function manifest(root) {
  const files = names(root).map((name) => {
    const b = read(join(root, name))
    return { name, bytes: b.length, sha256: sha(b) }
  })
  return {
    count: files.length,
    bytes: files.reduce((s, f) => s + f.bytes, 0),
    sha256: sha(JSON.stringify(files)),
    files,
  }
}
export function modelStats(bytes) {
  assert.equal(sha(bytes), identity.model)
  assert.equal(bytes.readUInt32LE(0), 0x46546c67)
  assert.equal(bytes.readUInt32LE(8), bytes.length)
  const g = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)))
  const m = g.meshes[0].primitives[0],
    skin = g.skins[0]
  const joints = skin.joints.map((id) => g.nodes[id].name)
  const stats = {
    vertices: g.accessors[m.attributes.POSITION].count,
    triangles: g.accessors[m.indices].count / 3,
    bones: joints.length,
    clips: g.animations.length,
    primitives: g.meshes[0].primitives.length,
    materials: g.materials.length,
  }
  assert.deepEqual(Object.values(stats), [91612, 169202, 65, 28, 1, 1])
  assert.deepEqual(joints.slice(4, 6), ['mane', 'tips'])
  return {
    ...stats,
    sha256: sha(bytes),
    bytes: bytes.length,
    joints,
    clipsByName: g.animations.map((c) => c.name),
  }
}
export function checkSource(parent) {
  const root = join(parent, 'coach'),
    data = source(root)
  assert.equal(data.count, 857)
  assert.equal(data.sha256, identity.source)
  const roles = {
    action,
    grip: 'src/animation/powerGrip.ts',
    game: 'src/game.ts',
    character: 'src/character.ts',
    motion: 'src/animation/motion.ts',
    beats: 'src/animation/beats.ts',
    controls: 'src/controls.ts',
  }
  for (const [k, p] of Object.entries(roles)) assert.equal(data.map[p], identity[k], k)
  const pins = JSON.parse(
    read(join(root, 'tools/m04-69.mjs'), 'utf8').split('const proof=')[1].split('\nfunction attachRidge')[0],
  ).files
  assert.equal(Object.keys(pins).length, 83)
  for (const [p, h] of Object.entries(pins)) assert.equal(data.map[p], h, p)
  assert(!Object.hasOwn(pins, action))
  const flags = json(join(parent, 'flags.json'))
  assert.equal(Object.keys(flags).length, 40)
  assert.equal(sha(read(join(parent, 'flags.json'))), identity.flags)
  const keep = [
    ...Object.values(roles),
    'src/main.ts',
    'src/physics.ts',
    'src/effects.ts',
    'src/animation/ground.ts',
    'src/animation/sword.ts',
    'src/animation/swordSteps.ts',
    'src/animation/pose.ts',
    'src/animation/expression.ts',
    'tools/m04-69.mjs',
  ]
  for (const k of keep) assert(data.map[k], k)
  const windows = [...read(join(root, roles.beats), 'utf8').matchAll(/buffer:\s*([.0-9]+)/g)].map((x) =>
    Number(x[1]),
  )
  assert.deepEqual(windows, [0.225, 0.233, 0.245, 0.25])
  return {
    files: data.count,
    digest: data.sha256,
    pins: Object.keys(pins).length,
    flags: Object.keys(flags).length,
    kept: Object.fromEntries(keep.map((k) => [k, data.map[k]])),
    bufferSeconds: windows,
  }
}
export function checkPack(dir, archive) {
  const web = manifest(join(dir, 'web')),
    runtime = manifest(join(dir, 'runtime'))
  assert.equal(web.sha256, identity.web)
  assert.equal(web.count, 101)
  assert.equal(runtime.sha256, identity.runtime)
  assert.equal(runtime.count, 17)
  const checks = read(join(dir, 'SHA256SUMS'), 'utf8')
  assert.equal(sha(checks), identity.checksums)
  const rows = checks.trimEnd().split('\n')
  assert.equal(rows.length, 126)
  for (const row of rows) {
    const [hash, name] = row.split('  ')
    assert.equal(sha(read(join(dir, name))), hash, name)
  }
  const receipt = json(join(dir, 'web.receipt.json'))
  assert.equal(receipt.sourceSHA256, identity.source)
  assert.deepEqual(json(join(dir, 'web.manifest.json')), web.files)
  assert.equal(sha(read(join(dir, 'play.mjs'))), identity.launcher)
  const zip = read(archive)
  assert.equal(sha(zip), identity.archive)
  assert.equal(zip.length, 17924106)
  const model = modelStats(read(join(dir, 'web/liora.glb')))
  const js = web.files.filter((x) => /^assets\/index-[\w-]+\.js$/.test(x.name))
  assert.equal(js.length, 1)
  const main = read(join(dir, 'web', js[0].name), 'utf8')
  assert(
    main.includes('run:[.242,0]') && main.includes('jump:[.23,.07]') && main.includes('land:[.218,-.075]'),
  )
  const verified = execFileSync(process.execPath, ['play.mjs', '--verify'], {
    cwd: dir,
    encoding: 'utf8',
  }).trim()
  assert.equal(verified, 'OK 101 ' + identity.web)
  return {
    bytes: zip.length,
    archive: sha(zip),
    checked: rows.length,
    web: web.sha256,
    webFiles: web.count,
    runtime: runtime.sha256,
    runtimeFiles: runtime.count,
    verified,
    model,
    main: js[0],
  }
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [original, entry, archive] = process.argv.slice(2).map((p) => realpathSync(p))
  console.log(
    JSON.stringify({ identity, source: checkSource(original), entry: checkPack(entry, archive) }, null, 2),
  )
}
