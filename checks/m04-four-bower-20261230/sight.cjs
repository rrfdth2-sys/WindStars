// Pure projection on a separate cached geometry export, no browser or interactive session.
// See the original 19246ae sight.cjs for the pinned exporter and wind model.
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const {join,resolve}=require('node:path')
const [cache,control,lowFile,tree,old,mounted]=process.argv.slice(2).map(p=>resolve(p))
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')
const json=p=>JSON.parse(fs.readFileSync(p))
const local=n=>join(__dirname,n)
assert.equal(sha(cache),'555439a15704aaa20d4b783587dc35ef3bf2597396986e58c44279f5742318fc')
assert.equal(sha(local('web.json')),'d75ae3c82d9b9f61ede31bb043cba29fc6da40769ba884f5a254c7c4346ba7fa')
assert.equal(sha(control),'6d830153c99a8da8de1c09ac66fe55e04ea783f6b97f566b21a093943d7fe19a')
assert.equal(sha(lowFile),'724628c106098c0b72b5f7c1ae7feecdd847ccabae3cabf986c1bd7405f944c9')
assert.equal(sha(mounted),'3bf9b2fea0f7726e023cb3e655aa5e2608c98f45ee6e4c8f4a18016c57158aac')
const pins={}
for(const k of ['nature.ts','land.ts','physics.ts','cartography/ravine-habitat.ts','preview/m04-tour/bower-art.ts','preview/m04-tour/bower-forge.json','preview/m04-d/art.ts','preview/m04-d/visual.ts']){
 const path='src/'+k
 pins[path]=sha(join(tree,path))
 assert.equal(sha(join(old,path)),pins[path])
}
const main=fs.readFileSync(mounted,'utf8'),guide=fs.readFileSync(join(tree,'src/preview/m04-tour/bower.ts'),'utf8')
assert.equal(sha(join(tree,'src/preview/m04-tour/bower.ts')),json(local('entry.json')).meadow['src/preview/m04-tour/bower.ts'])
for(const k of ['yaw = 0,','pitch = 0.115,','distance = 6.25,','target.y += 1.46','let dt = clamp((now - last) / 1000, 0, 0.1)','if (range < 2.15)','0.22','game.burst > 0 ? 64 : 53'])assert(main.includes(k))
const order=['simulate(step);','follow(dt);','m04tour.hint(p,yaw)','renderer.render(scene, camera);','m04tour.observe(camera,dt,']
let idx=-1
for(const tag of order){idx=main.indexOf(tag,idx+1);assert(idx!==-1,tag)}
assert(fs.readFileSync(join(tree,'src/physics.ts'),'utf8').includes('export const step = 1 / 60;'))
for(const k of ['jump<.006','Math.cos(yaw)>.86','Math.abs(clip.x)<.94','Math.abs(clip.y)<.9','Math.abs(clip.z)<=1','held+=Math.min(.08,delta)','if(held>=.32)k=2','if(k===2&&focused&&framed)','Math.min(.1,dt)','if(!focused||!display?.seen())'])assert(guide.includes(k),k)
const raw=json(local('web.json')),last=raw.path.at(-1)
assert.equal(last.steps,184)
const prior=json(control).events.find(e=>e.id==='observe'),low=json(lowFile)
const {T,plan,meadow,terrainSurface,height,dressBower,installTrail}=require(cache)
assert.deepEqual(plan.anchors,json(local('entry.json')).anchors)
const floor=(x,z)=>terrainSurface(height,x,z)
const blank={id:"isolated",tile:plan.tile,wings:[],stops:[],chips:[],plants:[]}
const visual=installTrail(new T.Scene(),new T.Group(),blank,floor)
const display=dressBower(visual,new T.Group(),floor)
display.pose(1)
const blue=visual.items.find(i=>i.mesh.name.includes("swallowtail")).mesh
blue.updateMatrixWorld()
const round=v=>Math.round(v*1000)/1000
const xyz=v=>v.toArray().map(round)
function estimate([x,Y,z],pitch=.115){
 const c=Math.cos(pitch),s=Math.sin(pitch),i=Math.floor(x),u=x-i
 const y=(x,z)=>Math.fround(height(x,z))
 const clearance=t=>{
  const tz=z+t*c,j=Math.floor(tz),v=tz-j
  const h=u+v<=1?y(i,j)*(1-u-v)+y(i+1,j)*u+y(i,j+1)*v:y(i+1,j)*(1-v)+y(i,j+1)*(1-u)+y(i+1,j+1)*(u+v-1)
  return Y+1.46+s*t-h
 }
 for(let j=1;j<=647;j++)if(clearance(j/100)<=0){
  let a=(j-1)/100,b=j/100
  for(let k=0;k<25;k++){const mid=(a+b)/2;if(clearance(mid)>0)a=mid;else b=mid}
  return Math.max(.09,a-.22)
 }
 return 6.25
}
function projectFrom(p,pitch,range,width,height,sweep=false){
const C=Math.cos(pitch),S=Math.sin(pitch),f=(height/2)/Math.tan(53*Math.PI/360)
const [cx,cy,cz]=[p[0],p[1]+1.46+range*S,p[2]+range*C]
const scene=new T.Scene()
meadow(scene)(cx,cz,2,cy,1)
const project=(x,y,z)=>{const d=(cz-z)*C+(cy-y)*S;return [width/2+f*(x-cx)/d,height/2-f*((y-cy)*C+(cz-z)*S)/d,1/d]}
const sceneTris=[]
scene.traverse(m=>{
 const g=m.geometry,a=g?.attributes
 if(!a?.sway)return
 assert(m.matrix.equals(new T.Matrix4()))
 const {position:t,sway:s}=a
 for(let n=g.drawRange.start;n<Math.min(g.drawRange.start+g.drawRange.count,g.index?.count??t.count);n+=3){
   const ids=[n,n+1,n+2].map(j=>g.index?g.index.getX(j):j),i=ids[0]
   if(t.getZ(i)<104||t.getZ(i)>cz+.5||t.getX(i)<(sweep?-6:-.8)||t.getX(i)>6)continue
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
// Double-sided, depth-tested samples in the full frame (sweep) or the right-hand landing area.
// Depth stored as reciprocal metres for perspective-correct interpolation.
const [X,Y,W,H]=sweep?[0,0,width,height]:[width/2,-48,width/2+72,height+48]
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
const phases=sweep?12:48
const sways=Array.from({length:phases},(_,i)=>{
 const mask=new Float32Array(W*H)
 for(const tri of sceneTris)cover(mask,tri.map(v=>bend(v,4*Math.PI*i/phases)))
 return mask
})
if(sweep)return {project,phases,sways,sceneTris,eye:[cx,cy,cz]}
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
 assert(bounds[0][0]>X&&bounds[0][1]<X+W&&bounds[1][0]>Y&&bounds[1][1]<Y+H)
 const onscreen=ids.filter(k=>k%W+X<width&&Math.floor(k/W)+Y>=0)
 const visible=sways.map(m=>onscreen.reduce((n,k)=>n+(m[k]<wing[k]?1:0),0)/ids.length)
 return {onScreen:onscreen.length,minOnScreen:round(Math.min(...visible)),meanOnScreen:round(avg(visible)),xyz:[x,y,z].map(round),pixel:mid.slice(0,2).map(round),bounds,silhouette:ids.length,min:round(Math.min(...fractions)),mean:round(avg(fractions)),clearCentre:spot(x,y,z),fractions:fractions.map(round)}
}
return {score,cx,cy,cz,project,sceneTris,phases,sways,X,Y,W,H}
}

module.exports={sha,json,local,tree,control,cache,raw,last,prior,low,T,plan,floor,blank,projectFrom,estimate,round}
if(require.main===module){
function view(p,pitch,range,w,h){
 const {score,cx,cy,cz,project,sceneTris}=projectFrom(p,pitch,range,w,h)
 const heads=display.tips.map(v=>{
  const [a,b,f]=project(...v.toArray())
  const ndc=[2*a/w-1,1-2*b/h]
  return {xyz:xyz(v),pixel:[a,b].map(round),ndc:ndc.map(round),within:Math.abs(ndc[0])<.94&&Math.abs(ndc[1])<.9&&1/f>=.07&&1/f<=950}
 })
 const perch=score(...blue.position.toArray())
 return {foot:p,pitch,range,viewport:[w,h],eye:[cx,cy,cz].map(round),heads,sceneTriangles:sceneTris.length,perch}
}
const check=estimate(prior.p)
assert(Math.abs(check-prior.gap)<.00001)
const ref=low.lastFootModel
const replay=view(ref.foot,low.pitch,low.boom,...low.viewport)
for(const k of ['min','mean','clearCentre','fractions','silhouette'])assert.deepEqual(replay.perch[k],ref.candidate[k])
const range=estimate(last.p)
const result=view(last.p,.115,range,800,450)
const record={
 scope:'Geometric estimates only. No Web frame, no new gameplay, no claim that the butterfly actually took flight or landed.',
 input:{cache:sha(cache),web:sha(local('web.json')),native:sha(control),oldLow:sha(lowFile),mounted:sha(mounted),matchingSources:pins},
 timing:{ordered:order.map(s=>s.split('(')[0]),fixedHz:60,capSeconds:.1,maxHeldPerObserve:.08,needHeld:.32,minEligibleObservations:4,hintBeforeObserve:true,postReleaseRows:raw.path.filter(s=>s.steps>160).map(s=>s.steps)},
 assumptions:'Estimate the boom from the first sampled terrain intersection with 0.22 m clearance. No other blockers, shoulder, shake, interpolated foot, dynamic FOV, UI, fern, flower or atmospheric effects. Camera yaw 0, FOV 53 degrees. No visibility from other mesh types inferred.',
 method:'Double-sided meadow sway triangles only, no gust. Project the settled butterfly silhouette and compare reciprocal depths at pixel centres over 48 phases sampled over 4*pi seconds. Discard triangles that cross the near plane. On-screen counts exclude clipped pixels.',
 control:{nativeFoot:prior.p,nativeBoom:prior.gap,terrainEstimate:check,lowFootDeltaMetres:Math.hypot(...last.p.map((n,j)=>n-ref.foot[j])),lowReplay:replay},
 estimate:result
}
console.log(JSON.stringify(record,null,1))
}
