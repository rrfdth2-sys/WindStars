// Offline. Read one supplied report. Validate the original W01 contract first.
import assert from 'node:assert/strict'
import {lstatSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {pin,variant,hash} from './w01-spans.mjs'
export async function oldAudit(file=new URL('../p0-876-drybank-rail-structure-20270101/frame-audit.mjs',import.meta.url)){
 const code=readFileSync(file,'utf8').replaceAll('\r\n','\n')
 assert.equal(hash(code),'cfd927998dba3e9a249ce005155a7f78b68b6ec202df88faaa8d887974e4a3e3')
 return (await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))).inspect
}
const number=x=>Number.isSafeInteger(x)&&x>=0
const seq=(x,n)=>Array.isArray(x)&&x.length===n&&x.every(number)
const clock=x=>Array.isArray(x)&&x.every((t,i)=>number(t)&&(!i||t>=x[i-1]))
function requireOk(x,msg){if(!x)throw Error(msg)}
const ms=x=>x/1000
const delta=(x,a,b)=>x[b]-x[a]
const types=['mirror','world','grade']
export function wallParts(from,to,[a,b,c,d,e,f,g]){
 requireOk(clock([from,a,b,c,d,e,f,g,to]),'view-order')
 const other=to-from-(b-a)-(d-c)-(e-d)-(g-f)
 return {matrixMs:ms(b-a),projectMs:ms(d-c),finishSortMs:ms(e-d),shadowCallMs:ms(g-f),
  otherMs:ms(other),hostMs:ms(to-from)}
}
function view(x,from,to,dc,dt){
 if(!x)return null
 requireOk(seq(x,11),'view-fields')
 const [a,b,c,d,e,f,n0,t0,g,n1,t1]=x
 requireOk(n0>=dc[0]&&t0>=dt[0]&&n0<=n1&&t0<=t1&&n1<=dc[1]&&t1<=dt[1],'shadow-count')
 return {...wallParts(from,to,[a,b,c,d,e,f,g]),draws:dc[1]-dc[0],triangles:dt[1]-dt[0],shadowDraws:n1-n0,shadowTriangles:t1-t0}
}
export function split(r){
 const x=r.s1
 if(r.phase==='atlas'){
  requireOk(x==null,'atlas-unexpected')
  return {status:'atlas-no-render'}
 }
 requireOk(x&&x.i===r.i,'frame-index')
 const {t,f,c,v}=x
 requireOk(x.k===null&&x.b===0&&[0,1].includes(x.m),'ambiguous-view')
 requireOk(seq(t,9)&&clock(t)&&t[0]>=r.beginMs*1000-2&&t[8]<=r.endMs*1000+2,'frame-order')
 requireOk(seq(f,2*r.fixed)&&clock([t[0],...f,t[1]]),'fixed-order')
 requireOk(seq(c,10)&&c[0]===0&&c[1]===0&&c[8]===r.draws&&c[9]===r.triangles&&
  c.every((n,i)=>i<2||n>=c[i-2]),'draw-count')
 requireOk(Array.isArray(v)&&v.length===3,'view-count')
 requireOk(Number.isFinite(r.simMs)&&Number.isFinite(r.renderMs)&&delta(t,0,1)<=r.simMs*1000+2&&
           delta(t,4,8)<=r.renderMs*1000+2,'parent-overlap')
 const a=[]
 for(let i=0;i<f.length;i+=2)a.push(f[i+1]-f[i])
 const steps=a.reduce((s,n)=>s+n,0)
 const row={status:'ok',groundMs:ms(t[3]-t[2]),fixedStepMs:a.map(ms),fixedSumMs:ms(steps),
  fixedWindowMs:ms(t[1]-t[0]),loopOtherMs:ms(t[1]-t[0]-steps),renderWindowMs:ms(t[8]-t[4]),
  mirrorHookMs:ms(t[5]-t[4]),betweenMs:ms(t[7]-t[6]),betweenDraws:c[6]-c[4],betweenTriangles:c[7]-c[5],
  gradeHookMs:ms(t[8]-t[7]),views:{}}
 for(let i=0;i<3;i++){
  const u=[0,1,3][i],j=2*u, dc=[c[j],c[j+2]],dt=[c[j+1],c[j+3]]
  const required=[!!x.m,true,r.quality>=2][i]
  requireOk(required?Array.isArray(v[i]):(v[i]===null&&dc[0]===dc[1]&&dt[0]===dt[1]),types[i]+'-presence')
  row.views[types[i]]=view(v[i],t[u+4],t[u+5],dc,dt)
 }
 return row
}
function dist(values){
 const a=values.filter(Number.isFinite).sort((x,y)=>x-y)
 return {n:a.length,p50:a[Math.ceil(a.length*.5)-1]??null,p95:a[Math.ceil(a.length*.95)-1]??null}
}
const stage=(q,key)=>Object.fromEntries(['matrixMs','projectMs','finishSortMs','shadowCallMs','otherMs','hostMs','draws','triangles','shadowDraws','shadowTriangles']
 .map(k=>[k,dist(q.map(e=>e.views[key]?.[k]))]))
