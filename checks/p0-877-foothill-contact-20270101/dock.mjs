import {watch} from './probe.mjs'
import {right,bearing} from './lane.mjs'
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
assert.equal(mode,'B')
const pin=JSON.parse(read(join(root,'pins-dock.json')))[mode[0]]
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
// Synthetic isolated old save 1 or 2 m upstream from the component. The stock loader and all collision rules remain in force.
const slot='windstars.mirror-perf.127k.windstars.save.2'
const trial=process.argv[9]==='repair';assert(trial)
const inspection=[],registry=new Map()
const joinWalk=process.argv[8]==='join'
const hop=process.argv[8]==='hop'
const ground=hop||joinWalk||process.argv[8]==='ground'
const ordinary=ground||process.argv[8]==='straight'
const entryD=ordinary?-1:-2
const ref=ground?JSON.parse(read(join(root,'../live/straight.json'))):null
const spot=ground?ref.landingProbeAfter:right(entryD).toArray()
assert(spot.length===3)
const fixture=JSON.stringify({worldId:'windstars',saveSchemaVersion:2,unlocked:['windstars.base.site.meadow'],
 stars:[],quests:[],items:[],visits:[],enabled:[],
 position:{region:'windstars.base.network.creekwind',layer:'L0',xyz:spot,yaw:ground?1.105:ordinary?1.2:bearing(-2)},
 clock:{hour:9.1,elapsed:0,seed:73491,mode:0,wet:0,snow:0,flow:true},
 prefs:{quality:2,adaptive:false,volume:.42,fps:0,shake:true,blur:false,flash:false}})
assert.equal(localStorage.length,0);localStorage.setItem(slot,fixture)

const lanes=[],steps=[],keys=new Set(),contacts=[],heads=new WeakSet(),attempts=[],registered=[]
const group=hop?'hop':joinWalk?'join':ground?'ground':ordinary?'straight':'approach'
const reference=trial?JSON.parse(read(join(root,'../live',group+'.json'))):null
let jaw
globalThis.__jaw=(owner,live)=>{
 if(owner.prefix==='m02.s43.')jaw=live
 return live
}
globalThis.__head=(owner,c,label)=>{
 if(owner.prefix==='m02.s43.')registry.set(c,label)
}
let before,live
const vector=p=>[p.x,p.y,p.z]
const samples=[]
globalThis.__state=(state)=>{live=state?{...state}:null;if(samples.length<8)samples.push([steps.length+1,live])}
globalThis.__pre=(phys,p,v,d,dt)=>{
 const k=phys.controller,count=k.numComputedCollisions()
 if(count<2 || Math.hypot(d.x,d.y,d.z)>=k.offset())return
 const hits=[]
 for(let i=0;i<count;i++){
  const h=k.computedCollision(i)
  hits.push([registry.get(h.collider)??'other',h.toi,vector(h.normal1),vector(h.witness1)])
 }
 before={n:steps.length+1,from:vector(p),v:vector(v),dt,d:vector(d),grounded:k.computedGrounded(),hits}
 live=undefined
 watch(phys,p,v,d,dt,registry,jaw,inspection,steps.length+1)
}
globalThis.__post=(phys,req,res)=>{
 assert.equal(before.n,steps.length+1)
 const c=phys.capsule,P=c.translation(),Q=c.rotation(),k=phys.controller
 const end={x:P.x+res.x,y:P.y+res.y,z:P.z+res.z}
 const near=[]
 for(const [b,label] of registry){
   if(!b.isValid()||!b.isEnabled()||b.isSensor())continue
   const pos=b.translation()
   if(Math.hypot(end.x-pos.x,end.z-pos.z)>1.5)continue
   const t=b.contactShape(c.shape,end,Q,.05)
   if(t)near.push([label,t.distance,t.normal1.y,!!b.parent()])
 }
 attempts.push({...before,state:live,request:vector(req),out:vector(res),ground:k.computedGrounded(),contacts:k.numComputedCollisions(),near})
}
function sampleGeometry(){
 const {phys}=__snap(),w=phys.world,center=right(5)
 const box=c=>{
   if(!c?.isValid())return
   const rot=c.rotation(),body=c.parent()
   return {shape:c.shapeType(),half:c.shapeType()===1?vector(c.halfExtents()):null,pos:vector(c.translation()),rot:[...vector(rot),rot.w],kinematic:!!body?.isKinematic(),enabled:c.isEnabled(),sensor:c.isSensor(),groups:c.collisionGroups()}
 }
 const upright=[],stops={}
 w.forEachCollider(c=>{
   if(c.shapeType()!==1||!c.isEnabled()||c.isSensor()||c.parent())return
   const d=center.distanceTo(c.translation()),s=c.halfExtents()
   if(s.y>=.45&&Math.max(s.x,s.z)>=.5&&Math.min(s.x,s.z)<.3)upright.push([d,box(c)])
 })
 for(const [c,name]of registry)if(name.includes('stop'))stops[name]=box(c)
 return {driver:box(globalThis.__physical().body),actual:globalThis.__physical().cart,pin:box(jaw.pin),motion:box(jaw.rows.find(r=>registry.get(r.c)==='carrier.1.0.19.31').c),
  stops,buffers:globalThis.__getBuffers?.().map(box),upright:upright.sort((a,b)=>a[0]-b[0]).slice(0,2),reading:jaw.observe()}
}
globalThis.__onNames=(cfg,obj)=>{
 if(cfg.prefix==='m02.s43.')lanes.push(obj.names)
 return obj
}
globalThis.__contact=(h,y)=>{
 if(h)contacts.push([lanes[0]?.get(h.collider?.handle)??'other',h.normal1.y,h.witness1.y-y,h.normal1.x,h.normal1.z])
}
const marks=Array.from({length:1701},(_,i)=>right(-3+i*.01))
function near(p){
 let best=Infinity,at=0
 for(const [i,v] of marks.entries()){
   const xy=(p.x-v.x)**2+(p.z-v.z)**2
   if(xy<best){best=xy;at=i}
 }
 return [at*.01-3,Math.sqrt(best),p.y-marks[at].y]
}
globalThis.__step=()=>{
 const {game,phys,yaw}=__snap()
 steps.push([steps.length+1,stage,[...keys],game.p.toArray(),...near(game.p),phys.grounded,phys.wall,game.anim,yaw,game.v.toArray(),contacts.splice(0)])
}
const patch=(s,a,b)=>{assert(s.split(a).length===2,a);return s.replace(a,()=>b)}
let observed=patch(raw,'ww().catch(_6);','globalThis.__boot=ww();')
observed=patch(observed,'function _6(n){','function _6(n){globalThis.failBoot=n;')
observed=patch(observed,'const s=zl("world"),a=new nr(','const s=zl("world"),a=new globalThis.CPUOnly(')
observed=patch(observed,'function C5(O){try{Ea(O)}','globalThis.__snap=()=>({canvas:s,game:P,phys:x,world:A,scene:h,Rap:ln,actor:R,rail:j,quality:d,last:Qt,resolution:c,step:i1,landAt:Qf,block:Zf,yaw:Nl,camera:i});function C5(O){try{Ea(O)}')

