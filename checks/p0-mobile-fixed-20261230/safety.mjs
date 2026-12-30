// Original binding, numerical boundary checks and an isolated real wake. No gameplay owner mutation.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
const root=resolve(process.argv[2]),lib=createRequire(join(root,'package.json')),ts=lib('typescript')
const hash=x=>createHash('sha256').update(x).digest('hex')
const source=p=>readFileSync(join(root,p),'utf8')
const es=join(root,'node_modules/@dimforge/rapier3d-compat/rapier.es.js')
assert.equal(hash(readFileSync(es)),'e0f7783dae9d3d175ec62c0cafdad84261d8c64c5f7da6ae5b24e858cf9ab759')
const R=(await import(pathToFileURL(es))).default
await R.init();assert.equal(R.version(),'0.17.3')
const name='studio/forge/p0-playable-guarded.ts',reg='studio/forge/p0-playable-registry.ts'
assert.equal(hash(source(name)),'e1ec48e3ac1f2f34811368d5a5fc350fedc4fb02d0e678f1328e93a57ddf1a1e')
assert.equal(hash(source(reg)),'5eee83179ee492188447ae8b1e36108896645f02a12fdda3f8cdcf320b234df5')
function compile(s){
 const c=ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},reportDiagnostics:true})
 assert.equal(c.diagnostics.length,0)
 const e={}
 new Function('exports','require',c.outputText)(e,p=>p==='@dimforge/rapier3d-compat'?{default:R}:lib(p))
 return e
}
let trial=source(name)
for(const [p,a,b] of JSON.parse(readFileSync(new URL('changes.json',import.meta.url))))if(p===name){
 assert.equal(trial.split(a).length,2);trial=trial.replace(a,b)
}
const A=compile(source(name)).createGuardedForgePlanner,B=compile(trial).createGuardedForgePlanner
const {createForgeOverlapRegistry:makeRegistry,forgeSolidBounds}=compile(source(reg))
const result={version:R.version(),source:hash(source(name)),trial:hash(trial),deviceFPS:null}
const world=new R.World({x:0,y:0,z:0}),v=x=>[x,1,1],vec=x=>({x,y:1,z:1})
function fixed(x){return world.createCollider(R.ColliderDesc.cuboid(.16,.18,.16).setTranslation(x,1,1))}
const cols=[-60,60,-58,58,-6.05,3.2,33,45].map(fixed),pins=cols.slice(0,2).map(c=>c.handle)
const roster=cols.map(c=>c.handle),registry=makeRegistry(world,roster,pins,new Map())
const opts={enabled:true,geometryEpoch:3,domain:{min:[-2048,-2048,-2048],max:[2048,2048,2048]},playerPath58:()=>true}
const original=A(world,registry,roster,opts)
const off=B(world,registry,roster,opts)
const on=B(world,registry,roster,{...opts,reuseGridAddresses:true})
const actor=(id,role,x,radiusM)=>{const at=v(x);return {id,role,at,next:at,radiusM}}
const frame=(p,t,l,other=[])=>{
 const actors=[actor('player','player',p,1.2),actor('cart','vehicle',t,2.7),actor('platform','lift',l,3),...other]
 return {actors,expected:actors.map(({id,role})=>({id,role})),complete:true,geometryEpoch:3}
}
let compared=0
const counts={}
function check(tag,f,reason){
 const a=original.planFrame(f),b=on.planFrame(f),d=off.planFrame(f)
 assert.deepEqual(b,a,tag);assert.deepEqual(d,a,tag)
 assert.equal(b.reason,reason??'',tag)
 if(reason){assert(b.fallback&&b.halos.every(Boolean));assert.deepEqual(b.handles,roster)}
 else assert(!b.fallback&&b.handles.includes(pins[0])&&b.handles.includes(pins[1]))
 counts[tag]=(counts[tag]??0)+1;compared++
 return b
}
const far=()=>frame(100,100,100)
const idle=frame(100,100,100,[actor('prop','dynamic',1,.25)])
assert(!check('sameCellBefore',idle).handles.includes(cols[5].handle))
idle.actors[3]=actor('prop','dynamic',3,.25)
assert(check('sameCellContact',idle).handles.includes(cols[5].handle))
idle.actors[3]=actor('prop','dynamic',1,.25)
assert(!check('sameCellAfter',idle).handles.includes(cols[5].handle))
for(const n of [-12,-6,0,6,12])for(const eps of [-1e-7,0,1e-7]){
 const f=frame(100,n+2.7+eps,n-3-eps)
 check('closedBoundary',f)
 f.actors.reverse();check('reordered',f)
}
const low=check('leftBuffer',frame(100,-50,100)),high=check('rightBuffer',frame(100,100,50))
assert.deepEqual(low.halos,[true,false]);assert.deepEqual(high.halos,[false,true])
assert(low.handles.includes(cols[2].handle)&&high.handles.includes(cols[3].handle))
const rail=far()
rail.actors[1].itinerary=[{from:v(-12),to:v(-10),radiusM:2.7}]
assert(check('approachBridge',rail).handles.includes(cols[4].handle))
const wide=far()
wide.actors[1].radiusM=36
assert(!check('uncachedLargeCover',wide).fallback)
check('moreThan64Motions',frame(100,100,100,Array.from({length:70},(_,i)=>actor('p'+i,'dynamic',i*.31,.26))))
const lift=far();lift.actors[2].next=v(-10)
assert(check('platformSweep',lift).handles.includes(cols[4].handle))
// Empty formerly read cell then new live membership. The registry object is
// a disposable test fixture, never the real sealed-world owner.
const f=frame(100,100,100,[actor('stationary','dynamic',15,.2)])
assert(!check('empty',f).handles.includes(cols[6].handle))
const old=cols[6],newcomer=cols[7]
function relocate(c,x){
 c.setTranslation(vec(x))
 world.updateSceneQueries()
 const box=forgeSolidBounds(c)
 registry.byHandle.set(c.handle,{...box,handle:c.handle})
 for(const [k,g] of registry.cells){
  const i=g.indexOf(c.handle);if(i!==-1){g.splice(i,1);if(!g.length)registry.cells.delete(k)}
 }
 const key=Math.floor(x/6)+',0,0'
 assert(!registry.cells.has(key));registry.cells.set(key,[c.handle])
}
const size=registry.cells.size
relocate(old,15)
assert.equal(size,registry.cells.size)
assert(check('lateArrival',f).handles.includes(old.handle))
relocate(old,33);relocate(newcomer,15)
const swap=check('equalCountSwap',f)
assert(!swap.handles.includes(old.handle)&&swap.handles.includes(newcomer.handle))
newcomer.setEnabled(false);world.updateSceneQueries()
const ray=()=>world.castRay(new R.Ray(vec(13),{x:1,y:0,z:0}),4,true)
assert.equal(ray(),null)
const wake=on.wakeFrame(f),hit=ray()
assert.equal(wake.changes,1);assert.equal(hit.collider,newcomer)
result.wake={changed:wake.changes,hit:hit.timeOfImpact,pins:pins.map(h=>world.getCollider(h).isEnabled()),count:world.colliders.len()}
assert(result.wake.pins.every(Boolean))
const bad=(tag,change,reason)=>{let f=far();change(f);check(tag,f,reason)}
bad('unknown',f=>f.complete=false,'incomplete-roster')
bad('epoch',f=>f.geometryEpoch++,'geometry-epoch')
bad('roster',f=>f.actors.pop(),'incomplete-roster')
bad('duplicate',f=>f.expected[0].id='cart','invalid-expected')
bad('invalidPosition',f=>f.actors[2].next=[0,NaN,0],'invalid-actor')
bad('radius',f=>f.actors[1].radiusM=1,'invalid-actor')
bad('limit',f=>f.actors[1].radiusM=65,'out-of-domain-or-motion')
bad('domain',f=>f.actors[1].next=v(2300),'out-of-domain-or-motion')
bad('badItinerary',f=>f.actors[1].itinerary=[{from:v(10),to:v(11),radiusM:NaN}],'invalid-itinerary')
check('resume',f)
result.fixture={compared,counts}
world.free()
// Independent sum from the actual closed integer boxes and the real slot arrays.
// Replay only. No counters added to timed path here.
function auditSlots(z,registry,opts) {
 const tap='return {planFrame:evaluate,'
 assert.equal(trial.split(tap).length,2)
 const C=compile(trial.replace(tap,'return {inspect:()=>addresses,planFrame:evaluate,')).createGuardedForgePlanner
 let active=false,highKeys=0,highUnits=0,highSlots=0,rows=0
 const owner=C(null,registry,z.owned,{...opts,playerPath58:()=>active,reuseGridAddresses:true})
 const byRole={}
 const projection=[]
 for(const [j,{frame,n,bounded,p}] of z.covers.entries()){
  active=bounded
  const before=owner.inspect().slice()
  assert.deepEqual(owner.planFrame(frame),p)
  const slots=owner.inspect()
  const kept=slots.filter(Boolean)
  highSlots=Math.max(highSlots,kept.length)
  highKeys=Math.max(highKeys,kept.reduce((s,q)=>s+q.keys.length,0))
  highUnits=Math.max(highUnits,kept.reduce((s,q)=>s+q.keys.reduce((s,key)=>s+key.length,0),0))
  assert(slots.length<=64&&kept.every(s=>s.keys.length<=1024))
  const row={n:n+1,original:0,trial:0,hits:0,reused:0}
  for(const [i,a]of frame.actors.entries()){
   assert(!a.itinerary)
   if(a.role==='player'&&bounded)continue
   const lo=a.at.map((v,k)=>Math.floor((Math.min(v,a.next[k])-a.radiusM)/z.cellM))
   const hi=a.at.map((v,k)=>Math.floor((Math.max(v,a.next[k])+a.radiusM)/z.cellM))
   const size=lo.reduce((s,v,k)=>s*(hi[k]+1-v),1)
   const keep=i<64&&size<=1024
   if(keep){
    assert.deepEqual(slots[i].lo,lo);assert.deepEqual(slots[i].hi,hi)
    assert.equal(slots[i].keys.length,size)
   }
   const hit=keep&&before[i]===slots[i]
   const emitted=!keep?size*2:hit?0:size
   row.original+=size*2;row.trial+=emitted
   if(hit){row.hits++;row.reused+=size}
   if(j>0&&n>=30&&n!==114){
    const r=byRole[a.role]??={motions:0,original:0,trial:0,hits:0,beyondCapacity:0}
    r.motions++;r.original+=size*2;r.trial+=emitted;r.hits+=+hit;r.beyondCapacity+=+!keep
   }
  }
  if(j>0)projection.push(row)
  rows++
 }
 assert.equal(rows,65)
 const root=new URL('.',import.meta.url)
 for(const tag of ['A1','B','A2']){
  const [keys,...body]=readFileSync(new URL('ticks-'+tag+'.csv',root),'utf8').trimEnd().split('\n').map(r=>r.split(','))
  const selected=body.filter(r=>Number(r[keys.indexOf('plans')])===1)
  assert.equal(selected.length,projection.length)
  selected.forEach((r,i)=>{
   const q=projection[i]
   const value=k=>Number(r[keys.indexOf(k)])
   assert.equal(value('n'),q.n);assert.equal(value('newKeys'),tag==='B'?q.trial:q.original)
   assert.equal(value('hits'),tag==='B'?q.hits:0);assert.equal(value('reuseKeys'),tag==='B'?q.reused:0)
  })
 }
 return {highSlots,highKeys,highUnits,byRoleInMeasuredWindow:byRole,checkedSamples:projection.length*3}
}
if(process.argv[3]){
 const z=JSON.parse(readFileSync(process.argv[3]))
 const registry={...z,cells:new Map(z.cells),byHandle:new Map(z.byHandle)}
 let allowed=false
 const opts={enabled:true,domain:z.domain,geometryEpoch:z.covers[0].frame.geometryEpoch,playerPath58:()=>allowed}
 const base=A(null,registry,z.owned,opts),trial=B(null,registry,z.owned,{...opts,reuseGridAddresses:true})
 const disabled=B(null,registry,z.owned,opts)
 let min=Infinity,max=0
 const outputs=[]
 for(const {frame,p,bounded} of z.covers){
  allowed=bounded
  // JSON drops object aliasing. The host constructs its player as at:p,next:p.
  const player=frame.actors.find(a=>a.role==='player')
  assert.deepEqual(player.at,player.next);player.next=player.at
  assert.equal(frame.actors.filter(a=>a.role==='vehicle').length,5)
  assert.equal(frame.actors.filter(a=>a.role==='lift').length,2)
  const a=base.planFrame(frame),b=trial.planFrame(frame)
  assert.deepEqual(a,p);assert.deepEqual(b,p);assert.deepEqual(disabled.planFrame(frame),p);assert(!a.fallback)
  outputs.push(a);min=Math.min(min,a.handles.length);max=Math.max(max,a.handles.length)
 }
 result.slots=auditSlots(z,registry,opts)
 result.replay={plans:outputs.length,owned:z.owned.length,registeredCells:z.cells.length,actors:z.covers[0].frame.actors.length,
  minSelected:min,maxSelected:max,orderedHash:hash(JSON.stringify(outputs))}
}
console.log(JSON.stringify(result,null,2))
