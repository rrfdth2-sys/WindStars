// Offline A02 reader. No directory scans or uploads. No conversion of partial or fixture data into FPS.
import {lstatSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const sha=b=>createHash('sha256').update(b).digest('hex')
const round=n=>Math.round(n*1000)/1000
const unique=x=>[...new Set(x)]
const rank=(a,q)=>[...a].sort((a,b)=>a-b)[Math.ceil(q*a.length)-1]
export function intervals(rows){
 assert(rows.length>1&&rows.every(r=>Number.isFinite(r.rafMs)))
 const gap=rows.slice(1).map((r,i)=>{
  assert(Number.isFinite(r.rafGapMs)&&r.rafGapMs>0&&r.rafMs>rows[i].rafMs)
  assert(Math.abs(r.rafMs-rows[i].rafMs-r.rafGapMs)<.003)
  return r.rafGapMs
 })
 const span=rows.at(-1).rafMs-rows[0].rafMs
 const max=Math.max(...gap),idx=gap.indexOf(max)
 return {intervals:gap.length,firstToLastRafMs:round(span),avgRafFps:round(gap.length*1000/span),
  p50Ms:rank(gap,.5),p95Ms:rank(gap,.95),longestMs:max,afterFrame:rows[idx].i,beforeFrame:rows[idx+1].i,
  above50ms:gap.filter(v=>v>50).length,above100ms:gap.filter(v=>v>100).length}
}
export async function readTrace(bytes,checker){
 const trusted=readFileSync(checker)
 assert.equal(sha(trusted),'925ce8cbd9c62c7b84109ee29b9570547e637c93b1eac763d809307cbc3874da')
 const {verify}=await import('data:text/javascript;base64,'+trusted.toString('base64'))
 const j=JSON.parse(bytes),x=verify(j),f=j.frames
 assert.equal(j.targetMs,10000)
 assert(/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(j.id))
 const issues=new Set
 const guard=(ok,reason)=>{if(!ok)issues.add(reason)}
 guard(!f.some(r=>r.region==='SYNTHETIC_FIXTURE')&&!j.id.startsWith('00000000-0000-4000-8000-'),'test-fixture')
 guard(!x.review.length,'meter-or-guard')
 guard(x.completeWindow&&f.length>1,'partial-window')
 guard(j.reason==='manual'&&j.jumps.length===0&&f.every(r=>r.afterTravel===null),'travel')
 guard(f.every(r=>r.phase==='game'&&r.draws>0&&r.triangles>0),'menu-or-unrendered')
 guard(f.every(r=>r.quality===2&&r.adaptive===false&&r.resolutionScale===1),'quality-or-scale')
 guard(f.every(r=>r.steps===r.fixed&&Number.isSafeInteger(r.ownerSteps)&&r.ownerSteps>=r.fixed),'step-count')
 guard(f.every(r=>Number.isSafeInteger(r.width)&&r.width>0&&Number.isSafeInteger(r.height)&&r.height>0&&
  Number.isFinite(r.dpr)&&r.dpr>0&&Number.isFinite(r.pixelRatio)&&r.pixelRatio>0),'invalid-target')
 guard(f.every(r=>r.rafMs>=0&&r.callbackMs>=0&&r.endMs>=r.beginMs&&(!r.i||r.beginMs>=f[r.i-1].endMs-.002)),'clock')
 guard(f[0].rafGapMs===null,'first-interval')
 guard(x.layers.length===1&&typeof x.layers[0]==='string'&&x.layers[0].length>0,'layer')
 guard(j.support.gpuRequested===false,'gpu-optional-timing-enabled')
 const dimensions=unique(f.map(r=>[r.width,r.height,r.pixelRatio,r.dpr,r.resolutionScale].join('/')))
 guard(dimensions.length===1,'target-changed')
 const rates=f.length>1?intervals(f):null
 if(rates)guard(rates.p50Ms===j.stats.rafP50&&rates.p95Ms===j.stats.rafP95,'gap-summary')
 const data={status:issues.size?'HOLD':'CONSISTENT_WINDOW_ONLY',issues:[...issues],
  inputSHA256:sha(bytes),id:j.id,source:j.source,build:j.build,recorder:j.recorder,
  originalElapsedMs:j.elapsedMs,frames:f.length,gameplayIntervals:issues.size?null:rates,
  fixed:x.fixed,simulatedSeconds:x.simulatedSeconds,simulatedPerElapsedSecond:round(x.simulatedSeconds*1000/j.elapsedMs),
  layers:x.layers,regions:unique(f.map(r=>r.region)),targetWidthHeightPixelRatioDprScale:dimensions,
  quality:unique(f.map(r=>r.quality)),adaptive:unique(f.map(r=>r.adaptive)),input:x.inputs,
  cameraMovementReported:f.some(r=>r.cameraMoves>0),support:x.support,validGpuFrames:x.validGpuFrames,
  eventsTruncated:!!j.eventLimit,review:x.review,
  boundary:'rAF intervals only. No proof of device, presentation rate, thermal stability, docking or a sustained 30 FPS.'}
 if(!issues.size){
  const r=f[data.gameplayIntervals.afterFrame]
  data.beforeLongest={i:r.i,fixed:r.fixed,simMs:r.simMs,railMs:r.railMs,solverMs:r.solverMs,planMs:r.planMs,
    sweepMs:r.sweepMs,queryMs:r.queryMs,renderMs:r.renderMs,callbackMs:r.callbackMs,draws:r.draws,triangles:r.triangles,
    colliders:r.colliders,gpuStatus:r.gpuStatus,gpuMs:r.gpuMs,longtaskOverlapMs:r.longtaskOverlapMs,gcOverlapMs:r.gcOverlapMs}
 }
 return data
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 try{
  assert.equal(process.argv.length,3)
  const file=process.argv[2],st=lstatSync(file)
  assert(st.isFile()&&st.size>0&&st.size<=8388608)
  const data=await readTrace(readFileSync(file),new URL('./check-report.mjs',import.meta.url))
  console.log(JSON.stringify(data,null,2))
  if(data.issues.length)process.exitCode=2
 }catch{console.error('A02 记录或读取器校验未通过。仅接受指定的原始 JSON。');process.exitCode=1}
}
