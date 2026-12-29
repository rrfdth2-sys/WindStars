import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {T,R,v,asVec,frame,localLane,site,base,section,parts,rows,names,prepare,local,mountUnifiedReturnClosed,
 readBore128,bytes,pack,now,mem,cpu,hash} from './host.mjs'
const sourceParts=new Map(parts.map(p=>[p.id,p]))
const material=c=>['collisionGroups','solverGroups','friction','frictionCombineRule','density','restitution','restitutionCombineRule','activeEvents','activeHooks','activeCollisionTypes','contactSkin'].map(k=>c[k]())
function roster(w){
 const found=new Set()
 w.queryPipeline.collidersWithAabbIntersectingAabb(v(0,0,0),v(2048,2048,2048),h=>{
  assert(w.colliders.raw.contains(h)&&w.getCollider(h).isValid()&&!found.has(h));found.add(h);return true
 })
 assert.equal(found.size,w.colliders.raw.len());assert.equal(found.size,w.colliders.len())
 return found.size
}
function presentation(scene){
 const h=createHash('sha256')
 let meshes=0,triangles=0
 scene.traverse(o=>{
  if(!o.isMesh)return
  meshes++;triangles+=o.geometry.index.count/3
  h.update(JSON.stringify([o.name,o.parent.name,o.position,o.quaternion,o.scale,o.castShadow,o.receiveShadow,o.visible,o.material.color.getHex(),o.material.type,o.material.side,o.material.transparent,o.material.opacity]))
  for(const a of [o.geometry.attributes.position,o.geometry.attributes.normal,o.geometry.index])h.update(a.array)
 })
 return {meshes,triangles,digest:h.digest('hex')}
}
function colliderDigest(c){
 const h=createHash('sha256')
 h.update(JSON.stringify([c.translation(),c.rotation(),c.shapeType(),c.isEnabled(),c.isSensor(),material(c)]))
 h.update(c.vertices());h.update(c.indices());return h.digest('hex')
}
function records(map){
 return hash(JSON.stringify([...map].map(([id,c])=>[id,colliderDigest(c)]).sort(([a],[b])=>a.localeCompare(b))))
}
function oriented(x){
 return [0,1,2].map(i=>JSON.stringify([...x.slice(i),...x.slice(0,i)])).sort()[0]
}
function vertex(p,k){return p.positions.slice(k*3,k*3+3).map(Math.fround)}
function outside(row){
 const result=[]
 for(const [index,id]of row.parts.entries()){
  const part=sourceParts.get(id)
  assert(part.role===row.role&&part.color===0x686157)
  for(let k=0;k<36;k+=3){
   if(k<6&&index>0)continue
   if(k>=6&&k<12&&index<row.parts.length-1)continue
   result.push(oriented(part.indices.slice(k,k+3).map(j=>vertex(part,j))))
  }
 }
 return result.sort()
}
function faces(c){
 const p=asVec(c.translation()).toArray(),raw=c.vertices(),it=c.indices()
 const result=[]
 for(let i=0;i<it.length;i+=3)result.push(oriented([it[i],it[i+1],it[i+2]].map(j=>p.map((x,k)=>Math.fround(x+raw[3*j+k])))))
 return result.sort()
}
export function localProof(a){
 const unchanged=[...a.objects].filter(([id])=>!names.has(id)&&!id.startsWith('m02.bore128.'))
 const kept=records(unchanged)
 assert.equal(unchanged.length,405)
 const models=presentation(a.scene)
 assert.equal(models.meshes,460);assert.equal(models.triangles,5520)
 const shape=material(unchanged[0][1])
 let bytes=0,triangles=0,changedBytes=0
 for(const [id,c]of a.objects){
  assert(c.shapeType()===R.ShapeType.TriMesh&&!c.parent()&&!c.isSensor()&&c.isEnabled()&&c.isValid())
  assert.deepEqual(material(c),shape)
  const n=c.vertices().byteLength+c.indices().byteLength
  bytes+=n;triangles+=c.indices().length/3
  if(id.startsWith('m02.bore128.')||names.has(id))changedBytes+=n
 }
 const exterior=[]
 for(const row of rows){
  const want=outside(row)
  if(a.on)assert.deepEqual(faces(a.objects.get(row.id)),want)
  exterior.push([row.id,hash(JSON.stringify(want))])
 }
 const indexed=roster(a.w)
 assert.equal(indexed,a.mounted.total+1)
 assert.equal(triangles,a.on?5332:5520)
 return {kept,unchanged:unchanged.length,models,bytes,triangles,changedBytes,material:shape,
  indexed,siteIndexed:indexed-a.mounted.initial-1,expectedOuter:hash(JSON.stringify(exterior)),
  bakedOuterVerified:a.on?472:0,snapshotBytes:a.w.takeSnapshot().byteLength}
}
export function surface(a){
 // Generate probes from every meeting section that borders a remeshed block.
 const tests=[]
 const pick=(part,i,j,k)=>new T.Vector3(...vertex(part,4*k+i)).lerp(new T.Vector3(...vertex(part,4*k+j)),.5)
 const sphere=new R.Ball(.072),unit=new T.Quaternion()
 for(const side of ['left','right','crown'])for(let n=1;n<32;n++){
  const prev=base+side+'.'+(n-1),next=base+side+'.'+n
  if(!names.has(prev)&&!names.has(next))continue
  const u=sourceParts.get(prev),p=sourceParts.get(next)
  assert(u&&p)
  const where=side==='crown'?[0,1,3,2]:side==='left'?[1,2,0,3]:[0,3,1,2]
  const [x,y,X,Y]=where
  const point=pick(p,x,y,0),outer=pick(p,X,Y,0)
  assert(point.distanceTo(pick(u,x,y,1))<1e-9)
  const normal=outer.sub(point).normalize()
  const seam=names.get(prev)&&names.get(prev)===names.get(next)?'interior':
             names.get(prev)&&names.get(next)?'block':'original'
  for(const offset of [-.002,0,.002]){
   const along=pick(offset<0?u:p,x,y,offset<0?0:1).sub(point).normalize()
   const start=point.clone().addScaledVector(along,Math.abs(offset)).addScaledVector(normal,-.27)
   const h=a.w.castRayAndGetNormal(new R.Ray(start,normal),.45,true,undefined,undefined,a.phys.capsule)
   const b=a.w.castShape(start,unit,normal,sphere,0,.45,true,undefined,undefined,a.phys.capsule)
   const match=c=>a.ids.get(c.handle)?.includes('.'+side+'.')
   assert(b&&match(b.collider)&&Math.abs(b.time_of_impact-.198)<.013,'sweep '+[side,n,offset,b?.time_of_impact,a.ids.get(b?.collider.handle)])
   if(h)assert(match(h.collider)&&Math.abs(h.timeOfImpact-.27)<.012,'ray '+[side,n,offset,h?.timeOfImpact,a.ids.get(h.collider.handle)])
   else assert.equal(offset,0,'open side '+[side,n,offset])
   tests.push({side,n,seam,offset,ray:h?.timeOfImpact??null,ball:b.time_of_impact})
  }
 }
 assert.equal(tests.filter(t=>t.seam==='interior').length,47*3)
 return tests
}
export function full(data,on){
 const scene=new T.Scene(),world=new R.World(v(0,-9.81,0))
 let updates=0
 const upd=world.queryPipeline.update
 world.queryPipeline.update=function(...args){updates++;return upd.apply(this,args)}
 const before=mem(),t=now(),c=cpu()
 const m=mountUnifiedReturnClosed(scene,world,data)
 const setup={wallMs:now()-t,cpuMs:cpu()-c,before,after:mem(),updates}
 assert.equal(updates,35)
 const indexed=roster(world)
 assert.equal(indexed,on?6392:6439);assert.equal(indexed,m.physicalObjects)
 assert(m.heldFixtures.length===22&&m.seams.length===29&&m.seams.every(s=>s.proved&&s.negativeWhenMissingMate&&s.checks===16))
 assert(!m.authorized&&!m.installed&&!m.realWorldDriver&&m.releaseIsolatedInterior(()=>false)===null)
 const heads=new Set(data.compiled.flatMap(s=>s.heads)),caps=new Set(m.heldFixtures)
 let active=0,triangles=0,meshBytes=0
 const originals=[],protectedParts=[]
 world.forEachCollider(c=>{
  assert(c.isEnabled()&&!c.isSensor()&&!c.parent()&&c.isValid());active++
  const id=m.name(c)
  assert(id)
  const v=c.vertices(),i=c.indices()
  triangles+=i.length/3;meshBytes+=v.byteLength+i.byteLength
  if(!names.has(id)&&!id.startsWith('m02.bore128.'))originals.push([id,c])
  if(heads.has(id)||caps.has(id))protectedParts.push([id,c])
 })
 assert.equal(triangles,on?79720:79908)
 assert.equal(originals.length,6384);assert.equal(protectedParts.length,1568)
 const models=presentation(scene)
 assert.deepEqual([models.meshes,models.triangles],[6439,79908])
 const siteIndex=data.compiled.findIndex(x=>x.owner===site)
 const prefix=data.fits.slice(0,siteIndex).reduce((s,x)=>s+x.before.lengthM,0)
 const samples=[]
 for(let i=0;i<=68;i++){
  const h=m.witnessReturningWheels(m.metres-(prefix+localLane.lengthM*i/68))
  assert(h.ready&&h.samples===4);samples.push(h.maxM)
 }
 const out={setup,indexed,active,triangles,meshBytes,models,kept:records(originals),protected:records(protectedParts),
  originalCount:originals.length,heads:heads.size,caps:caps.size,connections:m.seams.length,
  positive:m.seams.reduce((a,s)=>a+s.checks,0),negative:m.seams.filter(s=>s.negativeWhenMissingMate).length,
  wheelCount:samples.length*4,wheelMaxError:Math.max(...samples),granted:m.authorized,snapshotBytes:world.takeSnapshot().byteLength}
 world.free();return out
}
export async function rejects(data){
 const checks=[]
 const invalid=async(key,buffer=bytes(pack),s=section,r=data.refs,c=data.caps)=>{
  const q=await readBore128(buffer,s,r,c)
  assert.equal(q,undefined,key);checks.push(key)
 }
 const bad=pack.slice().map((x,i)=>i===43?x^1:x)
 await invalid('corrupt',bytes(bad));await invalid('short',bytes(pack.subarray(0,-1)))
 await invalid('wrong-root',undefined,{...section,root:'x'})
 const id=rows[0].parts[0]
 await invalid('new-owner',undefined,section,new Map([...data.refs,[id,[1,2,3]]]))
 await invalid('held-stop',undefined,section,data.refs,[...data.caps,id])
 for(const key of ['role','color']){
  const g=section.partGroups.map(batch=>batch.map(p=>p.id===id?{...p,[key]:key==='color'?0:'running-head'}:p))
  await invalid('changed-'+key,undefined,{...section,partGroups:g})
 }
 const fallback=[]
 for(const [on,custom]of [[false,null],[true,bad]]){
  const p=await prepare(on,custom)
  const a=local(p.data,false);fallback.push(localProof(a));a.close()
 }
 return {checks,fallback}
}
