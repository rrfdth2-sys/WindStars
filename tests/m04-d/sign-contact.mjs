// Diagnose the original S14 sign without intercepting a contact or changing M02.
import * as T from 'three'
import assert from 'node:assert/strict'
import {writeFileSync as write} from 'node:fs'
import {boot,json,hash} from './world.mjs'
import {engine,fixture} from './fixture.mjs'
import {settlement} from './settlement.mjs'

const plan=json('src/preview/m04-d/ridge-dye.generated.json')
const V=T.Vector3,pad=new V(...plan.platform),nose=new V(...plan.nose)
const axis=nose.clone().sub(pad).setY(0).normalize()
const right=new V(axis.z,0,-axis.x)
const h=await boot()
try{
 const {scene,game,phys,world,rail}=h
 await settlement(h)
 const initial=await fixture(h,world.locate(pad,0),true)
 const original=scene.getObjectByName(plan.station+'.station-sign')
 assert(original)
 const base=original.getWorldPosition(new V())
 const found=[]
 phys.world.forEachCollider(c=>{
   const p=new V().copy(c.translation())
   if(p.distanceTo(base.clone().add(new V(0,.6,0)))>.001)return
   const e=new V().copy(c.halfExtents())
   if(e.distanceTo(new V(.07,.6,.07))<.001)found.push({c,center:p,half:e})
 })
 assert.equal(found.length,1)
 const {c,center,half}=found[0]
 const aabb=[center.clone().sub(half).toArray(),center.clone().add(half).toArray()]
 const postAxis=center.clone().sub(nose).dot(axis)
 const postSide=center.clone().sub(nose).dot(right)
 const radius=phys.capsule.radius()
 const margin=phys.controller.offset()
 const clearance=[]
 for(const side of [-.18,-.14,-.10,0,.10,.14]){
   let gap=Infinity
   for(let u=-.4;u<=.4;u+=.001){
     const p=nose.clone().addScaledVector(axis,postAxis+u).addScaledVector(right,side)
     gap=Math.min(gap,Math.hypot(Math.max(0,Math.abs(p.x-center.x)-half.x),Math.max(0,Math.abs(p.z-center.z)-half.z))-radius-margin)
   }
   clearance.push({side,signedPlanarGap:gap})
 }
 const clock=engine(h),v=new V(),p=game.p
 const rows=[],samples=[]
 for(let i=0;i<18;i++)clock.step()
 for(const side of [0,-.14]){
   const hits=[],climbs=[]
   let air=0,blocked=0,peak=0,maxY=0
   const go=(along,offset,pause)=>{
     const target=nose.clone().addScaledVector(axis,along).addScaledVector(right,offset)
     const remaining=()=>Math.hypot(p.x-target.x,p.z-target.z)
     let stopped=false
     for(let i=0;i<300;i++){
       if(remaining()<.115)stopped=true
       if(stopped&&pause===0)break
       if(stopped){v.setScalar(0);pause--}
       else v.set(target.x-p.x,0,target.z-p.z).normalize().multiplyScalar(Math.min(.82,remaining()*1.6))
       const beforeWall=phys.wall
       assert(!clock.step(v)&&!rail.busy())
       const foot=p.y-phys.surface(p.x,p.y,p.z)
       const stand=phys.canStand(p)
       samples.push([clock.ticks,...p.toArray(),foot,+stand,+phys.grounded,+game.climb,+phys.wall])
       if(game.air||!phys.grounded)air++
       if(!stand)blocked++
       peak=Math.max(peak,Math.abs(foot));maxY=Math.max(maxY,game.v.y)
       if(game.climb)climbs.push({tick:clock.ticks,p:p.toArray(),beforeWall,vy:game.v.y})
       const k=phys.controller
       for(let j=0;j<k.numComputedCollisions();j++){
         const hit=k.computedCollision(j)
         if(!hit||hit.collider?.handle!==c.handle)continue
         hits.push({tick:clock.ticks,p:p.toArray(),wall:phys.wall,normal:new V().copy(hit.normal1).toArray(),
           witness:new V().copy(hit.witness1).toArray()})
       }
     }
     assert(stopped)
   }
   go(1.9,0,18)
   go(0,side,32)
   go(-1.9,side,60)
   rows.push({side,hits,climbs,air,blocked,peak,maxY})
   console.log('S14',side,'post hits',hits.length,'climbs',climbs.length,'ground losses',air,'blocked',blocked,'peak',peak)
 }
 const result={scope:'Physical point probe only, one S14 load, original unmodified rail and settlement',
   world:h.receipt.source.world,build:h.receipt.result.sha256,layer:'L0',initial,owner:original.name,
   base:base.toArray(),aabb,postAxis,postSide,radius,margin,clearance,rows,trace:hash(JSON.stringify(samples))}
 if(process.env.M04D_AUDIT)write(process.env.M04D_AUDIT,JSON.stringify(result,null,2)+'\n')
 assert(clearance.find(x=>x.side===0).signedPlanarGap>.05)
 assert(clearance.find(x=>x.side===-.14).signedPlanarGap<0)
 assert(!rows[0].hits.length&&!rows[0].climbs.length)
 assert(rows[1].hits.some(hit=>hit.wall&&rows[1].climbs.some(c=>c.tick===hit.tick+1&&c.beforeWall)))
 console.log('Confirmed contact owner. Off-centre return stays HOLD.')
}finally{await h.v.close()}
