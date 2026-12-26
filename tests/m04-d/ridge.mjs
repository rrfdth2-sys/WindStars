// One unbroken trial: normal restore at S12, original train and transfer,
// S14 station dismount, a walked excursion and boarding the very same car.
import assert from 'node:assert/strict'
import * as T from 'three'
import {writeFileSync as write} from 'node:fs'
import {boot,hash,json} from './world.mjs'
import {ride} from './ride.mjs'
import {settlement} from './settlement.mjs'
import {walkRidge} from './ridge-walk.mjs'

const mode=process.argv[2]??'on'
assert(['on','off','visual'].includes(mode))
const quick=process.argv.includes('--quick')
const h=await boot()
const {scene,world,game,rail,phys,canvas,mod}=h
const d=canvas.dataset
const visible=[],sequence=[],positions=[],notes=[]
const state=()=>({colliders:phys.world.colliders.len(),bodies:phys.world.bodies.len()})
const read=key=>JSON.parse(d[key])
const original=JSON.stringify(h.book.data)
const before=state()
let pack
try{
 if(mode!=='off'){
   const {mountRidge}=await mod('preview/m04-d/ridge')
   pack=mountRidge({scene,world,collection:h.scenery.scene,height:h.land.height,
      toast:m=>{console.log('visit',m);notes.push(m)},
      clearance:(o,q,n)=>h.lod.clearance(o,q,phys.ray(o,q,n))},
      {visual:true,discovery:mode==='on'},d)
 }
 assert.deepEqual(state(),before)
 await settlement(h)
 const mounted=state()
 const cam=new T.PerspectiveCamera(53,16/9,.1,320)
 const target=new T.Vector3()
 let previous='',lastP=null,maxTravel=0
 const onStep=({ticks,transported})=>{
   const p=game.p
   const onFoot=!transported&&!rail.busy()&&phys.grounded&&!game.air&&!game.glide&&!game.climb&&!game.fly&&!game.swim
   pack?.step(p,onFoot)
   const progress=pack?.visit?.snapshot()
   if(progress&&progress.phase!==previous){
     sequence.push({tick:ticks,phase:progress.phase,index:progress.index})
     console.log('observation',ticks,progress.phase,progress.index)
     previous=progress.phase
   }
   if(ticks%4===0){
     target.set(p.x,p.y+1.46,p.z)
     cam.position.set(p.x+5.1,p.y+5.05,p.z+.12)
     cam.lookAt(target)
     pack?.draw(cam,0,world.layer(p)!=='L0',!rail.busy(),1/60)
     if(pack?.visual&&pack.visual.root.visible&&pack.visual.items.some(i=>i.mesh.visible))visible.push(ticks)
   }
   positions.push([ticks,...p.toArray(),+!!transported,+phys.grounded,+phys.capsule.isEnabled()])
   if(lastP)maxTravel=Math.max(maxTravel,lastP.distanceTo(p))
   lastP=p.clone()
 }
 const run=await ride(h,{quick,onStep})
 const actualExit=read('m02ShaftDismount')
 assert.equal(actualExit.id,'m02.silver-ridge.b')
 assert(actualExit.capsuleEnabled&&phys.capsule.isEnabled())
 const stamps=read('m02DualTrains'),interlocks=read('m02TideProofs')
 const walk=walkRidge(h,run)
 run.reboard()
 for(let i=0;i<8;i++){run.clock.step();rail.updateUI()}
 assert(rail.mounted())
 const end=read('m02DualTrains')
 assert.deepEqual(stamps,end)
 const output={lane:'M04-D',world:h.receipt.source.world,donor:h.receipt.result.sha256,mode,quick,before,mounted,
   initialSource:run.source,first:run.first,restores:1,relocationsAfterLoad:0,vehicle:run.site.id,owner:run.owner,otherOwners:run.others,
   fixedTicks:run.clock.ticks,maxTravel,nodes:run.nodes,sameVehicle:run.car,actualExit,stamps,end,
   lift:{side:run.lift.side,rise:run.lift.y,actualMotionTicks:run.lift.movingSteps,movingWithPin:run.lift.movingWithPin,
    pins:run.lift.pins,gate:run.lift.gate,align:run.lift.align},
   proof:{fixed:interlocks.fixed,headRays:interlocks.headRays,portRays:interlocks.portRays},
   walk,trace:hash(JSON.stringify(positions)),observer:pack?.visit?.snapshot()??null,sequence,notes,
   candidateVisibleSamples:visible.length,guard:read('m02ForgeCold')}
 if(process.env.M04D_AUDIT)write(process.env.M04D_AUDIT,JSON.stringify(output,null,2)+'\n')
 assert.equal(JSON.stringify(h.book.data),original)
 assert.equal(sessionStorage.length,0);assert.equal(localStorage.length,0)
 assert(maxTravel<.34,'unexpected handoff displacement')
 if(mode==='on'){
   assert.deepEqual(sequence.map(q=>q.phase),['idle','stopped','leaving','walking','back','boarding','returned'])
   assert.equal(notes.length,5)
   assert.equal(output.observer.phase,'returned')
   assert.equal(output.observer.index,6)
 }else assert(!notes.length)
 if(mode!=='off')assert(visible.length>10)
 if(process.env.M04D_COMPARE){
   const other=json(process.env.M04D_COMPARE)
   assert.deepEqual(other.nodes,output.nodes)
   assert.equal(other.trace,output.trace)
   assert.deepEqual(other.walk,output.walk)
   assert.deepEqual(other.end,end)
 }
 console.log('PASS',mode,output.trace,output.maxTravel,output.fixedTicks)
}finally{pack?.dispose();await h.v.close()}
