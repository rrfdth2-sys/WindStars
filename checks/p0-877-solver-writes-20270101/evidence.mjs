// Outside all timed intervals. No gameplay mutation, no global query or boot bypass.
import {writeFileSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const hash=b=>createHash('sha256').update(b).digest('hex')
const repr=(k,v)=>ArrayBuffer.isView(v)?[v.constructor.name,v.byteLength,hash(new Uint8Array(v.buffer,v.byteOffset,v.byteLength))]:v
const digest=x=>hash(JSON.stringify(x,repr))
const vec=p=>[p.x,p.y,p.z]
const quat=q=>[q.x,q.y,q.z,q.w]
const tags=c=>[c.collisionGroups(),c.solverGroups(),c.activeCollisionTypes(),c.activeEvents(),c.activeHooks(),+c.isSensor(),c.contactSkin(),c.friction(),c.restitution(),c.frictionCombineRule(),c.restitutionCombineRule()]
export async function proof(st,members,ref,out,B){
 const {canvas,scene,phys,Rap:R}=st,w=phys.world
 const read=()=>[canvas.__p0SealedRead(),canvas.__p0SolverRead(),phys.center]
 const before=read()
 const all=[...new Set([...members,...Array.from(phys.chunks.values()).flat()].filter(c=>w.colliders.get(c.handle)===c))]
 const blob=readFileSync(join(ref,'items.json'))
 assert.equal(hash(blob),'2c280427ef57f3258ffc3b7f0305b4e8dceab35b5595e8f495ec4c6b5842a42d')
 const items=JSON.parse(blob)
 const yard=items.filter(v=>v.loc.endsWith('m02-transfer-native-fixture.ts:44')&&v.meta?.[0]==='bed')
 const rows=new Map(),straight=[],kept=[],results={}
 for(const v of yard){
  const key=v.meta[1]+'/'+v.meta[2]
  if(!rows.has(key))rows.set(key,[])
  rows.get(key).push(v)
 }
 for(const row of rows.values()){
  if(row.length>=2&&row.every(v=>v.Q.every((x,i)=>x===row[0].Q[i])&&v.p[1]===row[0].p[1]))straight.push(row)
  else kept.push(...row)
 }
 const lookup=new Map(straight.flatMap((row,k)=>row.map(v=>[JSON.stringify(v.p),k])))
 const ids=new Map(all.map((c,i)=>[c.handle,i])),beds=new Set(),fixed=[],other=[],enabled=[],geometry=[]
 const actual=straight.map(()=>[]),parts=[],stage=before[0],solver=before[1]
 for(const c of all){
  const t=c.shapeType(),p=vec(c.translation()),q=quat(c.rotation()),par=c.parent(),flags=tags(c)
  if(c.isEnabled())enabled.push(c)
  let k
  if(!par&&t===R.ShapeType.Cuboid){
   const half=vec(c.halfExtents())
   if(!B)k=lookup.get(JSON.stringify(p))
   else if(half[0]>2){
    k=straight.findIndex(row=>row[0].half[1]===half[1]&&row[0].half[2]===half[2]&&row[0].p.every((x,i)=>Math.abs((x+row.at(-1).p[i])*.5-p[i])<.0001))
    if(k<0)k=undefined
   }
   if(k!==undefined){
    const v=straight[k][0]
    if(v.half[1]===half[1]&&v.half[2]===half[2]){
     beds.add(c.handle);actual[k].push(c)
     parts.push({k,p,q,half,flags,enabled:c.isEnabled()})
     continue
    }
   }
  }
  const key=digest([par?.handle??null,t,c.shape,p,q,c.isEnabled(),flags])
  if(!par)fixed.push(key)
  other.push(key)
 }
 const pairCounts={pairs:0,withBed:0,manifold:0,withBedRows:0,withRows:0,contactRows:0}
 const saved=[]
 for(const c of all)w.narrowPhase.contactPairsWith(c.handle,h=>{
  if(ids.get(c.handle)<ids.get(h))saved.push([c.handle,h])
 })
 for(const [i,j]of saved){
  const yes=beds.has(i)||beds.has(j)
  pairCounts.pairs++
  if(yes)pairCounts.withBed++
  let rows=0
  w.narrowPhase.contactPair(i,j,m=>{pairCounts.manifold++;rows+=m.numSolverContacts()})
  pairCounts.contactRows+=rows
  if(rows){pairCounts.withRows++;if(yes)pairCounts.withBedRows++}
 }
 const names=new Set(yard.map(v=>v.meta[1]))
 let meshes=0,instances=0
 scene.traverse(o=>{
  if(!o.isMesh||!(o.name.startsWith('m02.ridge-tide.exchange.fixed-track.region.')||names.has(o.name)))return
  const a=o.geometry,g=Object.entries(a.attributes).map(([k,t])=>[k,t.array,t.itemSize,t.normalized])
  const mat=(Array.isArray(o.material)?o.material:[o.material]).map(m=>[m.type,m.color?.toArray(),m.name,m.opacity,m.transparent,m.depthWrite,m.side,m.visible,m.map?.name])
  meshes++;instances+=o.isInstancedMesh?o.count:1
  geometry.push(digest([o.name,o.position.toArray(),o.quaternion.toArray(),o.scale.toArray(),o.visible,o.castShadow,o.receiveShadow,o.layers.mask,
    o.renderOrder,o.frustumCulled,o.instanceMatrix?.array,o.instanceColor?.array,a.index?.array,g,mat]))
 })
 const diagnostics={registered:all.length,enabled:enabled.length,solver:enabled.length-solver.masked,original:yard.length,edges:straight.length/2,unchangedCurved:kept.length,
  altered:parts.length,perLane:actual.map(x=>x.length),disabled:parts.filter(p=>!p.enabled).length,semantics:parts.every(p=>digest(p.flags)===digest(straight[p.k][0].tags)),
  fixed:fixed.length,others:other.length,fixedHash:digest(fixed.sort()),otherHash:digest(other.sort()),meshes,instances,renderHash:digest(geometry),
  pairCounts,noWrites:digest(before)===digest(read()),count:w.colliders.len(),active:stage.active}
 writeFileSync(join(out,'proof.json'),JSON.stringify({diagnostics,parts})+'\n',{flag:'wx'})
 console.log('checked',diagnostics.registered,diagnostics.solver,parts.length,meshes,diagnostics.noWrites)
 return diagnostics
}
