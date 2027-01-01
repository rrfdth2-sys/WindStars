// DryBank 876 CPU/DOM startup. The private QA renderer creates lists only.
import {readFileSync as read,writeFileSync as write,readdirSync,lstatSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
const [root,three,out]=process.argv.slice(2,5).map(k=>resolve(k))
const here=p=>new URL('../'+p,import.meta.url)
const environment=here('p0-mobile-present-20261230/env.mjs')
const lists=here('p0-render-870-20261231/lists.mjs')
const digest=b=>createHash('sha256').update(b).digest('hex'),J=JSON.stringify
import {closure,original,manifest} from './release.mjs'
const app=process.argv[7]&&resolve(process.argv[7])
const web=join(app||root,'web'),m=JSON.parse(read(join(root,'trace-build.json')))
assert.equal(m.mode,'stock');assert.equal(m.source,'34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145')
assert.equal(m.raw,'574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee')
assert.equal(m.observed,'42fb21e8c92f15e023248c3151ecbd667f4f5478672e839b62752490dc49158b')
assert.equal(digest(read(join(root,'dom.json'))),'8eaa0f4a3757def19ce2765f142e0bc034b0d5a44de855d8df55ef3c0a7a141a')
assert.equal(digest(read(environment)),'c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086')
const files=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
 const path=join(web,name),s=lstatSync(path)
 assert(!s.isSymbolicLink())
 return s.isFile()?[{name,bytes:s.size,sha256:digest(read(path))}]:[]
})
assert.equal(digest(J(files)),app?manifest:m.observed)
const launch=files.filter(f=>/^assets\/index-.*\.js$/.test(f.name))
assert.equal(files.length,101);assert.equal(launch.length,1)
// Only the HTML descriptor is taken from the pre-existing DOM fixture. All game fetches go to the selected root.
const domHook=registerHooks({load(url,ctx,next){
 const got=next(url,ctx)
 if(url!==environment.href||!app)return got
 const s=Buffer.from(got.source).toString()
 return {...got,source:s.replace("join(dir,'dom.json')",J(join(root,'dom.json')))}
}})
const {host}=await import(environment.href),env=host(app||root),el=env.id
domHook.deregister()
assert.equal(digest(read(lists)),'29f5ab38ec311f4edf8fab5fa978fd708e449c86d91b62ab7d849224379722bb')
assert.equal(digest(read(join(three,'src/Three.Core.js'))),'7058d79a1e5b06173401fbe79d331c4af4c73198c74add964771b5bd7f1afd1b')

Object.assign(globalThis,{innerWidth:1280,innerHeight:720,devicePixelRatio:1,matchMedia:q=>({media:q,matches:false,addEventListener(){}})})
const ui=globalThis.HTMLElement.prototype
if(!('firstChild'in ui))Object.defineProperty(ui,'firstChild',{get(){return this.children[0]}})
const originalFetch=globalThis.fetch
assert.equal(localStorage.length,0)
let probes=0
globalThis.fetch=async(r,o)=>{
 const url=new URL(typeof r==='string'?r:r.url??r,location.href)
 if(url.href==='https://appassets.androidplatform.net/__windstars_installed_build.json'){
  probes++;return new Response(null,{status:204})
 }
 return originalFetch(r,o)
}

