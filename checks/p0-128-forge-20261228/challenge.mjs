// The production scene is already loaded. Insert only two test intrusions.
// Do not mutate any of its original bodies or constitute a route grant.
import assert from 'node:assert/strict'
import {createHash}from'node:crypto'
const sum=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
export function deskCases({R,T,desk}){
 const {world:w,sections,read}=desk
 const empty=read(),cases=[],stat={sections:sections.length,decoy:0,falseFirst:0,obstacles:0,sensor:0,disabled:0}
 assert(!Object.values(empty).some(Boolean))
 const out=new T.Vector3(0,-900,0)
 const ball=()=>w.createCollider(R.ColliderDesc.ball(.001).setTranslation(...out.toArray()))
 const a=ball(),b=ball()
 const place=(c,p)=>c.setTranslation(p)
 const update=()=>w.updateSceneQueries()
 const pools=[a,b]
 for(const [i,section]of sections.entries()){
  const {zone,list,broad:q}=section
  assert(q&&list.length>=1&&list.length<=12)
  const contact=(obj,o)=>obj.intersectsShape(o.shape,o.p,o.rot)
  const p=list[list.length>>1].p
  // Search for a positive enclosing box with no actual tile overlap.
  const h=q.shape.halfExtents
  let decoy=null
  for(const side of [-1,1])for(const up of [-1,1])for(const end of [-1,1]){
   const at=new T.Vector3(side*(h.x-.0015),up*(h.y-.0015),end*(h.z-.0015)).applyQuaternion(q.rot).add(q.p)
   place(a,at)
   if(contact(a,q)&&!list.some(v=>contact(a,v)))decoy=at
  }
  assert(decoy)
  place(a,decoy);place(b,out);update()
  const clear=read()
  // The wide test by itself cannot turn the zone red. At a section
  // boundary the same decoy can sit inside a neighbouring section.
  const expected=sections.some(k=>k.zone===zone&&k.list.some(v=>contact(a,v)))
  assert.equal(clear[zone],expected)
  if(!expected)stat.decoy++
  const saved=[]
  for(const [outside,inside]of [[a,b],[b,a]]){
    place(outside,decoy);place(inside,p);update()
    assert(list.some(v=>contact(inside,v))&&!list.some(v=>contact(outside,v)))
    const first=w.intersectionWithShape(q.p,q.rot,q.shape,undefined,undefined,undefined,undefined,c=>pools.includes(c))
    assert(pools.includes(first))
    const blocked=read()
    assert(blocked[zone]);stat.obstacles++
    if(!expected&&first===outside)stat.falseFirst++
    saved.push([first===outside,blocked])
  }
  place(b,out);place(a,p)
  a.setSensor(true);update()
  const hidden=read()
  assert.deepEqual(hidden,empty);stat.sensor++
  a.setSensor(false);a.setEnabled(false);update()
  const gone=read()
  assert.deepEqual(gone,empty);stat.disabled++
  a.setEnabled(true);place(a,out);update()
  assert.deepEqual(read(),empty)
  cases.push([i,zone,clear,saved])
 }
 w.removeCollider(a,false);w.removeCollider(b,false);update()
 assert.deepEqual(read(),empty)
 assert(stat.falseFirst>0&&stat.decoy>0)
 return {stat,record:sum(cases),zones:[...new Set(sections.map(x=>x.zone))]}
}
export function nativeHeadCases({T,R,part,a,goal,w,steel}){
 const V=T.Vector3,hits=[],stats={probes:0,bent:0,missing:0,oversized:0,replaced:0,checked:0}
 const members=new Set(steel.map(r=>r.c)),index=goal==='west'?1:0
 const rays=[.20,2.5,4.75].flatMap(s=>[-1,1].map(side=>new R.Ray(part.at(index,s,.28,side),new V(0,-1,0))))
 const cast=r=>w.castRay(r,.113,true,undefined,undefined,undefined,undefined,c=>members.has(c))
 const check=()=>{
  w.propagateModifiedBodyPositionsToColliders();w.updateSceneQueries()
  const reference=rays.map(cast).map(h=>h?.timeOfImpact??null)
  const expected=reference.every(v=>v!==null&&Math.abs(v-.074)<.009)
  const current=a.observe()
  assert.equal(current.railProved,expected)
  assert.equal(current.locked,goal)
  hits.push([reference,expected]);stats.checked++
  return expected
 }
 assert(check())
 for(const ray of rays){
  stats.probes++
  const c=cast(ray).collider,b=c.parent(),r=b.rotation(),dims=c.halfExtents()
  c.setEnabled(false);if(!check())stats.missing++
  c.setEnabled(true);assert(check())
  const q=new T.Quaternion().copy(r).multiply(new T.Quaternion().setFromAxisAngle(new V(1,0,0),Math.PI/2))
  b.setRotation(q,true);if(!check())stats.bent++
  b.setRotation(r,true);assert(check())
  c.setShape(new R.Ball(.12));if(!check())stats.replaced++
  c.setShape(new R.Cuboid(dims.x,dims.y,dims.z));assert(check())
  const far=steel.find(row=>new V().copy(row.c.translation()).distanceTo(ray.origin)>3).c
  const prior=far.halfExtents()
  far.setHalfExtents({x:12,y:12,z:12});assert(!check());stats.oversized++
  far.setHalfExtents(prior);assert(check())
 }
 assert(stats.missing&&stats.bent&&stats.replaced)
 return {goal,stats,signature:sum(hits)}
}
