 // Local, hash-bound geometry extraction. No production scene edits or pixel reads.
 // The vertex-colour sampler follows 36b3435's local exporter and the stock grass shaders.
 function capture(){
   const color=new T.Color(),vec=new T.Vector3(),matrix=new T.Matrix4(),scratch=new T.Matrix4()
   const t=12.5,frac=v=>v-Math.floor(v),clamp=x=>Math.min(1,Math.max(0,x))
   const closeEye=camera.position,stamps=new Map(),counts={}
   const distanceLeft=closeEye.x-82,distanceRight=closeEye.x+11,nearZ=closeEye.z-11,farZ=closeEye.z+82
   const meta={scope:"Native local geometry sample, actual player site-3 view. Static mesh, terrain, foliage and E09 with sampled colours. No player, HUD, transparent effects, full materials, full world or timing inference.",
     target:target.toArray(),eye:closeEye.toArray(),foot:game.p.toArray(),hour:9.5,wind:t,FOV:camera.fov,step:runState().steps,
     window:[distanceLeft,distanceRight,nearZ,farZ],counts,excludedMaps:0}
 function sampleMap(map){
   const pic=map.image
   if(!pic?.width||!pic?.height||pic.data){meta.excludedMaps++;return null}
   if(!stamps.has(pic)){
    const ctx=createCanvas(pic.width,pic.height).getContext("2d")
    try{ctx.drawImage(pic,0,0)}catch{meta.excludedMaps++;return null}
    stamps.set(pic,ctx.getImageData(0,0,pic.width,pic.height))
   }
   return stamps.get(pic)
 }
 const batch=(id,emit)=>{
   const chunks=[];let n=0,ptr=0,data=new Float32Array(21*8192)
   const flush=()=>{if(!ptr)return;chunks.push(Buffer.from(data.buffer,0,ptr*4));ptr=0;data=new Float32Array(21*8192)}
   const put=(m,fresh=false)=>{
    const g=m.geometry,a=g.attributes,u=a.position
    if(!u)return
    const length=Math.min(g.drawRange.start+g.drawRange.count,g.index?.count??u.count)
    const lookup=i=>g.index?g.index.getX(i):i
    const base=m.material?.color??new T.Color(1,1,1)
    const atlas=m.material.map&&a.uv?sampleMap(m.material.map):null
    const tint=new T.Color()
    const mat=m.material.name||"",canopy=/^Leaves_(NormalTree|TwistedTree|Pine)$/.test(mat)
    for(let k=0;k<(m.isInstancedMesh?m.count:1);k++){
     matrix.copy(m.matrixWorld)
     if(m.isInstancedMesh){
       m.getMatrixAt(k,scratch);matrix.multiply(scratch)
       if(m.instanceColor)m.getColorAt(k,tint)
       const X=matrix.elements[12],Z=matrix.elements[14]
       if(!fresh&&(X<distanceLeft-5||X>distanceRight+5||Z<nearZ-5||Z>farZ+5))continue
     }
     const projected=new Float32Array(u.count*7)
     const flags=new Uint8Array(u.count)
     function vertex(i){
       if(flags[i])return i*7
       flags[i]=1
       vec.fromBufferAttribute(u,i)
       const localY=vec.y
       if(m.isInstancedMesh&&/Leaves|Flowers|Vine/.test(mat)){
         const sway=.018*Math.max(0,vec.y)*Math.sin(t*1.57+matrix.elements[12]*.66+vec.z*.53)
         vec.x+=sway;vec.z+=sway*.31
       }
       vec.applyMatrix4(matrix)
       color.copy(base)
       if(atlas){
         const j=4*(Math.floor(frac(a.uv.getY(i))*atlas.height)*atlas.width+Math.floor(frac(a.uv.getX(i))*atlas.width))
         color.setRGB(atlas.data[j]/255,atlas.data[j+1]/255,atlas.data[j+2]/255).convertSRGBToLinear()
       }
       if(a.color)color.multiply(new T.Color().fromBufferAttribute(a.color,i))
       if(canopy){
          const lum=color.r*.26+color.g*.65+color.b*.09
          const weight=clamp(.126*localY+.95*lum+.085*Math.sin(vec.x*2.1+vec.z)-.15)
          color.copy(tint).multiplyScalar((.41+(weight>.4?.34:0)+(weight>.66?.45:0))*(.57+Math.min(.7,1.4*lum)))
       }else if(m.isInstancedMesh)color.multiply(tint)
       if(a.tint){
          const w=a.sway.getX(i)
          vec.x+=w*(.07*Math.sin(vec.x*1.3+vec.z*.7+t*2.5)+.12*Math.sin(vec.z*.52+t*2))
          const rx=vec.x-viewed.x,rz=vec.z-viewed.z
          const bend=w*.29*Math.max(0,1-Math.hypot(rx,rz)*.65)*Math.max(0,1-Math.abs(vec.y-viewed.y)*.5)
          vec.x+=rx*bend;vec.z+=rz*bend
          const light=.5+.5*Math.sin(vec.x*.72+vec.z*.38+t*.78+Math.sin(vec.z*1.6))
          color.fromBufferAttribute(a.tint,i).multiplyScalar(.81+.22*w+.16*light)
          color.r+=.16*w*w*light;color.g+=.084*w*w*light;color.b+=.007*w*w*light
          const f=clamp((vec.distanceTo(closeEye)-.33)/.85)
          vec.y-=w*.58*(1-f*f*(3-2*f))
          color.convertSRGBToLinear()
       }
       if(a.shade){
          const w=a.softness.getX(i)
          vec.x+=w*.069*Math.sin(vec.z+t*2.4);vec.z+=w*.033*Math.cos(vec.x+t)
          color.fromBufferAttribute(a.shade,i).convertSRGBToLinear()
       }
       const j=i*7
       projected[j]=vec.x;projected[j+1]=-vec.z;projected[j+2]=vec.y
       projected[j+3]=color.r;projected[j+4]=color.g;projected[j+5]=color.b;projected[j+6]=a.fire?.getX(i)??0
       return j
     }
     for(let i=g.drawRange.start;i<length;i+=3){
       const j=vertex(lookup(i)),cx=projected[j],cz=-projected[j+1]
       if(!fresh&&(cx<distanceLeft||cx>distanceRight||cz<nearZ||cz>farZ||projected[j+2]<12))continue
       for(const b of [j,vertex(lookup(i+1)),vertex(lookup(i+2))]){
         for(let r=0;r<7;r++)data[ptr++]=projected[b+r]
       }
       n++;if(ptr===data.length)flush()
     }
    }
   }
   emit(put);flush()
   const binary=Buffer.concat(chunks)
   write(local(id+".private.f32"),binary)
   counts[id]={triangles:n,sha256:sha(binary)}
 }
   scene.traverseVisible(m=>{if(m.isLOD&&m.autoUpdate)m.update(camera)})
   const groups={soil:[],clumps:[],evergreen:[],terrace:[],windward:[]}
   const area=new T.Box3(new T.Vector3(distanceLeft,12,nearZ),new T.Vector3(distanceRight,127,farZ))
   const sphere=new T.Sphere()
   scene.traverseVisible(m=>{
     if(!m.isMesh||m.isSkinnedMesh||!m.geometry.attributes.position||!m.material||Array.isArray(m.material))return
     for(let o=m;o;o=o.parent)if(o===hero.root)return
     if(candidates.includes(m)){groups.windward.push(m);return}
     const g=m.geometry,a=g.attributes
     const grass=a.sway||a.softness
     if(!grass&&(m.material.transparent||m.material.isShaderMaterial||m.material.isRawShaderMaterial))return
     const source=m.isInstancedMesh?m:g
     if(!source.boundingSphere)source.computeBoundingSphere()
     sphere.copy(source.boundingSphere).applyMatrix4(m.matrixWorld)
     if(!area.intersectsSphere(sphere))return
     groups[grass?"clumps":m.isInstancedMesh?"evergreen":m.parent.isLOD?"soil":"terrace"].push(m)
   })
   for(const [key,group] of Object.entries(groups)){
     batch(key,put=>group.forEach(m=>put(m,key==="windward")))
     counts[key].objects=group.length
   }
   assert.equal(counts.windward.triangles,active().triangles)
   flush("mesh.json",meta)
   console.log("local groups",Object.values(counts).map(q=>q.triangles))
 }
 tick(31)
 mark("observe")
 assert(sample().route.includes("步行导航里答题"))
 updateGeometry();auditLod()
 assert.deepEqual(active().batches,1)
 const before=sample(),wrong=visiblePanel()
 mark("question",{menu:title(wrong)})
 assert(title(wrong).includes("冰蓝星花"))
 wrong.children[1].click()
 tick(10)
 assert(sample().route.includes("再看看"))
 mark("retry")
 tick(39)
 const panel=visiblePanel()
 assert(title(panel).includes("冰蓝星花"))
 panel.children[2].click()
 tick(2)
 mark("solve")
 assert(sample().route.includes("顺原路回圆心"))
 assert(game.p.distanceTo(viewed)<.016)
 evidence.viewDrift=new T.Vector3(...before.eye).distanceTo(camera.position)
 assert(evidence.viewDrift<.001&&gap===6.25)
 const g=candidates[0].geometry,a=g.attributes.position
 let minRadius=Infinity
 for(let j=0;j<a.count;j++){
   const r=Math.hypot(a.getX(j)-130,a.getZ(j)+142)
   minRadius=Math.min(minRadius,r)
 }
 assert(minRadius>8)
 evidence.minVertexRadius=minRadius
 evidence.sharedMaterial=candidates.every(m=>m.material===visual.material)
 evidence.shadow=candidates.some(m=>m.castShadow)
 assert(evidence.sharedMaterial&&!evidence.shadow)
 finish()
 updateGeometry()
 try{capture()}catch(e){console.error("mesh error",e);process.exitCode=2}
 leg("KeyS",.36)
 tick(32)
 mark("back")
 assert(phys.grounded&&base.distanceTo(game.p)<.6)
 const stampText=sample().route
 assert.equal(stampText,"已收录 · 风写在松梢")
 tick(166)
 assert(!m04tour.active())
 const replay=visiblePanel(),recorded=title(replay)
 assert(recorded.includes(stampText))
 mark("reopen",{menu:recorded})
 replay.children[1].click()
 tick(3)
 const early=visiblePanel()
 assert(!title(early).includes("冰蓝星花"))
 early.children.at(-1).click()
 assert(!m04tour.active())
 mark("cancel",{menu:title(early)})
 finish()
}
await withHost(null,null,run,'tour')
