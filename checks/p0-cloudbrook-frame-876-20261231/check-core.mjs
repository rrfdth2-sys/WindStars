// Isolated test doubles, no browser or device data. Node globals live only in this process.
import {attachFrameRecorder} from './frame-core.mjs'
import assert from 'node:assert/strict'
let t=10,queue=[],listeners=[],jobs=[],btn={},down=[],clip=0,ext=null
const url='https://appassets.androidplatform.net/index.html'
const origin={href:url}
class Hub{
 constructor(){this.style={};this.handlers=new Map()}
 append(...a){for(const node of a)btn[node.id]=node}
 addEventListener(k,f){this.handlers.set(k,f)}
 removeEventListener(k,f){assert.equal(this.handlers.get(k),f);this.handlers.delete(k)}
 emit(k,props={}){this.handlers.get(k)?.({type:k,isTrusted:true,target:this,currentTarget:this,...props})}
 setAttribute(k,v){this[k]=v}
 contains(el){return this===el}
 focus(){} select(){this.selected=true}
 click(){if(this.download)down.push([this.download,this.href])}
}
const doc=new Hub(),win=new Hub();win.top=win
Object.assign(doc,{body:{dataset:{ready:'1'}},head:new Hub(),createElement:()=>new Hub()})
const active={isActive:true}
Object.assign(globalThis,{document:doc,window:win,location:origin,devicePixelRatio:1,isSecureContext:true,
 performance:{now:()=>t},setTimeout:(f,ms)=>{queue.push([ms,f])},
 PerformanceObserver:class MockObserver{
  static supportedEntryTypes=['longtask','long-animation-frame','gc']
  constructor(fn){this.fn=fn}
  observe(a){this.type=a.type;listeners.push(this)}
  takeRecords(){return jobs.filter(x=>x.type===this.type)}
  disconnect(){this.closed=true}
 }})
Object.defineProperty(globalThis,'navigator',{value:{userActivation:active,clipboard:{writeText:async()=>{clip++;throw Error('denied')}}}})
let busy=false,lost=false,ready=false,disjoint=false,open=false,begins=0,ends=0,deletes=0,results=0
const gl={CURRENT_QUERY:1,QUERY_RESULT_AVAILABLE:2,QUERY_RESULT:3,
 getExtension:k=>ext,isContextLost:()=>lost,getQuery:()=>busy,createQuery:()=>({}),
 beginQuery:()=>{assert(!open);open=true;begins++},
 endQuery:()=>{assert(open);open=false;ends++},
 getParameter:()=>disjoint,
 getQueryParameter:(q,k)=>{if(k===2)return ready;assert(ready&&!disjoint);results++;return 7600000},
 deleteQuery:()=>deletes++}
const opt=Object.fromEntries('panel run copy download collapse summary raw hint'.split(' ').map(k=>[k,new Hub()]))
Object.assign(opt,{renderer:{getContext:()=>gl,getPixelRatio:()=>1,domElement:{width:1600,height:900}},
 world:{colliders:{len:()=>200}},locate:()=>({xyz:[1,2,3],layer:'L0',region:'grass',quality:2,adaptive:false})})
const d=attachFrameRecorder(opt)
const run=opt.run,land=btn['ws-frame-land'],gpu=btn['ws-frame-gpu']
const click=(b,p={})=>b.emit('click',p)
const sample={fixed:1,steps:1,solverCalls:1,rapier:2,solver:1,sim:5,render:10,queryStep:1,queryStepCalls:1,
 queryOther:0,queryOtherCalls:0,draw:4500,tri:320000,colliders:200,cameraHeld:false,cameraMoves:0,frame:16}
