// Offline deletion counterexamples from actual registered shapes, independent world.
// Only the shadow is queried. The original actor, map, interlocks and collider set
// are never edited. A positive establishes a possible query dependency only.
import {live} from './tally.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const xyz=({x,y,z})=>[x,y,z],obj=([x,y,z])=>({x,y,z}),rot={x:0,y:0,z:0,w:1},up=[0,1,0]
const add=(a,b,t=1)=>[a[0]+t*b[0],a[1]+t*b[1],a[2]+t*b[2]]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
const unit=a=>a.map(x=>x/Math.hypot(...a))
function transform(q,u){
 const v=xyz(q),d=cross(v,u)
 return add(add(u,d,2*q.w),cross(v,d),2)
}
const bytes=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength)
const key=p=>Math.floor(p[0]/32)+','+Math.floor(p[2]/32)
function faces(c,t){
 const q=c.rotation(),p=xyz(c.translation()),points=[],rows=[]
 const face=(o,n,w)=>rows.push({o,n,w})
 if(t==='Cuboid'){
  const h=xyz(c.halfExtents()),axis=[[1,0,0],[0,1,0],[0,0,1]].map(v=>transform(q,v))
  for(let i=0;i<3;i++)for(const k of [-1,1])face(add(p,axis[i],k*h[i]),axis[i].map(v=>v*k),h[(i+1)%3]*h[(i+2)%3])
  for(const a of [-1,1])for(const b of [-1,1])for(const d of [-1,1])points.push(add(add(add(p,axis[0],h[0]*a),axis[1],h[1]*b),axis[2],h[2]*d))
 }else if(t==='TriMesh'){
  const v=c.vertices(),ix=c.indices()
  for(let j=0;j<v.length;j+=3)points.push(add(p,transform(q,[v[j],v[j+1],v[j+2]])))
  for(let j=0;j<ix.length;j+=3){
   const a=points[ix[j]],b=points[ix[j+1]],d=points[ix[j+2]]
   const normal=cross(add(b,a,-1),add(d,a,-1)),w=Math.hypot(...normal)
   if(!(w>1e-10))continue
   const n=unit(normal),o=add(add(a,b),d).map(x=>x/3)
   // Both windings are submitted to the independent query, never accepted on winding alone.
   face(o,n,w);face(o,n.map(x=>-x),w)
  }
 }else if(t==='Cylinder'){
  const h=c.halfHeight(),r=c.radius()
  face(add(p,up,h),up,1)
  for(const n of [[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]])face(add(p,n,r),n,1)
  points.push(add(p,up,h),add(p,up,-h))
 }else points.push(p)
 const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x)
 for(const point of points)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],point[i]);hi[i]=Math.max(hi[i],point[i])}
 const mid=add(lo,hi).map(x=>x/2)
 const top=rows.filter(f=>f.n[1]>.77).sort((a,b)=>b.o[1]-a.o[1]||b.w-a.w).slice(0,2)
 const side=rows.filter(f=>Math.abs(f.n[1])<.56).sort((a,b)=>b.w-a.w).slice(0,4)
 return {mid,lo,hi,top,side}
}
export function test(phys,out,ref){
 const R=globalThis.__rap876,w=phys.world,snapshot=JSON.parse(readFileSync(join(ref,'snapshot-7.json')))
 const {cs}=live(w),sealed=globalThis.__sealed876.byHandle
 assert.deepEqual(cs.map(([,d])=>d.id),snapshot.ids)
 assert.deepEqual(cs.filter(([c])=>!c.isEnabled()).map(([,d])=>d.id),snapshot.off)
 const ledger=new Map(JSON.parse(readFileSync(join(ref,'items.json'))).map(d=>[d.id,d]))
 const query=new R.World({x:0,y:0,z:0}),reps=[],liveIDs=new Map(),sourceCell=new Set(),terrain=new Map()
 let disabled=0,skipped=0,actor=0,clones=0,streamPieces=0,groundTiles=0
 function copy(c){
  assert(!c.isSensor()&&c.collisionGroups()===4294967295&&c.solverGroups()===4294967295&&c.contactSkin()===0)
  const p=xyz(c.translation()),q=c.rotation()
  const clone=query.createCollider(new R.ColliderDesc(c.shape).setRotation(q).setTranslation(...p))
  assert.equal(clone.shapeType(),c.shapeType())
  assert.deepEqual(xyz(clone.translation()),p)
  const r=clone.rotation()
  assert(Math.max(...['x','y','z','w'].map(k=>Math.abs(q[k]-r[k])))<.000002)
  if(c.shapeType()===R.ShapeType.TriMesh){
   assert(bytes(c.vertices()).equals(bytes(clone.vertices())))
   assert(bytes(c.indices()).equals(bytes(clone.indices())))
  }else if(c.shapeType()===R.ShapeType.Cuboid)assert.deepEqual(xyz(c.halfExtents()),xyz(clone.halfExtents()))
  return clone
 }
 for(const [c,d]of cs){
  const item=ledger.get(d.id)
  assert.equal(d.loc,item.loc);assert.equal(d.via,item.via);assert.deepEqual(JSON.parse(JSON.stringify(d.meta??null)),item.meta??null)
  if(c===phys.capsule){actor++;continue}
  if(!c.isEnabled()&&!sealed.has(c.handle)){disabled++;continue}
  if(['src/physics.ts:155','src/physics.ts:159'].includes(d.loc)){skipped++;continue}
  const obj=copy(c);clones++
  liveIDs.set(obj,item)
  if(item.motion!=='fixed')continue
  const f=faces(obj,item.shape)
  reps.push({obj,id:d.id,...f})
  for(const pt of [f.mid,...f.top.map(a=>a.o),...f.side.map(a=>a.o)])sourceCell.add(key(pt))
 }
 assert.equal(clones+skipped+disabled+actor,snapshot.ids.length);assert.equal(disabled,5);assert.equal(actor,1)
 console.log('shadow input',clones,skipped,actor,disabled,sourceCell.size)
 // Exercise the original terrain streamer in a second Physics instance. Transfer each
 // emitted cell at most once. Never stream or teleport the game being observed.
 const aux=new phys.constructor()
 for(const name of [...sourceCell].sort()){
  const [x,z]=name.split(',').map(Number)
  aux.stream({x:32*x+16,y:0,z:32*z+16})
  for(const [tile,list] of aux.chunks){
   if(terrain.has(tile))continue
   const full=list.map(c=>copy(c))
   terrain.set(tile,full[0]||null)
   streamPieces+=full.length
   if(full.length)groundTiles++
  }
 }
 for(const name of sourceCell)assert(terrain.has(name))
 aux.world.free()
 query.updateSceneQueries()
 assert.equal(query.colliders.len(),clones+streamPieces)
 console.log('streamed independently',terrain.size,groundTiles,streamPieces,query.colliders.len())
 const ray=(p,d)=>new R.Ray(obj(p),obj(d)),down=[0,-1,0]
 const sword=(p,except)=>query.castRayAndGetNormal(ray(p,down),.34,true,undefined,undefined,except)
 const surface=p=>query.castRay(ray(add(p,up,.62),down),1.3,true)
 const walk=new R.Capsule(.56,.30),stand=new R.Capsule(.545,.289),camera=new R.Ball(.14)
 const free=(o,shape)=>!query.intersectionWithShape(obj(o),rot,shape)
 const sweep=(o,n,len,shape,offset,except)=>query.castShape(obj(o),rot,obj(n),shape,offset,len,true,undefined,undefined,except)
 const strict=(a,b)=>!!a&&(!b||b.time_of_impact-a.time_of_impact>.04)
 const nextGap=(a,b)=>b?b.time_of_impact-a.time_of_impact:null
 const matrix=[]
 for(const {id,obj:c,mid,lo,hi,top,side} of reps){
  const g=terrain.get(key(mid)),hit=g?.castRayAndGetNormal(ray([mid[0],512,mid[2]],down),1024,true)
  const ground=hit?512-hit.timeOfImpact:null
  const band=ground===null?'opening':hi[1]<ground?'below':lo[1]>ground?'above':'cross'
  const result={id,band,top:top.length,side:side.length}
  for(const {o} of top){
   const eye=add(o,up,.03),a=sword(eye)
   if(a?.collider!==c||a.normal.y<=.77||a.timeOfImpact<=0)continue
   result.floor=true
   const other=sword(eye,c),record=[a.timeOfImpact,other?.timeOfImpact??null,a.normal.y,other?.normal.y??null]
   const loss=!other||other.normal.y<=.77||liveIDs.get(other.collider)?.motion==='kinematic'||liveIDs.get(other.collider)?.motion==='dynamic'
   if(loss)result.noFloor=record
   const p=add(eye,down,a.timeOfImpact),b=surface(p),start=add(p,up,.92)
   if(b?.collider!==c||Math.abs(.62-b.timeOfImpact)>.42||!free(start,stand))continue
   result.headroom=true
   if(!free(start,walk))continue
   const first=sweep(start,down,.31,walk,.012)
   if(first?.collider!==c||first.time_of_impact<=0||first.normal1.y<=.77)continue
   result.down=true
   const second=sweep(start,down,.31,walk,.012,c)
   if(strict(first,second)){
    result.support=[first.time_of_impact,nextGap(first,second),first.normal1.y]
    if(loss)result.dual=true
   }
  }
  for(const {o,n} of side){
   const normal=unit(n),dir=normal.map(x=>-x)
   for(const [mode,len,shape,skin] of [['block',.60,walk,.012],['camera',.37,camera,.014]]){
    if(result[mode])continue
    const start=add(o,normal,len)
    if(!free(start,shape))continue
    const first=sweep(start,dir,len+.10,shape,skin)
    if(first?.collider!==c||first.time_of_impact<=0||Math.abs(first.normal1.y)>=.56)continue
    result[mode+'Hit']=true
    const second=sweep(start,dir,len+.10,shape,skin,c)
    if(strict(first,second))result[mode]=[first.time_of_impact,nextGap(first,second),first.normal1.y]
   }
  }
  matrix.push(result)
 }
 const counts={clones,actor,disabled,skipped,sources:sourceCell.size,tiles:terrain.size,groundTiles,streamPieces,registered:query.colliders.len(),tested:matrix.length}
 for(const k of ['floor','noFloor','headroom','down','support','dual','blockHit','block','cameraHit','camera'])counts[k]=matrix.filter(x=>x[k]).length
 console.log(counts)
 writeFileSync(join(out,'shadow.json'),JSON.stringify({counts,matrix})+'\n',{flag:'wx'})
 query.free()
}
