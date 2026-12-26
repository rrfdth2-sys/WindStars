// Assemble portable proof from this candidate's native outputs only.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
const [dir,out,scope]=process.argv.slice(2)
assert(dir&&out&&(!scope||scope==='--screen'))
const hash=file=>createHash('sha256').update(read(file)).digest('hex')
const get=name=>JSON.parse(read(join(dir,name+'.json')))
const b=get('ridge-build'),g=get('ridge-geometry'),forge=get('ridge-compile')
const meta=get('ridge-entry.m04d')
const model=JSON.parse(read('src/preview/m04-d/ridge-dye.generated.json'))
const blend=JSON.parse(read(join(dir,'ridge-art.log'),'utf8').split('\n').find(s=>s.startsWith('M04D_REOPEN ')).slice('M04D_REOPEN '.length))
assert(meta.enabled&&meta.ridge&&meta.visual&&meta.discovery&&!meta.measure)
assert.deepEqual(meta.build,b.enabled)
assert.deepEqual(b.flagAbsent,b.explicitOff)
assert(b.unmodifiedAssets===70&&forge.world===b.world)
const js=read(join(dir,'ridge-entry',b.chunks[0].name),'utf8')
assert(js.includes(model.stops.at(-1).hint))
assert(js.includes('岩台晒染坡')&&js.includes('松岚初照')&&js.includes('m02DualTrains'))
assert.equal(forge.source,hash('studio/examples/m04-d/ridge-dye.json'))
assert.equal(forge.derived,hash('src/preview/m04-d/ridge-dye.generated.json'))
assert.equal(blend.artSource,hash('src/preview/m04-d/ridge-cloth.ts'))
assert.equal(g.delta.triangles,forge.triangles+blend.tris['松岚初照.LOD0']+g.floorData.triangles)
assert.equal(g.delta.bodies+g.delta.colliders+g.delta.textures+g.delta.pointLights,0)
assert.equal(g.delta.materials,1)
assert(g.footprint.every(f=>f.stand&&f.head>=2&&Math.abs(f.delta)<.018&&f.rail>4.65))
const min=key=>Math.min(...g.footprint.map(p=>p[key]))
const result={
 lane:'M04-D',id:model.id,layer:model.layer,world:b.world,build:b,
 donor:'C03 R8 restored scene + original cottage facades and settlement + M02 services',
 default:'OFF',optIn:['WS_M04_D=1','WS_M04_D_RIDGE=1'],
 assets:{forge,blend,pivot:model.scroll.at,scale:1,yawDegrees:model.scroll.yaw,units:'metres, Y up',
   source:'ridge-cloth.ts, original painted silk and cedar hems. E09 existing flower and fern only.',
   roles:'landmarks, decorative planting only. No underground asset or collider.',
   transform:'Baked world vertices, mesh identity. Each E09 root uses XYZ, yaw in radians and scalar scale.',
   roots:model.plants,material:'indigo-enamel plus existing E09 plant materials',
   inlays:model.stops.map(({key,at,glyph})=>({key,at,glyph})),chipsXZDegrees:model.chips},
 geometry:{aabb:g.all,original:g.original,withPass:g.before,both:g.after,ridgeDelta:g.delta,
   tileM:model.tile,batches:g.list,lod:{low:[25,37],high:[40,53],roles:['plants','landmarks'],hysteresis:1.5,windMargin:.25},
   measured:'Native scene inventory including inactive geometry. Pre-shader vertices, not rendered passes.',
   cameras:g.cameras,frustum:g.projected,renderPass:'NOT RUN'},
 support:{collision:'Original M02 station and ramp, then base terrain. No candidate physics.',
   rail:g.m02,points:g.footprint.length,minAxis:min('rail'),headCappedAt2_4m:min('head'),
   maxGroundError:Math.max(...g.footprint.map(f=>Math.abs(f.delta))),plants:g.contacts,inlays:g.floorData},
 saves:'No S14 progress persistence or reward. S1 scoped session key unchanged.',
 limits:{previousStepScreen:'Stopping on the original platform seam gave 2 or 3 transient ungrounded ticks in two trials. Walk through the seam.',
   browser:'NOT RUN',screens:'NOT RUN',allPassCallsAndIntervals:'NOT RUN',android:'NOT RUN'}
}
if(scope==='--screen'){
 const walk=get('foot-screen'),ride=get('ridge0').nodes
 assert.equal(walk.standFailures+walk.air,0)
 assert(walk.gap<.22&&walk.health===100&&walk.minHead>=2)
 assert.equal(ride.at(-1).at,model.station)
 assert.equal(ride.at(-1).phase,'walk')
 result.screen={walk,ride,scope:'Separate rail and S14 foot screenings. They do not establish an uninterrupted visit.'}
 result.continuous={status:'HOLD',reason:'Paired canonical sessions still in progress'}
}else{
 const on=get('ridge-full-on'),off=get('ridge-full-off'),gate=get('guard-final')
 assert.equal(gate.source,hash('src/preview/m04-d/ridge-tour.ts'))
 assert.deepEqual(gate.unexpected,[])
 assert.equal(gate.accept.length,3)
 assert.equal(gate.reject.length,22)
 assert.equal(on.initialSource,off.initialSource)
 assert.deepEqual(on.first,off.first)
 result.observerGuard={source:gate.source,scope:gate.scope,accept:gate.accept,reject:gate.reject}
 result.limits.platformPressure='HOLD per station-contact.receipt.json. This replay covers the centre path only.'
 assert.equal(off.mode,'off');assert.equal(on.mode,'on')
 assert.deepEqual(off.nodes,on.nodes);assert.deepEqual(off.walk,on.walk)
 assert.deepEqual(off.end,on.end);assert.equal(off.trace,on.trace)
 for(const run of [on,off]){
   assert.equal(run.world,b.world)
   assert(!run.quick&&run.restores===1&&run.relocationsAfterLoad===0)
   assert.equal(run.mounted.colliders,g.original.colliders)
   assert.equal(run.walk.air+run.walk.standFailures,0)
   assert(run.walk.health===100&&run.walk.minHead>=2&&run.walk.gap<.22)
   assert.equal(run.owner,model.train);assert.equal(run.vehicle,model.vehicle)
   assert.deepEqual(run.stamps,run.end)
   assert.equal(run.lift.movingWithPin,0)
   assert(run.lift.actualMotionTicks>=3000)
   assert.deepEqual(run.nodes.filter(n=>['board','foot','same cart'].includes(n.event)).map(n=>n.serial),[1,2,3])
   assert.deepEqual(run.nodes.find(n=>n.event==='ridge stop').car,run.nodes.at(-1).car)
 }
 assert.equal(off.observer,null)
 assert.equal(on.observer.phase,'returned')
 assert.equal(on.observer.index,6)
 assert.equal(on.notes.length,5)
 assert.deepEqual(on.notes.slice(1,4),model.stops.map(s=>s.hint))
 result.continuous={status:'PASS',start:'One synthetic S12 station load. No relocation after load.',
   initialSource:on.initialSource,first:on.first,donor:on.donor,ticks:on.fixedTicks,offTrace:off.trace,onTrace:on.trace,maxTravel:on.maxTravel,
   nodes:on.nodes,owner:on.owner,vehicle:on.vehicle,exit:on.actualExit,sameVehicle:on.sameVehicle,
   parked:on.end,lift:on.lift,walk:on.walk,observer:on.observer,sequence:on.sequence}
}
write(out,JSON.stringify(result,(_,v)=>typeof v==='number'?+v.toFixed(7):v,2)+'\n',{flag:'wx'})
console.log('PASS build, native geometry, support and Blender. Continuous visit',result.continuous.status)
