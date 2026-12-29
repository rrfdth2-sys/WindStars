// Stationary foot from the published c29dc7d photograph. Offline geometry only.
// No browser, state edits, alternative camera in game or synthetic photograph.
const fs=require("node:fs"),assert=require("node:assert/strict"),crypto=require("node:crypto")
const {resolve,join}=require("node:path"),{createRequire}=require("node:module")
const temp=resolve(process.argv[4])
const out=resolve(process.argv[2]),code=join(out,"coach"),req=createRequire(join(code,"package.json"))
const read=p=>fs.readFileSync(p),write=(p,b)=>{
 const dest=join(temp,p)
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
  'export {meadow} from "./src/nature";',

  'export {height} from "./src/land";',
  'export {terrainSurface} from "./src/cartography/ravine-habitat";',
  'export {waters} from "./src/cartography/water/map";',
  'export {installTrail} from "./src/preview/m04-d/visual";',
  'export {flowers,swallowtail,dressBower} from "./src/preview/m04-tour/bower-art";',
  'export {default as plan} from "./src/preview/m04-tour/bower-forge.json";'
 ].join("\n")},define:{"import.meta.env":JSON.stringify({...observed.effective,PROD:true,DEV:false}),
  __WS_PRIVATE_CREEK__:"true",__WS_PRIVATE_FACADES__:"true"},bundle:true,format:"cjs",platform:"node",write:false})
const moduleFile="sight-"+sha(built.outputFiles[0].contents)+".cjs"
if(!fs.existsSync(join(temp,moduleFile)))write(moduleFile,built.outputFiles[0].contents)
assert.equal(sha(read(join(temp,moduleFile))),sha(built.outputFiles[0].contents))

const {T,plan,meadow,flowers,terrainSurface,height,dressBower,installTrail}=require(join(temp,moduleFile))
const floor=(x,z)=>terrainSurface(height,x,z)
const log=read(process.argv[5])
assert.equal(sha(log),'e9b548456d06221b0fa7afeecfdafbeb8684e1ad450f0e759f480b43ec83a2f4')
const prior=JSON.parse(log).states.find(s=>s.label==="landed")
const pitch=.115+62*.004,C=Math.cos(pitch),S=Math.sin(pitch),f=300/Math.tan(53*Math.PI/360)
const scene=new T.Scene()
const [fx,fy,fz]=prior.p
meadow(scene)(fx,fz+6.25*C,2,fy+1.46+6.25*S,1)
const blank={id:"isolated",tile:plan.tile,wings:[],stops:[],chips:[],plants:[]}
const visual=installTrail(new T.Scene(),new T.Group(),blank,floor)
const display=dressBower(visual,new T.Group(),floor)
display.pose(1)
const blue=visual.items.find(i=>i.mesh.name.includes("swallowtail")).mesh
blue.updateMatrixWorld()

