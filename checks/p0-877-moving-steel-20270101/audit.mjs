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
const mode=process.argv[7],J=JSON.stringify
assert(['A','B'].includes(mode))
const pin=JSON.parse(read(join(root,'pins.json')))[mode]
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
let passes={},stage,loaded=false
const pins=await setup(three,{begin(){},end(){},draw(pass,c,g,m,o,group,from,count,instances,triangles){
 const k=passes[pass]??=[0,0];k[0]++;k[1]+=triangles
}})
const arms=[],samples=[],inspection={}
globalThis.__steelMount=(cfg,arm)=>{arms.push({cfg,arm});return arm}
const role=row=>({.024:'foot',.062:'web',.032:'head'})[row.mesh.scale.y]
const p95=list=>list.slice().sort((a,b)=>a-b)[Math.ceil(.95*list.length)-1]
const V=(await import(pathToFileURL(join(three,'src/Three.Core.js')))).Vector3
const uniq=a=>Array.from(new Set(a))
function identity(o){
 const {cfg,arm}=o,rows=arm.rows,bs=uniq(rows.map(x=>x.body))
 const by=new Set(rows.map(q=>q.c))
 assert.equal(by.size,rows.length)
 assert(arm.pin.isValid()&&!by.has(arm.pin)&&!bs.includes(arm.pin.parent()))
 return {id:cfg.id,vehicle:cfg.vehicleId,prefix:cfg.prefix,n:cfg.segments??32,d:cfg.startM,both:!!cfg.bothArms,
  registered:rows.length,bodies:bs.length,perBody:uniq(bs.map(b=>b.numColliders())),types:uniq(bs.map(b=>b.bodyType())),
  stage:arm.stage,cast:uniq(rows.map(x=>x.mesh.castShadow)),groups:uniq(rows.map(x=>x.c.collisionGroups())),filters:uniq(rows.map(x=>x.c.solverGroups())),
  channels:uniq(rows.map(x=>x.c.activeCollisionTypes())),sensors:rows.filter(z=>z.c.isSensor()).length,pinSeparate:true}
}
globalThis.__preSteel=()=>{
 if(arms.length!==4)return
 const side=[]
 for(const {cfg,arm}of arms){
  const rows=arm.rows,bs=uniq(rows.map(x=>x.body))
  const speeds=[],next=[],spins=[]
  for(const b of bs){
   assert(b.isValid()&&b.isKinematic()&&b.isEnabled())
   const v=b.linvel(),u=b.angvel(),p=b.translation(),q=b.nextTranslation()
   speeds.push(Math.hypot(v.x,v.y,v.z))
   spins.push(Math.hypot(u.x,u.y,u.z))
   next.push(Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z))
  }
  const enabled=rows.filter(x=>x.c.isEnabled()).length
  assert(arm.pin.isEnabled()&&!arm.pin.isSensor()&&arm.pin.parent().isEnabled())
  assert(rows.every(x=>x.c.isValid()&&x.c.parent()===x.body&&!x.c.isSensor()&&x.c.shapeType()===1))
  side.push([bs.length,enabled,speeds.filter(x=>x>0).length,p95(speeds),Math.max(...speeds),Math.max(...spins),Math.max(...next),arm.stage])
 }
 samples.push(side)
}
function inspect(){
 const {Rap:R,canvas}=__snap()
 assert.equal(arms.length,4)
 const w=arms[0].cfg.world
 const guard=canvas.__p0Guard53(),kinds={player:0,dynamic:0,kinematic:0,fixed:0}
 w.forEachRigidBody(b=>{kinds[b===__snap().phys.body?'player':b.isKinematic()?'kinematic':b.isDynamic()?'dynamic':'fixed']++})
 const groups=arms.map(identity)
 let id=0
 for(const {arm,cfg}of arms){
  const g=groups[id++]
  g.sections={}
  for(const row of arm.rows){
   const c=row.c,p=c.translation(),r=c.rotation(),h=c.halfExtents(),label=role(row)
   assert(label&&c.isEnabled()&&c.parent().isEnabled()&&w.colliders.get(c.handle)===c)
   const d=label==='head'?new V(0,1,0):new V(0,0,1)
   d.applyQuaternion(r).normalize()
   const a=new V().copy(p).addScaledVector(d,.11),dir=d.clone().negate()
   const ray=new R.Ray(a,dir),first=w.castRay(ray,.13,true)
   const own=w.castRay(ray,.13,true,undefined,undefined,undefined,undefined,k=>k===c)
   const target=.11-(label==='head'?h.y:h.z)
   const z=g.sections[label]??={n:0,direct:0,own:0,masked:0,hitError:0,height:2*h.y,width:2*h.z}
   z.n++
   if(first?.collider===c)z.direct++
   else if(first)z.masked++
   if(own?.collider===c){z.own++;z.hitError=Math.max(z.hitError,Math.abs(own.timeOfImpact-target))}
  }
  const d=arm.observe()
  g.feedback={moving:d.moving,rail:d.railProved,locked:d.locked,seated:d.seated,occupied:d.occupied,tick:d.tick}
  if(g.n===32){
   const stations=[]
   const rows=arm.rows
   for(let j=0;j<=48;j++){
    let position=0,angle=0,spanDrift=0,commandMps=0
    for(let i=0;i<192;i++){
     const h=rows[96*Math.floor(i/96)+64+i%32],r=rows[i],z=r.active(j/48),v=h.active(j/48)
     const predicted=new V(0,({foot:.121,web:.154,head:.19})[role(r)]-.19,0).applyQuaternion(v.q).add(v.p)
     position=Math.max(position,predicted.distanceTo(z.p))
     angle=Math.max(angle,z.q.angleTo(v.q))
     spanDrift=Math.max(spanDrift,Math.abs(r.mesh.scale.x-h.mesh.scale.x))
     if(j)commandMps=Math.max(commandMps,v.p.distanceTo(h.active((j-1)/48).p)*60)
    }
    stations.push([j,position,angle,spanDrift,commandMps])
   }
   inspection.prediction=stations
  }
 }
 Object.assign(inspection,{kinds,groups,guard,samples,version:R.version(),dockStats:canvas.__p0DockSweepRead?.()})
}
const patch=(s,a,b)=>{assert(s.split(a).length===2,a);return s.replace(a,()=>b)}
let observed=patch(raw,'cw().catch(z6);','globalThis.__boot=cw();')
observed=patch(observed,'function z6(n){','function z6(n){globalThis.failBoot=n;')
observed=patch(observed,'const s=zl("world"),a=new Xa(','const s=zl("world"),a=new globalThis.CPUOnly(')
observed=patch(observed,'function z5(O){try{Sa(O)}','globalThis.__snap=()=>({canvas:s,game:P,phys:x,world:A,scene:d,Rap:ln,actor:T,rail:E,quality:h,last:Zt,resolution:c,step:a1,landAt:Vf,block:Of});function z5(O){try{Sa(O)}')
run.hooked=sha(observed)
const hook=registerHooks({load(url,ctx,next){
 const got=next(url,ctx)
 if(url.includes('/assets/m02-s43-carrier-')){
  let source=Buffer.from(got.source).toString()
  assert.equal(sha(source),pin.steel)
  const cfg=source.match(/function \w+\((\w+)\)\{const\{world:\w+\}=\1,\w+=\[\1\.old,\1\.branch\]/)[1]
  const finish=source.match(/return\{observe:\w+,nativeThrow:.*?get goal\(\)\{return \w+\}\}/)[0]
  source=patch(source,finish,'return globalThis.__steelMount('+cfg+','+finish.slice(6)+')')
  run.steelObserver=sha(source);return {...got,source}
 }
 if(url.includes('/assets/p0-owner53-')){
  let source=Buffer.from(got.source).toString()
  assert.equal(sha(source),pin.owner)
  const cut=source.match(/\w+\(\w+\[\w+\],!1\);\w+\(\)\}finally/)[0]
  source=patch(source,cut,cut.replace(';',';globalThis.__preSteel();'))
  run.ownerObserver=sha(source);return {...got,source}
 }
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
 inspect()
 assert(!env.errors.length&&checks===1)
 run.peakKiB=process.resourceUsage().maxRSS;run.memory=process.memoryUsage()
 run.webAfter=verifyFileSet()
 Object.assign(run,{pins,inspection})
 write(join(out,'audit-'+mode+'.json'),J(run)+'\n',{flag:'wx'})
 console.log('OK',frames.length,samples.length,inspection.kinds,inspection.groups.map(g=>[g.id,g.registered,g.bodies,g.feedback.tick]))
}
try{await launch();process.exit(0)}
catch(e){console.error(String(e.stack||e).slice(0,1400));process.exit(1)}
