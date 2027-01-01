// No game or display. Real recorder slices with fake controls, measured host time and a deterministic synthetic fixture.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {spawnSync} from 'node:child_process'
import vm from 'node:vm'
const hash=b=>createHash('sha256').update(b).digest('hex')
const [side,work]=process.argv.slice(2).map(x=>resolve(x))
const {inventory,entry}=await import(pathToFileURL(join(side,'trace.mjs')))
const {readTrace,intervals}=await import(pathToFileURL(join(side,'read-trace.mjs')))
const {body,pins}=inventory()
const source=body('/'+pins.traceEntry).toString('utf8')
const old=read(join(work,'pin-w01.js'),'utf8')
assert.equal(hash(old),'171cefbc3d2c3f3ec15c9e97561e42f452336b2e61e15e5d3c41471933cdb078')
assert.equal(hash(source),'659fa5bbd926a55ae2dc02da766baad34b9442653aa4ac0fe1de3b72e640a40b')
const reader=read(join(side,'read-trace.mjs'),'utf8')
const pick=(b,a,z)=>{const i=b.indexOf(a),e=b.indexOf(z,i+a.length);assert(i>=0&&i===b.lastIndexOf(a)&&e>i);return b.slice(i,e)}
const parts={W01:pick(old,'function Xf()','const y5=x0.features'),W02:pick(source,'function Kf()','const y5=x0.features')}
assert.equal(hash(parts.W02),'e3628e58041c794fd834b8f0f7fe41d72db352bd76a6352f0c14492d2ed6b5f1')
const uuid='00000000-0000-4000-8000-000000000002'
class Target{
 constructor(){this.events={};this.style={};this.hidden=false}
 append(){}
 contains(){return false}
 setAttribute(){}
 addEventListener(k,fn){(this.events[k]??=new Set()).add(fn)}
 removeEventListener(k,fn){this.events[k]?.delete(fn)}
 emit(type,delta={}){for(const f of this.events[type]??[])f({type,isTrusted:true,target:this,currentTarget:this,...delta})}
}
function fixture(kind){
 let clock=0,total=0,acc=0,reads=0,userAgentReads=0,gets=0
 const work=[],buttons=Object.fromEntries('panel run copy download collapse summary raw hint'.split(' ').map(x=>[x,new Target()]))
 const gl={get drawingBufferWidth(){reads++;return 1920},drawingBufferHeight:1080}
 const renderer={getContext(){gets++;return gl},getPixelRatio:()=>1.5,domElement:{width:1920,height:1080}}
 const point=()=>({xyz:[0,2,1],quality:2,layer:'L0',region:'SYNTHETIC_FIXTURE',adaptive:false})
 const env={window:new Target(),document:Object.assign(new Target(),{head:new Target(),body:{dataset:{ready:'1'}},createElement:()=>new Target()}),
  setTimeout(fn,ms){assert.equal(ms,260);work.push(fn)},clearTimeout(){},crypto:{randomUUID:()=>uuid},isSecureContext:true,
  innerWidth:1280,innerHeight:720,devicePixelRatio:1.5,location:{href:entry},performance:{now:()=>clock},
  navigator:{get userAgent(){userAgentReads++;return 'PrivateFixture Chrome/159.1 unknown-device'},userActivation:{isActive:true}}}
 env.window.top=env.window
 const mount=vm.runInNewContext(parts[kind]+'\n'+(kind==='W01'?'Qf':'Zf'),env,{timeout:2500})
 const api=mount({...buttons,renderer,world:{colliders:{len:()=>200}},locate:point})
 function step(delta){
  const prev=clock,accepted=Math.min(100,delta),fixed=Math.floor((acc+accepted)*.06+1e-8)
  clock+=delta-4
  api.begin(prev+delta,prev,acc/1000,1/60,'game')
  if(api.row){api.row.railCalls=fixed;api.row.railMs=.35;api.row.planMs=.02;api.row.sweepMs=.01}
  total+=fixed
  api.owner({active:12,total:130,queries:41,fullIndexes:0,steps:total,buffers:[true,true],fallback:false},3,.12)
  api.gpuBegin();api.gpuEnd()
  api.stamp({fixed,steps:fixed,solverCalls:fixed,rapier:.9,solver:.7,sim:1.5,render:2,queryStep:.1,queryStepCalls:fixed,queryOther:.2,
    queryOtherCalls:1,draw:40,tri:400,colliders:200,cameraHeld:false,cameraMoves:0,frame:4})
  clock+=4;acc+=accepted-fixed*1000/60
  if(Math.abs(acc)<1e-7)acc=0
  api.end(acc/1000,accepted/1000,1)
 }
 function finish(){
  assert(!api.running&&work.length===1)
  work.shift()()
  const report=JSON.parse(buttons.raw.value)
  assert.equal(report.id,uuid)
  return report
 }
 return {api,step,finish,doc:env.document,win:env.window,start:()=>buttons.run.emit('click'),stats:()=>[reads,gets,userAgentReads]}
}
const control=fixture('W02')
assert(!control.api.running)
control.step(25)
assert.deepEqual(control.stats(),[0,0,0])
control.start()
for(let i=0;i<25;i++)for(const gap of [25,25,50,100,200])control.step(gap)
const j=control.finish()
assert.equal(j.status,'complete');assert.equal(j.frames.length,125)
assert.deepEqual(control.stats(),[2,3,1])
assert.equal(j.support.chromiumMajor,159)
assert.equal(j.support.targetStart.drawWidth,1920)
assert.deepEqual(j.support.targetStart,j.support.targetEnd)
assert(!JSON.stringify(j).includes('PrivateFixture'))
assert(j.frames.every(r=>r.region==='SYNTHETIC_FIXTURE'&&r.gpuMs===null&&r.gcOverlapMs===null))
const wire=Buffer.from(JSON.stringify(j))
const held=await readTrace(wire)
assert.deepEqual(held.issues,['test-fixture']);assert.equal(held.gameplayIntervals,null);assert.equal(held.simulatedPerElapsedSecond,null)
const cli=(file,bytes)=>{
 const p=join(work,file+'.json')
 write(p,bytes,{flag:'wx'})
 const result=spawnSync(process.execPath,[join(side,'read-trace.mjs'),p],{encoding:'utf8',timeout:10000})
 return {status:result.status,stdout:result.stdout,stderr:result.stderr}
}
const h=cli('model',wire)
assert.equal(h.status,2);assert.deepEqual(JSON.parse(h.stdout),held)
const invalid=cli('old',JSON.stringify({...j,recorder:'D876-W01'}))
assert.equal(invalid.status,1)
const math=intervals(j.frames)
assert.deepEqual(math,{intervals:124,firstToLastRafMs:9975,avgRafFps:Math.round(124000000/9975)/1000,p50Ms:50,p95Ms:200,longestMs:200,afterFrame:3,beforeFrame:4,above50ms:50,above100ms:25})
// Check the unchanged W01 arithmetic independently. The published full reader always excludes this fixture.
const audit=Function('assert',pick(reader,'const auditW02=','const small=')+';return auditW02')(assert)
const detail=audit(j)
assert.deepEqual(detail.issues,[])
assert.equal(detail.simulatedPerWallS,.75)
assert.equal(detail.over100msRawGameDeltas,25)
assert.deepEqual(detail.ordinary.simMs,{n:125,p50:1.5,p95:1.5})
assert.deepEqual(detail.ordinary.renderMs,{n:125,p50:2,p95:2})
assert.deepEqual(detail.ordinary.gpuMs,{n:0,p50:null,p95:null})
const heldTests=[],rejectTests=[]
for(const [test,issue,change]of [
 ['no GL','draw-buffer-unverified',z=>z.support.targetEnd.drawWidth=null],
 ['resize','viewport-changed',z=>z.support.targetEnd.viewportCssHeight=700],
 ['changed canvas','target-changed',z=>z.frames[8].width--],
 ['adaptive','quality-or-scale',z=>z.frames[7].adaptive=true],
 ['not high','quality-or-scale',z=>z.frames[1].quality=1],
 ['GPU request','gpu-optional-timing-enabled',z=>z.support.gpuRequested=true],
 ['guard','meter-or-guard',z=>z.frames[7].guardFallback=true],
 ['pause','partial-window',z=>z.status='hidden'],
 ['lost layer','layer',z=>z.frames[10].layer='L-2'],
 ['cut owner','owner-step-gap',z=>z.frames[7].ownerSteps++]]){
 const variant=structuredClone(j);change(variant)
 const output=await readTrace(Buffer.from(JSON.stringify(variant)))
 assert(output.issues.includes(issue)&&output.gameplayIntervals===null&&output.hostElapsedMs===undefined,test)
 heldTests.push([test,issue])
}
for(const [test,change]of [
 ['A06',z=>z.recorder='D877-A06'],['W01',z=>z.recorder='D876-W01'],['foreign source',z=>z.source='0'.repeat(64)],
 ['wrong app',z=>z.build='DryBank-876'],['S1',z=>z.spanProbe={}],['stray S1',z=>z.frames[0].s1={}],
 ['bad duration',z=>z.targetMs=5000],['fake submission',z=>z.stats.renderP95++],['missing sim',z=>delete z.frames[6].simMs],
 ['missing submission',z=>delete z.frames[6].renderMs],['fake GPU',z=>z.frames[1].gpuMs=0],['wrong gap',z=>z.frames[1].rafGapMs++],
 ['bad P50',z=>z.stats.rafP50++],['bad P95',z=>z.stats.rafP95++],['fixed mismatch',z=>z.frames[4].fixed++]]){
 const variant=structuredClone(j);change(variant)
 await assert.rejects(()=>readTrace(Buffer.from(JSON.stringify(variant))),test)
 rejectTests.push(test)
}
control.start();control.step(50);control.doc.hidden=true;control.doc.emit('visibilitychange')
const closed=control.finish()
assert.equal(closed.status,'hidden')
control.doc.hidden=false;control.doc.emit('visibilitychange')
assert(!control.api.running)
const result={scope:'Synthetic clock, event targets, GL measurements and frame counters. No game, WebGL or display. Arithmetic unit checks only.',
 source:pins.source,recorder:pins.version,web:pins.output,slice:hash(parts.W02),window:{synthetic:true,sha256:hash(wire),callbacks:j.frames.length,
 fixedSteps:j.stats.fixed,acceptedSeconds:j.stats.simulatedSeconds,intervals:math.intervals,expectedFirstToLastMs:9975,meanFormulaMatched:true,
 p50Ms:math.p50Ms,p95Ms:math.p95Ms,longestMs:math.longestMs,previousIndex:math.afterFrame,
 syntheticSimulationPerElapsedSecond:detail.simulatedPerWallS,sim:detail.ordinary.simMs,submission:detail.ordinary.renderMs,gpu:detail.ordinary.gpuMs},
 exportedDeviceFPS:null,heldCLI:h.status,wrongVersionCLI:invalid.status,issues:held.issues,heldTests,rejectTests,hiddenStop:closed.status,noResume:true}
