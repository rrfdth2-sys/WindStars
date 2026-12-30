// Exercise the shipped callback boundaries offline. No WebGL, Rapier, application or OS services.
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {resolve,dirname,join} from 'node:path'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const [mobile,out,overlay,tmp]=process.argv.slice(2).map(x=>resolve(x))
const here=dirname(fileURLToPath(import.meta.url)),root=join(mobile,'coach')
const require=createRequire(join(root,'package.json')),esbuild=require('esbuild')
const sha=data=>createHash('sha256').update(data).digest('hex')
const utf=p=>read(p,'utf8')
const sig=JSON.parse(utf(join(out,'delivery.json')))
const apk=join(mobile,'verify-download','WindStars-127K-Mirror-Perf-1.apk')
assert.equal(sha(read(apk)),sig.apkSHA256)
const source=execFileSync('unzip',['-p',apk,'assets/'+sig.entry],{encoding:'utf8',maxBuffer:8<<20})
assert.equal(sha(source),sig.entrySHA256)
const slice=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i+a.length);assert(i>=0&&j>i,a);return source.slice(i,j)}
const shipped=slice('function fc(n,l,t)','const u3=n8.features')
assert.equal(sha(shipped),sig.meterSliceSHA256)
const rel='src/cartography/m02-full-world-perf.local.ts'
const original=utf(join(root,rel)),changed=utf(join(overlay,rel))
assert.equal(sha(original),sig.files[rel]);assert(changed.includes('if(!active&&!trace)return;'))
mkdirSync(tmp)
const flags=JSON.parse(utf(join(mobile,'web1/observed.json'))).effective
const bundle=contents=>esbuild.buildSync({stdin:{contents,loader:'ts',resolveDir:dirname(join(root,rel))},bundle:true,write:false,format:'cjs',target:'es2022',platform:'node',define:{'import.meta.env':JSON.stringify(flags)}}).outputFiles[0].text
const sources={apk:shipped+';pc',original:bundle(original)+';module.exports.createFullWorldPerf',candidate:bundle(changed)+';module.exports.createFullWorldPerf'}
const chunks={
 clamp:slice('cl=(n,l=0,t=1)=>',',Mu='),
 gain:slice('function z5(n,l,t)','function sc(n,l,t)'),
 fixed:slice('const m1=1/60',',tn=K'),
 size:slice('function f(){s.aspect=','const g=a.extensions.has'),
 stickReset:slice('function V4(){w0=-1','const s3=Ml('),
 inputs:slice('let O8=new Map,r3=!1;','for(const V of["jump","run"]'),
 background:slice('document.addEventListener("visibilitychange",()=>{ll.pause()','function p2(V='),
 begin:slice('function h3(V){try{ki(V)}','let e1=_8(F.x,F.z,F.y),Bl='),
 finish:slice('w.renderBegin(),x.reflect(a,s,','(await q2(async()=>{const{armSealedCells:V}'),
}
assert(chunks.begin.endsWith('w.simEnd();')&&chunks.finish.endsWith('requestAnimationFrame(h3)}'))
assert.equal(chunks.fixed,'const m1=1/60')
const loopCode=[
 'const {min:ku,max:A2,hypot:c1}=Math;const '+chunks.clamp+';',chunks.gain,chunks.fixed+';',
 'const d={},s={position:{x:0,z:0,y:1},updateProjectionMatrix(){}},E=null,P={},Sl=false,yt=null;',
 'let w0=-1,gn=0,f2=0,Rl=0,u1=0,M1=6.25,h=2,c=1,ql=0,a8=0,Al=0,H4=0,zu=0,Lu=0,bt=1000,d3=false;',
 'function s8(){O8.clear();V4()}function Q5(e){throw e}',
 chunks.size,chunks.stickReset,chunks.inputs,chunks.background,chunks.begin,
 'afterSim();if('+chunks.finish,
 '({tick:h3,state:()=>({a8,H4,bt,Al,gn,f2,M1,Rl,u1,w0,contacts:O8.size,res:c}),setQuality:n=>{h=n;c=1;p=true}})'
].join('\n')
const main=utf(join(overlay,'src/main.ts')),travel=utf(join(root,'src/perf-travel.ts'))
const block=travel.slice(travel.indexOf('export function travelBlock('),travel.indexOf('export type Spot=')).replace('export ','')
const jump=main.slice(main.indexOf('  function jump(spot:'),main.indexOf('  if(androidPreviewScope){\n    for(const id of'))
assert.equal(sha(travel),'e119de0a71b59954c24ea056f5b153d1cfcc078de9c63e2867c567fefbba873c')
assert(utf(join(root,'src/main.ts')).includes(jump)&&jump.includes('game.warp(')&&block.includes('state.carrier'))
const gates=esbuild.transformSync('(({rail,phys,world,dialog,game,travelMessage,chooseLanding})=>{const androidPreviewScope=false,lens=false,p={},wayfinding={select(){}},stopTracking=()=>{},releaseControls=()=>{},toast=()=>{};let yaw=0,pitch=0;'+block+jump+';return {jump,travel}})',{loader:'ts',target:'es2022'}).code
class Element{
 insertBefore(child,reference){const i=this.children.indexOf(reference);if(i<0)this.append(child);else this.children.splice(i,0,child)}
 removeEventListener(k,f){this.listeners[k]=(this.listeners[k]||[]).filter(x=>x!==f)}
 focus(){}
 select(){this.selected=true}
 click(){this.onclick?.({type:'click',target:this})}

