// CPU attribution for the exact M04 distance gate and butterfly pose functions.
// The old and augmented groups see the same route and terrain. No browser,
// physics, submitted draws or GPU timing. Run check.cjs first.
const fs=require("node:fs"),assert=require("node:assert/strict")
const {resolve,join}=require("node:path"),{createHash}=require("node:crypto")
const [out,assets]=process.argv.slice(2).map(x=>resolve(x))
const read=p=>fs.readFileSync(p),sha=b=>createHash("sha256").update(b).digest("hex")
const [paper]=fs.readdirSync(out).filter(n=>/^paper-[0-9a-f]{64}\.cjs$/.test(n))
assert(paper&&paper==="paper-"+sha(read(join(out,paper)))+".cjs")
const {T,height,terrainSurface,installTrail,dressBower,plan}=require(join(out,paper))
const path=join(out,"coach/src/preview/m04-d/swallow-pass.generated.json")
const route=JSON.parse(read(path)),floor=(x,z)=>terrainSurface(height,x,z)
const b=read(join(assets,"scenery.glb"))
assert.equal(sha(b),JSON.parse(read(join(out,"geometry.json"))).source)
const n=b.readUInt32LE(12),glb=JSON.parse(b.subarray(20,n+20)),bin=n+28
function attr(i,type,a,width){
 const t=glb.accessors[i],v=glb.bufferViews[t.bufferView]
 assert(t.componentType===type&&!v.byteStride&&!t.sparse&&v.buffer===0)
 return new T.BufferAttribute(new a(b.buffer,b.byteOffset+bin+v.byteOffset+(t.byteOffset||0),t.count*width),width)
}
const collection=new T.Group(),mat=new T.MeshBasicMaterial()
for(const name of new Set(route.plants.map(p=>p.model))){
 const group=new T.Group(),node=glb.nodes.find(k=>k.name===name)
 group.name=name;collection.add(group)
 for(const part of glb.meshes[node.mesh].primitives){
  const g=new T.BufferGeometry()
  g.setAttribute("position",attr(part.attributes.POSITION,5126,Float32Array,3))
  g.setIndex(attr(part.indices,5123,Uint16Array,1))
  group.add(new T.Mesh(g,mat))
 }
}
const make=()=>installTrail(new T.Scene(),collection,route,floor)
const base=make(),after=make(),holder=dressBower(after,collection,floor)
assert.equal(base.items.length+3,after.items.length)
const cam=new T.PerspectiveCamera(53,992/600,.1,130)
const [x,y,z]=plan.home
cam.position.set(x,y+1.46+6.25*Math.sin(.363),z+6.25*Math.cos(.363))
const draw=g=>g.draw(cam,2,false,.5,.016)
draw(base);draw(after)
const visible=g=>g.items.filter(i=>i.mesh.visible).length
assert.equal(visible(base)+3,visible(after))
const arrays=after.items.at(-1).mesh.geometry.attributes
const cpu=(operation,iterations)=>{
 const start=process.threadCpuUsage()
 for(let i=0;i<iterations;i++)operation(i)
 const dt=process.threadCpuUsage(start)
 return dt.user+dt.system
}
const goA=()=>draw(base),goB=()=>draw(after),goC=i=>holder.pose(i%61/60)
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
 scope:"CPU-only isolated M04.draw and pose. Stock swallow-pass + 3 batches. No game loop, WebGL, GPU, physics, full-map timing or FPS.",
 caveat:"Excludes other independent overlays and full camera renders. Alternating order, thread CPU time. Medians of paired differences have sampling noise.",
 route:route.id,routeHash:sha(read(path)),paperHash:sha(read(join(out,paper))),
 distanceChecks:[base.items.length,after.items.length],visibleByRange:[visible(base),visible(after)],
 units:"microseconds; samples are batch totals, medians per invocation",repeats,poses,medians,samples
}
console.log(JSON.stringify(result,null,2));base.dispose();after.dispose();mat.dispose()
