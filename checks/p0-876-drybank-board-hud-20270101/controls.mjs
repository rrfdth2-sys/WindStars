// Evidence harness only. Run just the delivered route text block and original guide, not another game boot.
import {readFileSync as read} from 'node:fs'
import {resolve,join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {fixture,sha} from './native.mjs'
import {assess} from './visibility.mjs'
const manifest=JSON.parse(read(new URL('./candidate.json',import.meta.url)))
const root=resolve(process.argv[2]),test=resolve(process.argv[3])
const loadRef=(name,match)=>{
 const b=read(join(test,name))
 assert.equal(sha(b),match)
 return JSON.parse(gunzipSync(Buffer.from(b.toString(),'base64')))
}
const raw=loadRef('old-web.gz.b64','7d657ba8d3b90df3815a6fb5c8421c11e1e97438fd3fba038905b0fa80817d30')
const meta=JSON.parse(raw['run/meta.json'])
assert.equal(sha(raw['run/web.jsonl']),meta.rawHash)
const events=raw['run/web.jsonl'].trim().split('\n').map(k=>JSON.parse(k))
const stockRecord=JSON.parse(loadRef('old-mounts.gz.b64','6b24f1dfa1cc747694bbbc061b084dd4e7c6047a1bd0cf06d363afdfea34d6a5')['released-generate']).guideData
const captured=events.filter(v=>v.kind==='witness'&&v.tag==='panel').map(q=>q.graphics)
const selected=events.filter(v=>v.kind==='witness'&&v.tag==='choice').map(q=>q.record)
assert.deepEqual(selected,stockRecord.records)
const stock=read(join(root,'src/main.ts'),'utf8'),candidate=read(join(test,'directions/main.ts'),'utf8')
assert.equal(sha(stock),manifest.before);assert.equal(sha(candidate),manifest.after)
const json=JSON.stringify
function plate(mesh){
 const child=mesh.children[0],m=mesh.material.map
 const pack=q=>Object.fromEntries(Object.entries(q).filter(([k])=>k!=='uuid'&&k!=='id'&&k!=='map'))
 const pose=a=>a.matrix.clone().compose(a.position,a.quaternion,a.scale).elements
 const geom=g=>[g.type,g.groups,g.drawRange,Object.entries({...g.attributes,index:g.index}).map(([k,v])=>{
  const t=v.array
  return [k,Array.from(new Uint8Array(t.buffer,t.byteOffset,t.byteLength))]
 })]
 return {name:mesh.name,initial:mesh.visible,pose:[mesh.position.toArray(),mesh.quaternion.toArray(),mesh.rotation.toArray(),pose(mesh),mesh.userData.mountNormal,pose(child)],
  face:geom(mesh.geometry),back:geom(child.geometry),frontMaterial:pack(mesh.material),backMaterial:pack(child.material),
  texture:[m.image.width,m.image.height,m.flipY,m.colorSpace,m.type,m.format,m.magFilter,m.minFilter,m.wrapS,m.wrapT,m.anisotropy,m.generateMipmaps]}
}
function compact(q){
 const digest=v=>sha(json(v))
 const g=([t,u,v,w])=>digest([t,u,v,Object.fromEntries(w.map(([k,b])=>[k,sha(Buffer.from(b))]))])
 return {key:sha(q.name),initial:q.initial,pose:digest(q.pose),face:g(q.face),back:g(q.back),
  frontMaterial:digest(q.frontMaterial),backMaterial:digest(q.backMaterial),texture:digest(q.texture)}
}

function extract(src,start,stop){
 const x=src.indexOf(start),y=src.indexOf(stop,x)
 assert(x>=0&&y>x&&x===src.lastIndexOf(start),start)
 return src.slice(x,y)
}
function expressions(js){
 const old=extract(js,'const n1=H.next,Sl=h1??A.layer(R)','im(R.x,R.z,Nl,al,K,H,Sl,A,_.plan)')
 const end=old.slice(old.indexOf('const C1=P.swim?'))
 assert(end.includes('_.update(R,Sl,P.swim,_l)')&&end.includes('chart-tracking')&&end.includes('J.hint(R,Nl)'))
 const prefix=old.slice(0,old.indexOf(',Ol=Ll'))
 const adapt=(s,marker)=>{
  // Both original and new TypeScript ranges consist of plain JavaScript expressions.
  const block=extract(s,marker,'const wet=game.swim?pool(p):null;')
  return prefix+';{const p=R,layer=Sl,underground=Ll,next=n1,el=zl,wayfinding=_,mineHint=op;'+block+'}\n'+end
 }
 const inputs='R h1 H Ll _ op zl P N1 _l Bl ll Zp J r Os Vs Nl'.split(' ')
 const mount=body=>new Function(...inputs,'"use strict";'+body+';return zl("route").textContent')
 return {A:mount(old),sourceA:mount(adapt(stock,'const signed=underground && wayfinding.hasLocalMarker(')),
   B:mount(adapt(candidate,'const forkHint = underground ? mineHint(p) : "";')),suffix:sha(end)}
}
const {guide,scene,api,get,walls,rays,physics}=await fixture(root)
try{
assert.deepEqual(walls,[['network/rock',16806],['network/geology',32046]])
assert.equal(rays,268);assert(guide.available&&guide.signs&&guide.boards.length===5&&api.records.length===6)
const describe=()=>guide.boards.map(({mesh})=>compact(plate(mesh)))
const appearance=describe()
assert.deepEqual(appearance,captured)
assert.deepEqual(appearance,stockRecord.graphics.map(({image,...s})=>s))
assert.deepEqual(api.records.map(x=>sha(x.id)),selected.map(k=>k[0]))
assert.deepEqual(api.records.filter(x=>!guide.boards.some(b=>b.data===x)).map(x=>x.id),['mine-room'])
const V=api.Vector,first=guide.boards[0]
assert.equal(first.data.id,'ring-west')
const normal=new V().fromArray(first.mesh.userData.mountNormal)
const pos=first.mesh.position
const view=expressions(api.raw)
const collect=(step,opts)=>{
 const {p,layer,signs=true,suspended=false,under=true,wet=null,tracking='',yard='',next=null,fast=false,mobile=true}=opts
 const reads={}
 const invoke=(kind)=>{
  const counts=reads[kind]={hint:0,local:0,update:0}
  const proxy={
   hasLocalMarker(...a){counts.local++;return guide.hasLocalMarker(...a)},
   update(...a){counts.update++;return guide.update(...a)},
   get target(){return guide.target}
  }
  const hint=x=>{counts.hint++;return api.hint(x)}
  const text=view[kind](p,layer,{next},under,proxy,hint,get,{swim:!!wet},()=>wet,suspended,9,[],
    ()=>tracking,{active:()=>!!yard,hint:()=>yard},mobile,()=>null,()=>fast,0)
  const marks=guide.boards.map(b=>b.mesh.visible)
  if(kind==='A')collect.placed=marks;else assert.deepEqual(marks,collect.placed)
  return text
 }
 if(guide.signs!==signs)guide.setSigns(signs)
 const before=p.toArray(),beforeSetting=guide.signs
 const old=invoke('A'),ts=invoke('sourceA'),after=invoke('B')
 assert.equal(old,ts)
 assert.equal(guide.signs,beforeSetting)
 assert.deepEqual(p.toArray(),before)
 assert.deepEqual(reads.A,reads.sourceA)
 assert(Object.values(reads).every(c=>c.update===1&&c.hint<=1&&c.local<=1))
 const visible=guide.boards.filter(b=>b.mesh.visible).map(b=>b.data.id)
 const local=guide.hasLocalMarker(p,layer),hint=under?api.hint(p):null
 if(old!==after)assert(under&&local&&hint&&old===''&&after==='✧ '+hint&&!tracking&&(!yard||suspended))
 return {step,signs,local,visible,old,after,hint,reads}
}
const recorded=events.filter(x=>x.kind==='frame'&&x.level.startsWith('L-1'))
const switches=events.filter(v=>v.kind==='input'&&v.key==='waySigns'&&v.type==='click'&&v.trusted)
assert.deepEqual(switches.map(v=>v.step),[278,345])
const actual=[]
const count={A:{hint:0,local:0,update:0},B:{hint:0,local:0,update:0}}
const queries=[]
const saved=[]
function monitor(object,keys){
 for(const key of keys){
  const target=object[key]
  if(typeof target!=='function')continue
  const own=Object.hasOwn(object,key)
  saved.push(()=>{if(own)object[key]=target;else delete object[key]})
  object[key]=function(...args){queries.push(key);return target.apply(this,args)}
 }
}
monitor(api.Ray.prototype,['intersectObject','intersectObjects'])
monitor(physics,['ray','surface'])
monitor(physics.world,['updateSceneQueries','castRay','castRayAndGetNormal','intersectionsWithRay','intersectionWithShape','intersectionsWithShape','castShape','step'])
for(const e of recorded){
 const p=new V().fromArray(e.p),signs=!(e.step>switches[0].step&&e.step<=switches[1].step)
 const {old,after,local,hint,reads,visible}=collect(e.step,{p,layer:'L-1',signs})
 assert.equal(old,e.route,'Stock UI differs from the old Web route at '+e.step)
 assert.equal(after,'✧ '+hint)
 assert(hint)
 const side=p.clone().sub(pos).dot(normal)
 assert(side<0)
 assert.equal(local,signs&&p.distanceTo(pos)<10)
 for(const k of ['A','B'])for(const j in count[k])count[k][j]+=reads[k][j]
 actual.push({step:e.step,signs,near:local,marker:visible.length,distance:+p.distanceTo(pos).toFixed(4),
   side:+side.toFixed(4),A:old,B:after})
}
assert.equal(actual.length,49)
const delta=actual.filter(x=>x.A!==x.B)
assert.equal(delta.length,20)
const a=actual.find(v=>v.step===218)
assert.equal(a.B,'✧ 西 辉晶洞 · 东 矿梯 · 北 环线')
assert(!first.data.lines.some(v=>v[1].includes(a.B.slice(2))))
assert.equal(a.B,actual.find(v=>v.step===279).A)
const nearPoint=new V().fromArray(meta.near.p)
const place={p:nearPoint,layer:'L-1'}
const facePoint=pos.clone().addScaledVector(normal,3)
facePoint.y=nearPoint.y
const empty=new V(400,45,400)
const checks=[]
function guard(name,opts,diff=false){
 const q=collect(name,{...place,...opts})
 assert.equal(q.old!==q.after,diff,name)
 checks.push({name,changed:diff,signs:q.signs,near:q.local,visible:q.visible.length,A:q.old,B:q.after})
 return q
}
guard('rear notice',{},true)
guard('sign switch off',{signs:false})
guard('sign switch back on',{},true)
guard('other layer',{layer:'L-2'})
guard('temporarily suspended',{suspended:true},true)
guard('camera front point',{p:facePoint},true)
guard('camera front, switch off',{p:facePoint,signs:false})
const test10=pos.clone().addScaledVector(normal,10)
assert.equal(pos.distanceTo(test10),10)
guard('exactly 10 metres',{p:test10})
guard('outside local band',{p:pos.clone().addScaledVector(normal,10.01)})
guard('inside local band',{p:pos.clone().addScaledVector(normal,9.99)},true)
guard('surface route',{under:false,layer:'L0',p:empty,next:{x:445,y:52,z:460,name:'QA'}})
guard('surface complete',{under:false,layer:'L0',p:empty})
guard('outside mine, no hint',{p:empty})
// The first proposed "no cell" input was still inside a tall gallery. Keep it as a positive.
const upper=guard('synthetic high, still inside cell',{p:pos.clone().add(new V(0,7,0))},true)
assert(upper.local&&upper.hint)
const air=pos.clone().add(new V(0,-4,0))
const blank=guard('synthetic near but no cell hint',{p:air})
assert(blank.local&&!blank.hint&&!blank.after)
guard('synthetic near, no hint and switch off',{p:air,signs:false})
guard('tracked route overrides',{tracking:'QA-tracked'})
guard('yard hint overrides',{yard:'QA-yard'})
guard('water overrides',{wet:{body:{id:'echo-fixed',layer:'L-1'},depth:2,surfaceY:-9}})
guard('surface swimming overrides',{under:false,layer:'L0',p:empty,wet:{body:{id:'sample',layer:'L0'},depth:4,surfaceY:47}})
guard('suspended yard override',{suspended:true,yard:'QA-yard'},true)
const allSigns=[]
for(const {data,mesh}of guide.boards){
 const p=mesh.position.clone().addScaledVector(new V().fromArray(mesh.userData.mountNormal),2)
 p.y-=1.53
 const layer=data.at.layer
 const q=collect(data.id,{p,layer})
 const off=collect(data.id,{p,layer,signs:false})
 assert(q.local)
 assert(q.hint?q.after===off.old:q.after===q.old)
 assert.equal(off.old,off.after)
 const exact=!!q.hint&&data.lines.some(([,v])=>v===q.hint)
 allSigns.push({id:data.id,layer,A:q.old,B:q.after,off:off.old,exactLine:exact})
}
assert.equal(queries.length,0)
const runtimeCalls=saved.length
for(const f of saved.slice().reverse())f()
guide.setSigns(true)
guide.update(nearPoint,'L-1',false,false)
scene.updateMatrixWorld(true)
const poses=[]
const study=assess(api,guide,scene,nearPoint,poses)
assert.equal(poses.length,study.states.length)
monitor(api.Ray.prototype,['intersectObject','intersectObjects'])
monitor(physics,['ray','surface'])
monitor(physics.world,['updateSceneQueries','castRay','castRayAndGetNormal','intersectionsWithRay','intersectionWithShape','intersectionsWithShape','castShape','step'])
for(const [id,pose] of poses.entries()){
 const out=collect(pose.name,pose)
 assert(out.hint&&out.after==='✧ '+out.hint)
 Object.assign(study.states[id],{stockHidden:!out.old,candidateKept:true})
}
assert.equal(queries.length,0)
for(const restore of saved.slice(runtimeCalls).reverse())restore()
assert.equal(study.states.filter(v=>v.result==='projectable only').length,2)
const strip=v=>v.map(({initial,...x})=>x)
assert.deepEqual(strip(appearance),strip(describe()))
const evidence={
 mode:'Scoped native stock cave + JS-compatible route block. No browser, raster, whole-world boot or real-time movement.',
 original:sha(api.raw),candidate:sha(candidate),bodySuffix:view.suffix,sites:api.sites.map(x=>x.slice(2)),
 realCave:{walls,rays,records:api.records.length,panels:guide.boards.length,absent:['mine-room'],matchedFivePanelDigests:true,
  beforeAndAfterContentStable:true,sceneOnlyBodies:physics.world.bodies.len(),sceneOnlyColliders:physics.world.colliders.len()},
 sourceRoute:{previous:meta.rawHash,postReadyTrustedSwitches:switches.map(v=>v.step),samples:actual.length,
  matchStockWeb:actual.filter((q,i)=>q.A===recorded[i].route).length,recovered:delta.length,unchanged:actual.length-delta.length,
  changedOnlyFromEmpty:delta.every(q=>q.A===''&&q.B.length>2),reads:count,monitoredApis:runtimeCalls,
  extraRaysOrPhysicsCalls:queries.length,rows:actual},checks,allSigns,study
}
console.log(JSON.stringify(evidence,null,1))
}finally{physics.world.free()}