 children=[];listeners={};style={};dataset={};hidden=false;value='';textContent='';captured=new Set()
 classList={contains:()=>false}
 append(...c){this.children.push(...c)}
 addEventListener(k,f){(this.listeners[k]??=[]).push(f)}
 fire(k,e={}){for(const f of this.listeners[k]||[])f({...e,type:k})}
 setAttribute(k,v){this[k]=v}
 setPointerCapture(id){this.captured.add(id)}
 hasPointerCapture(id){return this.captured.has(id)}
 removeAttribute(k){if(k==='style')this.style={}}
 getBoundingClientRect(){return {left:0,top:0,width:100,height:100}}
}
function setup(kind){
 let now=1000,stamp=1000,raf=0,delayRender=0
 const ops={clock:0,world:0,solver:0,update:0,rays:0,sealed:0,dock:0,locate:0,render:0,reflect:0,grade:0,step:0,post:0,save:0,look:0,colliderRead:0}
 const clock={now(){ops.clock++;return now}}
 const canvas=new Element(),body=new Element(),doc=new Element(),xl=new Element()
 Object.assign(xl,{open:false,classList:{contains:k=>xl.atlas&&k==='atlas-dialog'},atlas:false})
 const statePlace={region:'fixture',layer:'L0',xyz:[0,0,0],quality:2,adaptive:false}
 let stable=true,tag,clip=null,deny=false
 const note=new Element()
 doc.getElementById=id=>id==='ws-travel-note'?note:elm(id)
 Object.assign(doc,{head:new Element(),body,hidden:false,createElement:()=>new Element()})
 body.dataset.ready='1'
 canvas.__p0SealedRead=()=>{ops.sealed++;return {active:2,steps:ops.solver,queries:ops.rays,buffers:[true,true],fallback:false}}
 canvas.__p0Dock55=()=>{ops.dock++;return {epoch:1}}
 const world={
  colliders:{len(){ops.colliderRead++;return 2}},bodies:{len:()=>1},
  queryPipeline:{update(){assert.equal(this,world.queryPipeline);ops.update++;now+=.125}},
  physicsPipeline:{step(){assert.equal(this,world.physicsPipeline);ops.solver++;now+=.25}},
  step(){assert.equal(this,world);ops.world++;this.physicsPipeline.step();this.queryPipeline.update()}
 }
 for(const k of ['castRay','castRayAndGetNormal','intersectionsWithRay','castShape','intersectionWithShape','intersectionsWithShape','intersectionsWithPoint','projectPoint','projectPointAndGetFeature','collidersWithAabbIntersectingAabb']){
  world.queryPipeline[k]=function(id){assert.equal(this,world.queryPipeline);ops.rays++;now+=.125;return id}
 }
 const renderer={domElement:canvas,shadowMap:{},info:{reset(){},render:{calls:13,triangles:71},programs:[1]},
  getPixelRatio(){return this.ratio},setPixelRatio(v){this.ratio=v},setSize(x,y){canvas.width=Math.floor(x*this.ratio);canvas.height=Math.floor(y*this.ratio)},
  render(){ops.render++;now+=.5+delayRender}}
 const nodes={stick:new Element(),perf:new Element(),adaptive:{checked:false},flow:{checked:true},blur:{checked:true}}
 nodes.stick.firstChild=nodes.stick.firstElementChild=new Element()
 const node=k=>{assert(k in nodes,k);return nodes[k]}
 const context=vm.createContext({location:{origin:'https://appassets.androidplatform.net'},window:new Element(),module:{exports:{}},document:doc,performance:clock,devicePixelRatio:3,innerWidth:844,innerHeight:390,gl:node,Ml:node,i:canvas,k:{world},xl,a:renderer,requestAnimationFrame:f=>{assert.equal(f.name,'h3');raf++},ll:{active:()=>false,pause(){}},Q:()=>ops.save++,
  bi:step=>{assert.equal(step,1/60);ops.step++;assert.equal(world.queryPipeline.castRay(42),42);world.step()},
  afterSim(){ops.post++;world.queryPipeline.update();assert.equal(world.queryPipeline.castRay(9),9)},
  x:{reflect(){ops.reflect++;now+=.5}},L:{apply(){ops.grade++;now+=.5}}})
 const posts=[]
 Object.assign(context,{Blob,navigator:{clipboard:{async writeText(s){if(deny)throw Error('denied');clip=s}}},
  FileReader:class{async readAsDataURL(blob){this.result='data:application/json;base64,'+Buffer.from(await blob.arrayBuffer()).toString('base64');this.onload()}}})
 const factory=vm.runInContext(sources[kind],context)
 const meter=factory(world,renderer,()=>{ops.locate++;return {...statePlace,xyz:[...statePlace.xyz],adaptive:nodes.adaptive.checked}})
 context.w=meter
 const loop=vm.runInContext('(()=>{\n'+loopCode.replace('({tick:h3','return ({tick:h3')+'\n})()',context)
 const elm=id=>body.children[0].children.find(e=>e.id===id)
 const click=()=>elm('ws-full-perf-run').fire('click')
 const report=()=>JSON.parse(elm('ws-full-perf-raw').value)
 const state=()=>JSON.parse(JSON.stringify(loop.state()))
 function frame(gap,renderExtra=0,lag=0){
  assert(gap>=0);stamp+=gap;assert(stamp+lag>=now,'fixture cannot start before its preceding callback ends')
  now=stamp+lag;delayRender=renderExtra;const prev=raf;loop.tick(stamp);assert.equal(raf,prev+1)
 }
 function pointer(k,x,y=100,id=9,trusted=true,stick=false){
  const el=stick?nodes.stick:canvas,e={type:k,pointerType:'touch',clientX:x,clientY:y,pointerId:id,isTrusted:trusted}
  el.fire(k,e);el['on'+k]?.(e);doc.fire(k,e)
 }
 function visibility(hidden){doc.hidden=hidden;doc.fire('visibilitychange')}
 xl.close=()=>{xl.open=xl.atlas=false;xl.fire('close')}
 const originals=[meter.begin,meter.end,meter.reset]
 const listenerCounts=()=>[xl,doc,context.window,canvas].map(e=>Object.values(e.listeners).reduce((n,v)=>n+v.length,0))
 const originalListeners=listenerCounts()
 const ctl=meter.arrival?.(xl,()=>tag??state().bt,()=>stable)
 let button
 function open(mode='travel'){
  ctl?.opening(mode);xl.open=xl.atlas=true;note.textContent=''
  const j=new Element(),list=new Element();j.append(list)
  if(mode==='travel')ctl?.control(j,list)
  button=j.children[0]
 }
 function restored(){
  assert.equal(meter.begin,originals[0]);assert.equal(meter.end,originals[1]);assert.equal(meter.reset,originals[2])
  assert.deepEqual(listenerCounts(),originalListeners)
 }
 function arm(){assert.equal(button.id,'ws-arrival');button.click()}
 const action={mode:'ok',warps:0,probes:0,invocations:0}
 const point={title:'fixture',layer:'L-1',at:{x:10,y:-3,z:15}}
 const test=vm.runInContext(gates,context)({
  rail:{busy:()=>action.mode==='busy',mounted:()=>action.mode==='seated',perfTravelClear:()=>action.mode!=='busy-yard',yardTransferSaveTarget:()=>action.mode==='pending'?{}:undefined},
  phys:{capsule:{isEnabled:()=>action.mode!=='disabled'},get support(){return action.mode==='carrier'},carriers:[{aboard:()=>action.mode==='aboard',supported:()=>action.mode==='supported'}]},
  world:{get points(){return action.mode==='unloaded'?[]:[point]}},dialog:xl,travelMessage:s=>{note.textContent=s},
  chooseLanding(a,b,c,d,spot){
   now+=action.duration??31;action.probes++;world.queryPipeline.castRay(71)
   if(action.mode==='throw')throw Error('injected landing error')
   if(action.mode==='during-blur')context.window.fire('blur')
   if(action.mode==='during-hide')visibility(true)
   if(action.mode==='reenter')action.nested()
   return action.mode==='wet'?null:spot
  },
  game:{time:0,resetFootActions(){},warp(x,y,z){
   action.warps++;world.queryPipeline.update();world.step()
   statePlace.xyz=[x,y,z];statePlace.layer=action.mode==='wrong'?'L+1':'L-1';statePlace.region='destination'
  }}
 })
 function entry(kind='marker'){
  const jump=()=>{action.invocations++;return kind==='point'?test.travel(point):test.jump({name:point.title,layer:point.layer,...point.at})}
  return ctl?.wrap('L-1',kind,jump)??jump
 }
 const raw=()=>elm('ws-full-perf-raw').value
 async function exportCheck(){
  const d=elm('ws-perf-export'),copy=elm('ws-full-perf-copy'),text=raw()
  assert(!d.hidden&&!copy.hidden&&text.startsWith('{"schema":"windstars.full-world-perf.v2"'))
  assert(Buffer.byteLength(text)<=2*1024*1024)
  const trigger=(target=d,isTrusted=true)=>d.onclick({target,type:'click',isTrusted})
  await trigger(d,false);assert(!posts.length)
  await trigger();assert(!posts.length&&elm('ws-full-perf-raw').selected)
  context.window.fire('message',{data:'windstars-export-v1',ports:[{postMessage:v=>posts.push(v)}]})
  await trigger(copy);assert(!posts.length);await trigger()
  assert(posts.length===1&&posts[0].startsWith('perf:')&&Buffer.from(posts[0].slice(5),'base64').toString()===text)
  copy.fire('click');await new Promise(r=>setImmediate(r));assert.equal(clip,text)
  deny=true;elm('ws-full-perf-raw').selected=false;copy.fire('click');await new Promise(r=>setImmediate(r))
  assert(elm('ws-full-perf-raw').selected&&raw()===text)
  return Buffer.byteLength(text)
 }
 return {ops,frame,meter,nodes,canvas,doc,xl,renderer,report,click,visibility,pointer,state,elm,loop,clock,ring:()=>canvas.__p0Frames55(),raf:()=>raf,
   open,arm,action,entry,restored,exportCheck,raw,place:statePlace,win:context.window,note,button:()=>button,
   stable:v=>{stable=v},stamp:v=>{tag=v}}
}
const hashes={},results={},save=(q,name,reason)=>{
 const r=q.report(),a=r.arrival
 if(reason){assert.equal(r.mode,'arrival');assert.equal(a.reason,reason,name);assert(a.endedAt>=a.armedAt&&a.schema==='windstars.arrival.v1')}
 else assert(!r.mode&&!a)
 q.restored();assert(!hashes[name]);hashes[name]=sha(q.raw());write(join(tmp,name+'.json'),q.raw())
 results[name]=[r.status,a?.reason??'legacy',r.frames.length,q.action.invocations,q.action.warps]
 return r
}
const fresh=(kind='candidate')=>{const q=setup(kind);for(let i=0;i<8;i++)q.frame(20);q.restored();return q}
function prearm(){
 const q=fresh();q.open();q.frame(20);q.arm()
 for(let j=0;j<7;j++)q.frame(20)
 assert.equal(q.button()['aria-pressed'],'true')
 q.open();q.frame(20);assert.equal(q.button()['aria-pressed'],'true')
 return q
}
function run(q,n=210,gap=50){
 for(let j=0;j<n&&q.elm('ws-full-perf-run').textContent==='停止记录';j++)q.frame(gap)
}
function gesture(q){
 q.pointer('pointerdown',10);q.pointer('pointermove',157)
 assert.equal(q.state().Rl,.735);q.frame(65,170)
 q.pointer('pointermove',59);q.pointer('pointerup',59);assert(!q.state().contacts);q.frame(220)
}
const index={scope:'deterministic clock + shipped RAF boundaries, travelBlock, jump and travel. Stub landing, renderer, solver, channel and clipboard.',apk:sig.apkSHA256,meter:sha(changed),jump:sha(jump),block:sha(block)}
function legacy(k){
 const q=fresh(k)
 for(let j=0;j<520;j++)q.frame(100)
 assert.equal(q.ring().length,512);assert.equal(q.ops.locate,0);q.restored()
 const idle={...q.ops}
 q.click();q.frame(20);gesture(q);run(q)
 const reports=[q.raw()];assert.equal(q.report().status,'complete')
 if(k==='candidate')save(q,'oldComplete')
 q.click();q.frame(20);q.frame(30);q.click();reports.push(q.raw());assert.equal(q.report().status,'cancelled')
 if(k==='candidate')save(q,'oldCancelled')
 q.click();q.frame(25);q.frame(20);q.open();q.frame(80);reports.push(q.raw());assert.equal(q.report().status,'interrupted')
 if(k==='candidate')save(q,'oldMap')
 q.entry()();q.frame(65);q.click();q.frame(30);q.frame(50);q.visibility(true);reports.push(q.raw());assert.equal(q.report().status,'interrupted')
 if(k==='candidate')save(q,'oldHidden')
 q.visibility(false);q.frame(20)
 assert.equal(q.action.warps,1);q.restored()
 return {reports:reports.map(sha),trace:sha(JSON.stringify(q.ring())),idle,total:q.ops,state:q.state()}
}
index.legacy=legacy('apk')
for(const k of ['original','candidate'])assert.deepEqual(legacy(k),index.legacy)
index.legacy.byteEqual=true
const exp=fresh();exp.click();exp.frame(20);exp.frame(20);exp.click()
index.legacyExportBytes=await exp.exportCheck()
const q=prearm(),base=fresh('apk')
base.open();for(let j=0;j<9;j++)base.frame(20)
const tap=q.entry();tap();tap();assert.equal(q.action.warps,1);assert.equal(q.action.invocations,1)
base.entry()()
for(const item of [q,base])gesture(item)
for(let j=0;j<10;j++){
 q.stable(j!==2)
 for(const item of [q,base])item.frame(20)
}
assert.deepEqual(base.state(),q.state())
for(const k of ['world','solver','rays','update','step','render','reflect','grade','post','save'])assert.equal(q.ops[k],base.ops[k],k)
assert.equal(q.raf(),base.raf())
index.inputs={callbacks:q.raf(),steps:q.ops.step,warps:q.action.warps,yaw:q.state().Rl,contacts:q.state().contacts}
q.nodes.adaptive.checked=true;q.renderer.setPixelRatio(1.2);q.renderer.setSize(844,390);q.place.quality=3
run(q)
const ok=save(q,'settled','window-complete'),a=ok.arrival
assert.equal(a.confirm.ms,31.625);assert.equal(a.confirm.rapier,.375);assert.equal(a.confirm.solver,.25)
assert.equal(a.confirm.queryStep,.125);assert.equal(a.confirm.queryOther,.125);assert.equal(a.confirm.steps,1)
assert.equal(a.confirm.ownerDelta,1);assert.equal(a.confirm.queryDelta,1)
assert.equal(a.paused.length,6);assert.equal(a.priorWorld.length,4);assert.equal(a.anchorRaf,a.paused.at(-1).rafAt)
assert.equal(a.firstRAF.index,0);assert.equal(a.firstRAF.afterConfirmMs,65-a.confirm.ms)
assert.equal(ok.frames[0].raf,65);assert.equal(ok.frames[0].render,171.5);assert.equal(ok.frames[1].raf,220)
assert.equal(ok.frames[1].cameraMoves,1);assert(!ok.frames[1].cameraHeld&&ok.frames[0].cameraHeld)
assert.equal(ok.frames[0].cameraMoves,1);assert(ok.frames[0].fixed>0&&ok.frames[1].fixed===6)
assert.deepEqual(a.changes.map(c=>c.index),[0,12,18,37,56,75,94])
assert.equal(a.changes[1].view.renderScale,1.2);assert(a.changes[1].place.adaptive)
assert.deepEqual(a.changes.at(-1).view.resolution,ok.resolution);index.adaptiveChanges=a.changes.map(x=>[x.index,...x.view.resolution]);assert.equal(a.settled.from,5);assert(a.settled.observedAt-a.settled.fromAt>=250)
assert(ok.frames.every(x=>x.steps===x.fixed&&x.steps===x.solverCalls&&x.steps===x.queryStepCalls))
assert(q.elm('ws-perf-hint').textContent.includes('立即导出'))
index.arrivalExportBytes=await q.exportCheck()
q.click();q.frame(20);q.frame(20);q.click();save(q,'oldAfterTrip')
for(const mode of ['seated','busy','carrier','aboard','supported','disabled','busy-yard','pending','unloaded','wet']){
 const t=prearm();t.action.mode=mode
 const tap=t.entry(mode==='unloaded'?'point':'site');tap()
 const r=save(t,mode,'rejected')
 assert.equal(r.status,'interrupted');assert.equal(r.arrival.confirm.outcome,'rejected')
 assert(r.arrival.confirm.detail&&r.arrival.confirm.detail===t.note.textContent)
 assert(!r.frames.length&&!r.arrival.firstRAF&&!r.arrival.settled&&!r.arrival.accepted)
 assert(t.xl.open&&!t.action.warps&&t.action.probes===(mode==='wet'?1:0))
 const old=t.raw();t.action.mode='ok';tap()
 assert.equal(t.action.warps,1);assert.equal(t.raw(),old)
}
for(const phase of ['armed','post']){
 for(const mode of ['blur','hidden','pagehide','manual','map','leave']){
  const t=prearm()
  if(phase==='post'){t.entry()();t.frame(65)}
  let why=mode
  if(mode==='hidden')t.visibility(true)
  else if(mode==='manual'){
   if(phase==='armed'){t.arm();why='disarmed'}else{t.click();why='stopped'}
  }else if(mode==='map'){
   if(phase==='armed'){t.xl.close();why='map-closed'}else{t.open();why='map-reopened'}
  }else if(mode==='leave'){
   t.open('index');why=phase==='armed'?'left-travel':'map-reopened'
  }else t.win.fire(mode)
  const r=save(t,phase+'-'+mode,why)
  assert.equal(r.status,mode==='manual'||(phase==='armed'&&['map','leave'].includes(mode))?'cancelled':'interrupted')
  assert.equal(t.action.warps,phase==='armed'?0:1);assert.equal(r.frames.length,t.action.warps)
  const old=t.raw();t.win.fire('blur');t.win.fire('pagehide');t.visibility(true);assert.equal(t.raw(),old)
 }
}
for(const mode of ['throw','wrong','wrong-late','reenter','during-blur','during-hide']){
 const t=prearm();t.action.mode=mode
 t.action.nested=t.entry('pin')
 if(mode==='throw')assert.throws(t.entry(),/injected landing error/)
 else t.entry()()
 const why={throw:'handler-error',wrong:'wrong-layer','wrong-late':'wrong-layer',reenter:'stopped','during-blur':'blur','during-hide':'hidden'}[mode]
 if(mode==='wrong-late'){t.frame(65);t.place.layer='L+1';t.frame(50)}
 if(mode==='reenter'){t.frame(65);t.click()}
 const r=save(t,mode,why)
 assert.equal(t.action.invocations,1);assert.equal(t.action.warps,mode==='throw'?0:1)
 assert.equal(r.arrival.confirm.outcome,mode==='throw'?'error':'accepted')
 if(mode==='wrong-late')assert.equal(r.frames.length,2)
 if(mode==='wrong')assert(r.arrival.accepted.layer!==r.arrival.confirm.layer)
}
for(const kind of ['pin','site','point','court','marker']){
 const t=prearm();const fn=t.entry(kind)
 fn();fn();t.frame(65);fn();t.click()
 const r=save(t,kind+'-twice','stopped')
 assert.equal(r.arrival.confirm.kind,kind);assert.equal(t.action.invocations,1);assert.equal(t.action.warps,1)
}
{
 const t=prearm();t.stamp(0);t.entry()()
 t.frame(65,140);t.frame(200);t.frame(20);t.click()
 const r=save(t,'missingAnchor','stopped'),a=r.arrival
 assert.equal(a.firstRAF.index,null);assert.equal(a.unpaired.length,1);assert.equal(a.unpaired[0].row.raf,null)
 assert.equal(a.unpaired[0].row.render,141.5);assert.equal(r.frames[0].raf,200);assert.equal(r.frames.length,2)
}
{
 const t=prearm();t.stable(false);t.entry()();t.frame(65);run(t)
 const r=save(t,'noStanding','settling-not-observed');assert.equal(r.status,'complete');assert(!r.arrival.settled)
}
{
 const t=prearm();t.entry()();t.frame(65)
 for(let j=0;j<66&&t.elm('ws-full-perf-run').textContent==='停止记录';j++){
  t.place.region='changed-'+j;t.frame(20)
 }
 const r=save(t,'metaBound','metadata-cap');assert.equal(r.arrival.changes.length,64);assert.equal(r.status,'interrupted')
}
{
 const t=prearm();t.entry()();t.frame(65);run(t,2400,4)
 const r=save(t,'rowsBound','window-complete');assert.equal(r.frames.length,2400);assert(r.stats.elapsedMs<10000)
 assert(r.arrival.settled&&r.frames.some(x=>x.standing&&!x.steps))
 index.capExportBytes=await t.exportCheck()
}
{
 const t=prearm();t.xl.open=t.xl.atlas=false
 // Real HTMLDialogElement queues close. Reopening before dispatch must not carry the old arm.
 t.open();t.xl.fire('close')
 const r=save(t,'delayedClose','map-closed');assert(!r.frames.length&&!t.action.warps)
 assert.equal(t.button()['aria-pressed'],'false')
 t.arm();t.xl.fire('close');assert.equal(t.button()['aria-pressed'],'true')
 t.entry()();t.frame(65);t.click()
 save(t,'afterDelayedClose','stopped')
}
{
 const t=fresh();t.click();t.frame(20);t.frame(20)
 t.open();t.arm();assert(t.button().textContent.includes('收尾'))
 t.frame(20);save(t,'earlyOld')
 t.arm();assert.equal(t.button()['aria-pressed'],'true')
 t.action.mode='wrong';const click=t.entry();click();click()
 save(t,'wrongTwice','wrong-layer');assert.equal(t.action.warps,1)
}
{
 const t=setup('candidate');t.open();t.arm();t.entry()()
 t.frame(20,5,19);t.frame(45);t.click()
 const r=save(t,'beforeMapTick','stopped')
 assert(!r.arrival.priorWorld.length&&!r.arrival.paused.length)
 assert(r.arrival.firstRAF.rafAt<r.arrival.confirm.end)
 assert.equal(r.arrival.firstRAF.afterConfirmMs,7.375);assert.equal(r.frames[0].raf,20)
}
{
 const t=prearm();t.action.duration=12000;t.entry()();t.frame(12020);run(t)
 const r=save(t,'slowConfirm','window-complete')
 assert.equal(r.arrival.confirm.ms,12000.625)
 assert(r.stats.elapsedMs>=10000&&r.stats.elapsedMs<10100&&r.frames[0].raf===12020&&r.frames[0].fixed===6)
}
{
 const t=prearm();t.entry()();t.frame(65,10100)
 const r=save(t,'slowFirst','settling-not-observed')
 assert.equal(r.frames.length,1);assert.equal(r.frames[0].render,10101.5);assert(!r.arrival.settled)
}
{
 const t=prearm();t.entry()()
 for(let j=0;j<4;j++)t.frame(0,0,50+j*8)
 const r=save(t,'noPositiveInterval','missing-interval')
 assert.equal(r.arrival.unpaired.length,4);assert(!r.frames.length);assert.equal(r.status,'interrupted')
}
{
 const t=prearm();t.entry()();t.frame(0,11,48);t.frame(89);t.frame(36);t.click()
 const r=save(t,'zeroFirst','stopped')
 assert.equal(r.arrival.unpaired.length,1);assert.equal(r.frames[0].raf,89);assert.equal(r.arrival.firstRAF.index,null)
}
index.columns=['status','reason','pairedRows','confirmInvocationsAtArchive','warpsAtArchive']
index.results=results;index.hashes=hashes
write(join(tmp,'synthetic.json'),JSON.stringify(index,null,2)+'\n')
console.log('legacy APK / baseline / candidate equal, archived',Object.keys(hashes).length,'reports;',index.capExportBytes,'bytes at cap')
