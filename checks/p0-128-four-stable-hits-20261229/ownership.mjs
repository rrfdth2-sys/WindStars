import assert from 'node:assert/strict'
import {lab,shellOverlap,activeContacts,ids,roles,hash,v,R,T,q,parts} from './host.mjs'
const down=v(0,-1,0)
function rayFor(c){
 const vs=c.vertices(),i=c.indices()
 const [a,b,d]=[0,1,2].map(j=>new T.Vector3().fromArray(vs,3*i[j]))
 const normal=b.clone().sub(a).cross(d.clone().sub(a)).normalize()
 const p=a.clone().add(b).add(d).multiplyScalar(1/3).add(c.translation()).addScaledVector(normal,.06)
 return new R.Ray(p,normal.negate())
}
function inspect(a,rays){
 const {book,phys}=a
 return rays.map(ray=>{
  const h=book.blocker(f=>{
   const c=phys.world.castRayAndGetNormal(ray,.12,true,undefined,undefined,undefined,undefined,f)
   return c?{collider:c.collider,time:c.timeOfImpact}:null
  },c=>c.isEnabled()&&!c.isSensor(),1)
  assert(h&&book.resolve(h.ticket),'valid obstacle ticket')
  const row=book.resolve(h.ticket).castRayAndGetNormal(ray,.12,true)
  assert.equal(row.timeOfImpact,h.distance)
  return {id:h.ticket.id,generation:h.ticket.generation,toi:h.distance,normal:[row.normal.x,row.normal.y,row.normal.z]}
 })
}
export function reload(){
 const a=lab(),{book,w,objects}=a
 const marks=[],mark=(key,hot=true)=>marks.push(a.mark(key,hot))
 const rays=ids.map(id=>rayFor(objects.get(id)))
 const old=ids.map(id=>objects.get(id)),tickets=old.map(c=>book.identify(c))
 assert(tickets.every((t,i)=>t.id===ids[i]&&t.generation===1&&book.resolve(t)===old[i]))
 const scans=[inspect(a,rays)]
 mark('initial')
 a.cold();mark('retired',false)
 for(let i=0;i<old.length;i++)assert(!old[i].isValid()&&!book.resolve(tickets[i])&&!book.identify(old[i])&&!book.inspectHandle(old[i].handle))
 const d=parts.find(x=>x.role==='carriage-deck')
 const mid=k=>d.positions.filter((_,i)=>i%3===k).reduce((u,n)=>u+n,0)/(d.positions.length/3)
 const origin=v(mid(0),29,mid(2))
 const id='fixture.late-blocker'
 const blocker=a.create(id,R.ColliderDesc.cuboid(.15,.1,.15).setTranslation(origin.x,28,origin.z))
 w.updateSceneQueries()
 const late=book.identify(blocker)
 const stale={legacyAlias:w.getCollider(old[0].handle)===blocker,rawValid:w.colliders.raw.contains(old[0].handle),
  checkedAlias:!!book.inspectHandle(old[0].handle),expiredToken:!!book.resolve(tickets[0]),oldObject:!!book.identify(old[0]),
  copiedToken:!!book.resolve({...late}),freshName:late.id}
 assert.deepEqual(stale,{legacyAlias:true,rawValid:false,checkedAlias:false,expiredToken:false,oldObject:false,copiedToken:false,freshName:id})
 mark('late-slot-reuse',false)
 const ray=new R.Ray(origin,down)
 const hit=a.phys.world.castRayAndGetNormal(ray,24,true)
 assert.equal(book.identify(hit.collider),late)
 assert(Math.abs(hit.timeOfImpact-.9)<1e-4)
 mark('late-hit')
 scans.push(inspect(a,rays))
 a.remove(id,blocker);w.updateSceneQueries()
 assert.equal(book.resolve(late),undefined)
 const bridge=a.phys.world.castRayAndGetNormal(ray,24,true)
 assert.equal(roles.get(book.identify(bridge.collider).id),'carriage-deck')
 mark('clear-deck')
 a.cold();mark('retire-again',false)
 scans.push(inspect(a,rays));mark('ray-reload')
 a.cold();mark('retire-direct',false)
 const t=a.owner.token(ids[0]),lease=a.owner.borrow(t)
 const newTicket=book.identify(lease.read())
 assert(newTicket.id===tickets[0].id&&newTicket.generation===4&&!book.resolve(tickets[0]))
 a.advance(95)
 assert(book.resolve(newTicket)===lease.read());mark('pinned')
 lease.release();assert.throws(()=>lease.read())
 scans.push(inspect(a,rays))
 for(let i=0;i<ids.length;i++){
  const obj=objects.get(ids[i]),ticket=book.identify(obj)
  assert.equal(ticket.id,ids[i]);assert.equal(ticket.generation,4)
  assert(!book.resolve(tickets[i])&&!book.inspectHandle(old[i].handle))
  assert.equal(book.resolve(ticket),obj)
 }
 const rows=scans[0].map((r,i)=>{
  const line=scans.map(s=>s[i])
  assert(line.every(x=>x.id===r.id&&x.toi===r.toi&&x.normal.every((v,j)=>v===r.normal[j])))
  return [i,hash(r.id).slice(0,16),r.toi,...r.normal,...line.map(x=>x.generation)]
 })
 const stats=a.stats
 assert.deepEqual(stats.aborts,[])
 const csv=['probe,idDigest16,toi,nx,ny,nz,initial,late,reentry,direct',...rows.map(line=>line.join(','))].join('\n')+'\n'
 a.close()
 return {marks,stale,stats,oldInvalid:old.length,generation:newTicket.generation,lateToi:hit.timeOfImpact,deckToi:bridge.timeOfImpact,csv}
}
export function vetoes(){
 const out=[]
 for(const kind of ['unsupported-query','unknown-body','unknown-range','stale-name','anonymous-obstacle','anonymous-floor','protected-obstacle','overflow','edited-member']){
  const a=lab(),{w,book,phys}=a,center=v(-18,5,1),shape=new R.Cuboid(1.70,1.025,1.145)
  a.place(v(1,2,1))
  const known=a.book.identify(a.capsule)
  if(kind==='edited-member')a.objects.get(ids.at(-1)).setFriction(.25)
  a.advance(91)
  const before=a.mark('before',kind==='edited-member')
  let decision=null
  if(kind==='unknown-body'){w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());a.advance(1)}
  if(kind==='unknown-range')a.advance(1,{known:true,requests:[{min:[NaN,1,1],max:[1,1,1]}],occupied:[],reserved:[]})
  if(kind==='unsupported-query')a.owner.call('projectPoint',center,true)
  if(kind==='stale-name'){
   const c=w.createCollider(R.ColliderDesc.ball(.5).setTranslation(-18,5,1));w.updateSceneQueries()
   assert.equal(book.attach('fixture.player',c),undefined)
  }
  if(kind==='anonymous-floor'){
   w.createCollider(R.ColliderDesc.cuboid(.3,.2,.5).setTranslation(-18,4.5,1));w.updateSceneQueries()
   const normal=v(0,0,0)
   const h=phys.swordFloor(center,.34,normal)
   assert(Math.abs(h-4.7)<1e-5&&normal.y>.77)
   decision='native-floor-restored'
  }
  if(['overflow','anonymous-obstacle','protected-obstacle'].includes(kind)){
   const list=[]
   for(let i=0;i<(kind==='overflow'?9:1);i++){
    const c=w.createCollider(R.ColliderDesc.cuboid(.1,.3,.25).setTranslation(-18,5,1))
    if(kind!=='anonymous-obstacle')a.bind('fault.'+i,c,kind==='protected-obstacle'?'protected':'ordinary')
    list.push(c)
   }
   w.updateSceneQueries()
   const c=shellOverlap(phys.world,center,q,shape,c=>!c.isSensor()&&c.isEnabled())
   assert(list.includes(c))
   decision='blocked'
  }
  assert(!activeContacts(phys.world)&&!book.resolve(known))
  const after=a.mark('after')
  assert(after.stop)
  a.advance(94)
  const held=a.mark('sticky')
  assert.equal(held.stop,after.stop)
  out.push({kind,decision,before:before.indexed,after:after.indexed,held:held.indexed,stop:after.stop,oldRejected:!book.resolve(known)})
  a.close()
 }
 return out
}
