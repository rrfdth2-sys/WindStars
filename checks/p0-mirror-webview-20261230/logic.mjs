// Exercise the shipped callback boundaries offline. No WebGL, Rapier, application or OS services.
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {resolve,dirname,join} from 'node:path'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const [mobile,out,tmp]=process.argv.slice(2).map(x=>resolve(x))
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
const original=utf(join(root,rel)),patch=read(join(here,'capture-only.patch'))
assert.equal(sha(original),sig.files[rel])
assert.equal(sha(patch),'a7979251adc77e6381297bdecd3853c46267d608bb144fe0e7948aa2d6034f5b')
const dst=join(tmp,rel)
mkdirSync(tmp);mkdirSync(dirname(dst),{recursive:true});write(dst,original)
const apply=(...args)=>execFileSync('git',['apply',...args,'-'],{input:patch,cwd:tmp,stdio:['pipe','pipe','pipe']})
apply('--check');apply()
const changed=utf(dst)
assert.equal(changed,original.replace('if(!active&&!trace)return;','if(!active)return;'))
assert.equal(sha(changed),'7018c249b3fb94f686009812721e53f1a632d9ff74e8d3e44d90eab7b77e58e8')
assert.throws(()=>apply('--check'))
apply('--reverse');assert.equal(utf(dst),original)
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
class Element{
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
 const canvas=new Element(),body=new Element(),doc=new Element(),xl={open:false,classList:{contains:k=>xl.atlas&&k==='atlas-dialog'},atlas:false}
 Object.assign(doc,{head:new Element(),body,hidden:false,createElement:()=>new Element()})
 body.dataset.ready='1'
 canvas.__p0SealedRead=()=>{ops.sealed++;return {active:2,steps:ops.solver,buffers:[true,true],fallback:false}}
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
 const factory=vm.runInContext(sources[kind],context)
 const meter=factory(world,renderer,()=>{ops.locate++;return {region:'fixture',layer:'L0',xyz:[0,0,0],quality:2,adaptive:nodes.adaptive.checked}})
 context.w=meter
 const loop=vm.runInContext('(()=>{\n'+loopCode.replace('({tick:h3','return ({tick:h3')+'\n})()',context)
 const elm=id=>body.children[0].children.find(e=>e.id===id)
 const click=()=>elm('ws-full-perf-run').fire('click')
 const report=()=>JSON.parse(elm('ws-full-perf-raw').value)
 const state=()=>JSON.parse(JSON.stringify(loop.state()))
 function frame(gap,renderExtra=0){
  assert(gap>=0);stamp+=gap;assert(stamp>=now,'fixture cannot start before its preceding callback ends')
  now=stamp;delayRender=renderExtra;const prev=raf;loop.tick(stamp);assert.equal(raf,prev+1)
 }
 function pointer(k,x,y=100,id=9,trusted=true,stick=false){
  const el=stick?nodes.stick:canvas,e={type:k,pointerType:'touch',clientX:x,clientY:y,pointerId:id,isTrusted:trusted}
  el.fire(k,e);el['on'+k]?.(e);doc.fire(k,e)
 }
 function visibility(hidden){doc.hidden=hidden;doc.fire('visibilitychange')}
 return {ops,frame,meter,nodes,canvas,doc,xl,renderer,report,click,visibility,pointer,state,elm,loop,clock,ring:()=>canvas.__p0Frames55(),raf:()=>raf}
}
function idle(kind){
 const q=setup(kind)
 for(let j=0;j<520;j++)q.frame(100)
 const ring=q.ring(),o=q.ops
 assert.equal(q.raf(),520)
 assert.equal(o.world,3120);assert.equal(o.solver,3120);assert.equal(o.rays,3640);assert.equal(o.update,3640)
 assert.equal(o.render,520);assert.equal(o.grade,520);assert.equal(o.reflect,520)
 assert.equal(o.locate,0);assert.equal(o.step,o.solver)
 const collecting=kind!=='candidate'
 assert.equal(o.sealed,collecting?519:0);assert.equal(o.dock,o.sealed)
 assert.equal(o.clock,58*o.sealed)
 assert.equal(ring.length,collecting?512:0)
 if(collecting){
  assert.equal(ring[0].serial,8);assert.equal(ring.at(-1).serial,519)
  assert(ring.every(r=>r.reads===7&&r.solverCalls===6&&r.fixed===6&&r.pins&&r.frame===4.75))
 }
 return {...o,retained:ring.length,raf:q.raf(),tail:sha(JSON.stringify(q.state()))}
}
function capture(kind){
 const q=setup(kind)
 for(let i=0;i<3;i++)q.frame(100)
 const pre=q.ring().length,old={...q.ops}
 q.click();q.pointer('pointerdown',10);q.frame(20)
 const beforeInput=[q.ops.world,q.ops.render,q.raf()]
 q.pointer('pointermove',157);const yaw=q.state().Rl
 assert.equal(yaw,.735);assert.deepEqual([q.ops.world,q.ops.render,q.raf()],beforeInput)
 q.frame(17,160)
 q.pointer('pointermove',59);q.pointer('pointerup',59)
 assert.equal(q.state().contacts,0)
 q.frame(220)
 q.pointer('pointerdown',12,50,31,false);q.pointer('pointermove',13,50,31,false)
 q.frame(33);q.pointer('pointercancel',13,50,31,false)
 const follow=[17,33,50,75,100,115,51,84,120,19]
 let i=0
 while(q.elm('ws-perf-export').hidden&&i<500){q.frame(follow[i%follow.length]);i++}
 const r=q.report(),rows=r.frames
 assert.equal(r.status,'complete');assert.equal(r.build,'MK127K-Android-Perf-1')
 assert.equal(r.schema,'windstars.full-world-perf.v2');assert.equal(r.stats.n,rows.length)
 assert.equal(r.stats.n,i+3)
 assert.equal(r.renderScale,1.8);assert.deepEqual(r.resolution,[1519,702])
 assert.equal(r.stats.cameraFrames,1)
 assert.equal(rows[0].raf,17);assert.equal(rows[0].cameraMoves,1);assert(rows[0].cameraHeld)
 assert.equal(rows[0].render,161.5);assert.equal(rows[0].fixed,1)
 assert.equal(rows[1].raf,220);assert.equal(rows[1].render,1.5);assert.equal(rows[1].fixed,6)
 assert.equal(rows[1].cameraMoves,1);assert(!rows[1].cameraHeld)
 assert.equal(rows[2].cameraMoves,0)
 assert(rows.every(x=>x.fixed===x.steps&&x.steps===x.solverCalls&&x.steps===x.queryStepCalls&&x.queryOtherCalls===1&&x.steps<=6))
 assert(rows.every(x=>x.jsEstimate===Math.round(100*Math.max(0,x.frame-x.rapier-x.queryOther-x.render))/100))
 for(const k of ['frame','raf','render','sim','solver','rapier']){
  const a=rows.map(x=>x[k]).sort((a,b)=>a-b)
  for(const p of [50,95])assert.equal(r.stats[k]['p'+p],a[Math.ceil(p*a.length/100)-1])
 }
 assert.equal(r.stats.fps,1000*rows.length/rows.reduce((n,f)=>n+f.raf,0))
 const live=q.ring().slice(pre)
 assert.equal(live.length,rows.length)
 assert(live.every((f,n)=>f.raf===rows[n].raf&&f.reads===rows[n].steps+1&&f.pins))
 const measured=Object.fromEntries(Object.entries(q.ops).map(([k,v])=>[k,v-old[k]]))
 const lastLength=q.ring().length
 q.frame(100)
 assert.equal(q.ring().length-lastLength,kind==='candidate'?0:1)
 return {r,measured,ring:live.length}
}
function cases(kind){
 const q=setup(kind)
 q.click();q.frame(20);q.frame(20);q.click()
 const cancelled=q.report();assert.equal(cancelled.status,'cancelled');assert.equal(cancelled.frames.length,1)
 q.click();q.frame(17);q.frame(17);q.xl.open=q.xl.atlas=true
 const before={...q.ops}
 q.frame(180)
 const atlas=q.report()
 assert.equal(atlas.status,'interrupted');assert.equal(q.ops.world,before.world);assert.equal(q.ops.render,before.render)
 q.xl.open=q.xl.atlas=false
 const steps=q.ops.step
 q.frame(20);assert(q.ops.step-steps<=2)
 q.click();q.frame(19);q.frame(19);q.visibility(true)
 const hidden=q.report();assert.equal(hidden.status,'interrupted')
 assert.equal(q.state().a8,0);q.visibility(false);assert.equal(q.state().a8,0)
 const unchanged=q.ops.step
 q.xl.open=true;q.frame(100);assert.equal(q.ops.step,unchanged);assert.equal(q.ops.render,before.render+4)
 q.xl.open=false
 q.pointer('pointerdown',20,50);q.pointer('pointerdown',60,50,2)
 const pre=q.state()
 q.pointer('pointermove',100,50,2)
 const pinch=q.state();assert(pinch.M1<pre.M1);assert.equal(pre.Rl,pinch.Rl)
 q.pointer('lostpointercapture',100,50,2);q.pointer('pointerup',20,50)
 assert.equal(q.state().contacts,0)
 q.pointer('pointerdown',50,50,3,true,true);assert.equal(q.state().f2,0)
 q.pointer('pointermove',85.5,50,3,true,true);assert.equal(q.state().gn,1)
 q.pointer('pointercancel',85,50,3,true,true);assert.equal(q.state().w0,-1);assert.equal(q.state().gn,0)
 const fixed=setup(kind)
 for(const gap of [100,100,100,100,100,100,100,100,100,100]){
  const n=fixed.ops.step;fixed.frame(gap);assert.equal(fixed.ops.step-n,6)
 }
 assert.equal(fixed.state().res,1)
 assert.equal(fixed.renderer.ratio,1.8)
 const quality=[]
 for(let i=0;i<4;i++){
  fixed.loop.setQuality(i);fixed.frame(100)
  quality.push([fixed.renderer.ratio,fixed.canvas.width,fixed.canvas.height,fixed.renderer.shadowMap.enabled])
 }
 assert.deepEqual(quality.map(x=>x[0]),[.86,1.25,1.8,2])
 const adaptive=setup(kind);adaptive.nodes.adaptive.checked=true
 for(let i=0;i<11;i++)adaptive.frame(100)
 assert.equal(adaptive.state().res,.92)
 assert.equal(adaptive.renderer.ratio,1.8*.92)
 const ceiling=setup(kind)
 ceiling.click()
 for(let i=0;i<2401;i++)ceiling.frame(4)
 const capped=ceiling.report()
 assert.equal(capped.status,'complete');assert.equal(capped.stats.n,2400);assert(capped.stats.elapsedMs<10000)
 const short=setup(kind);short.click();short.frame(30);short.click()
 const noGap=short.report()
 assert.equal(noGap.status,'cancelled');assert.equal(noGap.frames.length,0);assert.equal(noGap.stats.fps,null)
 const sequence=setup(kind),path=[]
 for(const gap of [8,9,33,50,100,120,250,500,16,17]){
  const start=sequence.ops.step;sequence.frame(gap)
  path.push([gap,sequence.ops.step-start])
 }
 assert.equal(path[0][1],0);assert.equal(path[1][1],1)
 assert(path.slice(4,8).every(a=>a[1]===6))
 return {ceilingRows:capped.stats.n,ceilingBeforeTenSeconds:capped.stats.elapsedMs<10000,oneCallbackRows:noGap.frames.length,cancelled:cancelled.status,atlas:atlas.status,background:hidden.status,backgroundReset:true,otherDialogAdvances:false,pinch:true,stickReset:true,quality,adaptiveScaleAfterSlowWindow:adaptive.state().res,sequence:path}
}
function digestRecord(r){
 const result={rows:r.frames.length,hash:sha(JSON.stringify(r)),fpsFormulaMatched:true,quantilesMatched:true,
  cameraFrames:r.stats.cameraFrames,moveRows:r.frames.filter(f=>f.cameraMoves>0).length,initialThree:r.frames.slice(0,3)}
 return result
}
const observed={}
let reference
for(const kind of ['apk','original','candidate']){
 const idleData=idle(kind),{r,measured,ring}=capture(kind),tests=cases(kind)
 if(reference){
  assert.deepEqual(r,reference.r)
  assert.deepEqual(tests,reference.tests)
  assert.deepEqual(measured,reference.measured)
  assert.equal(idleData.tail,reference.idleData.tail)
 }else reference={r,tests,measured,idleData}
 observed[kind]={idle:idleData,active:measured,activeTraceRows:ring,publicJSON:digestRecord(r),tests}
 console.log(kind,'idle clock/trace',idleData.clock,idleData.retained,'active rows',r.frames.length,'report',sha(JSON.stringify(r)).slice(0,12))
}
assert.deepEqual(observed.apk,observed.original)
assert.equal(sha(utf(join(root,rel))),sig.files[rel])
write(join(tmp,'fixture.json'),JSON.stringify(reference.r)+'\n')
const result={scope:'Deterministic callback fixture only. No device timing, physics solve, GPU or real browser events.',
 apk:sig.apkSHA256,patch:sha(patch),candidate:sha(changed),sourceFile:sha(original),reverseChecked:true,duplicateRejected:true,installed:false,
 chunks:Object.fromEntries(Object.entries(chunks).map(([k,v])=>[k,sha(v)])),observed}
write(join(out,'logic.json'),JSON.stringify(result,null,2)+'\n')
