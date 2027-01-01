// Verified delivery, stock asset loads, Rapier and original main loop. Only WebGL output uses CPU lists.
import {readFileSync as read,writeFileSync as write,readdirSync,lstatSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createRequire,registerHooks} from 'node:module'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {PerformanceObserver} from 'node:perf_hooks'
const sha=x=>createHash('sha256').update(x).digest('hex')
import {loadavg} from 'node:os'
const [root,three,helper,out]=process.argv.slice(2,6).map(x=>resolve(x))
const mode=process.argv[7],B=mode==='B',J=JSON.stringify
assert(['A1','A2','B'].includes(mode))
const pin=B?{observed:'880088d872e0b84eaca61d9682032104ba754f6eb8a38f79bc5bb093108b0651',main:'84e27adf1dbc33325b18f0eb3f16e60a938eebee63d655b1bd714b124e54dec0',dom:'8b115854ee34282e9bc612eabb367330a741387d04e547d08ad6fa30e416046f'}:{observed:'b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1',main:'201178811fd5b4b79c0adefdb4a59d0d1a6900693efd51867e9442381c4f7a5c',dom:'8b115854ee34282e9bc612eabb367330a741387d04e547d08ad6fa30e416046f'}
const envFile=pathToFileURL(join(helper,'env.mjs')),lists=pathToFileURL(join(helper,'lists.mjs'))
assert.equal(sha(read(envFile)),'9f70e312b833e681e4a7a699cb58ed2420f87554b2246d67e9f26617a2d58fc3')
assert.equal(sha(read(lists)),'29f5ab38ec311f4edf8fab5fa978fd708e449c86d91b62ab7d849224379722bb')
assert.equal(sha(read(join(three,'src/Three.Core.js'))),'7058d79a1e5b06173401fbe79d331c4af4c73198c74add964771b5bd7f1afd1b')
assert.equal(createRequire(envFile)('@napi-rs/canvas/package.json').version,'0.1.100')
assert.equal(sha(read(join(root,'dom.json'))),pin.dom)
const web=resolve(process.argv[6],'web')
function verifyFileSet(){
 const files=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
  const path=join(web,name),s=lstatSync(path)
  assert(!s.isSymbolicLink())
  return s.isFile()?[{name,bytes:s.size,sha256:sha(read(path))}]:[]
 })
 assert.equal(files.length,101)
 assert.equal(sha(J(files)),pin.observed)
 return files.find(f=>/^assets\/index-.*\.js$/.test(f.name)).name
}
const entry=pathToFileURL(join(web,verifyFileSet()))
const raw=read(entry,'utf8')
for(const t of ['windstars.base.journal.','m04Windward','m04Roost','m04Aerie','m04Brook','m04Cascade','windstars.mirror-perf.127k.','windstars.u01-g-m02-unified-copy-v2.'])assert(raw.includes(t),t)
const original=pin.main,plan=sha(raw)
assert.equal(plan,original)
const {host}=await import(envFile)
const env=host(root),el=env.id
Object.assign(globalThis,{innerWidth:1280,innerHeight:720,devicePixelRatio:1,matchMedia:q=>({media:q,matches:false,addEventListener(){}})})
const ui=globalThis.HTMLElement.prototype
if(!('firstChild'in ui))Object.defineProperty(ui,'firstChild',{get(){return this.children[0]}})
assert.equal(localStorage.length,0)
const fetchStock=globalThis.fetch
let checks=0
globalThis.fetch=async(r,o)=>{
 const url=new URL(typeof r==='string'?r:r.url??r,location.href)
 if(url.href==='https://appassets.androidplatform.net/__windstars_installed_build.json'){
  checks++;return new Response(null,{status:204})
 }
 return fetchStock(r,o)
}
const {setup}=await import(lists)
const r=n=>+n.toFixed(3)
const frames=[],actions=[],run={mode,plan,pin,frames,actions,node:process.version}
let ts
const clock=()=>new Promise(done=>setImmediate(done))
let passes={}
await setup(three,{begin(){},end(){},draw(pass,c,g,m,o,group,from,count,instances,triangles){
 const k=passes[pass]??=[0,0,0];k[0]++;k[1]+=triangles
 if(m.name==='valley-floor')k[2]++
}})
// Timed production entry. One hook around simulate(dt), another around only
// the native physics pipeline, excluding both mask loops and query updates.
const solver=pathToFileURL(join(web,B?'assets/p0-owner53-Cy80BQ6W.js':'assets/p0-owner53-DwjTtmW_.js')).href
const members=[],steps=[],solves=[],callbacks=[]
let stage,phase,loaded=false
const begin=()=>[process.threadCpuUsage(),performance.now()]
const delta=([t,w])=>{const ms=performance.now()-w,c=process.threadCpuUsage(t);return [r(ms),(c.user+c.system)/1000]}
const stepName=(k,v)=>{stage=k;phase=v}
let sim,phys

