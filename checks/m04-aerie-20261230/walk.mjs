 // Read the host's original local, opaque surfaces. Do not include characters,
 // unknown shader-only props, sprites, the patch or any texture image data.
 function captureIsland(){
   lod(camera,2,false)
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
 const keys=()=>[localStorage,sessionStorage].map(s=>Array.from({length:s.length},(_,i)=>sha(s.key(i))).sort())
 const atStart=keys(),candidate=meta.phase==="candidate"
 const station="windstars.base.network.constellation-1"
 const bill=()=>{const tally={points:0,bodies:phys.world.bodies.len(),colliders:phys.world.colliders.len()};scene.traverse(o=>{if(o.isPointLight)tally.points++});return tally}
 tick(20)
 let m=openGuide();none(m);close()
 const marker=world.markers.find(m=>m.id===station)
 assert.equal(marker.title,"浮光港")
 evidence.marker={id:marker.id,title:marker.title,at:marker.at.toArray(),layer:marker.layer}
 travel("port","L+2",station)
 evidence.entry=bill()
 m=openGuide()
 if(!candidate){none(m);close()}
 const keysAtEntry=keys(),origin=game.p.clone()
 const floors=[]
 for(let i=0;i<=30;i++)for(const dx of [-.55,0,.55]){
    const x=207+dx,z=-170.25-i*.25,n=new T.Vector3()
    const y=phys.swordFloor(new T.Vector3(x,122.6,z),1.15,n)
    floors.push([x,y??null,z,n.y])
 }
 evidence.support=floors
 const parts=visual.items.filter(o=>o.mesh.name.includes('/aerie-'))
 const wing=parts.find(o=>o.mesh.name.includes('/aerie-kestrel/'))?.mesh
 const badge="m04Aerie",phase=()=>m04tour.snapshot().index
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
   const box=parts[0].box
   for(const [quality,distance,below] of [[2,0,false],[2,38,false],[2,40,false],[2,37.5,false],[2,36,false],[2,45,false],[2,113,false],[0,20,false],[0,24,false],[0,26,false],[0,84,false],[2,2,true],[2,2,false]]){
     const sample=camera.clone()
     box.getCenter(sample.position);sample.position.z=box.max.z+distance
     visual.draw(sample,quality,below,0,0)
     const views=visible()
     gates.push({quality,distance,below,lod:views.map(o=>o.lod),triangles:views.reduce((s,o)=>s+countFaces(o),0)})
   }
   visual.draw(camera,2,false,0,0)
 }
 if(candidate){
   evidence.parts=digestParts()
   assert.equal(parts.length,3);assert.equal(visible().length,1)
   assert(beforeTour.length&&evidence.parts.every(i=>i.shared&&i.culled&&!i.cast&&i.receive))
   choice(m,badge,"看金隼穿环","aerie")
   choice(openGuide(),badge,"结束观隼指引","")
   assert(!m04tour.snapshot().aerie)
   choice(openGuide(),badge,"看金隼穿环","aerie")
 }

 part="approach"
 keyLeg("watch","KeyW",()=>game.p.z<=-176.08,139)
 tick(19)
 const point=game.p.clone()
 const rays=[]
 for(const z of [-181,-185,-189])for(const y of [122.6,124,125.5,127,128.5])for(const x of [200,201.5,203,207,211,212.5,214,215.5,217])rays.push(sight([x,y,z]))
 evidence.watch={p:point.toArray(),origin:origin.toArray(),place:world.label(game.p),layer:world.layer(game.p),
   eye:camera.position.toArray(),aim:target.toArray(),projection:camera.projectionMatrix.toArray(),matrix:camera.matrixWorld.toArray(),
   field:rays.map(q=>[...q.p,q.range,q.solid,...q.uvz])}
 checkpoint("watch")
 evidence.setting=captureIsland()
 persist()
 if(candidate){
   const site=JSON.parse(read("src/preview/m04-tour/aerie-forge.json"))
   const [X,Y,Z]=site.centre,C=Math.cos(site.bearing),S=Math.sin(site.bearing)
   evidence.crag=writePart(feature,"crag")
   evidence.flight=[]
   evidence.still=visible().map(countFaces)
   evidence.aperture=[[-1.3,-.8],[0,0],[1.35,.8]].map(([x,y])=>sight([X+x*C,Y+y,Z-x*S]))
   assert(leg()==="aerie"&&phase()===1&&visible().length===1)
   part="watch"
   focusBreak()
   tick(9)
   assert(phase()===1&&visible().length===1)
   checkpoint("refocus")
   const passes=[],tagged={}
   const inspectFlight=()=>{
     wing.updateWorldMatrix(true,false)
     const m=wing.matrixWorld.clone()
     const sample=p=>new T.Vector3(...p).applyMatrix4(m).toArray()
     const [x,y,z]=sample([0,0,0])
     const u=(x-X)*C-(z-Z)*S,w=(x-X)*S+(z-Z)*C
     const tips=[sample([-1.34,.05,-.122]),[x,y,z],sample([1.34,.05,-.122])]
     const row={step:now(),local:[u,y-Y,w],centre:sight([x,y,z]),matrix:m.elements}
     if(Math.abs(w)<.14&&!tagged.cross){
       tagged.cross={...writePart(wing,"cross"),step:now(),rays:tips.map(sight)}
       checkpoint("through",{parts:visible().map(countFaces)})
     }
     if(w>3.3&&!tagged.bank){
       tagged.bank={...writePart(wing,"bank"),step:now(),rays:tips.map(sight)}
       checkpoint("bank",{parts:visible().map(countFaces)})
     }
     return row
   }
   for(let i=0;i<201&&phase()===1;i++){
     tick()
     if(!visible().some(q=>q.mesh===wing))continue
     const record=inspectFlight()
     evidence.flight.push(record)
   }
   evidence.frames=tagged
   checkpoint("question")
   assert(phase()===2&&tagged.cross&&tagged.bank&&visible().length===1)
   assert(!m04tour.snapshot().aerie)
   choice(openGuide(),badge,"转向岛上的亭子","aerie")
   assert.equal(phase(),1)
   part="replay"
   for(let i=0;i<201&&phase()===1;i++){
     tick()
     if(visible().some(q=>q.mesh===wing))passes.push(wing.position.toArray())
   }
   assert(phase()===2&&passes.length>=142&&visible().length===1)
   evidence.repeat={frames:passes.length,maxCentreDelta:Math.max(...passes.map((p,j)=>new T.Vector3(...p).distanceTo(new T.Vector3(...evidence.flight[j].centre.p))))}
   checkpoint("second")
   choice(openGuide(),badge,"转向外侧云海","aerie")
   assert(phase()===3&&!m04tour.snapshot().aerie)
   checkpoint("correct")
 }

 part="return"
 keyLeg("port","KeyS",()=>game.p.z>=origin.z-.43,149)
 tick(21)
 evidence.depart=bill()
 checkpoint("back")
 m=openGuide()
 if(!candidate){none(m);close()}
 if(candidate){
   assert(!m04tour.active()&&m04tour.snapshot().aerie===true)
   assert(m[badge]&&title(m[badge]).includes("已收录 · 云环逐隼"))
   evidence.collected=true
   choice(m,badge,"重访云环","aerie")
   openGuide();clear()
   assert(m04tour.snapshot().aerie===true&&!m04tour.active())
   evidence.clearedAfterRevisit=true
   checkpoint("exit")
   lodCheck()
 }

 evidence.keys={start:atStart.map(v=>v.length),landing:keysAtEntry.map(v=>v.length),end:keys().map(v=>v.length),sameDuringRoute:JSON.stringify(keys())===JSON.stringify(keysAtEntry)}
 evidence.back=game.p.distanceTo(origin)
 evidence.metres=integral
 evidence.final=true
 persist()
 console.log("complete",meta.phase,integral,point.toArray(),game.p.toArray(),evidence.keys)
