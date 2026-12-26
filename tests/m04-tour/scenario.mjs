// One native R8 scene per process. Only normal save restore may relocate the actor.
import assert from "node:assert/strict"
import {withHost} from "../../tools/m04-a/native-host.mjs"
import {json,hash} from "../../tools/m04-a/pins.mjs"
import {xyz} from "../../tools/m04-a/survey.mjs"
import {readFileSync} from "node:fs"

export async function scenario(root,atlas,run,seed){
  const m=json("checks/m04-ab/manifest.json"),plan=json("checks/m04-a/receipts/pair/habitat.plan.json")
  for(const [path,want] of Object.entries({...m.host,...m.modules}))assert.equal(hash(readFileSync(path)),want,path)
  return withHost(root,atlas,async h=>{
    const {T,scene,game,handle:r,phys,world,land,collection,canvas,lod,school,book,zone,mod}=h
    const log=(...args)=>console.log(...args)
    const b=(await mod("cartography/m04b-lamina.local")).mountRelief(scene,m.sites)
    const a=(await mod("cartography/m04-a-surface")).mountHabitat(scene,collection,plan)
    const d=(await mod("preview/m04-d/ridge")).mountRidge({scene,collection,height:land.height,world,toast:log,
      clearance:(o,v,l)=>lod.clearance(o,v,phys.ray(o,v,l))},{visual:true,discovery:true},canvas.dataset)
    game.warp=()=>{throw Error("Unexpected relocation or respawn")}
    const p=game.p,dt=1/60,data=canvas.dataset,zero=new T.Vector3(),samples=[]
    let ticks=0,dist=0,hp=100,maxDelta=0,wet=0,air=0
    const pos=()=>({tick:ticks,m:+dist.toFixed(2),p:xyz(p),layer:world.layer(p),ground:phys.grounded,hp:game.health,
      min:hp,station:data.m02Station,ride:data.m02RidePhase})
    const timing=()=>{
      const v=samples.slice().sort((a,b)=>a-b)
      return {steps:v.length,p50Ms:v[Math.ceil(v.length*.5)-1],p95Ms:v[Math.ceil(v.length*.95)-1],
        scope:"Node logic, no renderer",maxDelta,wet,air}
    }
    function step(dir=zero,fast=false){
      const start=performance.now(),before=p.clone(),taken=r.tick(dt)
      if(!taken)game.tick(dir,fast,false,Math.atan2(dir.x,-dir.z))
      world.tick(p)
      const foot=!taken&&!r.busy()&&phys.grounded&&!game.air&&!game.climb&&!game.glide&&!game.fly&&!game.swim
      d.step(p,foot)
      school.tick(dt,p,0)
      if(r.busy()){r.draw(1);r.restoreHero()}
      if(ticks%6===0)r.updateUI()
      const delta=p.distanceTo(before)
      ticks++;dist+=delta;hp=Math.min(hp,game.health)
      maxDelta=Math.max(maxDelta,delta);if(game.swim)wet++
      if(!taken&&!phys.grounded)air++
      samples.push(performance.now()-start)
      assert(delta<=.42,"displacement at "+ticks)
      return foot
    }
    try{
      return await run({r,game,world,phys,canvas,scene,collection,lod,T,mod,land,zone,book,h,d,a,b,m,step,pos,log,timing})
    }finally{d.dispose();b.dispose();a.dispose()}
  },"tour",seed)
}

// Ordinary input on all approaches. Height always comes from the existing controller.
export function walk(s,legs,{eps=.15,pace=1,after=()=>{},advance=s.step}={}){
  const {game,phys,r,T,pos}=s,p=game.p,dir=new T.Vector3()
  const start=pos(),records=[]
  let nearest=Infinity,wet=0,air=0
  function move(input){
    advance(input)
    for(const f of game.foes)nearest=Math.min(nearest,f.root.position.distanceTo(p))
    assert(!r.busy()&&phys.capsule.isEnabled())
    if(!phys.grounded)air++
    if(game.swim)wet++
  }
  for(const [i,leg] of legs.entries()){
    if(typeof leg==="number"){
      for(let k=0;k<leg;k++)move(dir.setScalar(0))
    }else{
      const [x,z,err=eps,speed=pace]=leg
      let best=Infinity,age=0
      const gap=()=>Math.hypot(p.x-x,p.z-z)
      while(gap()>err){
        const l=gap()
        if(best-l>.009){best=l;age=0}
        assert(++age<=75&&pos().tick-start.tick<13000,"stuck "+[i,...leg,...p.toArray()])
        move(dir.set(x-p.x,0,z-p.z).normalize().multiplyScalar(Math.min(speed,l*1.6)))
      }
    }
    after(i,leg)
    records.push({leg,...pos()})
  }
  return {records,nearest,wet,air}
}
