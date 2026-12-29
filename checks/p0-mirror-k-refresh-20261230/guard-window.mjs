// Isolated necessary-condition test. No game module is patched, no gate authorizes a train.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
const root=resolve(process.argv[2])
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
const src=JSON.parse(readFileSync(new URL('./source.json',import.meta.url)))
const trace=new URL('./native.trace.json',import.meta.url)
assert.equal(sha(trace),'20cdfc86d5114df346adea3452c956d39e47b66beb09a8c46f03121541eb4b9c')
assert.equal(src.source,'976698ee878ac633fc8e02181678453b0cebbad7e6c75cb89012be0c817679d3')
for(const [k,v] of Object.entries(src.files))assert.equal(sha(join(root,k)),v,k)
const file=k=>pathToFileURL(join(root,k))
const R=(await import(file('node_modules/@dimforge/rapier3d-compat/rapier.es.js'))).default
const {createWitness}=await import(file('src/cartography/m02-query-witness.local.mjs'))
await R.init()
assert.equal(R.version(),'0.17.3')
const flagsPath=join(root,'../../build/observed.json')
assert.equal(sha(flagsPath),src.observed)
const flags=JSON.parse(readFileSync(flagsPath)).effective
const flagsSeen=Object.fromEntries(['P0_SOLVER_REGIONS','P0_SEALED_CELLS','P0_FORGE_54','P0_LOCAL_INDEX','SHAFT_QUERY_WITNESS'].map(k=>[k,flags['VITE_WS_PRIVATE_'+k]??null]))
assert.equal(flagsSeen.SHAFT_QUERY_WITNESS,null)
const rows=JSON.parse(readFileSync(trace)).rows.filter(x=>x.n>=50&&x.n<=60)
assert.equal(rows.length,11)
assert(rows.every(r=>r.coWrites===12 && !r.coMoves && r.demand===1 && r.full===2))
const pos=x=>({x,y:1,z:0}), rot={x:0,y:0,z:0,w:1}
function run(kind){
 const w=new R.World({x:0,y:0,z:0})
 const raw=w.bodies.raw, cset=w.colliders.raw
 // A legal alias taken before the instance wrappers. No replacement of a live method.
 const early=raw.rbSetTranslation.bind(raw)
 const rig=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(40,1,0))
 const box=()=>R.ColliderDesc.cuboid(.25,.4,.25)
 const obstacle=w.createCollider(box(),rig)
 const parts=Array.from({length:12},(_,i)=>w.createCollider(box().setTranslation(50+i,1,2)))
 let member=w.createCollider(box().setTranslation(70,1,0))
 const query=w.queryPipeline
 const names=Object.getOwnPropertyNames(Object.getPrototypeOf(raw))
 const generations=names.filter(n=>/dirty|pending|epoch|revision|generation|modified|changed/i.test(n))
 w.step()
 const witness=createWitness(w)
 try{
  const ray=new R.Ray(pos(2),{x:1,y:0,z:0})
  const hit=()=>{const q=w.castRay(ray,4,true);return q?{obstacle:q.collider===obstacle,toi:q.timeOfImpact}:null}
  const inside=()=>obstacle.intersectsShape(new R.Ball(.1),pos(4),rot)
  const snapshot=()=>({parentX:rig.translation().x,colliderX:obstacle.translation().x,
    members:w.colliders.len(),block:hit(),overlap:inside()})
  witness.force()
  const start=snapshot()
  assert(!start.block&&!start.overlap)
  const rbMethod=raw.rbSetTranslation,coMethod=cset.coSetTranslation
  const seq=witness.sequence()
  if(kind==='pendingBeforeStand')early(rig.handle,4,1,0,true)
  // As at local-index.ts:284: build on colliders only. No propagation implied.
  query.update(w.colliders)
  const stood=snapshot()
  let standHits=0
  w.intersectionsWithShape({x:0,y:.92,z:0},rot,new R.Capsule(.545,.289),()=>{standHits++;return false})
  assert.equal(standHits,0)
  if(kind==='aliasAfterStand')early(rig.handle,4,1,0,true)
  if(kind==='ordinaryBody')rig.setTranslation(pos(4),true)
  if(kind==='sameCountReplacement'){
   w.removeCollider(member,false)
   member=w.createCollider(box().setTranslation(4,1,0))
  }
  for(const part of parts)part.setTranslation(part.translation())
  const before=snapshot()
  const seen={dirty:witness.isDirty(),sequenceDelta:witness.sequence()-seq,
    unchanged:witness.stats.unchangedTranslations,changed:witness.stats.changedTranslations,
    sameMethods:rbMethod===raw.rbSetTranslation&&coMethod===cset.coSetTranslation,
    visibleMutations:{...witness.stats.mutations}}
  // Measure only the existing opt-in helper in this disposable world.
  // Its readiness came from a real earlier force(), not from a manufactured clean state.
  witness.refresh(true)
  const afterHelper=snapshot()
  const skip=witness.stats.skipped
  // Separate the two operations of World.updateSceneQueries.
  w.propagateModifiedBodyPositionsToColliders()
  const propagated=snapshot()
  query.update(w.colliders)
  const rebuilt=snapshot()
  w.updateSceneQueries()
  const full=snapshot()
  assert.deepEqual(rebuilt,full)
  assert.equal(start.members,full.members)
  assert(seen.sameMethods&&seen.unchanged===12&&seen.changed===0)
  return {kind,standHits,start,stood,before,seen,skip,afterHelper,propagated,full,
    dirtyOrPropagationMembers:generations,witnessOwnsEnable:Object.hasOwn(cset,'coSetEnabled')}
 }finally{witness.dispose();w.free()}
}
const tests=['quiet','ordinaryBody','sameCountReplacement','pendingBeforeStand','aliasAfterStand'].map(run)
const missed=tests.filter(t=>t.skip&&!t.afterHelper.block&&t.full.block).map(t=>t.kind)
const output={binding:R.version(),node:process.version,flagsSeen,traceWindows:rows.length,tests,missed}
console.log(JSON.stringify(output,null,2))
assert.equal(tests[0].skip,1)
assert.deepEqual(tests[0].afterHelper,tests[0].full)
for(const t of tests.slice(1,3)){
 assert(t.seen.dirty&&!t.skip&&t.full.block)
 assert.deepEqual(t.afterHelper,t.full)
}
for(const t of tests.slice(3)){
 assert(t.skip&&!t.seen.dirty&&t.seen.sequenceDelta===0)
 assert.equal(t.before.parentX,4)
 assert.equal(t.before.colliderX,40)
 assert(!t.afterHelper.block&&!t.afterHelper.overlap)
 assert(t.propagated.overlap&&!t.propagated.block)
 assert(t.full.block?.obstacle&&t.full.block.toi===1.75)
}
assert.deepEqual(missed,['pendingBeforeStand','aliasAfterStand'])
