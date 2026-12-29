// Only the archived physical section and Rapier binding. No game state or rendering.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {join,resolve} from 'node:path'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
const req=createRequire(resolve('package.json')),ts=req('typescript')
const sha=x=>createHash('sha256').update(x).digest('hex')
const url=pathToFileURL(resolve('node_modules/@dimforge/rapier3d-compat/rapier.es.js')).href
const three=pathToFileURL(resolve('node_modules/three/build/three.module.js')).href
const {default:R}=await import(url),T=await import(three)
await R.init();assert.equal(R.version(),'0.17.3')
const patches=JSON.parse(read(new URL('changes.json',import.meta.url)))
const files=JSON.parse(read(new URL('reversal.json',import.meta.url)))
async function load(file,mode,expected){
 let source=read(file,'utf8')
 assert.equal(sha(source),expected??files[file].original)
 if(mode!=='A'){
  for(const [path,x,y]of patches)if(path===file){assert.equal(source.split(x).length,2);source=source.replace(x,y)}
  assert.equal(sha(source),files[file].applied)
 }
 const code=source.replace('"@dimforge/rapier3d-compat"',JSON.stringify(url)).replace('"three"',JSON.stringify(three))
   .replaceAll('import.meta.env.VITE_WS_PRIVATE_P0_FERN_128',JSON.stringify(mode==='B'?'1':'0'))
 const js=ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText
 return import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
}
const builder=await load('src/cartography/m02-return-shared-mesh.ts','A','9b48d6c53aa5f04910771e490c2c3e567be75f0d03fd4ac2b2fc4ddbcee1d4e8')
const api={};for(const m of ['A','B','off'])api[m]=await load('src/world/solver-regions.ts',m)
const data=read(join(process.argv[2],'webA/runner/web/v01f/return-closed.json'))
assert.equal(sha(data),'33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868')
const saved=JSON.parse(data),source=saved.sections.find(s=>s.id==='north-fern-bridge')
assert.equal(source.root,'9765043de15f37da43e58f863a11e9da717d59fc239ad172223574d54fdcb0f0')
const roles=new Map(source.partGroups.flat().map(v=>[v.id,v.role]))
assert.equal(roles.size,554)
const deck=source.partGroups.flat().find(v=>v.role==='carriage-deck')
const mean=j=>deck.positions.filter((_,i)=>i%3===j).reduce((x,y)=>x+y,0)/(deck.positions.length/3)
const focus={x:mean(0),y:29,z:mean(2)}
const sky=new R.Ray(focus,{x:0,y:-1,z:0})
const down={min:[focus.x,5,focus.z],max:[focus.x,29,focus.z]}
const ambient={x:0,y:18,z:0},worldTime=()=>performance.now()
const cpu=()=>{const {user,system}=process.threadCpuUsage();return user+system}
function make(mode,short=false){
 const scene=new T.Scene(),w=new R.World({x:0,y:0,z:0}),raw=w.colliders.raw,objects=new Map()
 for(const parts of source.partGroups){
  const m=builder.mountReturnMeshes(scene,w,builder.prepareReturnMeshes(parts),true,undefined,true)
  for(const [id,c]of m.colliders)objects.set(id,c)
 }
 assert.equal(objects.size,554)
 const keep=[],pilot=[],keys=[]
 for(const [id,c]of objects){
   assert(!saved.sharedOrigins.partIds.includes(id))
   if(roles.get(id)==='running-head'||saved.physicalCaps.includes(id))keep.push(c)
   else{pilot.push(c);keys.push(c.handle)}
 }
 assert.equal(pilot.length,550);assert.equal(keep.length,4)
 const rocks=[],actors=[0,1,2,3].map((i)=>{
   const b=w.createRigidBody((i===3?R.RigidBodyDesc.dynamic():R.RigidBodyDesc.kinematicPositionBased()).setTranslation(i*8,18,0))
   w.createCollider(i===0?R.ColliderDesc.capsule(.56,.30):R.ColliderDesc.cuboid(.4,.4,.4),b)
   if(i===3)b.sleep()
   return {b,band:{radius:1}}
 })
 const shift=(i,x,y,z)=>{
   const p={x,y,z},b=actors[i].b;b.setTranslation(p,false)
   if(i===3)b.sleep();else b.setNextKinematicTranslation(p)
 }
 let elapsed=0,solves=0,full=0,reads=0,reason='',toggle=0,plan,key=''
 const host={},mod=api[mode],policy={time:()=>elapsed,grace:1.5,exit:6,fail:x=>{reason=x}}
 // Count temporary writes via the stock solver diagnostic, owner writes via cycle.read().
 if(mode!=='A')mod.registerFern128(w,short?pilot.slice(1):pilot)
 const g=mod.createSolverRegions(w,host,new Map(),policy),fer=g.cycle
 assert.equal(!!fer,mode==='B'&&!short)
 const readState=()=>host.__p0SolverRead()
 const refresh=()=>{try{fer?.index(true);w.updateSceneQueries();full++}finally{fer?.index(false)}}
 const diag=label=>{
  const asleep=keys.filter(h=>!raw.coIsEnabled(h)).length
  const state=readState().fern
  assert.equal(asleep,state?.sleeping??0)
  assert(keep.every(c=>c.isEnabled()))
  return {label,solves,asleep,owners:state?.ownersNear,full,queries:reads,checks:state?.memberChecks,stopped:state?.stopped}
 }
 // Small binding test supplies synthetic verified envelopes from real body poses.
 // Full gameplay below uses the production Forge roster and planner instead.
 function frame(options={}){
  g.begin()
  const bounds=[]
  for(const {b,band}of actors){
   const p=b.translation(),n=b.nextTranslation(),v=b.linvel(),speed=Math.hypot(v.x,v.y,v.z)
   const lo=['x','y','z'].map(k=>Math.min(p[k],n[k])),hi=['x','y','z'].map(k=>Math.max(p[k],n[k]))
   const r=band.radius+12+speed*(3+w.timestep)+1
   g.sweep(band,...lo,...hi,speed,w.timestep)
   bounds.push({min:lo.map(x=>x-r),max:hi.map(x=>x+r)})
  }
  const next=JSON.stringify(bounds)
  if(key!==next){key=next;plan=bounds}
  if(!options.skip)fer?.cover(options.bad?[{min:[NaN,0,0],max:[1,1,1]}]:plan)
  g.end()
  g.run(options.allowed!==false,()=>{
   w.physicsPipeline.step(w.gravity,w.integrationParameters,w.islands,w.broadPhase,w.narrowPhase,w.bodies,w.colliders,w.impulseJoints,w.multibodyJoints,w.ccdSolver)
   solves++
  })
  elapsed+=w.timestep
  const d=readState()
  toggle+=2*(d.masked-(d.fern?.sleeping??0))
  if(solves%60===0)refresh()
 }
 const tick=n=>{for(let i=0;i<n;i++)frame()}
 const cast=()=>{
  fer?.reach(down);reads++
  const q=w.castRayAndGetNormal(sky,24,true)
  assert(q)
  return {deck:q.collider===objects.get(deck.id),hit:keys.indexOf(q.collider.handle),distance:q.timeOfImpact,normal:[q.normal.x,q.normal.y,q.normal.z]}
 }
 const snapshot=()=>({solves,full,reads,toggle,reason,state:readState().fern??null})
 refresh()
 return {w,keys,pilot,actors,shift,diag,frame,tick,cast,refresh,snapshot,fer,g,rocks}
}
const report={version:R.version(),sha:sha(data),section:source.root,notes:'Generated section only, controlled body positions and envelope schedule. No gameplay or FPS claim.',tests:[],timings:[]}
const expected=(()=>{const m=make('A');try{return m.cast()}finally{m.w.free()}})()
assert(expected.hit>=0,JSON.stringify(expected));report.witness=expected
function test(mode,name,run,partial=false){
 const m=make(mode,partial),marks=[]
 try{
  const check=(label,asleep,n)=>{
    const rec=m.diag(label);marks.push(rec)
    assert.equal(rec.asleep,asleep,label)
    if(n!==undefined)assert.equal(rec.owners,n,label)
  }
  run(m,check)
  report.tests.push({name,marks,...m.snapshot()})
  console.log('OK',name,m.snapshot().solves,m.snapshot().reason)
 }finally{m.w.free()}
}
test('B','stationary and overlapping',({tick,shift,actors},check)=>{
 tick(2);check('far',550,0)
 shift(0,297,27,71);tick(2);check('player at near end',0,1)
 shift(1,322,30,73);shift(2,315,19,71);shift(3,329,23,74)
 tick(2);check('both ends + lift + sleeping prop',0,4)
 assert(actors[3].b.isSleeping())
 tick(100);check('parked past expiry',0,4)
 shift(0,0,18,0);shift(2,16,18,0);tick(96);check('vehicle + loose prop',0,2)
 shift(1,8,18,0);tick(96);check('prop alone',0,1)
 shift(3,24,18,0);tick(89);check('departed but grace',0,0)
 tick(5);check('retired',550,0)
 shift(2,312,26,72);tick(1);check('vertical return',0,1)
 tick(94);check('lift remains',0,1)
})
test('B','query renewal and cached reference',({tick,pilot,cast,fer,refresh,keys},check)=>{
 tick(1);check('far',550);assert.deepEqual(cast(),expected);check('first read',0)
 tick(85);assert.deepEqual(cast(),expected);tick(85);check('read renewed',0)
 tick(8);check('retired',550)
 refresh();check('tree rebuilt with leaves',550)
 assert(pilot[0].isEnabled());check('cached isEnabled woke',0)
 tick(85);pilot[0].shape;tick(83);check('cached shape renewed',0)
 tick(10);check('second retirement',550)
 assert.equal(pilot[1].parent(),null);check('cached parent woke',0)
 tick(92);check('third retirement',550);fer.direct(keys[1]);check('pre-captured key',0)
 assert.deepEqual(cast(),expected);check('return ray',0)
})
test('B','speed and exit halo',({tick,actors,shift},check)=>{
 tick(1);check('cold',550);shift(3,245,26,72);tick(2);check('outside',550)
 actors[3].b.setLinvel({x:14,y:0,z:0},true);tick(1);check('predicted',0)
 actors[3].b.setLinvel({x:0,y:0,z:0},false);shift(3,270,26,72);tick(94)
 check('exit margin retained',0)
 shift(3,245,26,72);tick(94);check('beyond grace',550)
})
for(const name of ['edit','unverified','invalid','unknown-solve']){
 test('B',name,({frame,g,keys,snapshot},check)=>{
  frame();check('cold',550)
  if(name==='edit')g.edit(keys[0])
  else frame({skip:name==='unverified',bad:name==='invalid',allowed:name!=='unknown-solve'})
  assert(snapshot().reason);check('restored',0);frame();check('permanent bypass',0)
 })
}
for(const mode of ['off','partial'])test(mode==='off'?'off':'B',mode,({tick},check)=>{tick(2);check('ordinary solver only',0)},mode==='partial')
const stats=seq=>{
 seq=[...seq].sort((a,b)=>a-b);const n=seq.length
 return {median:(seq[n/2-1]+seq[n/2])/2,p95:seq[Math.ceil(.95*n)-1],sum:seq.reduce((a,b)=>a+b,0)}
}
for(const round of ['A1','B1','B2','A2']){
 const m=make(round[0])
 try{
  m.tick(30);const from=m.snapshot(),a=[],b=[]
  for(let i=0;i<96;i++){
   const c=cpu(),t=worldTime();m.frame();a.push(Math.round(1000*(worldTime()-t)));b.push(cpu()-c)
  }
  const to=m.snapshot(),delta=k=>(to.state?.[k]??0)-(from.state?.[k]??0)
  const writes=to.toggle-from.toggle+delta('writes')+delta('treeWrites')
  assert.equal(to.solves-from.solves,96);assert.equal(to.full-from.full,2)
  assert.equal(delta('memberChecks'),0)
  report.timings.push({round,steps:96,full:2,writes,checks:delta('memberChecks'),wallUs:stats(a),threadUs:stats(b),wall:a,thread:b})
  console.log(round,writes,stats(a),stats(b))
 }finally{m.w.free()}
}
write(process.argv[3],JSON.stringify(report,null,2)+'\n',{flag:'wx'})
