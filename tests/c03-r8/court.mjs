// When the software renderer is saturated, allow extra time for screenshot
// readback. Use the existing e74 court capture with exactly one timeout change.
import assert from 'node:assert/strict'
import { readFileSync as read, realpathSync } from 'node:fs'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fresh, save } from '../../forge/c03-r8/prepare.mjs'
import { sha } from '../../forge/c03-character-art-motion/glb.mjs'
const [source, output] = process.argv.slice(2)
assert(output, 'node court.mjs R20_SOURCE_COPY NEW_PRIVATE_DIR')
const root = realpathSync(source),
  out = fresh(output, root)
const script = read(new URL('../c03-character-art-motion/web.mjs', import.meta.url), 'utf8')
assert.equal(sha(script), '22b9af2b035bf306e511b04523136b9243709a2f1a3024cf0a94f745251f7680')
const anchor = 'page.setDefaultTimeout(360000)'
assert.equal(script.split(anchor).length, 2)
const file = join(out, 'capture.mjs')
save(file, script.replace(anchor, 'page.setDefaultTimeout(900000)'))
const status = spawnSync(process.execPath, [file, root, out], { stdio: 'inherit' })
assert.equal(status.status, 0)
