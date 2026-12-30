import {PerformanceObserver} from 'node:perf_hooks'
import {names,subset} from './taps.mjs'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {getPriority,loadavg} from 'node:os'
const hash=data=>createHash('sha256').update(JSON.stringify(data)).digest('hex')
const us=()=>performance.now()*1000
const turn=()=>new Promise(setImmediate)
export async function measure(read,env,ts,cpu,job,mode) {
 const {canvas,game,phys,rail,world}=read(), detail=mode==='writes'
 const sealed=()=>canvas.__p0SealedRead()
 const store=()=>{const h=sealed(),g=canvas.__p0Guard53()
  assert(h.buffers.length===2&&h.buffers.every(Boolean)&&!h.fallback&&!g.fallbacks&&g.vehicles===5&&g.lifts===2)
  return {steps:h.steps,queries:h.queries,full:h.fullIndexes,active:h.active,total:h.total,guards:g.checks,plans:g.plans,
      bodies:phys.world.bodies.len(),registered:phys.world.colliders.len(),health:game.health,ground:+phys.grounded,quality:read().quality}
 }
 const adaptive=env.id('adaptive')
 const defaultAdaptive=adaptive.checked
 if(adaptive.checked)adaptive.click()
 assert(!adaptive.checked)
 const rows=[],marks=[],state=[],durations=[],garbage=[],writes=new Map()
 const observer=new PerformanceObserver(list=>{for(const event of list.getEntries())garbage.push([event.startTime*1000,event.duration*1000,event.detail.kind])})
 observer.observe({entryTypes:['gc']})
 let stage=-1,count=0,nowFrame=0
 const cuts=[],parts=[]
 globalThis.fineMark=label=>{
  const position=cpu(),time=us()
  if(stage<0)return
  cuts.push({stage,label,position,time})
 }
 const wall=new Float64Array(20),thread=new Float64Array(20),reads=new Float64Array(20)
 globalThis.timerMark=i=>{
  const t=cpu(),w=us()
  if(stage+1!==i)throw Error('marker order: '+stage+'/'+i)
  stage=i;thread[i]=t;wall[i]=w
  if(detail||i===2)reads[i]=sealed().queries
 }
 if(detail)env.monitor((el,key,v,prev)=>{
  if(stage<0||stage>=names.length)return
  if(nowFrame<=6)return
  const type=key.startsWith('data.')?'dataset':key.startsWith('style.')?'style':key.startsWith('attr.')?'attribute':key.startsWith('class.')?'class':key
  const bucket=[names[stage],type].join('/')
  const x=writes.get(bucket)??{stage:names[stage],type,total:0,same:0,bytes:0,sameBytes:0}
  ++x.total
  const len=typeof v==='string'?v.length:0
  x.bytes+=len
  if(v===prev){++x.same;x.sameBytes+=len}
  writes.set(bucket,x);++count
 })
 const initial=store(),beforeLoad=loadavg()
 assert.equal(initial.steps,0);assert.equal(initial.total,7784)
 function snapshot(frame,stats){
  const position=game.p.toArray()
  state.push([frame,stats,position,game.v.toArray(),game.anim,game.swim,phys.capsule.isEnabled(),
    canvas.dataset.m02DualTrains,canvas.dataset.m02TideShaft,canvas.dataset.m02UnifiedYard,canvas.dataset.m02TideSwitch,canvas.dataset.m02TideCall,
    ...['name','route','jump','run','context','en','charge-meter','c03-skill-mode'].map(k=>{const node=env.id(k);return [node.textContent,node.hidden,node.disabled]})])
  if([6,9,13,21,24].includes(frame))marks.push({frame,position,...stats,anim:game.anim})
 }
 let start=us(),threadStart=cpu()
 const cpuCheck=process.threadCpuUsage()
 for(let frame=1;frame<=24;frame++){
  const phase=frame<=6?'warm':frame<=13?'still':frame<=21?'walk':'release'
  if(frame===14)onkeydown(new KeyboardEvent('keydown',{code:'KeyW'}))
  if(frame===22)onkeyup(new KeyboardEvent('keyup',{code:'KeyW'}))
  const h=store()
  stage=-1;count=0;nowFrame=frame;cuts.length=0
  ts=Math.ceil(ts)+100
  env.raf(ts)
  assert.equal(stage,19)
  if(mode==='detail'||mode==='writes'){
   const sub=(stage,first)=>{
    const v=[{label:first,position:thread[stage],time:wall[stage]},...cuts.filter(c=>c.stage===stage),{position:thread[stage+1],time:wall[stage+1]}]
    assert(v.length>2,stage+' markers')
    for(let i=0;i<v.length-1;i++)parts.push({frame,phase,parent:names[stage],name:v[i].label,cpu:Math.round(v[i+1].position-v[i].position),wall:Math.round(v[i+1].time-v[i].time),from:v[i].time,to:v[i+1].time})
   }
   sub(11,'dispatch');sub(14,'I+mill');sub(15,'labels')
  }
  const b=store()
  assert.equal(b.steps,frame*6);assert.equal(b.quality,2);assert.equal(b.health,100)
  assert(!rail.busy()&&!game.swim&&!adaptive.checked)
  const metrics={frame,phase,...b,deltaQ:b.queries-h.queries,simQ:reads[2]-h.queries,displayQ:b.queries-reads[2],
   indexes:b.full-h.full,planDelta:b.plans-h.plans,monitoredWrites:count}
  const times=names.map((name,i)=>({frame,phase,name,cpu:Math.round(thread[i+1]-thread[i]),wall:Math.round(wall[i+1]-wall[i]),
    queries:detail?reads[i+1]-reads[i]:null,from:wall[i],to:wall[i+1]}))
  durations.push(...times)
  for(const [key,test]of [['all',()=>true],['previous',s=>subset.includes(s)],['afterStep',s=>names.indexOf(s)>=2],['ui',s=>['skill','railUI','navHUD','actionsHUD'].includes(s)]]){
   const group=times.filter(x=>test(x.name))
   for(const k of detail?['cpu','wall','queries']:['cpu','wall'])metrics[key+'_'+k]=group.reduce((v,x)=>v+x[k],0)
  }
  rows.push(metrics)
  snapshot(frame,b)
 }
 const threadUs=cpu()-threadStart,wallUs=us()-start,control=process.threadCpuUsage(cpuCheck)
 const afterLoad=loadavg()
 globalThis.timerMark=()=>{};env.monitor(null)
 await turn();await turn()
 observer.disconnect()
 for(const s of [...durations,...parts]){
  s.gc=Math.round(garbage.reduce((c,[w,d])=>c+Math.max(0,Math.min(s.to,w+d)-Math.max(s.from,w)),0))
  delete s.from;delete s.to
 }
 const dist=Math.hypot(marks[4].position[0]-marks[2].position[0],marks[4].position[2]-marks[2].position[2])
 assert(dist>2&&phys.grounded)
 const source={initial,marks,stateHash:hash(state),dist,mode,wallUs,threadUs,control:control.user+control.system,
  maxRSS:process.resourceUsage().maxRSS,beforeLoad,afterLoad,priority:getPriority(),gcCount:garbage.length,
  version:process.version,loaded:env.loaded.size,missed:env.errors.length,quality:read().quality,defaultAdaptive,adaptive:adaptive.checked}
 writeFileSync(join(job,'record.json'),JSON.stringify({source,rows,durations,parts,writes:[...writes.values()]})+'\n')
 console.log('done',mode,source.stateHash,dist.toFixed(4),threadUs,wallUs,rows[8].previous_cpu,rows[8].previous_wall)
}
