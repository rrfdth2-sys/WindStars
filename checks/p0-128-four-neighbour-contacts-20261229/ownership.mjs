import assert from 'node:assert/strict'
import {lab,shellOverlap,activeContacts,ids,roles,hash,v,R,T,q,parts} from './host.mjs'
const down=v(0,-1,0)
export function rayFor(c){
 const vs=c.vertices(),i=c.indices()
 const [a,b,d]=[0,1,2].map(j=>new T.Vector3().fromArray(vs,3*i[j]))
 const normal=b.clone().sub(a).cross(d.clone().sub(a)).normalize()
 const p=a.clone().add(b).add(d).multiplyScalar(1/3).add(c.translation()).addScaledVector(normal,.06)
 return new R.Ray(p,normal.negate())
}
export function inspect(a,rays){
 const {book,phys}=a
 return rays.map(ray=>{
  const h=book.blocker(f=>{
   const c=phys.world.castRayAndGetNormal(ray,.12,true,undefined,undefined,undefined,undefined,f)
   return c?{collider:c.collider,time:c.timeOfImpact}:null
  },c=>c.isEnabled()&&!c.isSensor(),1,{ray,limit:.12})
  assert(h&&book.resolve(h.ticket),'valid obstacle ticket')
  const row=book.resolve(h.ticket).castRayAndGetNormal(ray,.12,true)
  assert.equal(row.timeOfImpact,h.distance)
  return {id:h.ticket.id,generation:h.ticket.generation,toi:h.distance,normal:[row.normal.x,row.normal.y,row.normal.z]}
 })
}

import {readFileSync} from 'node:fs'
export function reload(){
 const a=lab(),{book,objects}=a
 const archive=readFileSync(new URL('../p0-128-four-stable-hits-20261229/physical.csv',import.meta.url),'utf8')
 const refs=archive.trim().split('\n').slice(1).map(l=>l.split(','))
 assert.equal(ids.length,200);assert.equal(refs.length,200)
 const old=ids.map(id=>objects.get(id)),rays=old.map(rayFor),tickets=old.map(c=>book.identify(c))
 a.seal()
 const scans=[inspect(a,rays)],marks=[a.mark('initial')]
 a.cold();marks.push(a.mark('retired',false))
 for(let i=0;i<old.length;i++)assert(!old[i].isValid()&&!book.resolve(tickets[i])&&!book.identify(old[i])&&!book.inspectHandle(old[i].handle))
 scans.push(inspect(a,rays));marks.push(a.mark('ray-reload'))
 a.cold();marks.push(a.mark('retire-again',false))
 const t=a.owner.token(ids[0]),lease=a.owner.borrow(t)
 const ticket=book.identify(lease.read())
 assert(ticket.id===tickets[0].id&&ticket.generation===3&&!book.resolve(tickets[0]))
 a.advance(95);marks.push(a.mark('pinned'))
 assert.equal(book.resolve(ticket),lease.read())
 lease.release();assert.throws(()=>lease.read())
 scans.push(inspect(a,rays))
 for(let i=0;i<ids.length;i++){
  const c=objects.get(ids[i]),now=book.identify(c)
  assert.equal(now.id,ids[i]);assert.equal(now.generation,3)
  assert(!book.resolve(tickets[i])&&!book.inspectHandle(old[i].handle))
  assert.equal(book.resolve(now),c)
 }
 const lines=scans[0].map((r,i)=>{
  const row=scans.map(s=>s[i])
  const prefix=[i,hash(r.id).slice(0,16),r.toi,...r.normal].join(',')
  assert.equal(prefix,refs[i].slice(0,6).join(','))
  assert(row.every(x=>x.id===r.id&&x.toi===r.toi&&x.normal.every((v,j)=>v===r.normal[j])))
  const gens=row.map(x=>x.generation)
  assert.deepEqual(gens,ids.includes(r.id)?[1,2,3]:[1,1,1])
  return [prefix,...gens].join(',')
 })
 assert(!a.stats.guard);assert.deepEqual(a.stats.aborts,[])
 assert.equal(a.stats.native.castRayAndGetNormal,600)
 const csv=['probe,idDigest16,toi,nx,ny,nz,initial,ray,direct',...lines].join('\n')+'\n'
 const report={csv,marks,events:a.owner.events,stats:a.stats,invalidated:old.length,archive:hash(archive)}
 a.close()
 return report
}
