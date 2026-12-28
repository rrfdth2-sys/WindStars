let stuck75=false,originP,priorCars,prevHint="",maxDrift=0
const guideAt=()=>guide.snapshot()
const highP=new V(...high.platform.center)
const samples=trip.cues=[]
snap121=()=>{
 const [n,sol,a]=common72(),p=game.p,c=phys.capsule,solid=e=>e.isEnabled()&&!e.isSensor()
 const ds=p.distanceTo(last75),on=ground75(),gap=p.distanceTo(highP)
 const overlap=w.intersectionWithShape(c.translation(),c.rotation(),c.shape,undefined,undefined,c,undefined,solid)
 const hit=w.castRayAndGetNormal(new runtime72.Ray(p.clone().add(new V(0,.31,0)),new V(0,-1,0)),1.55,true,
   undefined,undefined,c,undefined,solid)
 if(!on){prevAir75??=n;air75++}
 else if(air75){warnings75.push([prevAir75,n-1,"air",air75,n]);air75=0;prevAir75=null}
 const at=guideAt(),hint=guide.hint(p,io.read().yaw)
 if(hint!==prevHint){samples.push([n,at.leg??null,at.index,hint]);prevHint=hint}
 if(n>24)total75+=ds
 stride75=Math.max(stride75,ds)
 let row={n,x:p.x,y:p.y,z:p.z,leg:phase75,layer:world.layer(p),ground:+on,wall:+phys.wall,
  water:+!!waters.sample(p,game.time),overlap:overlap?pack(overlap.handle):0,ray:hit?hit.timeOfImpact-.31:null,
  ny:hit?.normal.y??null,cap:+c.isEnabled(),ds,total:total75,gap,nav:at.leg??"",i:at.index,
  active:a.active,wake:a.wokenHandles,retire:a.retiredHandles,steps:sol.steps,restored:sol.restored,
  bypass:sol.bypass,call:+available('call'),button:role()?control('call')?.textContent??"":"",
  hp:game.health,health:game.health,hint}
 lastRow75=row;last75.copy(p)
 append(local('path.local.jsonl'),JSON.stringify(row)+'\n')
 if(n%120===0)console.log('step',n,phase75,point75().map(round),round(total75),at.index,hint)
 priorCars??=trains().map(t=>t.slice(0,3))
 assert.deepEqual(trains().map(t=>t.slice(0,3)),priorCars)
 assert(!rail.busy()&&!rail.mounted()&&!rail.calling()&&c.isEnabled()&&!available('lift'))
 if(ds>=.25||air75>=24||row.water||overlap||!hit)stuck75=true
 if(stuck75)console.warn('inspect',n,p.toArray(),row)
 pace72()
}
