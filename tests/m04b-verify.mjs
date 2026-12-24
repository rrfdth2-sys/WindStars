import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {inventory,r8,sha} from './m04b-host.mjs'

const [reference,path,web,saveTo]=process.argv.slice(2)
const json=file=>JSON.parse(read(file))
const base=json(reference),candidate=json(path),build=json(web+'.receipt.json').result
const {mode,world,host,afterWalk,afterVisualChecks,additions,views}=candidate
assert.equal(base.mode,'off')
assert(['atrium','paired'].includes(mode))
assert.equal(world.baseWeb,r8)
assert.notEqual(build.sha256,r8)
assert.equal(sha(JSON.stringify(inventory(web))),build.sha256)
for(const k of ['host','base','checks','walk','stops'])assert.deepEqual(candidate[k],base[k],k)
assert(candidate.unchangedOnMount&&candidate.unmountRestoresInventory)
assert(host.receiver.bufferEnabled&&host.receiver.bufferSolid&&host.receiver.closed&&!host.receiver.authority)
assert(host.seals.shaftClosed&&!host.seals.forge.routable&&host.seals.forge.endBuffers===2)
for(const phase of [afterWalk,afterVisualChecks]){
 assert(phase.armed&&phase.cold&&phase.buffersEnabled&&phase.activeForge===2&&phase.retained===52211)
}
assert.equal(candidate.walk.maxLoss,0)
assert.equal(candidate.walk.steps,1892)
assert.equal(candidate.checks.legal+candidate.checks.blocked,2112)
assert.equal(candidate.storage.oldKeysUnchanged,4)
assert.equal(candidate.storage.copyWrites,1)
assert.equal(candidate.storage.reloadWrites,0)
const count=mode==='paired'?2:1
assert.equal(additions.length,count)
const delta=Object.fromEntries(Object.keys(base.base).map(key=>[key,candidate.current[key]-base.base[key]]))
assert.equal(delta.materials,1)
assert.equal(delta.buffers,2*count+2)
assert.equal(delta.pointLights,0)
assert.equal(delta.lods,count)
assert.equal(delta.meshes,4*count)
assert.equal(delta.instancedBatches,2*count)
assert.equal(delta.materialTextures,1)
const near=additions.map(t=>t.levels[0].triangles),far=additions.map(t=>t.levels[1].triangles)
const sum=xs=>xs.reduce((a,b)=>a+b,0)
assert.equal(delta.residentFacesIncludingAllLODs,sum(near)+sum(far))
assert.equal(delta.instances,sum(additions.map(t=>t.instanceCounts.celadon+t.instanceCounts.spalls)))
for(const [i,tile] of additions.entries()){
 assert(tile.boundsVerified&&tile.visualOnly&&!tile.incrementalLights)
 assert.equal(tile.id,['mica-brow','copper-slit'][i])
 assert.deepEqual(tile.levels.map(l=>l.eligibleMeshBatches),[3,1])
 assert.deepEqual(tile.lodSteps.map(l=>l[2]),[3,1,1,3,0,0,1,3])
 assert(tile.levels.every(l=>l.minShoulderM>2.23&&l.loose.length===0&&l.linked===l.supportChecks&&l.maxPaintBiasM<.00301))
 assert(tile.wallKeys.tested>0&&!tile.wallKeys.missing.length&&tile.wallKeys.maxRenderRapierDeltaM<.001)
 assert(tile.oldE09.every(o=>o.supports.every(s=>s.interlocks>=1)))
 assert(!tile.highFaces.intersecting)
 if(i===0)assert(tile.highFaces.stands>100&&tile.highFaces.minCapsuleShellMarginMUpTo8cm>0)
 assert(tile.path.minPathClearance>=1&&tile.path.minRoadEnvelopeGapM>=1)
 assert(tile.rail.segments.every(p=>p.minRemainingM>=1)&&tile.rail.segments.reduce((n,t)=>n+t.paths,0)===104)
 assert(tile.rail.raisedGalleryM>=1&&tile.rail.loadingBayFloorGuideM>=1&&tile.rail.legacyInsetTrackM>=1&&!tile.rail.routeGrant)
 assert(near[i]<[3500,1450][i]&&far[i]<[640,220][i])
}
assert.equal(views.poses.length,15)
for(const p of views.poses){
 assert(p.stand,p.name)
 if(p.tile==='none')assert.equal(p.visible.length,0)
 if(!p.name.startsWith('west-pan-')&&additions.some(t=>t.id===p.tile))assert(p.unobstructedByOriginalSolids>0,p.name)
}
const summary={status:'PASS_NATIVE_M04B',mode,world,build,
 storage:candidate.storage,attributeBufferBytes:candidate.budget.attributeBufferBytes,
 minRoadEnvelopeGapM:Math.min(...additions.map(t=>t.path.minRoadEnvelopeGapM)),
 raisedGalleryM:Math.min(...additions.map(t=>t.rail.raisedGalleryM)),source:{native:sha(read(path)),off:sha(read(reference)),recipe:sha(read('studio/examples/m04b-lamina.json'))},
 changedInventory:delta,near,far,perTileEligibleBatches:[3,1,0],minPathClearance:Math.min(...additions.map(t=>t.path.minPathClearance)),
 supported:sum(additions.flatMap(t=>t.levels.map(l=>l.linked))),solidWallRays:sum(additions.map(t=>t.wallKeys.tested)),
 scope:'WorldCore, Rapier 60 Hz, synthetic memory. Mesh budgets and real full Web build. Renderer totals require a separate allocated browser run.',
 actualRenderPass:'NOT RUN',screenshots:'NOT RUN',android:'NOT RUN',signing:'NOT RUN'}
if(saveTo)write(saveTo,JSON.stringify(summary,null,2)+'\n',{flag:'wx'})
console.log(JSON.stringify(summary))
