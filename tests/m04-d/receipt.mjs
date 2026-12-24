// Assemble a small review receipt from real test outputs. No model, donor file,
// storage payload or proprietary scene data is exported by this step.
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {join} from 'node:path'

const [dir,out]=process.argv.slice(2)
assert(dir&&out,'native evidence directory and new receipt filename required')
const hash=p=>createHash('sha256').update(read(p)).digest('hex')
const get=name=>JSON.parse(read(join(dir,name+'.json')))
const b=get('build'),g=get('geometry'),forge=get('compile'),unit=get('negative')
const off=get('canonical-off'),on=get('canonical-on'),visual=get('quick-visual')
const plan=JSON.parse(read('src/preview/m04-d/swallow-pass.generated.json'))
const recipe='studio/examples/m04-d/swallow-pass.json'
const blend=JSON.parse(read(join(dir,'art.log'),'utf8').split('\n').find(s=>s.startsWith('M04D_REOPEN ')).slice('M04D_REOPEN '.length))
assert.equal(blend.artSource,hash('src/preview/m04-d/art.ts'))
assert.equal(forge.source,hash(recipe))
assert.equal(forge.output,hash('src/preview/m04-d/swallow-pass.generated.json'))
assert.equal(forge.world,b.world)
assert.deepEqual(b.flagAbsent,b.explicitOff)
assert(b.unmodifiedAssets===70&&!b.diagnostics)
assert(!off.quick&&!on.quick&&visual.quick&&visual.mode==='visual')
assert.equal(on.mode,'on');assert.equal(off.mode,'off')
for(const item of [off,visual,on]){
  assert.equal(item.world,b.world)
  assert.equal(item.trace,on.trace)
  assert.equal(item.health,100)
  assert.equal(item.nonWalkingTicksAfterSettle+item.standRefusals+item.warpAfterLoad,0)
  assert(item.returnDistance<.26&&item.headroomMinCappedAt2_4m>=2.1&&item.loopRailM>=21)
  assert(item.guard.cold&&item.guard.activeForge===2&&item.guard.retained===52211)
}
assert.equal(off.rewards,null);assert.equal(visual.rewards,null)
assert.equal(on.rewards.revision,5)
assert.equal(unit.results.length,13)
assert.equal(on.sessionKey,unit.onlyWriter)
assert.equal(g.delta.materials,1)
assert.equal(g.delta.bodies+g.delta.colliders+g.delta.pointLights+g.delta.textures,0)
const near=g.list.filter(m=>m.lod===0)
const tris=list=>list.reduce((s,m)=>s+m.tris,0)
const pieces=plan.wings.map(w=>({...w,scale:w.span/1.46,localRight:[5.9/Math.hypot(5.9,.9),0,.9/Math.hypot(5.9,.9)],
  source:'m04d/wing',placement:'Baked in world XYZ, +Y up. Mirrored span on the far rock.'}))
