// Pure recorder contract test. Pinned W01 recorder bytes only, with deterministic
// synthetic spans, synthetic DOM events and a fake timer. No game, hardware or GL.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import {inspect} from './frame-audit.mjs'
const hash=b=>createHash('sha256').update(b).digest('hex')
const entry=readFileSync(0)
assert.equal(hash(entry),'171cefbc3d2c3f3ec15c9e97561e42f452336b2e61e15e5d3c41471933cdb078')
const code=entry.toString('utf8')
const adapter=code.slice(code.indexOf('function Xf()'),code.indexOf('const y5=x0.features'))
assert.equal(hash(adapter),'0e4a082a789143f160b279d2e12d91423cd07ac016e2c076bd7dfb09591bcde1')
const toggles={}
class El{
 constructor(){this.style={};this.hooks=new Map()}
 addEventListener(k,fn){this.hooks.set(k,fn)}
 removeEventListener(k,fn){if(this.hooks.get(k)===fn)this.hooks.delete(k)}
 append(...items){for(const el of items)if(el.id)toggles[el.id]=el}
 contains(){return false}
 setAttribute(k,v){this[k]=v}
 fire(k,opts={}){this.hooks.get(k)?.({type:k,target:this,currentTarget:this,...opts})}
}
const yes=e=>e.fire('click',{isTrusted:true})
const checks=[]
function check(label,bool){assert(bool,label);checks.push(label)}
function generate(mode){
 let t=0,finish=null,frame=-1,open=null,polled=0
 const doc=Object.assign(new El(),{head:new El(),body:{dataset:{ready:'1'}},createElement:()=>new El(),hidden:false})
 const win=new El();win.top=win
 const context={document:doc,window:win,location:{href:'https://appassets.androidplatform.net/index.html'},devicePixelRatio:1,
  isSecureContext:true,performance:{now:()=>t},crypto:{randomUUID:()=> '10000000-0000-4000-8000-000000000001'},
  setTimeout(fn){finish=fn},clearTimeout(){},PerformanceObserver:undefined}
 const attach=runInNewContext(adapter+';Qf',context,{timeout:1500})
 const ext={TIME_ELAPSED_EXT:1,GPU_DISJOINT_EXT:2}
 const gl={getExtension:n=>mode==='unsupported'?null:ext,createQuery:()=>({frame}),isContextLost:()=>false,
   getQuery:()=>frame===12,beginQuery(k,q){assert(!open);open=q},endQuery(){assert(open);open=null},
   deleteQuery(){},QUERY_RESULT_AVAILABLE:1,QUERY_RESULT:2,
   getQueryParameter(q,k){
    if(k===1)return frame>q.frame
    assert(k===2&&frame>q.frame);polled++;return (10+q.frame)*1000000
   },getParameter:()=>frame===10}
 const fields=Object.fromEntries(['panel','run','copy','download','collapse','summary','raw','hint'].map(k=>[k,new El()]))
 Object.assign(fields,{world:{colliders:{len:()=>100}},renderer:{domElement:{width:800,height:400},getPixelRatio:()=>1,getContext:()=>gl},
 locate:()=>({layer:'L0',region:'synthetic',quality:2,adaptive:false,xyz:[0,0,0]})})
 const m=attach(fields)
 fields.run.fire('click',{isTrusted:false});assert(!m.running)
 if(mode!=='off')yes(toggles['ws-frame-gpu'])
 yes(fields.run);assert(m.running)
 let last=0,owner=0
 while(m.running&&frame<250){
  frame++
  const diff=frame===5?150:50,dt=Math.min(diff,100)/1000
  const n=Math.round(60*dt);t=last+diff
  m.begin(t,last,0,1/60,'game');last=t
  t+=4;m.gpuBegin();t+=frame===4?30:2;m.gpuEnd()
  m.stamp({fixed:n,steps:n,solverCalls:n,rapier:1,solver:.5,sim:4,render:frame===4?30:2,
   queryStep:.1,queryStepCalls:n,queryOther:0,queryOtherCalls:0,draw:10,tri:50,colliders:100,cameraHeld:false,cameraMoves:0,frame:t-last})
  m.owner({active:4,total:25,queries:owner,fullIndexes:2,steps:owner+=n,buffers:[true,true],fallback:false},6,.2)
  Object.assign(m.row,{railCalls:n,railMs:1,sweepMs:.6,planMs:.9})
  m.end(0,dt,1)
 }
 assert(!m.running&&finish&&!open)
 finish()
 const j=JSON.parse(fields.raw.value)
 assert(j.recorder==='D876-W01'&&j.build==='DryBank-876')
 return {j,polled}
}
const off=generate('off'),unsupported=generate('unsupported'),on=generate('on')
const a=inspect(off.j),b=inspect(unsupported.j),c=inspect(on.j)
check('W01 compiled recorder default off',a.gpu.support==='available-disabled'&&!a.gpu.validAll&&a.ordinary.gpuMs.p95===null&&!off.polled)
check('requested unsupported keeps null',b.gpu.requested&&b.gpu.support==='unsupported'&&!b.gpu.validAll&&b.ordinary.gpuMs.p50===null&&!unsupported.polled)
check('GPU belongs to producing frame',on.j.frames[4].gpuMs===14&&on.j.frames[5].gpuMs===15&&c.gpu.validAll===on.polled)
check('conflict, disjoint and final pending excluded',on.j.frames[9].gpuStatus==='disjoint'&&on.j.frames[12].gpuStatus==='busy-or-lost'&&on.j.frames.at(-1).gpuStatus==='pending-at-stop'&&c.gpu.validAll===on.j.frames.length-3)
check('next gap paired to prior callback only',c.worst[0][0]===4&&c.worst[0][1]===150&&c.worst[0][4]===30&&c.worst[0][6]===14&&c.pairedToFollowing===on.j.frames.length-1)
check('clipped delta counted and advancement based on actual steps',c.over100msRawGameDeltas===1&&c.fixed===3*(on.j.frames.length+1)&&c.simulatedPerWallS<1)
check('no thread time or per-pass inference',c.cpuThreadMs===null&&c.perPassGPU===null&&!c.issues.length)
function change(mod){const j=structuredClone(on.j);mod(j);return inspect(j)}
function reject(label,mod){assert.throws(()=>change(mod));checks.push(label)}
reject('wrong build rejected',j=>{j.source='unrelated'})
reject('unresolved GPU cannot become zero',j=>{j.frames[9].gpuMs=0})
reject('nonmeasured GPU cannot become estimated',j=>{j.frames[12].gpuMs=j.frames[12].renderMs})
reject('inconsistent fixed progress rejected',j=>{j.frames[2].fixedTotal++})
reject('stale frame interval rejected',j=>{j.frames[11].rafGapMs+=5})
check('quality flag',change(j=>{j.frames[1].adaptive=true}).issues.includes('not-fixed-high-1x'))
check('size drift flagged',change(j=>{j.frames[1].width+=1}).issues.includes('changed-dimensions'))
check('incomplete guard flagged',change(j=>{j.frames[1].buffersOk=false}).issues.includes('simulation-or-guard'))
check('hidden interruption flagged',change(j=>{j.status='hidden'}).issues.includes('partial-window'))
const boundary=change(j=>{j.frames[5].layer='L-1'})
check('no pairing across layer',boundary.pairedToFollowing===c.pairedToFollowing-2&&boundary.worst[0][1]!==150)
const silent=change(j=>{for(const r of j.frames){r.draws=0;r.triangles=0}})
check('zero draws produce no ordinary timing',silent.ordinary===null&&!silent.followingGapMs.n&&silent.issues.includes('no-world-draw'))
const prior=[]
for(const [index,expected]of ['c2fe167c9370c5a20c1d248a48bf2a9a5f8436ec89f9f9be4cc5ebe5bdde22b8','6b31404413dd71888fa13e19a113bdc1a1273d057b959e040414e155e753a355'].entries()){
 if(process.argv.length===2)break
 const file=readFileSync(process.argv[index+2])
 assert.equal(hash(file),expected)
 const result=inspect(JSON.parse(file))
 check('A01 prior no-raster partial '+(index+1),!result.ordinary&&!result.gpu.validAll&&result.issues.includes('partial-window')&&!result.pairedToFollowing)
 prior.push({sha256:expected,callbacks:result.callbacks,steps:result.fixed,issues:result.issues,ordinary:result.ordinary,validGPU:result.gpu.validAll})
}
console.log(JSON.stringify({scope:'Synthetic W01 inputs and timer doubles on pinned compiled recorder. Optional A01 historical CPU-only negative cases. No WebGL, OS thread time, device or performance result.',
 entry:hash(entry),fragment:hash(adapter),checks,prior},null,2))