const {setup}=await import(lists.href)
import {bind,testDigest,moduleSha,self} from './bind.mjs'
import {lookup,describe,packMount,check} from './reader.mjs'
const mode=process.argv[5]||'A'
assert(['generate','A','B','fault'].includes(mode))
const tree=resolve(three,'../..')
const pinned=app?closure(tree,app):null
const contract=app?pinned.contract:bind(tree)
const tests=testDigest(),entry=pathToFileURL(join(web,launch[0].name))
const on=mode==='B'||mode==='fault'
import {expected,delivered} from './reference.mjs'
const seal=(app?delivered:expected).seal
const table=on?(()=>{try{return read(process.argv[6],'utf8')}catch{return null}})():null
import {assemble,undo} from './delta.mjs'
const useEmbedded=!!app&&mode==='B'
const source=read(entry,'utf8')
const patch=assemble(source,tree,app,table,useEmbedded)
assert.equal(patch.enabled,useEmbedded)
if(patch.enabled)assert.equal(undo(patch.source,patch),source)
else assert.equal(patch.source,source)
const stamp=()=>performance.now(),r=n=>+n.toFixed(3)
const cpu=()=>{const c=process.threadCpuUsage();return(c.user+c.system)/1e3}
const start=()=>[stamp(),cpu()],since=([t,c])=>[r(stamp()-t),r(cpu()-c)]
const labels=[],pulse=[],passes={},rows=[],guideData={}
let gameGuide,ts,epoch,t0,guideContext,seenModule,runFixture=false,rayCount=0
function label(name){if(t0)labels.push([name,...since(t0),pulse.length])}
const draw=(pass,c,g,mat,obj,grp,start,count,instances,tris)=>{
 const a=passes[pass]??=[0,0,0]
 a[0]++;a[1]+=tris
 if(obj.name?.startsWith('wayfinding/'))a[2]++
}
await setup(three,{begin(p){label(p+'List')},draw,end(p){label(p+'End')}})
globalThis.__takeMount=(s,x)=>{if(!runFixture)rows.push([s.id,packMount(x)])}
globalThis.__probeRay=()=>{rayCount++}
function runtimeInput(walls,signs,ray,Mesh,Raycaster,front,back,bronze){
 return {rock:walls,signs,ray,Mesh,Raycaster,front,back,bronze,revision:'180',contract}
}
globalThis.__validateEmbedded=f=>{
 const begin=start()
 const hit=f()
 guideData.validation=since(begin)
 guideData.hit=hit!==null
 return hit
}
let faultChoice=null
globalThis.__boardInput=(...args)=>{
 const input=runtimeInput(...args)
 if(runFixture)return faultChoice(input)
 guideContext=input
 if(mode==='generate'){
  const started=start()
  const stamp=describe(input,digest)
  const refMs=since(started)
  const local=start()
  assert.deepEqual(describe(input),stamp)
  Object.assign(guideData,{stamp,refMs,localMs:since(local)})
 }
 if(!on)return null
 const begin=start()
 const found=lookup(input,table,seal)
 guideData.validation=since(begin)
 guideData.hit=found!==null
 return found
}
function bounds(g){
 const bits={}
 for(const [name,v] of Object.entries({...g.attributes,index:g.index}))bits[name]=digest(new Uint8Array(v.array.buffer,v.array.byteOffset,v.array.byteLength))
 return digest(J([g.type,g.groups,g.drawRange,bits]))
}
function fingerprint(guide){
 return guide.boards.map(({mesh})=>{
  const child=mesh.children[0],map=mesh.material.map
  assert(!mesh.visible&&child.name==='wayfinding/masonry-backing'&&map.image?.width===512)
  const pack=m=>digest(J(Object.fromEntries(Object.entries(m).filter(([k])=>k!=='uuid'&&k!=='id'&&k!=='map'))))
  const pixels=map.image.getContext('2d').getImageData(0,0,map.image.width,map.image.height).data
  const pose=m=>m.matrix.clone().compose(m.position,m.quaternion,m.scale).elements
  return {key:digest(mesh.name),initial:mesh.visible,pose:digest(J([mesh.position.toArray(),mesh.quaternion.toArray(),mesh.rotation.toArray(),pose(mesh),mesh.userData.mountNormal,pose(child)])),
   face:bounds(mesh.geometry),back:bounds(child.geometry),frontMaterial:pack(mesh.material),backMaterial:pack(child.material),image:digest(pixels),
   texture:digest(J([map.image.width,map.image.height,map.flipY,map.colorSpace,map.type,map.format,map.magFilter,map.minFilter,map.wrapS,map.wrapT,map.anisotropy,map.generateMipmaps]))}
 })
}
globalThis.__observeGuide=(scene,world,phys,ctor,make)=>{
 const state=()=>[phys.world.bodies.len(),phys.world.colliders.len()]
 guideData.before=state()
 label('guide')
 const begin=start()
 gameGuide=make()
 guideData.creation=since(begin)
 label('guideEnd')
 guideData.after=state()
 guideData.calls=rayCount
 assert.deepEqual(guideData.before,guideData.after)
 assert(gameGuide.available&&rows.length===6&&gameGuide.boards.length===5)
 const hashes=rows.map(([k,p])=>[digest(k),p===null?null:digest(J(p))])
 guideData.records=hashes
 guideData.negative=rows.flatMap(([k,p],i)=>p===null?[i]:[])
 guideData.graphics=fingerprint(gameGuide)
 label('guideProofEnd')
 assert(guideData.negative.length===1)
 if(mode==='generate'){
  assert.equal(rayCount,268)
  const text=J({schema:1,contract,...guideData.stamp,rows})+'\n'
  const signed=digest(text)
  const test=check(guideContext,text,signed)
  assert.deepEqual(guideContext.signs.map(k=>[k.id,packMount(test.get(k))]),rows)
  write(process.argv[6],text,{flag:'wx',mode:0o600})
  const report={mode,contract,tests,seal:signed,tableBytes:Buffer.byteLength(text),moduleSha:app?original:moduleSha,seenModule,guideData}
  write(out,J(report)+'\n');console.log(guideData.stamp,guideData.localMs,guideData.creation,signed);process.exit(0)
 }
 if(mode==='fault')faults(scene,world,phys,ctor)
 return gameGuide
}
// UTF-16 offsets verified against the entire existing QA module, no rebuilding or writing it.
function transform(s){
 assert.equal(digest(s),app?original:moduleSha)
 const changes=app?[
  [1233762,15,()=>'globalThis.__boot=rw();'],
  [1227140,0,()=>'globalThis.__snap=()=>({canvas:s,camera:a,game:P,phys:x,scene:d,rail:E,quality:h,last:Zt,resolution:c,hero:V,step:a1});'],
  [1147247,13,v=>'globalThis.__observeGuide(d,A,x,Ip,()=>'+v+')'],
  [1145770,6,()=>'new globalThis.CPUOnly'],
  [1144994+'function z6(n){'.length,0,()=>'globalThis.failBoot=n;'],
  [843550,0,()=>'const __boardTable=globalThis.__boardInput(o,Xr,s,Cl,W2,d,r,h);'],
  [843851,24,v=>'(globalThis.__probeRay(),'+v+')'],
  [844247,0,()=>';globalThis.__takeMount(c,x)']
 ]:[
  [1147276,13,v=>'globalThis.__observeGuide(d,A,x,Pp,()=>'+v+')'],
  [843541,0,()=> 'const __boardTable=globalThis.__boardInput(o,Hr,s,Cl,D2,d,r,h);'],
  [843842,24,v=>'(globalThis.__probeRay(),'+v+')'],
  [844238,0,()=>';globalThis.__takeMount(c,x)']
 ]
 if(useEmbedded){
  // Both insertions are the privately assembled release delta plus an external timer.
  const row=changes.find(q=>q[0]===patch.insertion)
  row[2]=()=>patch.init.replace(patch.expression,()=> 'globalThis.__validateEmbedded(()=>'+patch.expression+')')
  changes.push([patch.query,0,()=>patch.branch])
  let plain=s
  for(const [idx,text] of [[patch.query,patch.branch],[patch.insertion,patch.init]])plain=plain.slice(0,idx)+text+plain.slice(idx)
  assert.equal(plain,patch.source)
 }
 else if(on)changes.push([app?843611:843602,0,()=>'__boardTable?__boardTable.get(c):'])
 for(const [i,n,fn] of changes.sort((a,b)=>b[0]-a[0]))s=s.slice(0,i)+fn(s.slice(i,i+n))+s.slice(i+n)
 return s
}
registerHooks({load(url,ctx,next){
 const got=next(url,ctx);if(url!==entry.href)return got
 const s=transform(Buffer.from(got.source).toString())
 seenModule=digest(s)
 return {...got,source:s}
}})
// Tests use copies only. Each actual fallback goes through the original CaveGuide in an isolated scene.
function faults(scene,world,phys,ctor){
 const input=guideContext
 const result={mode,contract,seal,seenModule,guideData,reject:[],replayed:[]}
 if(!guideData.hit){
  console.log('No hit on fresh boot',describe(input,digest),JSON.parse(table).key)
  throw Error('not stable across processes')
 }
 assert.equal(guideData.calls,0)
 assert.deepEqual(describe(input,digest),describe(input))
 const clone=x=>Object.create(Object.getPrototypeOf(x),Object.getOwnPropertyDescriptors(x))
 const node=(base,k,prop,value)=>({...base,rock:base.rock.map((a,i)=>i===k?Object.assign(clone(a),{[prop]:value}):a)})
 const changed=(base,k,attr)=>{
  const g=clone(base.rock[k].geometry)
  const y=clone(attr==='index'?g.index:g.attributes[attr])
  y.array=y.array.slice()
  if(attr==='index'){y.array[0]=y.array[0]===0?1:0;g.index=y}
  else{y.array[0]+=.125;g.attributes={...g.attributes,[attr]:y}}
  return node(base,k,'geometry',g)
 }
 const bad=(title,b=input,src=table,sig=seal)=>{
  assert.equal(lookup(b,src,sig),null,title)
  let reason
  try{check(b,src,sig)}catch(e){reason=e.message}
  assert(reason)
  result.reject.push([title,reason])
 }
 bad('missing',input,null)
 bad('truncated',input,table.slice(0,-5))
 bad('substituted negative',input,table.replace('null','[]'))
 bad('wrong seal',input,table,'0'.repeat(64))
 bad('version',{...input,revision:'181'})
 bad('algorithm',{...input,contract:'0'.repeat(64)})
 bad('definition order',{...input,signs:[...input.signs].reverse()})
 bad('one missing definition',{...input,signs:input.signs.slice(1)})
 const signs=structuredClone(input.signs)
 signs[3].at.x+=.001
 bad('changed anchor',{...input,signs})
 bad('wall order',{...input,rock:[...input.rock].reverse()})
 for(const [i,k] of [[0,'index'],[1,'position'],[0,'normal'],[1,'color'],[0,'survey']])bad(k,changed(input,i,k))
 const m=input.rock[0]
 const matrix=m.matrixWorld.clone();matrix.elements[12]+=.1
 bad('world translation',node(input,0,'matrixWorld',matrix))
 const material=clone(m.material);material.side=0
 bad('side',node(input,0,'material',material))
 const shader=clone(m.material);shader.vertexShader+=' '
 bad('shader',node(input,0,'material',shader))
 const g=clone(m.geometry);g.drawRange={start:3,count:30}
 bad('drawRange',node(input,0,'geometry',g))
 bad('override',node(input,0,'raycast',()=>{}))
 const layer=clone(m.layers);layer.mask=0
 bad('layer',node(input,0,'layers',layer))
 const ray=clone(input.ray);ray.far-=.5;bad('ray length',{...input,ray})
 const b=clone(input.bronze);b.roughness-=.1;bad('back material',{...input,bronze:b})
 const rr=JSON.parse(table)
 for(const [k,f] of [['partial table',t=>t.pop()],['ids out of sequence',t=>t.reverse()],
   ['non-axis',t=>{t[1][1][3]=.5}],['missing result',t=>{t[0].length=1}]]){
  const x=structuredClone(rr);f(x.rows)
  const body=J(x);bad(k,input,body,digest(body))
 }
 runFixture=true
 const trial=(kind,original)=>{
  const root=new scene.constructor()
  const targets=kind==='geometry'?changed(input,1,'position').rock:input.rock
  for(const src of targets){
   const a=src.clone(false)
   a.geometry=src.geometry
   a.material=src.material
   root.add(a)
  }
  let found,reason
  faultChoice=h=>{
   if(original)return null
   let raw=table
   if(kind==='missing')raw=null
   if(kind==='identity')h={...h,signs:[...h.signs].reverse()}
   found=lookup(h,raw,seal)
   try{check(h,raw,seal)}catch(e){reason=e.message}
   return found
  }
  rayCount=0
  const g=new ctor(root,world,phys)
  return {calls:rayCount,hit:!!found,reason,graphics:digest(J(fingerprint(g)))}
 }
 for(const kind of ['exact','missing','identity','geometry']){
  const a=trial(kind,true),b=trial(kind,false)
  assert.equal(a.graphics,b.graphics,kind)
  assert.equal(b.hit,kind==='exact',kind)
  assert(a.calls>0&&b.calls===(kind==='exact'?0:a.calls),kind)
  result.replayed.push({kind,a,b})
 }
 assert.deepEqual(describe(input),{key:rr.key,bytes:rr.bytes})
 assert.deepEqual([phys.world.bodies.len(),phys.world.colliders.len()],guideData.before)
 result.kind='counterexamples with copies, no actor input'
 write(out,J(result)+'\n')
 console.log('verified',result.reject.length,result.replayed.map(o=>[o.kind,o.a.calls,o.b.calls]))
 process.exit(0)
}

