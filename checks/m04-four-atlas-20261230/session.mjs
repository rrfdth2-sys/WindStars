 // Appended to the signed-off CPU menu adapter. A single withHost call
 // runs this whole script. All route selections go through the installed UI.
 const meta=JSON.parse(here("id.json"))
 const visual=m04d.visual
 const feature=scene.getObjectByName("m04d/cascade-shell")
 const {sin,cos,hypot}=Math
 const camera=new T.PerspectiveCamera(53,800/450,.07,950),target=new T.Vector3(),back=new T.Vector3()
 const trace=[],actions=[],menus=[],transitions=[],legs=[],gates=[]
 let gap=0,part="spawn",last=game.p.clone(),previous="",integral=0,travelling=false
 const now=()=>runState().steps
 const title=n=>typeof n==="string"?n:(n?.textContent||"")+(n?.children||[]).map(title).join("")
 const leg=()=>m04tour.snapshot().leg||""
 const prompt=()=>m04tour.active()?m04tour.hint(game.p,io.read().yaw)||"":""
 const fn=()=>({step:now(),part,owner:leg(),hint:prompt(),p:game.p.toArray(),open:dialog.open})
 Object.assign(evidence,meta,{scope:"One CPU session. Three surface previews: activation and gates only. One L-2 return, mounted diagnostic map callbacks, original way menu, CaveGuide, WorldCore, actors and keys. Stand-in DOM including focus events and chart picker, no GPU or save. No Web or handset claim.",
  beforeTour,afterTour,adapter:sha(here("bindings.ts")),trace,actions,menus,transitions,legs,gates,final:false})
 const persist=()=>flush("passage.json",evidence)
 const event=(action,extra={})=>actions.push({action,...fn(),...extra})
 // Use the mounted ordinary follow block (2.82 m underground).
 assert(feature)
 let followFoot
 {
    const boot=here("mounted.private.ts")
    const ordinary=boot.split("  function follow(dt: number) {")[1].split("\n  }\n  let acc = 0,")[0]
    const foot=ordinary.slice(ordinary.indexOf("    const target = hero.root.position.clone();"))
    const rotation=ordinary.split("\n")[1]
    assert(rotation.includes("camera.rotation.set")&&foot.includes("Math.min(2.82, distance)"))
    assert(foot.includes("if (range < 2.15)")&&foot.includes("camera.lookAt(target)"))
    const text=[
     "export function make({hero,T,camera,rail,game,world,lod,phys,canvas,depthRegion,io}){",
     "const {sin,cos}=Math,V=T.Vector3,input=()=>({checked:true}),distance=6.25;",
     "let swimDrop=0,shoulder=0;return function advance(dt:number){",
     "const {pitch,yaw}=io.read(),p=game.p,t=game.time;",
     rotation,foot,"return {target,range,shoulder};}}"].join("\n")
    const out=ts.transpileModule(text,{reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}})
    assert(!out.diagnostics?.length)
    write(local("foot.private.mjs"),out.outputText)
    const {make}=await import(local("foot.private.mjs"))
    const {depthRegion}=await mod("world/strata")
    followFoot=make({hero,T,camera,rail,game,world,lod,phys,canvas,depthRegion,io})
    evidence.follow={rotation:sha(rotation),foot:sha(foot),indoorMax:2.82,sourceHash:sha(boot),maxShoulder:0}
    camera.fov=56
 }
 const screenshotPose=()=>{

      assert(!game.swim&&!rail.busy()&&!rail.mounted())
      const a=followFoot(1/60)
      gap=a.range;target.copy(a.target)
      evidence.follow.maxShoulder=Math.max(evidence.follow.maxShoulder,Math.abs(a.shoulder))
      camera.updateMatrixWorld(true)
 }
 const count=(obj=feature)=>{
    let batches=0,triangles=0
    obj?.traverseVisible(m=>{if(m.isMesh){batches++;triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3*(m.isInstancedMesh?m.count:1)}})
    return [batches,triangles]
 }
 const rows=visual.items.filter(x=>/\/(roost|bower|windward)-/.test(x.mesh.name))
 const owner=m=>m.name.match(/\/(roost|bower|windward)-/)[1]
 assert.equal(rows.length,9)
 const meshes=[]
 for(const {mesh} of rows)mesh.traverse(m=>{if(m.isMesh)meshes.push({m,key:owner(mesh)})})
 const faces=m=>(m.geometry.index?.count??m.geometry.attributes.position.count)/3*(m.isInstancedMesh?m.count:1)
 evidence.resources=meshes.map(({m,key})=>{
   assert(!m.castShadow)
   return {key,name:m.name,material:m.material.name,faces:faces(m),instances:m.isInstancedMesh?m.count:1,
    bytes:m.isInstancedMesh?m.instanceMatrix.array.byteLength+(m.instanceColor?.array.byteLength||0):
     Object.values(m.geometry.attributes).reduce((v,a)=>v+a.array.byteLength,0)+(m.geometry.index?.array.byteLength||0)}
 })
 const stats=(group=rows,cam)=>{
    const groups={roost:[0,0],bower:[0,0],windward:[0,0]}
    const fr=cam?new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)):null
    if(visual.root.visible)for(const {mesh} of group)mesh.traverseVisible(m=>{
       if(!m.isMesh||(fr&&m.frustumCulled&&!fr.intersectsObject(m)))return
       const a=groups[owner(mesh)];a[0]++;a[1]+=faces(m)
    })
    return groups
 }
 const owners=()=>Object.entries(stats()).filter(([,v])=>v[0]).map(([k])=>k).concat(feature.visible?["cascade"]:[])
 assert.equal(new Set(meshes.map(o=>o.m)).size,10)
 assert.equal(feature.children.length,3)
 const shellRoots=[]
 scene.traverse(m=>{if(m.name==="m04d/cascade-shell")shellRoots.push(m)})
 assert.equal(shellRoots.length,1)
 evidence.shellRoots=shellRoots.length
 evidence.bus={steps:0,gate:{},cross:0,underAbove:0,aboveUnder:0}
 const checkpoint=(id,extra={})=>{
   feature.updateMatrixWorld(true);visual.root.updateMatrixWorld(true)
   const focus=m04tour.snapshot()
   const q={part,owner:leg(),hint:prompt(),activeTour:m04tour.active(),index:focus.index,ground:phys.grounded,
            eye:camera.position.toArray(),gap,angle:[io.read().yaw,io.read().pitch],
            colliders:phys.world.colliders.len(),bodies:phys.world.bodies.len(),
            gated:count(),surface:stats(),frustum:stats(rows,camera),...extra}
   log(id,q)
   persist()
 }
 post=dt=>{
   assert(!dialog.open)
   screenshotPose()
   const level=world.layer(game.p),underground=level==="L-1"||level==="L-2"
   m04d.draw(camera,2,underground,true,dt)
   if(m04tour.active())m04tour.observe(camera,dt,true)
   const names=owners(),bus=evidence.bus
   bus.steps++
   const label=level+"/"+(names.join("+")||"empty")
   bus.gate[label]=(bus.gate[label]||0)+1
   if(names.length>1)bus.cross++
   if(level!=="L-2"&&feature.visible)bus.underAbove++
   if(underground&&names.some(k=>k!=="cascade"))bus.aboveUnder++
   assert(!bus.cross&&!bus.underAbove&&!bus.aboveUnder)
   const s=runState(),which=leg(),hint=prompt()
   assert(!s.fallback&&!s.block&&s.railClear&&s.buffers.length===2&&s.buffers.every(Boolean)&&!game.swim)
   assert.equal(!!which,m04tour.active())
   const ds=hypot(game.p.x-last.x,game.p.z-last.z)
   if(!travelling){assert(ds<.14);integral+=ds}
   travelling=false;last.copy(game.p)
   if(hint!==previous){transitions.push({step:s.steps,part,owner:which,hint});previous=hint}
   trace.push([s.steps,part,...s.p,phys.grounded,io.read().keys.join("+"),level,which,s.buffers.map(Number).join(""),s.fallback])
 }
 const startButtons=()=>{
   assert(!dialog.open);el("map").click()
   assert(dialog.open&&el("title").textContent.startsWith("自由传送"))
   event("map")
 }
 const child=(el,id)=>el.children.findLast(n=>n.id===id)
 const listFor=()=>child(child(el("journey"),"mapPanel"),"wayList")
 const tap=(id)=>{
   const b=child(el("wayControls"),id)
   assert(b&&!b.disabled,id);b.click();event(id)
 }
 const switchLayer=layer=>{
   const tabs=el("layerNav").children.filter(b=>!!b.dataset.layer)
   assert(tabs.length===5)
   tabs.find(b=>b.dataset.layer===layer).click();event("layer",{layer})
 }
 const options=()=>{
   const list=listFor();assert(list&&list===el("wayList"))
   const panels={}
   for(const n of list.children){
     const tag=Object.keys(n.dataset||{}).find(k=>k.startsWith("m04"))
     if(tag){assert(!panels[tag]);panels[tag]=n}
   }
   const offered=Object.keys(panels).filter(t=>Object.values(tags).includes(t))
   assert(offered.length<=1)
   if(panels.m04Cascade)assert(world.layer(game.p)==="L-2"&&part!=="prism")
   if(world.layer(game.p).startsWith("L-"))assert(!panels.m04Roost&&!panels.m04Windward&&!panels.m04Bower)
   const summary=Object.fromEntries(Object.entries(panels).map(([k,v])=>[k,title(v.children[0])]))
   menus.push({...fn(),tabs:summary,canClear:!child(el("wayControls"),"wayClear").disabled})
   return panels
 }
 const openGuide=()=>{
   startButtons();tap("wayNavigate")
   assert(dialog.open&&el("title").textContent.startsWith("星图导航"))
   const m=options()
   assert(m.m04Tour)
   return m
 }
 const choice=(m,tag,words,expected)=>{
    const root=m[tag]
    assert(root,tag+" absent in "+Object.keys(m))
    const b=root.children.find(n=>n.onclick&&title(n).includes(words))
    assert(b&&!b.disabled,tag+":"+words+" in "+title(root))
    b.click()
    assert(!dialog.open)
    event("select",{tag,words})
    if(expected!==undefined)assert.equal(leg(),expected)
    else assert(m04tour.active())
 }
 const close=()=>{el("close").click();assert(!dialog.open);event("close")}
 const clear=()=>{tap("wayClear");assert(!m04tour.active()&&!wayfinding.target);close()}
 const tags={roost:"m04Roost",windward:"m04Windward",bower:"m04Bower",cascade:"m04Cascade"}
 const none=m=>assert(!Object.values(tags).some(k=>m[k]))
 const exclusive=(m,n)=>assert.deepEqual(Object.keys(tags).filter(k=>m[tags[k]]),[n])
 const travel=(area,layer,id,xz)=>{
   part=area
   startButtons();switchLayer(layer)
   const journey=el("journey"),dest=child(child(journey,"mapPanel"),"destinations")
   if(xz){
     const chart=child(journey,"atlas"),button=child(dest,"ws-land")
     assert(button.disabled);chart.pick(...xz);assert(!button.disabled)
   }
   const selected=child(dest,id);assert(selected&&!selected.disabled,id)
   const old=game.p.clone(),prior=leg()
   selected.click()
   if(dialog.open)throw Error(id+" rejected "+title(el("ws-travel-note")))
   assert(!m04tour.active()&&!wayfinding.target)
   assert(old.distanceTo(game.p)>5)
   event("travel",{id,layer,xz,prior,notice:labels.at(-1)})
   travelling=true;tick(32)
   assert.equal(world.layer(game.p),layer);assert(phys.grounded&&!rail.busy())
   checkpoint("arrive-"+area)
 }
 const keyLeg=(code,key,done,max=180)=>{
   const start=now(),startP=game.p.clone(),initial=integral
   io.key(key,true);event("down",{key})
   try{for(let n=0;n<max&&!done();n++)tick()}finally{io.key(key,false);event("up",{key})}
   assert(done(),code+" at "+game.p.toArray())
   legs.push({part,code,key,start,end:now(),metres:integral-initial,from:startP.toArray(),to:game.p.toArray()})
 }
 const waitUntil=(test,n=220)=>{
   for(let i=0;i<n&&!test();i++)tick()
   assert(test(),part+" unexpected "+JSON.stringify(fn()))
 }
 function focusBreak(){
   const count=suppressedSaves
   document.hidden=true;document.dispatchEvent(new Event("visibilitychange"))
   assert.equal(suppressedSaves,count+1)
   m04tour.observe(camera,1/60,false)
   document.hidden=false;document.dispatchEvent(new Event("visibilitychange"))
   event("visibilitychange",{adapter:"CPU DOM hidden and visible, save call suppressed"})
 }
 // Capture local mesh digests only. No canvas or renderer.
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
      counts[k]={triangles:values.length/21,sha256:sha(bytes)}
    }
    assert(counts.rock&&counts.brackets&&counts.bead)
    const out={scope:"Clipped triangle hashes only. No game capture, hero, HUD, transparency or pixels.",
       eye:view.toArray(),target:target.toArray(),FOV:camera.fov,aspect:camera.aspect,foot:game.p.toArray(),step:now(),
       angle:[io.read().yaw,io.read().pitch],counts,bead:dot.position.toArray(),localParts:touched.size}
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
 function legacy(tag,word,ownerName){
   const o=openGuide()
   none(o)
   if(!o[tag]){
     evidence.unavailable.push({tag,part,...fn()})
     close()
     return false
   }
   choice(o,tag,word,ownerName)
   tick(3)
   assert.equal(leg(),ownerName)
   checkpoint("legacy-"+ownerName)
   const m=openGuide()
   assert(m[tag])
   clear()
   assert(!m04tour.active())
   checkpoint("clear-"+ownerName)
   return true
 }
 function distances(){
   const probe=camera.clone(),sweep={}
   for(const key of ["roost","bower","windward"]){
     const group=rows.filter(it=>owner(it.mesh)===key),bounds=new T.Box3()
     group.forEach(r=>bounds.union(r.box))
     assert(!bounds.isEmpty())
     const readings=[]
     for(const [metres,quality,underground] of [[0,2,false],[38,2,false],[41,2,false],[60,2,false],[118,2,false],[0,2,true],[0,0,false],[30,0,false],[86,0,false]]){
       bounds.getCenter(probe.position)
       probe.position.z=bounds.max.z+metres
       m04d.draw(probe,quality,underground,true,0);assert(!feature.visible)
       const [batches,triangles]=stats(group)[key]
       readings.push({metres,quality,underground,batches,triangles})
     }
     sweep[key]=readings
   }
   evidence.lod=sweep
   for(const [x,y,z,underground] of [[215,95,208,false],[-113,-8,-93,true]]){
      probe.position.set(x,y,z)
      m04d.draw(probe,2,underground,true,0);assert(!feature.visible)
      const visible=stats()
      assert(Object.values(visible).every(([a,b])=>!a&&!b))
      evidence.outside.push({at:probe.position.toArray(),underground,visible})
   }
   m04d.draw(camera,2,world.layer(game.p).startsWith("L-"),true,0)
 }
 evidence.outside=[];evidence.unavailable=[]
 const summary="已收录 · 一滴过双檐"
 const mem=()=>[localStorage,sessionStorage].map(s=>Array.from({length:s.length},(_,i)=>s.key(i)).sort())
 const keys=mem()
 try{
  tick(18)
  checkpoint("spawn")
  const home=openGuide()
  exclusive(home,"bower");assert(home.m04Quay&&home.m04Tour)
  switchLayer("L-2");none(options());switchLayer("L0")
  choice(options(),"m04Quay","看茶罐，解灯谜","tea")
  tick(3);checkpoint("legacy-tea")
  choice(openGuide(),"m04Bower","沿花坡寻蓝蝶","bower")
  tick(3);checkpoint("guide-bower")
  const b=openGuide()
  assert(!b.m04Quay)
  choice(b,"m04Bower","结束逐蜜指引","")
  assert(!m04tour.active())
  choice(openGuide(),"m04Bower","沿花坡寻蓝蝶","bower")
  choice(openGuide(),"m04Tour","风梳双岩","meadow")
  tick(3);checkpoint("legacy-meadow")
  const six=openGuide()
  none(six);assert(!six.m04Quay)
  clear()
  choice(openGuide(),"m04Bower","沿花坡寻蓝蝶","bower")
  tick(3);assert.equal(leg(),"bower")
  // Keep this guide live during travel. The map's own landing must clear it.
  travel("fork","L-2","ws-land",[-106,-160])
  const panel=openGuide()
  exclusive(panel,"cascade");assert(panel.m04Cascade&&panel.m04Tour&&!panel.m04Prism&&!panel.m04Lake&&!panel.m04Quay)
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
  distances()
  assert(!dialog.open&&!m04tour.active())
  const dew=openGuide();exclusive(dew,"cascade")
  choice(dew,"m04Cascade","再访双檐","cascade")
  tick(3);assert.equal(leg(),"cascade")
  travel("roost","L0","ws-land",[-112.5419,-15.90782])
  for(const [name,start,stop] of [["roost","沿林径看双鸮","结束观鸮指引"],["windward","沿金环看偃松","结束风栖坡指引"]]){
   if(name==="windward")travel("windward","L+1","site-3")
   const panel=openGuide()
   exclusive(panel,name)
   choice(panel,tags[name],start,name)
   tick(4);assert.equal(leg(),name)
   checkpoint("guide-"+name)
   choice(openGuide(),tags[name],stop,"")
   assert(!m04tour.active())
  }
  travel("lake","L0","ws-land",[-15.5,75.5])
  assert(legacy("m04Lake","沿花岸看双鲤","lake"))
  travel("prism","L-1","ws-land",[-113.8,-93.2])
  assert(legacy("m04Prism","找守灯人的旧瓶","prism"))
  travel("revisit-fork","L-2","ws-land",[-106,-160])
  const revisit=openGuide()
  exclusive(revisit,"cascade")
  assert.equal(title(revisit.m04Cascade.children[0]),summary)
  close();checkpoint("retained")
  assert(!evidence.unavailable.length)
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
