// Pinned, unmodified candidate module, real Rapier binding. One small world.
// Explicit instrumentation is local to this process. No game renderer or save.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
const [root,out]=process.argv.slice(2).map(p=>resolve(p))
const req=createRequire(join(root,'package.json'))
const ts=req('typescript')
assert.equal(ts.version,'5.9.3')
const lib=join(root,'node_modules/@dimforge/rapier3d-compat/rapier.es.js')
const code=readFileSync(join(root,'src/world/solver-regions.ts'),'utf8')
const hash=s=>createHash('sha256').update(s).digest('hex')
assert.equal(hash(code),'5bf35350e825c00efc90ed2c9ff622277be59c78624fb2a06a6422afea494ff0')
assert.equal(hash(readFileSync(lib)),'e0f7783dae9d3d175ec62c0cafdad84261d8c64c5f7da6ae5b24e858cf9ab759')
const uri=pathToFileURL(lib).href
const js=ts.transpileModule(code,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText.replace('"@dimforge/rapier3d-compat"',JSON.stringify(uri))
const {createSolverRegions}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
const R=(await import(uri)).default;await R.init()
assert.equal(R.version(),'0.17.3')
const w=new R.World({x:0,y:-9.81,z:0})
const tile=(x,z=0)=>w.createCollider(R.ColliderDesc.cuboid(3,.06,3).setTranslation(x,0,z))
const a=tile(64),b=tile(95.99),c=tile(-129),d=tile(255),e=tile(320),f=tile(450)
const reserved=tile(212)
const stop=w.createCollider(R.ColliderDesc.cuboid(1,2,.05).setTranslation(140,0,0))
const sensor=tile(155);sensor.setSensor(true)
const disabled=tile(175);disabled.setEnabled(false)
const tram=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,.25,0))
const cabin=w.createCollider(R.ColliderDesc.cuboid(1,.06,1),tram)
const surface=w.createCollider(R.ColliderDesc.trimesh(new Float32Array([-404,0,-2,-400,0,3,-396,0,-2]),new Uint32Array([0,1,2])))
const falling=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(-400,1,0))
const prop=w.createCollider(R.ColliderDesc.ball(.3),falling)
const raw=w.colliders.raw,P=Object.getPrototypeOf(raw),native=P.coIsEnabled.bind(raw),old=P.coSetEnabled
const writes=[];let fail=0
P.coSetEnabled=function(h,v){
 if(this===raw){
  if(fail>0&&--fail===0)throw Error('test-write')
  writes.push([h,v])
 }
 return old.call(this,h,v)
}
const canvas={},scope=createSolverRegions(w,canvas,new Map([[reserved.handle,true]]))
const s=canvas.__p0SolverRead,alive=x=>native(x.handle)
const rows=[a,b,c,d,e,f,surface],audit={rapier:R.version(),source:hash(code),library:hash(readFileSync(lib))}
const status=()=>rows.map(x=>+alive(x))
const exceptions=()=>[reserved,stop,sensor,cabin,prop].every(alive)&&!alive(disabled)
const band={radius:2},dt=w.timestep
scope.arm();scope.index();w.updateSceneQueries()
assert.equal(s().indexed,7)
const nativeStep=()=>w.physicsPipeline.step(w.gravity,w.integrationParameters,w.islands,w.broadPhase,w.narrowPhase,w.bodies,w.colliders,w.impulseJoints,w.multibodyJoints,w.ccdSolver)
function tick(x,X,v,allowed=true,action=nativeStep){
 scope.begin();scope.sweep(band,Math.min(x,X),0,0,Math.max(x,X),1,0,v,dt);scope.end()
 let seen
 scope.run(allowed,()=>{seen=status();assert(exceptions());action()})
 return seen
}
const ray=x=>new R.Ray({x,y:1,z:0},{x:0,y:-1,z:0})
audit.first=tick(0,0,0)
assert(!audit.first.some(Boolean)&&s().held===7&&exceptions())
const n=writes.length
for(let i=0;i<5;i++)tick(0,0,0)
audit.unmovedExtraWrites=writes.length-n
assert.equal(audit.unmovedExtraWrites,0)
// No filter: indexed leaf remains present with the pre-existing query tree.
audit.unchangedTreeHasDisabled=w.castRay(ray(64),2,true)?.collider===a
assert(audit.unchangedTreeHasDisabled&&!alive(a))
scope.range([96.2,-.1,-.1],[96.21,.2,.1]);assert(alive(b)&&!alive(a))
assert(w.castRay(ray(96.2),2,true,undefined,undefined,undefined,undefined,x=>x.isEnabled())?.collider===b)
audit.readOverhang=status()
assert(!tick(0,0,0)[1])
// The entire next segment must be live on the approach step. Confirm a
// dynamic impact for the triangle mesh whose transform origin is zero.
tram.setNextKinematicTranslation({x:64,y:.25,z:0})
// 64 + 14 = 78 finishes in tile 4. The second shape begins in tile 5.
audit.swept=tick(0,64,0);assert(audit.swept[0]&&!audit.swept[1])
audit.velocity=tick(64,64,10);assert(audit.velocity[1])
audit.negative=tick(-130,-130,0);assert(audit.negative[2])
assert.equal(tick(0,0,0)[2],1)
audit.invalid=tick(-50,32000,600);assert(audit.invalid.every(Boolean)&&!s().held)
const moving={radius:.3}
for(let i=0;i<60;i++){
 const p=falling.translation(),v=falling.linvel()
 scope.begin();scope.sweep(moving,p.x,p.y,p.z,p.x,p.y,p.z,Math.hypot(v.x,v.y,v.z),dt);scope.end()
 scope.run(true,()=>{assert(alive(surface));nativeStep()})
}
audit.prop={y:falling.translation().y,valid:prop.isValid(),contact:false}
w.narrowPhase.contactPair(prop.handle,surface.handle,g=>{if(g.numSolverContacts()>0)audit.prop.contact=true})
assert(audit.prop.valid&&audit.prop.contact&&audit.prop.y>.25&&audit.prop.y<.35)
audit.disallowed=tick(0,0,0,false);assert(audit.disallowed.every(Boolean)&&s().held===0)
fail=2
assert.throws(()=>tick(0,0,0),/test-write/)
audit.failedWrite=status()
assert(audit.failedWrite.every(Boolean)&&!s().held)
tick(0,0,0)
scope.range([250,0,0],[251,0,0]);assert(alive(d)&&!alive(e))
assert.throws(()=>tick(0,0,0,true,()=>{throw Error('test-solve')}),/test-solve/)
audit.failedSolve=status();assert(audit.failedSolve.every(Boolean)&&s().held===0)
tick(0,0,0);scope.enter();scope.leave(false)
audit.failedRead=status();assert(audit.failedRead.every(Boolean)&&s().held===0)
tick(0,0,0);scope.release()
assert(status().every(Boolean)&&!s().armed&&exceptions())
audit.finished=s()
audit.actualWrites={off:writes.filter(x=>!x[1]).length,on:writes.filter(x=>x[1]).length}
assert(audit.actualWrites.off===s().off&&audit.actualWrites.on===s().on&&s().off===s().on)
P.coSetEnabled=old
w.free()
writeFileSync(out,JSON.stringify(audit,null,1)+'\n',{flag:'wx'})
console.log(JSON.stringify(audit))