const minimum=k=>Math.min(...g.footprint.map(f=>f[k]))
const sourcePins=Object.fromEntries([
 'src/main.ts','src/physics.ts','src/game.ts','src/core/save.ts','src/exploration/exploration.ts',
 'src/world/world.ts','src/world/scenery.ts','src/world/plots.json','src/cartography/m02-dual-entry.ts',
 'src/cartography/m02-world-ride.ts','src/cartography/m02-shaft-entry.ts','src/resources/e10b-approved.json',
 'studio/forge/scatter.ts','studio/forge/terrain.ts','src/resources/registry.ts',
 'tools/m02-unified-web.mjs','tools/m02-world-preview.mjs'
].map(p=>[p,hash(p)]))
const receipt={
 schema:'windstars.m04d.swallow.evidence/1',worldId:'windstars',lane:'M04-D',layer:'L0',units:'m',
 title:plan.title,id:plan.id,
 base:{source:'Recovered C03 R8, sealed Forge, three original M02 owners, unified full-world private Web. No Android preview or yard opt-ins.',
       donor:on.build,sourcePins,m02Atlas:g.m02,styleReferences:['95a46cc','4cfd6b5']},
 build:b,
 recipe:{path:recipe,source:forge.source,compiled:forge.output,forge:'blank + sculpt without strokes + distribute + auditSelection',
   pivot:'E09 original model roots. Generated inlays use the existing terrain triangles. No world transform overrides.',
   wingPieces:pieces,sourceVersion:blend.artSource,blender:blend,
   supportedBy:forge.supports.map(({plot,model,radius,samples,low,high,center})=>({plot,model,radius,samples,low,high,center})),
   proxies:g.attachment,plantSourceBytesAdded:forge.pack.sourceDeltaBytes,
   e09:forge.pack.e09.map(({id,model,sha256,license,triangles,instances,collision})=>({
     id,model,sha256,license,triangles,instances,collision,approvedRole:'existing visual ground cover'})),
   e10b:{loadedForThisLane:0,reason:'Underground-only approvals do not grant a surface role.'},
   placementWarnings:forge.pack.findings,plantCount:plan.plants.length,transforms:'src/preview/m04-d/swallow-pass.generated.json',
   geometryCoordinateSpace:'world XYZ, metre, identity world root; original E09 scale is uniform, yaw in radians.',
   marks:plan.stops.map(({name,region,at})=>({name,region,at})),ground:g.floorData,rootContacts:g.contacts},
 geometry:{scope:'Native Three scene at candidate mount, vertices and all resident LODs. No renderer or UI passes.',
   aabb:g.all,before:g.before,after:g.after,delta:g.delta,collisionOwner:'Visual only. Original terrain and rock proxies remain owned by Physics.',
   actualBatchBounds:g.list,tileWidth:plan.tile,updatedInstanceBounds:true,
   windMarginM:.25,pointLightsAdded:g.delta.pointLights,material:'m04d/indigo-enamel + mounted E09 Leaves and Flowers',
   lod:{nearM:[23,37],farM:[83,112],plantM:[25,40],inlayM:[37,53],hysteresisM:[2,1.5]},
   simultaneousUpperBound:{nonCulledMeshes:near.length,triangles:tris(near)},
   nativeFrustumOnly:g.projected,cameras:g.cameras,
   realRender:{status:'NOT RUN',reason:'Chromium slot not coordinated',allPassCalls:null,
     allPassTriangles:null,frameIntervalsMs:null,rawScreenshots:[],androidFPS:null}},
 support:{candidateGroundChecks:g.footprint.length,nonStandable:g.footprint.filter(f=>!f.stand).length,
   smallestBlockerGap:minimum('block'),measuredHeadroomCappedAt2_4m:minimum('head'),
   nearestGroundMarkToSampledRail:minimum('rail'),largestGroundError:Math.max(...g.footprint.map(f=>Math.abs(f.delta)))},
 replay:{scope:'Native Adventure / WorldCore / Rapier / three M02 owners. One isolated World.restore fixture at north bridge head. No relocation after load.',
   stepSeconds:1/60,origin:on.origin,railExclusion:'No train movement required. Axis distance measured against pinned M02 polylines.',
   initialSettlingTicks:on.initialSettle,walkTicks:on.canStand,totalTicks:on.fixedTicks,walkedM:on.walkedM,
   returnedWithinM:on.returnDistance,maxStepM:on.largestStep,groundOffsetM:[on.footMin,on.footMax],nonWalkingTicksAfterSettle:on.nonWalkingTicksAfterSettle,
   unsupportedTicks:on.standRefusals,health:on.health,railGapIncludingApproach:on.minimumRailM,railGapLoop:on.loopRailM,
   headroomMinCappedAt2_4m:on.headroomMinCappedAt2_4m,afterLoadWarps:on.warpAfterLoad,
   pathBounds:on.pathBounds,framesSha256:{off:off.trace,on:on.trace,visualOnlyScreening:visual.trace},cohort:on.guard,
   cameraAtPine:on.photo,discovery:on.events.map(({tick,rev,p})=>({tick,rev,p})),sessionKey:on.sessionKey,rewards:on.rewards},
 tests:unit,limits:{screenshots:'NOT RUN',browser:'NOT RUN',device:'NOT RUN',apk:'NOT BUILT',release:'HOLD'}
}
assert.equal(receipt.support.nonStandable,0)
assert.equal(receipt.geometry.simultaneousUpperBound.triangles,15908)
write(out,JSON.stringify(receipt,(_,v)=>typeof v==='number'?+v.toFixed(8):v,2)+'\n',{flag:'wx'})
console.log('M04-D verified',hash(out))
