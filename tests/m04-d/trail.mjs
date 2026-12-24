import assert from 'node:assert/strict'
import * as T from 'three'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {boot,hash,json} from './world.mjs'
import {engine,fixture} from './fixture.mjs'
import {atlas} from './survey.mjs'

const r=json('studio/examples/m04-d/swallow-pass.json')
const b=json('src/preview/m04-d/swallow-pass.generated.json')
const mode=process.argv[2]??'off'
assert(['off','on','visual'].includes(mode))
const quick=process.argv.includes('--quick')
const timing=performance.now()
const log=(...a)=>console.log(((performance.now()-timing)/1000).toFixed(2),...a)
const lines=atlas()
const h=await boot()
const {scene,mod,v,phys,game,world,rail,canvas}=h
const V=T.Vector3
const cam=new T.PerspectiveCamera(53,16/9,.1,260)
const face=new V(...r.sight).sub(new V(...b.stops.at(-1).at).add(new V(0,1.51,0))).normalize()
const localBefore=Array.from(localStorage.data)
const key='windstars.m04d.session.swallow-pass.v1'
sessionStorage.setItem('windstars.base.star.001','unrelated')
sessionStorage.setItem('windstars.u01-g-m02-unified-copy-v2.legacy','legacy')
const unrelated=Array.from(sessionStorage.data)
const storageBefore=JSON.stringify(h.book.data)
const census=()=>({colliders:phys.world.colliders.len(),bodies:phys.world.bodies.len()})
const before=census()
const toast=[]
const clear=(o,d,l)=>h.lod.clearance(o,d,phys.ray(o,d,l))
let d
try{
 if(mode!=='off'){
   const {mountM04D}=await mod('preview/m04-d/index')
   d=mountM04D({scene,collection:h.scenery.scene,height:h.land.height,world,
     toast:m=>toast.push(m),clearance:clear},{visual:true,discovery:mode==='on'})
 }
 assert.deepEqual(before,census())
 const [x,z]=r.route[0],p=new V(x,h.floor(x,z),z)
 assert(phys.canStand(p))
 const initial=world.locate(p,0)
 log('restoring',initial.xyz,mode,quick,before)
 const origin=await fixture(h,initial,quick)
 log('armed',canvas.dataset.m02ForgeCold)
 const startHealth=game.health
 const steps=[],events=[]
 const dir=new V(),prev=game.p.clone(),up=new V(0,1,0)
 const path=new T.Box3(),trace=[],road=[]
 let n=0,distance=0,settle=0,jump=0,deltaMax=0,clearance=10
 let footMax=0,footMin=10,stands=0,railGap=Infinity,railLoop=Infinity
 let start,photo,blocked=0,lastRev=0
 const clock=engine(h,({ticks,transported})=>{
   assert(!transported&&!rail.busy(),'rail transfer at '+ticks)
   const walk=phys.grounded&&!game.air&&!game.climb&&!game.fly&&!game.glide&&!game.swim
   d?.step(game.p,walk)
   const dist=prev.distanceTo(game.p)
   prev.copy(game.p)
   assert(dist<=.33,'discontinuity '+dist)
   if(!walk&&n===0){settle++;return}
   assert(!game.fly&&!game.glide&&!game.swim&&!game.climb)
   if(!walk)jump++
   assert.equal(world.layer(game.p),'L0')
   assert(!h.waters.sample(game.p,0,.02))
   if(!start)start=game.p.clone()
   path.expandByPoint(game.p)
   distance+=dist
   deltaMax=Math.max(dist,deltaMax)
   const foot=game.p.y-phys.surface(game.p.x,game.p.y,game.p.z)
   footMax=Math.max(footMax,foot)
   footMin=Math.min(footMin,foot)
   const head=phys.ray(game.p.clone().addScaledVector(up,.24),up,2.16)+.24
   clearance=Math.min(clearance,head)
   if(phys.canStand(game.p))stands++
   else blocked++
   const railM=lines.gap(game.p).distance
   railGap=Math.min(railGap,railM)
   if(n>=5&&n<29)railLoop=Math.min(railLoop,railM)
   // Ordinary third person boom, no lens or camera override in the game.
   const target=game.p.clone().addScaledVector(up,1.46)
   const range=Math.max(.09,clear(target,face,6.47)-.22)
   cam.position.copy(target).addScaledVector(face,range)
   cam.lookAt(target)
   cam.updateMatrixWorld(true)
   d?.draw(cam,0,false,true,1/60)
   const rev=d?.session?.snapshot().revision
   if(rev&&rev!==lastRev){
     const event={tick:ticks,rev,p:game.p.toArray(),message:toast.at(-1)}
     events.push(event);lastRev=rev;log(event.message,ticks)
   }
   if(n===18&&ticks%2===0){
     const centers=b.wings.map(w=>new V(...w.center).project(cam))
     const gap=centers[0].clone().sub(centers[1]);gap.z=0
     photo={eye:cam.position.toArray(),target:target.toArray(),range,ndc:centers.map(c=>c.toArray()),gap:gap.length()}
   }
   trace.push([ticks,...game.p.toArray(),+walk,game.health])
   if(ticks%5===0)road.push([ticks,...game.p.toArray(),head,foot,railM])
   assert.equal(game.health,startHealth)
 })
 for(const [x,z] of r.route){
   let best=Infinity,age=0
   const remaining=()=>Math.hypot(x-game.p.x,z-game.p.z)
   while(remaining()>.145){
     if(best-remaining()>.02){best=remaining();age=0}
     assert(++age<100&&clock.ticks<10000,'stuck at '+n+' '+game.p.toArray())
     dir.set(x-game.p.x,0,z-game.p.z).normalize().multiplyScalar(Math.min(1,remaining()*1.6))
     clock.step(dir)
   }
   for(let i=0;i<(n===0?15:n===18?56:0);i++)clock.step()
   steps.push({n,tick:clock.ticks,p:game.p.toArray(),layer:world.layer(game.p),region:world.identify(game.p)})
   if(n%5===0)log(n,clock.ticks,game.p.toArray(),jump,blocked)
   n++
 }
 const result={
   mode,quick,build:h.receipt.result.sha256,world:h.receipt.source.world,
   lane:'M04-D',layer:'L0',before,origin,initialSettle:settle,
   restoreCalls:1,warpAfterLoad:0,steps,events,
   pathBounds:[path.min.toArray(),path.max.toArray()],fixedTicks:clock.ticks,returnDistance:start.distanceTo(game.p),
   walkedM:distance,largestStep:deltaMax,headroomMinCappedAt2_4m:clearance,
   footMin,footMax,canStand:stands,standRefusals:blocked,nonWalkingTicksAfterSettle:jump,health:game.health,
   minimumRailM:railGap,loopRailM:railLoop,photo,trace:hash(JSON.stringify(trace)),
   guard:JSON.parse(canvas.dataset.m02ForgeCold),rewards:d?.session?.snapshot()??null,
   sessionKey:d?.session?.key??null}
 log('result',result.walkedM,clearance,footMin,footMax,railGap,railLoop,photo,events.length,result.trace)
 if(process.env.M04D_AUDIT)write(process.env.M04D_AUDIT,JSON.stringify(result,null,2)+'\n')
 if(process.env.M04D_SAMPLES)write(process.env.M04D_SAMPLES,JSON.stringify(road))
 assert.equal(jump,0)
 assert.equal(blocked,0)
 assert(footMax<.25&&footMin>-.09&&clearance>=2.1)
 assert(railGap>8&&railLoop>r.minRailM)
 assert(result.returnDistance<.26&&result.fixedTicks>2000)
 assert.deepEqual(Array.from(localStorage.data),localBefore)
 assert.equal(JSON.stringify(h.book.data),storageBefore)
 assert.deepEqual(Array.from(sessionStorage.data).filter(([k])=>k!==key),unrelated)
 assert.equal(d?.session?.key??key,key)
 if(mode==='on'){
   const state=JSON.parse(sessionStorage.getItem(key))
   assert.deepEqual(state,result.rewards)
   assert.equal(state.discovered.length,4)
   assert.deepEqual(state.collected,['windstars.m04d.swallow-pass.star.001'])
   assert.equal(events.length,5)
   assert.equal(state.revision,5)
 }else assert.equal(sessionStorage.getItem(key),null)
 if(process.env.M04D_COMPARE){
   const other=json(process.env.M04D_COMPARE)
   assert.equal(other.trace,result.trace)
   assert.deepEqual(other.before,result.before)
   assert.deepEqual(other.photo,result.photo)
 }
 log('PASS',mode)
}finally{d?.dispose();await v.close()}
