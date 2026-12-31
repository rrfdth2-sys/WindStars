// Optional read-only registration check. No installation. The only pose input is an
// actual native.mjs recording. Raw skinned vertex arrays stay local to the private test.
import {readFileSync as read} from 'node:fs'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const [D,base,game]=process.argv.slice(2).map(x=>resolve(x))
const hash=a=>createHash('sha256').update(a).digest('hex')
const core=join(base,'node_modules/three/build/three.core.js')
assert.equal(hash(read(core)),'eb077d2417f61d3e6d9264c317cabc4ea35769ed6b0ab533067292a550784c20')
const {Vector3:V,Triangle,Ray}=await import(pathToFileURL(core))
const stone=JSON.parse(read(join(game,'coach/src/cartography/world.json'))).features.filter(x=>x.id==='meadow-stone')
assert.equal(stone.length,1)
const f=stone[0],o=new V(...f.points[0].slice(0,3))
const glb=read(join(game,'CloudBrook-Private/web/scenery.glb'))
assert.equal(hash(glb),'b5de759d07ade14caf8d92b6ad65337afbaf355716fd659b2b14836ff75a6ed7')
const len=glb.readUInt32LE(12),g=JSON.parse(glb.toString('utf8',20,20+len)),bin=glb.subarray(28+len)
const model=g.nodes.find(n=>n.name===f.model),prim=g.meshes[model.mesh].primitives[0]
const attr=g.accessors[prim.attributes.POSITION],idx=g.accessors[prim.indices]
const data=a=>g.bufferViews[a.bufferView],offset=a=>(data(a).byteOffset??0)+(a.byteOffset??0)
assert.equal(attr.componentType,5126);assert([5123,5125].includes(idx.componentType))
const points=Array.from({length:attr.count},(_,i)=>{
 const p=offset(attr)+i*(data(attr).byteStride??12)
 return new V(bin.readFloatLE(p),bin.readFloatLE(p+4),bin.readFloatLE(p+8))
  .multiplyScalar(f.scale).applyAxisAngle(new V(0,1,0),f.yaw*Math.PI/180).add(o)
})
const index=i=>idx.componentType===5123?bin.readUInt16LE(offset(idx)+2*i):bin.readUInt32LE(offset(idx)+4*i)
const faces=[]
for(let i=0;i<idx.count;i+=3)faces.push(new Triangle(points[index(i)],points[index(i+1)],points[index(i+2)]))
assert.equal(faces.length,522)
const round=a=>Number.isFinite(a)?Math.round(1e5*a)/1e5:null
const results={mesh:hash(glb),triangles:faces.length}
const near=new V(),hit=new V(),ray=new Ray(new V(),new V(0,-1,0))
function evaluate(points){
 let closest=Infinity,clear=Infinity,count=0,penetrating=0,deepest=0,above=0
 for(const xyz of points){
  const p=new V(...xyz)
  let best=Infinity
  ray.origin.set(p.x,23,p.z)
  const heights=[]
  for(const t of faces){
   t.closestPointToPoint(p,near)
   best=Math.min(best,p.distanceToSquared(near))
   if(ray.intersectTriangle(t.a,t.b,t.c,false,hit))heights.push(hit.y)
  }
  best=Math.sqrt(best);closest=Math.min(best,closest)
  if(heights.length){
   count++
   clear=Math.min(clear,p.y-Math.max(...heights))
   const crosses=new Set(heights.filter(y=>y>p.y).map(y=>Math.round(y*1e7)))
   if(crosses.size%2){penetrating++;deepest=Math.max(deepest,best)}
   else if(!crosses.size)above++
  }
 }
 return {n:points.length,minDistance:round(closest),projected:count,above,insideSamples:penetrating,maxInward:round(deepest),minHeightVsUpper:round(clear)}
}
for(const arm of ['early','normal']){
 const folder=join(D,arm)
 const pose=read(join(folder,'private-poses.json')),clouds=JSON.parse(pose)
 const raw=read(join(folder,'raw.jsonl')),meta=JSON.parse(read(join(folder,'native.json')))
 assert.equal(hash(raw),meta.hash)
 const support=raw.toString().trim().split('\n').map(JSON.parse).find(v=>v[0]==='support')[1]
 assert.equal(support.cloudHash,hash(pose))
 const list=[]
 for(let i=0;i<clouds.length;i+=2){
  const [tick,a]=clouds[i],[same,b]=clouds[i+1]
  assert.equal(tick,same);assert.equal(tick,support.measurements[i/2][0])
  assert.equal(a.length,1414);assert.equal(b.length,1414)
  list.push([tick,evaluate(a),evaluate(b)])
 }
 results[arm]={hash:hash(pose),boots:list}
}
console.log(JSON.stringify(results,null,1))
