import {audit} from './audit.mjs'
import {createHash} from 'node:crypto'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {loadavg} from 'node:os'
const hash=v=>createHash('sha256').update(v).digest('hex')
const digest=v=>hash(JSON.stringify(v))
const time=()=>performance.now()*1000
const key=(code,down)=>{const t=down?'keydown':'keyup';globalThis['on'+t](new KeyboardEvent(t,{code}))}
export async function measure(read,env,ts,cpu,job,mode){
 const {game,phys,rail,canvas}=read()
 const radar=env.id('radar'),ctx=radar.getContext('2d')
 assert.equal(radar.width,280);assert.equal(radar.height,280)
 const adaptive=env.id('adaptive');if(adaptive.checked)adaptive.click()
 const beforeLoad=loadavg(),results=[],events=[]
 let active=false,frame,info,marks,atlases
 const detail=mode==='audit'?audit(cpu,()=>active):null
 const timers=[0,0,0,0],round=Math.round
 globalThis.timerMark=i=>{
  if(active&&i===0){timers[0]=cpu();timers[1]=time()}
  if(active&&i===19){timers[2]=cpu();timers[3]=time()}
 }
 globalThis.radarStep=k=>{if(active)marks.push([k,cpu(),time()])}
 globalThis.radarRail=(k,u,v,w)=>{if(active)atlases.push([k,u,v,w])}
 globalThis.radarState=(x,z,yaw,layer,view,detached,pins,target,route)=>{
  if(active)info={x,z,yaw,layer,view:detached??view,detached:!!detached,pins:pins.length,selected:!!target,path:route?.line?.length??0}
 }
 function trip(layer,n){
  env.id('map').click()
  const b=env.id('layerNav').children.find(x=>x.dataset.layer===layer)
  assert(b);b.click()
  const el=env.id('site-'+n)
  assert(el&&!el.disabled&&el.isConnected);el.click()
  assert(!document.querySelector('dialog').open,env.id('ws-travel-note')?.textContent)
  events.push([frame,'site-'+n,layer])
 }
 function move(){
  const p={pointerType:'touch',pointerId:4,clientX:420,clientY:160,button:0}
  canvas.onpointerdown(p)
  p.clientX+=117;p.clientY-=5
  canvas.onpointermove(p);canvas.onpointerup(p)
  events.push([frame,'turn',117,-5])
 }
 const pixel=()=>hash(ctx.getImageData(0,0,280,280).data)
 function drag(){
  const el=env.id('map'),center=env.id('radarCenter')
  assert(center.hidden)
  const orig=pixel()
  for(const [name,x]of [['pointerdown',139],['pointermove',192],['pointerup',192]]){
   el.dispatchEvent(Object.assign(new Event(name,{cancelable:true}),{pointerId:8,isPrimary:true,button:0,clientY:141,clientX:x,pointerType:'touch'}))
  }
  assert(!center.hidden)
  const pan=pixel();assert.notEqual(orig,pan)
  center.click();assert(center.hidden)
  const recenter=pixel()
  events.push([frame,'pan-center',orig,pan,recenter])
 }
 const readSealed=()=>canvas.__p0SealedRead()
 for(frame=1;frame<=29;frame++){
  const phase=frame<=6?'warm':frame<=13?'still':frame<=17?'walk':frame<=19?'release':frame<=22?'turn':frame<=26?'sky':'back'
  if(frame===14){key('KeyW',true);events.push([frame,'keydown'])}
  if(frame===18){key('KeyW',false);events.push([frame,'keyup'])}
  if(frame===20)move()
  if(frame===22)drag()
  if(frame===23)trip('L+2',2)
  if(frame===27)trip('L0',0)
  const pre=readSealed()
  marks=[];info=null;atlases=[];detail?.reset();active=true
  ts=Math.ceil(ts)+100;env.raf(ts);active=false
  assert(info,'no radar '+frame)
  assert.equal(marks[0][0],'setup');assert.equal(marks.at(-1)[0],'end')
  assert.equal(marks.filter(([label])=>label==='setup').length,1)
  const h=readSealed(),g=canvas.__p0Guard53()
  assert(h.buffers.length===2&&h.buffers.every(Boolean)&&!h.fallback&&!g.fallbacks&&g.vehicles===5&&g.lifts===2)
  assert(!adaptive.checked&&read().quality===2&&!rail.busy()&&game.health===100)
  const segments={}
  for(let i=1;i<marks.length;i++){
   const [label,c,w]=marks[i-1],v=segments[label]??=[0,0]
   v[0]+=marks[i][1]-c;v[1]+=marks[i][2]-w
  }
  for(const arr of Object.values(segments)){arr[0]=round(arr[0]);arr[1]=round(arr[1])}
  const radarCPU=round(marks.at(-1)[1]-marks[0][1]),radarWall=round(marks.at(-1)[2]-marks[0][2])
  const input=[game.p.toArray(),game.v.toArray(),game.anim,game.swim,phys.capsule.isEnabled(),info,
    canvas.dataset.m02DualTrains,canvas.dataset.m02TideShaft,canvas.dataset.m02UnifiedYard,canvas.dataset.m02TideSwitch,canvas.dataset.m02TideCall,
    ...['name','route','jump','run','context','en'].map(k=>{const node=env.id(k);return [node.textContent,node.hidden,node.disabled]})]
  const counts=[atlases.length,0,0,0,0,0,0,0,0,0,0]
  for(const [k,u,v] of atlases){
   const seen=new Set()
   for(const run of k.atlas.runs)for(const span of run.spans)if(span.layer===v.layer&&!seen.has(span.id)){
    seen.add(span.id);counts[1]++;counts[2]+=span.samples.length
   }
   counts[3]+=u.network.length;counts[4]+=u.network.reduce((s,a)=>s+a.points.length,0)
   counts[5]+=u.stops.length;counts[6]+=u.vehicles.length;counts[7]+=u.route.length
   counts[8]+=k.atlas.stops.length;counts[9]+=k.dynamic?.vehicles.length??0;counts[10]+=Number(!Object.isFrozen(k.atlas))
  }
  const row={frame,phase,...info,radarCPU,radarWall,allCPU:round(timers[2]-timers[0]),allWall:round(timers[3]-timers[1]),
   steps:h.steps,delta:h.steps-pre.steps,queries:h.queries-pre.queries,indexes:h.fullIndexes-pre.fullIndexes,
   active:h.active,forge:h.total,registered:phys.world.colliders.len(),ground:phys.grounded,position:game.p.toArray(),
   state:digest(input),pixels:pixel(),segments,counts}
  if(detail)row.checks=detail.finish(info,atlases)
  results.push(row)
  if([1,9,14,20,23,27,29].includes(frame))console.log(frame,phase,row.layer,info.yaw,row.steps,JSON.stringify(segments),JSON.stringify(counts))
 }
 assert.equal(env.errors.length,0)
 const data={mode,beforeLoad,afterLoad:loadavg(),peakKiB:process.resourceUsage().maxRSS,loaded:env.loaded.size,errors:0,events,results}
 writeFileSync(join(job,'trace.json'),JSON.stringify(data)+'\n')
 console.log('finished',mode,results.length,digest(results.map(x=>x.state)),events.map(x=>x[1]))
}