const round=v=>Math.round(v*1000)/1000
const xyz=v=>v.toArray().map(round)
function projectFrom(p){
const [cx,cy,cz]=[p[0],p[1]+1.46+6.25*S,p[2]+6.25*C]
assert.equal(Math.floor(cz/10),Math.floor((fz+6.25*C)/10))
const project=(x,y,z)=>{const d=(cz-z)*C+(cy-y)*S;return [496+f*(x-cx)/d,300-f*((y-cy)*C+(cz-z)*S)/d,1/d]}
const sceneTris=[]
scene.traverse(m=>{
 const g=m.geometry,a=g?.attributes
 if(!a?.sway)return
 assert(m.matrix.equals(new T.Matrix4()))
 const {position:t,sway:s}=a
 for(let n=g.drawRange.start;n<Math.min(g.drawRange.start+g.drawRange.count,g.index?.count??t.count);n+=3){
   const ids=[n,n+1,n+2].map(j=>g.index?g.index.getX(j):j),i=ids[0]
   if(t.getZ(i)<104||t.getZ(i)>cz+.5||t.getX(i)<-.8||t.getX(i)>6)continue
   sceneTris.push(ids.map(j=>[t.getX(j),t.getY(j),t.getZ(j),s.getX(j)]))
 }
})
function bend([x,y,z,s],t){
 x+=s*(Math.sin(x*1.3+z*.7+t*2.5)*.07+.12*Math.sin(z*.52+t*2))
 const rx=x-p[0],rz=z-p[2]
 const a=s*.29*Math.max(0,1-Math.hypot(rx,rz)*.65)*Math.max(0,1-Math.abs(y-p[1])*.5)
 x+=rx*a;z+=rz*a
 const u=Math.min(1,Math.max(0,(Math.hypot(cx-x,cy-y,cz-z)-.33)/.85))
 y-=s*.58*(1-u*u*(3-2*u))
 return project(x,y,z)
}
// Double-sided, depth-tested samples in the right-hand part of the view.
// Depth stored as reciprocal metres for perspective-correct interpolation.
const X=524,Y=78,W=336,H=344
function cover(arr,[[x,y,z],[b,c,d],[e,g,h]]){
 if(Math.min(z,d,h)<=0||Math.max(z,d,h)>1/.07)return
 const l=Math.max(X,Math.floor(Math.min(x,b,e))),r=Math.min(X+W-1,Math.floor(Math.max(x,b,e)))
 const a=Math.max(Y,Math.floor(Math.min(y,c,g))),u=Math.min(Y+H-1,Math.floor(Math.max(y,c,g)))
 if(l>r||a>u)return
 const det=(c-g)*(x-e)+(e-b)*(y-g)
 if(Math.abs(det)<1e-8)return
 for(let j=a;j<=u;j++)for(let i=l;i<=r;i++){
   const m=((c-g)*(i+.5-e)+(e-b)*(j+.5-g))/det,n=((g-y)*(i+.5-e)+(x-e)*(j+.5-g))/det
   if(m<0||n<0||m+n>1)continue
   const k=(j-Y)*W+i-X
   arr[k]=Math.max(arr[k],z*m+d*n+h*(1-m-n))
 }
}
const phases=48
const sways=Array.from({length:phases},(_,i)=>{
 const mask=new Float32Array(W*H)
 for(const tri of sceneTris)cover(mask,tri.map(v=>bend(v,4*Math.PI*i/phases)))
 return mask
})
const pos=blue.geometry.attributes.position,V=T.Vector3
const verts=Array.from({length:pos.count},(_,j)=>new V().fromBufferAttribute(pos,j).applyMatrix4(blue.matrixWorld).sub(blue.position))
const avg=xs=>xs.reduce((a,b)=>a+b,0)/xs.length
function score(x,y,z){
 const points=verts.map(v=>project(v.x+x,v.y+y,v.z+z))
 const wing=new Float32Array(W*H)
 for(let j=0;j<points.length;j+=3)cover(wing,points.slice(j,j+3))
 const ids=[]
 for(let j=0;j<wing.length;j++)if(wing[j]>0)ids.push(j)
 const fractions=sways.map(m=>{
   let count=0
   for(const k of ids)if(m[k]<wing[k])count++
   return count/ids.length
 })
 const mid=project(x,y,z)
 const bounds=[0,1].map(i=>[Math.min(...points.map(t=>t[i])),Math.max(...points.map(t=>t[i]))].map(round))
 const spot=(x,y,z)=>{const [u,v,w]=project(x,y,z);return sways.filter(m=>m[(Math.floor(v)-Y)*W+Math.floor(u)-X]<w).length}
 return {xyz:[x,y,z].map(round),pixel:mid.slice(0,2).map(round),bounds,silhouette:ids.length,min:round(Math.min(...fractions)),mean:round(avg(fractions)),clearCentre:spot(x,y,z),fractions:fractions.map(round)}
}
return {score,cx,cy,cz,project,sceneTris,phases,sways,X,Y,W,H}
}
const p=prior.p,V=T.Vector3
const {score,cx,cy,cz,project,sceneTris,phases,sways,X,Y,W,H}=projectFrom(p)
const current=score(...blue.position.toArray())