const frames=[],actions=[]
const wait=()=>new Promise(done=>setImmediate(done))
function capture(stage){
 const st=__snap(),{canvas,phys,rail,game}=st,a=canvas.c03ReadOnly,s=canvas.__p0SealedRead(),g=canvas.__p0Guard53(),sol=canvas.__p0SolverRead(),y=JSON.parse(canvas.dataset.m02UnifiedYard||'null')
 assert.equal(st.quality,2);assert.equal(st.resolution,1)
 assert(g.vehicles===5&&g.lifts===2&&a.bones===65&&a.clips.length===28&&a.courtSkills)
 assert(!rail.mounted()&&!a.busy&&game.health===100&&st.step===1/60)
 assert(s.buffers.length===2&&s.buffers.every(Boolean)&&!s.fallback&&!sol.bypass&&sol.restored===s.steps&&sol.steps===s.steps)
 if(!y)assert(stage==='birth'&&s.steps===0,'missing published yard tick')
 else assert(!y.routeGrant&&y.receiver.closed&&y.receiver.bufferEnabled&&y.receiver.bufferSolid&&!y.receiver.authority&&!y.receiver.donorMounted)
 assert(phys.capsule.isEnabled())
 assert(!s.fallback&&s.active>0)
 const d=structuredClone(passes)
 for(let k in passes)delete passes[k]
 assert.equal(a.renderer.calls,Object.values(d).reduce((v,k)=>v+k[0],0))
 assert.equal(a.renderer.triangles,Object.values(d).reduce((v,k)=>v+k[1],0))

 const p=game.p,layer=gameGuide.world.layer(p),show=gameGuide.signs
 const dist=gameGuide.boards.map(b=>p.distanceTo(b.mesh.position))
 const visible=gameGuide.boards.flatMap((b,i)=>b.mesh.visible?[i]:[])
 const ids=gameGuide.boards.flatMap((b,i)=>b.data.at.layer===layer&&show?[i]:[])
 const local=gameGuide.hasLocalMarker(p,layer)
 const route=el('route').textContent
 const view=el('en').textContent
 const f={stage,steps:s.steps,receiver:y?'safe':'pre',layer,view,p:a.p,grounded:a.grounded,anim:a.anim,quality:st.quality,resolution:st.resolution,
  size:[canvas.width,canvas.height],renderer:a.renderer,passes:d,bones:a.bones,clips:a.clips.length,
  colliders:a.colliders,bodies:a.bodies,active:s.active,sealed:s.total,vehicles:g.vehicles,lifts:g.lifts,restored:sol.restored,buffers:s.buffers,
  signs:show,d0:r(dist[0]),local,visible,route,queries:s.queries,
  world:digest(J(gameGuide.boards.map(b=>[b.mesh.matrixWorld.elements,b.mesh.children[0].matrixWorld.elements])))}
 frames.push(f)
 if(!stage.startsWith('east')||frames.length%5===0)console.log(stage,s.steps,layer,a.p.map(r),visible,f.d0,route)
 assert.deepEqual(visible,ids.filter(i=>dist[i]<19).slice(0,3))
 assert.equal(local,ids.some(i=>dist[i]<10))
 assert(view.startsWith(layer+' '))
 if(layer==='L-1')assert(local?route==='':route.startsWith('✧ '))
 return f
}
async function run(){
 await wait()
 t0=start();label('import')
 const beat=()=>pulse.push([...since(t0),labels.length])
 const timer=setInterval(beat,16)
 await import(entry);label('importReturned')
 await globalThis.__boot;label('bootReturned')
 ts=__snap().last
 label('firstRAF');env.raf(ts);label('firstReturn')
 for(let i=0;i<500&&document.body.dataset.ready!=='1';i++){await wait();if(globalThis.failBoot)throw globalThis.failBoot}
 assert.equal(document.body.dataset.ready,'1')
 label('readyObserved');clearInterval(timer);beat()
 const loadedAtReady=env.loaded.size
 const first=capture('birth')
 assert(Math.hypot(first.p[0],first.p[2]-115)<.1&&first.layer==='L0'&&!first.local)
 assert.equal(guideData.calls,on?0:268)
 assert(!on||guideData.hit)
 assert.equal(gameGuide.boards[0].data.id,'ring-west')
 assert.deepEqual(guideData.negative,[0])
 label('firstActive');env.raf(ts+=100);label('firstActiveEnd')
 t0=null
 capture('active')
 const click=id=>{
  const x=el(id)
  assert(x?.isConnected&&!x.disabled&&typeof x.onclick==='function',id)
  actions.push([id,frames.at(-1).steps])
  x.click()
 }
 const button=key=>{
  const e=new KeyboardEvent(key,{code:'KeyD'})
  assert(!e.isTrusted)
  actions.push([key,e.code,frames.at(-1).steps])
  window['on'+key](e)
 }
 const dialog=document.querySelector('dialog')
 click('settings')
 const high=el('quality')
 assert.equal(high.selectedIndex,2)
 if(el('adaptive').checked)el('adaptive').click()
 assert(!el('adaptive').checked);click('close')
 const frame=async name=>{env.raf(ts+=100);await wait();return capture(name)}
 click('map');await wait()
 assert(dialog.open&&el('title').textContent.startsWith('自由传送'))
 const tab=el('layerNav').children.find(t=>t.dataset.layer==='L-1')
 assert(tab?.isConnected&&!tab.disabled);actions.push(['layer','L-1']);tab.click()
 const id='windstars.base.strata.crystal'
 assert(el(id)?.textContent.includes('辉晶洞窟'))
 click(id)
 assert(!dialog.open,el('ws-travel-note')?.textContent)
 ts=__snap().last
 const landing=await frame('landing')
 assert(landing.layer==='L-1'&&!landing.local)
 let f=await frame('settle')
 button('keydown')
 try{
  for(let i=1;i<=42&&f.d0>6.75;i++)f=await frame('east'+i)
 }finally{button('keyup')}
 f=await frame('release')
 assert(f.local&&f.visible.includes(0)&&f.grounded)
 assert(frames.some(k=>k.layer==='L-1'&&k.visible.includes(0)&&!k.local&&k.signs))
 const toggle=async (name,value)=>{
  click('map');await wait();click('wayNavigate')
  assert.equal(el('waySigns').textContent,value?'路牌：关':'路牌：开')
  click('waySigns');click('close');assert(!dialog.open)
  ts=__snap().last
  const c=await frame(name)
  assert.equal(c.signs,value);assert.equal(c.local,value)
  assert.equal(c.visible.includes(0),value)
 }
 await toggle('signsOff',false);await toggle('signsOn',true)
 assert(!env.errors.length&&!globalThis.failBoot)
 assert.equal(rayCount,guideData.calls)
 assert.equal(frames.at(-1).passes.main[2],2)
 assert.equal(frames.at(-2).passes.main[2],0)
 assert(frames.every(f=>f.quality===2&&f.resolution===1&&f.size.join('x')==='1280x720'))
 const result={mode,node:process.version,contract,tests,seal,moduleSha:app?original:moduleSha,seenModule,stock:m.source,raw:m.raw,
  plan:patch.sha||digest(source),deltaBytes:Buffer.byteLength(patch.source)-Buffer.byteLength(source),guideData,labels,pulse,actions,frames,probes,loadedAtReady,loadedAtEnd:env.loaded.size,maxRSSKiB:process.resourceUsage().maxRSS,rayCount}
 write(out,J(result)+'\n')
 console.log(mode,guideData.creation,guideData.validation,labels.find(q=>q[0]==='readyObserved'),frames.length,rayCount)
}
try{
 await run()
 process.exit(0)
}catch(e){
 console.error(String(e?.stack||e).slice(-900))
 write(out+'.partial',J({mode,contract,guideData,frames,actions,labels,pulse,probes,errors:env.errors.length,seenModule})+'\n')
 process.exit(1)
}
