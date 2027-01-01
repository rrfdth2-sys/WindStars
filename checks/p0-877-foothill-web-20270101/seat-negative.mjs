// Offline negative gate only. Neither the player build nor dock.patch imports this script.
import {readFileSync as read} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {stripTypeScriptTypes as strip} from 'node:module'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const root=resolve(process.argv[2]),dir=resolve(root,'source/coach')
const flags=JSON.parse(read(resolve(root,'production/observed.json'))).effective
const sha=b=>createHash('sha256').update(b).digest('hex')
const expected=["8692e006b0908866a12e955bafb920d31575d5a1179c164f32c03c28ac1ebe7b","b4fcf838b6bd06c2f1d25183814434dfdf57ce692e3c440e99bb1caa55879a68","95dcb6f92f88a86e00f3708e7f5439bb0253c1d11c46de6f819c2f8cb73987c5","7b8f2f63b32c0f846f14e6a001a390c2e292717993facc1aefc9d9b6f4088ba4","21853668f297232871b86e99320fbbcba962d2677b62dacd195295b5d607d2ac","e0f7783dae9d3d175ec62c0cafdad84261d8c64c5f7da6ae5b24e858cf9ab759","c8211c69345d2e9949dc7a8ac969380497aa0600a5a8ac6a459c8cd02dd9cb8a","ce58fb639873a53c7ebdc5670906234263a0ed8d9cb401a3faecfc830c25f7a8"]
const file=k=>resolve(dir,k)
const files=['src/world/p0-motion83.ts','src/world/p0-query56.ts','src/world/sealed-cells.ts','src/world/local-index.ts','src/cartography/m02-transfer-native-fixture.ts',
 'node_modules/@dimforge/rapier3d-compat/rapier.es.js','node_modules/three/build/three.module.js']
assert.deepEqual([...files.map(k=>sha(read(file(k)))),sha(JSON.stringify(flags,Object.keys(flags).sort()))],expected)
const path=i=>pathToFileURL(file(files[i])).href,es=path(5),three=path(6)
const {default:R}=await import(es),T=await import(three)
await R.init()
assert.equal(R.version(),'0.17.3')
const source=i=>read(file(files[i]),'utf8')
const js=s=>strip(s).replace(/import\.meta\.env\.([A-Z0-9_]+)/g,(_,k)=>JSON.stringify(flags[k])??'undefined')
const mod=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const include=i=>mod(js(source(i)).replaceAll('"@dimforge/rapier3d-compat"',JSON.stringify(es)).replaceAll('"three"',JSON.stringify(three)))
const motion=include(0)
const local=js(source(3)).replace('"./p0-motion83"',JSON.stringify(motion)).replace('"./p0-query56"',JSON.stringify(include(1)))
const {installLocalIndex}=await import(mod(local))
const {moving83}=await import(motion)
const seal=source(2)
const {queryBounds}=await import(mod(js(seal.slice(seal.indexOf('type V='),seal.indexOf('export const useSealedCells')))+'\nexport {queryBounds}'))
const rig=source(4),base=rig.slice(rig.indexOf(' function syncCabinVisual('),rig.indexOf(' const mineBenchReadback='))
const call='undefined,undefined,undefined,undefined,'
assert.equal(base.split(call).length,5)
const tweak=base.replace('const down=new V(0,-1,0);','const down=new V(0,-1,0);const hidden=role==="passenger"&&!moving83(world)&&actor===player&&!actor.isEnabled()&&world.colliders.get(actor.handle)===actor&&b.collider!==actor&&hull!==actor&&cab.body.isFixed()?actor:undefined;').replaceAll(call,'undefined,undefined,hidden,undefined,')
assert(tweak.includes('const hidden='))
const rows=[]
for(const mode of ['original','isolated-disabled-exclude']){
 const factory=new Function('world','board','R','V','up','moving83','player',js(mode==='original'?base:tweak)+'\nreturn cabinBenchReadback')
 for(const kind of ['empty','regular-stand','regular-torso','create-stand','sensor','swept-stand','early-stand','early-torso']){
  const world=new R.World({x:0,y:0,z:0}),C=R.ColliderDesc,B=R.RigidBodyDesc,V=T.Vector3
  const fixed=world.createRigidBody(B.fixed())
  const hull=world.createCollider(C.cuboid(1.8,.045,1.4).setTranslation(0,-.045,0),fixed)
  const seat=world.createCollider(C.cuboid(.29,.035,.22).setTranslation(0,.475,0),fixed)
  const board={role:'passenger',cabin:{body:fixed,hull,visual:new T.Object3D(),bench:{collider:seat,surface:new V(0,.51,0),stand:new V(.85,.015,0)}}}
  const p=world.createRigidBody(B.kinematicPositionBased().setTranslation(.65,.875,0))
  const capsule=world.createCollider(C.capsule(.56,.30),p),controller=world.createCharacterController(.012)
  capsule.setEnabled(false)
  const create=x=>world.createCollider(C.cuboid(.11,.12,.1).setTranslation(x,1,0))
  const foreign=create(-65)
  const m=world.createRigidBody(B.kinematicPositionBased().setTranslation(11,1,0))
  const moving=world.createCollider(C.cuboid(.11,.12,.1),m)
  if(kind==='sensor')foreign.setSensor(true)
  world.updateSceneQueries()
  // Deliberately exercise the previously identified early reference, not a claim that production does this.
  const old=world.colliders.raw.coSetTranslation.bind(world.colliders.raw)
  const canvas={},rigid={world,capsule,controller}
  installLocalIndex(rigid,canvas,[{c:capsule,radius:.86},{c:moving,radius:.2}],()=>true,queryBounds)
  const query=factory(world,board,R,V,new V(0,1,0),moving83,capsule)
  const position=new V(kind.endsWith('torso')?0:.85,1,0)
  p.setNextKinematicTranslation(new V(.63,.878,0))
  if(kind==='swept-stand')m.setNextKinematicTranslation(position)
  world.step()
  assert(!capsule.isEnabled()&&canvas.__p0LocalRead().deferred===1)
  if(kind.startsWith('regular')||kind==='sensor')foreign.setTranslation(position)
  if(kind.startsWith('early'))old(foreign.handle,position.x,position.y,position.z)
  if(kind==='create-stand')create(.85)
  function take(){
   const x=query('passenger',capsule)
   return [x.benchSupported,x.standSupported,x.standingClear,x.torsoClear]
  }
  const before=canvas.__p0LocalRead()
  const live=take(),after=canvas.__p0LocalRead()
  world.updateSceneQueries()
  const reference=take()
  assert.deepEqual(reference,[true,true,!(kind.endsWith('stand')),!kind.endsWith('torso')])
  const mismatch=live.some((x,i)=>x!==reference[i])
  if(mode==='original'||!kind.startsWith('early'))assert(!mismatch)
  rows.push({mode,kind,live,reference,mismatch,age:before.age,builds:after.demand-before.demand,why:after.why})
  world.free()
 }
}
console.log(JSON.stringify({version:R.version(),benchHash:sha(base),isolatedHash:sha(tweak),rows},null,1))
