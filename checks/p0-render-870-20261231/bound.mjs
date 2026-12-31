// Passive per-submission test. It never writes to the native instance attributes, the scene or the renderer.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const hex=x=>createHash('sha256').update(x).digest('hex')
const initial=new WeakMap(),cache=new WeakMap()
function bounds(p){
 if(cache.has(p))return cache.get(p)
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
 for(let i=0;i<p.count;i++){
  const xyz=[p.getX(i),p.getY(i),p.getZ(i)]
  for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],xyz[j]);hi[j]=Math.max(hi[j],xyz[j])}
 }
 assert([...lo,...hi].every(Number.isFinite))
 const box={lo,hi,version:p.version,count:p.count}
 cache.set(p,box);return box
}
const target='cc0/CommonTree_1/CommonTree_1/'
const slack=.25
export function evidence(r,frame,pass,cam,g,m,o,start,count,n,tris,T){
 if(!o.name.startsWith(target))return
 const p=g.getAttribute('position'),leaf=m.name==='Leaves_NormalTree'
 const why=[]
 if(!(leaf||m.name==='Bark_NormalTree')||!m.isMeshStandardMaterial||m.transparent||m.displacementMap)why.push('material')
 if(o.customDepthMaterial||o.customDistanceMaterial||o.isSkinnedMesh||o.isBatchedMesh||o.morphTexture||Object.keys(g.morphAttributes).length)why.push('deformation')
 if(!o.isInstancedMesh||n!==o.count||!n||!o.castShadow||!o.frustumCulled||!p||!g.index||start!==0||count!==g.index.count)why.push('layout')
 if(o.children.length||!o.parent?.isScene||o.renderOrder||o.layers.mask!==1||!o.matrixWorld.equals(new T.Matrix4()))why.push('hierarchy')
 const tag=m.customProgramCacheKey()
 if(leaf?!tag.startsWith('windstars-canopy'):!tag.endsWith('-pigmentcedar'))why.push('shader')
 const row={pass,id:o.id,key:o.name.slice(target.length),part:leaf?'leaf':'bark',n,tris,why}
 frame.proof.push(row)
 if(why.length)return
 const box=bounds(p),im=o.instanceMatrix
 const key=JSON.stringify([m.id,g.id,p.count,p.version,g.index.version,im.version,n,tag,hex(new Uint8Array(im.array.buffer,im.array.byteOffset,im.array.byteLength))])
 if(!initial.has(o))initial.set(o,key)
 if(initial.get(o)!==key||p.count!==box.count||p.version!==box.version){why.push('changed');return}
 row.stamp=hex(key).slice(0,20)
 const shadow=pass==='shadow'
 if(shadow)assert(r.shadows.length===1&&r.shadows[0].shadow.camera===cam&&r.shadows[0].isDirectionalLight)
 const f=shadow?r.shadows[0].shadow.getFrustum():r.f
 assert(f.planes.length===6&&f.planes.every(q=>Math.abs(q.normal.lengthSq()-1)<1e-6))
 const planes=f.planes.map(q=>[...q.normal.toArray(),q.constant])
 if(!frame.planes[pass])frame.planes[pass]=planes
 assert.deepEqual(planes,frame.planes[pass])
 // Exclude only if all instances in this existing draw each lie beyond one plane.
 // No compacted list. Include the complete colour wind range even for the shadow pass.
 const local=new T.Matrix4(),world=new T.Matrix4(),v=new T.Vector3()
 const all=[]
 for(let i=0;i<n;i++){
  o.getMatrixAt(i,local);world.multiplyMatrices(o.matrixWorld,local)
  const e=world.elements
  assert(e.every(Number.isFinite)&&e[3]===0&&e[7]===0&&e[11]===0&&e[15]===1)
  const b=box.lo,t=box.hi
  let best=Infinity,j=-1
  for(let k=0;k<6;k++){
   const [x,y,z,w]=planes[k]
   const a=x*e[0]+y*e[1]+z*e[2],d=x*e[4]+y*e[5]+z*e[6],c=x*e[8]+y*e[9]+z*e[10]
   const h=w+x*e[12]+y*e[13]+z*e[14]+Math.max(a*b[0],a*t[0])+Math.max(d*b[1],d*t[1])+Math.max(c*b[2],c*t[2])+
     (leaf?.018*Math.max(0,t[1])*Math.abs(a+.31*c):0)
   if(h<best){best=h;j=k}
  }
  assert(j>=0&&Number.isFinite(best))
  all.push({i,j,best,world:world.clone()})
 }
 row.rejected=all.filter(x=>x.best < -slack).length
 row.whole=row.rejected===n
 row.marginMm=all.map(x=>Math.floor(-x.best*1000))
 if(!row.whole)return
 // Independent witness on every source vertex using transformed wind extremes.
 row.proofs=[]
 for(const x of all){
   let max=-Infinity
   const pl=f.planes[x.j]
   for(let j=0;j<p.count;j++){
    const y=p.getY(j),w=leaf?.018*Math.max(y,0):0
    v.set(p.getX(j)-w,y,p.getZ(j)-.31*w).applyMatrix4(x.world)
    max=Math.max(max,pl.distanceToPoint(v))
    if(leaf){
     v.set(p.getX(j)+w,y,p.getZ(j)+.31*w).applyMatrix4(x.world)
     max=Math.max(max,pl.distanceToPoint(v))
    }
   }
   assert(Number.isFinite(max)&&max<=x.best+1e-6&&max< -slack)
   row.proofs.push([x.j,Math.floor(-max*1000),p.count*(leaf?2:1)])
 }
}
