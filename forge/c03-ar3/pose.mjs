// Extend only the D motion targets. Keep the action, clock, transition damping,
// root motion, ground solver, original animated tips and all four cuts intact.
import assert from 'node:assert/strict'
import { readFileSync as read } from 'node:fs'
import { sha } from '../c03-character-art-motion/glb.mjs'
export const stride = JSON.parse(read(new URL('./stride.json', import.meta.url)))
export function pose(text, setting = stride) {
  assert.equal(
    sha(text),
    '799e276be576e9b6749f75d51a264411df46e42404c80262993db32bf8b85c28',
    'Use the exact D pose',
  )
  const d = read(new URL('../c03-r8/follow-D.json', import.meta.url))
  assert.equal(sha(d), '4c6f10292fb258206dbc560fa128c6be897d3cd333081758d8c73d5bdc664d45')
  const { movement } = JSON.parse(d)
  const before = JSON.stringify(movement)
  assert.deepEqual(Object.keys(setting).sort(), ['jump', 'land', 'phaseOffset', 'run', 'swingGain'])
  for (const key of ['run', 'jump', 'land']) {
    const pair = setting[key]
    assert(Array.isArray(pair) && pair.length === 2 && pair.every(Number.isFinite))
    const [x, z] = pair
    assert(x >= 0 && x <= 0.25 && Math.abs(z) <= 0.18 && Math.hypot(x, z) <= 0.29)
    movement[key] = pair
  }
  const { phaseOffset, swingGain } = setting
  assert(Number.isFinite(phaseOffset) && Math.abs(phaseOffset) <= 0.35)
  assert(Number.isFinite(swingGain) && swingGain >= 0 && swingGain <= 1.4)
  const change = (a, b) => {
    assert.equal(text.split(a).length, 2, 'missing or ambiguous pose site')
    text = text.replace(a, () => b)
  }
  change(before, JSON.stringify(movement))
  change(
    'private followMotion(action:string,dt:number){',
    'private followMotion(action:string,dt:number,m:MotionSample){',
  )
  change('this.followMotion(action,dt);', 'this.followMotion(action,dt,m);')
  change(
    '  this.motionLag=MathUtils.lerp(this.motionLag,active?target[1]:0,u);',
    [
      '  // Counter the returning sleeve on the existing stride. Follow the planted side at launch.',
      '  let lag=active?target[1]:0;',
      '  if(action==="run")lag*=-clamp(Math.sin((2*m.phase-m.contact)*PI+(' +
        phaseOffset +
        '))*' +
        swingGain +
        ',-1,1);',
      '  else if(action==="jump")lag*=m.jumpLead;',
      '  this.motionLag=MathUtils.lerp(this.motionLag,lag,u);',
    ].join('\n'),
  )
  return text
}
