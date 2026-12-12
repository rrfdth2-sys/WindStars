import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp, writeFile, mkdir, symlink, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {inspect} from './inspect.mjs'

test('reports missing files, hashes supplied bytes and ignores symlinks without running project scripts', async t => {
  const root = await mkdtemp(join(tmpdir(), 'windstars-handoff-'))
  t.after(() => rm(root, {recursive:true, force:true}))
  await writeFile(join(root, 'package.json'), JSON.stringify({version:'0.2.0', scripts:{build:'exit 1'}}))
  await mkdir(join(root, 'verification'))
  await writeFile(join(root, 'verification', 'build.txt'), 'prior evidence')
  await writeFile(join(root, 'wind-stars-modules.zip'), 'abc')
  await symlink('verification', join(root, 'src'))
  const result = await inspect(root)
  const record = path => result.files.find(item => item.path === path)
  assert.equal(record('android/build.sh').state, 'missing')
  assert.equal(record('src/map.ts').state, 'link')
  assert.equal(record('wind-stars-modules.zip').sha256, 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  assert.deepEqual(result.project.scripts, ['build'])
  assert.deepEqual(result.verification, ['build.txt'])
})
