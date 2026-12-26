// Cross-check S14 only. One native trip cannot clear the station-pressure HOLD.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync as read,writeFileSync as write,existsSync,readdirSync} from 'node:fs'
import {dirname,join} from 'node:path'

function compareChunks(a,b,oldCue,cue){
  const files=root=>readdirSync(root).filter(f=>f.endsWith('.js')).sort()
  const key=f=>f.replace(/-[a-zA-Z0-9_-]{8}\.js$/,'.js')
  const previous=files(a),latest=files(b)
  assert.equal(new Set(previous.map(key)).size,previous.length)
  assert.deepEqual(previous.map(key),latest.map(key))
  let changes=0
  for(const [i,name] of previous.entries()){
    let text=read(join(a,name),'utf8')
    if(text.includes(oldCue)){
      assert.equal(key(name),'ridge.js')
      changes++
      text=text.replace(oldCue,cue)
    }
    for(const [j,ref] of previous.entries())if(ref!==latest[j])text=text.replaceAll(ref,latest[j])
    assert(text===read(join(b,latest[i]),'utf8'),'unexpected bundled change in '+name)
  }
  assert.equal(changes,1)
  return {files:previous.length,renamed:previous.filter((name,i)=>name!==latest[i]).length,wordingChanges:changes}
}

const [dir,dest,original]=process.argv.slice(2)
assert(dir&&dest&&original,'supply private outputs, new receipt and the original 6609965 ridge-dye receipt')
const digest=x=>createHash('sha256').update(x).digest('hex')
const hash=p=>digest(read(p))
const at=p=>JSON.parse(read(p))
const has=name=>existsSync(join(dir,name+'.json'))
const get=name=>at(join(dir,name+'.json'))
const prior=at(original),baseline=prior.continuous
const pressure=at(join(dirname(original),'station-contact.receipt.json'))
const gate=get('guard-final'),old=has('return-before')?get('return-before'):null
const record=get(has('return26')?'return26':'ridge-full-on')
const paired=has('return26off')?get('return26off'):has('ridge-full-off')?get('ridge-full-off'):null
const build=get(has('hint-build')?'hint-build':'ridge-build')
const forge=get(has('hint-compile')?'hint-compile':'ridge-compile')
const web=has('hint-build')?'return-hint':'ridge-entry'
const input='src/preview/m04-d/ridge-tour.ts'
const src='studio/examples/m04-d/ridge-dye.json'
const out='src/preview/m04-d/ridge-dye.generated.json'
const spec=at(out),recipe=at(src)
const cue=spec.stops.at(-1).hint
const js=read(join(dir,web,build.chunks[0].name),'utf8')
assert.deepEqual(spec.stops.map(s=>s.hint),recipe.sites.map(s=>s.hint))
assert(cue.includes('避开站牌')&&js.includes(cue))
assert.equal(forge.source,hash(src))
assert.equal(forge.derived,hash(out))
assert.equal(forge.world,prior.world)
assert.equal(build.world,prior.world)
assert.deepEqual(build.flagAbsent,build.explicitOff)
assert.deepEqual(build.flagAbsent,prior.build.flagAbsent)
assert.equal(build.assetsHash,prior.build.assetsHash)
assert.equal(build.unmodifiedAssets,70)
assert.equal(gate.source,hash(input))
assert.deepEqual(gate.unexpected,[])
assert.equal(gate.accept.length,3)
assert.equal(gate.reject.length,22)
assert(gate.accept.every(k=>gate.results[k].returned&&gate.results[k].count===5))
assert(gate.reject.every(k=>!gate.results[k].returned))
if(old)assert(old.unexpected.length===11&&old.source!==gate.source)
assert(record.mode==='on'&&!record.quick)
assert.equal(record.world,prior.world)
assert.equal(record.donor,baseline.donor)
assert.equal(record.restores,1)
assert.equal(record.relocationsAfterLoad,0)
assert.equal(record.owner,baseline.owner)
assert.equal(record.vehicle,baseline.vehicle)
assert.equal(record.observer.phase,'returned')
assert.equal(record.observer.index,6)
assert.equal(record.observer.car,record.sameVehicle)
assert.equal(record.notes.length,5)
assert.deepEqual(record.sequence.map(s=>s.phase),['idle','stopped','leaving','walking','back','boarding','returned'])
assert.deepEqual(record.stamps,record.end)
assert(record.walk.air===0&&record.walk.standFailures===0&&record.walk.health===100&&record.walk.minHead>=2.1)
assert(record.walk.gap<.22&&record.maxTravel<.34)
assert.equal(record.lift.movingWithPin,0)
assert(record.lift.actualMotionTicks>=3000)
const labels={duringNative:record.notes[3],final:cue}
if(labels.duringNative!==cue){
  // Tie the changed UI line to the earlier recipe and unchanged geometry.
  for(const [path,priorHash] of [[src,prior.assets.forge.source],[out,prior.assets.forge.derived]]){
    assert.equal(digest(read(path,'utf8').replace(cue,labels.duringNative)),priorHash)
  }
  const earlier=get('return-build')
  const before=read(join(dir,'return-web',earlier.chunks[0].name),'utf8')
  assert.equal(digest(before),earlier.chunks[0].sha256)
  assert.equal(earlier.inputs,build.inputs)
  assert.equal(earlier.assetsHash,build.assetsHash)
  assert.equal(earlier.entryAfter,build.entryAfter)
  assert(before.includes(labels.duringNative)&&!js.includes(labels.duringNative))
  labels.priorBuild=earlier.enabled
  labels.check='Native replay loaded before the return hint changed. Only that string changed in both recipe and derived file. Final cue tested in the guarded HUD cases and entry build.'
  labels.chunkComparison=compareChunks(join(dir,'return-web','assets'),join(dir,web,'assets'),labels.duringNative,cue)
}
assert.equal(digest(js),build.chunks[0].sha256)
assert.deepEqual(record.notes.slice(1,4).map(n=>n.replace(labels.duringNative,cue)),spec.stops.map(s=>s.hint))
const events=t=>t.nodes.map(n=>[n.event,n.tick,n.ui,n.phase,n.serial,n.at])
assert.equal(record.walk.trace,baseline.walk.trace)
assert.deepEqual(events(record),events(baseline))
assert.equal(record.fixedTicks,baseline.ticks)
assert.equal(record.mounted.colliders,prior.geometry.original.colliders)
assert(record.guard.cold&&record.guard.activeForge===2&&record.guard.retained===52211)
if(paired){
  assert(paired.mode==='off'&&!paired.quick)
  assert.deepEqual(paired.first,record.first)
  assert.deepEqual(paired.nodes,record.nodes)
  assert.deepEqual(paired.walk,record.walk)
  assert.deepEqual(paired.end,record.end)
  assert.equal(paired.trace,record.trace)
}else{
  assert.equal(record.trace,baseline.offTrace)
  assert.equal(record.trace,baseline.onTrace)
}
assert.equal(pressure.status,'HOLD')
assert.equal(pressure.world,record.world)
assert.equal(pressure.build,record.donor)
const sources=Object.fromEntries([input,src,out,'tests/m04-d/ride.mjs','tests/m04-d/ridge.mjs',
  'tests/m04-d/return-guards.mjs','tests/m04-d/return-receipt.mjs','tests/m04-d/ridge-walk.mjs',
  'src/main.ts','src/cartography/m02-world-ride.ts','src/game.ts','src/physics.ts'].map(p=>[p,hash(p)]))
