// Isolated geometry/manifold and cost checks only. No game or browser is run here.
// Generate a synthetic, reproducible save *input* with the unchanged migrator.
const fs=require("node:fs"),assert=require("node:assert/strict"),crypto=require("node:crypto")
const {resolve,join}=require("node:path"),{createRequire}=require("node:module")
const out=resolve(process.argv[2]),code=join(out,"coach"),req=createRequire(join(code,"package.json"))
const read=p=>fs.readFileSync(p),write=(p,b)=>{
 const dest=join(out,p)
 if(fs.existsSync(dest)){
  assert(!fs.lstatSync(dest).isSymbolicLink())
  if(read(dest).equals(Buffer.from(b)))return
  if(p==="geometry.json"&&JSON.parse(read(dest)).geometrySHA256===JSON.parse(b).geometrySHA256){
   fs.writeFileSync(dest,b,{mode:0o600});return
  }
  throw Error("Use a fresh output folder")
 }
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
  'export {migrate} from "./src/core/save";',
  'export {height} from "./src/land";',
  'export {terrainSurface} from "./src/cartography/ravine-habitat";',
  'export {waters} from "./src/cartography/water/map";',
  'export {installTrail} from "./src/preview/m04-d/visual";',
  'export {forgeLake,dressLake} from "./src/preview/m04-tour/lake-art";',
  'export {default as plan} from "./src/preview/m04-tour/lake-forge.json";'
 ].join("\n")},define:{"import.meta.env":JSON.stringify({...observed.effective,PROD:true,DEV:false}),
  __WS_PRIVATE_CREEK__:"true",__WS_PRIVATE_FACADES__:"true"},bundle:true,format:"cjs",platform:"node",write:false})
