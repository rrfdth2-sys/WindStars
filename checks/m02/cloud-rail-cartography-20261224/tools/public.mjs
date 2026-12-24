// Optional independent historical comparisons. Offline, fixed Git blobs only.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { sha } from './source.mjs'

export function referenceInputs(path) {
  const lock = JSON.parse(readFileSync(new URL('../data/references.json', import.meta.url)))
  assert(path, 'Supply a local WindStars Git object store or the verified field subset')
  const local = path.endsWith('.json') ? JSON.parse(readFileSync(path)) : null
  return Object.fromEntries(
    Object.entries(lock).map(([id, { commit, path: name, blob, keys, subsetSHA256 }]) => {
      let raw
      if (local) raw = local[id]
      else {
        const git = (...args) =>
          execFileSync('git', ['-C', path, ...args], { encoding: 'utf8', maxBuffer: 2000000 })
        assert.equal(git('rev-parse', commit + ':' + name).trim(), blob)
        raw = JSON.parse(git('cat-file', 'blob', blob))
      }
      const value = Object.fromEntries(keys.map((k) => [k, raw[k]]))
      assert.equal(sha(JSON.stringify(value)), subsetSHA256, 'Historical reference changed: ' + id)
      return [id, value]
    }),
  )
}
