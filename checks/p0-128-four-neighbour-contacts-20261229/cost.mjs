// Short segment only. Bare Rapier updates its scene index at every original World.step.
import assert from 'node:assert/strict'
import {lab,R,T,v,q,parts,roles,Check,Floor,hash,calls,stockCalls} from './host.mjs'
import {loadavg} from 'node:os'
const now=()=>performance.now(),cpu=()=>{const c=process.threadCpuUsage();return c.user+c.system}
const deck=parts.filter(p=>p.role==='carriage-deck')
const center=p=>new T.Vector3(...[0,1,2].map(k=>p.positions.filter((_,i)=>i%3===k).reduce((s,n)=>s+n,0)/(p.positions.length/3)))
const mid=center(deck[30]),dir=center(deck[31]).sub(mid);dir.y=0;dir.normalize()
const shape=new R.Cuboid(1.70,1.025,1.145)
const start=v(0,5,16),to=v(.25,5,16),pose={q}
function run(tag,table){
 const loadCpu=cpu(),loadWall=now()
 const off=tag[0]==='A',a=lab({off}),{w,phys}=a,assist=new Check()
 if(off)phys.swordFloor=Floor.prototype.swordFloor
 for(let i=0;i<4;i++)a.create('walk.'+i,R.ColliderDesc.cuboid(1,.5,1.5).setTranslation(2*i,1.5,0))
 const obstacle=a.create('vehicle',R.ColliderDesc.cuboid(1.2,.36,.65).setTranslation(0,-30,0),undefined,'protected')
 const block=a.create('block',R.ColliderDesc.cuboid(.05,.5,.3).setTranslation(1.90,5,16))
 const api=(off?stockCalls:calls)(phys.world,phys,obstacle,{},new Map())
 const qp=w.queryPipeline,update=qp.update
 let rebuilds=0,indexMs=0
 qp.update=function(...args){
  const t=now(),r=update.apply(this,args)
  indexMs+=now()-t;rebuilds++
  return r
 }
 const trace=[],windows=[],p=v(0,2.015,0)
 a.place(p)
 a.seal()
 const build={withFixtureMs:now()-loadWall,withFixtureUs:cpu()-loadCpu}
 const snap=()=>({rss:process.memoryUsage().rss,load:loadavg(),n:a.owner.snapshot().n,rebuilds,indexMs,
  calls:a.owner.snapshot().queries,count:w.colliders.raw.len()})
 // Warm up the query adapters without advancing simulation.
 for(let i=0;i<12;i++){
  assert(assist.supported(phys,p))
  assert.equal(api.probe(start,pose,to,shape,true)?.collider,block)
 }
 const mark0=a.mark('before')
 function window(name,n,advance){
  const before=snap(),beginCpu=cpu(),begin=now()
  for(let i=0;i<n;i++){
   const t=now(),c=cpu(),k=indexMs,b=rebuilds
   const support=advance(i)
   const elapsed=now()-t,used=cpu()-c
   assert(phys.grounded)
   trace.push([name,i,...p.toArray(),phys.grounded,phys.wall,support])
   table.push([tag,name,i,Math.round(elapsed*1000),used,rebuilds-b,Math.round((indexMs-k)*1000),w.colliders.raw.len()].join(','))
  }
  const wallMs=now()-begin,threadUs=cpu()-beginCpu,after=snap()
  assert.equal(after.n-before.n,n)
  windows.push({name,n,wallMs,threadUs,before,after})
 }
 window('idle',90,i=>{
  phys.move(p,v(0,-2,0),i/60)
  return null
 })
 window('near',52,i=>{
  phys.move(p,v(3,-2,0),(90+i)/60)
  const yes=assist.supported(phys,p)
  assert(yes)
  if(i%4===0)assert.equal(api.probe(start,pose,to,shape,true)?.collider,block)
  return yes
 })
 const mark1=a.mark('near',off)
 window('bridge',34,i=>{
  if(i===0){
   const sky=mid.clone();sky.y=29
   const hit=phys.world.castRayAndGetNormal(new R.Ray(sky,v(0,-1,0)),24,true,undefined,undefined,a.capsule)
   assert(hit&&roles.get(a.a.reverse.get(hit.collider.handle))==='carriage-deck')
   p.copy(sky);p.y+=.015-hit.timeOfImpact
   a.place(p)
  }
  const velocity=dir.clone().multiplyScalar(3);velocity.y=-2
  phys.move(p,velocity,(142+i)/60)
  const yes=assist.supported(phys,p)
  assert(yes)
  return yes
 })
 const mark2=a.mark('bridge'),events=a.owner.events
 const n=windows.reduce((s,q)=>s+q.n,0),duration=windows.reduce((s,q)=>s+q.wallMs,0)
 assert.equal(events.length,off?0:2)
 assert.equal(a.stats.aborts.length,0)
 assert(!a.stats.guard)
 if(!off)assert.equal(a.stats.local.rays+a.stats.local.shells+1,a.owner.snapshot().queries)
 const row={tag,build,windows,n,simSec:n/60,loopMs:duration,progress:n/60*1000/duration,events,
  traceDigest:hash(JSON.stringify(trace)),marks:[mark0,mark1,mark2],stats:a.stats}
 a.close()
 return row
}
export function cost(){
 const table=['run,leg,i,wallUs,threadUs,rebuilds,indexUs,registered']
 const rows=['A0','B0','B1','A1'].map(t=>run(t,table))
 assert.equal(new Set(rows.map(x=>x.traceDigest)).size,1)
 return {rows,csv:table.join('\n')+'\n'}
}
