// Reproduce the previously exercised synthetic dry-ground v2 input from pinned public traces.
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {right} from './lane.mjs'
const [root,pins]=process.argv.slice(2)
const sha=b=>createHash('sha256').update(b).digest('hex')
const prior=JSON.parse(read(join(pins,'raw.json'))).native.sha
const receipts={}
function previous(k){
 const raw=read(join(root,k))
 assert.equal(sha(raw),prior[k]);receipts[k]=sha(raw)
 return JSON.parse(raw)
}
const anchor=previous('live/straight.json'),patched=previous('dock/hop-repair.json'),original=previous('live/hop.json')
const xyz=anchor.landingProbeAfter
assert.deepEqual(patched.spot,xyz)
assert.deepEqual(original.spot,xyz)
assert.equal(patched.pin.observed,'4599d12e3a3eeb3afeca38e49fab5e29e6da3d33bab5d6d58dc8f2110919608f')
assert(!patched.stalled&&original.stalled)
const data={worldId:'windstars',saveSchemaVersion:2,unlocked:['windstars.base.site.meadow'],
 stars:[],quests:[],items:[],visits:[],enabled:[],position:{region:'windstars.base.network.creekwind',layer:'L0',xyz,yaw:1.105},
 clock:{hour:9.1,elapsed:0,seed:73491,mode:0,wet:0,snow:0,flow:true},
 prefs:{quality:2,adaptive:false,volume:.42,fps:0,shake:true,blur:false,flash:false}}
const payload=JSON.stringify(data),backup=JSON.stringify({kind:'windstars-save',payload,sha256:sha(payload)})
const aim=data.position.yaw+original.actions[0][2]*.005
assert.deepEqual(original.actions.slice(0,5),patched.actions.slice(0,5))
const ref=right(4.98).toArray(),geometry=[0,2.4,3.5,4.5,4.98,5.5,6.5,7.5,8,8.5,9].map(s=>[s,...right(s).toArray()])
console.log(JSON.stringify({receipts,data,payload:sha(payload),envelope:sha(backup),bytes:Buffer.byteLength(backup),aim,ref,geometry,origin:original.origin,originalEnd:original.end,candidateEnd:patched.end},null,1))
