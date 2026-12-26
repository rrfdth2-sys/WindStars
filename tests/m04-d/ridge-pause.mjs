// Isolated physical screen of the original S14 ramp. One starting fixture only.
// No state from this test is consumed by the ride witness or the shipped game.
import assert from 'node:assert/strict'
import * as T from 'three'
import {writeFileSync as write} from 'node:fs'
import {boot,json,hash} from './world.mjs'
import {engine,fixture} from './fixture.mjs'
import {settlement} from './settlement.mjs'

const route=json('src/preview/m04-d/ridge-dye.generated.json')
const h=await boot()
const {game,world,phys,rail}=h
const V=T.Vector3,up=new V(0,1,0)
const platform=new V(...route.platform),nose=new V(...route.nose)
const axis=nose.clone().sub(platform).setY(0).normalize()
const along=p=>p.clone().sub(nose).dot(axis)
const across=p=>(p.x-nose.x)*axis.z-(p.z-nose.z)*axis.x
const p=game.p,dir=new V(),trace=[]
try{
 await settlement(h)
 const first=await fixture(h,world.locate(platform,0),true)
 assert(new V(...first).distanceTo(platform)<.1)
 const clock=engine(h)
 for(let i=0;i<18;i++)clock.step()
 assert(phys.grounded&&phys.capsule.isEnabled())
 const mounted=phys.world.colliders.len()
 const visit=(s,side)=>nose.clone().addScaledVector(axis,s).add(new V(axis.z*side,0,-axis.x*side))
 const rows=[]
 function leg(direction,stop,side,speed){
   const end=direction===1?1.9:-1.9
   const start=clock.ticks,sample=[],faults=[]
   let maxFoot=0,headMin=4,notOnFoot=0,burst=0,maxBurst=0,blocked=0
   const prev=p.clone()
   const go=(target,pause)=>{
     const goal=visit(target,side)
     const gap=()=>Math.hypot(goal.x-p.x,goal.z-p.z)
     let done=false
     for(let i=0;i<380;i++){
       if(gap()<=.115)done=true
       if(done&&pause<=0)break
       if(done){dir.setScalar(0);pause--}
       else dir.set(goal.x-p.x,0,goal.z-p.z).normalize().multiplyScalar(Math.min(speed,gap()*1.6))
       const wall=phys.wall
       assert(!clock.step(dir)&&!rail.busy())
       const state=game.fly?'flight':game.climb?'climb':game.swim?'swim':game.glide?'glide':game.air?'air':!phys.grounded?'lost':'foot'
       assert.equal(game.health,100)
       assert(p.distanceTo(prev)<.2)
       prev.copy(p)
       const f=p.y-phys.surface(p.x,p.y,p.z)
       const head=.24+phys.ray(p.clone().addScaledVector(up,.24),up,2.16)
       const stand=phys.canStand(p)
       if(!stand)blocked++
       if(state!=="foot"){notOnFoot++;burst++}else burst=0
       maxBurst=Math.max(burst,maxBurst)
       headMin=Math.min(headMin,head);maxFoot=Math.max(maxFoot,Math.abs(f))
       assert.equal(world.layer(p),'L0')
       const row=[clock.ticks,along(p),across(p),f,game.v.y,+phys.grounded,+stand,head,state,+wall,p.toArray()]
       trace.push(row)
       if(state!=="foot"||!stand)faults.push(row)
       if(done&&pause===0)sample.push(row)
     }
     assert(done,'inaccessible stop '+target)
   }
   if(stop!==null)go(stop,32)
   go(end,16)
   const status=notOnFoot===0&&blocked===0&&headMin>=2.1&&maxFoot<.25?'PASS':'HOLD'
   const r={status,direction,stop,side,speed,ticks:clock.ticks-start,maxFoot,headMin,
     notOnFoot,maxBurst,blocked,faults,stable:sample}
   rows.push(r)
   console.log(direction,stop,side,speed,'air',notOnFoot,maxBurst,'blocked',blocked,'feet',maxFoot.toFixed(4),'holds',sample.map(a=>a[1].toFixed(3)))
 }
 for(const [target,side,speed] of [[null,0,1],[0,0,1],[0,0,.56],[-.85,0,.82],[1.1,0,.82],
      [0,.14,.82],[0,-.14,.82],[-.85,0,1],[1.1,0,1]]){
   leg(1,target,side,speed);leg(-1,target,side,speed)
 }
 const output={fields:['tick','alongM','sideM','footDeltaM','verticalVelocity','grounded','canStand','headM','state','previousWall','xyz'],lane:'M04-D',layer:'L0',build:h.receipt.result.sha256,world:h.receipt.source.world,
   scope:'Screen only. One R8 S14 platform fixture, original M02 and village, no active ride or candidate.',
   fixture:first,nose:route.nose,axis:axis.toArray(),mounted,ticks:clock.ticks,trace:hash(JSON.stringify(trace)),rows}
 if(process.env.M04D_AUDIT)write(process.env.M04D_AUDIT,JSON.stringify(output,null,2)+'\n')
 assert(rows.every(r=>r.blocked===0&&r.headMin>=2.1&&r.maxFoot<.25))
 console.log('SUPPORT PASS',rows.length,'crossings. Gait HOLD',rows.filter(r=>r.status==='HOLD').length)
 const rest=rows.filter(r=>r.side===0&&r.speed===.82&&[-.85,1.1].includes(r.stop))
 assert.equal(rest.length,4)
 assert(rest.every(r=>r.status==='PASS'))
 console.log('PASS centered rest points at stride 0.82',rest.length)
}finally{await h.v.close()}
