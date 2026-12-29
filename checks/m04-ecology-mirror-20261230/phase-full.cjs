// Offline component CPU only. Compare stock and candidate M04 host draw and
// active(), then measure flight poses separately. No synthetic game session.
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
async function compile(code,extra){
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
  'export {mountRidge} from "./src/preview/m04-d/ridge";',
  extra?'export {dressBower} from "./src/preview/m04-tour/bower-art";':''
 ].join("\n")},define:{"import.meta.env":JSON.stringify({...observed.effective,PROD:true,DEV:false}),
  __WS_PRIVATE_CREEK__:"true",__WS_PRIVATE_FACADES__:"true"},bundle:true,format:"cjs",platform:"node",write:false})
const moduleFile="measure-"+sha(built.outputFiles[0].contents)+".cjs"
if(!fs.existsSync(join(out,moduleFile)))write(moduleFile,built.outputFiles[0].contents)
assert.equal(sha(read(join(out,moduleFile))),sha(built.outputFiles[0].contents))
return {hash:sha(built.outputFiles[0].contents),...require(join(out,moduleFile))}
}
;(async()=>{
const original=resolve(process.argv[5]),assets=resolve(process.argv[4])
const audit=JSON.parse(read(join(out,"audit.json")))
assert.equal(sha(read(join(original,"src/preview/m04-tour/tea.ts"))),"299985936b0ab853012c90f54d3d254c111d0c3241b1ab5b1b0934ad3964828e")
assert.equal(sha(read(join(code,"src/preview/m04-tour/tea.ts"))),"3b3468bba95fe5d9f4c38c7b78e75517a4983a66d063d384ea43b0192ad00f92")
const plan=JSON.parse(read(join(code,"src/preview/m04-tour/bower-forge.json")))
function make({T,height,terrainSurface,mountRidge,installTrail,dressBower,makeTour,hash}){
const floor=(x,z)=>terrainSurface(height,x,z)
const b=read(join(assets,"scenery.glb"))
assert.equal(sha(b),JSON.parse(read(join(out,"geometry.json"))).source)
const n=b.readUInt32LE(12),glb=JSON.parse(b.subarray(20,n+20)),bin=n+28
function attr(i,type,a,width){
 const t=glb.accessors[i],v=glb.bufferViews[t.bufferView]
 assert(t.componentType===type&&!v.byteStride&&!t.sparse&&v.buffer===0)
 return new T.BufferAttribute(new a(b.buffer,b.byteOffset+bin+v.byteOffset+(t.byteOffset||0),t.count*width),width)
}
const collection=new T.Group(),mat=new T.MeshBasicMaterial()
for(const name of ["Fern_1","Flower_3_Group"]){
 const group=new T.Group(),node=glb.nodes.find(k=>k.name===name)
 group.name=name;collection.add(group)
 for(const part of glb.meshes[node.mesh].primitives){
  const g=new T.BufferGeometry()
  g.setAttribute("position",attr(part.attributes.POSITION,5126,Float32Array,3))
  g.setIndex(attr(part.indices,5123,Uint16Array,1))
  group.add(new T.Mesh(g,mat))
 }
}
const layer=()=>"L0",noop=()=>{},host={scene:new T.Scene(),height,collection,world:{layer},toast:noop}
const ridge=mountRidge(host,{visual:true,discovery:false},{})
const tour=makeTour(layer,{},{ridge:()=>"idle",star:()=>false},noop,()=>false,ridge.visual,collection)
const cam=new T.PerspectiveCamera(53,992/600,.1,130)
const [x,y,z]=plan.home
cam.position.set(x,y+1.46+6.25*Math.sin(.363),z+6.25*Math.cos(.363))
cam.lookAt(x,y+1.46,z);cam.updateMatrixWorld()
const draw=()=>{ridge.draw(cam,2,false,true,.016);return tour.active()}
assert.equal(draw(),false)
const all=[...ridge.base.visual.items,...ridge.visual.items]
const counts={active:all.filter(i=>i.mesh.visible).length,items:all.length}
const dummy={id:"pose-only",tile:24,wings:[],stops:[],chips:[],plants:[]}
const separate=installTrail(new T.Scene(),collection,dummy,floor)
const holder=dressBower?.(separate,collection,floor)
return {counts,draw,hash,holder,arrays:separate.items.at(-1)?.mesh.geometry.attributes,
 dispose(){ridge.dispose();separate.dispose();mat.dispose()}}
}
const a=make(await compile(original,false)),b=make(await compile(code,true))
assert.equal(a.counts.items+3,b.counts.items);assert.equal(a.counts.active+3,b.counts.active)
const {holder,arrays}=b
const cpu=(operation,iterations)=>{
 const start=process.threadCpuUsage()
 for(let i=0;i<iterations;i++)operation(i)
 const dt=process.threadCpuUsage(start)
 return dt.user+dt.system
}
const goA=a.draw,goB=b.draw,goC=i=>holder.pose(i%61/60)
const repeats=65536,poses=1536
for(let i=0;i<4;i++){cpu(goA,repeats);cpu(goB,repeats);cpu(goC,poses)}
const samples=[]
for(let j=0;j<24;j++){
 const first=j%2===0
 const a=cpu(first?goA:goB,repeats),b=cpu(first?goB:goA,repeats)
 const version=arrays.position.version
 const c=cpu(goC,poses)
 assert.equal(arrays.position.version-version,poses)
 assert(Math.min(a,b,c)>0)
 samples.push({order:first?"AB":"BA",before:first?a:b,after:first?b:a,pose:c})
}
const med=vals=>{const a=vals.sort((x,y)=>x-y);return (a[11]+a[12])*.5}
const medians={}
for(const key of ["before","after","pose"])medians[key]=med(samples.map(r=>r[key]))/(key==="pose"?poses:repeats)
medians.pairedDelta=med(samples.map(r=>r.after-r.before))/repeats
const result={
 scope:"Isolated M04 mountRidge.draw and tour.active at rest. Both route groups, scroll, prism shelf, lake and tea mounted on both sides. Optional discovery state absent. Flying pose measured separately.",
 caveat:"No WebGL, actual game loop, GPU, physics or frame rate. Alternating order and thread CPU time. Paired differences have clock and scheduling noise.",
 entry:[audit.before,audit.sourceSHA256],modules:[a.hash,b.hash],
 distanceChecks:[a.counts.items,b.counts.items],visibleByRange:[a.counts.active,b.counts.active],
 units:"Microseconds. Samples are batch totals and medians are per invocation.",repeats,poses,medians,samples
}
console.log(JSON.stringify(result,null,2));a.dispose();b.dispose()
})().catch(e=>{console.error(e);process.exitCode=1})
