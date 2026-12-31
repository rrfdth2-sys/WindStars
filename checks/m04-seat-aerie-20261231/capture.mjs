// Read-only geometry sampling from 3e3a3cb. The release already updates LOD.
import {writeFileSync as write} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import * as T from 'three'
const sha=x=>createHash('sha256').update(x).digest('hex'),local=x=>x
export function capture({scene,camera,hero,visual,phys}){
 // Read the host's original local, opaque surfaces. Do not include characters,
 // unknown shader-only props, sprites, the patch or any texture image data.
 function captureIsland(){
   scene.updateMatrixWorld(true)
   const b=new T.Box3(),limit=new T.Box3(new T.Vector3(194,109,-192),new T.Vector3(220,142,-169))
   const worldM=new T.Matrix4(),inst=new T.Matrix4(),frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   const tint=new T.Color(),rgb=new T.Color(),tri=[new T.Vector3(),new T.Vector3(),new T.Vector3()]
   const budget=130000,arr=new Float32Array(21*budget),groups={}
   let offset=0,skipped=0
   scene.traverseVisible(m=>{
    if(!m.isMesh||m.isSkinnedMesh||m.name.includes('/aerie-')||!m.layers.test(camera.layers)||!m.geometry?.attributes.position)return
    const material=m.material,g=m.geometry
    if(!material||Array.isArray(material)||material.transparent||material.isShaderMaterial||!material.visible)return
    for(let o=m;o;o=o.parent)if(o===hero.root||o===visual.root)return
    const {position:p,color:c}=g.attributes
    if(!g.boundingBox)g.computeBoundingBox()
    const name=m.name.startsWith("cc0/")?m.name.split('/').slice(0,2).join('/'):(m.isInstancedMesh?'other instances':c?'batches':'structures')
    const range=g.drawRange,end=Math.min(g.index?.count??p.count,range.start+range.count)
    for(let i=0;i<(m.isInstancedMesh?m.count:1);i++){
     if(m.isInstancedMesh){
       m.getMatrixAt(i,inst);worldM.multiplyMatrices(m.matrixWorld,inst)
     }else worldM.copy(m.matrixWorld)
     b.copy(g.boundingBox).applyMatrix4(worldM)
     if(!limit.intersectsBox(b)||!frustum.intersectsBox(b))continue
     tint.set(0xffffff)
     if(m.instanceColor)m.getColorAt(i,tint)
     else if(!c&&material.color)tint.copy(material.color)
     const at=k=>g.index?g.index.getX(k):k
     for(let j=range.start;j+2<end;j+=3){
       for(let n=0;n<3;n++)tri[n].fromBufferAttribute(p,at(j+n)).applyMatrix4(worldM)
       if(!tri.some(q=>limit.containsPoint(q)))continue
       if(offset>=arr.length){skipped++;continue}
       for(let n=0;n<3;n++){
          const q=tri[n]
          if(c)rgb.fromBufferAttribute(c,at(j+n)).multiply(tint)
          else rgb.copy(tint)
          arr[offset++]=q.x;arr[offset++]=q.y;arr[offset++]=q.z
          arr[offset++]=rgb.r;arr[offset++]=rgb.g;arr[offset++]=rgb.b
          arr[offset++]=material.isMeshBasicMaterial?.46:0
       }
       groups[name]=(groups[name]||0)+1
     }
    }
   })
   const bytes=Buffer.from(arr.buffer,0,offset*4)
   write(local("island.private.f32"),bytes)
   return {triangles:offset/21,groups,skipped,sha256:sha(bytes)}
 }
 const sight=pt=>{
    const p=new T.Vector3(...pt),u=p.clone().sub(camera.position),range=u.length()
    return {p:pt,range,solid:phys.ray(camera.position,u.normalize(),range),uvz:p.clone().project(camera).toArray()}
 }
 const parts=visual.items.filter(o=>o.mesh.name.includes('/aerie-'))
 const wing=parts.find(o=>o.mesh.name.includes('/aerie-kestrel/'))?.mesh
 const visible=()=>parts.filter(o=>o.mesh.visible&&visual.root.visible&&o.mesh.layers.test(camera.layers))
 const countFaces=o=>o.mesh.geometry.attributes.position.count/3
 const digestParts=()=>parts.map(({mesh:m,box,lod})=>{
   const attrs={}
   for(const [name,a]of Object.entries(m.geometry.attributes)){
     const b=a.array;assert(b.every(Number.isFinite))
     attrs[name]={bytes:b.byteLength,sha256:sha(Buffer.from(b.buffer,b.byteOffset,b.byteLength))}
   }
   return {name:m.name,lod,triangles:m.geometry.attributes.position.count/3,material:m.material.name,shared:m.material===visual.material,
     cast:m.castShadow,receive:m.receiveShadow,culled:m.frustumCulled,box:[box.min.toArray(),box.max.toArray()],attrs}
 })
 const writePart=(m,tag)=>{
   m.updateWorldMatrix(true,false)
   const values=[]
   const {position:p,color:c,fire:f}=m.geometry.attributes
   for(let i=0;i<p.count;i++){
     const v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld)
     values.push(v.x,v.y,v.z,c.getX(i),c.getY(i),c.getZ(i),f.getX(i))
   }
   const bytes=Buffer.from(new Float32Array(values).buffer)
   write(local(tag+".private.f32"),bytes)
   return {tag,triangles:p.count/3,sha256:sha(bytes)}
 }
 function lodCheck(){
   const gates=[]
   const box=parts[0].box
   for(const [quality,distance,below] of [[2,0,false],[2,38,false],[2,40,false],[2,37.5,false],[2,36,false],[2,45,false],[2,113,false],[0,20,false],[0,24,false],[0,26,false],[0,84,false],[2,2,true],[2,2,false]]){
     const sample=camera.clone()
     box.getCenter(sample.position);sample.position.z=box.max.z+distance
     visual.draw(sample,quality,below,0,0)
     const views=visible()
     gates.push({quality,distance,below,lod:views.map(o=>o.lod),triangles:views.reduce((s,o)=>s+countFaces(o),0)})
   }
   visual.draw(camera,2,false,0,0);return gates
 }

 const face=()=>visible().map(countFaces)
 const flying=()=>!!wing&&visible().some(o=>o.mesh===wing)
 const area=()=>{const counts={points:0,bodies:phys.world.bodies.len(),colliders:phys.world.colliders.len()}
   scene.traverse(o=>{if(o.isPointLight)counts.points++});return counts}
 const stamp=(i)=>{
   wing.updateWorldMatrix(true,false)
   const m=wing.matrixWorld.clone()
   const q=at=>new T.Vector3(...at).applyMatrix4(m).toArray()
   const centre=sight(q([0,0,0]))
   const [x,y,z]=centre.p,C=Math.cos(-.405),S=Math.sin(-.405)
   const local=[(x-216.37)*C-(z+191.76)*S,y-126.05,(x-216.37)*S+(z+191.76)*C]
   return {step:i,centre,local,matrix:m.elements,eye:camera.position.toArray(),angle:camera.quaternion.toArray(),projection:camera.projectionMatrix.toArray()}
 }
 const snap=(tag,i)=>{
   const m=wing.matrixWorld
   const q=at=>sight(new T.Vector3(...at).applyMatrix4(m).toArray())
   return {...writePart(wing,tag),step:i,rays:[q([-1.34,.05,-.122]),q([0,0,0]),q([1.34,.05,-.122])]}
 }
 const aperture=()=>[[-1.3,-.8],[0,0],[1.35,.8]].map(([x,y])=>sight([216.37+x*Math.cos(-.405),126.05+y,-191.76-x*Math.sin(-.405)]))
 function support(){
  const rows=[]
  for(let i=0;i<=30;i++)for(const dx of [-.55,0,.55]){
    const x=207+dx,z=-170.25-i*.25,n=new T.Vector3()
    const y=phys.swordFloor(new T.Vector3(x,122.6,z),1.15,n)
    rows.push([x,y??null,z,n.y])
  }
  return rows
 }
 return {captureIsland,face,flying,area,digestParts,support,stamp,snap,aperture,lodCheck,crag:()=>writePart(parts[0].mesh,"crag")}
}
