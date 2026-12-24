import {compilePrograms} from "./m04b-gles"
import {verifySeed} from "./m04b-memory"
import {editableSource} from "./m04b-editable"
import {compileRelief} from '../studio/forge/m04b-relief'
import {mountRelief} from '../src/cartography/m04b-lamina.local'
import {auditTile,viewsProof,resources} from './m04b-proof'
import recipe from '../studio/examples/m04b-lamina.json'
import * as T from 'three'
import {host} from './m04b-runtime'
import {armColdForge} from '../src/cartography/m02-forge-cold-cohort.local'
import {cellAt,underground} from '../src/cartography/cells'
import {waters} from '../src/cartography/water/map'
import {districts,studies} from '../src/cartography/active'
import assert from 'node:assert/strict'

type Host=Awaited<ReturnType<typeof host>>
const n=(x:number)=>+x.toFixed(6)
const V=T.Vector3
const route=[[-128,-91],[-121.8,-91],[-117,-92.2],[-113.8,-93.2],[-109.4,-93.3],[-105,-92],[-100,-91],[-92,-91],[-92,-96],[-92,-100.2],[-92,-104.8],[-92,-108.5]]
function registry(h:Host){
 const {m02Unified,m02TideShaft,m02RecoveredForge,m02UnifiedYard}=h.canvas.dataset
 const owner=JSON.parse(m02Unified!),shaft=JSON.parse(m02TideShaft!),forge=JSON.parse(m02RecoveredForge!),yard=m02UnifiedYard&&JSON.parse(m02UnifiedYard)
 assert.equal(owner.owners.length,3)
 assert.equal(forge.routable,false);assert.equal(forge.endBuffers,2);assert.equal(forge.regions,10)
 assert.equal(shaft.noPublicRouting,true)
 if(yard){assert.equal(yard.receiver.closed,true);assert.equal(yard.receiver.bufferEnabled,true);assert.equal(yard.receiver.bufferSolid,true);assert.equal(yard.receiver.authority,false);assert.equal(yard.routeGrant,false)}
 return {services:owner.owners.length,shaftClosed:shaft.noPublicRouting,forge,receiver:yard?.receiver??null}
}
function geometry(scene:T.Object3D){
 const mats=new Set<T.Material>(),buffers=new Set<T.BufferGeometry>(),texture=new Set<T.Texture>()
 let meshes=0,instances=0,instancedBatches=0,faces=0,pointLights=0,lods=0,vertices=0
 scene.traverse(o=>{
  if(o instanceof T.PointLight)pointLights++
  if(o instanceof T.LOD)lods++
  if(!(o instanceof T.Mesh))return
  const copies=o instanceof T.InstancedMesh?o.count:1
  if(o instanceof T.InstancedMesh){instancedBatches++;instances+=copies}
  for(const m of [o.material].flat()){mats.add(m);for(const x of Object.values(m))if(x instanceof T.Texture)texture.add(x)}
  buffers.add(o.geometry)
  meshes++;vertices+=copies*o.geometry.attributes.position.count;faces+=copies*(o.geometry.index?.count??o.geometry.attributes.position.count)/3
 })
 return {meshes,materials:mats.size,buffers:buffers.size,materialTextures:texture.size,instances,instancedBatches,
  residentFacesIncludingAllLODs:faces,residentVerticesIncludingAllLODs:vertices,pointLights,lods}
}
function samples(h:Host,sha:Function){
 const points=[]
 let legal=0
 for(const [x0,x1,z0,z1] of [[-125,-101,-100,-82],[-95,-89,-110,-94]]){
  for(let z=z0+.25;z<z1;z+=.5)for(let x=x0+.25;x<x1;x+=.5){
   const c=cellAt(x,z)
   if(!c||c.layer!=='L-1')continue
   const p=new V(x,c.floor(x,z),z),yes=h.phys.canStand(p)
   if(yes)legal++
   points.push([x,p.y,z,yes])
  }
 }
 const water=[[-84,-31,-178],[-84,-30,-175],[-84,-30,-181],[-75,-31,-175],[-69,-31,-178],[-84,-26,-160],[-112,-9.6,-96],[-92,-9.6,-100]]
 .map(([x,y,z])=>{const q=waters.sample({x,y,z},10.35,.02);return q?[q.body.id,q.depth]:null})
 assert(water.some(Boolean)&&water.some(v=>!v))
 return {legal,blocked:points.length-legal,sha:sha(JSON.stringify(points)),water}
}
function walk(h:Host,sha:Function){
 const {game,world,phys}=h,p=game.p,v=game.v
 const targets=route.map(([x,z])=>new V(x,cellAt(x,z)!.floor(x,z),z))
 p.copy(targets[0]);phys.warp(p)
 let steps=0,metres=0,maxFrame=0,loss=0,maxLoss=0,maxReload=0
 const history:number[][]=[],zones=new Set<string>(),stops=[]
 for(const t of [...targets.slice(1),...targets.slice(0,-1).reverse()]){
  let i=0
  for(;i<230;i++){
   const d=t.clone().sub(p);d.y=0
   if(d.length()<.04&&Math.abs(t.y-p.y)<.08&&phys.grounded)break
   const old=p.clone()
   d.multiplyScalar(Math.min(3.45/Math.max(d.length(),1e-9),30))
   v.x=d.x;v.z=d.z;v.y=Math.max(-4,v.y-9.81/60)
   game.time=++steps/60
   phys.move(p,v,game.time)
   const frame=old.distanceTo(p)
   maxFrame=Math.max(maxFrame,frame);metres+=frame
   loss=phys.grounded?0:loss+1;maxLoss=Math.max(maxLoss,loss)
   const c=underground(p)
   assert(c&&c.layer==='L-1'&&frame<.1&&loss<=8&&phys.capsule.isEnabled()&&!waters.sample(p,game.time,.02),'lost footing '+p.toArray())
   zones.add(c.id);history.push([...p.toArray(),Number(phys.grounded)])
  }
  assert(i<230,'route blocked '+t.toArray()+' at '+p.toArray())
  // Game stores a capsule with KCC skin and restores its supporting surface.
  const loc=world.locate(p,.25),q=world.restore(loc)
  const feet=p.clone(); feet.y=phys.surface(p.x,p.y,p.z)
  assert(q&&q.distanceTo(feet)<.002&&Math.abs(p.y-feet.y)<.035,'original support roundtrip '+JSON.stringify({p,q,feet}))
  maxReload=Math.max(maxReload,q.distanceTo(feet))
  stops.push({step:steps,xyz:p.toArray().map(n),zone:loc.region})
 }
 return {steps,metres:n(metres),maxFrameM:n(maxFrame),maxLoss,maxLocationRoundtripM:maxReload,stopCount:stops.length,
  sha:sha(JSON.stringify(history)),zones:[...zones],stops,history}
}
export async function run({web,sha}:{web:string,sha:Function}){
 const [,out,mode='off',atlas]=process.argv.slice(2)
 const h=await host(web)
 const {phys,scene,rock,plan,save,canvas,rail}=h
 const stamp=()=>({colliders:phys.world.colliders.len(),bodies:phys.world.bodies.len(),snapshot:sha(phys.world.takeSnapshot()),
  cartography:sha(JSON.stringify(districts)),syntheticSave:sha(JSON.stringify(save)),seals:registry(h)})
 const base=geometry(scene)
 const before=stamp()
 const sites=compileRelief(recipe,districts).sites.slice(0,mode==='off'?0:mode==='atrium'?1:2)
 const made=sites.length?mountRelief(scene,sites):null
 scene.updateMatrixWorld(true)
 const after=stamp()
 assert.deepEqual(after,before,'candidate changed authoritative data')
 const budget=made?resources(made):null
 if(process.env.M04B_GLES_RECEIPT){
   assert(made)
   compilePrograms(scene,made,process.env.M04B_GLES_RECEIPT)
 }
 const current=geometry(scene)
 assert.equal(base.pointLights,current.pointLights)
 const checks=samples(h,sha)
 armColdForge(phys,canvas)
 rail.tick(1/60)
 const seals=registry(h)
 assert(seals.receiver)
 const {history,stops,...motion}=walk(h,sha)
 const getCold=()=>((canvas as any).forgeColdReadOnly?.()??JSON.parse(canvas.dataset.m02ForgeCold!))
 const afterWalk=getCold()
 assert(afterWalk.buffersEnabled&&afterWalk.retained===52211)
 const additions=made?made.tiles.map((t,i)=>auditTile(h,t,sites[i],history,atlas,sha)):[]
 const views=viewsProof(h,made)
 const storage=verifySeed(h.world,stops)
 const afterVisualChecks=getCold()
 assert(afterVisualChecks.buffersEnabled&&afterVisualChecks.cold===afterWalk.cold)
 const world={id:'windstars',district:'windstars-underground-review',candidate:'R8 ON + M04-B dry wall visual trial',
  baseWeb:'72eaf861ab7037f0e7b4f7d47fc77b2d1f3f3343cebc7b6fa0c3bdb29be5e98d',lane:'M04-B',source:'2026-12-23 R8 + G04 / Three 0.180.0 / Rapier 0.17.3',
  assetRole:'visual only',collisionOwner:'original Physics. No added colliders or bodies.'}
 if(process.env.M04B_EDIT_SOURCE){
   assert(made&&mode==='paired')
   editableSource(process.env.M04B_EDIT_SOURCE,made,world,additions)
 }
 if(made){
   made.dispose()
   assert.deepEqual(geometry(scene),base)
 }
 const result={status:'NATIVE',world,budget,storage,afterWalk,afterVisualChecks,mode,scope:'Real WorldCore, R8 terrain and rail entry, Rapier 60 Hz movement. Synthetic storage, CPU DOM shell. No WebGL, UI, Android or player save.',
 unchangedOnMount:true,unmountRestoresInventory:true,host:{...before,geology:rock.userData.survey,receiver:seals.receiver},base,current,checks,walk:motion,stops,additions,views,
 actualDrawCalls:'NOT RUN',screenshots:'NOT RUN',android:'NOT RUN'}
 phys.world.free()
 return result
}
