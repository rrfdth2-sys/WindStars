// Offline only. No game attachment, profile access, network, writes, or CPU/GPU inference.
// W01/A01 share the same report schema. This reads exactly one explicitly supplied JSON.
import assert from 'node:assert/strict'
import {lstatSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const finite=Number.isFinite
const ok=x=>finite(x)&&x>=0
const integer=x=>Number.isInteger(x)&&x>=0
const same=(a,b)=>finite(a)&&finite(b)&&Math.abs(a-b)<.0031
const round=x=>Math.round(x*1000000)/1000000
const pct=(a,p)=>a.length?a[Math.ceil(a.length*p)-1]:null
function metric(values){
 const a=values.filter(finite).sort((a,b)=>a-b)
 return {n:a.length,p50:pct(a,.50),p95:pct(a,.95)}
}
const counts=items=>Object.fromEntries(Array.from(new Set(items)).sort().map(k=>[k,items.filter(x=>x===k).length]))
const dims=r=>[r.width,r.height,r.pixelRatio,r.dpr,r.resolutionScale]
const isWorld=r=>r.phase==='game'&&r.draws>0&&r.triangles>0
const gpuStates=['not-rendered','available-disabled','unsupported','unavailable','busy-or-lost','no-query','disjoint','pending-at-stop','context-lost','timer-error','invalid','backlog','measured','not-started','pending']
export function inspect(j){
 assert(j.schema==='windstars.cloudbrook.frame.v1'&&j.build==='DryBank-876')
 assert(['D876-W01','D876-A01'].includes(j.recorder))
 assert(j.source==='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145')
 const {frames:rows,support:s,stats:t}=j
 assert(j.targetMs===10000&&ok(j.beginMs)&&ok(j.endMs)&&j.elapsedMs>0&&same(j.elapsedMs,j.endMs-j.beginMs))
 assert(Array.isArray(rows)&&rows.length>0&&rows.length<=3200&&t.frames===rows.length)
 assert(Array.isArray(j.jumps)&&s.clock==='performance.now'&&s.cpuThreadMs==='unsupported'&&typeof s.gpuRequested==='boolean')
 assert(['unsupported','available-disabled','enabled','context-lost','timer-error','unavailable'].includes(s.gpu))
 const issues=new Set(),notes=new Set(),travel=[],modes=new Set()
 let fixed=0,steps=0,measured=0,drawn=0,game=0,clamps=0
 if(j.status!=='complete'||j.elapsedMs<9999.998)issues.add('partial-window')
 if(j.eventLimit)notes.add('observer-cap')
 if(s.gpuRequested&&s.gpu!=='enabled')notes.add('GPU-unavailable-or-interrupted')
 for(const [i,r] of rows.entries()){
  const p=rows[i-1]
  assert(r.i===i&&['game','menu','atlas'].includes(r.phase))
  assert(ok(r.rafMs)&&r.beginMs>=j.beginMs-.002&&r.endMs<=j.endMs+.002&&ok(r.callbackMs)&&same(r.callbackMs,r.endMs-r.beginMs))
  if(i)assert(r.beginMs+.002>=p.endMs&&ok(r.rafGapMs)&&same(r.rafGapMs,r.rafMs-p.rafMs))
  else assert(r.rafGapMs===null)
  assert(integer(r.fixed)&&integer(r.steps)&&same(r.fixedDtMs,1000/60))
  assert(ok(r.acceptedMs)&&same(r.acceptedMs,r.phase==='game'?Math.min(100,Math.max(0,r.inputDeltaMs)):0))
  assert(same(r.accBeforeMs+r.acceptedMs-r.fixed*r.fixedDtMs,r.accAfterMs))
  if(r.phase!=='game')assert(r.fixed===0)
  fixed+=r.fixed;steps+=r.steps
  assert(r.fixedTotal===fixed)
  assert(gpuStates.includes(r.gpuStatus))
  if(r.gpuStatus==='measured'){
   assert(s.gpuRequested&&['enabled','context-lost','timer-error'].includes(s.gpu)&&ok(r.gpuMs))
   measured++
  }else assert(r.gpuMs===null)
  for(const k of ['gc','longtask'])if(s[k]!=='observed')assert(r[k+'OverlapMs']===null&&r[k+'BeforeMs']===null)
  if(r.phase==='atlas'){
   assert(r.draws===null&&r.triangles===null&&r.gpuStatus==='not-rendered')
   continue
  }
  drawn++
  assert(integer(r.draws)&&integer(r.triangles))
  assert(dims(r).every(x=>ok(x)&&x>0))
  modes.add(JSON.stringify(dims(r)))
  if(r.quality!==2||r.adaptive!==false||r.resolutionScale!==1)issues.add('not-fixed-high-1x')
  if(!r.meterComplete||!r.buffersOk||r.guardFallback||r.railCalls!==r.fixed||r.solverCalls!==r.steps||r.fixed!==r.steps)issues.add('simulation-or-guard')
  for(const k of ['simMs','renderMs','worldStepMs','solverMs','otherRefreshMs','stepRefreshMs','railMs','sweepMs','planMs','queryMs','active','colliders','totalSealed','queryCount'])assert(ok(r[k]))
  assert(r.simMs+r.renderMs<=r.callbackMs+.004)
  if(r.afterTravel!==null){
   const event=j.jumps[r.afterTravel]
   assert(integer(r.afterTravel)&&event&&event.id===r.afterTravel&&event.appliedMs<=r.beginMs+.002&&ok(event.warpMs))
   travel.push({frame:i,choiceMs:event.choiceMs,warpMs:event.warpMs,firstCallbackMs:r.callbackMs,nextGapMs:rows[i+1]?.rafGapMs??null})
  }else if(p&&p.phase!=='atlas'&&r.ownerSteps!==p.ownerSteps+r.steps)issues.add('owner-step-gap')
  if(r.phase==='game'){
   game++
   if(!isWorld(r))issues.add('no-world-draw')
   if(r.inputDeltaMs>100)clamps++
  }
 }
 if(modes.size>1)issues.add('changed-dimensions')
 if(!game||!rows.some(isWorld))issues.add('no-rendered-game')
 if(rows.some(r=>r.phase!=='game'))notes.add('menus-in-window')
 if(j.jumps.length)notes.add('contains-travel')
 if(j.jumps.length!==travel.length)issues.add('unmatched-travel')
 if(!measured)notes.add('no-valid-GPU-samples')
 assert(fixed===t.fixed&&drawn===t.rendered&&same(fixed/60,t.simulatedSeconds)&&measured===t.validGpuFrames)
 const gap=metric(rows.slice(1).map(x=>x.rafGapMs))
 assert(t.rafP50===gap.p50&&t.rafP95===gap.p95)
 const nonAtlas=rows.filter(r=>r.phase!=='atlas')
 for(const k of ['render','sim'])assert(t[k+'P95']===metric(nonAtlas.map(r=>r[k+'Ms'])).p95)
 const sample=rows.filter(r=>isWorld(r)&&r.afterTravel===null)
 if(!sample.length)issues.add('no-ordinary-world-frame')
 const paired=sample.filter(r=>{
   const n=rows[r.i+1]
   return n&&isWorld(n)&&n.afterTravel===null&&r.layer===n.layer&&r.region===n.region&&String(dims(r))===String(dims(n))
 })
 if(!paired.length)issues.add('no-following-gap')
 const fields=['callbackMs','simMs','renderMs','gpuMs','fixed','draws','triangles','railMs','solverMs','queryMs','stepRefreshMs','otherRefreshMs','planMs','sweepMs','queryCount','active','colliders']
 const dist=(list,keys)=>Object.fromEntries(keys.map(k=>[k,metric(list.map(r=>k==='nextGapMs'?rows[r.i+1].rafGapMs:r[k]))]))
 const group=r=>r.fixed+'step/'+(r.cameraMoves>0?'pointerMove':'other')
 const bins=[...new Set(paired.map(group))].sort().map(k=>[k,dist(paired.filter(r=>group(r)===k),['nextGapMs','callbackMs','simMs','renderMs','gpuMs','draws','triangles'])])
 const top=paired.slice().sort((a,b)=>rows[b.i+1].rafGapMs-rows[a.i+1].rafGapMs||a.i-b.i).slice(0,5).map(r=>
  [r.i,rows[r.i+1].rafGapMs,r.callbackMs,r.simMs,r.renderMs,r.gpuStatus,r.gpuMs,r.fixed,r.draws,r.triangles])
 return {recorder:j.recorder,decision:issues.size?'REVIEW':'CONSISTENT_INPUT_ONLY',issues:[...issues],notes:[...notes],
  evidence:'Counts and elapsed spans only. No device identity, CPU thread time, pass split, camera pose or FPS claim.',
  cpuThreadMs:null,perPassGPU:null,dimensionsWidthHeightPixelRatioDPRScale:[...modes].map(k=>JSON.parse(k)),
  elapsedMs:j.elapsedMs,callbacks:rows.length,gameCallbacks:game,fixed,worldSteps:steps,simulatedS:round(fixed/60),
  simulatedPerWallS:round(fixed/60/(j.elapsedMs/1000)),over100msRawGameDeltas:clamps,travel,
  gpu:{support:s.gpu,requested:s.gpuRequested,states:counts(rows.map(r=>r.gpuStatus)),validAll:measured,validOrdinary:sample.filter(r=>r.gpuStatus==='measured').length},
  ordinaryRendered:sample.length,pairedToFollowing:paired.length,
  ordinary:sample.length?dist(sample,fields):null,followingGapMs:metric(paired.map(r=>rows[r.i+1].rafGapMs)),
  followingByFixedAndPointer:Object.fromEntries(bins),worstColumns:'frame nextGapMs callbackMs simMs renderMs gpuStatus gpuMs fixed draws triangles',worst:top}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 try{
  assert.equal(process.argv.length,3)
  const f=process.argv[2],st=lstatSync(f)
  assert(st.isFile()&&st.size>0&&st.size<=8388608)
  const out=inspect(JSON.parse(readFileSync(f,'utf8')))
  console.log(JSON.stringify(out,null,2))
  if(out.issues.length)process.exitCode=2
 }catch{console.error('Expected one unmodified DryBank 876 W01/A01 report. File or counters failed validation.');process.exitCode=1}
}
