// Offline consistency checks for one explicitly supplied frame report. Never scans a profile or contacts a server.
import {lstatSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const small=(a,b,tolerance=.003)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<tolerance
const pct=(a,q)=>{a=a.filter(Number.isFinite).sort((x,y)=>x-y);return a.length?a[Math.ceil(q*a.length)-1]:null}
export function verify(j){
 assert.equal(j.schema,'windstars.cloudbrook.frame.v1')
 assert.equal(j.build,'CloudBrook-876')
 assert.equal(j.source,'9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3')
 assert(small(j.endMs-j.beginMs,j.elapsedMs))
 const rows=j.frames
 assert(Array.isArray(rows)&&rows.length===j.stats.frames&&rows.length>0&&rows.length<=3200)
 let total=0,sim=0,owner=0
 const render=[],landing=[],mismatch=[]
 for(const [i,r] of rows.entries()){
  assert(r.i===i&&r.beginMs>=j.beginMs-.002&&r.endMs<=j.endMs+.002&&r.endMs>=r.beginMs-.002)
  assert(!i||small(r.rafGapMs,r.rafMs-rows[i-1].rafMs))
  assert(small(r.endMs-r.beginMs,r.callbackMs))
  assert(Number.isInteger(r.fixed)&&r.fixed>=0&&small(r.fixedDtMs,1000/60))
  total+=r.fixed;sim+=r.fixed*r.fixedDtMs/1000
  assert.equal(r.fixedTotal,total)
  assert(Array.isArray(r.input)&&r.input.every(x=>['keyboard','touch','mouse','pointer','pen','wheel','gamepad'].includes(x)))
  if(r.gpuStatus!=='measured')assert(r.gpuMs===null)
  else assert(r.gpuMs>=0&&Number.isFinite(r.gpuMs)&&j.support.gpuRequested)
  for(const type of ['longtask','gc'])if(j.support[type]!=='observed')assert(r[type+'OverlapMs']===null&&r[type+'BeforeMs']===null)
  if(!small(r.accBeforeMs+r.acceptedMs-r.fixed*r.fixedDtMs,r.accAfterMs))mismatch.push([i,'acc'])
  if(r.phase==='atlas'){assert(!r.fixed&&r.draws===null&&r.triangles===null);continue}
  if(!r.meterComplete||r.railCalls!==r.fixed||r.solverCalls!==r.steps||!r.buffersOk||r.guardFallback)mismatch.push([i,'meter-or-guard'])
  if(Number.isInteger(r.ownerSteps)&&owner&&r.ownerSteps!==owner+r.steps&&r.afterTravel===null)mismatch.push([i,'owner'])
  owner=r.ownerSteps
  if(r.afterTravel!==null){
   const jmp=j.jumps[r.afterTravel]
   assert(jmp&&jmp.appliedMs<=r.beginMs+.002)
   landing.push({i,layer:r.layer,warpMs:jmp.warpMs,firstCallbackMs:r.callbackMs,followingRafGapMs:rows[i+1]?.rafGapMs??null})
  }
  render.push(r)
 }
 assert(total===j.stats.fixed&&small(sim,j.stats.simulatedSeconds)&&render.length===j.stats.rendered)
 assert.equal(rows.filter(r=>r.gpuStatus==='measured').length,j.stats.validGpuFrames)
 assert.equal(pct(rows.slice(1).map(x=>x.rafGapMs),.95),j.stats.rafP95)
 return {status:j.status,elapsedMs:j.elapsedMs,callbacks:rows.length,rendered:render.length,fixed:total,simulatedSeconds:j.stats.simulatedSeconds,
  p95ms:{rafGap:j.stats.rafP95,simulation:j.stats.simP95,submission:j.stats.renderP95,callback:pct(rows.map(x=>x.callbackMs),.95)},
  layers:[...new Set(render.map(x=>x.layer))],inputs:[...new Set(rows.flatMap(x=>x.input))],landing,
  support:j.support,validGpuFrames:j.stats.validGpuFrames,review:mismatch,completeWindow:j.status==='complete'&&j.elapsedMs>=9999.998}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 try{
  assert.equal(process.argv.length,3)
  const f=process.argv[2],stat=lstatSync(f)
  assert(stat.isFile()&&stat.size<=8388608)
  const out=verify(JSON.parse(readFileSync(f,'utf8')))
  console.log(JSON.stringify(out,null,2))
  if(out.review.length||!out.completeWindow){console.warn('Partial trace or mismatched samples. Review before comparing.');process.exitCode=2}
 }catch{console.error('Check failed. Use one complete CloudBrook 876 Frame JSON.');process.exitCode=1}
}
