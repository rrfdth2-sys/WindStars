// Exercise the exact two transformed modules and the W02 export boundary in a DOM double.
// No executable copied from the private player, no game state loaded, no browser launched.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,mkdirSync}from'node:fs'
import {homedir}from'node:os'
import {resolve,join}from'node:path'
import {pathToFileURL}from'node:url'
import {spawnSync}from'node:child_process'
import {createHash}from'node:crypto'
import vm from'node:vm'
const [side,app,home,origin]=process.argv.slice(2).map(x=>resolve(x))
assert(home===homedir()&&home.endsWith('/meter-home'))
const sha=s=>createHash('sha256').update(s).digest('hex')
process.argv=[process.execPath,'fixture.mjs','--verify',app]
const {inventory,entry,handleTrace}=await import(pathToFileURL(join(side,'trace.mjs')))
const {pins,body}=inventory(),main=body('/'+pins.traceEntry).toString(),owner=body('/'+pins.owner).toString()
const stock=n=>read(join(app,'web',n),'utf8')
for(const s of [main,owner]){
 const x=spawnSync(process.execPath,['--check','--input-type=module'],{input:s})
 assert.equal(x.status,0,x.stderr.toString().slice(-300))
}
const b=stock(pins.traceEntry),base=stock(pins.owner)
const prefix=main.slice(0,main.indexOf(b.slice(0,200)))
assert(prefix.includes('globalThis.__ws878=')&&prefix.endsWith('})();\n'))
assert.equal(prefix,read(join(origin,'probe.js'),'utf8').replace('/* @SUMMARY@ */',read(join(origin,'summary.js'),'utf8')))
function clip(s,start,end){
 const i=s.indexOf(start),e=s.indexOf(end,i)
 assert(i>=0&&e>i&&i===s.lastIndexOf(start),start)
 return s.slice(i,e+end.length)
}
const event=(first,last)=>clip(main,first,last)
const startCode=event('globalThis.__ws878.begin(O,xl.open)',',b.begin(O)').split(',b.begin(O)')[0]
const fixedCode=event('b.fixed(),globalThis.__ws878.fixed(i1)','globalThis.__ws878.done()')
const endCode=event('globalThis.__ws878.end(O,d,c','x.grounded,Ll,yl,a)')
const masked=code=>clip(code,'let q=0;try{for(;q<m.length;q++)s(m[q],!1);','c.restored++}')
const snippet=masked(owner),oldSnippet=masked(base)
assert.equal(snippet.replace(/const __wsTimer=[^;]+;/,'').replace(/;if\(__wsTimer\)\{[^}]+\}/,''),oldSnippet)
assert.equal(fixedCode.replace('globalThis.__ws878.fixed(i1),','').replace(',globalThis.__ws878.done()',''),'b.fixed(),_a(i1)')
const additions=prefix+snippet+startCode+fixedCode+endCode
assert(!/narrowPhase|contactPair|castRay|setEnabled|localStorage|sessionStorage|\.fetch\(|\.sendBeacon/.test(additions))
const uuid='00000000-0000-4000-8000-000000000878'
class Elem{
 constructor(){this.style={};this.listeners={};this.children=[];this.isConnected=false}
 append(...nodes){this.children.push(...nodes);for(const o of nodes)o.isConnected=true}
 addEventListener(k,v){(this.listeners[k]??=[]).push(v)}
 fire(k,e={isTrusted:true}){for(const f of this.listeners[k]??[])f(e)}
 click(){this.fire('click',{isTrusted:false})}
 select(){} blur(){}
}
function fixture(real=false){
 const doc=Object.assign(new Elem(),{createElement:()=>new Elem(),body:Object.assign(new Elem(),{dataset:{ready:'1'}}),hidden:false,hasFocus:()=>true})
 const state={t:0,reads:0,guard:[],masked:0,restored:0,mode:'ok',calls:0,now:0}
 const env={window:new Elem(),document:doc,crypto:{randomUUID:()=>uuid},innerWidth:1280,innerHeight:720,devicePixelRatio:1.5,
  setTimeout:(fn)=>{state.timeout=fn;return 1},clearTimeout:()=>{},performance:{now(){
   const t=real?performance.now():state.t
   if(state.guard.length<32)state.guard.push(['clock',state.masked,t])
   state.reads++;return t
  }},Blob,URL}
 const ctx=vm.createContext(env)
 vm.runInContext(prefix,ctx,{timeout:800})
 const solve=vm.runInContext('(m,s,E,c)=>{'+snippet+'}',ctx)
 const start=vm.runInContext('(O,xl)=>{'+startCode+'}',ctx)
 const fixed=vm.runInContext('(b,_a,i1)=>{'+fixedCode+'}',ctx)
 const end=vm.runInContext('(O,d,c,wl,s,Nl,R,x,Ll,yl,a)=>{'+endCode+'}',ctx)
 const view={q:2,scale:1,ad:false,canvas:{width:1920,height:1080},p:{x:0,y:18.298,z:115},yaw:0,under:false,ground:true,menu:false}
 const gl={drawingBufferWidth:1920,drawingBufferHeight:1080}
 let control,save,raw
 function frame(at,n=6){
  state.t=at
  start(at,{open:view.menu})
  for(let k=0;k<n;k++)fixed({fixed(){}},dt=>{
   assert.equal(dt,1/60)
   if(state.mode==='bypass')return
   solve([1,2],(h,on)=>{
    if(state.guard.length<32)state.guard.push([on?'restore':'mask',h])
    state.masked+=on?-1:1;state.t+=.25
   },()=>{
    state.calls++;assert.equal(state.masked,2)
    if(state.guard.length<32)state.guard.push(['solve',2,real?performance.now():state.t])
    if(state.mode==='throw')throw Error('fixture fault')
    state.t+=k===5?2:.5
   },state)
   if(state.mode==='double')solve([],()=>{},()=>{},state)
  },1/60)
  end(at,view.q,view.scale,()=>({checked:view.ad}),view.canvas,view.yaw,view.p,{grounded:view.ground},view.under,view.menu,{getContext:()=>gl,getPixelRatio:()=>1.5})
  ;[control,save,raw]=doc.body.children[0].children
  return control
 }
 function arm(){
  assert.equal(frame(0,0).disabled,true);assert.equal(frame(9999,0).disabled,true)
  assert.equal(frame(10000,0).disabled,false)
  control.click();assert(!env.__ws878.active)
  control.fire('click');assert(control.disabled)
  state.guard=[]
 }
 return {env,state,frame,view,gl,arm,button:()=>control,raw:()=>raw?.value}
}
const cold=fixture()
cold.view.ad=true
cold.frame(0);cold.frame(15000)
assert(cold.button().disabled&&cold.state.reads===0&&cold.state.calls===12&&cold.state.restored===12)
cold.view.ad=false;cold.view.q=1;cold.frame(31000);assert(cold.button().disabled)
cold.view.q=2;cold.frame(31100);cold.frame(41100);cold.button().click();cold.frame(41200)
assert(cold.state.reads===0&&!cold.env.__ws878.active)
const real=fixture(true);real.arm();real.frame(10100,1)
const order=real.state.guard.map(i=>i[0])
assert.equal(order.join(','),'clock,mask,mask,clock,solve,clock,restore,restore')
assert(real.state.guard[3][2]<=real.state.guard[4][2]&&real.state.guard[4][2]<=real.state.guard[5][2])
assert.equal(real.state.masked,0)
real.env.window.fire('blur')
const realDoc=JSON.parse(real.raw())
assert.equal(realDoc.frames[0].steps[0][0],real.state.guard[3][2])
assert.equal(realDoc.frames[0].steps[0][1],real.state.guard[5][2])
assert.equal(realDoc.stats.solveWallP95Ms,null)
const mainRun=fixture();mainRun.arm()
for(let i=0;i<=100;i++){mainRun.view.yaw=i*.025;mainRun.frame(10100+i*100,i===4?0:6)}
const json=JSON.parse(mainRun.raw())
assert.equal(json.stats.frames,100);assert.equal(json.stats.fixedSamples,594)
assert.equal(json.stats.solveWallP95Ms,2)
assert.equal(json.stats.rafGaps,99);assert.equal(json.frames[4].steps.length,0);assert.equal(json.frames[0].fixed,6)
assert.equal(json.frames[0].steps[0][0],10100.5)
assert.equal(json.frames[0].steps[0][1],10101)
assert.equal(mainRun.state.reads,101+2*594+1)
assert.equal(mainRun.state.restored,600);assert.equal(mainRun.state.masked,0)
const prior=mainRun.state.reads
mainRun.frame(20200);assert.equal(mainRun.state.reads,prior)
const events={}
function failure(key,op){
 const g=fixture();g.arm();g.frame(10100);op(g)
 const v=JSON.parse(g.raw())
 assert.equal(v.stats.solveWallP95Ms,null,key)
 assert(!g.env.__ws878.active&&g.state.masked===0)
 events[key]=v.stats.issues
}
for(const [k,op]of Object.entries({
 hidden:g=>g.env.document.fire('visibilitychange'),timeout:g=>g.state.timeout(),blur:g=>g.env.window.fire('blur'),
 jump:g=>{g.view.ground=false;g.frame(10200)},motion:g=>{g.view.p.x=.2;g.frame(10200)},
 layer:g=>{g.view.under=true;g.frame(10200)},menu:g=>{g.view.menu=true;g.frame(10200)},
 adaptive:g=>{g.view.ad=true;g.frame(10200)},quality:g=>{g.view.q=1;g.frame(10200)},
 resize:g=>{g.view.canvas.width=960;g.frame(10200)},buffer:g=>{g.gl.drawingBufferWidth=960;g.frame(10200)},dpr:g=>{g.env.devicePixelRatio=1;g.frame(10200)},
 bypass:g=>{g.state.mode='bypass';g.frame(10200)},double:g=>{g.state.mode='double';g.frame(10200)},
 few:g=>g.frame(20100),still:g=>{for(let i=1;i<=100;i++)g.frame(10100+100*i)},
 error:g=>{g.state.mode='throw';assert.throws(()=>g.frame(10200),/fixture fault/);assert.equal(g.state.restored,7);g.env.window.fire('error')}
}))failure(k,op)
const dir=join(home,'Downloads','WindStars','DryBank-878-W02S'),input=join(home,'synthetic.json')
const dl={suggestedFilename:()=>'WindStars-Frame-'+uuid+'.json',url:()=>'blob:'+new URL(entry).origin+'/local',path:async()=>input}
let copy='',receipt
const page={url:()=>entry,evaluate:async(_,p)=>{if(p){receipt=p;return}return copy}}
const malformed={}
async function exportCheck(j,name,want,same=true){
 copy=JSON.stringify(j);write(input,copy,{mode:0o600});if(!same)copy+=' '
 const result=await handleTrace(page,dl,dir)
 assert.equal(result,want,name);assert.equal(receipt.ok,want)
 if(!want)malformed[name]='refused'
 else assert.equal(read(join(dir,receipt.name),'utf8'),copy)
}
await exportCheck(json,'fixture',true);await exportCheck(json,'duplicate',true)
assert(receipt.name.endsWith('-1.json'))
for(const [name,m]of Object.entries({source:j=>j.source='877',web:j=>j.web='bad',recorder:j=>j.recorder='D877-W02',
 stats:j=>j.stats.solveWallP95Ms++,delta:j=>j.frames[5].steps[0].reverse(),identity:j=>j.id='bad',raf:j=>j.frames[2].raf=1,
 resolution:j=>j.size[0]++,gpu:j=>j.gpuMs=2,adaptive:j=>j.adaptive=true,fixed:j=>j.frames[0].fixed++,missing:j=>j.frames[8].steps.pop(),badClock:j=>j.frames[10].at=null})){
 const v=structuredClone(json);m(v);await exportCheck(v,name,false)
}
await exportCheck(json,'visible-json-mismatch',false,false)
assert.equal(await handleTrace(page,{...dl,url:()=>'blob:https://invalid.test/abc'},dir),false)
assert.equal(await handleTrace(page,{...dl,suggestedFilename:()=>'../invalid.json'},dir),false)
const data={test:'DOM and solver doubles using the emitted 878 inserts. No game, no actual display or FPS.',version:pins.version,source:pins.source,web:pins.output,sha256:sha(JSON.stringify(json)),
 realHost:{clock:'performance.now',oneActualClockStepInsideMock:true,order,disabledReads:cold.state.reads,afterStopReads:mainRun.state.reads-prior},
 syntheticOnly:{fixed:json.stats.fixedSamples,frames:json.stats.frames,gaps:json.stats.rafGaps,clockReads:prior,syntheticP95Ms:json.stats.solveWallP95Ms,expectedP95Ms:2,
 restoredIncludingTwelveOutsideWindow:mainRun.state.restored,containsZeroStepFrame:true,includesSixStepFrame:true,positionChanged:false,newEnumerationTokens:(additions.match(/narrowPhase|contactPair|castRay/g)??[]).length},events,malformed,
 rejectedOriginAndName:true,roundTrip:true,overwrite:false,hardware:'NOT RUN'}
write(join(home,'report.json'),JSON.stringify(data,null,1)+'\n',{flag:'wx'})
console.log('PASS',Object.keys(events).length,Object.keys(malformed).length)
