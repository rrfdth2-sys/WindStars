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
const mode=process.argv[7],B=false,J=JSON.stringify
assert(mode==='A1')
const pin={observed:'b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1',main:'201178811fd5b4b79c0adefdb4a59d0d1a6900693efd51867e9442381c4f7a5c',dom:'8b115854ee34282e9bc612eabb367330a741387d04e547d08ad6fa30e416046f'}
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
const solver=pathToFileURL(join(web,'assets/p0-owner53-DwjTtmW_.js')).href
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
globalThis._pMember=(b,kind)=>bodyTypes.set(b,kind)
globalThis._pTag=(b,self,dyn,rail)=>{if(!bodyTypes.has(b))bodyTypes.set(b,self?'player':dyn?'prop':rail?'tide':'otherKin')}
globalThis._pBody=b=>{
 if(!segment)return
 category=bodyTypes.get(b)??'missing'
 member=segment.groups[category]??=Array(14).fill(0)
 member[0]++;stamp=performance.now()
}
globalThis._pCut=(i)=>{
 if(!segment)return
 const now=performance.now()
 member[7+i]+=now-stamp;stamp=now
}
globalThis._pPose=(b,p,n,speed)=>{
 if(!segment)return
 if(speed>0)member[2]++
 if(p.x!==n.x||p.y!==n.y||p.z!==n.z)member[3]++
 const last=live.get(b)
 if(last&&last[0]===p.x&&last[1]===p.y&&last[2]===p.z&&last[3]===n.x&&last[4]===n.y&&last[5]===n.z&&last[6]===speed)member[4]++
 live.set(b,[p.x,p.y,p.z,n.x,n.y,n.z,speed])
}
globalThis._pSeen=(n,m=1)=>{if(segment)member[n]+=m}
const priorBoxes=[]
globalThis._pActor=a=>{
 if(!segment)return
 const i=segment.id++,v=priorBoxes[i],x=a.at,y=a.next
 const role=a.id==='player'?'player':a.role==='lift'?'lift':a.role==='vehicle'?'vehicle':a.id.startsWith('kin/')?'kin':'body'
 const t=segment.actors??={}
 const rec=t[role]??=[0,0]
 rec[0]++
 if(v&&v[0]===a.id&&v[1]===a.radiusM&&v[2]===x[0]&&v[3]===x[1]&&v[4]===x[2]&&v[5]===y[0]&&v[6]===y[1]&&v[7]===y[2])rec[1]++
 priorBoxes[i]=[a.id,a.radiusM,...x,...y]
}
globalThis._pCount=(i,n)=>{if(segment)segment.totals[i]+=n}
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
const hook=registerHooks({load(url,ctx,next){
 const got=next(url,ctx)
 if(url.endsWith('/sealed-cells-DqABIJqB.js')){
  let source=Buffer.from(got.source).toString()
  assert.equal(sha(source),'5e23373cf818f5d1991be21024f29e9f6400853216f625ac61a469f517ca7ca3')
  const a=(key,to)=>source=patch(source,key,to)
  a('function he(e=!1){if(y&&','function he(e=!1){_pBegin(h.steps,e,y);if(y&&')
  a('ne?.begin(),L?.begin();','_pStage("init");ne?.begin(),L?.begin();')
  a('if(t.forEachRigidBody(l=>{if(h.fallback','_pStage("scan");if(t.forEachRigidBody(l=>{if(h.fallback')
  a('const l=L.close();','_pStage("roster");const l=L.close();_pStage("selected");')
  a('C&&!h.fallback&&(l&&me(l.handles,L.coverage()),y&&!e&&ae())}X(),ne?.end()}',
    'C&&!h.fallback&&(l&&(_pStage("protect"),me(l.handles,L.coverage())),y&&!e&&(_pStage("retire"),ae()))}_pStage("flush");X(),ne?.end();_pStop(h,r)}')
  if(detail){
    a('t.forEachRigidBody(l=>{if(h.fallback','t.forEachRigidBody(l=>{_pBody(l);if(h.fallback')
    a('if(Z?.(l,f,i,ne,L?.observe))return;const I=l.translation()', 'if(_pCut(0),Z?.(l,f,i,ne,L?.observe)){_pCut(5);_pSeen(1);return}const I=l.translation()')
    a('const Qe=L?.observe(l,f,I,T,le,i);if(ne?.sweep','_pCut(1);const Qe=L?.observe(l,f,I,T,le,i);_pCut(2);if(ne?.sweep')
    a('Qe===!0),h.scans++,ye-J','Qe===!0),_pCut(3),_pPose(l,I,T,le),_pCut(6),h.scans++,ye-J')
    a('Z?.confirmed(l,f,I,T,J);return}', 'Z?.confirmed(l,f,I,T,J);_pCut(4);return}')
    a('const Le=J*J+1e-7;', '_pSeen(5);_pSeen(6,h.cells-h.live);const Le=J*J+1e-7;')
    a('Z?.confirmed(l,f,I,T,J)}),C&&','Z?.confirmed(l,f,I,T,J);_pCut(4)}),C&&')
  }
  run.seal=sha(source);return {...got,source}
 }
 if(detail&&url.endsWith('/m02-s43-carrier-CKq7wiNE.js')){
  let source=Buffer.from(got.source).toString()
  assert.equal(sha(source),'a2dce6b54bae7a8a982d1215b7cfeb84db1e4bdac48ffd539428c7614f2b7257')
  source=patch(source,'a.push({body:K,active:c,...L})','_pMember(K,"s43/"+e.id),a.push({body:K,active:c,...L})')
  run.steel=sha(source);return {...got,source}
 }
 if(url===solver){
  let source=Buffer.from(got.source).toString()
  assert.equal(sha(source),'1c1043e4c4b1c4dc6d4754e49eaf0a702cf8cee82301abaeaf585499fd2595d3')
  const a=(key,to)=>source=patch(source,key,to)
  a('s(m[q],!1);E()}finally','s(m[q],!1);globalThis.__pp0();E();globalThis.__pp1(c.steps,m.length)}finally')
  a('if(!k)try{for(const i of d.rows)','_pStage("vehicles");if(!k)try{for(const i of d.rows)')
  a('if(!k&&E===O&&H.length===C.length','_pStage("coverage");if(!k&&E===O&&H.length===C.length')
  a('f.plans++;const l=Q.planFrame','f.plans++;_pStage("validate");const l=Q.planFrame')
  a('const n=new Set(c),S=[!1,!1];for(const a of k){','_pStage("lookup");const n=new Set(c),S=[!1,!1];for(const a of k){')
  a('return f.halos=l.halos,f.selected=l.handles.length,','_pStage("outside");return f.halos=l.halos,f.selected=l.handles.length,')
  if(detail){
    a('g||(A?u++:T++);const F=N.get(W)','_pTag(l,g,A,Qe.has(l));g||(A?u++:T++);const F=N.get(W)')
    a('P.add(a.id);const b=a.role===','_pActor(a);P.add(a.id);const b=a.role===')
    a('p.push([d,v,c].join(","));return p}', 'p.push([d,v,c].join(","));_pCount(0,p.length);return p}')
    a('const C=T??Ie(y,z);if(!C)return!1;for(const f of C)for(const P of R.get(f)??[]){','const C=T??Ie(y,z);if(!C)return!1;_pCount(1,C.length);for(const f of C)for(const P of R.get(f)??[]){_pCount(2,1);')
    a('if(c?.()!==r||R.length!==v.length||R.some(z))','_pCount(3,R.length);if(c?.()!==r||R.length!==v.length||R.some(z))')
    a('const n=[T,C,f,P,k,H];if(fe(n))','_pCount(4,1);const n=[T,C,f,P,k,H];if(fe(n))')
  }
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
}
try{await launch();process.exit(0)}
catch(e){console.error(String(e.stack||e).slice(0,1400));process.exit(1)}
