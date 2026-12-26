// A small, optional secondary pose on the existing mane joint. The child
// tips keep their own inertia. No separate clock, target, mesh, clip or event.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { sha } from '../c03-character-art-motion/glb.mjs'
const config = new URL('./follow.json', import.meta.url)
export function follow(text, recipe = JSON.parse(readFileSync(config))) {
  assert.equal(
    sha(text),
    '2afa9744c757118629ea75e375c62fa5b388f4d780f92ba6ecceac675f2bf9af',
    'requires the exact B action overlay',
  )
  const { rate, curves } = recipe
  assert.equal(recipe.version, 1)
  assert(Number.isFinite(rate) && rate >= 14 && rate <= 32)
  assert(Array.isArray(curves) && curves.length === 4)
  const tracks = {}
  curves.forEach((keys, k) => {
    assert(Array.isArray(keys) && keys.length >= 3 && keys.length <= 8)
    assert.equal(keys[0][0], 0)
    assert.equal(keys.at(-1)[0], [0.46, 0.5, 0.54, 0.71][k])
    for (const [i, key] of keys.entries()) {
      assert(key.length === 3 && key.every(Number.isFinite))
      const [t, a, b] = key
      assert(!i || t - keys[i - 1][0] >= 0.048)
      assert(a >= 0 && a <= 0.25 && Math.abs(b) <= 0.18 && Math.hypot(a, b) <= 0.29)
    }
    tracks['slash' + (k + 1)] = keys
  })
  function one(anchor, value) {
    assert.equal(text.split(anchor).length, 2, 'ambiguous C03 action site')
    text = text.replace(anchor, () => value)
  }
  one(
    'export class ActionPose{',
    '// Time on the existing action, lift and lateral lag, in seconds and radians.\n' +
      'const lockMotion:Record<string,[number,number,number][]>=' +
      JSON.stringify(tracks) +
      ';\n' +
      'export class ActionPose{\n' +
      ' private lockLift=0;\n' +
      ' private lockLag=0;\n' +
      ' private followLocks(action:string,t:number,dt:number){\n' +
      '  if(!this.weight){this.lockLift=this.lockLag=0;return;}\n' +
      '  const keys=action.startsWith("slash")?lockMotion[action]:undefined;\n' +
      '  if(!keys&&!this.lockLift&&!this.lockLag)return;\n' +
      '  let lift=0,lag=0;\n' +
      '  if(keys){\n' +
      '    let i=1;\n' +
      '    while(i<keys.length-1&&t>keys[i][0])i++;\n' +
      '    const a=keys[i-1],b=keys[i],u=ease((t-a[0])/(b[0]-a[0]));\n' +
      '    lift=MathUtils.lerp(a[1],b[1],u);\n' +
      '    lag=MathUtils.lerp(a[2],b[2],u);\n' +
      '  }\n' +
      '  // Blend through queued links and interruptions without advancing time at pause.\n' +
      '  const u=1-Math.exp(-' +
      rate +
      '*dt);\n' +
      '  this.lockLift=MathUtils.lerp(this.lockLift,lift,u);\n' +
      '  this.lockLag=MathUtils.lerp(this.lockLag,lag,u);\n' +
      '  if(!keys&&Math.abs(this.lockLift)+Math.abs(this.lockLag)<1e-6)this.lockLift=this.lockLag=0;\n' +
      ' }',
  )
  one('  this.weight=ease(m.draw);', '  this.weight=ease(m.draw);\n  this.followLocks(action,t,dt);')
  const start = '  r.rotate("chest",w,lean,twist,-.096*twist);'
  one(
    start,
    start +
      '\n' +
      '  // Character writes the unmodified inertia pose before every application.\n' +
      '  if(this.lockLift||this.lockLag)r.get("mane").rotateX(-w*this.lockLift).rotateZ(w*this.lockLag);',
  )
  return text
}
