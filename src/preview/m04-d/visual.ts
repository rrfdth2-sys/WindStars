import * as T from "three"
import type { Trail, Plant } from "./plan"
import { Ink, enamel, wing } from "./art"
import { etch, fleck, type Ground } from "./ground"

type Item = {
  mesh:T.Mesh
  role:"wings"|"landmarks"|"plants"
  lod:number
  box:T.Box3
  near:boolean
}

export function installTrail(scene:T.Scene,collection:T.Object3D,route:Trail,floor:Ground){
  const root=new T.Group()
  root.name="m04d/"+route.id
  const items:Item[]=[]
  const {material,ember}=enamel()
  const tile=(x:number,z:number)=>Math.floor(x/route.tile)+"/"+Math.floor(z/route.tile)
  function add(mesh:T.Mesh,role:Item["role"],bucket:string,lod=0){
    mesh.userData={tile:bucket,role,lod,owner:route.id}
    mesh.name=root.name+"/"+bucket+"/"+role+"/"+mesh.name+"/LOD"+lod
    mesh.frustumCulled=true
    mesh.castShadow=false
    mesh.receiveShadow=role!=="plants"
    mesh.visible=false
    root.add(mesh)
    const box=new T.Box3().setFromObject(mesh)
    if(box.isEmpty()||![...box.min.toArray(),...box.max.toArray()].every(Number.isFinite))
      throw Error("Invalid local bounds "+mesh.name)
    items.push({mesh,role,lod,box,near:false})
  }
  for(const w of route.wings){
    for(const lod of [0,1]){
      const mesh=new T.Mesh(wing(w,lod===1).geometry(),material)
      mesh.name="plate-"+w.plot
      add(mesh,"wings",tile(w.pivot[0],w.pivot[2]),lod)
    }
  }
  const marks=new Map<string,Ink>()
  function page(x:number,z:number){
    const key=tile(x,z)
    if(!marks.has(key))marks.set(key,new Ink())
    return marks.get(key)!
  }
  for(const {at:[x,,z],glyph} of route.stops)etch(page(x,z),x,z,glyph,floor)
  route.chips.forEach(([x,z,yaw],i)=>fleck(page(x,z),x,z,yaw,i,floor))
  for(const [key,ink] of marks){
    const mesh=new T.Mesh(ink.geometry(),material)
    mesh.name="inlay"
    add(mesh,"landmarks",key)
  }

  // These two approved models are already in the mounted E09 collection.
  // Retain the world's wind/material programs, instance only within a tile.
  const buckets=new Map<string,Plant[]>()
  for(const plant of route.plants){
    const [x,,z]=plant.xyz,key=tile(x,z)+":"+plant.model
    if(!buckets.has(key))buckets.set(key,[])
    buckets.get(key)!.push(plant)
  }
  for(const [key,batch] of buckets){
    const model=collection.getObjectByName(batch[0].model)
    if(!model)throw Error("Missing mounted E09 "+batch[0].model)
    model.traverse(part=>{
      if(!(part instanceof T.Mesh))return
      const group=new T.InstancedMesh(part.geometry,part.material,batch.length)
      const o=new T.Object3D()
      group.name=model.name+"-"+part.name
      batch.forEach(({xyz,yaw,scale,tint},i)=>{
        o.position.set(...xyz)
        o.rotation.y=yaw
        o.scale.setScalar(scale)
        o.updateMatrix()
        group.setMatrixAt(i,o.matrix)
        group.setColorAt(i,new T.Color(tint))
      })
      group.instanceMatrix.needsUpdate=true
      if(group.instanceColor)group.instanceColor.needsUpdate=true
      group.computeBoundingBox()
      group.computeBoundingSphere()
      // The original wind program bends leaf vertices in the shader.
      group.boundingBox!.expandByScalar(.25)
      group.boundingSphere!.radius+=.25
      add(group,"plants",key.split(":")[0])
    })
  }
  scene.add(root)

  function draw(camera:T.Camera,quality:number,underground:boolean,energy:number,dt:number){
    root.visible=!underground
    if(underground)return
    ember.value=T.MathUtils.damp(ember.value,energy,5,dt)
    for(const item of items){
      const {mesh,role,lod,box}=item
      const gap=box.distanceToPoint(camera.position)
      const high=quality>0
      if(role==="wings"){
        item.near=gap<(high?37:23)+(item.near?2:0)
        mesh.visible=lod===0?item.near:!item.near&&gap<(high?112:83)
      }else{
        const limit=role==="plants"?(high?40:25):(high?53:37)
        mesh.visible=gap<limit+(mesh.visible?1.5:0)
      }
    }
  }
  return {root,items,draw,material,add,dispose(){
    root.removeFromParent()
    for(const {mesh} of items){
      if(mesh instanceof T.InstancedMesh)mesh.dispose()
      else mesh.geometry.dispose()
    }
    material.dispose()
  }}
}
