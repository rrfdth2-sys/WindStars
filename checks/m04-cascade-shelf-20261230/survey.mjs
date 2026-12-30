 // Stock only. Probe the original north face without editing geometry.
 assert(!feature&&meta.phase==="clean")
 tick(18)
 travel("fork","L-2","ws-land",[-106,-160])
 const opts=openGuide()
 none(opts);close()
 const {cellAt}=await mod("cartography/cells")
 const {bodyById}=await mod("cartography/water/catalog")
 const river=bodyById("drowned-river")
 assert.equal(river.layer,"L-2")
 const {cascade}=wayNodes
 const probe={water:river.points,width:river.width,way:[wayNodes["balcony-fork"],cascade],cells:[],asset:[],wall:[],objects:[]}
 evidence.terrain=probe
 const wall=scene.getObjectByName("network/rock")
 assert(wall&&wall.isMesh)
 wall.updateWorldMatrix(true,false)
 const mesh=wall.geometry,pos=mesh.attributes.position,idx=mesh.index
 probe.shell={vertices:pos.count,indices:idx.count,tide:!!mesh.attributes.tidePatina,hash:sha(Buffer.from(pos.array.buffer))}
 const north=new T.Vector3(0,0,-1)
 for(let x=-104.5;x<-88.9;x++){
   const strip=[]
   for(let z=-165.5;z<=-155.5;z++){
     const c=cellAt(x,z)
     strip.push(c?[c.id,c.floor(x,z),c.height]:null)
   }
   probe.cells.push([x,...strip])
 }
 for(const name of ["Fern_1","Prop_Vine1","Rock_Medium_1"]){
    const e=collection.getObjectByName(name)
    const box=new T.Box3().setFromObject(e)
    probe.asset.push({name,min:box.min.toArray(),max:box.max.toArray(),mat:e.material?.name,faces:e.geometry?.index?.count/3})
 }
 for(let x=-103;x<=-89;x+=.25){
    const z=[]
    for(let y=-25.85;y< -20.6;y+=.4){
      let d=phys.ray(new T.Vector3(x,y,-160),north,6)
      z.push(d>=6?null:Math.round((-160-d)*1000)/1000)
    }
    probe.wall.push([x,...z])
 }
 scene.updateMatrixWorld(true)
 scene.traverse(m=>{
   if(!m.isMesh||m.isSkinnedMesh||m.isInstancedMesh||m===wall||!m.geometry.attributes.position)return
   const [x,y,z]=new T.Vector3().setFromMatrixPosition(m.matrixWorld)
   if(x< -106||x> -88||z> -155.5||z< -164.6||y< -26.5||y> -19.5)return
   probe.objects.push([m.name.slice(0,35),m.material?.name?.slice(0,25),x,y,z])
 })
 checkpoint("wall")
 let startX=game.p.x
 for(const [id,x] of [["seep",-100.2],["shelf",-94.5]]){
   part=id
   keyLeg("east","KeyD",()=>game.p.x>=x-.09,110)
   tick(16)
   checkpoint(id)
 }
 evidence.final=true
 persist()
 console.log("stock",probe.wall.length,probe.objects.length,game.p.x-startX)
}
await withHost(null,null,run,"tour")
