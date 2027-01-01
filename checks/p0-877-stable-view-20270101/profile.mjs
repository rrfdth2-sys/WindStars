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
assert(['A1','B','A2'].includes(mode))
const pin=B?{observed:'2b0021b92bda3ea1715c5f59b357050f4ebd6e3292d54046741d68c6daffaaae',main:'84b0f5e1124c0d7a027c01ce8a58eeb8399a8a0390d049524d31d1b38e43d4a3',dom:'8b115854ee34282e9bc612eabb367330a741387d04e547d08ad6fa30e416046f'}:{observed:'b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1',main:'201178811fd5b4b79c0adefdb4a59d0d1a6900693efd51867e9442381c4f7a5c',dom:'8b115854ee34282e9bc612eabb367330a741387d04e547d08ad6fa30e416046f'}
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
const solver=pathToFileURL(join(web,B?'assets/p0-owner53-C2cQq7eW.js':'assets/p0-owner53-DwjTtmW_.js')).href
const members=[],steps=[],solves=[],callbacks=[]
let stage,phase,loaded=false
const begin=()=>[process.threadCpuUsage(),performance.now()]
const delta=([t,w])=>{const ms=performance.now()-w,c=process.threadCpuUsage(t);return [r(ms),(c.user+c.system)/1000]}
const stepName=(k,v)=>{stage=k;phase=v}
let sim,phys

const scopes=[],measure=[],gc=[],filters={},names={},details={}
let section=null,depth=0
const obs=new PerformanceObserver(list=>{for(const e of list.getEntries())gc.push([r(e.startTime),r(e.duration),e.detail.kind,e.detail.flags])})
obs.observe({entryTypes:['gc']})
// Microseconds. Subtract exact child spans in the same clock domain.
function mark(){const t=process.threadCpuUsage();return [Math.round(performance.now()*1000),t.user+t.system]}
globalThis._vIn=k=>{
 if(!section)return
 const [w,c]=mark()
 scopes.push([k,w,c,0,0])
}
globalThis._vOut=k=>{
 if(!section)return
 const [end,now]=mark(),[name,start,cpu,x,y]=scopes.pop()
 assert.equal(k,name)
 const d=end-start,p=now-cpu,a=section.s[k]??=[0,0,0];a[0]++;a[1]+=d-x;a[2]+=p-y
 if(scopes.length){scopes.at(-1)[3]+=d;scopes.at(-1)[4]+=p}
 else{section.wall=d;section.cpu=p;section.end=end;section.begin=start}
}
const layers=['rail','hero','sweep','mask','solve','restore','sealOn','qbvh','sealOff','other']
globalThis.__sim0=()=>{sim=begin();section={stage,n:solves.length+1,s:{}};_vIn('other')}
globalThis.__sim1=()=>{_vOut('other');assert(!scopes.length)
 const st=__snap(),g=st.game,idx=st.canvas.__p0LocalRead(),stats=st.canvas.__p0SolverRead()
 section.v=[r(g.v.x),r(g.v.y),r(g.v.z)];section.anim=g.anim;section.age=idx.age;section.edits=stats.invalidated
 section.held=stats.held;section.total=st.canvas.__p0SealedRead().fullIndexes
 measure.push(section);section=null;steps.push([stage,...delta(sim)])
}
globalThis._vFilters=(w)=>{
 const o=w.colliders,prev=o.castClosure
 o.castClosure=function(f){
    if(section){
      const cat=scopes.at(-1)[0],s=f?Function.prototype.toString.call(f):'none'
      if(!names[s]){const id=String(Object.keys(names).length+1);names[s]=id;details[id]=s}
      const tag=cat+':'+names[s];filters[tag]=(filters[tag]??0)+1
    }
    return prev.call(this,f)
 }
}

