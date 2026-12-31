// Isolate bookkeeping from normal host variability using an actual native report.
import {attachFrameRecorder} from './frame-core.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [record,out]=process.argv.slice(2)
const report=JSON.parse(readFileSync(record))
const data=report.frames.filter(x=>x.phase==='game')
assert(data.length)
const cpu=()=>{const s=process.threadCpuUsage();return s.user+s.system}
const quant=(v,p)=>[...v].sort((a,b)=>a-b)[Math.ceil(p*v.length)-1]
const tick=()=>new Promise(setImmediate)
const el=()=>({style:{},setAttribute(){},append(){},addEventListener(k,fn){this[k]=fn},removeEventListener(){}})
const body={dataset:{ready:'1'}},win=el()
win.top=win
let callback
Object.assign(globalThis,{document:{...el(),body,head:el(),createElement:el},window:win,isSecureContext:true,
 location:{href:'https://appassets.androidplatform.net/index.html'},devicePixelRatio:1,setTimeout:fn=>callback=fn})
const options=Object.fromEntries('panel run copy download collapse summary raw hint'.split(' ').map(k=>[k,el()]))
let r=data[0],s,t=0
const renderer={getPixelRatio:()=>r.pixelRatio,getContext:()=>({}),domElement:{width:r.width,height:r.height}}
const d=attachFrameRecorder({...options,renderer,world:{},locate:()=>r})
const click=()=>options.run.click({isTrusted:true,type:'click',target:options.run,currentTarget:options.run})
const base=data.map(r=>({fixed:r.fixed,steps:r.steps,solverCalls:r.solverCalls,rapier:r.worldStepMs,solver:r.solverMs,sim:r.simMs,render:r.renderMs,
 queryStep:r.stepRefreshMs,queryStepCalls:r.stepRefreshes,queryOther:r.otherRefreshMs,queryOtherCalls:r.otherRefreshes,
 draw:r.draws,tri:r.triangles,colliders:r.colliders,cameraHeld:r.cameraHeld,cameraMoves:r.cameraMoves,frame:r.meterMs}))
const owners=data.map(r=>({active:r.active,total:r.totalSealed,queries:r.sceneQueriesTotal,fullIndexes:r.fullIndexes,steps:r.ownerSteps,fallback:false,buffers:[1,1]}))
const n=512
let seen=0
function run(mode){
 const enabled=mode==='B'
 if(enabled)click()
 const c=cpu(),w=performance.now()
 for(let i=0;i<n;i++){
  const k=i%data.length
  r=data[k];t+=r.acceptedMs
  d.begin(t,t-r.acceptedMs,r.accBeforeMs*.001,r.fixedDtMs*.001,'game')
  for(let j=0;j<r.fixed;j++){
   if(d.row){
    for(const [tag,hits] of pairs){
     const a=performance.now();d.row[tag]+=performance.now()-a;d.row[hits]++
    }
   }
   seen++
  }
  if(d.running){d.gpuBegin();d.gpuEnd();d.owner(owners[k],r.queryCount,r.queryMs);d.stamp(base[k])}
  d.end(r.accAfterMs*.001,r.acceptedMs*.001,1)
 }
 const micro=cpu()-c,wall=Math.round(1000*(performance.now()-w))
 let exportUs=null,bytes=null
 if(enabled){
  click()
  const p=cpu()
  callback()
  exportUs=cpu()-p
  bytes=Buffer.byteLength(options.raw.value)
  assert.equal(JSON.parse(options.raw.value).stats.frames,n)
 }
 return {mode,micro,wall,exportUs,bytes}
}
const pairs=[['railMs','railCalls'],['planMs','planCalls'],['sweepMs','sweepCalls']]
const trials=[]
for(let b=0;b<12;b++){
 const row=[]
 for(const mode of ['A','B','A']){
  row.push(run(mode))
  await tick()
 }
 trials.push(row)
}
const delta=trials.slice(3).map(([a,b,c])=>(b.micro-(a.micro+c.micro)/2)/n)
const costs=trials.slice(3).map(x=>x[1].exportUs)
const summary={scope:'JS bookkeeping replay, stub DOM and GL, actual native frame inputs, synthetic timer pairs per fixed step. No asset lookup, real browser APIs, observer scheduling, game or device timing.',
 repeats:n,warmup:3,framesInSource:data.length,seen,addedUsP50:quant(delta,.5),addedUsP95:quant(delta,.95),postWindowSerialize512UsP50:quant(costs,.5)}
console.log(summary)
writeFileSync(out,JSON.stringify({summary,trials},null,1)+'\n',{flag:'wx'})