write(join(work,'windows.json'),JSON.stringify(result,null,1)+'\n',{flag:'wx'})
console.log('Synthetic arithmetic checked. Fixture HOLD. Off-version, missing-field and bad-clock guards verified.')

// Host-only cost of the exact bounded hooks. Construction, file and browser I/O excluded.
function timed(fn){
 const u=process.threadCpuUsage(),start=process.hrtime.bigint()
 fn()
 const micros=Number(process.hrtime.bigint()-start)/1000,v=process.threadCpuUsage(u)
 return {us:+micros.toFixed(3),threadUs:v.user+v.system}
}
const cases=['W01','W02'],contexts={W01:fixture('W01'),W02:fixture('W02')}
const blocks=[]
for(let trial=-3;trial<8;trial++){
 for(const kind of trial%2?cases.slice().reverse():cases){
  const f=contexts[kind],before=f.stats()
  const idle=timed(()=>{for(let n=0;n<2000;n++)f.step(25)})
  assert.deepEqual(f.stats(),before)
  const start=timed(f.start)
  const active=timed(()=>{for(let n=0;n<400;n++)f.step(25)})
  let value
  const finish=timed(()=>{value=f.finish()})
  assert(value.status==='complete'&&value.frames.length===400&&value.stats.fixed===600)
  const added=f.stats().map((x,i)=>x-before[i])
  if(kind==='W02')assert.deepEqual(added,[2,3,1])
  if(trial>=0)blocks.push({trial,kind,idle,start,active,finish,added})
 }
}
function summary(kind){
 const seq=blocks.filter(b=>b.kind===kind)
 const entries={}
 for(const [k,count]of [['idle',2000],['active',400],['start',1],['finish',1]]){
  entries[k]={}
  for(const key of ['us','threadUs']){
   const x=seq.map(b=>b[k][key]/count).sort((a,b)=>a-b)
   entries[k][key]={median:+((x[3]+x[4])/2).toFixed(4),maxBlockAverage:+x[7].toFixed(4)}
  }
 }
 return entries
}
const stats={scope:'Node host-only. Same stub step calls across W01 and W02 in separate VM contexts. Simulated clocks and drawing buffers. No rendering, real game, graphics driver or exports. No estimate of hardware FPS.',
 node:process.version,recorderSegments:{W01:hash(parts.W01),W02:hash(parts.W02)},units:'microseconds per synthetic callback for idle and active, per 400-row report for start/finish. finish includes JSON parse in harness.',
 order:'Three warmup pairs, eight alternating pairs. 2000 idle and 400 active calls per block. Added counts = buffer-width reads, getContext calls, UA reads.',
 blocks,summary:{W01:summary('W01'),W02:summary('W02')}}
write(join(work,'costs.json'),JSON.stringify(stats,null,1)+'\n',{flag:'wx'})
console.log('W01/W02 hook comparison complete; no device claims.')
