// Read-only inventory. Run on a checkout or on a separately extracted review tree.
import {createHash} from 'node:crypto'
import {createReadStream} from 'node:fs'
import {lstat, readFile, readdir} from 'node:fs/promises'
import {join, resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

export const archives = ['WindStars-0.2-Review.zip', 'wind-stars-modules.zip', 'TA_WindAndStars_Module.zip']
export const baseline = [
  'START_HERE.md', 'README.md', 'TESTS.md', 'package.json', 'package-lock.json',
  'src/land.ts', 'src/physics.ts', 'src/map.ts', 'src/game.ts', 'src/character.ts',
  'src/main.ts', 'src/render.ts', 'src/sky.ts', 'src/assets.ts', 'android/Game.java', 'android/build.sh',
]

async function fileRecord(root, path) {
  const file = join(root, path)
  try {
    // Don't follow links inside a supplied review tree.
    let cursor = root
    for (const part of path.split('/')) {
      cursor = join(cursor, part)
      if ((await lstat(cursor)).isSymbolicLink()) return {path, state:'link'}
    }
    const stat = await lstat(file)
    if (!stat.isFile()) return {path, state:'not-file'}
    const hash = createHash('sha256')
    for await (const data of createReadStream(file)) hash.update(data)
    return {path, state:'present', bytes:stat.size, sha256:hash.digest('hex')}
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return {path, state:'missing'}
    throw error
  }
}

export async function inspect(root) {
  const files = []
  for (const path of [...archives, ...baseline]) files.push(await fileRecord(root, path))
  const report = {files, verification:[]}
  const pkg = files.find(item => item.path === 'package.json')
  if (pkg.state === 'present') {
    const {version, dependencies, devDependencies, scripts} = JSON.parse(await readFile(join(root, pkg.path), 'utf8'))
    report.project = {version, dependencies, devDependencies, scripts:Object.keys(scripts ?? {})}
  }
  const dir = join(root, 'verification')
  if (await lstat(dir).then(s => s.isDirectory(), e => {
    if (e.code !== 'ENOENT') throw e
    return false
  })) report.verification = (await readdir(dir)).sort()
  return report
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await inspect(resolve(process.argv[2] ?? '.')), null, 2))
}
