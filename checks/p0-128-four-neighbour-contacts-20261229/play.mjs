import assert from 'node:assert/strict'
import {lab,R,T,roles,v,q,parts,calls,stockCalls,createRailCart,makeS43ScopedRoute,checkGate,hash} from './host.mjs'
const pose={q},shape=new R.Cuboid(1.70,1.025,1.145)
const box=(x,y,z)=>R.ColliderDesc.cuboid(.05,.50,.30).setTranslation(x,y,z)
const line={id:'test',lengthM:60,berthM:50,at:x=>({edgeId:'scoped',position:[x,5,0],tangent:[1,0,0],bankRad:0})}
export function physical(a,rev){
 const {w,phys}=a
 const vehicle=a.create('vehicle',box(0,-30,0),undefined,'protected')
 const floor=a.create('berth',R.ColliderDesc.cuboid(2,.5,2).setTranslation(0,1.5,40),undefined,'protected')
 const station={id:'test-berth',center:[0,2,40]},floors=new Map([[station.id,new Set([floor.handle])]])
 const game={p:v(0,2.015,40)}
 const args=[phys.world,phys,vehicle,game,floors],stock=stockCalls(...args),live=calls(...args)
 const named=new Map()
 const put=(id,desc)=>{
  const c=a.create(id,desc)
  named.set(c,id)
  return c
 }
 for(const id of (rev?['b','a']:['a','b'])){
  const sign=id==='a'?1:-1
  put('tie.'+id,box(1.90,5,0))
  put('near.'+id,box(1.90+sign*.0002,5,8))
  put('side.'+id,box(1.90,5,16+sign*.62))
  put('brake.'+id,box(3.22,5,24))
 }
 put('non-solid',box(1.80,5,0).setSensor(true))
 w.updateSceneQueries()
 return {stock,live,named,station,game,floor,vehicle}
}
export function shapeTests(a,b,rev,stage){
 const {stock,live,named}=b
 a.place(v(-30,4,0))
 const rows=[]
 for(const [z,key]of [[0,'tie'],[8,'near'],[16,'side']])for(const empty of [false,true]){
  const start=v(0,5,z),end=v(.25,5,z)
  const only=[...named].filter(([,name])=>name.startsWith(key+'.')).map(([c,id])=>{
   const h=a.w.castShape(start,q,end.clone().sub(start),shape,.022,1,true,undefined,undefined,undefined,undefined,k=>c===k)
   assert(h)
   return {id,t:h.time_of_impact}
  }).sort((x,y)=>x.t-y.t||(x.id<y.id?-1:1))
  const reference=stock.probe(start,pose,end,shape,empty),previous=stock.obstacleAt(end,pose,shape,empty)
  const cast=live.probe(start,pose,end,shape,empty),contact=live.obstacleAt(end,pose,shape,empty)
  const selected=a.book.identify(cast.collider),overlap=a.book.identify(contact)
  assert(selected&&overlap,JSON.stringify({key,stage,empty,stats:a.stats}))
  assert.equal(selected.id,only[0].id)
  assert.equal(cast.time_of_impact,only[0].t)
  assert(cast.time_of_impact<=reference.time_of_impact)
  assert.equal(overlap.id,key+'.a')
  assert.equal(a.book.resolve(selected),cast.collider)
  rows.push({rev,stage,key,empty,individual:only,oldCast:named.get(reference.collider),oldOverlap:named.get(previous),
   selected:selected.id,overlap:overlap.id,travel:cast.time_of_impact*.25})
 }
 return rows
}
function recall(a,b){
 const {live}=b
 a.place(v(1.9,4.14,32))
 const from=v(0,5,32),to=v(.25,5,32)
 const emptyStop=live.probe(from,pose,to,shape,true),ridden=live.probe(from,pose,to,shape,false)
 assert(emptyStop?.collider===a.capsule&&!ridden)
 assert.deepEqual(a.stats.aborts,['uncertain-obstacle'])
 return {emptyStopsForPlayer:!!emptyStop,passengerExcluded:!ridden,restore:a.owner.snapshot().stop}
}
export function brake(a,b,stock=false){
 const picked=new Set(),api=stock?b.stock:b.live
 const probe=(s,t)=>{
  const length=Math.abs(t-s),steps=Math.max(1,Math.ceil(length/.26))
  for(let i=0;i<steps;i++){
   const p=v(s+(t-s)*i/steps,5,24),end=v(s+(t-s)*(i+1)/steps,5,24)
   const hit=api.probe(p,pose,end,shape,false)
   const c=hit?.collider??api.obstacleAt(end,pose,shape,false)
   if(c){
    picked.add(b.named.get(c))
    return {freeM:length*(i+(hit?hit.time_of_impact:0))/steps,blockerId:'m02.visible.obstruction'}
   }
  }
  return {freeM:length,blockerId:null}
 }
 const car=createRailCart({routes:{main:line,siding:line},homeM:0,switchM:30},probe,{fixedLane:'main'})
 assert(car.input('power'))
 const trace=[]
 for(let i=0;i<220;i++){
  car.step(1/60)
  const r=car.view()
  assert(r.s+1.7+.022<3.17)
  trace.push([r.s,r.v,r.arm,r.reason,r.blockedBy])
  if(r.v===0&&r.reason==='OBSTACLE'&&r.s>0)break
 }
 const end=car.view()
 assert.equal(end.v,0,JSON.stringify(end))
 assert.equal(end.reason,'OBSTACLE')
 assert(end.travelM>0&&end.blockedBy&&end.arm==='brake',JSON.stringify(end))
 return {n:trace.length,travel:end.travelM,lastSpeed:end.v,brake:end.arm,why:end.reason,
  ids:[...picked],traceDigest:hash(JSON.stringify(trace))}
}
export function berth(a,b){
 const {live,game,station}=b
 a.place(game.p)
 const from=game.p.clone(),to=from.clone().add(v(1.4,0,0))
 const status=()=>[!!live.stationFoot(station),!!live.onPlatform(station),live.transferClear(from,to,station),live.transferClear(to,from,station)]
 const all=[status()]
 const post=a.create('transfer.blocker',R.ColliderDesc.cuboid(.1,.55,.14).setTranslation(.75,2.7,40))
 a.w.updateSceneQueries()
 all.push(status())
 post.setTranslation(v(0,2.7,40));a.w.updateSceneQueries()
 all.push(status())
 a.remove('transfer.blocker',post);a.w.updateSceneQueries()
 all.push(status())
 assert.deepEqual(all,[[true,true,true,true],[true,true,false,false],[false,false,false,false],[true,true,true,true]])
 return all
}
export function locks(a,b){
 const {live}=b
 const open=(x,y)=>({freeM:Math.abs(y-x),blockerId:null})
 const obs={tick:1,vehicleId:'local',cartM:8,speedMps:0,brakeHeld:true,occupied:false,seated:'main',locked:'main',moving:false,railProved:true}
 const branch={...line,at:s=>line.at(s+10)}
 const turnout=makeS43ScopedRoute({vehicleId:'local',stock:line,west:branch,joinM:10,carrierEndM:5,testEndM:30,
  observer:()=>({...obs}),nativeThrow:()=>true,stockProbe:open,westProbe:open})
 const read=()=>turnout.safeProbe(8,9,'main').blockerId
 const states=[read()]
 const post=a.create('test.occupant',box(0,5,52))
 a.w.updateSceneQueries()
 obs.tick++
 obs.occupied=live.obstacleAt(v(0,5,52),pose,shape,true)===post
 assert(obs.occupied&&!turnout.command('west'));states.push(read())
 a.remove('test.occupant',post);a.w.updateSceneQueries()
 obs.tick++;obs.occupied=false;obs.locked=null;states.push(read())
 obs.tick++;obs.locked='main';obs.railProved=false;states.push(read())
 obs.tick++;obs.railProved=true;obs.moving=true;states.push(read())
 obs.tick++;obs.moving=false;states.push(read())
 obs.occupied=true;states.push(read())
 assert.deepEqual(states,[null,'s43.unowned-occupancy','s43.native-pin-or-support','s43.native-pin-or-support','s43.native-pin-or-support',null,'s43.native-observation-invalid'])
 const gate={berthLock:[true,true],aligned:[true,true],gateOpen:[true,true]},d={side:'low',phase:'dock',traction:{landing:'low'}},ports=[true,true]
 const shaft=checkGate({installed:()=>ports,dry:()=>true,query:open},{live:()=>true,fixed:[]},{seam:10,out:12},{view:()=>d,fixtures:()=>gate})
 const test=(x=9,y=9.5)=>shaft(x,y,'main').blockerId,limits=[test()]
 for(const key of ['berthLock','aligned','gateOpen']){
  gate[key][0]=false;limits.push(test());gate[key][0]=true
 }
 d.phase='move';limits.push(test());d.phase='dock';ports[0]=false;limits.push(test());ports[0]=true
 limits.push(test(9,11),test(11,12),test())
 assert.deepEqual(limits,[null,...Array(7).fill('m02.shaft.landing-not-locked'),null])
 return {states,limits}
}

