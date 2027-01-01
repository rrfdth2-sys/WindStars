// These scans run outside all reported startup intervals. No raycasts or physics writes here.
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {sha} from './overlay.mjs'
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength)
const content=object=>sha(JSON.stringify(object))
function terrainMesh(m){
 const g=m.geometry
 const attributes=Object.entries({...g.attributes,index:g.index}).map(([name,a])=>{
  const v=a.array
  return [name,v.constructor.name,a.count,a.itemSize,a.normalized,a.usage,sha(bytes(v))]
 })
 const pos=g.getAttribute('position')
 for(let k=0;k<pos.count;k++)assert(Number.isFinite(pos.getY(k)))
 const b=m.material
 const mat={type:b.type,name:b.name,color:b.color?.toArray(),side:b.side,vertex:b.vertexColors,user:b.userData,
  flat:b.flatShading,transparent:b.transparent,depthWrite:b.depthWrite,depthTest:b.depthTest,shadow:[m.castShadow,m.receiveShadow]}
 return content([g.type,g.groups,g.drawRange,attributes,mat,m.position.toArray(),m.quaternion.toArray(),m.scale.toArray()])
}
export function terrainProof(land,open){
 const hashes=[]
 const posKeys=new Set(),wanted=new Set(),found=new Set(),bad=[]
 const key=(x,z)=>(x+4096)*8192+z+4096
 for(const [x,z,k]of open){
  assert(Number.isInteger(x)&&Number.isInteger(z)&&Math.abs(x)<4096&&Math.abs(z)<4096&&(k===0||k===1))
  wanted.add(2*key(x,z)+k)
  for(const [a,b]of [[0,0],[0,1],[1,0],[1,1]])posKeys.add(key(x+a,z+b))
 }
 assert.equal(open.length,wanted.size)
 const points=new Map()
 let base=0,outer=0,cuts=0,stone=0,high=0,low=0,extra=0
 function scan(mesh){
  const g=mesh.geometry,p=g.attributes.position,idx=g.index.array
  assert.equal(idx.length%3,0)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),y=p.getY(i),k=key(x,z)
   assert(Number.isInteger(x)&&Number.isInteger(z)&&Math.abs(x)<4096&&Math.abs(z)<4096)
   if(posKeys.has(k))found.add(k)
   if(x%52===0||z%52===0){
    if(points.has(k))assert(Object.is(points.get(k),y),'mismatched edge height')
    points.set(k,y)
   }
  }
  for(let i=0;i<idx.length;i+=3){
   const a=idx[i],b=idx[i+1],c=idx[i+2]
   const x=Math.min(p.getX(a),p.getX(b),p.getX(c)),z=Math.min(p.getZ(a),p.getZ(b),p.getZ(c))
   const corner=t=>p.getX(t)===x&&p.getZ(t)===z
   const half=corner(a)||corner(b)||corner(c)?0:1
   if(wanted.has(key(x,z)*2+half))bad.push([x,z,half])
  }
 }
 for(const o of land){
  if(o.isLOD){
   assert.equal(o.levels.length,2)
   const [n,f]=o.levels,a=n.object,b=f.object
   assert(n.distance===0&&f.distance===142&&a.material===b.material)
   const g=a.geometry,h=b.geometry
   for(const k of ['position','normal','color','ravineLithology'])assert.equal(g.getAttribute(k),h.getAttribute(k))
   if(g.index===h.index)cuts++
   if(g.hasAttribute('ravineLithology'))stone++
   assert.equal(g.attributes.position.count,2809)
   hashes.push([o.position.x,o.position.z,terrainMesh(a),terrainMesh(b)])
   high+=g.index.count/3;low+=h.index.count/3
   scan(a);base++
  }else{
   assert(o.name.startsWith('forge-exterior:'))
   hashes.push([o.name,terrainMesh(o)])
   extra+=o.geometry.index.count/3
   scan(o);outer++
  }
 }
 assert.deepEqual([base,outer,cuts,stone],[100,23,10,7])
 assert.deepEqual(bad,[])
 return {base,outer,cuts,stone,high,low,extra,edges:points.size,openings:wanted.size,
  candidateCorners:posKeys.size,representedCorners:found.size,filledOpenings:bad.length,
  cutDigest:content(open),digest:content(hashes),hashes}
}
function encoded(k,v){
 if(typeof v==='number'&&Object.is(v,-0))return '<-0>'
 if(typeof v==='number'&&!Number.isFinite(v))return String(v)
 if(ArrayBuffer.isView(v))return [v.constructor.name,v.byteLength,sha(bytes(v))]
 return v
}
export function collisionProof(phys,stable){
 const world=phys.world
 const all=createHash('sha256'),fixed=createHash('sha256')
 const types={}
 let count=0,enabled=0,owned=0
 const capture=c=>{
  const parent=c.parent()
  return JSON.stringify([c.handle,parent?.handle??null,c.shapeType(),c.shape,c.translation(),c.rotation(),
   c.isEnabled(),c.isSensor(),c.collisionGroups(),c.solverGroups(),c.friction(),c.restitution(),
   c.activeCollisionTypes(),c.activeEvents()],encoded)+'\n'
 }
 // The armed world's enumeration methods deliberately request full restoration.
 // Use the solver's existing enumeration and the current streamed lists instead.
 const actual=stable.concat(...phys.chunks.values())
 assert.equal(actual.length,world.colliders.len(),'membership count')
 assert.equal(new Set(actual.map(c=>c.handle)).size,actual.length,'duplicate membership')
 actual.forEach(c=>{
  assert(c.isValid(),'retired member')
  const t=c.shapeType(),v=capture(c)
  assert(c.shape.type===t)
  count++;types[t]=(types[t]||0)+1
  if(c.isEnabled())enabled++
  all.update(v)
  if(!c.parent()){owned++;fixed.update(v)}
 })
 assert.equal(count,world.colliders.len())
 const streaming=[]
 for(const [k,l]of phys.chunks)streaming.push([k,l.length,sha(l.map(capture).join(''))])
 return {count,enabled,types,bodies:world.bodies.len(),digest:all.digest('hex'),withoutParent:owned,
  parentlessDigest:fixed.digest('hex'),streamed:streaming.map(([k,n])=>[k,n]),streamDigest:content(streaming)}
}
