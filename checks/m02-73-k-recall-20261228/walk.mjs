// Continue from low.mjs after the first dismount. No travel, no UI mutation.
// Call the stock walking planner read-only from the actual current foot position.
const {planWay,wayGoals,wayNodes}=await mod('cartography/wayfinding')
const start73=game.p.clone()
const route73=()=>{
 const p=game.p,layer=world.layer(p),g={x:p.x,y:p.y,z:p.z,layer}
 const goals=wayGoals.filter(t=>['ore-upper','fern-out','moon-out'].includes(t.node))
 assert.equal(goals.length,3)
 return goals.map(t=>{
   const nav=planWay(g,t,{layerAt:a=>world.layer(new V(a.x,a.y,a.z)),joins:cave73.joins})
   const node=wayNodes[t.node]
   return [t.code,t.node,nav.state,nav.nextId??null,nav.remaining,
     new V(node.x,node.y,node.z).distanceTo(new V(...high.platform.center))]
 })
}
const foot73=()=>{
 const p=game.p
 return {n:report.ticks,offset:p.clone().sub(start73).toArray(),layer:world.layer(p),board:available('board'),
    ground:phys.grounded,cap:phys.capsule.isEnabled(),gapM:p.distanceTo(new V(...high.platform.center)),
    route:phys.grounded&&!game.air?route73():[]}
}
const path73=trip.walk=[foot73()]
let lastPos=start73.clone(),maxStep=0,totalWalk=0
snap121=()=>{
 const [n]=common72()
 assert(!rail.calling()&&!rail.mounted()&&!rail.busy()&&!available('call')&&!available('lift'))
 assert(car()[1]===shaft.home&&!car()[2]&&phys.capsule.isEnabled())
 if(role())assert(gear73()===-1&&tide().arm==='brake')
 const ds=game.p.distanceTo(lastPos);maxStep=Math.max(maxStep,ds);totalWalk+=ds
 assert(ds<.25)
 lastPos.copy(game.p)
 if((n-294)%15===0)path73.push(foot73())
 pace72()
}
key72('KeyA',true);key72('KeyW',true);tick(42);key72('KeyW',false)
tick(98);key72('KeyA',false);tick(18);mark('access')
path73.push(foot73())
trip.maxStep=maxStep;trip.distance=totalWalk
trip.home=shaft.home;trip.signal=shaft.signal;trip.layer=world.layer(game.p)
finish72()
