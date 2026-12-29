// Editable AR2/AR3 overlay for the original action file. No rig, clip or baked data.
import assert from 'node:assert/strict'
import { readFileSync as read } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { sha, identity, action, save } from './verify.mjs'
export function pose(text, settings) {
  assert.equal(sha(text), identity.action)
  const line = text.match(/const hairMotion:Record<string,\[number,number\]>=(\{[^\n]+\});/)[1]
  const targets = JSON.parse(line)
  const keys = ['start', 'run', 'sprint', 'jump', 'air', 'land']
  assert.deepEqual(Object.keys(settings).sort(), [...keys, 'phaseOffset', 'swingGain', 'transfer'].sort())
  for (const name of keys) {
    const pair = settings[name]
    assert(Array.isArray(pair) && pair.length === 2 && pair.every(Number.isFinite))
    const [x, z] = pair
    // Same admissible rotation envelope as the D follow recipe.
    assert(x >= 0 && x <= 0.25 && Math.abs(z) <= 0.18 && Math.hypot(x, z) <= 0.29)
    if (name === 'jump' || name === 'air') assert.equal(targets[name][0], x)
    else targets[name] = name === 'land' ? pair : [x, 0]
  }
  const { phaseOffset, swingGain, transfer } = settings
  assert(Array.isArray(transfer) && transfer.length === 2 && transfer.every(Number.isFinite))
  const [anticipation, span] = transfer
  assert(anticipation >= 0 && anticipation < span && span > 0 && span <= 0.107)
  assert(Number.isFinite(phaseOffset) && Math.abs(phaseOffset) <= 0.35)
  assert(Number.isFinite(swingGain) && swingGain >= 0 && swingGain <= 1.4)
  const change = (from, to) => {
    assert.equal(text.split(from).length, 2)
    text = text.replace(from, () => to)
  }
  change(line, JSON.stringify(targets))
  change(
    'private followMotion(action:string,dt:number){',
    'private followMotion(action:string,dt:number,m:MotionSample){',
  )
  change('this.followMotion(action,dt);', 'this.followMotion(action,dt,m);')
  change(' private motionLag=0;', ' private motionLag=0;\n private sleeveLag=0;')
  change(
    '  this.motionLag=MathUtils.lerp(this.motionLag,active?target[1]:0,u);',
    [
      '  this.motionLag=MathUtils.lerp(this.motionLag,active?target[1]:0,u);',
      '  // Phase the locks against the sleeve. Keep the original still jump and sword draw.',
      '  let swing=0;',
      '  if(action==="run"||action==="sprint"||action==="start"){',
      '   const span=action==="run"?' +
        settings.run[1] +
        ':action==="sprint"?' +
        settings.sprint[1] +
        ':' +
        settings.start[1] +
        '*ease(m.speed/4.62);',
      '   swing=-span*clamp(Math.sin((2*m.phase-m.contact)*PI+(' +
        phaseOffset +
        '))*' +
        swingGain +
        ',-1,1);',
      '  }else if(action==="jump"||action==="air"){',
      '   const lag=action==="jump"?' +
        settings.jump[1] +
        '*m.jumpLead:' +
        settings.air[1] +
        '*m.jumpLead*ease((m.vertical+2)/5.5);',
      '   // Carry the last planted stroke through the change of arm lead.',
      '   const turn=action==="jump"?ease((m.age+' + anticipation + ')/' + span + '):1;',
      '   swing=(lag-target[1])*turn*ease(m.speed/1.2);',
      '  }',
      '  this.sleeveLag=MathUtils.lerp(this.sleeveLag,swing,u);',
    ].join('\n'),
  )
  change('this.motionLift=this.motionLag=0;', 'this.motionLift=this.motionLag=this.sleeveLag=0;')
  change('lag=this.motionLag+w*this.lockLag;', 'lag=this.motionLag+(1-w)*this.sleeveLag+w*this.lockLag;')
  return text
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [dir, out, file] = process.argv.slice(2)
  const src = join(dir, 'coach', action),
    before = read(src, 'utf8')
  const settings = JSON.parse(read(file || new URL('./mane.json', import.meta.url)))
  const after = pose(before, settings)
  const result = spawnSync('diff', ['-U1', '--label', 'a/' + action, '--label', 'b/' + action, src, '-'], {
    input: after,
    encoding: 'utf8',
  })
  assert.equal(result.status, 1, result.stderr)
  save(out, result.stdout)
  console.log(sha(result.stdout), sha(after))
}
