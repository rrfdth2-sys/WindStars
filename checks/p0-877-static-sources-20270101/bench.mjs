// Verified delivery, stock asset loads, Rapier and original main loop. Only WebGL output uses CPU lists.
import {readFileSync as read,writeFileSync as write,readdirSync,lstatSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createRequire,registerHooks} from 'node:module'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const sha=x=>createHash('sha256').update(x).digest('hex')
import {loadavg} from 'node:os'
const [root,three,helper,out]=process.argv.slice(2,6).map(x=>resolve(x))
const mode="offline-877-fixtures",J=JSON.stringify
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
Object.assign(globalThis,{innerWidth:844,innerHeight:390,devicePixelRatio:1,matchMedia:q=>({media:q,matches:q==="(pointer:coarse)",addEventListener(){}})})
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
// Offline command accounting, not a claim of actual extension availability or GPU time.
import { prepareFixtures } from './cave-local.mjs'
const entries=[]
globalThis.__fixture877=(role,object)=>{entries.push({role,object});return object}
const take=new Set(['surface','pre-W','surface-run','map-edge','cave-land','cave-run','cave-stop'])
const tests=new Set(['surface','cave-land'])
let trial=null,audit=null,pairing=false,stage,loaded=false,passes={},temps=0
const keyMap=new WeakMap()
const key=o=>o?(keyMap.has(o)?keyMap.get(o):(keyMap.set(o,++temps),temps)):0
const files={'objects/BatchedMesh.js':'b4d1675b3f56258d7d52715b82d42ec856a2380960ad79d9827203358183651b',
 'renderers/webgl/WebGLBufferRenderer.js':'e0f4a6f1edc8f72b901a2fe179548946eb11de54c6cef58a0aba59a32376fbd8',
 'renderers/webgl/WebGLIndexedBufferRenderer.js':'35667f433fdeb02106ad4474489e59819ab14dff91f43eeabc42e7ed52a89776'}
