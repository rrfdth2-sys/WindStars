// CPU-only. No player warp here. Exercise the actual landing picker against live colliders.
const run=async({mod,canvas,game,phys,world,handle:rail,hero,io,waters,zone,book,land})=>{
 const {travelBlock,chooseLanding}=await mod("perf-travel")
 const {ground,sites}=land
 const asBlock=s=>travelBlock(s)
 const checks=[]
 for(const rider of [true,false])for(const carrier of [true,false])for(const railClear of [true,false]){
  const blocked=!!asBlock({rider,carrier,railClear});assert.equal(blocked,rider||carrier||!railClear)
  checks.push({rider,carrier,railClear,blocked})
 }
 assert(!book.data.position&&!book.data.quests.length&&Math.hypot(game.p.x,game.p.z-115)<.05)
 const runState=()=>{
  const railClear=rail.perfTravelClear()&&rail.yardTransferSaveTarget()===undefined
  const rider=!!rail.busy()||!!rail.mounted()||!phys.capsule.isEnabled()
  const carrier=!!phys.support||phys.carriers.some(c=>c.aboard(game.p)||c.supported(game.p))
  const sealed=canvas.__p0SealedRead()
  return {steps:sealed.steps,total:sealed.total,active:sealed.active,buffers:sealed.buffers,fallback:sealed.fallback,rider,carrier,railClear,block:travelBlock({rider,carrier,railClear}),p:game.p.toArray()}
 }
 const tick=(n=1)=>{
  for(let i=0;i<n;i++){
    const step=1/60
    io.simulate(step)
    hero.root.position.copy(game.p);hero.root.rotation.y=game.yaw;phys.draw(0)
    rail.restoreHero()
    hero.update(step,game.time,game.anim,Math.hypot(game.v.x,game.v.z),phys,!game.air,game.traversalAnim,game.motion,0)
    rail.draw(0);rail.updateUI();zone.tick(game.time,step)
  }
 }
 rail.updateUI();tick(10)
 const start=runState();console.log("initial",JSON.stringify(start))
 const route=(await mod("exploration/pilgrimage")).pilgrimage(world,book.data,game.p)
 const sky=route.sites.at(-1)
 const spots=[
  ...sites.map(([name,x,z],i)=>({name,x,z,y:i===2?36:ground(x,z),layer:["L0","L0","L+2","L+1","L0","L0","L0"][i]})),
  ...world.markers.map(m=>({name:m.title,x:m.at.x,y:m.at.y,z:m.at.z,layer:m.layer})),
  ...world.points.map(m=>({name:m.title,x:m.at.x,y:m.at.y,z:m.at.z,layer:m.layer})),
  {name:"天弦星庭",x:sky.x,y:sky.y,z:sky.z+3,layer:"L+2"},
  {name:"surface tap",x:7,z:107,layer:"L0"},
  {name:"lower tap",x:-144,z:-90,layer:"L-1"},
  {name:"vault tap",x:-144,z:-198,layer:"L-2"},
  {name:"wrong floor",x:0,z:115,layer:"L-2"},
  {name:"outside world",x:9000,z:-9000,layer:"L0"}
 ]
 const results=[]
 for(const spot of spots){
  const pos=chooseLanding(phys,world,game.p,game.time,spot)
  if(pos){
   assert.equal(world.layer(pos),spot.layer)
   assert.equal(!!waters.sample(pos,game.time,.04),false)
   assert(phys.canStand(pos))
  }
  results.push({spot,position:pos?.toArray()??null,offset:pos?+Math.hypot(pos.x-spot.x,pos.z-spot.z).toFixed(3):null})
  console.log(spot.name,spot.layer,results.at(-1).offset)
  phys.stream(game.p)
 }
 assert(results.slice(-2).every(r=>!r.position))
 assert.deepEqual(game.p.toArray(),start.p)
 tick(4)
 const end=runState();console.log("final",JSON.stringify(end))
 assert(end.buffers.length===2&&end.buffers.every(Boolean))
 flush("probes.json",{scope:"read-only destinations on original live Rapier CPU host, no Android, no UI, no player relocation",start,end,checks,results})
}
await withHost(null,null,run,'tour')