const proof={
 lane:'M04-D',id:spec.id,world:record.world,layer:'L0',donor:record.donor,build,sources,labels,
 status:{canonical:'PASS',observer:'PASS',platformPressure:'HOLD',webgl:'NOT RUN',mobile:'NOT RUN'},
 gate:{scope:gate.scope,source:gate.source,accept:gate.accept,reject:gate.reject,
   previousUnexpected:old?.unexpected??'historical optional input',unexpected:gate.unexpected},
 journey:{start:record.initialSource,first:record.first,restores:record.restores,relocations:record.relocationsAfterLoad,
    ticks:record.fixedTicks,owner:record.owner,vehicle:record.vehicle,car:record.sameVehicle,dismount:record.actualExit,
    sequence:record.sequence,events:events(record),notes:record.notes,otherCars:record.otherOwners,lift:record.lift,
    walk:{metres:record.walk.distance,ticks:record.walk.ticks,gap:record.walk.gap,health:record.walk.health,
      denied:record.walk.standFailures,air:record.walk.air,headMCap2_4:record.walk.minHead,largestFootErrorM:record.walk.maxFoot,
      trace:record.walk.trace},
    originalActiveForge:record.guard.activeForge,retained:record.guard.retained,mounted:record.mounted,
    trace:record.trace,previousOff:baseline.offTrace,previousOn:baseline.onTrace,freshOff:paired?.trace??'NOT RUN',
    comparison:paired?'Fresh paired full ride':'6609965 paired native run used as reference for this new opt-in trip.'},
 pressure:{file:'station-contact.receipt.json',status:pressure.status,legs:pressure.pressure.total,holds:pressure.pressure.holds},
 geometry:{placement:'ridge-dye.receipt.json',role:'M02 owns the station and sign. M04-D reads published state only.',
   newMeshes:0,newTriangles:0,newMaterials:0,newInstances:0,newLights:0,newColliders:0,drawCalls:'NOT RUN'}}
write(dest,JSON.stringify(proof,(_,v)=>typeof v==='number'?+v.toFixed(9):v,2)+'\n',{flag:'wx'})
console.log('Canonical PASS, observer PASS, platform pressure HOLD',proof.pressure.holds,'of',proof.pressure.legs)
