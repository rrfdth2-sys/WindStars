 // Appended to the signed-off CPU menu adapter. A single withHost call
 // runs this whole script. All route selections go through the installed UI.
 const meta=JSON.parse(here("id.json"))
 const visual=m04d.visual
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
 const persist=()=>flush("joint.json",evidence)
 const event=(action,extra={})=>actions.push({action,...fn(),...extra})
 const screenshotPose=()=>{
    const {yaw,pitch}=io.read()
    camera.rotation.set(-pitch,-yaw,0,"YXZ")
    target.copy(game.p);target.y+=1.46
    camera.getWorldDirection(back).negate()
    gap=Math.max(.09,lod.clearance(target,back,phys.ray(target,back,6.47))-.22)
    camera.position.copy(target).addScaledVector(back,gap)
    camera.updateMatrixWorld(true)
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
 const checkpoint=(id,extra={})=>{
   visual.root.updateMatrixWorld(true)
   const focus=m04tour.snapshot()
   const q={part,owner:leg(),hint:prompt(),activeTour:m04tour.active(),index:focus.index,ground:phys.grounded,
            eye:camera.position.toArray(),gap,angle:[io.read().yaw,io.read().pitch],
            colliders:phys.world.colliders.len(),bodies:phys.world.bodies.len(),
            gated:stats(),inView:stats(rows,camera),...extra}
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
 const none=m=>assert(!m.m04Roost&&!m.m04Bower&&!m.m04Windward)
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
 const stamps={roost:"已收录 · 月耳菌上的夜哨",windward:"已收录 · 风写在松梢",bower:"已收录 · 花粉渡风"}
 const tags={roost:"m04Roost",windward:"m04Windward",bower:"m04Bower"}
 function exclusive(m,name){
    assert.deepEqual(Object.values(tags).filter(t=>!!m[t]),[tags[name]])
 }
 const trips=[]
 evidence.trips=trips
 function trip(name){
   assert.equal(part,name)
   const tag=tags[name],stamp=stamps[name],startP=game.p.clone()
   const words={roost:"沿林径看双鸮",bower:"沿花坡寻蓝蝶",windward:"沿金环看偃松"}[name]
   const buttons=openGuide()
   exclusive(buttons,name)
   choice(buttons,tag,words,name)
   const startStep=now(),from=integral
   tick(6)
   assert.equal(leg(),name)
   const yaw=io.read().yaw,heading=new T.Vector3(sin(yaw),0,-cos(yaw))
   const along=()=>game.p.clone().sub(startP).dot(heading)
   const threshold={roost:4.05,bower:7.78,windward:5.18}[name]
   checkpoint("guide-"+name)
   keyLeg("approach","KeyW",()=>along()>=threshold)
   tick(name==="bower"?9:24)
   assert.equal(leg(),name)
   assert(phys.grounded&&gap>2.15)
   const view=game.p.toArray()
   checkpoint("watch-"+name)
   // Interrupt the owl's neck turn before it finishes. The visibility handler
   // must reset the partial dwell. A modal map also pauses the original guide.
   const breakAt=now()
   if(name==="roost"){
     const head=meshes.find(q=>q.m.name==="roost-mask").m
     const partial=head.rotation.y
     assert(partial>-.78&&partial<.35)
     focusBreak()
     assert.equal(head.rotation.y,-.78)
     tick(40)
     assert(!prompt().includes("两只林鸮"))
     waitUntil(()=>prompt().includes("两只林鸮"),40)
     assert(now()-breakAt>=58&&Math.abs(head.rotation.y-.35)<.0001)
     evidence.focus={breakAt,partial,recovered:now(),final:head.rotation.y}
   }else if(name==="windward"){
     const m=openGuide()
     assert(!title(m[tag]).includes("冰蓝星花"))
     close()
     tick(24)
     assert(!prompt().includes("步行导航里答题"))
     waitUntil(()=>prompt().includes("步行导航里答题"),40)
     const quiz=openGuide()
     assert(title(quiz[tag]).includes("冰蓝星花"))
     choice(quiz,tag,"金色长穗",name)
     tick(9)
     assert(prompt().includes("再看看"))
     checkpoint("try-again")
     waitUntil(()=>prompt().includes("步行导航里答题"),55)
     choice(openGuide(),tag,"冰蓝星花",name)
     tick(2)
     assert(prompt().includes("顺原路回圆心"))
   }else{
     waitUntil(()=>prompt().includes("蓝蝶起飞"),68)
     waitUntil(()=>prompt().includes("蓝蝶落在金盏"),140)
   }
   checkpoint("observed-"+name)
   const turn=now()
   keyLeg("return","KeyS",()=>along()<=.36,215)
   waitUntil(()=>prompt()===stamp,43)
   const collected=now()
   tick(22)
   checkpoint("returned-"+name)
   assert.equal(prompt(),stamp)
   assert(phys.grounded&&startP.distanceTo(game.p)<1.08)
   const metres=integral-from,finish=game.p.toArray()
   waitUntil(()=>!m04tour.active(),185)
   const m=openGuide()
   exclusive(m,name)
   assert(title(m[tag]).includes(stamp))
   close()
   checkpoint("readback-"+name)
   trips.push({name,startStep,start:startP.toArray(),view,turn,finish,collected,readback:now(),stamp,metres})
   persist()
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
   for(const key of Object.keys(tags)){
     const group=rows.filter(it=>owner(it.mesh)===key),bounds=new T.Box3()
     group.forEach(r=>bounds.union(r.box))
     assert(!bounds.isEmpty())
     const readings=[]
     for(const [metres,quality,underground] of [[0,2,false],[38,2,false],[41,2,false],[60,2,false],[118,2,false],[0,2,true],[0,0,false],[30,0,false],[86,0,false]]){
       bounds.getCenter(probe.position)
       probe.position.z=bounds.max.z+metres
       visual.draw(probe,quality,underground,0,1/60)
       const [batches,triangles]=stats(group)[key]
       readings.push({metres,quality,underground,batches,triangles})
     }
     sweep[key]=readings
   }
   evidence.lod=sweep
   for(const [x,y,z,underground] of [[215,95,208,false],[-113,-8,-93,true]]){
      probe.position.set(x,y,z)
      visual.draw(probe,2,underground,0,1/60)
      const visible=stats()
      assert(Object.values(visible).every(([a,b])=>!a&&!b))
      gates.push({at:probe.position.toArray(),underground,visible})
   }
   visual.draw(camera,2,world.layer(game.p).startsWith("L-"),0,1/60)
 }
 const under=()=>
    Object.keys(tags).every(k=>trips.find(t=>t.name===k))
 const storageKeys=()=>[localStorage,sessionStorage].map(s=>Array.from({length:s.length},(_,i)=>s.key(i)).sort())
 const keySet=storageKeys()
 evidence.unavailable=[]
 try{
   tick(22)
   checkpoint("spawn")
   const initial=openGuide()
   assert(initial.m04Bower&&initial.m04Quay&&!initial.m04Roost&&!initial.m04Windward)
   switchLayer("L+1");assert.deepEqual(Object.keys(options()),[])
   switchLayer("L0")
   choice(options(),"m04Quay","看茶罐，解灯谜","tea")
   tick(3)
   checkpoint("legacy-tea")
   choice(openGuide(),"m04Bower","沿花坡寻蓝蝶","bower")
   tick(3)
   const b=openGuide()
   assert(!b.m04Quay)
   choice(b,"m04Bower","结束逐蜜指引","")
   assert(!m04tour.active())
   choice(openGuide(),"m04Bower","沿花坡寻蓝蝶","bower")
   const six=openGuide()
   choice(six,"m04Tour","风梳双岩","meadow")
   tick(3)
   checkpoint("legacy-meadow")
   const meadow=openGuide()
   assert(!meadow.m04Bower&&!meadow.m04Quay)
   clear()
   choice(openGuide(),"m04Bower","沿花坡寻蓝蝶","bower")
   tick(3)
   // An active, uncollected walk must yield when a real landing succeeds.
   travel("roost","L0","ws-land",[-112.5419,-15.90782])
   trip("roost")
   const revisit=openGuide()
   choice(revisit,"m04Roost","再看林鸮","roost")
   choice(openGuide(),"m04Roost","结束观鸮指引","")
   assert(!m04tour.active())
   choice(openGuide(),"m04Roost","再看林鸮","roost")
   part="exit-corridor"
   keyLeg("exit","KeyS",()=>game.p.z> -13.55,78)
   tick(12)
   assert(!m04tour.active())
   none(openGuide());close()
   checkpoint("outside")
   travel("windward","L+1","site-3")
   trip("windward")
   choice(openGuide(),"m04Windward","重访风栖坡","windward")
   choice(openGuide(),"m04Windward","结束风栖坡指引","")
   travel("bower","L0","site-0")
   trip("bower")
   assert(under())
   // Existing entries are checked for activation, correct ownership and
   // cancellation. They are not reported as completed long walks.
   travel("lake","L0","ws-land",[-15.5,75.5])
   legacy("m04Lake","沿花岸看双鲤","lake")
   travel("prism","L-1","ws-land",[-113.8,-93.2])
   legacy("m04Prism","找守灯人的旧瓶","prism")
   for(const [name,layer,id,xz] of [
     ["roost","L0","ws-land",[-112.5419,-15.90782]],["windward","L+1","site-3"],["bower","L0","site-0"]]){
     travel("revisit-"+name,layer,id,xz)
     const list=openGuide()
     exclusive(list,name)
     assert(title(list[tags[name]]).includes(stamps[name]))
     close()
     checkpoint("retained-"+name)
   }
   distances()
   const finalKeys=storageKeys()
   evidence.persistedKeys={initialCounts:keySet.map(a=>a.length),lastCounts:finalKeys.map(a=>a.length),
     extraKeys:finalKeys.map((a,i)=>a.filter(k=>!keySet[i].includes(k)).length),
     addedTourKey:finalKeys.some(v=>v.some(k=>/roost|bower|windward|m04-tour|m04tour/i.test(k)))}
   evidence.suppressedSaves=suppressedSaves
   assert(!evidence.persistedKeys.addedTourKey)
   evidence.final=under()&&!evidence.unavailable.length&&!m04tour.active()&&!dialog.open
   persist()
   console.log("finished",evidence.final,now(),trips.map(t=>t.metres))
 }catch(error){
   evidence.failure={name:error.name,reason:error.message.split("\n")[0].slice(0,180),...fn()}
   persist()
   throw error
 }
}
await withHost(null,null,run,'tour')
