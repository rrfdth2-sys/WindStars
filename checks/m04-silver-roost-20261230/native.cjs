// Offline checks of stock terrain, localized physics and the owl scene.
// Synthetic start. No user profile. A throwaway local test fixture is created.
const fs=require("node:fs"),assert=require("node:assert/strict"),crypto=require("node:crypto")
const {resolve,join}=require("node:path"),{createRequire}=require("node:module")
const out=resolve(process.argv[2]),code=join(out,"coach"),req=createRequire(join(code,"package.json"))
const read=p=>fs.readFileSync(p),write=(p,b)=>{
 const dest=join(out,p)
 if(fs.existsSync(dest)){assert(read(dest).equals(Buffer.from(b)));return}
 fs.writeFileSync(dest,b,{mode:0o600,flag:"wx"})
}
const sha=bytes=>crypto.createHash("sha256").update(bytes).digest("hex")
const observed=JSON.parse(read(join(out,"observed.json")))
const inputs=resolve(process.argv[3])
const pins={
 "districts.json":["field-habitat-v1/districts.json","5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4"],
 "surface-flora-compiled.json":["flora.json","6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c"]
}
// This offline Node exporter supplies the two build-time catalogs and the offline
// origin for the terrain module. It never opens a profile or runs a game session.
;(async()=>{
const built=await req("esbuild").build({alias:{"@dimforge/rapier3d-compat":join(code,"node_modules/@dimforge/rapier3d-compat/rapier.es.js")},plugins:[{name:'catalogs',setup(b){
 b.onResolve({filter:/^\.\/(districts|surface-flora-compiled)\.json$/},a=>{
   const [file,hash]=pins[a.path.slice(2)],path=join(inputs,file)
   assert.equal(sha(read(path)),hash)
   return {path}
 })
}}],banner:{js:'const location=new URL("https://appassets.androidplatform.net/index.html");'},stdin:{resolveDir:code,loader:"ts",contents:[
  'export * as T from "three";',
  'export {makeTour} from "./src/preview/m04-tour/tea";',

  'export {height,ground,color,terrain,sites,area,beginLandmarks} from "./src/land";',
  'export {meadow,blockers} from "./src/nature";',
  'export {undergrowth} from "./src/eco";',
  'export {Physics,initPhysics} from "./src/physics";',
  'export {districtAt} from "./src/cartography/active";',
  'export {depthRegion} from "./src/world/strata";',
  'export {terraceAt} from "./src/cartography/stations";',
  'export {Adventure} from "./src/game";',
  'export {scenery} from "./src/world/scenery";',
  'export {migrate,decodeSave,SITE_IDS} from "./src/core/save";',
  'export {mines} from "./src/preview/m04-tour/paths";',
  'export {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";',
  'export {terrainSurface} from "./src/cartography/ravine-habitat";',
  'export {waters} from "./src/cartography/water/map";',
  'export {installTrail} from "./src/preview/m04-d/visual";',
  'export {mountRoost,thicket} from "./src/preview/m04-tour/roost-art";',
  'export {default as plan} from "./src/preview/m04-tour/roost-forge.json";'
 ].join("\n")},define:{"import.meta.env":JSON.stringify({...observed.effective,PROD:true,DEV:false}),
  __WS_PRIVATE_CREEK__:"true",__WS_PRIVATE_FACADES__:"true"},bundle:true,format:"cjs",platform:"node",write:false})
const moduleFile="roost-"+sha(built.outputFiles[0].contents)+".cjs"
if(!fs.existsSync(join(out,moduleFile)))write(moduleFile,built.outputFiles[0].contents)
assert.equal(sha(read(join(out,moduleFile))),sha(built.outputFiles[0].contents))

const canvas=req('@napi-rs/canvas')
class Control{
  dataset={};style={};children=[];classList={toggle(){},add(){},remove(){}}
  addEventListener(){} setAttribute(){} append(...nodes){this.children.push(...nodes)}
  prepend(n){this.children.unshift(n)}
  getContext(){this.surface??=canvas.createCanvas(512,512);return this.surface.getContext("2d")}
}
globalThis.document=Object.assign(new Control(),{createElement:()=>new Control(),body:new Control()})
globalThis.window=new EventTarget();globalThis.self=globalThis;globalThis.Path2D=canvas.Path2D
globalThis.createImageBitmap=async b=>canvas.loadImage(Buffer.from(await b.arrayBuffer()))
const {T,GLTFLoader,depthRegion,terraceAt,mountRoost,plan,terrainSurface,height,ground,waters,blockers,area,districtAt,Adventure,Physics,initPhysics,scenery,
  terrain,meadow,undergrowth,installTrail,makeTour,migrate,decodeSave,SITE_IDS,mines,beginLandmarks}=require(join(out,moduleFile))
const V=T.Vector3,floor=(x,z)=>terrainSurface(height,x,z)
const web=resolve(process.argv[4])
const stock=read(join(web,"scenery.glb"))
assert.equal(sha(stock),"b5de759d07ade14caf8d92b6ad65337afbaf355716fd659b2b14836ff75a6ed7")
const gltf=await new GLTFLoader().parseAsync(stock.buffer.slice(stock.byteOffset,stock.byteOffset+stock.byteLength),'')
const collection=gltf.scene
const [x,y,z]=plan.start
console.log('local scene',collection.children.length,districtAt(x,z)?.id,area(x,z,y),floor(x,z),ground(-144,-12))
const data=migrate({open:[],found:[]})
data.prefs.quality=2;data.prefs.adaptive=false
data.clock.hour=15.5;data.clock.flow=false
data.position={region:SITE_IDS[4],layer:"L0",xyz:[x+144,y-ground(-144,-12),z+12],yaw:0}
const payload=JSON.stringify(data)
const fixture=JSON.stringify({kind:'windstars-save',payload,sha256:sha(payload)})
assert.deepEqual(await decodeSave(fixture),data)
write("local-input.private.json",fixture)
await initPhysics()
const phys=new Physics(),scene=new T.Scene(),stockScene=new T.Scene()
beginLandmarks()
const lod=scenery(stockScene,phys,collection)
const game=new Adventure(new T.Scene(),phys,{},()=>{})
const start=new V(x,y,z)
phys.stream(start);phys.world.step()
console.log('standing',phys.canStand(start),phys.surface(x,y,z),blockers.length,blockers.filter(([a,b])=>Math.abs(a-x)<10&&Math.abs(b+21)<10))
assert(phys.canStand(start))
game.warp(x,y,z,0) // One isolated start equivalent to the previewed import, before any input.
const blank={id:"isolated",tile:plan.tile,wings:[],stops:[],chips:[],plants:[]}
const visual=installTrail(scene,collection,blank,floor)
const counts=()=>[phys.world.bodies.len(),phys.world.colliders.len(),blockers.length]
const before=counts()
const grove=mountRoost(visual,collection,floor)
console.log('meshes',visual.items.map(i=>[i.mesh.name,i.mesh.geometry.attributes.position.count]))

const v3=v=>v.toArray().map(n=>+n.toFixed(6)),camera=new T.PerspectiveCamera(53,992/600,.07,950)
function frame(p,angle=.115){
  const target=p.clone();target.y+=1.46
  const back=new V(0,Math.sin(angle),Math.cos(angle))
  const gap=Math.max(.09,lod.clearance(target,back,phys.ray(target,back,6.47))-.22)
  camera.position.copy(target).addScaledVector(back,gap)
  camera.lookAt(target);camera.updateMatrixWorld()
  return gap
}
const real=installTrail(new T.Scene(),collection,blank,floor)
function layer(p){
 if(depthRegion(p)||terraceAt(p)||districtAt(p.x,p.z)||area(p.x,p.z,p.y)!==4||p.y>30)throw Error("Outside silver forest")
 return "L0"
}
const tour=makeTour(layer,{}, {ridge:()=>"idle",star:()=>false},()=>{},()=>false,real,collection)
const atlas=(p)=>{
 const list=new Control()
 tour.menu(list,p,()=>{})
 assert(list.children.some(o=>o.dataset.m04Tour))
 return list.children.find(o=>o.dataset.m04Roost)
}
assert.deepEqual(before,counts())
const log=[],controls=[]
let sample=0,total=0,wall=0
function tick(key=""){
 const prev=game.p.clone()
 game.tick(new V(0,0,key==="W"?-1:key==="S"?1:0),false,false,0)
 const p=game.p,grounded=phys.grounded&&!game.air&&!game.climb&&!game.glide&&!game.fly&&!game.swim
 assert(!waters.sample(p,game.time))
 const dist=p.distanceTo(prev)
 total+=dist
 if(phys.wall)wall++
 assert(dist<.12&&Math.abs(p.x-x)<.57)
 const gap=frame(p)
 real.draw(camera,2,false,0,1/60)
 if(tour.active()){
   tour.step(p,grounded,0,false)
   tour.observe(camera,1/60,true) // simulated camera ticks, not a Web frame
 }
 const step=++sample,hint=tour.hint(p,0)
 const record={step,key,xyz:v3(p),grounded,wall:phys.wall,boom:+gap.toFixed(5),hint,stage:tour.snapshot().index??0}
 log.push(record)
 if(!controls.length||controls.at(-1).key!==key)controls.push({step,key})
 return record
}
for(let i=0;i<28;i++)tick()
assert(log.at(-1).grounded)
const entry=atlas(game.p)
assert(entry.children[0].textContent==="银月森林 · 月耳鸮巢")
assert(!tour.active())
entry.children[1].onclick()
assert.equal(tour.snapshot().leg,"roost")
const legStart=log.at(-1),walkBegin=total
for(let i=0;i<110&&game.p.z>plan.watch[2]+.11;i++)tick("W")
for(let i=0;i<120&&tour.snapshot().index!==2;i++)tick()
const watch=log.at(-1),outbound=total-walkBegin
assert(tour.hint(game.p,0).includes("两只林鸮"),JSON.stringify(watch))
const viewed=game.p.clone(),watchCamera=camera.clone()
console.log('observed',watch,outbound)
for(let i=0;i<110&&game.p.z<z-.12;i++)tick("S")
for(let i=0;i<90&&tour.snapshot().index!==3;i++)tick()
console.log('returned',log.at(-1))
assert(log.at(-1).hint.includes("已收录"))
const finish=log.at(-1),inbound=total-outbound-walkBegin
tour.clear()
assert(atlas(game.p).children[0].textContent.includes("已收录"))
assert(!tour.active()&&wall===0)
assert.deepEqual(before,counts())
const wp=mines.findIndex(q=>q[0]===-111&&q[1]===-1)
const [a,b]=mines.slice(wp,wp+2)
assert.deepEqual([a,b],[[-111,-1],[-113,-27]])
const offset=q=>Math.abs((b[0]-a[0])*(q[2]-a[1])-(b[1]-a[1])*(q[0]-a[0]))/Math.hypot(b[0]-a[0],b[1]-a[1])
const path={scope:"Local synthetic start only, stock Adventure.tick, Physics, scenery colliders and complete M04 tour with a menu shim. No transport, rails or full-world save. Camera ticks are simulated. No Web PASS.",
  fixtureSHA256:sha(fixture),origin:plan.start,segment:[a,b],maxLateralM:Math.max(...log.map(r=>offset(r.xyz))),
  controls,legStart,watch,finish,wall,outbound,inbound,menuAfterReturn:atlas(game.p).children[0].textContent,
  physicsBefore:before,physicsAfter:counts(),columns:["step","key","x","y","z","grounded","wall","boom","stage","hint"],
  samples:log.map(r=>[r.step,r.key,...r.xyz,+r.grounded,+r.wall,r.boom,r.stage,r.hint])}
write("native-walk.json",JSON.stringify(path,null,1)+"\n")

const loadGeometry=(m)=>{
 const g=m.geometry,a=g.attributes
 const instances=m.isInstancedMesh?m.count:1
 const tri=(g.index?g.index.count:a.position.count)/3
 for(const x of Object.values(a))assert(x.array.every(Number.isFinite))
 return {mesh:m.name,material:m.material.name,instances,triangles:tri*instances,
   newBytes:m.isInstancedMesh?m.instanceMatrix.array.byteLength+m.instanceColor.array.byteLength:
     Object.values(a).reduce((s,v)=>s+v.array.byteLength,0),casts:m.castShadow}
}
const details=[]
scene.updateMatrixWorld(true)
visual.root.traverse(m=>{if(m.isMesh)details.push(loadGeometry(m));assert(!m.isLight)})
assert.equal(details.length,5)
assert.equal(visual.items[0].box.equals(visual.items[1].box),true)
assert(details.every(s=>!s.casts))
const role=visual.items,shared=role.slice(2)
for(const item of shared){
 const id=item.mesh.name.includes("Fern")?"Fern_1":"Rock_Medium_1"
 const ref=collection.getObjectByName(id)
 assert.equal(ref.geometry,item.mesh.geometry);assert.equal(ref.material,item.mesh.material)
}
const totals=(q,z,under=false)=>{
 const eye=watchCamera.clone()
 eye.position.z=z
 visual.draw(eye,q,under,0,1/60)
 const visible=[]
 visual.root.traverseVisible(m=>{if(m.isMesh)visible.push(loadGeometry(m))})
 return {z,quality:q,underground:under,meshes:visible.map(r=>r.mesh),draws:visible.length,triangles:visible.reduce((v,a)=>v+a.triangles,0)}
}
const views=[totals(2,watchCamera.position.z),totals(2,31),totals(2,115),totals(2,watchCamera.position.z,true),totals(0,15),totals(2,15)]
assert.deepEqual(views.map(r=>r.draws),[4,1,0,0,1,4])
const pair=visual.items.slice(0,2)
const handoffs=[]
for(const q of [0,2]){
 let previous=''
 for(const dir of [1,-1])for(let j=0;j<=148;j++){
  const r=totals(q,-15+(dir===1?j:148-j))
  assert(!(pair[0].mesh.visible&&pair[1].mesh.visible))
  const names=r.meshes.join('/');if(names!==previous){handoffs.push(r);previous=names}
 }
}
const landings=[],tolerances=[]
for(const r of log){
 const [x,y,z]=r.xyz
 if(r.stage===1&&r.grounded)tolerances.push(Math.abs(floor(x,z)-y))
}
const closeEye=watchCamera.position.clone()
function viewAt(p){const v=p.clone().project(watchCamera);return [Math.round((v.x+1)*496),Math.round((1-v.y)*300),+v.z.toFixed(4)]}
for(const [id,p] of [["adult",grove.at],["chick",new V(plan.fork[0]-1.33,floor(...plan.fork)+2.342,plan.fork[1]+.38)]]){
 const d=p.clone().sub(closeEye),lim=d.length()
 const gap=phys.ray(closeEye,d.clone().normalize(),lim)
 const pixel=viewAt(p)
 assert(gap>=lim-.01&&pixel[0]>80&&pixel[0]<912&&pixel[1]>88&&pixel[1]<455)
 landings.push({id,xyz:v3(p),pixel,distance:lim,ray:gap})
}
const first=role[0].mesh,face=first.children[0],fr=face.rotation.clone()
for(let i=0;i<200;i++)visual.draw(watchCamera,2,false,0,1/60)
assert(face.rotation.equals(fr))
const proof={scope:"Isolated real buffers. Draw counts for visible meshes per main pass, prior to frustum testing. Counts include the rotating child head. No GPU time claim.",
  licence:sha(read(join(web,"licenses/Quaternius-Nature.txt"))),asset:sha(stock),watchEye:v3(watchCamera.position),targets:landings,objects:details,
  placement:{tile:plan.tile,shrubs:plan.shrubs.length,seedBeds:plan.beds.length,ferns:plan.ferns.length,stones:plan.stones.length,owls:2,bracketFans:14},
  originalTerrainOffsetMax:Math.max(...tolerances),newBytes:details.reduce((a,b)=>a+b.newBytes,0),headStableDraws:200,
  views,handoffs,headOnly:true,instancesReferToOriginal:true,ownPointLights:0,scenePhysics:before,after:counts()}
write("roost.json",JSON.stringify(proof,null,1)+"\n")
console.log("native layers",views.map(s=>s.draws),views.map(s=>s.triangles),proof.newBytes,landings.map(o=>o.pixel))

// Menu and observation contracts. Synthetic inputs only, independent of
// the real Rapier trajectory above. These never modify the player.
{
 let deck="L0"
 const shell=makeTour(()=>deck,{}, {ridge:()=>"idle",star:()=>false},()=>{},()=>false,real,collection)
 const row=(pos,id)=>{
   const list=new Control();shell.menu(list,pos,()=>{})
   assert(list.children.some(n=>n.dataset.m04Tour))
   return list.children.find(n=>n.dataset[id])
 }
 const roost=p=>row(p,"m04Roost")
 const p=new V(...plan.start),w=new V(...plan.watch)
 const list=[],guard=(id,bool)=>{assert.ok(bool,id);list.push(id)}
 const routeAt=(a,b)=>{for(let j=1;j<=15;j++)shell.step(new V().lerpVectors(a,b,j/15),true,0,false)}
 const tap=pos=>roost(pos).children[1].onclick()
 const enter=()=>{tap(p);routeAt(p,w);assert.equal(shell.snapshot().index,1)}
 const waiting=()=>shell.snapshot().leg==="roost"&&shell.snapshot().index===1
 const view=watchCamera.clone(),wrong=view.clone()
 wrong.rotateY(Math.PI);wrong.updateMatrixWorld()
 const show=(count,cam=view,foot=true,yaw=0,play=true,dt=.5)=>{
    for(let j=0;j<count;j++){shell.step(w,foot,yaw,false);shell.observe(cam,dt,play)}
 }
 const lake=new V(-18,floor(-18,76),76),tea=new V(0,18.3,115),mine=new V(-113.8,-9.7,-93.2)
 const menus={}
 for(const [id,q,code,d] of [["lake",lake,"m04Lake","L0"],["tea",tea,"m04Quay","L0"],["mine",mine,"m04Prism","L-1"]]){
    deck=d
    const item=row(q,code)
    guard(id+" original offer",item&&!roost(q))
    menus[id]=item.children[0].textContent
    item.children[1].onclick()
    guard(id+" remains active",shell.active()&&!roost(q))
    shell.clear()
 }
 guard("underground offer absent",!roost(p));deck="L0"
 guard("wrong elevation offer absent",!roost(p.clone().add(new V(0,.9,0))))
 guard("off path offer absent",!roost(p.clone().add(new V(2,0,0))))
 guard("open map alone stays idle",roost(p)&&!shell.active())
 real.draw(view,2,false,0,.02)
 enter()
 show(20,view,false);guard("airborne rejected",waiting())
 show(20,view,true,Math.PI);guard("wrong heading rejected",waiting())
 show(20,wrong);guard("off camera rejected",waiting())
 real.draw(view,2,true,0,.02);show(20);guard("hidden mesh rejected",waiting())
 real.draw(view,2,false,0,.02)
 show(20,view,true,0,false);guard("not playing rejected",waiting())
 show(20,view,true,0,true,NaN);guard("invalid delta rejected",waiting())
 show(7);shell.pause();show(7);guard("pause resets partial progress",waiting())
 show(1,wrong);show(8);guard("looking away resets progress",waiting())
 show(8);guard("confirmed after valid frames",shell.snapshot().index===2)
 routeAt(w,p);guard("return requires standstill",shell.snapshot().index===2)
 shell.step(p,true,0,false);guard("stamp after stopping",shell.snapshot().index===3)
 for(let k=0;k<28;k++)shell.observe(view,.5,true)
 guard("stamp retained during session",!shell.active()&&shell.snapshot().owls)
 tap(p);tap(p);guard("cancel preserves earlier stamp",!shell.active()&&shell.snapshot().owls)
 tap(p);shell.step(p,true,0,true);guard("busy cancels",!shell.active())
 tap(p);shell.step(p.clone().add(new V(0,0,-.6)),true,0,false)
 guard("discontinuity cancels",!shell.active())
 tap(p);deck="L-1";shell.step(p,true,0,false);deck="L0"
 guard("different layer cancels",!shell.active())
 tap(p);routeAt(p,p.clone().add(new V(1.98,0,0)))
 guard("leaving corridor cancels",!shell.active())
 const other=makeTour(()=>deck,{}, {ridge:()=>"idle",star:()=>false},()=>{},()=>false,undefined,collection)
 const fresh=new Control();other.menu(fresh,p,()=>{})
 guard("no stamp transferred",!other.snapshot().owls)
 guard("no visual no offer",!fresh.children.some(n=>n.dataset.m04Roost))
 assert.deepEqual(counts(),before)
 write("checks.json",JSON.stringify({scope:"Synthetic navigation and timing unit checks only",menus,passed:list},null,1)+"\n")
 console.log('contracts',list.length)
}

// Export the actual exposed native vertices, in private temporary storage only.
// The Blender pair compares geometry, not game pixels or per-frame performance.
if(process.argv.includes("--offline-mesh")){
 const terrainScene=new T.Scene(),grassScene=new T.Scene()
 terrain(terrainScene)(2)
 meadow(grassScene)(closeEye.x,closeEye.z,2,closeEye.y,1)
 undergrowth(grassScene)(closeEye.x,closeEye.z,2)
 const color=new T.Color(),vec=new V(),matrix=new T.Matrix4(),scratch=new T.Matrix4()
 const t=12.5,frac=v=>v-Math.floor(v)
 const stamps=new Map(),counts={},distanceLeft=closeEye.x-46,distanceRight=closeEye.x+46
 const clamp=x=>Math.min(1,Math.max(0,x))
 const meta={scope:"Actual geometry subset exported to Blender, terrain, stock foliage and E09. Unchanged scenery within a bounded local view, with sampled vertex colours. Not a production capture.",
   target:v3(viewed.clone().add(new V(0,1.46,0))),eye:v3(closeEye),hour:15.5,wind:t,FOV:53,
   window:[distanceLeft,distanceRight,-84,closeEye.z+2],counts}
 function sampleMap(map){
   const pic=map.image
   if(!stamps.has(pic)){
    const ctx=canvas.createCanvas(pic.width,pic.height).getContext("2d")
    ctx.drawImage(pic,0,0)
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
       if(!fresh&&(X<distanceLeft-5||X>distanceRight+5||Z< -88||Z>closeEye.z+5))continue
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
       if(!fresh&&(cx<distanceLeft||cx>distanceRight||cz< -84||cz>closeEye.z+2))continue
       for(const b of [j,vertex(lookup(i+1)),vertex(lookup(i+2))]){
         for(let r=0;r<7;r++)data[ptr++]=projected[b+r]
       }
       n++;if(ptr===data.length)flush()
     }
    }
   }
   emit(put);flush()
   const binary=Buffer.concat(chunks)
   write(id+".private.f32",binary)
   counts[id]={triangles:n,sha256:sha(binary)}
 }
 terrainScene.updateMatrixWorld(true)
 batch("soil",put=>{for(const o of terrainScene.children)if(o.isLOD)put(o.levels[0].object)})
 grassScene.updateMatrixWorld(true)
 batch("floor",put=>grassScene.traverseVisible(o=>{if(o.isMesh)put(o)}))
 lod(watchCamera,2,false);stockScene.updateMatrixWorld(true)
 batch("treeline",put=>stockScene.traverseVisible(o=>{if(o.isInstancedMesh)put(o)}))
 visual.draw(watchCamera,2,false,0,.016);scene.updateMatrixWorld(true)
 batch("owl",put=>visual.root.traverseVisible(o=>{if(o.isMesh)put(o,true)}))
 assert.equal(counts.owl.triangles,views[0].triangles)
 write("mesh.json",JSON.stringify(meta,null,1)+"\n")
 console.log("mesh",Object.keys(counts).map(k=>counts[k].triangles))
}

})().catch(err=>{console.error(err);process.exitCode=1})
