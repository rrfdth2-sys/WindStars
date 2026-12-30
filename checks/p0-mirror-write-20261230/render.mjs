// Generate independent candidate geometry from the measured camera sequence.
// Only camera, animation uniforms and the scene draw list are used as a reference.
const trace=JSON.parse(read(process.argv[3])),reference=JSON.parse(read(process.argv[4]))
const frames=new Map(reference.map(v=>[v.i,v]))
const saved=new Set(),output=[]
let active
globalThis.__pointMap=m=>{active=m}
const probe={name:'observe-point-window',enforce:'pre',transform(source,id){
 if(!id.endsWith('/src/nature.ts'))return null
 assert.equal(sha(source),'5ce21918696aca8422e0d498dc2676e6870dda8907fb4727cb5fea0c511c7e86')
 const patched=read(process.argv[5],'utf8')
 assert.equal(sha(patched),'3412598b492b8588c24946b343554cb9034d1af32e7efbb8d210b91a2ce8fe4a')
 return {code:patched.replace('  const trial=', '  globalThis.__pointMap(tiles);const trial='),map:null}
}}
async function check({mod}){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,844/390,.07,950)
 const grass=(await mod('nature')).meadow(scene)
 let time=0
 for(let i=0;i<trace.length;i++){
  const [p,q,m]=trace[i]
  time+=(i<18?6:3)*(1/60)
  camera.position.fromArray(p);camera.quaternion.fromArray(q)
  camera.projectionMatrix.fromArray(m);camera.updateMatrixWorld(true)
  grass(p[0],p[2],2,p[1],1)
  assert.equal(active.size,49)
  if(!frames.has(i))continue
  const frame=frames.get(i),fr=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  const rows=[]
  for(const mesh of active.values()){
   const g=mesh.geometry
   if(!fr.intersectsObject(mesh)||!g.drawRange.count)continue
   const h=createHash('sha256'),buf=[]
   for(const name of ['position','tint','sway']){
    const a=g.attributes[name]
    h.update(JSON.stringify([name,a.itemSize,a.normalized,a.array.constructor.name]));h.update(a.array)
    buf.push(Buffer.from(a.array.buffer))
   }
   const k=h.digest('hex')
   if(!saved.has(k)){
    saved.add(k);write(local('pixels/'+k+'.bin'),Buffer.concat(buf))
   }
   rows.push([k,g.drawRange.count])
  }
  const mat=active.values().next().value.material
  const result={i,rows,time,eye:camera.position.toArray(),walker:frame.walker,view:camera.matrixWorldInverse.toArray(),projection:camera.projectionMatrix.toArray(),vs:mat.vertexShader,fs:mat.fragmentShader}
  assert.deepEqual(result,frame)
  output.push(result)
 }
 assert.equal(output.length,12)
 flush('poses-private.json',output)
 console.log('sampled',output.length,'poses with',saved.size,'distinct candidate geometry buffers')
}
await withHost(null,null,check,'field')
