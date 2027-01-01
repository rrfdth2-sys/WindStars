// The only inputs are the verified release, an existing offline audit, and archived native data.
// Do not open a world, a browser or any device. Synthetic timers below prove wiring, not speed.
import {readFileSync as read,writeFileSync as write,mkdtempSync,rmSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {gunzipSync} from 'node:zlib'
import {runInNewContext} from 'node:vm'
import {verify,loadVerified,marks,hash,entry,three,addEntry,addThree,addLauncher} from './w01-spans.mjs'
import {oldAudit,analyze,split,wallParts} from './read-spans.mjs'
const [dir,prior,archive]=process.argv.slice(2)
const inspect=await oldAudit(prior)
const {body,info}=await loadVerified(dir)
const path=name=>join(dir,'app',name)
const original=read(path('trace/'+entry)),engine=read(path('trace/'+three))
const app=body(entry,original).toString(),web=body(three,engine).toString()
const stock=original.toString(),lib=engine.toString(),loader=read(path('trace.mjs'),'utf8')
const checks=[]
function check(label,ok){assert(ok,label);checks.push(label)}
const bad=(name,fn)=>{assert.throws(fn);checks.push(name)}
for(const [id,source]of [['entry',app],['three',web],['launch',addLauncher(loader)]]){
 const result=spawnSync(process.execPath,['--input-type=module','--check'],{input:source,encoding:'utf8'})
 check(id+' parser and exact output',result.status===0&&hash(source)===info.derived[id])
}
bad('altered original entry rejected',()=>addEntry(stock+' '))
bad('altered Three rejected',()=>addThree(lib+' '))
bad('altered launcher rejected',()=>addLauncher(loader+' '))
bad('late response byte drift rejected',()=>body(three,engine.subarray(1)))
const checkPkg=verify(dir)
check('only two offline JS responses differ',body('index.html',original)===original&&checkPkg.info.members===155&&info.stockWeb===101)
const anchors={}
for(const [name,s,terms] of [
 ['entry',stock,{callback:'function C5(U)',loop:'function Aa(U)',step:'function za(',stepCall:'x.fixed(),za(a1)',groundFactory:'function pf(',groundUpdate:'return(s,i,a,d=0,r=1)=>',groundCall:marks.ground,mirrorDef:'reflect(y,m,v){',mirror:marks.mirror,main:marks.world,grade:marks.grade}],
 ['three',lib,{objectMatrix:'updateMatrixWorld(e){this.matrixAuto',renderer:'this.render=function(v,L)',matrix:marks.matrix,
 projectionFunction:'function qs(',projection:marks.project,finishAndSort:marks.sort,shadow:marks.shadow}]]){
 anchors[name]={}
 for(const [k,m]of Object.entries(terms)){
  const index=s.indexOf(m)
  assert(index>=0&&index===s.lastIndexOf(m),k)
  const before=s.slice(0,index)
  anchors[name][k]=[before.split('\n').length,index-before.lastIndexOf('\n')]
 }
}
check('no source maps or existing User Timing boundaries',
 [stock,lib].every(t=>!t.includes('sourceMappingURL')&&!/performance\.(measure|mark)\(/.test(t)))
function cut(s,left,right,skip=false){
 const i=s.indexOf(left),j=s.indexOf(right,i+left.length)
 assert(i>=0&&i===s.lastIndexOf(left)&&j>i,left)
 return s.slice(i+(skip?left.length:0),j)
}
function engineParts(s,added){
 const start=added?'if(y===!0)return;const __W01Sv=':'if(y===!0)return;if(v.matrixWorldAutoUpdate'
 return {
  matrix:cut(s,start,',te.enabled===!0&&te.isPresenting'),
  project:cut(s,added?'__W01Sv&&__W01Sv.push(Math.round(performance.now()*1000)),qs(v,L,0,_.sortObjects)':marks.project,',We=te.enabled'),
  shadow:cut(s,'const G=f.state.shadowsArray;',',Ke===!0&&ne.endShadows()',true)
 }
}
function kernel(s,g,on){
 const a=engineParts(g,on)
 const sim=cut(s,'L9=U-H8,H8=U,x.begin(U)', ';let ql=Q0(')
 const ground=cut(s,'b(a.position.x,a.position.z,h),',',rl.forEach((bl,Cl)',true)
 const draw=cut(s,'x.renderBegin(),k.reflect'.replace('k.reflect',on?'__W01S&&':'k.reflect'),',bu&&(bu=!1,Ca()')
 const decide=cut(s,'reflect(y,m,v){','p.material.uniforms.enabled.value=+v',true)
 const helpers=on?s.slice(s.indexOf('function __W01Sstart('))+'\n'+g.slice(g.indexOf('function __W01Sview(')):''
 const code=helpers+`
 function render(v,L){
  const _=this,y=false,G=[],qs=()=>tick(.25),p={finish(){tick(.03)},sort(){tick(.04)}},ie=0,le=0
  const be={render(){tick(.11);if(v.shadow){_.info.render.calls+=2;_.info.render.triangles+=8}}}
  ${a.matrix},false)throw Error('condition');
  ${a.project};
  ${a.shadow};
  tick(.2);this.info.render.calls+=5;this.info.render.triangles+=21
 }
 const i={render,sortObjects:true,info:{render:{calls:0,triangles:0},reset(){this.render.calls=0;this.render.triangles=0}}}
 const d={matrixWorldAutoUpdate:true,updateMatrixWorld(){tick(.10)},shadow:true}
 const aux={...d,shadow:false}
 const a={parent:null,matrixWorldAutoUpdate:true,updateMatrixWorld(){tick(.02)},position:{x:0,z:0,y:1},zoom:1}
 const k={reflect(y,m,v){${decide} if(v)y.render(aux,m)}},L={apply(y){y.render(aux,a)}}
 const tl={active:()=>false}, f1=()=>1,yl=()=>({checked:false}),E={},h=2
 const z=()=>tick(.21),za=()=>tick(.5)
 return function drive(U,previous,Vn0,phase,above,x){
  const ul=globalThis.__wsF,Ml={open:phase!=='game'},a1=1/60,Al=Math.min(.1,Math.max(0,(U-previous)/1000))
  let __W01S,Vn=Vn0,Il=0,Nl=0,L9=0,H8=previous
  a.position.y=above?1:-1
  ${sim};
  tick(.03);${ground};tick(.02);
  ${draw};
  return Vn
 }`
 return new Function('globalThis','performance','tick',code)
}
const build=kernel(app,web,true),originalBuild=kernel(stock,lib,false)
const adapter=src=>cut(src,'function Xf()','const y5=x0.features')
check('recorder fragment exact',hash(adapter(stock))==='0e4a082a789143f160b279d2e12d91423cd07ac016e2c076bd7dfb09591bcde1')
class El{
 constructor(toggles){this.style={};this.hooks=new Map();this.buttons=toggles}
 addEventListener(k,f){this.hooks.set(k,f)}
 removeEventListener(k,f){if(this.hooks.get(k)===f)this.hooks.delete(k)}
 append(...items){for(const el of items)if(el.id)this.buttons[el.id]=el}
 contains(){return false}
 setAttribute(k,v){this[k]=v}
 emit(k,extra={}){this.hooks.get(k)?.({type:k,target:this,currentTarget:this,...extra})}
 press(){this.emit('click',{isTrusted:true})}
}
function synth(extended,mode='off'){
 let t=0,finish=null,index=-1,owner=0,open=null,layer='L0',reads=0
 const buttons={},el=()=>new El(buttons)
 const document=Object.assign(el(),{head:el(),body:{dataset:{ready:'1'}},createElement:el,hidden:false})
 const win=el();win.top=win
 const watchers={}
 class FakePO{
  static supportedEntryTypes=['longtask','long-animation-frame']
  constructor(f){this.cb=f}
  observe({type}){watchers[type]=this}
  takeRecords(){return[]}
  disconnect(){}
 }
 const ctx={document,window:win,location:{href:'https://appassets.androidplatform.net/index.html'},devicePixelRatio:1,
  isSecureContext:true,crypto:{randomUUID:()=> '10000000-0000-4000-8000-000000000001'},performance:{now:()=>t},
  setTimeout(f){finish=f},clearTimeout(){},PerformanceObserver:mode==='observed'?FakePO:undefined}
 const attach=runInNewContext(adapter(extended?app:stock)+';Qf',ctx,{timeout:1500})
 const fields=Object.fromEntries(['panel','run','copy','download','collapse','summary','raw','hint'].map(k=>[k,el()]))
 const ext={TIME_ELAPSED_EXT:1,GPU_DISJOINT_EXT:2}
 const gl={getExtension:()=>mode==='unsupported'?null:ext,createQuery:()=>({index}),isContextLost:()=>false,
   getQuery:()=>index===12,beginQuery(k,q){assert(!open);open=q},endQuery(){assert(open);open=null},
   deleteQuery(){},QUERY_RESULT_AVAILABLE:1,QUERY_RESULT:2,
   getQueryParameter(q,k){if(k===1)return index>q.index;assert(index>q.index);reads++;return (10+q.index)*1000000},
   getParameter:()=>index===10}
 Object.assign(fields,{world:{colliders:{len:()=>19636}},renderer:{domElement:{width:1280,height:720},getPixelRatio:()=>1,getContext:()=>gl},
  locate:()=>({layer,region:'test-fixture',quality:2,adaptive:false,xyz:[0,0,0]})})
 const rec=attach(fields)
 ctx.__wsF=rec
 const drive=(extended?build:originalBuild)(ctx,ctx.performance,v=>{t+=v})
 let start,simStart,simEnd,renderStart,renderEnd,n=0
 const meter={begin(){start=t;n=0},simBegin(){simStart=t},fixed(){n++},simEnd(){simEnd=t},
  renderBegin(){rec.gpuBegin();renderStart=t},end(){renderEnd=t;rec.gpuEnd()}}
 fields.run.emit('click',{isTrusted:false})
 assert(!rec.running)
 if(mode==='gpu'||mode==='unsupported')buttons['ws-frame-gpu'].press()
 fields.run.press();assert(rec.running)
 let last=0,acc=0
 while(rec.running&&index<225){
  index++
  const diff=index===5?150:50,dt=Math.min(100,diff)/1000,now=last+diff
  t=now;layer=index<80?'L0':'L-1'
  const phase=index===30?'atlas':index===31?'menu':'game'
  if(index===2)win.emit('keydown',{code:'KeyW',isTrusted:true})
  if(index===6)win.emit('keyup',{code:'KeyW',isTrusted:true})
  if(index===10)win.emit('pointerdown',{pointerType:'touch',pointerId:7,isTrusted:true})
  if(index===13)win.emit('pointerup',{pointerType:'touch',pointerId:7,isTrusted:true})
  if(index===80)rec.land(t-1.5,t-1,t)
  rec.begin(now,last,acc,1/60,phase)
  if(phase!=='atlas'){
   const above=layer==='L0'
   acc=drive(now,last,acc,phase,above,meter)
   rec.stamp({fixed:n,steps:n,solverCalls:n,rapier:n*.2,solver:n*.15,sim:simEnd-simStart,render:renderEnd-renderStart,
    queryStep:.1,queryStepCalls:n,queryOther:0,queryOtherCalls:0,draw:above?17:12,tri:above?71:50,
    colliders:19636,cameraHeld:false,cameraMoves:0,frame:t-start})
   rec.owner({active:106,total:7784,queries:owner,fullIndexes:2,steps:owner+=n,buffers:[true,true],fallback:false},6,.2)
   Object.assign(rec.row,{railCalls:n,railMs:.1*n,sweepMs:.08*n,planMs:.02*n})
  }
  if(mode==='observed'&&index===8)for(const w of Object.values(watchers))w.cb({getEntries:()=>[{startTime:now-1,duration:54}]})
  rec.end(acc,phase==='game'?dt:0,1)
  last=now
  if(mode==='hide'&&index===20){document.hidden=true;document.emit('visibilitychange');win.emit('pagehide')}
 }
 assert(!rec.running&&finish&&!open)
 finish()
 return {j:JSON.parse(fields.raw.value),reads}
}
const first=synth(false).j
const normal=synth(true).j
const norm=j=>{const c=structuredClone(j);delete c.spanProbe;for(const f of c.frames)delete f.s1;return c}
assert.deepEqual(norm(normal),first)
check('unextended record fields unchanged with controlled clock',true)
const result=analyze(normal,inspect,true)
check('both layers and complete window',result.decision==='CONSISTENT_INPUT_ONLY'&&result.ordinaryGroups.length===2)
const a=result.rows.find(e=>e.i===5),b=result.rows[82]
check('original accepted delta and six fixed intervals',a.fixed===6&&a.fixedStepMs.length===6&&a.fixedSumMs===3&&normal.frames[5].acceptedMs===100)
check('mirror, ground and nested host accounting',a.groundMs===.21&&a.views.mirror.matrixMs===.12&&a.views.world.projectMs===.25&&
 a.views.world.finishSortMs===.07&&a.views.world.shadowCallMs===.11&&a.views.world.otherMs===.2&&a.views.world.shadowDraws===2)
check('underground mirror unavailable, no invented zero',b.views.mirror===null&&result.ordinaryGroups[1].views.mirror.hostMs.n===0&&
 result.ordinaryGroups[1].views.mirror.hostMs.p95===null)
check('atlas and menu stay separate',result.rows[30].status==='atlas-no-render'&&!result.rows[31].ordinary)
check('landing and boundary gaps separate',result.rows[80].afterTravel===0&&!result.rows[80].ordinary&&result.rows[79].followingGapMs===null)
check('input and following-gap indexing',a.input.includes('keyboard')&&result.rows[11].input.includes('touch')&&result.rows[4].followingGapMs===150)
check('unsupported observers stay null',a.longtaskOverlapMs===null&&a.gcOverlapMs===null&&a.gpuMs===null)
const observed=analyze(synth(true,'observed').j,inspect,true)
check('observed overlapping task kept without adding CPU',observed.rows[8].longtaskOverlapMs>0&&observed.rows[8].gcOverlapMs===null)
const off=analyze(synth(true,'unsupported').j,inspect,true)
check('unavailable GPU explicit',off.original.gpu.support==='unsupported'&&off.rows[2].gpuMs===null)
const g=synth(true,'gpu'),gpu=analyze(g.j,inspect,true)
check('asynchronous GPU stays with issuing frame',gpu.rows[4].gpuMs===14&&gpu.original.gpu.validAll===g.reads)
check('disjoint, query conflict, pending excluded',gpu.rows[9].gpuStatus==='disjoint'&&gpu.rows[12].gpuStatus==='busy-or-lost'&&
 gpu.rows.at(-1).gpuStatus==='pending-at-stop'&&gpu.rows[9].gpuMs===null)
const partial=analyze(synth(true,'hide').j,inspect,true)
check('hidden interruption flagged',partial.decision==='REVIEW'&&partial.original.issues.includes('partial-window'))
bad('plain W01 is not S1',()=>analyze(first,inspect))
for(const [name,edit]of [
 ['mismatched frame',x=>x.i++],['missing view',x=>x.v[1]=null],['duplicate render',x=>x.b++],
 ['unbalanced fixed',x=>x.f.pop()],['extra mirror',x=>x.m=0],['render outside callback',x=>x.t[8]+=4000],
 ['backward clock',x=>x.t[3]=x.t[2]-1],['nested view outside pass',x=>x.v[1][2]=x.t[0]],
 ['negative shadow delta',x=>x.v[1][9]=0],['draw counter mismatch',x=>x.c[8]++]]){
 const frame=structuredClone(normal.frames[5]);edit(frame.s1);bad(name,()=>split(frame))
}
const absent=structuredClone(normal)
delete absent.frames[5].s1
const flagged=analyze(absent,inspect,true)
check('missing span rejected without imputing',flagged.decision==='REVIEW'&&flagged.invalid[0][0]===5&&flagged.rows[5].status==='invalid')
// Decode only timings actually captured in 0036ea5. This prior CPU fixture did not
// record individual step boundary times. No synthetic substeps are put into its data.
const nativeBytes=gunzipSync(Buffer.from(read(archive,'ascii'),'base64'))
const nativeSHA=hash(nativeBytes)
assert.equal(nativeSHA,'230ebc646e034e074da2e4c4b012e631c53ecb50353dec4ed79e6300c3cc8baa')
const old=JSON.parse(nativeBytes)
const historical={sha:nativeSHA,frames:0,views:0,perLayer:{},errors:0,maxWallClosureUs:0,maxComponentErrorUs:0,perStepEdges:null}
for(const row of old.frames.slice(1)){
 const stats=(historical.perLayer[row.layer]??={frames:0,views:0,fixedWindowUs:0,groundUs:0,matrixUs:0,projectUs:0,finishSortUs:0,shadowUs:0})
 let u=0
 const edges={}
 for(const [tag,,wall]of row.profile){
  const d=Math.round(wall*1000)
  edges[tag]=[u,u+d,d];u+=d
 }
 historical.frames++;stats.frames++
 historical.maxWallClosureUs=Math.max(historical.maxWallClosureUs,Math.abs(u-Math.round(row.ms*1000)))
 stats.fixedWindowUs+=edges.fixed[2];stats.groundUs+=edges.grass[2]
 for(const v of ['mirror','main','grade']){
  const edge=k=>edges[v+'-'+k]
  if(!edge('enter'))continue
  const parts=wallParts(edge('enter')[0],edge('after')[1],
    [edge('matrix')[0],edge('matrix')[1],edge('project')[0],edge('project')[1],edge('sort')[1],edge('shadow')[0],edge('shadow')[1]])
  for(const [k,field]of [['matrix','matrixMs'],['project','projectMs'],['sort','finishSortMs'],['shadow','shadowCallMs']]){
   const measured=Math.round(parts[field]*1000),delta=Math.abs(measured-edge(k)[2])
   historical.maxComponentErrorUs=Math.max(historical.maxComponentErrorUs,delta)
   if(delta)historical.errors++
   stats[field==='shadowCallMs'?'shadowUs':field.slice(0,-2)+'Us']+=measured
  }
  assert.equal(Math.round(1000*(parts.matrixMs+parts.projectMs+parts.finishSortMs+parts.shadowCallMs+parts.otherMs)),Math.round(1000*parts.hostMs))
  stats.views++;historical.views++
 }
}
check('archived native wall components and closure',historical.frames===53&&historical.views===132&&!historical.errors&&historical.maxWallClosureUs<=6)
const firstRaw=JSON.stringify(first),normalRaw=JSON.stringify(normal)
const stress=structuredClone(normal)
stress.frames=Array.from({length:3200},(_,i)=>({...normal.frames[5],i,s1:{...normal.frames[5].s1,i}}))
stress.events=Array.from({length:4096},(_,i)=>({type:'long-animation-frame',atMs:1234567.123+i,durationMs:110.222}))
const sizes={normalBytes:Buffer.byteLength(normalRaw),baseBytes:Buffer.byteLength(firstRaw),
 addBytes:Buffer.byteLength(normalRaw)-Buffer.byteLength(firstRaw),stressBytes:Buffer.byteLength(JSON.stringify(stress)),maxBytes:8388608}
check('size-only 3200 rows and 4096 events fit this example',sizes.stressBytes<sizes.maxBytes)
async function exportCheck(){
 const {handleTrace}=await import(pathToFileURL(path('save-trace.mjs')))
 const sandbox=mkdtempSync(join(tmpdir(),'s1-contract-'))
 const savedLog=console.log,savedWarn=console.warn,notices=[]
 try{
  const out=join(sandbox,'out'),temp=join(sandbox,'fake-download.json')
  const name='WindStars-Frame-'+normal.id+'.json',site='https://appassets.androidplatform.net'
  let visible=normalRaw
  const page={url:()=>site+'/index.html',evaluate:async(f,x)=>x?notices.push(x):visible}
  const file={suggestedFilename:()=>name,url:()=>'blob:'+site+'/fixture',path:async()=>temp}
  console.log=console.warn=()=>{}
  write(temp,normalRaw,{flag:'wx'})
  assert(await handleTrace(page,file,out));assert(await handleTrace(page,file,out))
  const files=readdirSync(out)
  assert(files.length===2&&files.every(f=>read(join(out,f),'utf8')===normalRaw))
  visible='{}';assert.equal(await handleTrace(page,file,out),false)
  write(temp,' '.repeat(8388609));assert.equal(await handleTrace(page,file,out),false)
  assert.equal(readdirSync(out).length,2)
  return notices.map(n=>n.ok)
 }finally{console.log=savedLog;console.warn=savedWarn;rmSync(sandbox,{recursive:true,force:true})}
}
const receipts=await exportCheck()
check('original exporter identical, duplicate safe, wrong display and oversize refused',JSON.stringify(receipts)==='[true,true,false,false]')
// Clock and array cost only, synthetic no-op scene methods, no W01 startup or scene advancement.
function hookBench(above,active,delta){
 const n=2048,blocks=[]
 function arm(builder){
  let checksum=0,clockCalls=0
  const ctx={__wsF:{row:null}}
  const drive=builder(ctx,{now(){clockCalls++;return performance.now()}},v=>{checksum+=v})
  const nil=()=>{}
  const meter={begin:nil,simBegin:nil,simEnd:nil,fixed:nil,renderBegin:nil,end:nil}
  const bucket=new Array(n)
  return function(){
   const before=clockCalls
   const t=process.hrtime.bigint()
   for(let i=0;i<n;i++){
    ctx.__wsF.row=bucket[i]=active?{i}:null
    drive(delta,0,0,'game',above,meter)
   }
   const ns=Number(process.hrtime.bigint()-t)
   assert(checksum>0)
   return {ns,clocksPerCall:(clockCalls-before)/n}
  }
 }
 const arms={A:arm(originalBuild),B:arm(build)}
 for(const k of 'ABBA')arms[k]()
 for(const k of 'ABBABAABBAABABBA')blocks.push({arm:k,...arms[k]()})
 const clocks=active?9+2*(delta===100?6:3)+7*(above?3:2):0
 assert(blocks.every(b=>b.clocksPerCall===(b.arm==='A'?0:clocks)))
 return {above,active,delta,n,blocks}
}
const bench=[hookBench(true,false,50),hookBench(true,true,50),hookBench(false,true,50),hookBench(true,true,100)]
check('standby zero added clock calls, active exact counts',true)
const scope='Controlled compiled W01 excerpts and timer doubles. Archived 0036ea5 only for numerical alignment. No WebGL, game launch, GPU or hardware result.'
const evidence={scope,anchors,checks,historical,sizes,receipts,synthetic:{
 frames:normal.frames.length,first:hash(firstRaw),extended:hash(normalRaw),
 baseFieldsAfterRemovingExtension:hash(JSON.stringify(norm(normal))),firstSixSteps:a,subsurface:b,
 longtaskMs:observed.rows[8].longtaskOverlapMs,gpu:gpu.original.gpu,interrupted:partial.original.issues,
 absent:flagged.invalid},bench}
console.log(JSON.stringify(evidence))
