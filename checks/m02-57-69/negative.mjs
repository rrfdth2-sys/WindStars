// Mutate the audit copy only. A negative here is not a gameplay trial.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {audit} from './verify-native.mjs'
const original=JSON.parse(read(new URL('cue.json',import.meta.url)))
const checks={
 'wrong-world':r=>r.stats.source='another build',
 'missing-solve':r=>r.stats.solves--,
 'legacy-key':r=>r.stats.legacy--,
 'missing-buffer':r=>r.stats.guard.bufferCount--,
 'fallback':r=>r.stats.guard.fallbacks++,
 'moving-other':r=>r.others[0][2]=.01,
 'missing-change-check':r=>r.guards=[],
 'missing-walk-table':r=>delete r.tables['cue-walk.tsv'],
 'stale-chunk':(r,p)=>p.stream[0]='-1,-4',
 'foreign-ground':(r,p)=>p.goal.id='0,-3',
 'tilt':(r,p)=>p.trackNormal[1]=.99,
 'rail-shoulder':r=>r.shoulder.goal.reason='',
 'wet':(r,p)=>p.goal.wet++,
 'disk-rise':(r,p)=>p.goal.rise=.0901,
 'disk-normal':(r,p)=>p.goal.exact.normalY=.8399,
 'rim-ray-missing':(r,p)=>p.goal.rays--,
 'reach':(r,p)=>p.nominalReach=1.361,
 'bad-save':(r,p)=>p.saveCheck.deviation=.0451,
 'short-trail':(r,p)=>p.corridors[2].n--,
 'one-way-trail':(r,p)=>p.corridors[2].casts--,
 'exit-gap':(r,p)=>p.exit.minimum=.0099,
 'return-block':(r,p)=>p.board.scene.push(35),
 'moving-object':(r,p)=>p.board.motion=false,
 'false-cue':(r,p,e)=>e['brake-cue'].notice='',
 'wrong-delay':(r,p,e)=>e['braking-north'].n++,
 'wet-grant':(r,p,e)=>e['refused-wet'].rev++,
 'rolling':(r,p,e)=>e['parked-north'].v=.001,
 'unlocked':(r,p,e)=>e['parked-north'].command='DRIVE',
 'no-capsule':(r,p,e)=>e['exit-end'].collider=false,
 'walk-shift':(r,p,e)=>e['explore-refuse-far'].s+=.01,
 'missed-board':(r,p,e)=>e.returned.canBoard='false',
 'other-car':(r,p,e)=>e['board-end'].owner=r.others[0][0],
 'no-restart':(r,p,e)=>e.departed.v=0,
 'adjacent-grant':(r,p,e)=>e['refuse-adjacent'].phase='walk'
}
const before=audit('cue',original)
for(const [name,mutate] of Object.entries(checks)){
 const r=structuredClone(original)
 mutate(r,r.probe,Object.fromEntries(r.events.map(q=>[q.name,q])))
 assert.throws(()=>audit('cue',r),{name:'AssertionError'},name)
}
assert.deepEqual(audit('cue'),before)
console.log('PASS',Object.keys(checks).length,'single-field audit mutations caught')
