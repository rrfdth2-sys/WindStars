 const keys=()=>[localStorage,sessionStorage].map(s=>Array.from({length:s.length},(_,i)=>sha(s.key(i))).sort())
 const atStart=keys()
 const candidate=meta.phase==="candidate"
 tick(20)
 let m=openGuide();none(m);close()
 travel("cw-east","L0","ws-land",[341.464,84.848])
 m=openGuide()
 if(!candidate){none(m);close()}
 // Export only private camera-local geometry; never publish the source scene.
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
 const observed=tag=>{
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
       return {p:p.toArray(),uvz:p.clone().project(camera).toArray(),range,solid,level:w?.surfaceY,bed:land.height(p.x,p.z)}
    })
    poses[tag]={step:now(),sha256:sha(bytes),triangles:data.length/21,rays,eye:eyes.toArray(),aim:target.toArray(),projection:camera.projectionMatrix.toArray()}
    write(local(tag+".private.f32"),bytes)
 }
 const environment=()=>{
    lod(camera,2,false)
    eco(camera.position.x,camera.position.z,2)
    grass(camera.position.x,camera.position.z,2,camera.position.y,camera.zoom)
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
 const probeLod=()=>{
   const bounds=extra[0].box
   for(const [quality,distance,below] of [[2,0,false],[2,38,false],[2,40,false],[2,37.5,false],[2,36,false],[2,45,false],[2,113,false],[0,20,false],[0,24,false],[0,26,false],[0,84,false],[2,2,true],[2,2,false]]){
     const preview=camera.clone()
     bounds.getCenter(preview.position);preview.position.z=bounds.max.z+distance
     visual.draw(preview,quality,below,0,0)
     const visible=extra.filter(i=>visual.root.visible&&i.mesh.visible)
     gates.push({quality,distance,below,lod:visible.map(i=>i.lod),triangles:visible.reduce((s,i)=>s+i.mesh.geometry.attributes.position.count/3,0)})
   }
   visual.draw(camera,2,false,0,0)
 }

 const badge="m04Brook",keysAtEntry=keys()
 if(candidate){
   evidence.parts=digestParts()
   assert.equal(extra.length,4)
   assert.deepEqual(beforeTour,afterTour)
   assert(evidence.parts.every(x=>x.shared&&!x.cast&&x.culled))
   choice(m,badge,"去溪边观鹿","brook")
   choice(openGuide(),badge,"结束观鹿指引","")
   assert(!m04tour.snapshot().brook)
   choice(openGuide(),badge,"去溪边观鹿","brook")
 }
 const origin=game.p.clone()
 part="approach"
 keyLeg("bank","KeyW",()=>game.p.z<=77.12,210)
 tick(22)
 const point=game.p.clone()
 const interest=[[344.25,16.4,73.8],[343.05,15.5,73.0],[344.2,17.47,73.8]]
 const rays=interest.map(pt=>{
  const v=new T.Vector3(...pt),d=v.clone().sub(camera.position),len=d.length()
  return {pt,screen:v.clone().project(camera).toArray(),len,solid:phys.ray(camera.position,d.normalize(),len)}
 })
 const region=world.label(game.p)
 const water=[]
 for(const [x,z]of [[341.5,77],[343,73],[344.25,73.75],[344.5,74],[345.5,74.5]]){
  const col=waters.surface(x,z,game.time)
  water.push({x,z,y:land.height(x,z),water:col?.body.id,depth:col?.depth,level:col?.surfaceY})
 }
 evidence.bank={rays,region,water,point:point.toArray(),origin:origin.toArray(),eye:camera.position.toArray(),aim:target.toArray(),projection:camera.projectionMatrix.toArray(),matrix:camera.matrixWorld.toArray()}
 checkpoint("look")
 if(candidate){
   assert(leg()==="brook"&&m04tour.snapshot().index===1&&phys.grounded&&!game.swim)
   evidence.poses=poses
   observed("drink")
   part="watch"
   focusBreak()
   tick(9)
   assert(leg()==="brook"&&m04tour.snapshot().index===1)
   checkpoint("refocus")
   tick(56)
   observed("lift")
   checkpoint("raising")
   waitUntil(()=>m04tour.snapshot().index===2&&leg()==="brook",98)
   observed("raised")
   checkpoint("ready")
   assert(!m04tour.snapshot().recorded)
   evidence.setting=environment()
   persist()
 }
 part="return"
 keyLeg("path","KeyS",()=>game.p.z>=origin.z-.38,210)
 tick(22)
 checkpoint("back")
 m=openGuide()
 if(!candidate){none(m);close()}
 if(candidate){
   assert(!m04tour.active()&&m04tour.snapshot().brook===true)
   assert(m[badge]&&title(m[badge]).includes("已收录 · 芦汀见鹿"))
   evidence.collected=true
   evidence.keys={start:atStart.map(a=>a.length),entry:keysAtEntry.map(a=>a.length),finish:keys().map(a=>a.length),sameDuringRoute:JSON.stringify(keys())===JSON.stringify(keysAtEntry)}
   choice(m,badge,"重访芦汀","brook")
   openGuide();clear()
   assert(m04tour.snapshot().brook===true&&!m04tour.active())
   evidence.clearedAfterRevisit=true
   checkpoint("exit")
   observed("rest")
   probeLod()
 }
 evidence.back=game.p.distanceTo(origin)
 evidence.metres=integral
 evidence.continuous=!evidence.trace.some(r=>r.at(-1))
 evidence.sameKeys=JSON.stringify(keys())===JSON.stringify(atStart)
 evidence.final=true
 persist()
 console.log("complete",meta.phase,integral,point.toArray(),game.p.toArray(),evidence.sameKeys)