function frame(phase='game'){
 const prev=t;t+=3
 d.begin(t,prev,0,1/60,phase)
 if(phase==='game'){
  t+=6;d.gpuBegin();t+=10;d.gpuEnd()
  d.stamp(sample);d.owner({active:120,total:170,steps:1,buffers:[1,1]},4,2)
 }
 d.end(0,1/60,1)
}
const flush=()=>{for(const [ms,f]of queue.splice(0))f();assert(listeners.every(x=>x.closed));assert(win.handlers.size===1);return JSON.parse(opt.raw.value)}
const checked=[]
function test(label,ok){assert(ok,label);checked.push(label)}
frame()
test('idle no sampled rows, observer or GL query',!d.running&&!d.row&&!listeners.length&&!begins)
click(run,{isTrusted:false});test('untrusted start',!d.running)
click(run,{target:win});test('different target',!d.running)
origin.href=url+'?other';click(run);test('different URL',!d.running);origin.href=url
win.top={};click(run);test('subframe',!d.running);win.top=win
globalThis.isSecureContext=false;click(run);test('insecure context',!d.running);globalThis.isSecureContext=true
doc.body.dataset.ready='0';click(run);test('before world ready',!d.running);doc.body.dataset.ready='1'
click(run);const start=t
jobs=[{type:'longtask',startTime:t-2,duration:11},{type:'gc',startTime:t+3,duration:2}]
win.emit('keydown',{code:'KeyW'});win.emit('pointerdown',{pointerId:2,pointerType:'touch'})
frame();win.emit('keyup',{code:'KeyW'});win.emit('pointerup',{pointerId:2,pointerType:'touch'})
frame('atlas');d.land(t-3,t-1,t);frame();t=start+10000;frame()
const j=flush()
test('complete and monotonic totals',j.status==='complete'&&j.stats.frames===4&&j.stats.fixed===3&&j.frames[3].fixedTotal===3)
test('bounded intervals on callback and pre-callback gap',j.frames[0].longtaskOverlapMs===6&&j.frames[0].longtaskBeforeMs===3&&j.frames[0].gcOverlapMs===2)
test('input categories only',j.frames[0].input.includes('touch')&&j.frames[0].input.includes('keyboard')&&!opt.raw.value.includes('KeyW')&&!j.frames[2].input.length)
test('atlas zero render then first landing',j.frames[1].draws===null&&j.frames[2].afterTravel===0&&j.frames[3].afterTravel===null)
test('no timer extension',j.support.gpu==='unsupported'&&j.frames.every(r=>r.gpuMs===null))
click(opt.download,{isTrusted:false});active.isActive=false;click(opt.download);test('no synthetic or inactive export',down.length===0)
active.isActive=true;click(opt.download);test('explicit JSON blob name and bytes',down[0][0]==='WindStars-Frame-'+j.id+'.json'&&(await (await fetch(down[0][1])).text())===opt.raw.value)
click(opt.copy);await Promise.resolve()
test('clipboard denied reveals manual copy',clip===1&&!opt.raw.hidden&&opt.raw.selected)
win.emit('ws-frame-receipt',{detail:{id:j.id,ok:false}});test('save failure visible',opt.hint.textContent.includes('失败')&&!opt.raw.hidden)
click(opt.collapse);test('collapsed result retains data',opt.raw.hidden&&opt.raw.value)
PerformanceObserver.supportedEntryTypes=[]
ext={TIME_ELAPSED_EXT:341,GPU_DISJOINT_EXT:342};jobs=[]
click(land);test('armed before successful warp',!d.running)
d.land(t-2,t-1,t);frame();click(run)
const b=flush()
test('travel auto-start choice and warp separated',b.reason==='travel'&&b.jumps.length===1&&b.frames[0].afterTravel===0)
test('GPU default off, GC and long tasks unavailable',!begins&&b.support.gpu==='available-disabled'&&b.frames[0].gcOverlapMs===null&&b.frames[0].longtaskOverlapMs===null)
click(gpu);click(run);frame();ready=true;frame();disjoint=true;frame();disjoint=false;ready=false
busy=true;frame();busy=false;for(let i=0;i<7;i++)frame()
click(run);const c=flush(),states=c.frames.map(r=>r.gpuStatus)
test('async GPU belongs to starting frame',c.frames[0].gpuMs===7.6&&results===1)
test('disjoint samples dropped',states[1]==='disjoint'&&c.frames[1].gpuMs===null)
test('timer conflict, bounded queue and unfinished results',states.includes('busy-or-lost')&&states.includes('backlog')&&states.includes('pending-at-stop'))
click(run);frame();lost=true;frame();doc.hidden=true;doc.emit('visibilitychange')
const u=flush()
test('hidden stops and context loss never returns gpuMs',u.status==='hidden'&&u.support.gpu==='context-lost'&&u.frames.every(r=>r.gpuMs===null))
test('all timer queries ended and freed',begins===ends&&begins===deletes)
console.log(JSON.stringify({scope:'Isolated injected data and permissions doubles only. Not browser or GPU results.',checked,gl:{begins,ends,deletes,results}},null,1))
