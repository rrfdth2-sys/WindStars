// Run the actual compiled boot, input, fixed steps, terrain and scene updates. No display/GPU estimate.
import {readFileSync as read,readdirSync,lstatSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {loadavg} from 'node:os'
const [root,addon,output]=process.argv.slice(2).map(v=>resolve(v))
const cpu=()=>{const u=process.threadCpuUsage();return u.user+u.system},us=()=>performance.now()*1000
const hash=x=>createHash('sha256').update(x).digest('hex'),dig=x=>hash(JSON.stringify(x))
const m=JSON.parse(read(join(root,'trace-build.json')))
const web=join(root,'web')
const files=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
 const f=join(web,name)
 assert(!lstatSync(f).isSymbolicLink())
 if(!lstatSync(f).isFile())return []
 const buf=read(f)
 return [{name,bytes:buf.length,sha256:hash(buf)}]
})
assert.equal(m.observed,dig(files));assert.equal(files.length,101)
const entry=files.filter(x=>x.name.startsWith('assets/index-')&&x.name.endsWith('.js'))
assert.equal(entry.length,1)
const runId=process.argv[5]
assert(['A1','B','A2'].includes(runId))
assert.equal(m.mode,'s43')
const candidate=runId==='B'
if(candidate)globalThis.__wsStatic876=true
assert.equal(m.source,'9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3')
assert.equal(m.raw,'df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e')
const prev=pathToFileURL(resolve(process.argv[6]))
const raw=read(prev,'utf8')
assert.equal(hash(raw),'c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086')
const {host}=await import(prev.href),env=host(root)
// Match the stock launcher's explicit HTTP 204 probe (no installed overlay).
const baseFetch=globalThis.fetch
let probes=0
globalThis.fetch=async(req,opts)=>{
 const url=new URL(typeof req==='string'?req:req.url??req,location.href)
 if(url.href==='https://appassets.androidplatform.net/__windstars_installed_build.json'){
  probes++
  return new Response(null,{status:204})
 }
 return baseFetch(req,opts)
}
const tick=()=>new Promise(setImmediate),rn=Math.round

