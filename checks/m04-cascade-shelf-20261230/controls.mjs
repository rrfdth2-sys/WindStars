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
 Object.assign(evidence,meta,{scope:"One CPU session, mounted diagnostic map callbacks, original way menu, CaveGuide, WorldCore, actors and keys. Stand-in DOM including focus events and chart picker, no GPU or save. No Web or handset claim.",
  beforeTour,afterTour,adapter:sha(here("bindings.ts")),trace,actions,menus,transitions,legs,gates,final:false})
 const persist=()=>flush("passage.json",evidence)
 const event=(action,extra={})=>actions.push({action,...fn(),...extra})
 // Extract the actual ordinary, on-foot following block. The dry survey
 // preceding this candidate used the older surface-only measuring camera
 // solely to survey wall and travel distances. Its eye is never a visual pass.
 let followFoot
 if(feature){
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
    if(followFoot){
      assert(!game.swim&&!rail.busy()&&!rail.mounted())
      const a=followFoot(1/60)
      gap=a.range;target.copy(a.target)
      evidence.follow.maxShoulder=Math.max(evidence.follow.maxShoulder,Math.abs(a.shoulder))
      camera.updateMatrixWorld(true)
      return
    }
    const {yaw,pitch}=io.read()
    camera.rotation.set(-pitch,-yaw,0,"YXZ")
    target.copy(game.p);target.y+=1.46
    camera.getWorldDirection(back).negate()
    gap=Math.max(.09,lod.clearance(target,back,phys.ray(target,back,6.47))-.22)
    camera.position.copy(target).addScaledVector(back,gap)
    camera.updateMatrixWorld(true)
 }
 const count=(obj=feature)=>{
    let batches=0,triangles=0
    obj?.traverseVisible(m=>{if(m.isMesh){batches++;triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3*(m.isInstancedMesh?m.count:1)}})
    return [batches,triangles]
 }
 const checkpoint=(id,extra={})=>{
   feature?.updateMatrixWorld(true)
   const focus=m04tour.snapshot()
   const q={part,owner:leg(),hint:prompt(),activeTour:m04tour.active(),index:focus.index,ground:phys.grounded,
            eye:camera.position.toArray(),gap,angle:[io.read().yaw,io.read().pitch],
            colliders:phys.world.colliders.len(),bodies:phys.world.bodies.len(),
            gated:count(),...extra}
   log(id,q)
   persist()
 }
 post=dt=>{
   assert(!dialog.open)
   screenshotPose()
   const level=world.layer(game.p),underground=level==="L-1"||level==="L-2"
   m04d.draw(camera,2,underground,true,dt)
   if(m04tour.active())m04tour.observe(camera,dt,true)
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
 const none=m=>assert(!m.m04Cascade)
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