const prev=resolve(process.argv[6])
const prevAudit=JSON.parse(read(join(prev,"audit.json")))
assert.equal(prevAudit.sourceSHA256,"1a1e0998c51e78759892b5e0fc87cdd48f85de99857ac44d665a513d7956f3c6")
assert.equal(JSON.parse(read(join(out,"audit.json"))).sourceSHA256,"7a52bc4f467979098a864d05783785f736779d06c5b6c3e8a840d8287f9cb2f7")
const delta=JSON.parse(read(join(out,"delta.json")))
for(const [site,keys] of [[prev,delta.before],[out,delta.after]])for(const k in keys){
 assert.equal(sha(read(join(site,"coach",k))),keys[k])
}
for(const k of ["nature.ts","land.ts","main.ts","game.ts","preview/m04-d/visual.ts","preview/m04-d/art.ts"]){
 assert(read(join(prev,"coach/src",k)).equals(read(join(out,"coach/src",k))))
}
const priorFile=fs.readdirSync(prev).filter(name=>/^paper-[a-f0-9]{64}\.cjs$/.test(name))
assert.equal(priorFile.length,1)
const priorPath=join(prev,priorFile[0])
assert.equal(sha(read(priorPath)),priorFile[0].slice(6,-4))
const old=require(priorPath)
const priorV=old.installTrail(new old.T.Scene(),new old.T.Group(),blank,floor)
const priorD=old.dressBower(priorV,new old.T.Group(),floor)
priorD.pose(1)
const priorB=priorV.items.find(i=>i.mesh.name.includes("swallowtail")).mesh
priorB.updateMatrixWorld()
assert.deepEqual(priorB.quaternion.toArray(),blue.quaternion.toArray())
assert.deepEqual(priorB.geometry.attributes.position.array,blue.geometry.attributes.position.array)
const before=score(...priorB.position.toArray())
const oldG=old.flowers(floor).geometry().attributes,newG=flowers(floor).geometry().attributes
const diff=[]
for(let j=0;j<newG.position.count;j++){
 if(![0,1,2].every(h=>newG.position.array[j*3+h]===oldG.position.array[j*3+h]))diff.push(j)
}
const start=diff[0],end=diff.at(-1)+1
assert(start*2===end&&diff.length===start)
for(const k in newG){
 const a=newG[k],b=oldG[k]
 assert.equal(a.count,b.count)
 const n=a.itemSize
 assert.deepEqual(a.array.subarray(0,start*n),b.array.subarray(0,start*n))
 assert.deepEqual(a.array.subarray(end*n),b.array.subarray(end*n))
 if(k==="color"||k==="fire")assert.deepEqual(a.array,b.array)
}
function contact(mesh,tip,attrs){
 const tail=new V(0,-.27,0).applyMatrix4(mesh.matrixWorld)
 const apex=new V(...tip.toArray());apex.y+=.51*.45
 const realTip=[...Array(18)].map((_,i)=>new V().fromBufferAttribute(attrs.position,end-18+i))
 assert(realTip.filter(v=>v.distanceTo(apex)<.00001).length===6)
 const [u,v,d]=project(...tail.toArray())
 const tailPhases=sways.filter(m=>m[(Math.floor(v)-Y)*W+Math.floor(u)-X]<d).length
 return {flower:xyz(tip),apex:xyz(apex),tail:xyz(tail),tipGapMM:round(tail.distanceTo(apex)*1000),tailPhases}
}
const original=contact(priorB,priorD.tips[1],oldG),settled=contact(blue,display.tips[1],newG)
assert(settled.tipGapMM<5&&current.min>.9&&current.clearCentre===phases)
const geometry=o=>JSON.parse(read(join(o,"geometry.json")))
const budget=o=>{
 const {triangles,objects,addedBufferBytes,movingBufferBytesPerPose,idleWrites,visibility}=geometry(o)
 return {triangles,batches:objects.length,byMesh:objects.map(o=>o.triangles),addedBufferBytes,movingBufferBytesPerPose,idleWrites,visibility}
}
assert.deepEqual(budget(prev),budget(out))
assert.deepEqual(geometry(prev).roots,geometry(out).roots)
assert.deepEqual(geometry(prev).spine,geometry(out).spine)
assert(read(join(out,'contracts.json')).equals(read(join(prev,'contracts.json'))))
// Nearby stationary feet along the same slope. Preserve the recorded foot's
// offset over terrain. These are sensitivity estimates, not additional walks.
const nearby=[fz-.1,fz+.1,fz+.46,107,107.46].map(z=>{
 const q=[fx,fy+floor(fx,z)-floor(fx,fz),z]
 const view=projectFrom(q)
 const sample=m=>{
  const s=view.score(...m.position.toArray())
  assert(s.bounds[0][0]>=X&&s.bounds[0][1]<X+W&&s.bounds[1][0]>=Y&&s.bounds[1][1]<Y+H)
  return {min:s.min,mean:s.mean,centre:s.clearCentre}
 }
 return {foot:q.map(round),aboveGround:round(view.cy-floor(view.cx,view.cz)),before:sample(priorB),candidate:sample(blue)}
})
console.log(JSON.stringify(nearby))
// Last real standing foot in the single short Web session. The original
// timer ended before flight. Use only its XYZ, never claim a new game image.
const runBytes=read(join(__dirname,"web.json"))
assert.equal(sha(runBytes),"c663b1677ddbfff690b1cb5931bdac14e55e2ce27f6a6e08020676607a39f10b")
const live=JSON.parse(runBytes),last=live.path.at(-1)
assert(last[0]===204&&last[4]&&!last[5]&&last[6].includes("站稳看花")&&!live.images.landed)
const foot=last.slice(1,4),t=projectFrom(foot)
const lastFootModel={step:last[0],foot,before:t.score(...priorB.position.toArray()),candidate:t.score(...blue.position.toArray())}
console.log('projected only',lastFootModel.before.mean,lastFootModel.candidate.mean,lastFootModel.candidate.min,lastFootModel.candidate.clearCentre)
const report={
 lastFootModel,nearby,
 scope:"Offline projection at previous real foot. Nominal unobstructed boom. Original meadow triangles only. Neither a color render nor a guarantee for other angles. Excludes fern, separate undergrowth, other world meshes, UI, camera collision and gusts.",
 method:"Sample the meadow vertex shader at 48 equal phases over 4*pi seconds, zero gust, walker at recorded foot. Compare reciprocal depth at each butterfly silhouette pixel centre. Exclude triangles crossing the near plane. Fractions are unblocked silhouette area. Contact is measured at the actual posed tail against the cone apex.",
 photoSHA256:JSON.parse(log).images.landed.sha256,
 foot:p,frame:prior.frame,pitch:round(pitch),yaw:0,boom:6.25,fov:53,viewport:[992,600],camera:[cx,cy,cz].map(round),
 phaseCount:phases,sourceTrianglesInNeighbourhood:sceneTris.length,region:[X,Y,W,H],
 before:{...before,contact:original},candidate:{...current,contact:settled},
 sameBuffersOutsideGoldStem:true,changedFlowerVertexRange:[start,end],fieldCount:newG.position.count,
 originalBudget:budget(prev),candidateBudget:budget(out),sameSpine:true,sameFernRoots:true,sameContracts:true
}
write("sight.json",JSON.stringify(report,null,2)+"\n")
console.log("model",before.min,current.min,before.mean,current.mean,JSON.stringify(current.pixel),original,settled,start,end)

})().catch(err=>{console.error(err);process.exitCode=1})
