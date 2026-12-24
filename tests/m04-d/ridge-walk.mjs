import {json,hash} from './world.mjs'
import * as T from 'three'
import assert from 'node:assert/strict'
import {atlas} from './survey.mjs'
const r=json('studio/examples/m04-d/ridge-dye.json')
export function walkRidge(h,run){
 const {game,phys,world,rail}=h
 const {clock,foot}=run
 const lines=atlas()
 const points=[],trace=[],contacts=[]
 const start=clock.ticks,p=new T.Vector3(),prev=game.p.clone(),up=new T.Vector3(0,1,0)
 let n=0,distance=0,maxStep=0,minHead=Infinity,maxFoot=0,standFailures=0,air=0,minRail=Infinity,minField=Infinity
 const initialHealth=game.health
 for(const [x,z] of r.route){
   let best=Infinity,stalled=0,linger=n===7?30:0
   const remaining=()=>Math.hypot(x-game.p.x,z-game.p.z)
   const throughNose=n===1||n===17
   while(remaining()>(throughNose ? .75 : .115)||linger>0){
     const d=remaining()
     if(best-d>.012){best=d;stalled=0}
     if(++stalled>100||clock.ticks-start>4000)throw Error('blocked '+[n,x,z,...game.p.toArray(),game.anim])
     const ramp=n<=4||n>=14
     const cross=ramp&&Math.hypot(game.p.x-r.route[1][0],game.p.z-r.route[1][1])<4.1
     p.set(x-game.p.x,0,z-game.p.z).normalize().multiplyScalar(Math.min(cross ? 1 : ramp ? .78 : 1,d*1.6))
     if(d<=.115&&linger>0){p.setScalar(0);linger--}
     assert(!clock.step(p)&&!rail.busy())
     if(!phys.grounded||game.air||game.climb||game.fly||game.glide||game.swim){
       air++
       const dists=[[0,0],[.13,0],[-.13,0],[0,.13],[0,-.13]].map(([a,b])=>
          game.p.y-phys.surface(game.p.x+a,game.p.y,game.p.z+b))
       contacts.push({tick:clock.ticks,xyz:game.p.toArray(),v:game.v.toArray(),anim:game.anim,dists})
       console.log('controller ground flag',JSON.stringify(contacts.at(-1)))
     }
     if(!phys.canStand(game.p))standFailures++
     assert.equal(world.layer(game.p),'L0')
     assert(!h.waters.sample(game.p,0,.02))
     assert.equal(initialHealth,game.health)
     const delta=game.p.distanceTo(prev)
     const footError=game.p.y-phys.surface(game.p.x,game.p.y,game.p.z)
     const room=.24+phys.ray(game.p.clone().addScaledVector(up,.24),up,2.16)
     distance+=delta;maxStep=Math.max(maxStep,delta)
     minHead=Math.min(minHead,room);maxFoot=Math.max(maxFoot,Math.abs(footError))
     const gap=lines.gap(game.p).distance
     minRail=Math.min(minRail,gap)
     if(n>=6&&n<=13)minField=Math.min(minField,gap)
     prev.copy(game.p)
     trace.push([clock.ticks-start,...game.p.toArray(),+phys.grounded,game.health])
     if(clock.ticks%5===0){rail.updateUI();run.checkParked?.()}
   }
   const item={index:n,tick:clock.ticks,xyz:game.p.toArray(),region:world.identify(game.p)}
   points.push(item)
   console.log('trail',n,clock.ticks,item.xyz.map(v=>v.toFixed(2)).join(' '),air,standFailures,maxFoot.toFixed(3),minHead.toFixed(2))
   n++
 }
 const result={departure:foot.toArray(),returned:game.p.toArray(),gap:game.p.distanceTo(foot),ticks:clock.ticks-start,distance,
   maxStep,minHead,maxFoot,standFailures,air,contacts,minRail,minField,health:game.health,points,trace:hash(JSON.stringify(trace))}
 console.log('back at platform',result.gap,maxStep,minHead,maxFoot,air,standFailures,minRail)
 assert(result.gap<.22)
 assert.equal(air,0)
 assert.equal(standFailures,0)
 assert(maxStep<.33&&minHead>=2&&maxFoot<.25)
 assert(minRail>1.75&&minField>r.minRailM)
 return result
}
