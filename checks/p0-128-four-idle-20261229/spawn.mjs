import {createHash} from 'node:crypto'

import {writeFileSync as write} from 'node:fs'
const cpu=()=>{const {user,system}=process.threadCpuUsage();return user+system}
async function idle({mod,land,game,handle:rail,membership,phys,canvas,scene,world,book,school,zone,landmarks}){
 const {clamp,cos,sin,PI,hypot,sites,trail,ground}=land
 const {V,mesh,group,gold,glow}=await mod('art')
 const {step}=await mod('physics'),{legacyView,record}=await mod('core/save')
 const {StandardPad,followHeading}=await mod('controls')
 const {pilgrimage}=await mod('exploration/pilgrimage')
 const {open,found}=legacyView(book.data),p=game.p,route=pilgrimage(world,book.data,p)
 const unexpected=()=>assert.fail('unexpected input, collection or save')
 const quality=2,gateId='windstars.base.moon.open',save=unexpected,chime=unexpected,toast=unexpected
 const lens=false,keys=new Set(),pad=new StandardPad(unexpected,unexpected)
 let yaw=0,pitch=.115,heading=0,directed=false,stickX=0,stickY=0,up=false,down=false,saveAge=0
 // ORIGINAL_POINTS
 // ORIGINAL_FIXED
 const w=phys.world, guard=()=>canvas.__p0SealedRead(),regions=()=>canvas.__p0SolverRead()
 assert(step===1/60&&p.x===0&&p.z===115&&!book.data.position)
 assert.equal(hooks.trains.length,3);assert.equal(hooks.shafts.length,2)
 assert.equal(hooks.yard.length,1);assert.equal(hooks.through.length,2)
 const stats=()=>({vehicles:hooks.cars.slice(),status:hooks.trains.map(s=>[s.busy(),s.calling()]),maps:hooks.maps.slice(),yard:hooks.yard[0](),lifts:hooks.shafts.map(f=>f()),through:hooks.through.map(f=>f()),
   moving:phys.carriers.filter(c=>c.moving).length,asleep:phys.props.filter(t=>t.body.isSleeping()).length,
   props:phys.props.length,ground:phys.grounded,p:p.toArray(),awake:phys.props.filter(t=>!t.body.isSleeping()&&p.distanceTo(t.body.translation())>27).length})
 for(const [o,key,tag] of [[rail,'tick','rail'],[rail,'draw','draw'],[rail,'updateUI','ui'],[game,'tick','game'],[world,'tick','world'],[school,'tick','school'],[phys.controller,'computeColliderMovement','controller']])wrap(o,key,tag)
 const ticks=[],frames=[],states=[],marks=[]
 function snapshot(n){
  const h=guard(),g=canvas.__p0Guard53(),r=regions()
  let enabled=0,survived=0
  for(const c of membership)if(c.isValid()){survived++;enabled+=Number(c.isEnabled())}
  assert.deepEqual(guard(),h)
  return {n,total:w.colliders.len(),unseen:w.colliders.len()-survived,enabled,bodies:w.bodies.len(),vehicles:g.vehicles,lifts:g.lifts,
   protected:h.buffers,active:h.active,owned:g.owned,masked:r.masked,changes:h.changes,scans:h.scans,restored:r.restored,
   covered:g.covered,plans:g.plans,controllers:h.controllers,queries:h.queries,builds:h.fullIndexes,solves,steps:h.steps}
 }
 function sample(name,fn,n){
  const h=guard(),q=queryCount,b=builds,s=solves
  row={}
  const c=cpu(),t=clock()
  span(name,fn)
  const ms=clock()-t,thread=cpu()-c,result=row
  row=null
  const end=guard()
  assert(!end.fallback&&end.buffers.every(Boolean)&&end.buffers.length===2&&!canvas.__p0Guard53().fallbacks)
  assert.equal(stack.length,0);assert.equal(queryCount-q,end.queries-h.queries)
  assert.equal(builds-b,end.fullIndexes-h.fullIndexes);assert.equal(solves-s,+(name==='fixed'))
  return {n,ms,thread,stages:result,masked:regions().masked,total:w.colliders.len(),forge:end.active}
 }
 marks.push(snapshot(0))
 const start=clock()
 for(let i=1;i<=120;i++){
  hooks.cars.length=hooks.maps.length=hooks.berths.length=0
  ticks.push(sample('fixed',()=>simulate(step),i))
  if(i%6===0){
   // Frame-side checks are disjoint from main.ts simulate. No renderer or camera.
   frames.push(sample('presentation',()=>{phys.draw(0);rail.restoreHero();rail.draw(0);rail.updateUI();zone.tick(i*step,6*step)},i))
  }
  const q=guard()
  states.push(stats())
  assert.deepEqual(guard(),q)
  if(i===48||i===120)marks.push(snapshot(i))
 }
 const elapsed=clock()-start
 console.log('last',JSON.stringify(states.at(-1)))
 console.log('marks',JSON.stringify(marks.at(-1)))
 console.log('tags',JSON.stringify(calls.map(e=>e[2])))
 write(join(process.argv[2],'source.json'),JSON.stringify({calls,states,marks,ticks,frames,elapsed,peakMiB:process.resourceUsage().maxRSS/1024,carriers:phys.carriers.length}),{flag:'wx'})
}
await withHost(null,null,idle,'tour')
