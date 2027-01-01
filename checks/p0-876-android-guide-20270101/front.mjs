// Load the exact verified Android Web bundle. All hooks are confined to this process. No rasterisation, page or save data.
import {readFileSync as read,writeFileSync as write,readdirSync,lstatSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
import {setup} from '../p0-876-unified-source-20270101/lists.mjs'
import {observe,sha as digest} from '../p0-876-unified-source-20270101/fixture.mjs'
const [root,tree,session,out]=process.argv.slice(2,6).map(s=>resolve(s))
const kind='mobile',android=true
const alternative=process.argv[6]==='guide',index=alternative?5:4
const eyes=[],signs=[]
assert(['pc','mobile'].includes(kind))
const J=JSON.stringify,get=p=>JSON.parse(read(p)),r=x=>Math.round(x*1e3)/1e3
const meta=get(join(tree,kind+'.json')),src=get(join(tree,'source.json'))
const three=join(root,'kit/node_modules/three')
const web=join(session,'web'),envFile=join(session,'env.mjs')
const inventory=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
 const p=join(web,name),s=lstatSync(p)
 assert(!s.isSymbolicLink())
 return s.isFile()?[{name,bytes:s.size,sha256:digest(read(p))}]:[]
})
assert.equal(inventory.length,101)
assert.equal(digest(J(inventory)),meta.manifest)
assert.equal(digest(read(new URL('../p0-876-unified-source-20270101/lists.mjs',import.meta.url))),'29f5ab38ec311f4edf8fab5fa978fd708e449c86d91b62ab7d849224379722bb')
const baseline=read(join(root,'qa/trace/qa/env.mjs'),'utf8')
assert.equal(digest(baseline),'c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086')
const adapter=android?baseline.replace('assets/index-7VF0IE2q.css','assets/index-DEWQLl1Z.css').replace('windstars.content.1.mirror-perf-127k','windstars.content.1.drybank876-trace'+index):baseline
assert.equal(read(envFile,'utf8'),adapter)
const {host}=await import(pathToFileURL(envFile)),env=host(session),el=env.id
Object.assign(globalThis,{innerWidth:1280,innerHeight:720,devicePixelRatio:1,matchMedia:q=>({media:q,matches:false,addEventListener(){}})})
const ui=globalThis.HTMLElement.prototype
if(!('firstChild'in ui))Object.defineProperty(ui,'firstChild',{get(){return this.children[0]}})
const originalFetch=globalThis.fetch
assert.equal(localStorage.length,0)
let probes=0
globalThis.fetch=async(r,o)=>{
 const url=new URL(typeof r==='string'?r:r.url??r,location.href)
 if(url.href==='https://appassets.androidplatform.net/__windstars_installed_build.json'){
  probes++;return android?new Response('876.DryBank.P1.Trace.'+index,{status:200}):new Response(null,{status:204})
 }
 return originalFetch(r,o)
}
const stamp=()=>performance.now(),passes={},begin=stamp()
const mainObjects=new Set()
let core
function mark(pass,c,g,mat,obj,grp,start,count,instances,tris,T) {
 if(pass==='main'){core=T;mainObjects.add(obj)}
}
const fmt=v=>v.toArray().map(r)
function plaque(b){
 const m=b.mesh,q=m.material.map.image
 return {id:b.data.id,title:b.data.title,labels:b.data.lines,position:fmt(m.position),normal:m.userData.mountNormal,
  shaPixels:digest(q.getContext('2d').getImageData(0,0,512,236).data),matrix:digest(J([m.quaternion,m.children[0].position,m.children[0].quaternion]))}
}
// Audit draws already submitted on this single view, with the production Three camera. No runtime change.
function auditEye(frame){
 const {game,camera:c}=__snap(),V=core.Vector3,Ray=core.Raycaster
 const m=gameGuide.boards[0].mesh,normal=new V().fromArray(m.userData.mountNormal)
 const side=p=>r(p.clone().sub(m.position).dot(normal))
 const probe=(x,y)=>m.localToWorld(new V((x/512-.5)*1.78,(.5-y/236)*.82,0))
 const toScreen=q=>{const p=q.clone().project(c);return [r((p.x+1)*640),r((1-p.y)*360),r(p.z)]}
 const corners=[[0,0],[512,0],[512,236],[0,236]].map(([x,y])=>toScreen(probe(x,y)))
 const rect=corners.every(([x,y,z])=>x>0&&x<1280&&y>0&&y<720&&z>-1&&z<1)
 const state={step:frame.steps,stage:frame.stage,camera:fmt(c.position),direction:fmt(c.getWorldDirection(new V())),actor:side(game.p),
  eye:side(c.position),draw:mainObjects.has(m),backing:mainObjects.has(m.children[0]),corners,inBounds:rect,route:frame.route}
 if(!rect||!state.draw||state.eye<=0||!frame.stage.startsWith('aim'))return state
 const objects=[...mainObjects].filter(o=>o.isMesh&&o!==m)
 const summary={tested:objects.length,otherDrawTypes:mainObjects.size-objects.length-1,alpha:0,shader:0,skinned:0,instances:0}
 const hits={},samples=[]
 for(const o of objects){
   const ms=[].concat(o.material)
   if(ms.some(q=>q.alphaTest>0||q.transparent))summary.alpha++
   if(ms.some(q=>q.isShaderMaterial))summary.shader++
   if(o.isSkinnedMesh)summary.skinned++
   if(o.isInstancedMesh)summary.instances++
 }
 // Four text baselines plus margin and centre, before the front plane. Report all hits, including masked draws.
 for(const y of [39,99,130,161,191])for(const x of [64,160,256,352,448]){
   const p=probe(x,y),ray=new Ray(c.position,p.clone().sub(c.position).normalize(),c.near,p.distanceTo(c.position)-.0001)
   ray.camera=c;ray.layers.mask=c.layers.mask
   const faces=ray.intersectObject(m,false)
   assert.equal(faces.length,0)
   const blockers=ray.intersectObjects(objects,false)
   ray.far+=.001
   assert(ray.intersectObject(m,false).length>0)
   const first=blockers[0]
   if(first){
     const key=first.object.name||first.object.type
     hits[key]=(hits[key]||0)+1
   }
   samples.push([x,y,first?r(first.distance):null])
 }
 return {...state,summary,hits,samples,clear:samples.filter(q=>q[2]===null).length}
}
const draw=(pass,c,g,mat,obj,grp,start,count,instances,tris,T)=>{
 mark(pass,c,g,mat,obj,grp,start,count,instances,tris,T)
 const a=passes[pass]??=[0,0,0];a[0]++;a[1]+=tris
 if(obj.name?.startsWith('wayfinding/'))a[2]++
}
await setup(three,{begin(pass){if(pass==='main')mainObjects.clear()},draw,end(){}})
const entry=pathToFileURL(join(web,meta.entry)),s=read(entry,'utf8')
assert.equal(digest(s),meta.entrySHA)
function prior(raw){
 let n=0
 const start=raw.indexOf('wayfinding/boards')
 assert(start>0)
 const end=start+1450,block=raw.slice(start,end),pattern=/[\w$]+\.intersectObjects\([\w$]+,!1\)\[0\]/
 const match=block.match(pattern)
 assert(match&&block.indexOf(match[0])===block.lastIndexOf(match[0]))
 globalThis.__countRay=()=>{n++}
 const instrumented=raw.slice(0,start)+block.replace(pattern,k=>'(globalThis.__countRay(),'+k+')')+raw.slice(end)
 return {instrumented,probe:()=>n,assess:g=>({proof:{hit:false,probe:n}})}
}
const {instrumented,assess,probe}=alternative?observe(s,src.closure):prior(s)
const grab=(r,k=1)=>{const x=s.slice(s.indexOf('.mountM02Landscape()')).match(r);assert(x,r.source);return x[k]}
const cls=s.slice(s.lastIndexOf('class ',s.indexOf('wayfinding/boards'))).match(/^class ([\w$]+)\{/)[1]
const game=grab(/controlYaw:([\w$]+)\.yaw/),rail=grab(/rider:!!([\w$]+)\?\.busy/),phys=grab(/mounted\(\)\|\|!([\w$]+)\.capsule\.isEnabled/)
const step=grab(/\.fixed\(\),[\w$]+\(([\w$]+)\),[\w$]+-=/),last=grab(/"atlas-dialog"\)\)\{([\w$]+)=[\w$]+,/)
const raf=grab(/installTerrain59\(i,d,a\),requestAnimationFrame\(([\w$]+)\)/)
const boot=grab(/([\w$]+)\(\)\.catch\([\w$]+\);export\{/)
const renderer=grab(/i=new ([\w$]+)\(\{canvas:s,antialias:/)
let instrument=instrumented
function edit(target,newText){
 assert(instrument.includes(target)&&instrument.indexOf(target)===instrument.lastIndexOf(target),target)
 instrument=instrument.replace(target,()=>newText)
}
const ctor='new '+cls+'(d,A,'+phys+')'
edit(ctor,'globalThis.__keepGuide('+ctor+')')
edit('new '+renderer+'({canvas:s,antialias:','new globalThis.CPUOnly({canvas:s,antialias:')
const hook='function '+raf+'('
edit(hook,'globalThis.__snap=()=>({canvas:s,camera:a,game:'+game+',phys:'+phys+',scene:d,rail:'+rail+',quality:h,last:'+last+',resolution:c,step:'+step+'});'+hook)
edit(boot+'().catch(', 'globalThis.__boot='+boot+'();globalThis.__boot.catch(')
let gameGuide,guideProof
globalThis.__keepGuide=g=>{
 gameGuide=g
 const {proof}=assess(g)
 assert.equal(proof.hit,alternative)
 assert.equal(proof.probe,alternative?0:268)
 if(alternative)assert.equal(proof.seal,src.bodySHA[kind])
 assert.equal(g.boards.length,5)
 assert(g.boards.every(b=>!b.mesh.visible))
 signs.push(...g.boards.map(plaque))
 guideProof=proof
 return g
}
registerHooks({load(url,ctx,next){
 if(url===entry.href)return {format:'module',shortCircuit:true,source:instrument}
 return next(url,ctx)
}})
let ts=0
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
 if(layer==='L-1'){
   if(!alternative&&local)assert.equal(route,'')
   else assert(route.startsWith('✧ ')&&route.length>2)
   if(['release','signsOff','signsOn','east34','frontWalk','aim','aimOffset','away'].includes(stage))eyes.push(auditEye(f))
 }
 if(android)assert(!globalThis.__wsF.running)
 return f
}
async function run(){
 await wait()
 await import(entry)
 await globalThis.__boot
 ts=__snap().last
 env.raf(ts)
 for(let i=0;i<500&&document.body.dataset.ready!=='1';i++){await wait();if(globalThis.failBoot)throw globalThis.failBoot}
 assert.equal(document.body.dataset.ready,'1')
 const loadedAtReady=env.loaded.size
 const ready=r(stamp()-begin)
 const first=capture('birth')
 assert(Math.hypot(first.p[0],first.p[2]-115)<.1&&first.layer==='L0'&&!first.local)
 assert.equal(gameGuide.boards[0].data.id,'ring-west')
 env.raf(ts+=100)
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
 assert.equal(probe(),alternative?0:268)
 assert.equal(frames.at(-1).passes.main[2],2)
 assert.equal(frames.at(-2).passes.main[2],0)
 assert(frames.every(f=>f.quality===2&&f.resolution===1&&f.size.join('x')==='1280x720'))
 const short=frames.filter(k=>k.local)
 assert(short.length&&short.every(k=>alternative?k.route.includes('矿梯'):!k.route))
 if(alternative)assert.equal(frames.at(-1).route,frames.at(-2).route)
 else assert(frames.at(-2).route&&!frames.at(-1).route)
 button('keydown')
 try{
  for(let i=1;i<=25&&f.p[0]<-120.7;i++)f=await frame('advance'+i)
 }finally{button('keyup')}
 f=await frame('frontWalk')
 const canvas=__snap().canvas
 function swipe(dx,dy){
   const sample=(type,x,y)=>({pointerId:7,pointerType:'touch',type,clientX:x,clientY:y,isTrusted:false})
   const x=640,y=350
   assert(Math.abs(dx)<=620&&Math.abs(dy)<=320)
   actions.push(['swipe',dx,dy,frames.at(-1).steps])
   canvas.onpointerdown(sample('pointerdown',x,y))
   try{canvas.onpointermove(sample('pointermove',x+dx,y+dy))}
   finally{canvas.onpointerup(sample('pointerup',x+dx,y+dy))}
 }
 swipe(-142,-29)
 await frame('aim')
 swipe(66,34)
 await frame('aimOffset')
 swipe(535,0)
 await frame('away')
 assert(!env.errors.length&&!globalThis.failBoot)

 const audit={scope:'Minified compiled entry, CPU list host, isolated memory and simulated keyboard events. No GPU or user files.',kind,node:process.version,manifest:meta.manifest,entry:meta.entrySHA,seen:digest(instrument),source:src.canonical,
  guideProof,eyes,signs,actions,frames,probes,loadedAtReady,loadedAtEnd:env.loaded.size,readyMs:ready,elapsedMs:r(stamp()-begin),queries:probe(),near:short.length,steps:frames.at(-1).steps}
 write(out,J(audit)+'\n',{flag:'wx'})
 console.log(kind,frames.length,ready,audit.steps,probe(),short.length)
}
try{await run();process.exit(0)}catch(error){
 console.error(String(error.stack||error).slice(0,850))
 write(out+'.partial',J({frames,actions,eyes,signs,guideProof,errors:env.errors,probes})+'\n',{flag:'wx'})
 process.exit(1)
}
