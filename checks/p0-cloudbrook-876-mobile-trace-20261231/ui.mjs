// Simulated DOM and ports, including simulated trusted flags. Not touch/device evidence.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
const [kit,out]=process.argv.slice(2)
const pressed=[],btn={},tests=[],timers=new Map(),url='https://appassets.androidplatform.net/index.html'
let now=100,id=0
class Hub{
 constructor(){this.style={};this.events=new Map();this.hidden=false}
 append(...all){for(const b of all)btn[b.id]=b}
 setAttribute(k,v){this[k]=v}
 addEventListener(k,f){const a=this.events.get(k)??new Set();a.add(f);this.events.set(k,a)}
 removeEventListener(k,f){this.events.get(k)?.delete(f)}
 emit(k,props={}){for(const f of [...(this.events.get(k)??[])])f({type:k,target:this,currentTarget:this,isTrusted:true,...props})}
 contains(o){return this===o}
 focus(){}
 select(){this.selected=true}
 click(){pressed.push(this.download)}
}
const win=new Hub();win.top=win
const doc=Object.assign(new Hub(),{head:new Hub(),body:{dataset:{ready:'1'}},createElement:()=>new Hub()})
const active={isActive:true}
Object.assign(globalThis,{document:doc,window:win,location:{href:url},isSecureContext:true,performance:{now:()=>now},devicePixelRatio:1,
 setTimeout:(f,ms)=>{timers.set(++id,[f,ms]);return id},clearTimeout:k=>timers.delete(k)})
