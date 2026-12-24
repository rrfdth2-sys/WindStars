// Native geometry, support and projected batch inventory. No renderer counters.
import * as T from 'three'
import {writeFileSync as write} from 'node:fs'
import assert from 'node:assert/strict'
import {boot,json} from './world.mjs'
import {atlas} from './survey.mjs'

const ridge=process.argv.includes('--ridge')
const id=ridge?'ridge-dye':'swallow-pass'
const r=json('studio/examples/m04-d/'+id+'.json')
const b=json('src/preview/m04-d/'+id+'.generated.json')
const h=await boot()
const lines=atlas()
const {scene,world,phys,nature,mod,land,scenery}=h
const V=T.Vector3,M=T.Matrix4,Box=T.Box3
function count(o){
 const geometry=new Set(),materials=new Set(),textures=new Set()
 let meshes=0,instances=0,instanced=0,triangles=0,pointLights=0
 o.traverse(item=>{
   if(item.isPointLight)pointLights++
   if(!item.isMesh)return
   meshes++
   geometry.add(item.geometry)
   const num=item.isInstancedMesh?item.count:1
   if(item.isInstancedMesh){instances+=num;instanced++}
   for(const mat of [item.material].flat()){
     materials.add(mat)
     for(const value of Object.values(mat))if(value?.isTexture)textures.add(value)
   }
   triangles+=(item.geometry.index??item.geometry.attributes.position).count/3*num
 })
 return {meshes,geometries:geometry.size,materials:materials.size,textures:textures.size,
   instances,instanced,triangles,pointLights,bodies:phys.world.bodies.len(),colliders:phys.world.colliders.len()}
}
function diff(a,b){return Object.fromEntries(Object.keys(a).map(k=>[k,b[k]-a[k]]))}
function aabb(box){return [box.min.toArray(),box.max.toArray()]}
try{
 if(ridge)await (await import('./settlement.mjs')).settlement(h)
 const original=count(scene)
 const {mountM04D}=await mod('preview/m04-d/index')
 const host={scene,collection:scenery.scene,height:land.height,world,
   toast(){throw Error('visual-only touched exploration')},clearance:()=>0}
 const mode={visual:true,discovery:false}
 const pack=ridge?(await mod('preview/m04-d/ridge')).mountRidge(host,mode,h.canvas.dataset):mountM04D(host,mode)
 const after=count(scene)
 if(ridge)scene.remove(pack.visual.root)
 const before=ridge?count(scene):original,delta=diff(before,after)
 if(ridge)scene.add(pack.visual.root)
 const {root,items}=pack.visual
 scene.updateMatrixWorld(true)
 const all=new Box(),list=[]
 const transforms=[],actual=new V()
 const ink=new Set()
 const floorData={triangles:0,maxTop:0,minTop:1,maxChordError:0}
 const footprint=[],attachment=[]
 for(const item of items){
   const {mesh,role,lod,box}=item
   const geo=mesh.geometry
   const count=mesh.isInstancedMesh?mesh.count:1
   const faces=(geo.index??geo.attributes.position).count/3
   assert(Number.isInteger(faces)&&faces>0)
   assert(mesh.frustumCulled&&!mesh.castShadow)
   if(role==='plants'){
     assert(mesh.isInstancedMesh&&mesh.instanceColor&&mesh.instanceMatrix.version>0&&mesh.instanceColor.version>0)
     assert(mesh.boundingBox&&mesh.boundingSphere&&mesh.boundingSphere.radius>0)
   }else ink.add(mesh.material)
   const real=new Box(),matrix=new M()
   for(let i=0;i<count;i++){
     if(mesh.isInstancedMesh){mesh.getMatrixAt(i,matrix);matrix.premultiply(mesh.matrixWorld)}
     else matrix.copy(mesh.matrixWorld)
     const piece=new Box()
     let contact=Infinity
     for(let k=0;k<geo.attributes.position.count;k++){
       actual.fromBufferAttribute(geo.attributes.position,k).applyMatrix4(matrix)
       piece.expandByPoint(actual)
       if(role==='plants')contact=Math.min(contact,actual.y-h.floor(actual.x,actual.z))
       if(role==='landmarks'&&!mesh.name.includes('morning-dye')){
         const d=actual.y-h.floor(actual.x,actual.z)
         if(d>0)floorData.minTop=Math.min(floorData.minTop,d)
         floorData.maxTop=Math.max(floorData.maxTop,d)
         if(k%3===2){
           const verts=[k-2,k-1,k].map(i=>new V().fromBufferAttribute(geo.attributes.position,i))
           const avg=verts.reduce((a,p)=>a.add(p),new V()).divideScalar(3)
           const base=verts.reduce((a,p)=>a+h.floor(p.x,p.z),0)/3
           floorData.maxChordError=Math.max(floorData.maxChordError,Math.abs(base-h.floor(avg.x,avg.z)))
           floorData.triangles++
         }
       }
     }
     real.union(piece)
     if(mesh.isInstancedMesh){
       const xyz=new V().setFromMatrixPosition(matrix)
       const plant=b.plants.find(p=>xyz.distanceTo(new V(...p.xyz))<.0002)
       assert(plant)
       const row={model:plant.model,xyz:xyz.toArray(),yawRad:plant.yaw,scale:plant.scale,
         tint:plant.tint,contact,piece:aabb(piece)}
       transforms.push(row)
     }
   }
   assert(box.clone().expandByScalar(.0001).containsBox(real))
   assert(real.max.x-real.min.x<r.tile+3&&real.max.z-real.min.z<r.tile+3)
   all.union(real)
   list.push({name:mesh.name,role,lod,tile:mesh.userData.tile,tris:faces*count,instances:mesh.isInstancedMesh?count:0,
     aabb:aabb(real),cullBox:aabb(box),material:mesh.material.name})
 }
 assert.equal(ink.size,1)
 assert.equal(delta.colliders+delta.bodies+delta.pointLights+delta.textures,0)
 assert.equal(delta.materials,1)
 assert.equal(new Set(transforms.map(t=>t.xyz.join(','))).size,b.plants.length)
 assert(floorData.maxChordError<.00004&&floorData.minTop>.009&&floorData.maxTop<.036)
 const contacts=[...new Set(b.plants.map(x=>x.model))].map(model=>{
   const entries=b.plants.filter(p=>p.model===model).map(plant=>{
     const group=transforms.filter(t=>new V(...t.xyz).distanceTo(new V(...plant.xyz))<.0002)
     return Math.min(...group.map(g=>g.contact))
   })
   return {model,min:Math.min(...entries),max:Math.max(...entries)}
 })
 const down=new V(0,-1,0),up=new V(0,1,0)
 function measure(x,z,role){
   const p=new V(x,h.floor(x,z),z),gap=lines.gap(p)
   const stand=phys.canStand(p)
   const contact=phys.surface(x,p.y,z)
   const block=Math.min(...nature.blockers.map(([u,v,r])=>Math.hypot(u-x,v-z)-r))
   const head=phys.ray(p.clone().addScaledVector(up,.24),up,2.16)+.24
   const delta=contact-p.y
   footprint.push({role,xyz:p.toArray(),delta,stand,block,head,rail:gap.distance})
 }
 for(const [x,z] of r.chips)measure(x,z,'inlay')
 for(const {at:[x,z]} of r.sites)measure(x,z,'site')
 for(const {xyz:[x,,z]} of b.plants)measure(x,z,'E09')
 for(const w of b.wings??[]){
   const p=new V(...w.center)
   phys.stream(p)
   const y=p.y-phys.ray(p,down,7)
   const owner=nature.blockers.find(([x,z])=>{
     const [u,v]=json('src/world/plots.json').stones[w.plot]
     return Math.abs(x-u)<.001&&Math.abs(z-v)<.001
   })
   assert(owner)
   attachment.push({plot:w.plot,pivot:w.pivot,proxyY:y,proxyTop:owner[4],rail:lines.gap(p).distance})
 }
 if(ridge){
   const [x,,z]=b.scroll.at
   measure(x,z,'dye')
   for(const dx of [-1.55,1.55])for(const dz of [-2.59,2.59])measure(x+dx,z+dz,'pin')
   assert.equal(list.find(m=>m.name.includes('morning-dye')).tris,1872)
 }
 const cameras=ridge?[
   ['entrance',[-115.7,32.1,-208.2],b.landing],
   ['cloth',[-118.65,31.8,-224.65],b.scroll.at],
   ['outside',[0,21,115],[7,19,91]],
   ['edge-south',[-123,30.5,-215.8],b.scroll.at],
   ['edge-north',[-123,30.5,-216.2],b.scroll.at]]:[
   ['entrance',[112.8,9.9,-6.7],[126.8,8.9,-14]],
   ['brook',[155,16,-7.6],[146,20,-31]],
   ['pine',b.sight,[148,25.9187,-41]],
   ['outside',[0,21,115],[7,19,91]],
   ['edge-west',[143.8,25.9,-41],[146.9,24.94,-35]],
   ['edge-east',[144.2,25.9,-41],[147.3,24.94,-35]]]
 const projected=[]
 for(const quality of [0,2])for(const [view,eye,look] of cameras){
   const cam=new T.PerspectiveCamera(53,16/9,.1,400)
   cam.position.set(...eye);cam.lookAt(...look);cam.updateMatrixWorld()
   pack.draw(cam,quality,false,true,1/60)
   const frustum=new T.Frustum().setFromProjectionMatrix(new M().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
   const shown=items.filter(i=>i.mesh.visible&&frustum.intersectsObject(i.mesh))
   const rows=list.filter(row=>shown.some(i=>i.mesh.name===row.name))
   projected.push({view,quality,candidateMeshes:shown.length,
     candidateTriangles:rows.reduce((s,m)=>s+m.tris,0),instances:rows.reduce((s,m)=>s+m.instances,0)})
   if(view==='outside')assert(!shown.length)
   if(view==='pine')assert.equal(shown.filter(i=>i.role==='wings'&&i.lod===0).length,2)
   if(view==='cloth')assert(shown.some(i=>i.mesh.name.includes('morning-dye')))
   for(const w of b.wings??[])assert(shown.filter(i=>i.mesh.name.includes('plate-'+w.plot)).length<=1)
   pack.draw(cam,quality,true,false,1/60)
   assert.equal(root.visible,false)
 }
 pack.dispose()
 assert.equal(scene.children.includes(root),false)
 const summary={...(ridge?{original}:{}),before,after,delta,all:aabb(all),list,contacts,floorData,footprint,attachment,transforms,
   m02:{hashes:lines.hashes,segments:lines.segments},cameras,projected,renderPass:'NOT RUN'}
 if(process.env.M04D_AUDIT)write(process.env.M04D_AUDIT,JSON.stringify(summary,(_,v)=>typeof v==='number'?+v.toFixed(7):v,2)+'\n')
 const worst=(fn)=>Math.min(...footprint.map(fn))
 console.log({delta,contacts,floorData,rail:worst(f=>f.rail),ground:worst(f=>-Math.abs(f.delta)),
  head:worst(f=>f.head),stand:footprint.filter(f=>!f.stand),block:worst(f=>f.block),attachment})
 assert(worst(f=>f.rail)>r.minRailM)
 assert(worst(f=>f.block)>.65)
 assert(worst(f=>-Math.abs(f.delta))>-.018)
 assert(footprint.every(f=>f.stand&&f.head>2))
 assert(contacts.every(c=>c.max<.025),'floating E09 root')
 console.log('PASS',projected.slice(0,4))
}finally{await h.v.close()}
