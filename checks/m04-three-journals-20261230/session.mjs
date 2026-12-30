async function inspectMenu(){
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
 Object.assign(evidence,meta,{scope:"One CPU session. Two surface previews and one L-2 preview. Menu entry/exit and gates only, no route replay, mounted diagnostic map callbacks, original way menu, CaveGuide, WorldCore, actors and keys. Stand-in DOM including focus events and chart picker, no GPU or save. No Web or handset claim.",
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
 const rows=visual.items.filter(x=>/\/(roost|windward)-/.test(x.mesh.name))
 const owner=m=>m.name.match(/\/(roost|windward)-/)[1]
 assert.equal(rows.length,6)
 assert(!visual.items.some(x=>x.mesh.name.includes("bower-")))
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
    const groups={roost:[0,0],windward:[0,0]}
    const fr=cam?new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)):null
    if(visual.root.visible)for(const {mesh} of group)mesh.traverseVisible(m=>{
       if(!m.isMesh||(fr&&m.frustumCulled&&!fr.intersectsObject(m)))return
       const a=groups[owner(mesh)];a[0]++;a[1]+=faces(m)
    })
    return groups
 }
 const owners=()=>Object.entries(stats()).filter(([,v])=>v[0]).map(([k])=>k).concat(feature.visible?["cascade"]:[])
 assert.equal(new Set(meshes.map(o=>o.m)).size,7)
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
   assert(offered.length<=1&&!panels.m04Bower)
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
 const tags={roost:"m04Roost",windward:"m04Windward",cascade:"m04Cascade"}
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
   for(const key of ["roost","windward"]){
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
 const mem=()=>[localStorage,sessionStorage].map(s=>Array.from({length:s.length},(_,i)=>s.key(i)).sort())
 const keys=mem()
 try{
  // No actor movement in the probe pass. Each call advances a fresh, independent menu only.
  const oldGuide=await mod("preview/m04-tour/guide")
  const contracts=[]
  const contract=(name,word,level,point,station="",ridgePhase="idle",expected=true)=>{
    const before=JSON.stringify(runState()),live=JSON.stringify(m04tour.snapshot())
    const xyz=Object.freeze({x:point[0],y:point[1],z:point[2]})
    // Read-only menu fixtures. These strings never touch the world, the train or the live canvas.
    const view=Object.freeze(station?{m02DualActive:"m02.ridge-tide",m02CanBoard:"true",m02Station:station}:{})
    const isolated=oldGuide.makeTour(()=>level,view,{ridge:()=>ridgePhase,star:()=>false},()=>{})
    const ui=()=>{const node=document.createElement("div");isolated.menu(node,xyz,()=>{});return node.children[0]}
    const panel=ui()
    assert(panel.dataset.m04Tour)
    const find=(p,w)=>p.children.find(n=>n.onclick&&title(n).includes(w))
    const hit=find(panel,word)
    assert.equal(!!hit,expected,name+" contract")
    if(expected){
      hit.click();assert.equal(isolated.snapshot().leg,name)
      const leave=find(ui(),"结束指引")
      assert(leave);leave.click();assert(!isolated.active())
    }
    assert.equal(before,JSON.stringify(runState()));assert.equal(live,JSON.stringify(m04tour.snapshot()))
    contracts.push({name,word,level,point,station,ridgePhase,offered:!!hit,selectedAndEnded:!!hit})
  }
  const groundStart=[0,18.3,115],high=[-112.6071592,29.0568,-208.8988776],dock=[-90.02,-25.574,-198.24]
  contract("home","东坡绕行","L0",[-86,9.282,-87.55])
  contract("meadow","风梳双岩","L0",groundStart)
  contract("pass","归燕隘","L0",groundStart)
  contract("mines","巡矿环线","L0",groundStart)
  contract("up","去晒染坡","L-2",dock,"m02.tide-ledge.b")
  contract("dye","岩台晒染坡","L0",high,"","walking")
  contract("down","回潮汐廊","L0",high,"m02.silver-ridge.b")
  contract("return","返回风语草原","L-2",[-106,-26,-160])
  contract("up","去晒染坡","L-2",dock,"","idle",false)
  contract("down","回潮汐廊","L0",high,"","idle",false)
  contract("dye","岩台晒染坡","L0",high,"","idle",false)
  evidence.unit={scope:"Separate pure guide menu with fixed read-only arguments. No live vehicle or station interaction.",contracts}
  // The real tour chain uses the mounted map callbacks below.
  tick(18)
  checkpoint("spawn")
  const home=openGuide()
  none(home);assert(home.m04Quay&&home.m04Tour)
  switchLayer("L-2");none(options());switchLayer("L0")
  choice(options(),"m04Quay","看茶罐，解灯谜","tea")
  tick(3);checkpoint("legacy-tea")
  choice(openGuide(),"m04Tour","风梳双岩","meadow")
  tick(3);checkpoint("legacy-meadow")
  const six=openGuide()
  none(six);assert(!six.m04Quay)
  clear()
  for(const [word,name]of [["归燕隘","pass"],["巡矿环线","mines"]])assert(legacy("m04Tour",word,name))
  choice(openGuide(),"m04Quay","看茶罐，解灯谜","tea");tick(3)
  travel("fork","L-2","ws-land",[-106,-160])
  const panel=openGuide()
  exclusive(panel,"cascade");assert(panel.m04Tour&&!panel.m04Prism&&!panel.m04Lake&&!panel.m04Quay)
  switchLayer("L-1");none(options());switchLayer("L-2")
  choice(options(),"m04Cascade","沿北壁寻露","cascade")
  tick(4);checkpoint("guide-cascade")
  choice(openGuide(),"m04Cascade","结束寻露指引","")
  assert(!m04tour.active());checkpoint("clear-cascade")
  choice(openGuide(),"m04Cascade","沿北壁寻露","cascade")
  choice(openGuide(),"m04Tour","返回风语草原","return")
  tick(3);checkpoint("legacy-return")
  none(openGuide());clear()
  testLOD();distances()
  assert(!dialog.open&&!m04tour.active())
  choice(openGuide(),"m04Cascade","沿北壁寻露","cascade")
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
   assert(!m04tour.active());checkpoint("clear-"+name)
   choice(openGuide(),tags[name],start,name);tick(3)
  }
  travel("lake","L0","ws-land",[-15.5,75.5])
  assert(legacy("m04Lake","沿花岸看双鲤","lake"))
  travel("prism","L-1","ws-land",[-113.8,-93.2])
  assert(legacy("m04Prism","找守灯人的旧瓶","prism"))
  assert(!evidence.unavailable.length&&!legs.length)
  const saved=mem()
  const extra=saved.flatMap((xs,i)=>xs.filter(x=>!keys[i].includes(x)).map(x=>sha(x)))
  assert.deepEqual(extra,[sha("windstars.u01-g-copy-v2.wayfinding.1")])
  evidence.storage={extra,usesFreshAdapter:true,suppressedSaves}
  assert(!m04tour.active()&&!dialog.open)
  evidence.final=true
  persist()
  console.log("verified",now(),menus.length,contracts.length,gates.length,"no walk or browser")
 }catch(error){
  evidence.failure={name:error.name,reason:error.message.split("\n")[0].slice(0,140),...fn()}
  persist()
  throw error
 }
}
await inspectMenu()
