// Offline checks of the candidate exports, with real terrain and the mounted
// fern primitive. Synthetic DOM and camera for contracts only. No save or game.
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
const built=await req("esbuild").build({plugins:[{name:'catalogs',setup(b){
 b.onResolve({filter:/^\.\/(districts|surface-flora-compiled)\.json$/},a=>{
   const [file,hash]=pins[a.path.slice(2)],path=join(inputs,file)
   assert.equal(sha(read(path)),hash)
   return {path}
 })
}}],banner:{js:'const location=new URL("https://appassets.androidplatform.net/index.html");'},stdin:{resolveDir:code,loader:"ts",contents:[
  'export * as T from "three";',
  'export {makeTour} from "./src/preview/m04-tour/tea";',

  'export {height} from "./src/land";',
  'export {terrainSurface} from "./src/cartography/ravine-habitat";',
  'export {waters} from "./src/cartography/water/map";',
  'export {installTrail} from "./src/preview/m04-d/visual";',
  'export {flowers,swallowtail,dressBower} from "./src/preview/m04-tour/bower-art";',
  'export {default as plan} from "./src/preview/m04-tour/bower-forge.json";'
 ].join("\n")},define:{"import.meta.env":JSON.stringify({...observed.effective,PROD:true,DEV:false}),
  __WS_PRIVATE_CREEK__:"true",__WS_PRIVATE_FACADES__:"true"},bundle:true,format:"cjs",platform:"node",write:false})
