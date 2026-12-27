// Isolate the arrival ray. Run the unmodified 63 local index on a single
// disabled passenger and a flat fixture. No station membership is inferred.
import {R,T,root,req,digest} from './kit.mjs'
import {readFileSync as read,readdirSync as ls} from 'node:fs'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
const dir=resolve(process.argv[3])
const lines=ls(dir).filter(x=>/^steps-\d+\.local\.jsonl$/.test(x)).sort().map(k=>read(join(dir,k),'utf8')).join('')
assert.equal(digest(lines),'16d263e4d784e48d35e7be65374320449200db82f633084b972ed1992cb94c4f')
const steps=[null,...lines.trim().split('\n').map(s=>JSON.parse(s))]
const files=f=>read(join(root,f),'utf8')
const sealed=files('src/world/sealed-cells.ts'),ride=files('src/cartography/m02-world-ride.ts')
const section=(s,from,to)=>{const i=s.indexOf(from),j=s.indexOf(to,i+1);assert(i>0&&j>i);return s.slice(i,j)}
const src='export * from "./src/world/local-index";\n'+section(sealed,'type V=[','export const useSealedCells')+'\nexport {queryBounds};'
const m={exports:{}},rp='@dimforge/rapier3d-compat'
const out=req('esbuild').buildSync({stdin:{contents:src,resolveDir:root,loader:'ts'},bundle:true,platform:'node',target:'node22',format:'cjs',write:false,external:[rp,'three'],define:{'import.meta.env':JSON.stringify(JSON.parse(files('../result.json')).observed.effective)}})
Function('module','exports','require',out.outputFiles[0].text)(m,m.exports,n=>n===rp?R:req(n))
const {installLocalIndex,queryBounds}=m.exports,V=T.Vector3
const center=JSON.parse(files('studio/examples/m02/silver-ridge.route.json')).construction.stops[0].platform.center
const footSource=section(ride,'function stationFoot(','function seat(')
const compile=Function('R','V','world','floorHandles','up','down','shaft','standingSpawnClearanceM','upright','cargo','solid',req('esbuild').transformSync(footSource,{loader:'ts'}).code+'\nreturn stationFoot')
function run(observer){
 const w=new R.World({x:0,y:-9.81,z:0});w.timestep=1/60
 const pos=n=>{let [x,y,z]=steps[n].p;return new V(x,y+.86,z)}
 const b=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased()),cap=w.createCollider(R.ColliderDesc.capsule(.56,.3),b)
 const floor=w.createCollider(R.ColliderDesc.cuboid(3,.1,3).setTranslation(center[0],center[1]-.1,center[2]))
 const phys={world:w,body:b,capsule:cap,controller:w.createCharacterController(.012)},canvas={}
 const foot=compile(R,V,w,new Map([['test',new Set([floor.handle])]]),new V(0,1,0),new V(0,-1,0),true,.058,new T.Quaternion(),new R.Capsule(.545,.287),c=>c!==cap&&!c.isSensor()&&c.isEnabled())
 b.setTranslation(pos(10369),false);b.setNextKinematicTranslation(pos(10369));cap.setEnabled(false);w.step()
 installLocalIndex(phys,canvas,[{c:cap,radius:.86}],()=>true,queryBounds,undefined,undefined,{mine:()=>undefined,fail:assert.fail})
 const snap=()=>{const r=canvas.__p0LocalRead();return [r.age,r.demand,r.explicit,r.stepBuilds]}
 w.updateSceneQueries()
 for(let n=10370;n<10401;n++){
  assert.equal(steps[n].enabled,false)
  b.setNextKinematicTranslation(pos(n));w.step()
  if(observer)w.castRayAndGetNormal(new R.Ray(pos(n),new V(0,1,0)),4.9,true,undefined,undefined,cap)
 }
 const before=snap(),point=foot({center,id:'test'}),afterFoot=snap()
 assert(point);assert.equal(afterFoot[1]-before[1],observer?0:1)
 assert(point.distanceTo(new V(...steps[10401].p))<.01)
 b.setTranslation(pos(10401),false);b.setNextKinematicTranslation(pos(10401));cap.setEnabled(true)
 w.propagateModifiedBodyPositionsToColliders();w.updateSceneQueries();w.step()
 const released=snap();assert.equal(released[2]-afterFoot[2],1)
 w.free();return {observer,before,afterFoot,released}
}
console.log(JSON.stringify({scope:'Component only. Actual passenger path, one synthetic floor, no unrelated movers or solver regions. Observer mimics a 4.9 m unbounded ray.',order:['age','demand','explicitIncludingDemand','stepBuilds'],cases:[run(false),run(true)]},null,2))