export function analyze(j,inspect,includeRows=false){
 const base=inspect(j)
 requireOk(j.recorder==='D876-W01','wrong-recorder')
 requireOk(typeof j.id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(j.id),'invalid-record-id')
 requireOk(j.spanProbe?.variant===variant&&j.spanProbe.web===pin.web&&j.spanProbe.clock==='performance.now'&&j.spanProbe.unit==='rounded-us','not-s1')
 const instances=[],invalid=[],zones=new Map()
 for(const r of j.frames){
  let parsed
  try{parsed=split(r)}catch(err){invalid.push([r.i,err.message]);parsed={status:'invalid'}}
  const same=n=>n&&n.phase==='game'&&n.draws>0&&n.triangles>0&&n.afterTravel===null&&
   ['layer','region','width','height','pixelRatio','dpr','resolutionScale','quality','adaptive'].every(k=>r[k]===n[k])
  const ordinary=parsed.status==='ok'&&same(r)
  const rr={i:r.i,phase:r.phase,layer:r.layer,afterTravel:r.afterTravel,ordinary,rafMs:r.rafMs,rafGapMs:r.rafGapMs,
   followingGapMs:ordinary&&same(j.frames[r.i+1])?j.frames[r.i+1].rafGapMs:null,
   input:r.input,cameraHeld:r.cameraHeld??null,cameraMoves:r.cameraMoves??null,callbackMs:r.callbackMs,
   fixed:r.fixed,simMs:r.simMs,renderMs:r.renderMs,gpuMs:r.gpuStatus==='measured'?r.gpuMs:null,gpuStatus:r.gpuStatus,
   longtaskOverlapMs:r.longtaskOverlapMs,gcOverlapMs:r.gcOverlapMs,...parsed}
  instances.push(rr)
  if(!ordinary)continue
  const key=JSON.stringify([r.layer,!!parsed.views.mirror,r.quality,r.width,r.height,r.resolutionScale])
  if(!zones.has(key))zones.set(key,[])
  zones.get(key).push(rr)
 }
 const summaries=[]
 for(const [key,q]of zones){
  const [layer,mirror,quality,width,height,scale]=JSON.parse(key)
  const fields=['callbackMs','followingGapMs','fixed','simMs','fixedSumMs','groundMs','renderMs','gpuMs','longtaskOverlapMs','gcOverlapMs']
  summaries.push({layer,mirror,quality,width,height,scale,count:q.length,
   metrics:Object.fromEntries(fields.map(k=>[k,dist(q.map(e=>e[k]))])),
   views:Object.fromEntries(types.map(k=>[k,stage(q,k)]))})
 }
 return {variant,id:j.id,decision:invalid.length||base.issues.length||!summaries.length?'REVIEW':'CONSISTENT_INPUT_ONLY',
  invalid,original:base,support:j.support,eventLimit:j.eventLimit,ordinaryGroups:summaries,
  scope:'Host elapsed only. Nested spans. Per-pass GPU and OS thread CPU unavailable. Missing values excluded.',
  rows:includeRows?instances:undefined}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 try{
  const [f,...options]=process.argv.slice(2)
  assert(f&&(options.length===0||options.length===1&&options[0]==='--rows'))
  const st=lstatSync(f);assert(st.isFile()&&st.size>0&&st.size<=8388608)
  const j=JSON.parse(readFileSync(f,'utf8')),r=analyze(j,await oldAudit(),options.length===1)
  console.log(JSON.stringify(r,null,1))
  if(r.decision==='REVIEW')process.exitCode=2
 }catch{console.error('Expected a verified W01 S1 JSON and the pinned adjacent W01 audit.');process.exitCode=1}
}
