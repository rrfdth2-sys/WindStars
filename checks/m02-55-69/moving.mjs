// A small independent Rapier unit fixture, never attached to the live map.
// Read only the checked-in predicate and the same body iterator as the private candidate.
import {readFileSync as read} from 'node:fs'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const root=resolve(process.argv[2]),load=createRequire(resolve(root,'coach/package.json'))
const T=load('three'),R=(await import(resolve(load.resolve('@dimforge/rapier3d-compat'),'../rapier.es.js'))).default,ts=load('typescript')
const src=read(new URL('m02-dry-step.ts',import.meta.url),'utf8')
const sha=b=>createHash('sha256').update(b).digest('hex')
const build=JSON.parse(read(resolve(root,'result.json')))
assert.equal(sha(src),build.changedSource['src/cartography/m02-dry-step.ts'])
const cut=(a,b)=>{const k=src.indexOf(a),j=src.indexOf(b,k);assert(k>=0&&j>k);return src.slice(k,j)}
const unit=cut('export function entersCorridor','export function point55')+
   cut(' const solid=',' const other=')+cut(' function motionSafe',' function clear(')
const text=ts.transpileModule(unit,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
const proof=Function('exports','R','V','up','phys','w',text+'\nreturn motionSafe')
await R.init()
const V=T.Vector3,w=new R.World({x:0,y:-9.81,z:0})
const {rail,seat,groups}=JSON.parse(read(new URL('arc.json',import.meta.url)))
const start=new V(...seat),end=new V(...groups.find(x=>x.lat===3.15).ground);end.y+=.015
const v=new V().lerpVectors(start,end,.5);v.y+=.89
const body=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...v.toArray()))
const capsule=w.createCollider(R.ColliderDesc.capsule(.56,.30),body)
const clear=proof({},R,V,new V(0,1,0),{body,capsule},w)
const records=[]
for(const [name,speed,high,r,kind,expected] of [
 ['incoming',12,0,.10,'ball',false],['reverse',-12,0,.10,'ball',true],
 ['overhead',12,12,.10,'ball',true],['crosses-within-one-step',770,0,.12,'box',false],
 ['sensor',12,0,.10,'sensor',true],['pending-target',0,0,.15,'kinematic',false],
 ['parked-outside',0,0,.25,'ball',true],['near-edge',4.84,0,.60,'box',false]
]){
 const kin=kind==='kinematic',dt=name==='crosses-within-one-step'?1/60:62/60
 const desc=kin?R.RigidBodyDesc.kinematicPositionBased():R.RigidBodyDesc.dynamic()
 const rb=w.createRigidBody(desc.setTranslation(v.x-6,v.y+high,v.z).setLinvel(speed,0,0))
 const col=w.createCollider((kind==='box'?R.ColliderDesc.cuboid(r,r,r):R.ColliderDesc.ball(r)).setSensor(kind==='sensor'),rb)
 if(kin)rb.setNextKinematicTranslation({x:v.x+6,y:v.y,z:v.z})
 const allowed=clear(start,end,dt)
 const reversed=clear(end,start,dt)
 assert.equal(allowed,expected,name)
 assert.equal(reversed,expected,name)
 records.push({name,speed,high,r,kind,dt,allowed,reversed})
 w.removeRigidBody(rb)
}
w.free()
console.log(JSON.stringify({test:'isolated real Rapier bodies, no map changes',predicate:sha(unit),source:sha(src),records},null,2))