const moduleFile="paper-"+sha(built.outputFiles[0].contents)+".cjs"
if(!fs.existsSync(join(out,moduleFile)))write(moduleFile,built.outputFiles[0].contents)
assert.equal(sha(read(join(out,moduleFile))),sha(built.outputFiles[0].contents))
const {T,height,terrainSurface,waters,installTrail,flowers,swallowtail,dressBower,makeTour,plan}=require(join(out,moduleFile))
const b=read(join(resolve(process.argv[4]),"scenery.glb"))
assert.equal(sha(b),"b5de759d07ade14caf8d92b6ad65337afbaf355716fd659b2b14836ff75a6ed7")
const n=b.readUInt32LE(12),glb=JSON.parse(b.subarray(20,n+20)),bin=n+28
const node=glb.nodes.find(o=>o.name==="Fern_1"),[primitive]=glb.meshes[node.mesh].primitives
const materialName=glb.materials[primitive.material].name
assert(!node.matrix&&!node.translation&&!node.rotation&&!node.scale&&materialName==="Leaves")
function attr(i,type,a,width){
 const t=glb.accessors[i],v=glb.bufferViews[t.bufferView]
 assert(t.componentType===type&&!v.byteStride&&!t.sparse&&v.buffer===0)
 return new T.BufferAttribute(new a(b.buffer,b.byteOffset+bin+v.byteOffset+(t.byteOffset||0),t.count*width),width)
}
const fern=new T.BufferGeometry()
fern.setAttribute("position",attr(primitive.attributes.POSITION,5126,Float32Array,3))
fern.setIndex(attr(primitive.indices,5123,Uint16Array,1))
assert.equal(fern.index.count,864)
const specimen=new T.Mesh(fern,new T.MeshBasicMaterial())
specimen.name=node.name
const collection=new T.Group(),other=new T.Group()
other.name="Flower_3_Group"
collection.add(specimen,other)
const floor=(x,z)=>terrainSurface(height,x,z),round=x=>Math.round(x*1e6)/1e6
const xyz=v=>v.toArray().map(round),V=T.Vector3
const blank={id:"isolated",tile:plan.tile,wings:[],stops:[],chips:[],plants:[]}
const v=installTrail(new T.Scene(),collection,blank,floor),display=dressBower(v,collection,floor)
assert.equal(v.items.length,3)
const camera=new T.PerspectiveCamera(53,992/600,.1,100)
const point=(p,pitch=.363)=>{
 const eye=new V(...p);eye.y+=1.46
 camera.position.copy(eye).add(new V(0,6.25*Math.sin(pitch),6.25*Math.cos(pitch)))
 camera.lookAt(eye);camera.updateMatrixWorld()
}
const crop=(quality,under)=>{v.draw(camera,quality,under,0,.016);return v.items.filter(i=>v.root.visible&&i.mesh.visible).length}
const views=[]
for(const pitch of [.115,.363])for(const where of [plan.home,plan.watch]){
 point(where,pitch);assert.equal(crop(2,false),3)
 const uv=display.tips.map(h=>xyz(h.clone().project(camera)))
 assert(uv.every(([x,y,z])=>Math.abs(x)<.94&&Math.abs(y)<.9&&Math.abs(z)<=1))
 views.push({from:where,pitch,projections:uv})
}
const visibility={near:crop(2,false),underground:crop(2,true)}
camera.position.set(0,19,146)
visibility.mediumLow= crop(0,false)
visibility.mediumHigh=crop(2,false)
camera.position.set(0,19,168);visibility.far=crop(2,false)
assert(visibility.far===0&&visibility.mediumLow===0&&visibility.underground===0)
const plant=flowers(floor),wing=swallowtail()
const objects=[],tips=display.tips.map(xyz)
let minX=Infinity,smallest=Infinity,bytes=0,triangles=0
const body=v.items[2].mesh,roots=[]
for(const {mesh,role,box} of v.items){
 assert(!mesh.castShadow&&!mesh.receiveShadow&&mesh.frustumCulled&&!mesh.isLight&&role==="plants")
 const g=mesh.geometry,a=g.attributes,p=a.position,f=mesh.isInstancedMesh
 const count=f?mesh.count:1,tris=(g.index?.count||p.count)*count/3
 let upload=0
 if(f){
  assert(mesh.geometry===fern&&mesh.material===specimen.material&&count===5)
  upload=mesh.instanceMatrix.array.byteLength+mesh.instanceColor.array.byteLength
  for(let i=0;i<count;i++){
   const m=new T.Matrix4();mesh.getMatrixAt(i,m)
   const root=new V().setFromMatrixPosition(m)
   assert(Math.abs(root.y-floor(root.x,root.z)+.036)<.001)
   roots.push(xyz(root))
   for(let j=0;j<p.count;j++)minX=Math.min(minX,Math.abs(new V().fromBufferAttribute(p,j).applyMatrix4(m).x))
  }
 }else{
  assert(mesh.material===v.material&&p.count%3===0)
  for(const x of Object.values(a)){
   assert(x.count===p.count&&x.array.every(Number.isFinite))
   upload+=x.array.byteLength
  }
  const vector=j=>new V().fromBufferAttribute(p,j)
  for(let j=0;j<p.count;j+=3){
   const o=vector(j),e=vector(j+1).sub(o),f=vector(j+2).sub(o)
   smallest=Math.min(smallest,e.cross(f).length()/2)
   if(mesh!==body){
    const xs=[o.x,vector(j+1).x,vector(j+2).x]
    assert(xs.every(x=>x>0)||xs.every(x=>x<0))
    minX=Math.min(minX,...xs.map(Math.abs))
   }
  }
 }
 objects.push({name:mesh.name.split('/').at(-2),material:f?materialName:v.material.name,instances:count,triangles:tris,addedBufferBytes:upload,bounds:[xyz(box.min),xyz(box.max)]})
 bytes+=upload;triangles+=tris
}
assert(smallest>0&&minX>.55&&triangles<6200)
const swept=v.items[2].box
const poses=[]
for(let i=0;i<=100;i++){
 display.pose(i/100);body.updateMatrixWorld(true)
 const a=body.geometry.attributes.position
 for(let j=0;j<a.count;j++){
  const p=new V().fromBufferAttribute(a,j)
  assert(body.geometry.boundingSphere.containsPoint(p))
  p.applyMatrix4(body.matrixWorld);assert(swept.containsPoint(p))
  assert(p.y>floor(p.x,p.z)+.7)
 }
 if(i%25===0)poses.push(xyz(body.position))
}
const spine=Array.from({length:17},(_,i)=>{
 const z=115-i*.5,y=floor(0,z)
 assert(!waters.sample({x:0,y,z},0))
 return [0,round(y),z]
})
const beforeDispose=body.geometry.attributes.position.version
for(let i=0;i<90;i++)crop(2,false)
assert.equal(beforeDispose,body.geometry.attributes.position.version)
let released=false
fern.addEventListener("dispose",()=>{released=true})
v.dispose();assert(!released)
const geometry={
 scope:"Offline assets + authored buffers. Template cameras ignore boom shortening. Counted per visible main pass, no shadows.",
 source:sha(b),tile:plan.tile,staticPlantMinAbsX:round(minX),tips,roots,spine,views,
 geometrySHA256:sha(JSON.stringify([plant.vertices,wing.vertices,plant.colors,wing.colors,plan])),
 triangles,addedBufferBytes:bytes,movingBufferBytesPerPose:wing.vertices.length*8,objects,
 flightDuration:plan.span,poses,boundsChecks:101,smallestTriangleArea:smallest,visibility,sharedFernPreserved:!released,idleWrites:0
}
write("geometry.json",JSON.stringify(geometry,null,2)+"\n")
console.log("geometry",triangles,bytes,round(minX),JSON.stringify(visibility))
// Synthetic isolated contract tests. Nothing here moves a player or runs Web.
class Element{
 constructor(tag){this.tag=tag;this.dataset={};this.children=[];this.textContent=""}
 append(...xs){this.children.push(...xs)}
 prepend(...xs){this.children.unshift(...xs)}
 text(){return [this.textContent,...this.children.map(c=>typeof c==="string"?c:c.text())].join("")}
}
const doc=global.document
global.document={createElement:tag=>new Element(tag)}
const cases=[],ok=(name,test)=>{assert(test,name);cases.push(name)}
const here=([x,y,z])=>({x,y,z}),home=here(plan.home),watch=here(plan.watch)
const scene=new T.Scene(),visual=installTrail(scene,collection,blank,floor)
const owner=vis=>makeTour(p=>p.y<0?"L-1":"L0",{},{
  ridge:()=>"idle",star:()=>false},()=>{},()=>false,vis,collection)