for(const [k,h]of Object.entries(files))assert.equal(sha(read(join(three,'src',k))),h)
const loadT=s=>import(pathToFileURL(resolve(three,'src',s)).href)
const T=await loadT('Three.Core.js')
const {WebGLIndexedBufferRenderer}=await loadT('renderers/webgl/WebGLIndexedBufferRenderer.js')
const {WebGLBufferRenderer}=await loadT('renderers/webgl/WebGLBufferRenderer.js')
const sink={multiDrawElementsWEBGL(){},multiDrawArraysWEBGL(){}}
const acks=[],bench=[],receipt={},denied=[]
const reset=()=>({rows:{},changes:[],outer:0})
const add=(pass,triangles)=>{
 const p=passes[pass]??=[0,0];p[0]++;p[1]+=triangles
}
function event(pass,c,g,m,o,group,from,count,n,t){
 if(!audit)return
 const row=audit.rows[pass]??={other:[],members:[],transparent:[],sequence:[],calls:0,triangles:0}
 const active=trial.seen.has(o)
 const code=[o.id,key(c),key(g),key(o.material),key(m),m.side,m.transparent,o.layers.mask,o.castShadow,o.receiveShadow,
   o.renderOrder,group?.materialIndex??-1,from,count,n,t, ...o.matrixWorld.elements]
 row.sequence.push(o.id)
 if(active)row.members.push(code)
 else row.other.push(code)
 if(m.transparent)row.transparent.push(code)
 row.triangles+=t
}
const pins=await setup(three,{begin(){},end(){},draw(pass,c,g,m,o,group,from,count,n,t){
 if(!pairing)add(pass,t)
 if(audit){event(pass,c,g,m,o,group,from,count,n,t);audit.rows[pass].calls++}
}})
function equivalent(g,b){
 const same=(a,b)=>a.count===b.count&&a.itemSize===b.itemSize&&a.normalized===b.normalized&&a.array.length===b.array.length&&a.array.every((n,i)=>Object.is(n,b.array[i]))
 if(!!g.index!==!!b.index||g.index&&!same(g.index,b.index))return false
 return Object.keys(g.attributes).length===Object.keys(b.attributes).length&&Object.entries(g.attributes).every(([k,a])=>same(a,b.attributes[k]))
}
const elapsed=(at,start)=>{const w=performance.now()-at,c=process.threadCpuUsage(start);return [r(w),(c.user+c.system)/1000]}
function compile(){
 assert.equal(entries.length,84)
 const before=process.memoryUsage(),cpu=process.threadCpuUsage(),wall=performance.now()
 trial=prepareFixtures(T,entries,true)
 const timing=elapsed(wall,cpu),after=process.memoryUsage()
 assert(trial)
 const block=(reason,cases,support=true)=>{assert.equal(prepareFixtures(T,cases,support),null);denied.push(reason)}
 block('extension-absent',entries,false)
 block('incomplete',entries.slice(1))
 block('duplicate',[entries[1],...entries.slice(1)])
 block('unknown-emitter',[{...entries[0],role:'other'},...entries.slice(1)])
 const q=entries[0].object
 // Negative checks use shadow copies, leaving the live objects alone.
 for(const [name,parts]of [['hidden',{visible:false}],['changed-cast',{castShadow:false}],['moving',{userData:{dynamic:true}}],['different-layer',{layers:{mask:2}}],['transparent',{material:{...q.material,isMeshBasicMaterial:true,transparent:true}}],['lost-parent',{parent:null}]]){
  const object=Object.assign(Object.create(q),parts)
  block(name,[...entries.slice(1),{role:entries[0].role,object}])
 }
 let verified=0,sourceGeometryBytes=0,modelSlots=0
 const used=new Set()
 for(const b of trial.prepared){
  const l=trial.slots.get(b)
  for(const [i,o]of l.entries()){
   assert.strictEqual(o.material,b.material);assert.equal(o.parent,b.parent)
   assert(o.castShadow===b.castShadow&&o.receiveShadow===b.receiveShadow&&o.layers.mask===b.layers.mask&&o.renderOrder===b.renderOrder)
   const g=o.geometry
   assert(equivalent(g,b.geometry))
   if(!used.has(g)){
    used.add(g)
    sourceGeometryBytes+=Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,0)+(g.index?.array.byteLength??0)
   }
   const m=b.getMatrixAt(i,new T.Matrix4())
   assert.deepEqual(m.elements,o.matrix.elements.map(Math.fround));modelSlots+=16
   verified++
  }
 }
 assert.equal(verified,84)
 Object.assign(receipt,{timing,before,after,stats:trial.stats,verified,modelSlots,sourceGeometryBytes,sourceGeometries:used.size,denied})
}
const report=(a,b,c,screen)=>{
 const phases={}
 assert.equal(J(a.rows),J(c.rows))
 assert.deepEqual(Object.keys(a.rows).sort(),Object.keys(b.rows).sort())
 for(const [p,ref]of Object.entries(a.rows)){
  const alt=b.rows[p]
  const expected=ref.members.slice().sort((x,y)=>x[0]-y[0]),got=alt.members.slice().sort((x,y)=>x[0]-y[0])
  const hash=q=>sha(J(q))
  const summary={a:ref.calls,b:alt.calls,tri:[ref.triangles,alt.triangles],members:expected.length,matches:got.length,expanded:[hash(expected),hash(got)],
   other:[hash(ref.other),hash(alt.other)],transparent:[hash(ref.transparent),hash(alt.transparent)],transparentCount:ref.transparent.length,
   targetOrder:hash(ref.members)===hash(alt.members),wholeOrder:hash(ref.sequence)===hash(alt.sequence),
   ids:expected.map(e=>e[0]),newIds:got.map(e=>e[0]),touched:alt.members.reduce((n,x)=>n+x[15],0)}
  phases[p]=summary
 }
 const result={stage,screen,phases,boundChecks:b.outer,remap:b.changes}
 acks.push(result)
 for(const s of Object.values(phases)){
  assert.equal(s.expanded[0],s.expanded[1],'member coverage/transform')
  assert.equal(s.other[0],s.other[1],'unrelated order')
  assert.equal(s.transparent[0],s.transparent[1],'transparent order')
  assert.equal(s.tri[0],s.tri[1],'triangle count')
 }
}
const Core=globalThis.CPUOnly
globalThis.CPUOnly=class extends Core{
 constructor(...args){
  super(...args)
  const ext={get:name=>name==='WEBGL_multi_draw'?sink:null}
  this.arr=new WebGLBufferRenderer({},ext,this.info)
  this.idx=new WebGLIndexedBufferRenderer({},ext,this.info)
  this.arr.setMode(4);this.idx.setMode(4)
 }
 renderBufferDirect(c,sc,g,m,o,group){
  if(!o.isBatchedMesh)return super.renderBufferDirect(c,sc,g,m,o,group)
  const k=o._multiDrawCount
  if(g.index)this.idx.setIndex({type:g.index.array.BYTES_PER_ELEMENT===2?5123:5125,bytesPerElement:g.index.array.BYTES_PER_ELEMENT})
  ;(g.index?this.idx:this.arr).renderMultiDraw(o._multiDrawStarts,o._multiDrawCounts,k)
  if(!audit)return
  audit.outer++
  const members=trial.slots.get(o)
  for(let j=0;j<k;j++){
   const x=members[o._indirectTexture.image.data[j]],n=o._multiDrawCounts[j]
   assert.equal(o._multiDrawStarts[j],0)
   assert.equal(n,x.geometry.index?.count??x.geometry.attributes.position.count)
   event(this.layer,c,x.geometry,m,x,null,0,n,1,n/3)
  }
  if(k)audit.rows[this.layer].calls++
 }
 render(s,c){
  if(!take.has(stage)||c.isOrthographicCamera)return super.render(s,c)
  if(!trial)compile()
  const screen=this.getRenderTarget()?'mirror':'main'
  const state={...this.info.render},needs=this.shadowMap.needsUpdate
  const begin=(on,validate)=>{
   trial.switchForQA(on)
   Object.assign(this.info.render,state)
   this.shadowMap.needsUpdate=needs
   audit=validate?reset():null
  }
  const check=on=>{
   begin(on,true)
   const versions=trial.prepared.map(o=>o._indirectTexture.version)
   super.render(s,c)
   if(on)trial.prepared.forEach((o,i)=>{
    const d=o._indirectTexture.version-versions[i]
    if(d)audit.changes.push([i,d,o._indirectTexture.image.data.byteLength])
   })
   for(const k of ['calls','triangles']){
    assert.equal(this.info.render[k]-state[k],Object.values(audit.rows).reduce((v,p)=>v+p[k],0))
   }
   return audit
  }
  pairing=true
  try{
   report(check(false),check(true),check(false),screen)
   if(tests.has(stage)){
    // Same immutable pose, no extra simulation, no asset decode. Compare traversal,
    // dispatch and list building. WEBGL_multi_draw is a counting sink here.
    for(const on of [false,true]){begin(on,false);super.render(s,c)}
    const order='ABBA'+'BAAB'+'ABBA'+'BAAB'+'ABBA'+'BAAB'
    for(const [i,mode]of [...order].entries()){
     begin(mode==='B',false)
     const start=process.threadCpuUsage(),at=performance.now()
     super.render(s,c)
     const t=elapsed(at,start),mem=process.memoryUsage()
     bench.push([stage,screen,i,mode,...t,this.info.render.calls-state.calls,this.info.render.triangles-state.triangles,
       mem.heapUsed,mem.arrayBuffers,mem.rss])
    }
   }
  }finally{
   pairing=false;audit=null;trial.switchForQA(false)
   Object.assign(this.info.render,state);this.shadowMap.needsUpdate=needs
  }
  return super.render(s,c)
 }
}
const patch=(s,a,b)=>{assert(s.split(a).length===2,a);return s.replace(a,()=>b)}
let observed=patch(raw,'cw().catch(z6);','globalThis.__boot=cw();')
observed=patch(observed,'function z6(n){','function z6(n){globalThis.failBoot=n;')
observed=patch(observed,'const s=zl("world"),a=new Xa(','const s=zl("world"),a=new globalThis.CPUOnly(')
observed=patch(observed,'function z5(O){try{Sa(O)}','globalThis.__snap=()=>({canvas:s,game:P,phys:x,world:A,scene:d,Rap:ln,actor:T,rail:E,quality:h,last:Zt,resolution:c,step:a1,landAt:Vf,block:Of});function z5(O){try{Sa(O)}')
for(const [role,expr]of [['lamp','rl(u,il?w:M,Q-sl*.36,Z+2.18,-X,.11,.12,.56,8)'],['ring','ul(u,new g1(.45,.04,5,32),M,Z*2.5,-28,-168+X*1.26)'],['crest','ul(u,F,M,ll+Math.sin(al)*.57,Z+1.15,il+Math.cos(al)*.57)']])observed=patch(observed,expr,'__fixture877("'+role+'",'+expr+')')
run.hooked=sha(observed)
const hook=registerHooks({load(url,ctx,next){
 const got=next(url,ctx)
 if(url!==entry.href)return got
 assert.equal(sha(Buffer.from(got.source)),original)
 assert(!loaded);loaded=true
 return {...got,source:observed}
}})
function raf(at){
 env.raf(at)
 if(globalThis.failBoot)throw globalThis.failBoot
}
function capture(stage){
 const st=__snap(),{canvas,phys,rail,game,world}=st,a=canvas.c03ReadOnly,s=canvas.__p0SealedRead(),g=canvas.__p0Guard53(),sol=canvas.__p0SolverRead(),yard=JSON.parse(canvas.dataset.m02UnifiedYard||'null')
 assert(st.quality===2&&st.resolution===1&&canvas.width===844&&canvas.height===390)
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
async function frame(k){stage=k;raf(ts+=100);await clock();return capture(k)}
async function walk(name){
 const at=frames.at(-1).p
 actions.push(['down','KeyW',frames.at(-1).steps])
 globalThis.onkeydown(new KeyboardEvent('keydown',{code:'KeyW'}))
 try{await frame(name+'-start');await frame(name+'-run')}
 finally{globalThis.onkeyup(new KeyboardEvent('keyup',{code:'KeyW'}));actions.push(['up','KeyW',frames.at(-1).steps])}
 await frame(name+'-brake')
 await frame(name+'-stand')
 const stop=await frame(name+'-stop')
 assert.equal(stop.anim,'idle');assert(stop.grounded&&at[2]-stop.p[2]>.6)
}
async function launch(){
 const start=performance.now(),base=process.threadCpuUsage()
 await clock()
 await import(entry.href);await globalThis.__boot;await clock()
 stage='birth'
 ts=__snap().last+100;raf(ts)
 for(let i=0;i<500&&document.body.dataset.ready!=='1';i++){await clock();if(globalThis.failBoot)throw globalThis.failBoot}
 assert.equal(document.body.dataset.ready,'1')
 hook.deregister()
 const t=process.threadCpuUsage(base)
 run.boot=[r(performance.now()-start),(t.user+t.system)/1000]
 const birth=capture('birth')
 assert(Math.hypot(birth.p[0],birth.p[2]-115)<.1&&birth.layer==='L0'&&birth.steps===6)
 click('settings');assert.equal(el('quality').selectedIndex,2)
 if(el('adaptive').checked)el('adaptive').click()
 assert(!el('adaptive').checked);click('close')
 ts=__snap().last
 for(let i=2;i<=7;i++)await frame('boot-'+i)
 await frame('surface')
 await frame('pre-W')
 await walk('surface')
 const last=await frame('map-edge');assert(last.steps===90)
 click('map');await clock()
 const dialog=document.querySelector('dialog')
 assert(dialog.open&&el('title').textContent.startsWith('自由传送'))
 const tab=el('layerNav').children.find(t=>t.dataset.layer==='L-1')
 assert(tab?.isConnected&&!tab.disabled);actions.push(['layer','L-1']);tab.click()
 click('windstars.base.strata.crystal')
 assert(!dialog.open)
 ts=__snap().last
 const arrival=await frame('cave-land')
 assert(arrival.steps===97&&arrival.layer==='L-1')
 await walk('cave')
 assert(!env.errors.length&&!globalThis.failBoot)
 assert.equal(checks,1);run.webAfter=verifyFileSet()
 run.peakKiB=process.resourceUsage().maxRSS;run.memory=process.memoryUsage()
 Object.assign(run,{pins,files,acks,receipt,bench,viewport:[844,390,1],quality:2,adaptive:!!el('adaptive').checked})
 write(join(out,'raw.json'),J(run)+'\n',{flag:'wx'})
 console.log('end',frames.length,frames.at(-1).steps,acks.length,run.peakKiB)
}
try{await launch();process.exit(0)}
catch(e){write(join(out,"partial.json"),J({acks,receipt,bench,entries:entries.length})+"\n",{flag:"wx"});console.error(String(e.stack||e).slice(0,1400));process.exit(1)}
