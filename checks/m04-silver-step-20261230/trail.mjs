 // Continuation of the reviewed diagnostic CPU adapter. The only player controls
 // are its actual menu callbacks and exported keyboard handlers.
 const {phase,...stamp}=JSON.parse(here("id.json"))
 Object.assign(evidence,{phase,...stamp,scope:"CPU WorldCore and Rapier. Real diagnostic travel and keyboard handlers in their shared view scope. Menu shim, fixed 60 Hz, no WebGL, save, trusted input or phone."})
 const isPeak=phase==="survey"||phase==="windward",owl=phase==="roost"
 const visual=m04d.visual
 const {terrainSurface}=await mod("cartography/ravine-habitat"),h=(x,z)=>terrainSurface(land.height,x,z)
 const camera=new T.PerspectiveCamera(53,800/450,.07,950),target=new T.Vector3(),back=new T.Vector3()
 let gap=0
 const cameraAt=()=>{
   const {yaw,pitch}=io.read()
   camera.rotation.set(-pitch,-yaw,0,"YXZ")
   target.copy(game.p);target.y+=1.46
   camera.getWorldDirection(back).negate()
   gap=Math.max(.09,lod.clearance(target,back,phys.ray(target,back,6.47))-.22)
   camera.position.copy(target).addScaledVector(back,gap)
   camera.updateMatrixWorld(true)
 }
 const sample=()=>({p:game.p.toArray(),eye:camera.position.toArray(),target:target.toArray(),gap,angle:[io.read().yaw,io.read().pitch],
   route:m04tour.active()?m04tour.hint(game.p,io.read().yaw):"",colliders:phys.world.colliders.len(),bodies:phys.world.bodies.len()})
 const history=[],trace=[]
 let last=game.p.clone(),moved=0
 post=dt=>{
   cameraAt()
   m04d.draw(camera,2,false,true,dt)
   if(m04tour.active())m04tour.observe(camera,dt,true)
   const s=runState()
   assert(!s.fallback&&!s.block&&s.buffers.every(Boolean)&&s.buffers.length===2&&!game.swim)
   const dx=game.p.x-last.x,dz=game.p.z-last.z
   const ds=Math.hypot(dx,dz)
   if(history.length&&ds<.35)moved+=ds
   last.copy(game.p)
   const route=m04tour.active()?m04tour.hint(game.p,io.read().yaw):""
   if(route!==history.at(-1)?.route)history.push({step:s.steps,route})
   trace.push([s.steps,...s.p,phys.grounded,io.read().keys.join("+"),s.active,...s.buffers.map(Number),s.fallback])
 }
 const clickMap=(layer,id)=>{
   el("map").click()
   assert(dialog.open&&el("title").textContent.startsWith("自由传送"))
   const tabs=el("layerNav").children.filter(b=>!!b.dataset.layer)
   assert(tabs.length===5)
   tabs.find(b=>b.dataset.layer===layer).click()
   const panel=el("journey").children.find(p=>p.id==="mapPanel")
   const dest=panel.children.find(p=>p.id==="destinations")
   if(owl)el("journey").children.find(p=>p.id==="atlas").pick(-112.5419,-15.90782)
   const selected=dest.children.find(p=>p.id===id)
   assert(selected&&!selected.disabled,id)
   selected.click()
   assert(!dialog.open,labels.at(-1))
   tick(32)
   assert.equal(world.layer(game.p),layer)
   assert(phys.grounded&&!rail.busy()&&!game.swim)
   log(id,{...sample(),toast:labels.at(-1)})
 }
 if(isPeak)clickMap("L+1","site-3")
 else if(owl)clickMap("L0","ws-land")
 else{tick(22);log("spawn",sample())}
 const base=game.p.clone(),yaw=io.read().yaw
 const fwd=new T.Vector3(Math.sin(yaw),0,-Math.cos(yaw)),right=new T.Vector3(Math.cos(yaw),0,Math.sin(yaw))
 const coord=(d,s)=>base.clone().addScaledVector(fwd,d).addScaledVector(right,s)
 const along=()=>game.p.clone().sub(base).dot(fwd)
 const mark=(id,more={})=>log(id,{...sample(),along:along(),...more})
 const leg=(key,to)=>{
   const was=along(),dir=key==="KeyW"?1:-1
   io.key(key,true)
   for(let j=0;j<180&&(along()-to)*dir<0;j++)tick()
   io.key(key,false);mark(key+" up")
   assert((along()-was)*dir>2,JSON.stringify([key,along(),to]))
 }
 const visiblePanel=()=>{
    const list=new UI()
    m04tour.pause()
    m04tour.menu(list,game.p,()=>{io.releaseControls()})
    return list.children.find(n=>n.dataset?.[owl?"m04Roost":isPeak?"m04Windward":"m04Bower"])
 }
 const title=n=>[n.textContent||"",...(n.children||[]).map(a=>typeof a==="string"?a:title(a))].join("")
 if(phase==="survey"){
   const survey=[]
   for(let d=5;d<12.01;d+=.5){
     const points=[]
     for(let s=-4;s<=4;s+=.5){
       const {x,z}=coord(d,s)
       points.push([x,z,h(x,z),land.height(x,z),phys.swordFloor(new T.Vector3(x,base.y+5,z),18,new T.Vector3())??null])
     }
     survey.push({forward:d,points})
   }
   flush("surface.json",survey)
 }else{
   assert(!m04tour.active())
   const entry=visiblePanel()
   assert(entry)
   mark("offer",{menu:title(entry)})
   entry.children[1].click()
   assert(m04tour.active())
   tick(6)
   mark("guide")
 }
 leg("KeyW",isPeak?5.18:owl?4.05:7.78)
 tick(24)
 assert(phys.grounded&&gap>2.15)
 mark("view")
 const viewed=game.p.clone()
 if(isPeak)assert(Math.abs(yaw-Math.atan2(-130,-142))<1e-6&&io.read().pitch===.43)
 const finish=()=>{Object.assign(evidence,{history,moved,trace});flush("route.json",evidence)}
 const localItems=visual.items.filter(it=>it.mesh.name.includes(owl?"/roost-":isPeak?"/windward-":"/bower-"))
 const candidates=[]
 for(const it of localItems)it.mesh.traverse(m=>{if(m.isMesh)candidates.push(m)})
 const faces=m=>(m.geometry.index?.count??m.geometry.attributes.position.count)/3*(m.isInstancedMesh?m.count:1)
 const active=()=>{
   let batches=0,triangles=0
   if(visual.root.visible)for(const it of localItems)it.mesh.traverseVisible(m=>{if(m.isMesh){batches++;triangles+=faces(m)}})
   return {batches,triangles}
 }
 const geometry=new Set()
 evidence.assets=candidates.map(m=>{
   const g=m.geometry,shared=!!m.isInstancedMesh||geometry.has(g)
   geometry.add(g)
   assert(!m.castShadow)
   return {name:m.name,material:m.material.name,triangles:faces(m),instances:m.isInstancedMesh?m.count:1,
     vertexBytes:shared?0:Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,0)+(g.index?.array.byteLength||0),
     instanceBytes:m.isInstancedMesh?m.instanceMatrix.array.byteLength+(m.instanceColor?.array.byteLength||0):0}
 })
 const auditLod=()=>{
   const counts=[]
   const probe=camera.clone(),bounds=new T.Box3()
   for(const it of localItems)bounds.union(it.box)
   const anchor=bounds.getCenter(new T.Vector3())
   // Never displace the player, only evaluate the visual's distance predicates.
   for(const [range,quality,underground] of [[0,2,false],[38,2,false],[41,2,false],[60,2,false],[118,2,false],[0,2,true],[0,0,false],[30,0,false],[86,0,false]]){
     probe.position.copy(anchor);probe.position.z=bounds.max.z+range
     visual.draw(probe,quality,underground,0,1/60)
     counts.push({range,quality,underground,...active()})
   }
   visual.draw(camera,2,false,0,1/60)
   evidence.lod=counts
   assert(!counts[4].batches&&!counts[5].batches&&!counts.at(-1).batches)
   assert.deepEqual(active(),{batches:counts[0].batches,triangles:counts[0].triangles})
 }
 const updateGeometry=()=>{
   lod(camera,2,false)
   eco(camera.position.x,camera.position.z,2)
   grass(camera.position.x,camera.position.z,2,camera.position.y,1)
   scene.updateMatrixWorld(true)
 }
 // Coverage counts only. This never reads or creates an image.
 const coverage=()=>{
   const projected=new T.Vector3(),v=new T.Vector3()
   const eye=camera.position,foot=game.p
   const project=p=>{
     const t=projected.copy(p).project(camera)
     return [(1+t.x)*400,(1-t.y)*225,t.z]
   }
   const probes=owl?[["adult",candidates.find(m=>m.name==="roost-mask"),0,750],
    ["chick",candidates.find(m=>m.name.includes("/roost-fork/")),2536,3286]]:
    [["perch",candidates.find(m=>m.name.includes("/bower-swallowtail/")),0,null]]
   const src=[],tally={sway:0,softness:0}
   scene.traverseVisible(m=>{
     const g=m.geometry,a=g?.attributes
     if(!a?.sway&&!a?.softness)return
     const kind=a.sway?"sway":"softness",p=a.position
     const end=Math.min(g.drawRange.start+g.drawRange.count,g.index?.count??p.count)
     for(let i=g.drawRange.start;i<end;i+=3){
       const idx=j=>g.index?g.index.getX(j):j
       v.fromBufferAttribute(p,idx(i)).applyMatrix4(m.matrixWorld)
       if(v.distanceToSquared(eye)>15*15||Math.abs(v.y-foot.y)>6.5)continue
       const tri=[i,i+1,i+2].map(j=>[...new T.Vector3().fromBufferAttribute(p,idx(j)).applyMatrix4(m.matrixWorld).toArray(),a[kind].getX(idx(j))])
       src.push([kind,tri]);tally[kind]++
     }
   })
   const {sin,cos,min,max}=Math
   const bend=([x,y,z,w],kind,t)=>{
     if(kind==="sway"){
       x+=w*(.07*sin(x*1.3+z*.7+t*2.5)+.12*sin(z*.52+t*2))
       const u=x-foot.x,v=z-foot.z,b=w*.29*max(0,1-Math.hypot(u,v)*.65)*max(0,1-Math.abs(y-foot.y)*.5)
       x+=u*b;z+=v*b
       const r=min(1,max(0,(Math.hypot(x-eye.x,y-eye.y,z-eye.z)-.33)/.85))
       y-=w*.58*(1-r*r*(3-2*r))
     }else{x+=w*.069*sin(z+t*2.4);z+=w*.033*cos(x+t)}
     return project(v.set(x,y,z))
   }
   function sampleProbe([label,m,start,end]){
     const p=m.geometry.attributes.position
     assert(!m.geometry.index)
     const tri=[]
     for(let i=3*start;i<(end?3*end:p.count);i+=3)tri.push([i,i+1,i+2].map(j=>project(v.fromBufferAttribute(p,j).applyMatrix4(m.matrixWorld))))
     const pts=tri.flat(),xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1])
     const x0=max(0,Math.floor(min(...xs))),y0=max(0,Math.floor(min(...ys))),x1=min(800,Math.ceil(max(...xs))),y1=min(450,Math.ceil(max(...ys)))
     assert(x1>x0&&y1>y0&&pts.every(q=>q[2]>-1&&q[2]<1))
     const w=x1-x0,h=y1-y0
     const buf=()=>new Float64Array(w*h).fill(2)
     function fill(a,[[x,y,z],[b,c,d],[e,g,k]]){
       const l=max(x0,Math.floor(min(x,b,e))),r=min(x1,Math.ceil(max(x,b,e)))
       if(r<=l)return
       const lo=max(y0,Math.floor(min(y,c,g))),hi=min(y1,Math.ceil(max(y,c,g)))
       const det=(c-g)*(x-e)+(e-b)*(y-g)
       if(hi<=lo||Math.abs(det)<1e-10||min(z,d,k)<-1||max(z,d,k)>1)return
       for(let j=lo;j<hi;j++)for(let i=l;i<r;i++){
         const u=((c-g)*(i+.5-e)+(e-b)*(j+.5-g))/det,vv=((g-y)*(i+.5-e)+(x-e)*(j+.5-g))/det
         if(u<0||vv<0||u+vv>1)continue
         const a0=(j-y0)*w+i-x0
         a[a0]=min(a[a0],u*z+vv*d+(1-u-vv)*k)
       }
     }
     const head=buf();for(const t of tri)fill(head,t)
     const hits=[];head.forEach((z,i)=>{if(z<1)hits.push(i)})
     assert(hits.length>5)
     const count=[]
     for(let j=0;j<48;j++){
       const cover=buf(),time=j*Math.PI/12
       for(const [kind,t] of src)fill(cover,t.map(a=>bend(a,kind,time)))
       count.push(hits.filter(i=>cover[i]>head[i]).length)
     }
     return {label,rect:[x0,y0,x1,y1],faces:tri.length,silhouette:hits.length,uncovered:count,minFraction:min(...count)/hits.length}
   }
   evidence.coverage={scope:"800x450 FOV53. Only stock sway + softness against projected animal geometry. 48 wind phases, dt=pi/12, no gust. No E09 tree, actor, HUD, other occluders or GPU pipeline.",tally,probes:probes.map(sampleProbe)}
 }
 tick(owl?72:134)
 mark("observe")
 assert(sample().route.includes(owl?"两只林鸮":"蓝蝶落在金盏"))
 updateGeometry();coverage();auditLod()
 leg("KeyS",.36)
 tick(32)
 mark("back")
 assert(phys.grounded&&base.distanceTo(game.p)<1.08)
 assert(sample().route.includes(owl?"已收录 · 月耳菌上的夜哨":"已收录 · 花粉渡风"))
 const stampText=sample().route
 tick(175)
 assert(!m04tour.active())
 const recorded=title(visiblePanel())
 assert(recorded.includes(stampText))
 mark("reopen",{menu:recorded})
 finish()
}
await withHost(null,null,run,'tour')