export function vehicles(){
 const rows=[],cases=[]
 for(const rev of [false,true]){
  const a=lab(),b=physical(a,rev)
  a.seal()
  const marks=[];let stockReads=0
  for(const stage of ['hot','cold','back']){
   if(stage==='cold')a.cold()
   if(stage==='back')a.restore()
   const ref=b.stock,stock={}
   for(const name of ['probe','obstacleAt'])stock[name]=(...args)=>{stockReads++;return ref[name](...args)}
   rows.push(...shapeTests(a,{...b,stock},rev,stage))
   marks.push(a.mark(stage,stage!=='cold'))
  }
  const result=brake(a,b)
  assert.equal(result.traceDigest,'a380403e942e0db8d18e65e8e4a26e93df0004df1cf82725328fd1652bfa7fef')
  assert.deepEqual(result.ids,['brake.a'])
  assert(!a.stats.guard);assert.deepEqual(a.stats.aborts,[])
  const steady=structuredClone(a.stats)
  assert.equal(stockReads,36)
  assert.equal(steady.native.castShape+steady.native.intersectionWithShape-stockReads,steady.local.shells)
  a.cold()
  const faults=rev?{berth:berth(a,b),locks:locks(a,b)}:{recall:recall(a,b)}
  assert(a.stats.guard)
  a.advance(92);marks.push(a.mark('fail-resident'))
  cases.push({rev,marks,stockReads,result,steady,faults,after:a.stats})
  a.close()
 }
 return {rows,cases}
}