globalThis.__pp0=()=>{phys=begin()}
globalThis.__pp1=(n,k)=>solves.push([n,stage,k,...delta(phys)])
globalThis.__observe53=c=>members.push(c)
const patch=(s,a,b)=>{assert(s.split(a).length===2,a);return s.replace(a,()=>b)}
let observed=patch(raw,'cw().catch(z6);','globalThis.__boot=cw();')
observed=patch(observed,'function z6(n){','function z6(n){globalThis.failBoot=n;')
observed=patch(observed,'const s=zl("world"),a=new Xa(','const s=zl("world"),a=new globalThis.CPUOnly(')
observed=patch(observed,'function z5(O){try{Sa(O)}','globalThis.__snap=()=>({canvas:s,game:P,phys:x,world:A,scene:d,Rap:ln,actor:T,rail:E,quality:h,last:Zt,resolution:c,step:a1,landAt:Vf,block:Of});function z5(O){try{Sa(O)}')
observed=patch(observed,'b.fixed(),Ma(a1),t0-=a1','b.fixed(),globalThis.__sim0(),Ma(a1),globalThis.__sim1(),t0-=a1')
observed=patch(observed,'const $l=E?.tick(O);','_vIn("rail");const $l=E?.tick(O);_vOut("rail");')
observed=patch(observed,'if($l||P.tick(U8','_vIn("hero");if($l||P.tick(U8')
observed=patch(observed,'Ql?.kind==="drive"?Ql:void 0),$l||A0','Ql?.kind==="drive"?Ql:void 0),_vOut("hero"),$l||A0')
run.hooked=sha(observed)
const hook=registerHooks({load(url,ctx,next){
 const got=next(url,ctx)
 if(url.endsWith('/sealed-cells-CjwnWCoz.js')){
  let source=Buffer.from(got.source).toString()
  assert.equal(sha(source),'41b1bb13a43a2638de90697d67df88d31154611afbbab0fb2a866838a50d5d88')
  source=patch(source,'try{pe();const l=u.apply(this,e);','try{_vIn("sweep");pe();_vOut("sweep");const l=u.apply(this,e);')
  source=patch(source,'try{R(!0);const i=v.apply(this,e);return d.fullIndexes++,V=!0,i}finally{R(!1)}','try{_vIn("sealOn");R(!0);_vOut("sealOn");_vIn("qbvh");const i=v.apply(this,e);_vOut("qbvh");return d.fullIndexes++,V=!0,i}finally{_vIn("sealOff");R(!1);_vOut("sealOff")}')
  run.seal=sha(source);return {...got,source}
 }
 if(url===solver){
  const s=Buffer.from(got.source).toString()
  assert.equal(sha(s),B?'5e90d38be2a6497c718a1ebfef84edbb1ffaac9690b4867a1c0e61036b907599':'1c1043e4c4b1c4dc6d4754e49eaf0a702cf8cee82301abaeaf585499fd2595d3')
  let source
  if(B){
   source=patch(s,'e.forEachCollider(c=>{if(n.has(c.handle))return;','e.forEachCollider(c=>{globalThis.__observe53(c);if(n.has(c.handle))return;')
   source=patch(source,'w=!0}t(),u.closed++','w=!0}globalThis.__pp0(),t(),globalThis.__pp1(u.steps,M.length),u.closed++')
  }else{
  source=patch(s,'e.forEachCollider(x=>{if(t.has(x.handle))return;','e.forEachCollider(x=>{globalThis.__observe53(x);if(t.has(x.handle))return;')
  source=patch(source,'s(m[q],!1);E()}finally','s(m[q],!1);globalThis.__pp0();E();globalThis.__pp1(c.steps,m.length)}finally')
  }
  source=patch(source,'function H(){if(w){for(let c=M.length','function H(){if(w){_vIn("restore");for(let c=M.length')
  source=patch(source,'Q.clear(),u.restored++}}function v','Q.clear(),u.restored++,_vOut("restore")}}function v')
  source=patch(source,'let h=0;try{if(w){for(const S of q)','let h=0;try{_vIn("mask");if(w){for(const S of q)')
  source=patch(source,'globalThis.__pp0(),t(),globalThis.__pp1','_vOut("mask"),_vIn("solve"),globalThis.__pp0(),t(),globalThis.__pp1')
  source=patch(source,'M.length),u.closed++','M.length),_vOut("solve"),u.closed++')
  run.owner=sha(source)
  return {...got,source}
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
 assert(s.buffers.length===2&&s.buffers.every(Boolean)&&!s.fallback&&!sol.bypass&&(B?sol.closed===s.steps&&sol.armed&&!sol.failed&&sol.off-sol.on===sol.held:sol.restored===s.steps)&&sol.steps===s.steps,JSON.stringify(sol))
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
 hook.deregister();_vFilters(__snap().phys.world);run.startup=delta(origin)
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
 const report={pin,plan,seal:run.seal,owner:run.owner,hooked:run.hooked,layers,gc,filters,
   filterIds:Object.fromEntries(Object.entries(details).map(([k,v])=>[k,v==='none'?'none':sha(v)])),measure}
 for(const row of measure){const ar=Object.values(row.s);assert.equal(row.cpu,ar.reduce((s,k)=>s+k[2],0));assert.equal(row.wall,ar.reduce((s,k)=>s+k[1],0))}
 write(join(out,'scopes.json'),J(report)+'\n',{flag:'wx'})
 write(join(out,'private.json'),J(details)+'\n',{flag:'wx'})
 console.log('elapsed',measure.length,gc.length,filters)
}
try{await launch();process.exit(0)}
catch(e){console.error(String(e.stack||e).slice(0,1250));process.exit(1)}
