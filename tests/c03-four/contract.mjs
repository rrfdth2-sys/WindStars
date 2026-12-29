// Static contract readback. A full-hit damage calculation does not replace a gameplay test.
import assert from 'node:assert/strict'
import { readFileSync as read } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { identity, action, source, sha, json } from '../../forge/c03-four/verify.mjs'

const work = resolve(process.argv[2])
const samples = []
for (const variant of ['D', 'J']) {
  const path = join(work, variant),
    root = join(path, 'coach')
  const receipt = json(join(path, 'source.json')),
    data = source(root)
  assert.equal(data.sha256, receipt.source)
  assert.equal(data.count, 857)
  const beats = 'src/animation/beats.ts'
  assert.equal(data.map[beats], identity.beats)
  assert.equal(data.map['src/game.ts'], identity.game)
  assert.equal(data.map['src/controls.ts'], identity.controls)
  const game = read(join(root, 'src/game.ts'), 'utf8'),
    acts = read(join(root, action), 'utf8')
  const cut = acts.split('const hairMotion:')[0]
  const rest = acts
    .slice(acts.indexOf(' private lockLift=0;'))
    .replace('this.followMotion(action,dt,m);', 'this.followMotion(action,dt);')
    .replace('+(1-w)*this.sleeveLag', '')
  assert(cut.includes('const lockMotion:') && rest.includes('private followLocks('))
  assert(game.includes('(this.combo % 4) + 1 : 1'))
  assert(game.includes('beats[this.combo-1].contact'))
  const match = game.match(
    /else if \(this.action.startsWith\("slash"\)\)[\s\S]+?this.impact\(\s*[^,]+,\s*(\d+) \+ this.combo \* (\d+),/,
  )
  assert(match)
  const spec = await import(pathToFileURL(join(root, beats)))
  const combo = spec.beats.map((beat, i) => ({
    number: i + 1,
    ...beat,
    damage: Number(match[1]) + (i + 1) * Number(match[2]),
  }))
  const damage = combo.reduce((v, k) => v + k.damage, 0)
  assert.equal(damage, 106)
  const unchanged = [
    'src/main.ts',
    'src/game.ts',
    'src/controls.ts',
    'src/physics.ts',
    'src/character.ts',
    beats,
    ...['motion', 'powerGrip', 'sword', 'swordSteps', 'expression', 'ground'].map(
      (f) => 'src/animation/' + f + '.ts',
    ),
  ]
  samples.push({
    kept: Object.fromEntries(unchanged.map((k) => [k, data.map[k]])),
    cutTables: sha(cut),
    otherActionCode: sha(rest),
    combo,
    fullContactDamage: damage,
    drives: spec.drives,
    launchSpeed: spec.launchSpeed,
    aerial: spec.aerialCuts,
    pursuits: spec.pursuits,
  })
}
assert.deepEqual(samples[0], samples[1])
console.log(
  JSON.stringify({ scope: 'D/J source only. No combat or manual feel result.', ...samples[0] }, null, 2),
)
