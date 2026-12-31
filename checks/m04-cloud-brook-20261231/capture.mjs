// Host-side observations of visible objects in the compiled world. Adapted from ae73cb9.
import {writeFileSync as write,readFileSync as here} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import * as T from 'three'
const sha=x=>createHash('sha256').update(x).digest('hex'),local=x=>x,flush=(k,d)=>write(k,JSON.stringify(d)+'\n')
export function capture({scene,camera,game,visual,phys,waters}){
 const extra=visual.items.filter(i=>i.mesh.name.includes("/brook-"))
 const poses={}
 const digestParts=()=>extra.map(({mesh:m,lod,box})=>{
    const g=m.geometry,attrs=Object.fromEntries(Object.entries(g.attributes).map(([name,a])=>{
       const b=a.array
       assert(b.every(Number.isFinite))
       return [name,{bytes:b.byteLength,sha256:sha(Buffer.from(b.buffer,b.byteOffset,b.byteLength))}]
    }))
    return {name:m.name,lod,box:[box.min.toArray(),box.max.toArray()],attrs,
      triangles:g.attributes.position.count/3,material:m.material.name,shared:m.material===visual.material,
      cast:m.castShadow,receive:m.receiveShadow,culled:m.frustumCulled}
 })
 const observed=(tag,step)=>{
    const eyes=camera.position.clone()
    const data=[]
    visual.root.updateMatrixWorld(true)
    for(const {mesh:m,lod}of extra){
      if(lod)continue
      assert(m.visible&&visual.root.visible)
      const {position:p,color:c,fire:f}=m.geometry.attributes
      for(let j=0;j<p.count;j++){
        const v=new T.Vector3().fromBufferAttribute(p,j).applyMatrix4(m.matrixWorld)
        data.push(v.x,v.y,v.z,c.getX(j),c.getY(j),c.getZ(j),f.getX(j))
      }
    }
    const bytes=Buffer.from(new Float32Array(data).buffer)
    const head=extra.find(q=>q.mesh.name.includes("/brook-head/")).mesh
    const rays=[[-.538,-.183,0],[-.22,.015,.12],[.156,.672,.208]].map(local=>{
       const p=new T.Vector3(...local).applyMatrix4(head.matrixWorld)
       const dir=p.clone().sub(eyes),range=dir.length(),solid=phys.ray(eyes,dir.clone().normalize(),range)
       const w=waters.surface(p.x,p.z,game.time)
       return {p:p.toArray(),uvz:p.clone().project(camera).toArray(),range,solid,level:w?.surfaceY,bed:w?w.surfaceY-w.depth:null}
    })
    poses[tag]={step:step,sha256:sha(bytes),triangles:data.length/21,rays,eye:eyes.toArray(),aim:camera.getWorldDirection(new T.Vector3()).toArray(),matrix:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray()}
    write(local(tag+".private.f32"),bytes)
 }
 const environment=()=>{
    scene.updateMatrixWorld(true)
    const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const limits=new T.Box3(new T.Vector3(287,11,3),new T.Vector3(397,58,83.2))
    const counts={},bbox=new T.Box3(),localM=new T.Matrix4(),transform=new T.Matrix4()
    const vertices=[new T.Vector3(),new T.Vector3(),new T.Vector3()]
    const rgb=new T.Color(),tint=new T.Color()
    const budget=175000
    let skipped=0,k=0
    const out=new Float32Array(budget*21)
    const add=(p,c)=>{out[k++]=p.x;out[k++]=p.y;out[k++]=p.z;out[k++]=c.r;out[k++]=c.g;out[k++]=c.b;out[k++]=0}
    const collect=(m,kind)=>{
       const g=m.geometry,{position:p,color,shade,tint:blade}=g.attributes,c=color||shade||blade
       const count=m.isInstancedMesh?m.count:1,material=m.material
       if(!g.boundingBox)g.computeBoundingBox()
       for(let index=0;index<count;index++){
          if(m.isInstancedMesh){
             m.getMatrixAt(index,localM);transform.multiplyMatrices(m.matrixWorld,localM)
          }else transform.copy(m.matrixWorld)
          bbox.copy(g.boundingBox).applyMatrix4(transform)
          if(!limits.intersectsBox(bbox)||!frustum.intersectsBox(bbox))continue
          tint.set(0xffffff)
          if(m.instanceColor)m.getColorAt(index,tint)
          else if(material?.color&&!c)tint.copy(material.color)
          const end=Math.min(g.index?.count??p.count,g.drawRange.start+g.drawRange.count)
          for(let j=g.drawRange.start;j+2<end;j+=3){
             const at=i=>g.index?g.index.getX(j+i):j+i
             for(let i=0;i<3;i++)vertices[i].fromBufferAttribute(p,at(i)).applyMatrix4(transform)
             if(!vertices.some(q=>limits.containsPoint(q)))continue
             if(k>=out.length){skipped++;continue}
             for(let i=0;i<3;i++){
                if(c)rgb.fromBufferAttribute(c,at(i)).multiply(tint)
                else rgb.copy(tint)
                add(vertices[i],rgb)
             }
             counts[kind]=(counts[kind]||0)+1
          }
       }
    }
    const items=[]
    scene.traverseVisible(m=>{
       if(!m.isMesh||m.isSkinnedMesh||m.name.includes("/brook-")||!m.geometry?.attributes.position)return
       const attr=m.geometry.attributes
       const kind=m.name.startsWith("forge-exterior:")?"terrain":attr.shade&&attr.softness?"eco":attr.sway&&attr.tint?"grass":
         m.name.startsWith("cc0/")?"cc0":m.name.includes("cw-brook-span")?"bridge":null
       if(kind)items.push([m,kind])
    })
    items.sort(([,a],[,b])=>Number(a==="cc0")-Number(b==="cc0")).forEach(([obj,kind])=>collect(obj,kind))
    const b=Buffer.from(out.buffer,0,k*4)
    write(local("setting.private.f32"),b)
    const stream=[]
    for(let ix=0;ix<=112;ix++)for(let iz=0;iz<=64;iz++){
       const x=327+ix/4,z=62+iz/4,col=waters.surface(x,z,game.time)
       if(col?.body.id==="creekwind-brook")stream.push([ix,iz,x,col.surfaceY,z,col.depth])
    }
    flush("stream.private.json",stream)
    return {counts,skipped,sha256:sha(b),waterSamples:stream.length,stream:sha(here("stream.private.json"))}
 }

 const face=(part='brook')=>visual.items.filter(i=>i.mesh.name.includes('/'+part+'-')&&visual.root.visible&&i.mesh.visible&&i.mesh.layers.test(camera.layers)).map(i=>i.mesh.geometry.attributes.position.count/3)
 const area=()=>{const counts={points:0,bodies:phys.world.bodies.len(),colliders:phys.world.colliders.len()}
   scene.traverse(o=>{if(o.isPointLight)counts.points++});return counts}
 const records=tag=>visual.items.filter(i=>i.mesh.name.includes('/'+tag+'-')).map(i=>[i.mesh.name,i.lod,i.mesh.geometry.attributes.position.count/3,i.mesh.material===visual.material,i.mesh.castShadow])
 const allVisible=()=>Object.fromEntries(['brook','aerie','windward','cascade','roost'].map(k=>[k,face(k)]))
 const matrix=()=>extra.slice(1,3).map(i=>{const m=i.mesh;m.updateWorldMatrix(true,false);return m.matrixWorld.toArray()})
 const gates=()=>['brook','aerie'].flatMap(tag=>{
   const bounds=visual.items.find(i=>i.mesh.name.includes('/'+tag+'-'))?.box
   if(!bounds)return []
   const result=[]
   for(const [quality,distance,below]of [[2,0,false],[2,38,false],[2,40,false],[2,37.5,false],[2,36,false],[2,45,false],[2,113,false],[0,20,false],[0,24,false],[0,26,false],[0,84,false],[2,2,true],[2,2,false]]){
     const preview=camera.clone();bounds.getCenter(preview.position);preview.position.z=bounds.max.z+distance
     visual.draw(preview,quality,below,0,0)
     result.push({tag,quality,distance,below,brook:face(),aerie:face('aerie')})
   }
   visual.draw(camera,2,false,0,0);return result
 })
 const support=()=>{
   const samples=[]
   for(const dx of [-.47,0,.47])for(let j=0;j<=34;j++){
     const x=341.464+dx,z=85-j*.25,normal=new T.Vector3(),col=waters.surface(x,z,game.time)
     const floor=phys.swordFloor(new T.Vector3(x,20,z),6,normal)
     samples.push([x,floor,z,normal.y,col?.depth??0])
   }
   return samples
 }
 return {face,allVisible,area,records,matrix,poses,digestParts,observed,environment,gates,support}
}