// Outer disjoint timers use the current Linux thread plus the monotonic clock.
// Per-member inner clocks are wall only and enabled solely in the detailed run.
const detail=process.argv[8]==='detail',measure=[],gc=[],events=[],bodyTypes=new WeakMap(),live=new WeakMap()
const obs=new PerformanceObserver(list=>{for(const e of list.getEntries())gc.push([r(e.startTime),r(e.duration),e.detail.kind,e.detail.flags])})
obs.observe({entryTypes:['gc']})
const fields=['dock','init','scan','roster','vehicles','coverage','validate','lookup','selected','protect','retire','flush','outside']
const sub=['setup','kinematics','observe','sweep','overlap','reuse','rest']
let segment,previous,simStart,tick,member,stamp,category,ledger
const cpu=()=>{const t=process.threadCpuUsage();return t.user+t.system}
const us=()=>Math.round(performance.now()*1000)
globalThis._pStage=label=>{
 if(!segment)return
 const w=us(),t=cpu()
 const a=segment.spans[previous]??=[0,0,0]
 a[0]++;a[1]+=w-tick[0];a[2]+=t-tick[1]
 tick=[w,t];previous=label
}
globalThis._pBegin=(n,edit,armed)=>{
 if(!armed||edit)return
 assert(!segment)
 const t=us(),c=cpu()
 segment={n,stage,ordinary:!!simStart,start:t,startCpu:c,spans:{},groups:{},totals:[0,0,0,0,0],id:0}
 tick=[t,c];previous="dock"
}
globalThis._pStop=(h,r)=>{
 if(!segment)return
 _pStage('end')
 segment.cpu=tick[1]-segment.startCpu;segment.wall=tick[0]-segment.start
 segment.state=[h.active,h.scans,h.changes,h.wokenHandles,h.retiredHandles,h.fullIndexes,h.live,h.cells]
 if(detail){
  for(const key of Object.keys(segment.groups)){
    const z=segment.groups[key]
    for(let j=7;j<z.length;j++)z[j]=Math.round(z[j]*1000)
  }
 }
 measure.push(segment);segment=undefined
}
const draws=[],snapshots=[]
globalThis._pVisit=(args,out)=>{if(segment){draws.push([previous,args,out]);segment.totals[3]++;segment.totals[4]+=out.length}}
globalThis._pCount=(i,n)=>{if(segment)segment.totals[i]+=n}
globalThis._pKeep=(actors,expected,epoch,bounded,plan)=>{if(segment)snapshots.push(structuredClone({actors,expected,complete:true,geometryEpoch:epoch,bounded,plan}))}
globalThis.__sim0=()=>{sim=begin();simStart=performance.now()}
globalThis.__sim1=()=>{steps.push([stage,...delta(sim),r(simStart)]);simStart=0}
globalThis.__pp0=()=>{phys=begin()}
globalThis.__pp1=(n,k)=>solves.push([n,stage,k,...delta(phys)])
const patch=(s,a,b)=>{assert(s.split(a).length===2,a);return s.replace(a,()=>b)}
let observed=patch(raw,'cw().catch(z6);','globalThis.__boot=cw();')
observed=patch(observed,'function z6(n){','function z6(n){globalThis.failBoot=n;')
observed=patch(observed,'const s=zl("world"),a=new Xa(','const s=zl("world"),a=new globalThis.CPUOnly(')
observed=patch(observed,'function z5(O){try{Sa(O)}','globalThis.__snap=()=>({canvas:s,game:P,phys:x,world:A,scene:d,Rap:ln,actor:T,rail:E,quality:h,last:Zt,resolution:c,step:a1,landAt:Vf,block:Of});function z5(O){try{Sa(O)}')
observed=patch(observed,'b.fixed(),Ma(a1),t0-=a1','b.fixed(),globalThis.__sim0(),Ma(a1),globalThis.__sim1(),t0-=a1')
run.hooked=sha(observed)
assert(B&&!detail)
const hook=registerHooks({load(url,ctx,next){
 const got=next(url,ctx)
 if(url.endsWith('/sealed-cells-BXDsuuEO.js')){
  let source=Buffer.from(got.source).toString()
  assert.equal(sha(source),'40dc2b81e7d1d3aeddc99383dd9cd320868ef16ae0b5f1459e81b30388862254')
  const a=(key,to)=>source=patch(source,key,to)
  a('function s(t=!1){if(b&&','function s(t=!1){_pBegin(f.steps,t,b);if(b&&')
  a('ie?.begin(),K?.begin();','_pStage("init");ie?.begin(),K?.begin();')
  a('if(e.forEachRigidBody(c=>{if(f.fallback','_pStage("scan");if(e.forEachRigidBody(c=>{if(f.fallback')
  a('const c=K.close();','_pStage("roster");const c=K.close();_pStage("selected");')
  a('x&&!f.fallback&&(c&&le(c.handles,K.coverage()),b&&!t&&pe())}Y(),ie?.end()}',
    'x&&!f.fallback&&(c&&(_pStage("protect"),le(c.handles,K.coverage())),b&&!t&&(_pStage("retire"),pe()))}_pStage("flush");Y(),ie?.end();_pStop(f,r)}')
  a('u++}return k}function z(o,h){','u++}_pVisit([o,h,F,P,x,I,y],k);return k}function z(o,h){')
  a('const x=r.byHandle.get(P);if(!x||x.handle!==P)','_pCount(2,1);const x=r.byHandle.get(P);if(!x||x.handle!==P)')
  a('f.last="armed",lt(n,r,','f.last="armed",globalThis.__study={tree:Z,registry:z,cells:l,unsafe:h,build:ut},lt(n,r,')
  run.seal=sha(source);return {...got,source}
 }
 if(url===solver){
  let source=Buffer.from(got.source).toString()
  assert.equal(sha(source),'a2fdfe68acebfc1b4879c348160c2ad87889a531e30e3c6de680e83710a4c80d')
  const a=(key,to)=>source=patch(source,key,to)
  a('s(h[H],!1);E()}finally','s(h[H],!1);globalThis.__pp0();E();globalThis.__pp1(d.steps,h.length)}finally')
  a('if(!C)try{for(const c of f.rows)','_pStage("vehicles");if(!C)try{for(const c of f.rows)')
  a('if(!C&&N===H&&V.length===v.length','_pStage("coverage");if(!C&&N===H&&V.length===v.length')
  a('M.plans++;const i=W.planFrame','M.plans++;_pStage("validate");const i=W.planFrame')
  a('const S=new Set(d),g=[!1,!1];for(const a of C){','_pStage("lookup");const S=new Set(d),g=[!1,!1];for(const a of C){')
  a('return M.halos=i.halos,M.selected=i.handles.length,','_pStage("outside");_pKeep(n,v,T,N,i);return M.halos=i.halos,M.selected=i.handles.length,')
  a('u.push([p,f,d].join(","));return u}', 'u.push([p,f,d].join(","));_pCount(0,u.length);return u}')
  a('const v=I??Ie(l,k);if(!v)return!1;for(const M of v)for(const P of T.get(M)??[]){','const v=I??Ie(l,k);if(!v)return!1;_pCount(1,v.length);for(const M of v)for(const P of T.get(M)??[]){_pCount(2,1);')
  a('const W=Le(e,r,t,{enabled:!0,geometryEpoch:T,domain:Je,','globalThis.__make=(s,p)=>Le(e,r,t,{enabled:true,geometryEpoch:T,domain:Je,playerPath58:()=>s,collectStatic:p});const W=Le(e,r,t,{enabled:!0,geometryEpoch:T,domain:Je,')
  run.owner=sha(source);return {...got,source}
 }
 if(url!==entry.href)return got
 assert.equal(sha(Buffer.from(got.source)),original)
 assert(!loaded);loaded=true
 return {...got,source:observed}
}})
function raf(at){
 const stamp=begin()
 env.raf(at)
 callbacks.push([stage,...delta(stamp)])
 if(globalThis.failBoot)throw globalThis.failBoot
}
function capture(stage){
 const st=__snap(),{canvas,phys,rail,game,world}=st,a=canvas.c03ReadOnly,s=canvas.__p0SealedRead(),g=canvas.__p0Guard53(),sol=canvas.__p0SolverRead(),yard=JSON.parse(canvas.dataset.m02UnifiedYard||'null')
 assert(st.quality===2&&st.resolution===1&&canvas.width===1280&&canvas.height===720)
 assert(g.vehicles===5&&g.lifts===2&&a.bones===65&&a.clips.length===28&&a.courtSkills)
 assert(!rail.mounted()&&!a.busy&&game.health===100&&st.step===1/60)
 if(s.fallback||sol.bypass)run.unexpected={stage,fallback:s.fallback,bypass:sol.bypass}
 assert(s.buffers.length===2&&s.buffers.every(Boolean)&&!s.fallback&&!sol.bypass&&sol.restored===s.steps&&sol.steps===s.steps,JSON.stringify(sol))
 assert(yard&&!yard.routeGrant&&yard.receiver.closed&&yard.receiver.bufferEnabled&&yard.receiver.bufferSolid&&!yard.receiver.authority&&!yard.receiver.donorMounted)
 assert(phys.capsule.isEnabled()&&s.active>0)
 assert.equal(a.renderer.calls,Object.values(passes).reduce((v,k)=>v+k[0],0))
 assert.equal(a.renderer.triangles,Object.values(passes).reduce((v,k)=>v+k[1],0))
 const f={stage,steps:s.steps,restored:sol.restored,layer:world.layer(game.p),p:game.p.toArray(),grounded:a.grounded,anim:a.anim,
  quality:st.quality,resolution:st.resolution,size:[canvas.width,canvas.height],renderer:a.renderer,passes,
  colliders:a.colliders,bodies:a.bodies,sealed:s.total,active:s.active,queries:s.queries,vehicles:g.vehicles,lifts:g.lifts,
  buffers:s.buffers,bones:a.bones,clips:a.clips.length,closed:true,authority:false}
 f.masked=sol.masked;f.between=a.colliders-s.total+s.active-5
 f.solver=f.between-sol.masked;f.activated=sol.activated
 f.localState=canvas.__p0LocalRead?.()?.fallback
 f.rail=[yard.routeGrant,!!yard.receiver.closed,!!yard.receiver.bufferSolid,!!yard.receiver.bufferEnabled,!!yard.receiver.authority,!!yard.receiver.donorMounted]
 f.fullIndexes=s.fullIndexes;f.local=canvas.__p0LocalRead?.()?.local
 f.window=sol
 events.push({stage,guard:g,dock:canvas.__p0DockSweepRead?.(),mine:canvas.__p0Dock55?.(),state:s})
 frames.push(f);passes={}
 console.log(mode,stage,f.steps,f.layer,f.p.map(r),f.grounded,a.renderer.calls)
 return f
}
function click(id){
 const x=el(id)
 assert(x?.isConnected&&!x.disabled&&typeof x.onclick==='function',id)
 actions.push([id,frames.at(-1).steps])
 x.click()
}
async function frame(st,phase,take=false){
 stepName(st,phase,take)
 raf(ts+=100);await clock();return capture(st)
}
async function walk(where){
 const down=frames.at(-1).p
 globalThis.onkeydown(new KeyboardEvent('keydown',{code:'KeyW'}))
 try{for(let k=1;k<=5;k++)await frame(where+'-walk-'+k,where+'-walk',k===1||k===5)}
 finally{globalThis.onkeyup(new KeyboardEvent('keyup',{code:'KeyW'}))}
 const up=frames.at(-1).p
 const d=Math.hypot(down[0]-up[0],down[2]-up[2])
 actions.push(['KeyW',where,5,d]);assert(d>.45)
 await frame(where+'-release',where+'-walk',true)
}
async function visit(stage,layer,id){
 stepName(stage+'-travel','travel')
 click('map');await clock()
 const dialog=document.querySelector('dialog')
 assert(dialog.open&&el('title').textContent.startsWith('自由传送'))
 const tab=el('layerNav').children.find(t=>t.dataset.layer===layer)
 assert(tab?.isConnected&&!tab.disabled,layer);actions.push(['layer',layer]);tab.click()
 click(id)
 assert(!dialog.open,el('ws-travel-note')?.textContent)
 ts=__snap().last
 const first=await frame(stage+'-arrival',stage,true)
 assert.equal(first.layer,layer)
 const f=await frame(stage+'-idle',stage,true)
 assert.equal(f.layer,layer)
}
async function launch(){
 const origin=begin()
 await clock()
 run.loadBefore=loadavg()
 await import(entry.href)
 await globalThis.__boot
 await clock()
 stepName('birth','spawn')
 ts=__snap().last+100;raf(ts)
 for(let i=0;i<500&&document.body.dataset.ready!=='1';i++){await clock();if(globalThis.failBoot)throw globalThis.failBoot}
 assert.equal(document.body.dataset.ready,'1')
 hook.deregister();run.startup=delta(origin)
 const birth=capture('birth')
 assert(Math.hypot(birth.p[0],birth.p[2]-115)<.1&&birth.layer==='L0')
 assert.equal(birth.steps,6)
 assert.equal(birth.renderer.calls,4755);assert.equal(birth.renderer.triangles,6625766)
 click('settings');assert.equal(el('quality').selectedIndex,2)
 if(el('adaptive').checked)el('adaptive').click()
 assert(!el('adaptive').checked);click('close')
 ts=__snap().last
 await frame('meadow-idle','meadow',true)
 await walk('meadow')
 await visit('cave','L-1','windstars.base.strata.crystal')
 await walk('cave')
 await visit('return','L0','site-0')
 assert(!env.errors.length&&!globalThis.failBoot)
 assert.equal(checks,1)
 run.webAfter=verifyFileSet()
 run.steps=steps;run.solves=solves;run.callbacks=callbacks
 run.routeMemory=process.memoryUsage()
 run.peakKiB=process.resourceUsage().maxRSS
 run.loadAfter=loadavg()
 assert.equal(solves.length,frames.at(-1).steps)
 assert.equal(steps.length,callbacks.length*6);assert.equal(solves.length,steps.length+2)
 write(join(out,'durations.json'),J(run)+'\n',{flag:'wx'})
 await clock();await clock();obs.disconnect()
 const report={pin,plan,detail,seal:run.seal,owner:run.owner,steel:run.steel,hooked:run.hooked,fields,sub,gc,measure,events}
 assert.equal(measure.length,110)
 assert.equal(measure.filter(r=>r.ordinary).length,108)
 for(const row of measure){
   const ar=Object.values(row.spans)
   assert.equal(row.cpu,ar.reduce((s,k)=>s+k[2],0));assert.equal(row.wall,ar.reduce((s,k)=>s+k[1],0))
   if(detail)assert.equal(Object.values(row.groups).reduce((t,r)=>t+r[0],0),627)
 }
 write(join(out,'pre.json'),J(report)+'\n',{flag:'wx'})
 console.log('pre',detail,measure.length,Object.fromEntries(fields.map(k=>[k,measure.reduce((s,q)=>s+(q.spans[k]?.[1]??0),0)/1000])))
 console.log('groups',measure.at(-1).groups,events.at(-1).dock)
 const {exercise}=await import('./boundaries.mjs')
 await exercise({out,study:__study,make:__make,cap:__snap(),snapshots,draws,frame,env})
}
try{await launch();process.exit(0)}
catch(e){console.error(String(e.stack||e).slice(0,1400));process.exit(1)}