observed=patch(observed,'b.fixed(),_a(i1),u0-=i1','b.fixed(),_a(i1),globalThis.__step(),u0-=i1')
observed=patch(observed,'let c=s.computedCollision(d);c&&Math.abs(c.normal1.y)','let c=s.computedCollision(d);globalThis.__contact(c,l.y);c&&Math.abs(c.normal1.y)')
observed=patch(observed,'let r=s.computedMovement();if(o&&!e&&!a','let r=s.computedMovement();globalThis.__pre(this,l,t,r,i1);if(o&&!e&&!a')
observed=patch(observed,'try{z=i.read()}catch{return}','try{z=i.read()}catch{return}globalThis.__state(z);')
observed=patch(observed,'d&&(s.computeColliderMovement(this.capsule,d),r=s.computedMovement())','d&&(s.computeColliderMovement(this.capsule,d),r=s.computedMovement(),globalThis.__post(this,d,r))')
observed=patch(observed,'const O=A.restore(t.data.position);if(O)','const O=A.restore(t.data.position);globalThis.__restored=O?.toArray();if(O)')
run.hooked=sha(observed)
const hook=registerHooks({load(url,ctx,next){
 const got=next(url,ctx)
 if(url.endsWith('/'+pin.dualFile)){
   let source=Buffer.from(got.source).toString()
   assert.equal(sha(source),pin.dual)
   source=patch(source,'let hi=0;e.pinnedWalking?.bindWalking(()=>{','let hi=0;if(e.pinnedWalking)globalThis.__physical=()=>({cart:V.view(),body:Y});e.pinnedWalking?.bindWalking(()=>{')
   run.dualHook=sha(source)
   return {...got,source}
 }
 if(url.endsWith('/'+pin.sealFile)){
   let source=Buffer.from(got.source).toString()
   assert.equal(sha(source),pin.seal)
   const st='buffers:E.map(e=>g(e).isEnabled()&&!g(e).isSensor())'
   assert.equal(source.split(st).length,3)
   source=source.replaceAll(st,'buffers:(globalThis.__getBuffers=()=>E.map(e=>g(e)),E.map(e=>g(e).isEnabled()&&!g(e).isSensor()))')
   run.sealHook=sha(source)
   return {...got,source}
 }
 if(url.endsWith('/'+pin.steelFile)){
  let source=Buffer.from(got.source).toString()
  assert.equal(sha(source),pin.steel)
  source=patch(source,'return{at:f,put:L,beam:U,names:j,carriers:le}','return globalThis.__onNames(e,{at:f,put:L,beam:U,names:j,carriers:le})')
  {
   const block=source.match(/return\{observe:\w+,nativeThrow:.*?get goal\(\)\{return \w+\}\}/)[0]
   source=patch(source,block,'return globalThis.__jaw(e,'+block.slice(6).replace('observe:he,','get qaBody(){return I?.body},observe:he,')+')')
   source=patch(source,'return j.set(n.handle,e.prefix+d),','return globalThis.__head(e,n,d),j.set(n.handle,e.prefix+d),')
  }
  run.seen=sha(source);return {...got,source}
 }
 if(url!==entry.href)return got
 assert.equal(sha(Buffer.from(got.source)),original);assert(!loaded);loaded=true
 return {...got,source:observed}
}})
function raf(at){
 env.raf(at);if(globalThis.failBoot)throw globalThis.failBoot
}
function capture(stage){
 const {game,world,phys,canvas,rail,quality,resolution}=__snap()
 const a=canvas.c03ReadOnly,c=canvas.__p0SealedRead(),g=canvas.__p0Guard53(),sol=canvas.__p0SolverRead()
 const y=JSON.parse(canvas.dataset.m02UnifiedYard)
 assert(y&&!y.routeGrant&&y.receiver.closed&&y.receiver.bufferEnabled&&y.receiver.bufferSolid&&!y.receiver.authority&&!y.receiver.donorMounted)
 assert(a.bodies===627&&g.vehicles===5&&g.lifts===2&&g.kinematic===608&&a.bones===65&&a.clips.length===28)
 assert(!g.fallbacks&&c.buffers.length===2&&c.buffers.every(Boolean)&&!c.fallback&&!sol.bypass&&sol.steps===sol.restored&&sol.steps===c.steps)
 assert(phys.capsule.isEnabled()&&!rail.mounted()&&!rail.busy()&&game.health===100)
 assert(quality===2&&resolution===1&&a.renderer.calls===Object.values(passes).reduce((s,r)=>s+r[0],0))
 frames.push([stage,steps.length,c.steps,g.vehicles,g.lifts,c.buffers,world.layer(game.p),game.health,a.bodies,a.colliders,a.renderer.calls,a.renderer.triangles,passes,sol.restored,!!y.routeGrant,!!y.receiver.authority])
 passes={}
}
function key(code,v){
 const kind=v?'keydown':'keyup'
 v?keys.add(code):keys.delete(code);actions.push([steps.length,kind,code])
 globalThis['on'+kind](new KeyboardEvent(kind,{code}))
}
function aim(rad){
 const {yaw,canvas}=__snap(),dx=Math.max(-135,Math.min(135,Math.atan2(Math.sin(rad-yaw),Math.cos(rad-yaw))/.005))
 const ev=(kind,x)=>canvas['onpointer'+kind]({type:'pointer'+kind,clientX:x,clientY:180,button:0,pointerId:22,pointerType:'touch',timeStamp:ts})
 actions.push([steps.length,'drag',dx])
 ev('down',518);try{ev('move',518+dx)}finally{ev('up',518+dx)}
}
async function frame(k,ms){
 stage=k;raf(ts+=ms);await clock();capture(k)
}
async function launch(){
 await clock();await import(entry.href);await globalThis.__boot;await clock()
 stage='loaded';ts=__snap().last+100;raf(ts)
 for(let i=0;i<500&&document.body.dataset.ready!=='1';i++){await clock();if(globalThis.failBoot)throw globalThis.failBoot}
 assert.equal(document.body.dataset.ready,'1');hook.deregister()
 const {game,phys,world,canvas}=__snap()
 const restored=globalThis.__restored
 console.log('restore',restored,world.layer(game.p),world.identify(game.p),lanes.length)
 assert(restored&&Math.hypot(...restored.map((v,i)=>v-spot[i]))<.08)
 assert.equal(lanes.length,1)
 assert.equal(world.identify(game.p),'windstars.base.network.creekwind')
 assert.equal(world.layer(game.p),'L0')
 assert.equal(steps.length,6);capture(stage)
 assert.equal(localStorage.getItem(slot),fixture)
 assert(localStorage.getItem('windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.windstars.save.2'))
 el('settings').click();assert(!el('adaptive').checked&&el('quality').selectedIndex===2);el('close').click()
 ts=__snap().last
 await frame('settle',100);await frame('settle',100)
 const origin=near(game.p)
 console.log('settled',origin,phys.grounded,game.anim)
 assert(phys.grounded&&Math.hypot(...game.p.toArray().map((v,i)=>v-spot[i]))<.16)
 if(!ground)assert(Math.abs(origin[0]-entryD)<.2)
 const markers=world.markers.filter(m=>m.layer==='L0').map(m=>[m.id,m.at.toArray(),m.at.distanceTo(game.p)]).sort((a,b)=>a[2]-b[2]).slice(0,4)
 const landed=steps.length
 try{
  if(hop){
    const g=right(origin[0]+4.62*.5)
    aim(Math.atan2(g.x-game.p.x,game.p.z-g.z))
    key('Space',true);key('KeyW',true)
    await frame('takeoff',100);key('Space',false)
    for(let j=0;j<4;j++)await frame('airborne',100)
    key('KeyW',false)
    for(let j=0;j<15;j++)await frame('land',100)
    console.log('hop',near(game.p),phys.grounded,game.anim)
    assert(phys.grounded&&steps.some(x=>x[1]==='takeoff'&&!x[7]))
  }
  const start=steps.length
  key('KeyW',true)
  for(let j=0;j<94;j++){
   const d=near(game.p)[0],t=right(d+.32)
   if(trial?steps.length>=reference.last:d>8)break
   if(trial){
    const cmd=reference.actions.find(([i,k])=>i===steps.length&&k==='drag')
    if(cmd)aim(__snap().yaw+cmd[2]*.005)
   }
   if(!trial&&joinWalk&&j%3===0){const guide=right(d+1.05);aim(Math.atan2(guide.x-game.p.x,game.p.z-guide.z))}
   if(!trial&&(!ordinary||hop))aim(Math.atan2(t.x-game.p.x,game.p.z-t.z))
   await frame('approach',1000/30)
   if(j%15===0)console.log('forward',steps.length,near(game.p),game.anim)
  }
  key('KeyW',false)
  const last=steps.length,end=near(game.p)
  if(trial){
    assert(jaw&&jaw.stage==='dock')
    assert.equal(last,reference.last)
    const inputs=reference.actions.filter(x=>x[0]<=last)
    assert.equal(actions.length,inputs.length)
    for(const [i,[idx,key,value]] of actions.entries()){
     assert.equal(inputs[i][0],idx);assert.equal(inputs[i][1],key)
     if(key==='drag')assert(Math.abs(inputs[i][2]-value)<1e-7)
     else assert.equal(inputs[i][2],value)
    }
    console.log('attempts',attempts.length,registered,steps.slice(start).filter(r=>!r[7]).length)
    Object.assign(run,{registered,attempts,matched:inputs.length})
  }
  const stalled=end[0]<5.3&&Math.abs(end[0]-steps.at(-30)[4])<.1
  console.log('approach end',last,end,stalled,steps.at(-1).at(-1).slice(0,3))
  await frame('release',100);await frame('release',100)
  const paused=near(game.p)
  if(stalled){
    if(!ordinary)aim(bearing(end[0]))
    const side=ordinary?'KeyD':'KeyA'
    key(side,true);await frame('sidestep',100);await frame('sidestep',100);key(side,false)
    key('KeyW',true);for(let i=0;i<8;i++)await frame('resume',100);key('KeyW',false)
    await frame('stop',100);await frame('stop',100)
  }
  const sideExit=near(game.p)
  if(ordinary&&stalled&&sideExit[0]<5.3){
    key('KeyW',true);key('Space',true);await frame('jump',50);key('Space',false)
    for(let i=0;i<12;i++)await frame('jump-run',100)
    key('KeyW',false);await frame('stop',100);await frame('stop',100)
  }
  const final=near(game.p)
  console.log('final',final,game.anim,world.layer(game.p),phys.grounded)
  const picked=ground?ref.spot:spot
  const pick=ordinary?__snap().landAt(phys,world,game.p,game.time,{name:'地图选点',x:picked[0],z:picked[2],layer:'L0'})?.toArray():undefined
  Object.assign(run,{inspection,samples,registry:registry.size,hop,landed,joinWalk,ground,ordinary,entryD:ground?null:entryD,start,last,origin,end,stalled,paused,sideExit,final,landingProbeAfter:pick??null,restored,spot,markers,steps,saveUnchanged:localStorage.getItem(slot)===fixture,high:true,viewport:[844,390,1],webAfter:verifyFileSet(),settingsProbes:checks})
  assert(!env.errors.length&&checks===1&&!globalThis.failBoot&&run.saveUnchanged)
  if(group==='straight'){run.geometry=sampleGeometry();console.log('service',run.geometry.actual,'samples',samples[0])}
  write(join(out,group+(trial?'-repair':'')+'.json'),J(run)+'\n',{flag:'wx'})
 }finally{for(const k of [...keys])key(k,false)}
}
try{await launch();process.exit(0)}
catch(e){console.error(String(e.stack||e).slice(0,1450));process.exit(1)}
