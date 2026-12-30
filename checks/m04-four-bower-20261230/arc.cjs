// Replay isolated art modules at the two recorded CPU views and two geometric estimates.
// There is no game instance here. No state, input or camera changes in Web.
const assert=require('node:assert/strict'), {join}=require('node:path')
const {sha,json,local,tree,control,cache,last,prior,low,plan,floor,blank,projectFrom,estimate,round}=require('./sight.cjs')
const tmp=process.argv.at(-1)
const delta=json(local('delta.json')),patch=sha(local('arc.patch'))
assert.equal(delta.patch,patch)
const a='src/preview/m04-tour/bower-art.ts'
assert.equal(sha(join(tmp,a)),delta.after[a])
assert.equal(sha(join(tree,a)),delta.before[a])
const native=json(control)
assert.equal(native.phase,'perch')
const input=native.events.find(e=>e.id==='view')
const count=Math.round(plan.span*60)
assert.equal(count,111)
const art=name=>{
 const {T,installTrail,dressBower}=require(join(tmp,name+'.cjs'))
 const visual=installTrail(new T.Scene(),new T.Group(),blank,floor)
 const display=dressBower(visual,new T.Group(),floor)
 const mesh=visual.items.find(o=>o.mesh.name.includes('swallowtail')).mesh
 assert.equal(mesh.geometry.attributes.position.count,386*3)
 return {T,visual,display,mesh}
}
const original=art('before'),option=art('after')
const {T}=original
assert.deepEqual(original.display.tips,option.display.tips)
const poses=Array.from({length:count+1},(_,i)=>{
 const pair=[original,option].map(({display,mesh})=>{
  display.pose(i/count)
  mesh.updateMatrixWorld()
  return {p:mesh.position.toArray(),rot:mesh.quaternion.toArray()}
 })
 const [before,after]=pair
 assert.deepEqual(before.rot,after.rot)
 for(const k of [0,2])assert.equal(before.p[k],after.p[k])
 if(!i||i===count)assert(Math.abs(before.p[1]-after.p[1])<1e-8)
 assert(after.p[1]<=before.p[1]+1e-8)
 for(const k of ['position','normal','color','fire']){
  const b=original.mesh.geometry.attributes[k],c=option.mesh.geometry.attributes[k]
  assert.deepEqual(b.array,c.array)
 }
 return pair.map(s=>s.p)
})
const mean=arr=>arr.reduce((a,b)=>a+b,0)/arr.length
const subjects=[
 ...[input,prior].map(e=>({source:'native-'+e.id,step:e.steps,foot:e.p,eye:e.eye,gap:e.gap,angle:e.angle,size:[800,450]})),
 {source:'Web-foot-estimate',step:last.steps,foot:last.p,gap:estimate(last.p),angle:[0,.115],size:[800,450]},
 {source:'old-low-estimate',step:low.lastFootModel.step,foot:low.lastFootModel.foot,gap:low.boom,angle:[0,low.pitch],size:low.viewport}]
const sample=s=>{
 const [w,h]=s.size,[yaw,pitch]=s.angle
 assert.equal(yaw,0)
 const {sways,project,eye,phases,sceneTris}=projectFrom(s.foot,pitch,s.gap,w,h,true)
 if(s.eye)assert(Math.hypot(...s.eye.map((x,i)=>x-eye[i]))<1e-10)
 const camera=new T.PerspectiveCamera(53,w/h,.07,950)
 camera.position.fromArray(s.eye??eye)
 camera.rotation.set(-pitch,0,0,'YXZ')
 camera.updateMatrixWorld(true)
 const check=({display,mesh},j)=>{
  display.pose(j/count)
  mesh.updateMatrixWorld()
  const [u,v,d]=project(...mesh.position.toArray())
  const center=mesh.position.clone().project(camera)
  assert(Math.abs((1+center.x)*w/2-u)<1e-8&&Math.abs((1-center.y)*h/2-v)<1e-8)
  const a=mesh.geometry.attributes.position,V=new T.Vector3()
  let ymin=Infinity,ymax=-Infinity
  for(let i=0;i<a.count;i++){
   V.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld).project(camera)
   assert(Math.abs(V.z)<1)
   const y=(1-V.y)*h/2
   ymin=Math.min(ymin,y);ymax=Math.max(ymax,y)
  }
  const inside=u>=0&&u<w&&v>=0&&v<h
  const n=inside?sways.filter(m=>m[Math.floor(v)*w+Math.floor(u)]<d).length:0
  return [round(u),round(v),round(ymin),round(ymax),inside?1:0,n]
 }
 const track=poses.map((_,i)=>[i,check(original,i),check(option,i)])
 assert.deepEqual(track[0][1],track[0][2])
 assert.deepEqual(track.at(-1)[1],track.at(-1)[2])
 const summary=k=>{
  const rows=track.map(q=>q[k])
  return {inFrame:rows.filter(r=>r[4]).length,wholeMeshAbove:rows.filter(r=>r[3]<0).length,
   anyVertexAbove:rows.filter(r=>r[2]<0).length,highestCentreY:Math.min(...rows.map(r=>r[1])),
   centreInsideAndClearOfGrass:rows.reduce((n,r)=>n+r[5],0),tested:rows.length*phases,
   landing:rows.at(-1),meanClearFraction:round(mean(rows.map(r=>r[5]/phases)))}
 }
 const before=summary(1),after=summary(2)
 if(s.eye){assert(before.wholeMeshAbove>0);assert.equal(after.inFrame,count+1);assert.equal(after.wholeMeshAbove,0)}
 return {...s,phases,sceneTriangles:sceneTris.length,before,after,track}
}
const records=subjects.map(sample)
const out={scope:'Native Three.js geometry only. Two frozen camera poses from a prior native walk and two terrain/nominal estimates. No live Web image, no route replay or new journal claim.',
 method:'Compare signed screen Y for all butterfly vertices and the mesh origin. A negative lower extent means all triangles lie above the viewport. Count centre points visible through meadow sway across 12 phases only. Exclude HUD, other vegetation and actors. Triangle depth around the origin is not a visual score.',
 patch,oldCameraTrace:sha(control),oldExporter:sha(cache),artSource:[delta.before[a],delta.after[a]],
 duration:plan.span,triangles:386,unchanged:['flower tips','endpoint transforms','all XZ','rotations','position and normal buffers','color and fire buffers'],
 maxLowering:round(Math.max(...poses.map(([b,c])=>b[1]-c[1]))),samples:poses.length,
 trackFormat:['sample number, divide by 111','original','optional'],tuple:['centre X','centre Y','upper extent Y','lower extent Y','centre in frame','in frame and clear of sway / 12'],records}
console.log(JSON.stringify(out))
