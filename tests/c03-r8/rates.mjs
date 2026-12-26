// Optional read-only sampling on the e74 R20 clock/cadence control.
// Keep the original assertions, attacks, reset windows and 120 Hz double sample.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync as read, realpathSync } from 'node:fs'
import { join } from 'node:path'
import { fresh, save } from '../../forge/c03-r8/prepare.mjs'
import { sha } from '../../forge/c03-character-art-motion/glb.mjs'
const [court, reference, output] = process.argv.slice(2)
assert(output, 'node rates.mjs PRIVATE_COURT_COPY E74_B_CADENCE_JSON NEW_PRIVATE_DIR')
const root = realpathSync(court),
  work = fresh(output, root)
const model = sha(read(join(root, 'public/liora.glb')))
assert.equal(model, 'cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826')
const script = new URL('../c03-character-art-motion/cadence.mjs', import.meta.url)
let driver = read(script, 'utf8')
assert.equal(sha(driver), '8112236a1296c7a5cb45c10c9f7c55b51631fe37b3e2bcd9bdb4007e34bd9747')
function after(anchor, str) {
  assert.equal(driver.split(anchor).length, 2)
  driver = driver.replace(anchor, () => anchor + str)
}
after('const runs = []', '\n    const captures = []')
const anchor = 'for (let j = 0; j < sub; j++) draw(1 / hz)'
assert.equal(driver.split(anchor).length, 2)
driver = driver.replace(
  anchor,
  [
    'for (let j = 0; j < sub; j++) {',
    '  draw(1 / hz)',
    '  if (tick > 155) continue',
    '  const skin=hero.actor.getObjectByName("Liora").skeleton',
    '  skin.update()',
    '  const values=skin.boneMatrices.slice(0,65*16)',
    '  if(!values.every(Number.isFinite))throw Error("invalid skin")',
    '  captures.push({tick,hz,sub:j,anim:g.anim,raw:btoa(String.fromCharCode(...new Uint8Array(values.buffer)))})',
    '}',
  ].join('\n        '),
)
after('return { adapter: !!help, runs, windows,', ' captures,')
save(join(work, 'driver.mjs'), driver)
const result = spawnSync(process.execPath, [join(work, 'driver.mjs'), root, join(work, 'observed.json')], {
  stdio: 'inherit',
  env: { ...process.env, WS_NAV_TIMEOUT: '240000' },
})
assert.equal(result.status, 0)
const { captures, ...seen } = JSON.parse(read(join(work, 'observed.json')))
const wanted = JSON.parse(read(reference))
assert.deepEqual(seen, wanted, 'e74 gameplay, timing, grip, blade, support or recovery changed')
const raw = [],
  frames = []
for (const { raw: text, ...row } of captures) {
  const buffer = Buffer.from(text, 'base64')
  assert.equal(buffer.length, 65 * 64)
  frames.push({ ...row, poseIndex: frames.length })
  raw.push(buffer)
}
for (const { hz } of seen.runs)
  assert.equal(
    frames.filter((f) => f.hz === hz).length,
    Math.floor(155 / Math.max(1, 60 / hz)) * Math.max(1, hz / 60),
  )
const bytes = Buffer.concat(raw)
save(join(work, 'poses.bin'), bytes)
save(
  join(work, 'capture.json'),
  JSON.stringify({
    mode: 'cadence',
    model,
    poseHash: sha(bytes),
    poseCount: frames.length,
    benchmark: sha(JSON.stringify(seen)),
    frames,
    marks: [],
  }) + '\n',
)
console.log('Retained all B metrics and guardrails.', frames.length, sha(bytes))
