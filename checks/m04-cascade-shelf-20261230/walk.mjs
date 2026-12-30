 // Keep native triangle buffers private. Only hashes, bounds and paired
 // offline renders may leave this workspace. No game canvas or scene edits.
 const old=scene.getObjectByName("network/rock")
 assert(old&&feature)
 const caveGeo=old.geometry
 evidence.shell=sha(Buffer.from(caveGeo.attributes.position.array.buffer))
 assert.equal(evidence.shell,'cea0e25817a01c6ee8c78368ee94b4bca63ad36bf35666c01e35e9c70cdb6c89')
 const [near,far,dot]=feature.children
 evidence.material=near.material.name
 evidence.assets=feature.children.map(m=>{
   assert(m.material===visual.material&&!m.castShadow&&!m.receiveShadow)
   const g=m.geometry,attrs=g.attributes
   g.computeBoundingBox()
   return {name:m.name,min:g.boundingBox.min.toArray(),max:g.boundingBox.max.toArray(),
      bytes:Object.values(attrs).reduce((t,a)=>t+a.array.byteLength,0),faces:attrs.position.count/3}
 })
 // Ray tests are diagnostic only. They don't write transform or player state.
 const axial=(src,direction)=>{
    const ray=new T.Raycaster(src,direction,0,2.2)
    return ray.intersectObject(near,false).map(v=>v.point.y)
 }
 feature.updateWorldMatrix(true,true)
 const centre=new T.Vector3(-94.78,-24.31,-163.16)
 const down=axial(centre,new T.Vector3(0,-1,0)),up=axial(centre,new T.Vector3(0,1,0))
 evidence.contact={origin:centre.toArray(),above:up,below:down}
 function capture(){
    assert(near.visible&&dot.visible&&feature.visible)
    const view=camera.position
    scene.updateMatrixWorld(true)
    const names={rock:[],works:[],brackets:[],bead:[]}
    const q=new T.Box3(new T.Vector3(-105.7,-26.5,-165.4),new T.Vector3(-88,-19.7,-156.3))
    const touched=new Map()
    const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),color=new T.Color()
    const tri=new T.Box3(),box=new T.Box3(),temp=new T.Matrix4()
    const mesh=(obj,mat,group,inst)=>{
      const g=obj.geometry,attrs=g.attributes,p=attrs.position,idx=g.index
      if(!p)return
      if(!g.boundingBox)g.computeBoundingBox()
      if(!box.copy(g.boundingBox).applyMatrix4(mat).intersectsBox(q))return
      const count=idx?.count??p.count
      if(group==="works"&&count>600000)return
      const dest=names[group],start=dest.length
      const ix=i=>idx?idx.getX(i):i
      const emit=(v,i)=>{
        if(attrs.color)color.fromBufferAttribute(attrs.color,i)
        else color.copy(obj.material?.color??new T.Color(0x384559))
        if(group==="works"&&inst)color.multiply(inst)
        const f=attrs.fire?.getX(i)??0
        dest.push(v.x,v.y,v.z,color.r,color.g,color.b,f)
      }
      for(let i=0;i<count;i+=3){
        a.fromBufferAttribute(p,ix(i)).applyMatrix4(mat)
        b.fromBufferAttribute(p,ix(i+1)).applyMatrix4(mat)
        c.fromBufferAttribute(p,ix(i+2)).applyMatrix4(mat)
        tri.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c)
        if(!tri.intersectsBox(q))continue
        emit(a,ix(i));emit(b,ix(i+1));emit(c,ix(i+2))
      }
      if(dest.length>start){
        const id=obj.name||obj.material?.name||group
        touched.set(id,(touched.get(id)||0)+(dest.length-start)/21)
      }
    }
    const skip=new Set()
    hero.root.traverse(m=>skip.add(m))
    scene.traverseVisible(m=>{
      if(skip.has(m)||!m.isMesh||m.isSkinnedMesh||!m.material||Array.isArray(m.material)||m.material.transparent)return
      const k=m===near?'brackets':m===dot?'bead':m===old?'rock':'works'
      if(m.isInstancedMesh){
        const tint=new T.Color()
        for(let i=0;i<m.count;i++){
          m.getMatrixAt(i,temp);temp.premultiply(m.matrixWorld)
          const t=temp.elements
          if(t[12]<-112||t[12]>-79||t[13]<-32||t[13]>-15||t[14]<-172||t[14]>-149)continue
          if(m.instanceColor)m.getColorAt(i,tint)
          mesh(m,temp,k,m.instanceColor?tint:null)
        }
      }else mesh(m,m.matrixWorld,k)
    })
    const counts={}
    for(const [k,values] of Object.entries(names)){
      if(!values.length)continue
      const bytes=Buffer.from(new Float32Array(values).buffer)
      write(local(k+".private.f32"),bytes)
      counts[k]={triangles:values.length/21,sha256:sha(bytes)}
    }
    assert(counts.rock&&counts.brackets&&counts.bead)
    const out={scope:"Private triangle hashes only. Same view, paired offline visibility toggle. No character, HUD, transparent effects or GPU pixels.",
       eye:view.toArray(),target:target.toArray(),FOV:camera.fov,aspect:camera.aspect,foot:game.p.toArray(),step:now(),
       angle:[io.read().yaw,io.read().pitch],counts,bead:dot.position.toArray(),localParts:touched.size}
    flush("mesh.json",out)
    flush("parts.private.json",[...touched])
    evidence.view=out
 }
 const projection=m=>{
   const ray=new T.Raycaster(),visible=[],clip=new T.Vector3(),delta=new T.Vector3()
   feature.updateWorldMatrix(true,true)
   const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   for(const obj of feature.children)if(obj.visible&&frustum.intersectsObject(obj))visible.push(obj.name)
   const pts=[[-98.94,-24.12,-163.58],[-94.78,-23.94,-163.16],[-94.78,-24.677,-163.16],dot.position.toArray()]
   const tests=pts.map((v,i)=>{
     const origin=camera.position
     delta.fromArray(v).sub(origin)
     const range=delta.length()
     delta.normalize()
     const free=phys.ray(origin,delta,range)
     ray.set(origin,delta);ray.far=range
     const shelf=ray.intersectObject(near,false)[0]
     clip.fromArray(v).project(camera)
     return {screen:[400*(1+clip.x),225*(1-clip.y)],solidAhead:Math.max(0,range-free),shelfAhead:shelf?range-shelf.distance:0}
   })
   return {visible,tests}
 }
 const testLOD=()=>{
   const view=camera.clone(),before=game.p.clone()
   for(const [id,x,y,z,inside,quality] of [
    ["shelf",-96.8,-24.204,-157.2,true,2],["young",-100.12,-24.204,-157.2,true,2],
    ["fork",-106,-24.204,-157.2,true,2],["low-near",-96.8,-24.204,-157.2,true,0],
    ["low-far",-106,-23.81,-153.79,true,0],["low-off",-108,-23.8,-153,true,0],
    ["wrong-mode",-96.8,-24.204,-157.2,false,2],["surface",-94.46,6,-156.22,false,2],
    ["prism",-113.8,-8.2,-93.2,true,2],["other-level",-94,-10,-160,true,2],
    ["river",-84,-26.3,-170,true,2],["gallery",-106,-24.4,-188,true,2],
    ["behind-wall",-94,-24,-165,true,2],["south",-95,-24,-153,true,2]]){
      view.position.set(x,y,z)
      m04d.draw(view,quality,inside,true,0)
      gates.push({id,p:view.position.toArray(),quality,inside,mesh:count()})
   }
   assert(before.equals(game.p))
   m04d.draw(camera,2,true,true,0)
 }
 const summary="已收录 · 一滴过双檐"
 const mem=()=>[localStorage,sessionStorage].map(s=>Array.from({length:s.length},(_,i)=>s.key(i)).sort())
 const keys=mem()
 try{
  tick(18)
  checkpoint("spawn")
  const home=openGuide()
  none(home);assert(home.m04Quay&&home.m04Tour);close()
  travel("fork","L-2","ws-land",[-106,-160])
  const panel=openGuide()
  assert(panel.m04Cascade&&panel.m04Tour&&!panel.m04Prism&&!panel.m04Lake&&!panel.m04Quay)
  switchLayer("L-1");none(options());switchLayer("L-2")
  choice(options(),"m04Cascade","沿北壁寻露","cascade")
  choice(openGuide(),"m04Cascade","结束寻露指引","")
  assert(!m04tour.active())
  choice(openGuide(),"m04Cascade","沿北壁寻露","cascade")
  const origin=game.p.clone(),from=integral
  const begin=now()
  tick(6)
  checkpoint("guide")
  part="young"
  keyLeg("to-first","KeyD",()=>game.p.x>=-100.29,110)
  tick(14)
  assert(m04tour.snapshot().index===1&&prompt().includes("小扇菌"))
  checkpoint("first",{sight:projection()})
  focusBreak()
  const reset=now()
  tick(26)
  assert(m04tour.snapshot().index===1)
  waitUntil(()=>m04tour.snapshot().index===2,35)
  assert(now()-reset>=39&&prompt().includes("双檐"))
  checkpoint("east",{reset})
  part="eaves"
  keyLeg("to-second","KeyD",()=>game.p.x>=-96.89,105)
  tick(17)
  assert(m04tour.snapshot().index===2&&prompt().includes("凝露"))
  checkpoint("before-drop",{sight:projection()})
  const m=openGuide()
  assert(m.m04Cascade)
  close()
  const initial=dot.position.toArray(),pearl=[]
  evidence.pearl=pearl
  for(let i=0;i<110&&m04tour.snapshot().index===2;i++){
    tick()
    const y=dot.position.y
    pearl.push([now(),y,...dot.scale.toArray(),dot.visible])
    if(y< -24.17&&y> -24.48&&!evidence.view){
      checkpoint("falling",{sight:projection(),xyz:dot.position.toArray()})
      capture()
    }
  }
  assert(gap===2.82||Math.abs(gap-2.82)<.001)
  assert(pearl.length>=85&&m04tour.snapshot().index===3&&evidence.view)
  assert(dot.position.equals(new T.Vector3(...initial)))
  assert(prompt().includes("沿干路回岔口"))
  checkpoint("observed")
  const turn=now()
  part="return"
  keyLeg("to-fork","KeyA",()=>game.p.x<=origin.x+.35,190)
  waitUntil(()=>prompt()===summary,42)
  const stamp=now()
  tick(18)
  assert(phys.grounded&&game.p.distanceTo(origin)<.6)
  evidence.trip={begin,turn,stamp,start:origin.toArray(),end:game.p.toArray(),metres:integral-from,drift:game.p.distanceTo(origin)}
  checkpoint("returned")
  waitUntil(()=>!m04tour.active(),170)
  const entry=openGuide()
  assert(title(entry.m04Cascade).includes(summary))
  close()
  checkpoint("readback")
  testLOD()
  const saved=mem()
  const extra=saved.flatMap((xs,i)=>xs.filter(x=>!keys[i].includes(x)).map(x=>sha(x)))
  assert.deepEqual(extra,[sha("windstars.u01-g-copy-v2.wayfinding.1")])
  evidence.storage={extra,usesFreshAdapter:true,suppressedSaves}
  assert(!m04tour.active()&&!dialog.open)
  evidence.final=true
  persist()
  console.log("verified",now(),JSON.stringify(evidence.trip),JSON.stringify(count()))
 }catch(error){
  evidence.failure={name:error.name,reason:error.message.split("\n")[0].slice(0,140),...fn()}
  persist()
  throw error
 }
}
await withHost(null,null,run,"tour")
