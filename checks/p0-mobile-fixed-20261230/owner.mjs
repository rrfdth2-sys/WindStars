// Supplemental controller boundary fixture. Synthetic observations only, no route authority.
// Exercise the release's actual guardOwner53 and actor readers on disposable Rapier worlds.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {resolve,join,relative} from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
const root=resolve(process.argv[2]),lib=createRequire(join(root,'package.json'))
const esbuild=lib('esbuild')
const raw=p=>readFileSync(join(root,p),'utf8')
const hash=s=>createHash('sha256').update(s).digest('hex')
const es='node_modules/@dimforge/rapier3d-compat/rapier.es.js'
assert.equal(hash(raw(es)),'e0f7783dae9d3d175ec62c0cafdad84261d8c64c5f7da6ae5b24e858cf9ab759')
const R=(await import(pathToFileURL(join(root,es)))).default
await R.init();assert.equal(R.version(),'0.17.3')
const env=raw('../web1/observed.json')
assert.equal(hash(env),'2fd47e4c1c44ae7b571284a1d06189bfdba6d1ecc42419a2924857138be6fb01')
const edits=JSON.parse(readFileSync(new URL('changes.json',import.meta.url)))
const names=[...new Set(edits.map(e=>e[0]))]
assert.deepEqual(names.map(p=>hash(raw(p))),[
 '614fa9200eac1ff20fc188c63bd803672563548c047377bc88e773bec3e95f81',
 'e1ec48e3ac1f2f34811368d5a5fc350fedc4fb02d0e678f1328e93a57ddf1a1e'])
async function bind(mode){
 const modules=new Map()
 const flags=JSON.parse(env).effective
 if(mode==='on')flags.VITE_WS_PRIVATE_P0_MOTION_ADDRESSES='1'
 const res=await esbuild.build({
  absWorkingDir:root,platform:'node',target:'node24',bundle:true,format:'cjs',write:false,
  stdin:{contents:'export * from "./src/world/p0-owner53"; export {createForgeOverlapRegistry} from "./studio/forge/p0-playable-registry"',resolveDir:root,loader:'ts'},
  define:{'import.meta.env':JSON.stringify(flags)},external:['three','@dimforge/rapier3d-compat'],
  plugins:[{name:'two-modules',setup(b){
   b.onLoad({filter:/p0-(owner53|playable-guarded)\.ts$/},({path})=>{
    const p=relative(root,path)
    assert(names.includes(p))
    let contents=raw(p)
    if(mode!=='original')for(const [file,a,c] of edits)if(file===p){
     assert.equal(contents.split(a).length,2);contents=contents.replace(a,c)
    }
    modules.set(p,hash(contents))
    return {contents,loader:'ts'}
   })
  }}]
 })
 assert.equal(modules.size,2)
 const m={exports:{}}
 new Function('module','require',res.outputFiles[0].text)(m,k=>k==='@dimforge/rapier3d-compat'?R:lib(k))
 assert(m.exports.useForge55)
 return m.exports
}
function run(ctrl){
 const w=new R.World({x:0,y:0,z:0})
 w.timestep=1/60
 try{
  const pt=(x,y=1)=>[x,y,1]
  const fixed=(x,y=1)=>w.createCollider(R.ColliderDesc.cuboid(.25,.25,.25).setTranslation(x,y,1))
  const cols=[fixed(-120),fixed(120),fixed(0),fixed(6),fixed(28),fixed(60,9),fixed(-60,1),fixed(205)]
  const handles=cols.map(c=>c.handle)
  const registry=ctrl.createForgeOverlapRegistry(w,handles,handles.slice(0,2),new Map())
  const player=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(110,1,1))
  w.createCollider(R.ColliderDesc.capsule(.56,.30),player)
  const band={count:1,radius:.86}
  const fleet=['a','b','c','d','e']
  let live=true,speed=0,x=-32,height=1,id='lift-east'
  ctrl.expectVehicles53(w,'services',fleet.slice(0,3),()=>live?fleet.slice(0,3):fleet.slice(1,3))
  ctrl.expectVehicles53(w,'yard',fleet.slice(3),()=>fleet.slice(3))
  let reads=0
  fleet.forEach((key,i)=>ctrl.railActor53(w,key,()=>{
   reads++
   const at=i?300+i*24:x,v=i?0:speed
   return {point:pt(at),next:pt(at+v*w.timestep),v,extent:3}
  }))
  const plate=fixed(60),other=fixed(-60)
  const pieces=c=>[{col:c,size:[.5,.5,.5],direction:1}]
  ctrl.liftActor53(w,'lift-east',pt(60),8,4,2,()=>pt(60,height),pieces(plate),()=>id)
  ctrl.liftActor53(w,'lift-west',pt(-60),8,4,2,()=>pt(-60),pieces(other),()=>'lift-west')
  const canvas={},owner=ctrl.guardOwner53(w,registry,handles,player,new Map([[player.handle,band]]),canvas)
  const restored=[],states=[]
  owner.watch(reason=>restored.push(reason))
  let current=[]
  function sample(tag,fault=false,omit=false){
   const before=reads,pose=player.translation()
   owner.begin()
   if(!omit)owner.observe(player,band,pose,pose,0,w.timestep)
   const plan=owner.close(),g=canvas.__p0Guard53()
   if(plan)current=plan.handles.map(h=>handles.indexOf(h))
   if(fault){
    assert(plan?.fallback,tag);assert.deepEqual(plan.handles,handles)
   }else{
    assert(!plan?.fallback,tag)
    assert.equal(reads-before,5)
    assert([0,1,5,6].every(i=>current.includes(i)),tag)
    assert(!current.includes(7),tag)
   }
   states.push({tag,selected:current,plan:!!plan,reason:plan?.reason??'',reads:reads-before,epoch:g.epoch})
  }
  sample('initial');sample('bounded');sample('covered')
  assert(!states.at(-1).plan&&!current.includes(2))
  speed=5.6;sample('brakingLookahead');assert(current.includes(2)&&!current.includes(3))
  speed=6.8;sample('longerLookahead');assert(current.includes(2)&&current.includes(3))
  speed=-6.8;x=32;sample('oppositeApproach');assert(current.includes(2)&&current.includes(4))
  speed=0;sample('stopAndShrink');assert(!current.includes(2)&&current.includes(4))
  height=9;plate.setTranslation({x:60,y:height,z:1})
  sample('platformAtTop');assert(!states.at(-1).plan)
  speed=NaN;sample('unknownSpeed',true)
  speed=0;live=false;sample('lostService',true)
  live=true;id='unbound';sample('lostLift',true)
  id='lift-east';sample('missingPlayer',true,true)
  x=-32;sample('validAgain');assert(!current.includes(2))
  cols[7].setTranslation({x:-32,y:1,z:1})
  assert.deepEqual(restored,['geometry-epoch'])
  w.updateSceneQueries()
  const h=w.castRay(new R.Ray({x:-34,y:1,z:1},{x:1,y:0,z:0}),4,true)
  assert.equal(h.collider,cols[7])
  sample('lateSealedEdit',true);sample('epochStillInvalid',true)
  return {states,restored,lateHit:h.timeOfImpact}
 }finally{w.free()}
}
const sample=run(await bind('original'))
for(const mode of ['off','on'])assert.deepEqual(run(await bind(mode)),sample)
console.log(JSON.stringify({version:R.version(),esbuild:esbuild.version,modes:['original','off','on'],...sample},null,1))