assert.equal(runId,'A1')
let prod
globalThis.__mounted876=e=>{prod=e}
globalThis.__time876=globalThis.__deck=()=>{}
async function run(){
 await import(pathToFileURL(join(web,entry[0].name)).href)
 await globalThis.__boot
 env.raf(__snap().last)
 for(let i=0;i<260&&document.body.dataset.ready!=='1';i++){await tick();if(globalThis.failBoot)throw globalThis.failBoot}
 assert.equal(document.body.dataset.ready,'1')
 console.log('ready',probes,env.errors)
 env.id('settings').click()
 const high=env.id('quality'),adaptive=env.id('adaptive')
 if(high.selectedIndex!==2){high.selectedIndex=2;high.onchange(new Event('change'))}
 if(adaptive.checked)adaptive.click()
 env.id('close').click()
 env.raf(Math.ceil(__snap().last)+100)
 console.log('high',probes,env.errors,__snap().quality)
 assert(!env.errors.length&&probes===1&&__snap().quality===2&&__snap().resolution===1)
 assert(prod&&prod.names.size===993&&prod.o.world===__snap().phys.world)
 const {R,T,railFrame}=prod,V=T.Vector3,Q=T.Quaternion
 const axis=new Q().setFromAxisAngle(new V(1,0,0),Math.PI/2),down=new V(0,-1,0)
 const idQ=new Q(),cube=R.ColliderDesc.cuboid
 const toPose=c=>[c.translation().x,c.translation().y,c.translation().z,c.rotation().x,c.rotation().y,c.rotation().z,c.rotation().w]
 const asV=p=>new V(p.x,p.y,p.z)
 const asQ=q=>new Q(q.x,q.y,q.z,q.w).normalize()
 const round=x=>+x.toFixed(8)
 function isolated(flag){
  // Separate native binding, real curves and production installer. No pilot extension or route publication.
  const world=new R.World(new V(0,-9.81,0)),scene=new T.Scene(),canvas={dataset:{}}
  world.timestep=1/60
  let shot
  globalThis.__mounted876=e=>{shot=e}
  if(flag)globalThis.__wsStatic876=true
  const inst=prod.mountS43InG({...prod.o,world,scene,canvas,pilot:undefined})
  delete globalThis.__wsStatic876
  world.updateSceneQueries()
  const {names,at,native,joinM:J,profiles876:fits}=shot
  const fixed=new Map(),lower=new Map(),protectedParts=[]
  for(const [h,label] of names){
   const c=world.colliders.get(h),key=label.slice('m02.s43.'.length)
   assert(c.isValid()&&!c.isSensor()&&c.isEnabled())
   if(!c.parent())fixed.set(key,c)
   if(/^(stock|main|west)\.-?1\.0\.(121|154)\./.test(key))lower.set(key,c)
   else protectedParts.push([key,toPose(c),Object.values(c.halfExtents()),c.parent()?.bodyType()??null])
  }
  assert.equal(native.rows.length,192);assert.equal(fixed.size,flag?464:800)
  assert.equal(lower.size,flag?188:524)
  const record=()=>[native.stage,inst.choice.view(),native.observe(),dig(native.rows.map(e=>toPose(e.c))),toPose(native.pin)]
  const meshState=()=>dig(scene.children[0].children.map(t=>[t.position.toArray(),t.quaternion.toArray(),t.scale.toArray(),t.material.color.getHex(),t.visible,t.castShadow,t.receiveShadow,t.layers.mask]))
  function frame(r,d){return railFrame(r&&d>=0?shot.west.at(d):prod.o.stock.at(J+d))}
  return {world,scene,canvas,inst,at,frame,native,J,fits,fixed,lower,protectedParts,record,meshState,names}
 }
 const A=isolated(false),B=isolated(true)
 console.log('mounted',A.fixed.size,B.fixed.size,A.lower.size,B.lower.size)
 assert.deepEqual(A.protectedParts,B.protectedParts);assert.equal(A.meshState(),B.meshState())
 const report={source:m.source,raw:m.raw,observed:m.observed,pilotInBoot:!!prod.o.pilot,isolatedPilot:false,
  protected:A.protectedParts.length,protectedSha:dig(A.protectedParts),baseVisual:A.meshState(),nameCounts:[A.names.size,B.names.size]}
 // Inspect the installed Float32 shapes, not the inputs to the fit.
 let inside=0,clearance=Infinity,growth=[-1,-1,-1],unchanged=0
 const tags=c=>[c.isEnabled(),c.isSensor(),c.collisionGroups(),c.solverGroups(),c.activeCollisionTypes(),c.activeHooks(),c.activeEvents(),c.friction(),c.restitution(),c.contactSkin(),c.parent()===null]
 const counts={},corners=[]
 for(const [k,c] of A.lower){
  const g=B.fits.get(k),b=B.lower.get(g?.id??k)
  assert.deepEqual(tags(c),tags(b))
  const head=k.split('.')[0],ch=counts[head]??={original:0,shared:0,kept:0,proxies:0}
  ch.original++
  const p=asV(c.translation()),q=asQ(c.rotation()),half=asV(c.halfExtents())
  if(!g){
   assert.deepEqual(toPose(c),toPose(b));assert.deepEqual(c.halfExtents(),b.halfExtents())
   unchanged++;ch.kept++;continue
  }
  ch.shared++
  if(k===g.members[0].id)ch.proxies++
  const offset=asV(b.translation()),turn=asQ(b.rotation()).invert(),h=asV(b.halfExtents())
  for(const i of [-1,1])for(const j of [-1,1])for(const z of [-1,1]){
   const y=new V(i*half.x,j*half.y,z*half.z).applyQuaternion(q).add(p).sub(offset).applyQuaternion(turn)
   const margin=Math.min(h.x-Math.abs(y.x),h.y-Math.abs(y.y),h.z-Math.abs(y.z))
   if(margin>=0)inside++
   clearance=Math.min(clearance,margin);corners.push(margin)
  }
  for(const [i,measure] of [2*h.x-g.members.reduce((s,a)=>s+a.span,0),2*(h.y-half.y),2*(h.z-half.z)].entries())growth[i]=Math.max(growth[i],measure)
 }
 assert.equal(inside,3584);assert.equal(unchanged,76)
 report.geometry={counts,inside,clearance,growth,sha:dig(corners),unchanged}
 console.log('geometry',report.geometry)

 const {phys}=__snap(),walk=new R.Capsule(.56,.30),stand=new R.Capsule(.545,.289)
 const views=[A,B].map(({world})=>({world,capsule:undefined,fixedRotation:idQ,railCameraBall:new R.Ball(.14)}))

 // Additional contact diagnostics. Keep unfiltered results, including overlap at t=0.
 const eyes=[],mismatch=[],trackWitness=[]
 function examine(reach,dir,name){
  const row=views.map(ctx=>{
   const h=ctx.world.castShape(reach,idQ,dir,walk,.012,.7,true)
   return [h?.time_of_impact??null,h?.collider]
  })
  if(Math.abs(row[0][0]-row[1][0])<.01)return
  const detail=[A,B].map((e,j)=>{
   const near=[]
   for(const [h,k] of e.names){
    const c=e.world.colliders.get(h),v=c.contactShape(walk,reach,idQ,.020)
    if(v)near.push([k,v.distance])
   }
   near.sort((a,b)=>a[1]-b[1])
   const actual=e.world.intersectionWithShape(reach,idQ,walk)
   const a=row[j]
   return {hit:e.names.get(a[1]?.handle),t:a[0],overlap:!!actual,count:near.length,near:near.slice(0,6)}
  })
  eyes.push({name,detail})
 }
 function crossing(flag,sign){
  const src=new phys.constructor(),world=src.world
  let shot
  globalThis.__mounted876=e=>{shot=e}
  if(flag)globalThis.__wsStatic876=true
  prod.mountS43InG({...prod.o,world,scene:new T.Scene(),canvas:{dataset:{}},pilot:undefined})
  delete globalThis.__wsStatic876
  world.updateSceneQueries()
  assert.equal(shot.names.size,flag?657:993)
  const item=eyes[0]
  const label=item.name.split(':')[0],piece=A.lower.get(label)
  const n=new V(0,0,sign).applyQuaternion(asQ(piece.rotation())),p=asV(piece.translation()).addScaledVector(n,piece.halfExtents().z+.6)
  const oldCenter=p.clone()
  src.stream(p);world.updateSceneQueries()
  p.y=src.surface(p.x,p.y,p.z)
  const usable=src.canStand(p)
  const deltaCenter=p.y+.89-oldCenter.y
  if(!usable){world.free();return {sign,usable,deltaCenter}}
  src.warp(p)
  const direction=new V(-n.x,0,-n.z).normalize()
  const origin=p.clone(),points=[]
  let vy=0
  // Actual Physics.move and controller with nominal velocity input. No synthetic key presses.
  for(let i=0;i<45;i++){
   vy-=18/60
   const v=direction.clone().multiplyScalar(i<8||i>=37?0:3.1)
   v.y=vy
   src.move(p,v,i/60)
   vy=v.y
   const support=src.swordFloor(p.clone().add(new V(0,.03,0)),.34,new V())
   const center=src.capsule.translation()
   const overlap=!!world.intersectionWithShape(center,idQ,walk,undefined,undefined,src.capsule)
   points.push([p.x,p.y,p.z,+src.grounded,+src.wall,+overlap,+(support!==undefined)])
  }
  world.free()
  return {sign,usable,deltaCenter,distance:p.clone().sub(origin).dot(direction),grounded:points.filter(x=>x[3]).length,
    walls:points.filter(x=>x[4]).length,overlaps:points.filter(x=>x[5]).length,sword:points.filter(x=>x[6]).length,steps:points.length,sha:dig(points),points}
 }

 function faces(){
  const audit={},traces=[],errors=[]
  function pair(kind,label,results,tolerance){
   let t=audit[kind]??={tests:0,originalHits:0,trialHits:0,lost:0,gained:0,drift:0,maxMetres:0}
   t.tests++
   const [a,b]=results,miss=a!==null&&b===null,extra=a===null&&b!==null
   if(a!==null)t.originalHits++
   if(b!==null)t.trialHits++
   if(miss)t.lost++
   if(extra)t.gained++
   const delta=a!==null&&b!==null?Math.abs(a-b):0
   t.maxMetres=Math.max(t.maxMetres,delta)
   if(delta>tolerance)t.drift++
   if((miss||extra||delta>tolerance)&&errors.length<12)errors.push([kind,label,a,b])
   traces.push([kind,label,a,b])
  }
  const up=new V(0,1,0)
  let directCamera=0,firstLower=0
  for(const [k,c] of A.lower){
   const p=asV(c.translation()),q=asQ(c.rotation()),half=c.halfExtents()
   for(const z of [-1,1]){
    const n=new V(0,0,z).applyQuaternion(q),face=p.clone().addScaledVector(n,half.z),dir=n.clone().negate()
    const start=face.clone().addScaledVector(n,.37),name=k+':'+z
    const side=A.world.castShape(start,idQ,dir,new R.Ball(.14),.014,.47,true)
    if(side?.collider===c&&side.time_of_impact>0)directCamera++
    if(side&&A.names.get(side.collider.handle)?.match(/^m02\.s43\.(stock|main|west)\.-?1\.0\.(121|154)\./))firstLower++
    pair('camera',name,views.map(ctx=>{
     const d=phys.railCameraRoom.call(ctx,start,dir,.47)
     return d===.47?null:d
    }),.01)
    const reach=face.clone().addScaledVector(n,.60)
    examine(reach,dir,name)
    pair('capsuleSide',name,views.map(ctx=>ctx.world.castShape(reach,idQ,dir,walk,.012,.7,true)?.time_of_impact??null),.01)
    // Sample just inside the original running-side lip of every steel piece.
    // An exterior support face can be exposed below the narrower rail head.
    for(const x of [-.95,0,.95]){
     const top=new V(half.x*x,half.y,half.z*.94*z).applyQuaternion(q).add(p)
     const eye=top.clone().addScaledVector(up,.03),source=top.clone().addScaledVector(up,.92)
     pair('sword',name+':'+x,views.map(ctx=>phys.swordFloor.call(ctx,eye,.34,new V())??null),.01)
     if(x)continue
     pair('stand',name,views.map(ctx=>ctx.world.intersectionWithShape(source,idQ,stand)?null:1),0)
     pair('capsuleDown',name,views.map(ctx=>ctx.world.castShape(source,idQ,down,walk,.012,.31,true)?.time_of_impact??null),.01)
    }
   }
  }
  return {audit,firstLower,directCamera,errors,checks:traces.length,sha:dig(traces)}
 }
 report.faces=faces();console.log('faces',report.faces.audit,report.faces.errors.slice(0,3))
 function routeCheck(e,r){
  const {world,at,frame,names}=e
  const wheel=new R.Cylinder(.131/2,.16),flange=new R.Cuboid(.014,.022,.013)
  let supported=0,tests=0,flangeHit=0,maxDrop=0,other=0
  const seq=[],labels=[],hist={},witness=[]
  // Check both lips and every former joint in the fixed stock, on both hands.
  const ds=new Set([-.004,0,.004,4.996,5,5.004])
  for(let i=0;i<=648;i++)ds.add(-4.6+i*13.4/648)
  for(const [k,c] of A.lower){
   if(!k.startsWith('stock.')&&!k.startsWith(r?'west.':'main.'))continue
   if(!k.includes('.0.121.')||!k.includes('.1.0.121.'))continue
   const j=+k.split('.').at(-1)
   const edge=prod.o.old.edges.find(x=>x.id===e.inst.cutEdge)
   const origin=e.J-prod.o.offsetM
   const a=k.startsWith('stock.')?edge.s0-origin:5.004
   const b=k.startsWith('stock.')?-.004:r?9:edge.s1-origin
   ds.add(a+(b-a)*j/Math.ceil((b-a)/.1))
  }
  const filter=c=>names.get(c.handle)?.includes('.0.19.')===true
  for(const d of [...ds].sort((a,b)=>a-b)){
   const branch=d<0?0:r,f=frame(branch,d)
   for(const hand of [-1,1]){
    const center=at(branch,d,.366,hand).addScaledVector(f.u,.004)
    const hit=world.castShape(center,f.q.clone().multiply(axis),f.u.clone().negate(),wheel,0,.008,true,undefined,undefined,undefined,undefined,filter)
    const first=world.castShape(center,f.q.clone().multiply(axis),f.u.clone().negate(),wheel,0,.008,true)
    if(!first||!filter(first.collider))other++
    const own=world.castShape(center,f.q.clone().multiply(axis),f.u.clone().negate(),wheel,0,.008,true,undefined,undefined,e.cart)
    const classify=h=>!h?'none':h.collider===e.cart?'self':filter(h.collider)?'head':names.get(h.collider.handle)??'unknown'
    const type=classify(first),track=classify(own)
    const key=type+'/'+track
    hist[key]=(hist[key]??0)+1
    labels.push([round(d),hand,type,track,own?.time_of_impact??null])
    tests++
    if(hit){supported++;maxDrop=Math.max(maxDrop,hit.time_of_impact-.004)}
    const p=at(branch,d,.18,hand).addScaledVector(f.right,-hand*.057)
    const clash=!!world.intersectionWithShape(p,f.q,flange,undefined,undefined,undefined,undefined,c=>names.has(c.handle))
    if(clash){flangeHit++;witness.push([round(d),hand])}
    seq.push([d,hand,!!hit,!!first&&filter(first.collider),clash])
   }
  }
  trackWitness.push({r,hist,flangeSha:dig(witness),labels})
  return {tests,supported,maxDrop,other,flangeHit,sha:dig(seq)}
 }

 function exercise(e){
  const {world:w,inst,at,frame,native,J,record,meshState,names}=e
  const actor=w.createCollider(R.ColliderDesc.cuboid(1.2,.36,.65))
  e.cart=actor
  const driver={s:J-2.15,v:0,arm:'brake',body:actor}
  const stage=[],history=[],timing=[],journal=[],phaseHits=[]
  function place(d){
   const f=frame(0,d)
   actor.setTranslation(at(0,d,.72,0));actor.setRotation(f.q)
   driver.s=J+d
   w.updateSceneQueries()
  }
  const activity=()=>dig(native.rows.map(r=>toPose(r.c)))
  const lowerFilter=c=>e.lower.has(names.get(c.handle)?.slice('m02.s43.'.length))
  const tick43=(read=()=>{})=>{
   inst.update(1/60,driver)
   const row=JSON.parse(e.canvas.dataset.m02S43),status=inst.choice.view()
   if(stage.at(-1)!==row.stage)stage.push(row.stage)
   if(row.stage!=='dock'){
    assert(!status.authorized)
    assert.equal(inst.ask(J-2.15,J+.5,'main').blockerId,'s43.native-pin-or-support')
   }
   read(row,status)
   w.step();w.updateSceneQueries()
   history.push(record());timing.push(meshState())
   const contacts=[]
   for(const {c} of native.rows){
    const h=w.intersectionWithShape(c.translation(),c.rotation(),c.shape,undefined,undefined,undefined,undefined,lowerFilter)
    if(h)contacts.push(names.get(c.handle))
   }
   phaseHits.push(contacts)
   return row
  }
  // Same .26 m subspans, loaded bank chassis, filtering and swept-then-terminal
  // queries as m02-world-ride. This fixture omits route-specific remote gates.
  const lower=.44-.14/2-.018,center=(2.56+lower)*.5
  const chassis=new R.Cuboid(1.70,(2.56-lower)/2,1.145)
  const solid=c=>c!==actor&&c.isEnabled()&&!c.isSensor()
  const xyz=f=>f.p.clone().addScaledVector(f.u,center)
  let late
  function clearance(a,b){
   const length=Math.abs(b-a),n=Math.max(1,Math.ceil(length/.26))
   let prev=railFrame(inst.choice.routeAt(a))
   for(let i=1;i<=n;i++){
    const f=railFrame(inst.choice.routeAt(a+(b-a)*i/n))
    const p=xyz(prev),q=xyz(f)
    const hit=w.castShape(p,prev.q,q.clone().sub(p),chassis,.022,1,true,undefined,undefined,undefined,undefined,solid)
    const c=hit?.collider??w.intersectionWithShape(q,f.q,chassis,undefined,undefined,undefined,undefined,solid)
    if(c)return {blockerId:c===late?'late':c.handle===inst.endBuffer?'end':'other',freeM:length*(i-1+(hit?.time_of_impact??0))/n}
    prev=f
   }
   return {freeM:length,blockerId:null}
  }
  inst.bind(clearance)
  const lead=()=>inst.ask(J-2.15,J+.5,'main')
  const current=()=>inst.choice.view()
  place(-2.15);tick43();tick43()
  assert(current().authorized&&current().selected==='main'&&native.observe().railProved)
  assert.equal(lead().blockerId,'s43.stop-select')
  driver.arm='power';tick43()
  assert(!inst.select('west'));driver.arm='brake';tick43()
  place(2.5);tick43()
  assert(native.observe().occupied&&!inst.select('west'))
  assert.equal(inst.choice.safeProbe(J-2.15,J+.5,'main').blockerId,'s43.unowned-occupancy')
  journal.push(['occupied-at-dock',history.length])
  place(-2.15);tick43()
  const route=[routeCheck(e,0)]
  assert(inst.select('west'))
  let pause=0
  for(let i=0;i<80;i++){
   const row=tick43()
   if(i===14){
    assert(row.stage==='move')
    const p=activity()
    place(2.5)
    for(let j=0;j<3;j++){
     const stop=tick43()
     assert(stop.read.occupied&&stop.stage==='move'&&!current().authorized&&activity()===p);pause++
    }
    journal.push(['occupied-frozen',history.length,pause])
    place(-2.15)
   }
   if(current().selected==='west'&&current().authorized)break
  }
  assert(pause===3&&current().selected==='west'&&current().authorized)
  tick43()
  route.push(routeCheck(e,1))
  assert.equal(lead().blockerId,null)
  journal.push(['west',history.length,native.observe().locked,lead()])
  late=w.createCollider(R.ColliderDesc.cuboid(.2,.28,.4).setTranslation(...at(1,1.1,.73,0).toArray()))
  w.updateSceneQueries()
  const stop=lead()
  assert.equal(stop.blockerId,'late');assert(stop.freeM>0&&stop.freeM<2.65)
  journal.push(['late-created',history.length,stop])
  late.setTranslation(at(1,7,.73,0));w.updateSceneQueries()
  assert.equal(lead().blockerId,null)
  late.setTranslation(at(1,.5,.73,0));w.updateSceneQueries()
  const closer=lead()
  assert(closer.blockerId==='late'&&closer.freeM<stop.freeM)
  journal.push(['late-closer',history.length,closer])
  w.removeCollider(late,false);w.updateSceneQueries()
  assert.equal(lead().blockerId,null)
  assert.equal(inst.ask(J-2.15,J+8.5,'main').blockerId,'s43.closed-test-end')
  assert.equal(clearance(J+6,J+8.17).blockerId,'end')
  // Physical loss faults. Observe denial between a native command and the step,
  // then allow the real next-pose write to reseat the part.
  const moved=[native.pin,native.rows.find(row=>names.get(row.c.handle).includes('.0.19.')).c]
  for(const c of moved){
   const b=c.parent(),p=asV(b.translation())
   b.setTranslation(p.clone().add(new V(0,.21,0)),true)
   w.propagateModifiedBodyPositionsToColliders();w.updateSceneQueries()
   tick43((row,status)=>{
    assert(!status.authorized)
    const denial=lead()
    assert.equal(denial.blockerId,'s43.native-pin-or-support')
    if(c===native.pin)assert(!row.read.locked&&row.read.railProved)
    else assert(!row.read.railProved)
    journal.push([c===native.pin?'pin-out':'steel-out',history.length,denial])
   })
   tick43();assert(current().authorized&&native.observe().railProved)
  }
  assert(inst.select('main'))
  for(let i=0;i<80;i++){
   tick43()
   if(current().selected==='main'&&current().authorized)break
  }
  tick43()
  assert(current().authorized&&current().selected==='main'&&native.observe().locked==='main')
  assert.equal(lead().blockerId,null)
  journal.push(['main',history.length,native.observe().locked])
  assert.equal(inst.observeClosedWestMouth().heads.length,12)
  assert.deepEqual(stage,['dock','unlock','move','lock','dock','unlock','move','lock','dock'])
  return {route,stage,journal,ticks:history.length,contacts:phaseHits.reduce((s,v)=>s+v.length,0),contactsSha:dig(phaseHits),
   commandsSha:dig(history),motionMeshSha:dig(timing),nativeRows:native.rows.length,pin:true}
 }
 report.mechanics=[exercise(A),exercise(B)]
 report.equivalent=dig(report.mechanics[0])===dig(report.mechanics[1])
 console.log('mechanics',report.mechanics[0],report.equivalent)
 const wheels=[]
 for(const r of [0,1]){
  const p=trackWitness[r],q=trackWitness[r+2]
  assert(p.r===r&&q.r===r)
  const summ={r,hist:[p.hist,q.hist],flanges:[p.flangeSha,q.flangeSha],differ:0,excludingSelf:0,toiMax:0,details:[]}
  p.labels.forEach(([d,h,x,y,z],i)=>{
    const [d2,h2,a,b,c]=q.labels[i]
    assert(d===d2&&h===h2)
    if(x!==a)summ.differ++
    if(y!==b)summ.excludingSelf++
    summ.toiMax=Math.max(summ.toiMax,Math.abs(c-z))
    if((x!==a||y!==b)&&summ.details.length<3)summ.details.push([d,h,x,a,y,b,z,c])
  })
  wheels.push(summ)
 }
 const walks=[]
 for(const sign of [-1,1]){
  const a=crossing(false,sign),b=crossing(true,sign)
  const max=a.usable&&b.usable?Math.max(...a.points.map(([x,y,z],i)=>Math.hypot(x-b.points[i][0],y-b.points[i][1],z-b.points[i][2]))):null
  delete a.points;delete b.points
  walks.push({a,b,max})
 }
 const evidence={eyes,wheels,walks,mechanicsDigest:dig(report)}
 console.log('attribution',JSON.stringify(evidence).slice(0,700))
 writeFileSync(output,JSON.stringify(report,null,1)+'\n',{flag:'wx'})
 writeFileSync(output.replace(/\.json$/,'.boundary.json'),JSON.stringify(evidence,null,1)+'\n',{flag:'wx'})
 A.world.free();B.world.free()
}
run().then(()=>process.exit(0),e=>{console.error(String(e.stack??e).split('\n').map(x=>x.slice(0,235)).slice(0,12).join('\n'));process.exit(1)})