Object.defineProperty(globalThis,'navigator',{value:{userActivation:active,clipboard:{writeText:async()=>{throw Error('not permitted')}}}})
const code=['android-port.mjs','frame-core.mjs'].map(x=>readFileSync(resolve(kit,x),'utf8')).join('\n')+'\nexport {androidTrace876}'
const {attachFrameRecorder,androidTrace876:bridge}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
const opt=Object.fromEntries('panel run copy download collapse summary raw hint'.split(' ').map(k=>[k,new Hub()]))
Object.assign(opt,{renderer:{getContext:()=>null,getPixelRatio:()=>1,domElement:{width:800,height:400}},world:{colliders:{len:()=>19636}},locate:()=>({xyz:[1,2,3],layer:'L0',region:'草原',quality:2,adaptive:false})})
const d=attachFrameRecorder(opt),{run,raw,hint,download,copy}=opt,land=btn['ws-frame-land'],show=btn['ws-frame-show']
const click=(b,p={})=>b.emit('click',p)
const mark=(name,b)=>{assert(b,name);tests.push(name)}
const tick=(ms=17)=>{const prev=now;now+=ms;d.begin(now,prev,0,1/60,'game');d.end(0,1/60,1)}
function drain(ms){const a=[...timers].filter(([k,[f,t]])=>t===ms);assert(a.length);for(const [k,[f]]of a){timers.delete(k);f()}}
function report(){drain(260);return JSON.parse(raw.value)}
const notices={}
tick();mark('idle default off',!d.running&&!d.row&&!raw.value&&!timers.size)
click(run,{isTrusted:false});click(run,{target:doc});mark('reject synthetic or child',!d.running)
win.top={};click(run);win.top=win;location.href=url+'?x';click(run);location.href=url
mark('reject subframe or unexpected entry',!d.running)
click(run);tick();tick(10000);const sample=report()
mark('one button complete',sample.status==='complete'&&sample.frames.length===2&&!d.running&&!sample.support.gpuRequested)
click(show);mark('view JSON',!raw.hidden&&raw.value.includes('C876-A01'));click(show)
click(download);notices.noBridge=hint.textContent
mark('no native port reveals JSON without false receipt or browser download',hint.textContent.includes('没有安卓')&&!raw.hidden&&!pressed.length&&!download.disabled)
click(copy);await Promise.resolve();await Promise.resolve();mark('clipboard failure selects text',raw.selected&&hint.textContent.includes('长按'))
const wire=[],port={postMessage:x=>wire.push(x),close(){this.closed=true}}
const attach=p=>win.emit('message',{origin:'',source:null,data:'windstars-frame-v1',ports:[port],...p})
for(const p of [{source:win},{origin:'https://example.invalid'},{isTrusted:false},{data:'windstars-export-v1'},{ports:[]}]){
 attach(p);click(download)
}
mark('wrong source, origin, trust, legacy port and missing port rejected',!wire.length&&!port.onmessage)
attach({})
active.isActive=false;click(download);active.isActive=true;click(download,{isTrusted:false})
mark('export activation required',!wire.length)
const receive=data=>port.onmessage({data})
function begin(){
 click(download)
 const [command,token,n,id]=wire.at(-1).split(':');assert.equal(command,'begin')
 assert.equal(+n,Buffer.byteLength(raw.value));assert.equal(id,JSON.parse(raw.value).id)
 return token
}
function data(token){receive('next:'+token+':0');assert.equal(Buffer.from(wire.at(-1).split(':')[3],'base64').toString('utf8'),raw.value)}
let token=begin();const before=wire.length;click(download);click(run);receive('written:stale')
mark('duplicate click and stale acknowledgement ignored',wire.length===before&&download.disabled&&!d.running)
receive('written:'+token);mark('no success before picker',!download.disabled&&hint.textContent.includes('失败'))
token=begin();receive('next:'+token+':1');mark('out of order rejected',!bridge.pending&&wire.at(-1)==='cancel:'+token)
token=begin();data(token);receive('picker:'+token);doc.hidden=true;doc.emit('visibilitychange');receive('paused')
mark('open picker preserves transfer',bridge.pending&&download.disabled)
doc.hidden=false;doc.emit('visibilitychange');receive('resumed');receive('cancelled:'+token)
notices.cancelled=hint.textContent;mark('cancel preserves record',hint.textContent.includes('取消')&&!raw.hidden&&!bridge.pending&&JSON.parse(raw.value).id===sample.id)
for(const state of ['busy','failed']){
 token=begin();receive(state+':'+token);mark(state+' restores controls',!download.disabled&&!run.disabled&&!raw.hidden)
}
token=begin();drain(30000);notices.timeout=hint.textContent
mark('timeout distinct from success',!bridge.pending&&hint.textContent.includes('没有收到'))
token=begin();data(token);doc.hidden=true;doc.emit('visibilitychange');receive('picker:'+token)
doc.hidden=false;doc.emit('visibilitychange');receive('written:'+token)
notices.written=hint.textContent;mark('late picker signal then written',!bridge.pending&&hint.textContent.includes('已写入')&&!raw.hidden)
let capped
bridge.save('x'.repeat(8388609),sample.id,()=>{},status=>capped=status)
mark('8 MiB limit',capped==='limit'&&!bridge.pending)
click(land);mark('landing armed only',!d.running&&land.textContent.includes('取消'))
doc.hidden=true;doc.emit('visibilitychange');doc.hidden=false;doc.emit('visibilitychange');d.land(1,2,3)
mark('background clears armed landing',!d.running&&land.textContent==='记录落地')
click(land);tick();mark('no warp no recording',!d.running)
d.land(now-1,now-.5,now);tick();tick(10000);const j=report()
mark('actual land hook starts first row in test double',j.reason==='travel'&&j.jumps.length===1&&j.frames[0].afterTravel===0)
for(const [signal,trigger] of [
 ['native pause',()=>receive('paused')],['visibility',()=>{doc.hidden=true;doc.emit('visibilitychange')}],
 ['freeze',()=>doc.emit('freeze')],['pagehide',()=>win.emit('pagehide')]]){
 click(run);tick();trigger();assert(!d.running)
 const v=report();receive('resumed');doc.hidden=false;doc.emit('visibilitychange');tick()
 mark(signal+' stops and resume stays idle',v.status==='hidden'&&!d.running&&v.frames.length===1)
}
click(run);click(run)
mark('empty manual not exportable',!report().frames.length&&download.disabled)
assert(!pressed.length&&!timers.size&&!bridge.pending)
writeFileSync(out,JSON.stringify({scope:'simulated DOM, port notices and flags, no device or trusted touch',tests,notices},null,1)+'\n',{flag:'wx'})
console.log(tests.length,notices)