const g=owner(visual)
const menu=(p,t=g)=>{const e=new Element("list");t.menu(e,p,()=>{});return e}
const panel=p=>menu(p).children.find(a=>a.dataset.m04Bower)
const find=(p,word)=>panel(p)?.children.find(a=>a.tag==="button"&&a.text().includes(word))
const init=()=>{g.clear();find(home,"寻蓝蝶").onclick();point(plan.watch);visual.draw(camera,2,false,0,.01)}
const transect=Array.from({length:41},(_,i)=>{const z=115-.2*i;return [0,floor(0,z),z]})
const approach=()=>{
 init()
 for(const row of transect)g.step(here(row),true,0,false)
 g.step(watch,true,0,false);g.step(watch,true,0,false)
}
const frames=(n,dt=.1,live=true)=>{for(let j=0;j<n;j++)g.observe(camera,dt,live)}
const wait=()=>g.snapshot().leg==="bower"&&g.snapshot().index===1
const blue=visual.items.find(i=>i.mesh.name.includes("bower-swallowtail")).mesh
try{
 const dry=menu(home).text()
 ok("tea and bower shown together",dry.includes("紫藤寻星")&&dry.includes("逐蜜"))
 ok("separate existing lake",menu({x:-15.5,y:floor(-15.5,75.5),z:75.5}).text().includes("双鲤衔月"))
 ok("existing underground prism",menu({x:-113.8,y:-9.7,z:-93.2}).text().includes("守灯人的星砂"))
 ok("no art, no offer",!menu(home,owner(undefined)).text().includes("逐蜜"))
 ok("no offer away from home / mid-air",!panel(watch)&&!panel({...home,y:home.y+2}))
 init();g.step(watch,true,0,false);ok("discontinuity stops",!g.active())
 init();g.step(home,true,0,true);ok("transport stops",!g.active())
 init();find(home,"结束").onclick();ok("normal cancel",!g.active())
 init();frames(80);ok("no observation at home",wait())
 approach();g.step(watch,false,0,false);frames(8);ok("airborne",wait())
 approach();g.step(watch,true,Math.PI,false);frames(8);ok("facing away",wait())
 approach();camera.lookAt(0,18,129);camera.updateMatrixWorld();frames(8);ok("camera away",wait())
 approach();visual.draw(camera,2,true,0,.1);frames(8);ok("underground",wait())
 approach();for(const dt of [0,-1,NaN,Infinity])frames(8,dt);ok("invalid dt",wait())
 approach();frames(1,20);ok("one long frame never advances",wait())
 approach();frames(3);g.pause();g.step(watch,true,0,false);frames(2);ok("pause resets incomplete view",wait())
 approach();frames(3);frames(1,.1,false);frames(2);ok("hidden document resets incomplete view",wait())
 approach();frames(4);ok("four distinct frames to launch",g.snapshot().index===2)
 const start=blue.position.clone()
 frames(6);const air=blue.position.clone()
 ok("swallowtail airborne",air.y>start.y+.5)
 frames(30,.1,false);ok("no hidden progress",air.equals(blue.position))
 g.step(watch,true,Math.PI,false);frames(30);ok("no flight facing away",air.equals(blue.position))
 g.clear();ok("no journal or flight after interruption",!g.active()&&start.equals(blue.position)&&!panel(home).text().includes("已收录"))
 approach();frames(24);ok("flight leads to return, no early journal",g.snapshot().index===3&&g.hint(watch,0).includes("金盏")&&!panel(watch).text().includes("已收录"))
 for(const row of [...transect].reverse())g.step(here(row),true,0,false)
 g.step(home,false,0,false);ok("return requires standing",g.snapshot().index===3)
 g.step(home,true,0,false);g.step(home,true,0,false)
 ok("session journal",panel(home).text().includes("已收录"))
 frames(30);ok("restores ordinary owner",!g.active()&&panel(home).text().includes("再看"))
 const second=installTrail(new T.Scene(),collection,blank,floor)
 ok("new tour has no journal",!menu(home,owner(second)).text().includes("花粉渡风"));second.dispose()
}finally{visual.dispose();if(doc)global.document=doc;else delete global.document}
write("contracts.json",JSON.stringify({scope:"Isolated UI and art contracts. Synthetic inputs only, no game or save.",count:cases.length,cases},null,2)+"\n")
console.log("contracts",cases.length)
})().catch(e=>{console.error(e);process.exitCode=1})