const moduleFile="paper-"+sha(built.outputFiles[0].contents)+".cjs"
if(!fs.existsSync(join(out,moduleFile)))write(moduleFile,built.outputFiles[0].contents)
assert.equal(sha(read(join(out,moduleFile))),sha(built.outputFiles[0].contents))
const {T,migrate,height,terrainSurface,waters,installTrail,forgeLake,dressLake,plan}=require(join(out,moduleFile))
const seed=migrate({open:[0,1],found:[5,20]})
Object.assign(seed.clock,{hour:10.35,flow:false,mode:0})
Object.assign(seed.prefs,{quality:2,adaptive:false,volume:0,blur:false,shake:false})
seed.visits=["windstars.test.unmodified"]
const fixture=JSON.stringify(seed)
assert.equal(sha(fixture),"0edee4906e9cc78689d691489b3a9a4e0a92e04051d8b9afb4c74ab5fb5d1809")
const floor=(x,z)=>terrainSurface(height,x,z)
const round=x=>Math.round(x*1e6)/1e6
const xyz=v=>v.toArray().map(round)
const scene=new T.Scene(),blank={id:"mirror-geometry-only",tile:plan.tile,wings:[],stops:[],chips:[],plants:[]}
const v=installTrail(scene,new T.Group(),blank,floor),holder=dressLake(v,floor)
const camera=new T.PerspectiveCamera(53,992/600,.1,100)
assert.equal(v.items.length,4)
const watersites=plan.lotus.map(([x,z])=>{
  const col=waters.sample({x,y:plan.water,z},0)
  return {xyz:[x,round(floor(x,z)),z],water:col?.surfaceY??null,body:col?.body.id??null}
})
assert(watersites.every(w=>w.water===plan.water&&w.body==="moon-lake"))
const sight=[]
for(const [x,y,z] of [plan.home,plan.watch]){
  const target=new T.Vector3(x,y+1.13,z)
  camera.position.copy(target).add(new T.Vector3(0,6.25*Math.sin(.115),6.25*Math.cos(.115)))
  camera.lookAt(target);camera.updateMatrixWorld()
  v.draw(camera,2,false,0,0)
  assert(holder.seen())
  const fish=v.items.slice(2).map(i=>xyz(i.mesh.position.clone().project(camera)))
  assert(fish.every(([x,y,z])=>Math.abs(x)<.89&&Math.abs(y)<.87&&Math.abs(z)<=1))
  sight.push({xyz:[x,y,z],fish})
}
const geometry=forgeLake(floor),objects=[],samples=[],parts=[]
let triangles=0,buffers=0,smallest=Infinity,closest=Infinity
for(const [i,{mesh,role,box}] of v.items.entries()){
  const g=mesh.geometry,a=g.attributes,p=a.position
  assert.equal(mesh.material,v.material)
  assert(!mesh.castShadow&&mesh.frustumCulled&&!mesh.isLight)
  assert(p.count%3===0&&a.normal.count===p.count&&a.color.count===p.count&&a.fire.count===p.count)
  const bytes=Object.values(a).reduce((n,k)=>n+k.array.byteLength,0)
  triangles+=p.count/3;buffers+=bytes
  assert(Object.values(a).every(k=>k.array.every(Number.isFinite)))
  const vector=j=>new T.Vector3().fromBufferAttribute(p,j)
  for(let j=0;j<p.count;j+=3){
    const o=vector(j),e=vector(j+1).sub(o),f=vector(j+2).sub(o)
    smallest=Math.min(smallest,e.cross(f).length()/2)
  }
  mesh.updateMatrixWorld()
  const b=new T.Box3()
  for(let n=0;n<p.count;n++)b.expandByPoint(vector(n).applyMatrix4(mesh.matrixWorld))
  if(i<2){
    const [x,,z]=plan.watch,dx=plan.home[0]-x,dz=plan.home[2]-z
    for(let n=0;n<p.count;n++){
      const point=vector(n),u=point.x-x,w=point.z-z
      const t=T.MathUtils.clamp((u*dx+w*dz)/(dx*dx+dz*dz),0,1)
      closest=Math.min(closest,Math.hypot(u-dx*t,w-dz*t))
    }
  }
  parts.push({name:mesh.name.split("/").slice(-2)[0],role,tile:mesh.userData.tile,triangles:p.count/3,bufferBytes:bytes,
    bounds:[xyz(b.min),xyz(b.max)],partNames:geometry[i].parts.map(s=>s.name)})
  objects.push({name:parts[i].name,vertices:[...p.array],rgb:[...a.color.array],fire:[...a.fire.array],
    matrix:[...mesh.matrixWorld.elements],parts:geometry[i].parts})
}
assert(smallest>1e-10&&closest>.7)
// Compare with the measured unmodified view, using all local triangles as an upper bound.
const relativeToReference=100*triangles/5332772
assert(relativeToReference<.1)
const seenAt=(x,level=2,below=false)=>{
  camera.position.set(x,4,74);v.draw(camera,level,below,0,.016)
  return v.root.visible?v.items.filter(e=>e.mesh.visible).length:0
}
assert.deepEqual([seenAt(-18),seenAt(72),seenAt(-18,2,true),seenAt(-18,0),seenAt(72,0)],[4,0,0,4,0])
let minY=Infinity,verified=0,tangentChecks=0,alignment=1
for(const blue of [false,true]){
  const last=new Map()
  for(let f=0;f<=78;f++){
    holder.pose(f/78,blue)
    const matrices=[]
    for(const {mesh,box} of v.items.slice(2)){
      mesh.updateMatrixWorld()
      const p=mesh.geometry.attributes.position,s=new T.Vector3(),m=mesh.matrixWorld
      matrices.push([...m.elements])
      const prev=last.get(mesh),point=mesh.position.clone()
      if(prev&&point.distanceTo(prev)>.001&&(!blue||f>=11)){
        const velocity=point.clone().sub(prev).normalize()
        const nose=new T.Vector3(1,0,0).transformDirection(m)
        alignment=Math.min(alignment,nose.dot(velocity))
        tangentChecks++
      }
      last.set(mesh,point)
      const b=new T.Box3()
      for(let j=0;j<p.count;j++){
        s.fromBufferAttribute(p,j).applyMatrix4(m)
        minY=Math.min(minY,s.y);b.expandByPoint(s)
      }
      assert(box.containsBox(b))
      verified++
    }
    samples.push({lane:blue?"jade":"cinnabar",frame:f+1,matrices})
  }
  const [red,jade]=v.items.slice(2)
  assert((blue?jade:red).mesh.position.y>plan.moon[1]+1.3)
}
assert(minY>.12&&alignment>.78&&tangentChecks>265)
const ref=JSON.stringify({plan,objects,samples})
const report={scope:"Standalone geometry. No player, timing or hardware FPS claim.",planSHA256:sha(read(join(code,"src/preview/m04-tour/lake-forge.json"))),
  geometrySHA256:sha(ref),parts,watersites,sight,meshesVisibleNear:4,meshesVisibleBeyondRange:0,meshesVisibleUnderground:0,
  newMaterials:0,newLights:0,newColliders:0,newTextures:0,relativeToReferencePercent:relativeToReference,triangles,bufferBytes:buffers,fishBoundsChecks:verified,fishDirectionChecks:tangentChecks,minNoseTangentDot:alignment,
  floorClearanceMinY:round(minY),minimumVertexGapToLampLineXZ:round(closest),westWindmillMargin:round(Math.hypot(plan.watch[0]+24,plan.watch[2]-85)-1.08-11),smallestTriangleArea:smallest,fixtureSHA256:sha(fixture)}
v.dispose();assert.equal(scene.children.length,0)
const contracts=require("./contracts.cjs")(require(join(out,moduleFile)),blank)
write("contracts.json",JSON.stringify(contracts,null,2)+"\n")
write("fixture.json",fixture)
write("paper.json",ref)
write("geometry.json",JSON.stringify(report,null,2)+"\n")
console.log(JSON.stringify({triangles,buffers,minY,closest,watersites}))

})().catch(e=>{console.error(e);process.exitCode=1})
