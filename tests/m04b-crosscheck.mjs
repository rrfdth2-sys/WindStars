import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {inventory,r8,sha} from './m04b-host.mjs'
import {dryMinePlugins} from '../tools/m04b-plugin.mjs'

const [off,paired,fixture,receipt,native,gles,editor,model,atlas,out]=process.argv.slice(2)
assert(out,'need OFF_WEB PAIRED_WEB FIXTURE_WEB SUMMARY NATIVE GLES BLENDER_RECEIPT EDIT_SOURCE M02_DATA NEW_JSON')
const json=file=>JSON.parse(read(file))
const summary=json(receipt),run=json(native),shaders=json(gles),art=json(editor)
assert.equal(summary.status,'PASS_NATIVE_M04B')
assert.equal(summary.source.native,sha(read(native)))
assert.equal(run.mode,'paired')
assert(run.host.receiver.bufferEnabled&&run.host.receiver.bufferSolid&&run.host.receiver.closed)
assert(!run.host.receiver.donorMounted&&!run.host.receiver.authority&&run.afterVisualChecks.buffersEnabled)
assert.equal(run.world.baseWeb,r8)
assert.equal(run.budget.attributeBufferBytes,summary.attributeBufferBytes)
const surveyPath=join(atlas,'survey.json')
assert.equal(sha(read(surveyPath)),'42dbb5b7b9d3276fdd9d9d39e143e9df08cacfd13f7b637e57ad98a33f59d72e')
const {gap,build,quality,transferGranted}=json(surveyPath)
assert.equal(build.sha256,r8)
assert.equal(gap.state,'ARCHIVED NO-GO')
assert.deepEqual(gap.rangeM,[0,5.8])
assert(gap.bufferS===5.44&&gap.newRailM===0&&gap.additionalOperationalM===0&&!transferGranted&&!gap.donorMounted&&!gap.donorGrant)
assert(quality.maxResidualMm<1)
const [x,y,z]=gap.bufferXYZ
const bufferGap=run.additions.map(t=>{
 const [a,b]=t.worldAABB
 const d=Math.hypot(...[x,y,z].map((q,i)=>Math.max(a[i]-q,q-b[i],0)))
 assert(d>gap.rangeM[1]+1)
 return {tile:t.id,distanceToBufferM:+d.toFixed(5)}
})
assert.equal(shaders.status,'PASS_NATIVE_GLES_LINK')
assert.equal(shaders.programs.length,2)
assert(shaders.programs.every(p=>p.linked&&p.material==='M04B_MicaCopperCeladon'&&p.pointLightCapacity===run.base.pointLights))
assert.equal(shaders.programs[0].attributes.instanceMatrix,-1)
assert(shaders.programs[1].attributes.instanceMatrix>=0&&shaders.programs[1].attributes.instanceColor>=0)
assert.equal(art.status,'PASS_EDITABLE_REOPEN')
assert.equal(art.sourceSHA256,sha(read(model)))
assert.equal(art.trianglesAllLODs,summary.changedInventory.residentFacesIncludingAllLODs)
assert.equal(art.materialCount,run.budget.materials)
assert(art.levelInventory.every(l=>l.maxBBoxErrorM<.00005))
const retained=l=>l.filter(i=>!i.name.startsWith('assets/')&&!['index.html','sw.js'].includes(i.name))
const builds=[]
let reference
for(const [i,path] of [off,paired,fixture].entries()){
 const list=inventory(path),result=json(path+'.receipt.json').result
 assert.equal(result.sha256,sha(JSON.stringify(list)))
 assert.equal(result.files,95)
 if(!i){
    assert.equal(result.sha256,r8)
    reference=retained(list)
 }else{
    assert.deepEqual(retained(list),reference)
    if(i===1)assert.deepEqual(result,summary.build)
 }
 const sources=list.filter(f=>f.name.endsWith('.js')).map(f=>read(join(path,f.name),'utf8'))
 const hits=s=>sources.filter(c=>c.includes(s)).length
 assert.equal(hits('windstars/m04b/dry-wall'),i?1:0)
 assert.equal(hits('M04B_MicaCopperCeladon'),i?1:0)
 assert.equal(hits('windstars.m04b.frame.1'),i===2?1:0)
 assert.equal(hits('m04b-measure'),i===2?1:0)
 builds.push({mode:['off','paired','evidence'][i],...result,retained:reference.length})
}
assert.equal(new Set(builds.map(b=>b.sha256)).size,3)
for(const k of Object.keys(process.env))if(/^WS_/.test(k))delete process.env[k]
assert.deepEqual(dryMinePlugins(''),[])
let bad=0
for(const env of [
 {WS_M04_B_CAPTURE:'1'},
 {WS_M04_B:'unknown'},
 {WS_M04_B:'atrium',WS_M04_B_CAPTURE:'1'},
 {WS_M04_B:'paired'},
 {WS_M04_B:'paired',WS_M02_UNIFIED:'1',WS_RECOVERY_SEALED_FORGE:'1',WS_M02_UNIFIED_YARD_OPTIN:'1',
 WS_M02_YARD_SHAFT_CLOSED_RECEIVER_OPTIN:'1',WS_M02_YARD_SAFE_RELOAD_OPTIN:'1',WS_M02_SHAFT_PIN:'1',WS_ANDROID_RAIL_PREVIEW:'yard'}
]){
 Object.assign(process.env,env)
 assert.throws(()=>dryMinePlugins(''))
 for(const k of Object.keys(env))delete process.env[k]
 bad++
}
const evidence={status:'PASS_NATIVE_AND_BUILD_ISOLATION',lane:'M04-B',world:run.world.id,builds,rejectedBuildFlagCombinations:bad,
 sourceDigests:{survey:sha(read(surveyPath)),summary:sha(read(receipt)),programs:sha(read(gles)),editSource:sha(read(model))},
 archive:{state:gap.state,rangeM:gap.rangeM,buffer:gap.buffer,bufferXYZ:gap.bufferXYZ,bufferS:gap.bufferS,
   transferGranted,routeGranted:false,bufferGap,surveyResidualMm:quality.maxResidualMm},
 guards:{shaftClosed:run.host.seals.shaftClosed,receiver:run.host.receiver,forge:run.host.seals.forge,afterWalk:run.afterWalk},
 camera:{matchedPoses:run.views.poses.length,backingBuffer:run.views.projection,panSamples:9,readyToCapture:true},
 privateWebTest:'NOT RUN',allPassDrawCalls:'NOT RUN',frameIntervals:'NOT RUN',screenshots:'NOT RUN',android:'NOT RUN'}
write(out,JSON.stringify(evidence,null,2)+'\n',{flag:'wx'})
console.log(JSON.stringify(evidence))
