// Reproduce only the initial foot ray of index 69 from the previous run. No movement.
import {createRequire} from 'node:module'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const [H,out]=process.argv.slice(2).map(x=>resolve(x)),src=join(H,'candidate/source')
const req=createRequire(join(src,'package.json')),ts=req('typescript'),T=req('three')
const sha=x=>createHash('sha256').update(x).digest('hex')
const lib=join(src,'node_modules/@dimforge/rapier3d-compat/rapier.es.js')
assert.equal(sha(read(lib)),'e0f7783dae9d3d175ec62c0cafdad84261d8c64c5f7da6ae5b24e858cf9ab759')
const R=(await import(pathToFileURL(lib))).default
await R.init();assert.equal(R.version(),'0.17.3')

const V=T.Vector3,Q=T.Quaternion
assert.equal(sha(read(join(H,"A1/proof.json"))),"2f5d0833fa1c8d7a25f514b69626453a75e8687b7d461444e36a67e6d2adb559")
assert.equal(sha(read(join(H,"route1/items.json"))),"2c280427ef57f3258ffc3b7f0305b4e8dceab35b5595e8f495ec4c6b5842a42d")
const open=n=>JSON.parse(read(join(H,n)))
const members=open('route1/items.json').filter(x=>x.loc.endsWith('m02-transfer-native-fixture.ts:44')&&x.motion==='fixed')
assert.equal(members.length,1175)
const orig=open('A1/proof.json').parts,proxy=open('B/proof.json').parts
assert.equal(orig.length,276);assert.equal(proxy.length,14)
const flat=v=>JSON.stringify(v)
const replacement=new Map(orig.map(x=>[flat(x.p),x.k]))
function assemble(change){
 const w=new R.World({x:0,y:-9.81,z:0}),labels=new Map(),used=new Set()
 w.timestep=1/60
 for(const item of members){
  assert.equal(item.shape,'Cuboid');assert.deepEqual(item.tags,[4294967295,4294967295,15,0,0,0,0,.5,0,0,0])
  const k=change&&item.meta[0]==='bed'?replacement.get(flat(item.p)):undefined
  if(k!==undefined&&used.has(k))continue
  let {p,Q:q,half}=item
  if(k!==undefined){const next=proxy.find(x=>x.k===k);p=next.p;q=next.q;half=next.half;used.add(k)}
  const c=w.createCollider(R.ColliderDesc.cuboid(...half).setTranslation(...p).setRotation(new Q(...q)))
  labels.set(c.handle,item.meta.slice(0,2))
 }
 w.updateSceneQueries();assert.equal(w.colliders.len(),change?913:1175)
 return {w,labels}
}

const {w}=assemble(false),index=69
const n=index-32, j=Math.floor(n/6)*2,d=[-.8,0,.8][Math.floor(n%6/2)],sign=n%2?-1:1
const row=orig.filter(v=>v.k===j),u=row[0],e=row.at(-1),v=new V(...u.p),q=new V(...e.p).sub(v),len=q.length()
q.normalize()
const pp=v.clone().addScaledVector(q,sign===1?.2:len-.2).addScaledVector(new V(-q.z,0,q.x),d)
const hit=w.castRayAndGetNormal(new R.Ray({...pp,y:pp.y+2},{x:0,y:-1,z:0}),3,true)
assert(hit)
pp.y+=2-hit.timeOfImpact+.014
const gap=Math.abs(.62-w.castRay(new R.Ray({...pp,y:pp.y+.62},{x:0,y:-1,z:0}),1.3,true).timeOfImpact)
const inside=!!w.intersectionWithShape({...pp,y:pp.y+.86},{x:0,y:0,z:0,w:1},new R.Capsule(.56,.30))
assert(inside&&Math.abs(gap-.0139995861)<.00001)
console.log(JSON.stringify({index,j,d,sign,foot:pp.toArray(),gap,inside}))
