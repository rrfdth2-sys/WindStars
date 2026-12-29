import assert from 'node:assert/strict'
import {T,R,v,asVec,frame,localLane,bay,base,createRailCart,SwordAssist,hash} from './host.mjs'
const down=v(0,-1,0),up=v(0,1,0)
const initialFoot=(a,s,x=0)=>{
 const f=frame(s),p=f.p.clone().addScaledVector(f.right,x);p.y+=.45
 const h=a.w.castRayAndGetNormal(new R.Ray(p,down),.6,true,undefined,undefined,a.phys.capsule)
 assert(h&&h.normal.y>.9&&a.ids.get(h.collider.handle)?.includes('.floor.'),JSON.stringify([s,x,h&&a.ids.get(h.collider.handle)]))
 p.y+=.015-h.timeOfImpact;a.place(p);return p
}
export function walk(a,offset=8.55){
 const p=initialFoot(a,offset),first=p.clone(),assist=new SwordAssist()
 const report={n:0,ground:0,support:0,wall:0,maxGap:0,distance:0}
 const deck=new Set(),trace=[]
 function step(i,wait=false){
  const f=frame(offset+Math.max(i,0)*.05),velocity=f.f.clone().multiplyScalar(wait?0:3);velocity.y=-2
  a.phys.move(p,velocity,report.n/60)
  const hit=a.w.castRayAndGetNormal(new R.Ray(p.clone().addScaledVector(up,.37),down),.6,true,undefined,undefined,a.phys.capsule)
  const name=hit&&a.ids.get(hit.collider.handle)
  assert(hit&&hit.normal.y>.90&&name?.includes('.floor.'),'ground '+[i,offset,name])
  deck.add(name);const gap=hit.timeOfImpact-.37
  report.maxGap=Math.max(report.maxGap,Math.abs(gap));report.ground+=+a.phys.grounded
  report.support+=+assist.supported(a.phys,p);report.wall+=+a.phys.wall;report.n++
  assert(Math.abs(gap)<.05&&a.phys.grounded&&!a.phys.wall,'walking '+[i,gap,a.phys.grounded])
  trace.push([i,...p.toArray(),name,hit.timeOfImpact,a.phys.grounded])
  return p
 }
 return {step,finish(){
  report.distance=p.distanceTo(first)
  assert(report.distance>3.04&&report.n===report.ground&&report.n===report.support&&!report.wall&&deck.size>=5)
  return {...report,panels:deck.size,trace:hash(JSON.stringify(trace))}
 }}
}
export function walls(a){
 const out=[]
 for(const sign of [-1,1]){
  const f=frame(10.44),axis=f.right.clone().multiplyScalar(sign)
  const p=initialFoot(a,10.44,sign*.936)
  const side=sign<0?'left':'right'
  let contact=0,ground=0,blocked=0,peak=0,seen=0
  for(let i=0;i<18;i++){
   const vel=axis.clone().multiplyScalar(i<13?3:-2.4);vel.y=-2
   a.phys.move(p,vel,i/60)
   const x=p.clone().sub(f.p).dot(axis)
   peak=Math.max(peak,x);ground+=+a.phys.grounded;blocked+=+a.phys.wall
   for(let j=0;j<a.phys.controller.numComputedCollisions();j++){
    const c=a.phys.controller.computedCollision(j).collider
    const id=c&&a.ids.get(c.handle)
    if(id?.includes('.'+side+'.')){contact++;seen+=+id.startsWith('m02.bore128.')}
   }
   assert(x<1.155&&x>.80&&a.phys.grounded,'wall '+[sign,i,x,p.y,a.phys.grounded])
  }
  const end=p.clone().sub(f.p).dot(axis)
  assert(blocked>2&&contact>2&&peak>1.06&&peak-end>.14)
  assert.equal(seen,a.on?contact:0)
  out.push({side,n:18,ground,blocked,contact,seen,peak,end})
 }
 return out
}
export function platform(a){
 const {api,game,phys,w}=a
 api.syncShell(frame(bay.sM),bay.sM)
 const foot=api.stationFoot(bay);assert(foot)
 game.p.copy(foot);a.place(foot)
 const seat=api.seat(),delta=foot.distanceTo(seat)
 const check=()=>[!!api.stationFoot(bay),!!api.onPlatform(bay),api.transferClear(foot,seat,bay),api.transferClear(seat,foot,bay)]
 const states=[check()]
 const mid=foot.clone().lerp(seat,.5).addScaledVector(up,1.097)
 const post=phys.box(mid.x,mid.y,mid.z,.15,.9,.14)
 w.updateSceneQueries();states.push(check())
 post.setTranslation(foot.clone().addScaledVector(up,.85));w.updateSceneQueries();states.push(check())
 w.removeCollider(post,false);w.updateSceneQueries();states.push(check())
 assert.deepEqual(states,[[true,true,true,true],[true,true,false,false],[false,false,false,false],[true,true,true,true]])
 const portal=[]
 const f=frame(bay.sM)
 for(const dx of [-.32,0,.32])for(const h of [.6,1.1,1.72]){
  const from=foot.clone().addScaledVector(f.f,dx).addScaledVector(up,h)
  const target=f.p.clone().addScaledVector(f.f,dx);target.y=from.y
  const dir=target.sub(from),size=dir.length()
  const ray=w.castRay(new R.Ray(from,dir.clone().normalize()),size,true,undefined,undefined,undefined,undefined,api.solid)
  const hit=w.castShape(from,new T.Quaternion(),dir,new R.Ball(.09),.01,1,true,undefined,undefined,undefined,undefined,api.solid)
  assert(!ray&&!hit,'portal '+[dx,h,hit&&a.ids.get(hit.collider.handle),ray&&a.ids.get(ray.collider.handle)])
  portal.push([dx,h,size])
 }
 return {states,aperture:portal.length,transferM:delta}
}
export function wheels(a,s){
 let maxError=0
 for(const m of [s-.78,s+.78])for(const side of [-.53,.53]){
  const f=frame(m),p=f.p.clone().addScaledVector(f.right,side).addScaledVector(up,.38)
  const h=a.w.castRayAndGetNormal(new R.Ray(p,down),.29,true,undefined,undefined,undefined,undefined,c=>a.heads.has(c))
  assert(h&&h.normal.y>=.92&&Math.abs(h.timeOfImpact-.174)<=.024,'wheel '+[s,m,side,h?.timeOfImpact])
  maxError=Math.max(maxError,Math.abs(h.timeOfImpact-.174))
 }
 return maxError
}
export function ride(a,start=8.7){
 const {w,phys,api}=a,report={steps:0,probes:0,wheels:0,maxError:0,braking:0,maxSpeed:0}
 const lane=localLane,line={routes:{main:lane,siding:lane},homeM:start,switchM:lane.lengthM}
 let obstruction=null,rejected=0
 const seat=s=>{const f=frame(s);return v(-.18,.999,0).applyQuaternion(f.q).add(f.p)}
 const body=start=>{api.syncShell(frame(start),start);return seat(start)}
 a.place(body(start))
 const car=createRailCart(line,(x,y)=>{
  report.probes++
  const h=api.query(x,y,false,true)
  if(h.c){assert.equal(h.c,obstruction,'unexpected obstruction '+a.ids.get(h.c.handle));rejected++}
  return {freeM:h.freeM,blockerId:h.c?'m02.visible.obstruction':null}
 },{fixedLane:'main',startM:start})
 assert(car.input('power'))
 const trace=[]
 const step=i=>{
  car.step(1/60)
  const q=car.view();assert(q.reason!=='QUERY_FAULT')
  report.maxError=Math.max(report.maxError,wheels(a,q.s));report.wheels+=4;report.steps++
  report.maxSpeed=Math.max(report.maxSpeed,q.v)
  const p=body(q.s)
  phys.tickSeatedRail(p,i/60)
  assert(asVec(phys.capsule.translation()).distanceTo(p.clone().addScaledVector(up,.86))<.0001)
  trace.push([q.s,q.v,q.reason,q.blockedBy,q.arm])
  if(obstruction){
   assert(q.s+1.70+.022<14.20-.1,'passed blocker')
   if(q.v<trace.at(-2)[1])report.braking++
  }
  return q
 }
 return {step,late(){
  assert(car.view().v>.5)
  const f=frame(14.20),c=f.p.clone().addScaledVector(f.u,1.37)
  obstruction=phys.box(c.x,c.y,c.z,.20,1.8,1.2)
  obstruction.setRotation(f.q);w.updateSceneQueries()
 },finish(){
  const q=car.view()
  assert(q.travelM>1.15&&report.maxSpeed>1.1)
  if(obstruction)assert(rejected&&report.braking&&q.v===0&&q.reason==='OBSTACLE'&&q.arm==='brake'&&q.blockedBy)
  else assert(q.v>1&&!rejected)
  return {...report,travelM:q.travelM,finalSpeed:q.v,arm:q.arm,reason:q.reason,rejected,trace:hash(JSON.stringify(trace))}
 }}
}
export function brake(a){
 const r=ride(a)
 for(let i=0;i<310;i++){
  if(i===48)r.late()
  const q=r.step(i)
  if(q.reason==='OBSTACLE'&&!q.v)break
 }
 return r.finish()
}
export function clear(a){
 let count=0,stops=0
 for(const wide of [true,false])for(const d of [-1,1]){
  for(let k=0;k<61;k++){
   const x=2.35+(localLane.lengthM-4.70)*(d===1?k:60-k)/60
   const y=x+d*.06,h=a.api.query(x,y,false,wide)
   assert(!h.c,'interior '+[wide,x,a.ids.get(h.c?.handle)])
   wheels(a,x);count++
  }
  const h=a.api.query(d===1?localLane.lengthM-2.6:2.6,d===1?localLane.lengthM-.4:.4,false,wide)
  assert.equal(a.ids.get(h.c?.handle),base+'sealed.'+(d===1?1:0));assert(h.freeM>0&&h.freeM<1)
  stops++
 }
 return {count,stops}
}
