
// Offline observer using actual map registration and original meadow generation only.
const input=JSON.parse(here('inputs.json')),qOrder=[2,0,1,3],ctx=new WeakMap(),hasMask=new WeakMap()
const once=(s,x,y)=>{assert.equal(s.split(x).length,2,x);return s.replace(x,()=>y)}
globalThis.__vis11={bind:(s,m)=>ctx.set(s,m),mark:(g,m)=>hasMask.set(g,!!m)}
const probe={name:'grass-visibility',enforce:'pre',transform(source,id){
 if(!id.endsWith('/src/nature.ts'))return null
 assert.equal(sha(source),'5ce21918696aca8422e0d498dc2676e6870dda8907fb4727cb5fea0c511c7e86')
 const reg='globalThis.__vis11.bind(scene,tiles);',observe='globalThis.__vis11.mark(g,groups);'
 let s=once(source,'  const crag =','  '+reg+'const crag =')
 s=once(s,'    scene.add(mesh);','    '+observe+'scene.add(mesh);')
 assert.equal(s.replace(reg,'').replace(observe,''),source)
 return {code:s,map:null}
}}
const V=T.Vector3,identity=new T.Matrix4(),digestCache=new WeakMap(),originalDraws=new Set()
const sums={measuredGrids:0,observedVertices:0,masked:0,directPriorBuffers:0,maxSway:0,maxLocalOffset:0,minStaticY:Infinity,minDisplacedFloor:Infinity,shader:'',checks:0,originalRouteDigests:0,arrivalDigests:0,mirrorPasses:0,shadowSubmissions:0}
function dataOf(k,mesh){
 const g=mesh.geometry,mat=mesh.material
 assert(!g.index&&mesh.visible&&mat.visible&&mat.side===T.DoubleSide&&mat.isShaderMaterial&&mat.depthWrite&&mat.depthTest&&!mat.transparent)
 assert(mesh.frustumCulled&&mesh.layers.mask===1&&!mesh.castShadow&&!mesh.receiveShadow&&mesh.matrixWorld.equals(identity))
 assert.equal(g.drawRange.start,0);assert(hasMask.has(g))
 let v=digestCache.get(g)
 if(v)return v
 const [x,z]=k.split(',').map(Number)
 const h=createHash('sha256')
 let bytes=0
 for(const [name,a]of Object.entries(g.attributes)){
  assert(a.array instanceof Float32Array)
  h.update(JSON.stringify([name,a.itemSize,a.normalized,a.array.constructor.name]));h.update(a.array)
  bytes+=a.array.byteLength
 }
 const pos=g.attributes.position,w=g.attributes.sway
 const box=new T.Box3()
 for(let i=0;i<pos.count;i++){
  const xx=pos.getX(i),y=pos.getY(i),zz=pos.getZ(i),f=w.getX(i)
  const over=Math.max(0,Math.abs(xx-x*10-5)-5,Math.abs(zz-z*10-5)-5)
  if(!(f>=0&&f<=1&&over<.411&&y>=.5&&y-.58*f>0))throw Error('vertex outside derived bound')
  sums.maxSway=Math.max(sums.maxSway,f);sums.maxLocalOffset=Math.max(sums.maxLocalOffset,over)
  sums.minStaticY=Math.min(sums.minStaticY,y);sums.minDisplacedFloor=Math.min(sums.minDisplacedFloor,y-.58*f)
 }
 if(pos.count){
  box.setFromBufferAttribute(pos)
  box.min.add(new V(-.8,-.6,-.8));box.max.add(new V(.8,.01,.8))
  assert(box.min.x>x*10-2&&box.min.z>z*10-2&&box.min.y>-1&&box.max.x<x*10+12&&box.max.z<z*10+12)
 }
 const shader=sha(JSON.stringify([mat.vertexShader,mat.fragmentShader,mat.side,Object.keys(mat.uniforms)]))
 if(!sums.shader)sums.shader=shader
 assert.equal(shader,sums.shader)
 sums.masked+=+hasMask.get(g);sums.measuredGrids++;sums.observedVertices+=pos.count
 v={bytes,digest:h.digest('hex'),box};digestCache.set(g,v)
 return v
}
function checkGeometry(scene,map,fr){
 const h=createHash('sha256'),p=createHash('sha256')
 let seen=0,bytes=0,triangles=0,inside=0,visibleTri=0
 for(const [key,m]of map){
  assert.equal(m.parent,scene)
  const g=m.geometry,v=dataOf(key,m)
  if(!seen)h.update(JSON.stringify([m.material.vertexShader,m.material.fragmentShader,m.material.side,Object.keys(m.material.uniforms)]))
  const count=Math.min(g.drawRange.count,g.attributes.position.count),hit=fr.intersectsObject(m)
  if(hit){inside++;visibleTri+=count/3;p.update(JSON.stringify([key,v.digest,count]))}
  h.update(JSON.stringify([key,v.digest,g.drawRange.start,count,hit,m.layers.mask,m.renderOrder,m.matrixWorld.elements]))
  bytes+=v.bytes;triangles+=count/3;seen++
 }
 return {seen,bytes,triangles,inside,visibleTri,digest:h.digest('hex'),visible:p.digest('hex')}
}
function camera(p,turn=0,pitch=.115,fov=53){
 const c=new T.PerspectiveCamera(fov,844/390,.07,950)
 c.position.fromArray(p);c.rotation.set(-pitch,-turn,0,'YXZ');c.layers.enable(1)
 return c
}
const poseList=[],bins=new Set()
function sampleImage(id,c,s,fr,map,detail,viewer,time,old){
 const rows=[],skip=[],onlyMirror=[],m=map.values().next().value.material
 for(const [k,mesh]of map){
   const g=mesh.geometry,d=detail.get(k)
   if(!fr.intersectsObject(mesh)||!g.drawRange.count)continue
   const key=dataOf(k,mesh).digest
   if(!bins.has(key)){
     const b=Buffer.concat(['position','tint','sway'].map(k=>Buffer.from(g.attributes[k].array.buffer)))
     write(local('pixels/'+key+'.bin'),b);bins.add(key)
   }
   const item=[key,g.drawRange.count]
   rows.push(item)
   if(!(d.cm||d.cr||d.mask))skip.push(item)
   if(!d.drawMain&&d.drawReflect)onlyMirror.push(item)
 }
 const pose={rows,time,eye:c.position.toArray(),walker:viewer,view:c.matrixWorldInverse.toArray(),projection:c.projectionMatrix.toArray(),vs:m.vertexShader,fs:m.fragmentShader}
 if(old){
   assert.deepEqual({i:old.i,...pose},old)
   for(const [key,n]of rows)if(!originalDraws.has(key)){
     assert(read(join(process.argv[3],'pixels',key+'.bin')).equals(read(local('pixels/'+key+'.bin'))))
     originalDraws.add(key)
   }
 }
 poseList.push({...pose,id,pass:s,skip,onlyMirror})
}
function audit(scene,sky,grass,c,q,kind,i,previous,ref,image,viewpoint,time){
 const v=viewPair(sky,scene,c,q),r=q+1
 const before=performance.now(),w=spectrum(v,c,r),after=performance.now()
 const m=ctx.get(scene)
 // All reference windows are materialized. No decisions about actual generation are made here.
 const changing=previous===null||!previous.has(w[0].k)||!previous.has(w.at(-1).k)
 if(changing)grass(c.position.x,c.position.z,q,c.position.y,c.zoom)
 assert.equal(m.size,w.length)
 const detail=new Map()
 let mainTri=0,reflectTri=0
 for(const d of w){
  const obj=m.get(d.k);assert(obj&&obj.parent===scene)
  const g=obj.geometry,vv=dataOf(d.k,obj)
  const n=Math.min(g.drawRange.count,g.attributes.position.count)
  assert.equal(n%3,0)
  d.mask=!!hasMask.get(g);d.count=n>0;d.sphere=v.main.intersectsObject(obj)
  d.reflected=!!v.mirror&&v.mirror.intersectsObject(obj)
  d.drawMain=d.sphere&&d.count;d.drawReflect=d.reflected&&d.count
  d.boxMain=d.drawMain&&v.main.intersectsBox(vv.box)
  d.boxReflect=d.drawReflect&&v.mirror.intersectsBox(vv.box)
  mainTri+=d.drawMain?n/3:0;reflectTri+=d.drawReflect?n/3:0
  d.keep=d.cm||d.cr||d.mask
  d.draw=d.drawMain||d.drawReflect
  detail.set(d.k,d)
 }
 if(ref){
  const x=checkGeometry(scene,m,v.main)
  if(JSON.stringify(x)!==JSON.stringify(ref)){
    flush('mismatch.json',{kind,i,x,ref});assert.deepEqual(x,ref)
  }
  if(kind==='route')sums.originalRouteDigests++
  else sums.arrivalDigests++
 }
 if(image){
  const old=kind==='route'?input.views.find(e=>e.i===i):undefined
  sampleImage(kind+'-'+i,c,'main',v.main,m,detail,old?.walker??viewpoint,old?.time??time,old)
  if(v.mirror)sampleImage(kind+'-'+i,v.cam,'mirror',v.mirror,m,detail,old?.walker??viewpoint,old?.time??time)
 }
 sums.checks++;sums.mirrorPasses+=+!!v.mirror
 return {k:kind,q,i,mirror:!!v.mirror,us:(after-before)*1000,mainTri,reflectTri,w,changed:changing}
}

function maskWitness(nature,origin,actual){
 // Two ordinary, separate grass scenes. One has a resident grid, the other has no grid yet.
 const d=actual.w.find(x=>!x.keep&&!x.draw&&x.count)
 assert(d)
 const s=new T.Scene(),g=nature.meadow(s),empty=new T.Scene()
 nature.meadow(empty)
 g(origin.x,origin.z,2,origin.y,1)
 const tiles=ctx.get(s),before=tiles.get(d.k),full=dataOf(d.k,before),n=before.geometry.drawRange.count
 assert(n>0&&!hasMask.get(before.geometry))
 const bounds=[d.x*10+.01,d.z*10+.01,d.x*10+9.99,d.z*10+9.99]
 let absent=0,resident=0
 const no=nature.reserveMeadow(empty,{bounds,contains(){absent++;return true}})
 assert.equal(no.inspect().length,0);no.release()
 const yes=nature.reserveMeadow(s,{bounds,contains(){resident++;return true}})
 const receipt=yes.inspect()
 assert.equal(receipt.length,1);assert.equal(receipt[0].removed,resident);assert(resident>0)
 const maskedDraw=tiles.get(d.k).geometry.drawRange.count
 assert(receipt[0].after===tiles.get(d.k).geometry.attributes.position.count)
 assert(maskedDraw>=0&&maskedDraw<=receipt[0].after&&maskedDraw<n)
 assert(receipt[0].kept+resident===receipt[0].generated)
 yes.release();assert.equal(yes.inspect().length,0)
 const now=tiles.get(d.k),check=dataOf(d.k,now)
 assert.equal(full.digest,check.digest);assert.equal(now.geometry.drawRange.count,n)
 const bad={bounds,contains(){throw Error('test mask fault')}}
 assert.throws(()=>nature.reserveMeadow(s,bad),/test mask fault/)
 assert.equal(tiles.get(d.k),now)
 const ignored=nature.reserveMeadow(empty,bad);ignored.release()
 const {key,...rest}=receipt[0]
 return {offscreen:true,absentCalls:absent,residentCalls:resident,absentReceipts:0,residentReceipts:receipt.length,summary:rest,maskedDraw,restoredDraw:n,
    maskRollbackResident:true,absentPredicateNeverCalled:true,originalGeometryRestored:true}
}
async function run({mod,nature,sky,scene,grass,canvas,book,handle}){
 const protect=()=>{const s=canvas.__p0SealedRead();assert(!s.fallback&&s.buffers.length===2&&s.buffers.every(Boolean)&&!book.data.position&&!handle.mounted()&&!handle.busy());return s.steps}
 const start=protect(),output=[],strata=await mod('world/strata')
 assert.equal(T.REVISION,'180')
 const shots=new Map(input.views.map(r=>[r.i,r]))
 const rec=data=>{
  let f=56
  return data.dt.map((dt,i)=>{
    f=T.MathUtils.damp(f,53,6,dt)
    return i<16?null:camera(data.positions[i-16],0,.115,f)
  }).slice(16)
 }
 const landing=input.orig.map(rec)
 const atEyes=(d)=>{
   const row=strata.sections
   for(let j=1;j<row.length;j++)if(d<=row[j][0]){
     const [a,h]=row[j-1],[b,k]=row[j]
     return h+(k-h)*(d-a)/(b-a)+1.46
   }
   throw Error('range')
 }
 const ramp=[87,78,74,70,66,62,60,59,58,57,56,54,52,50,48,46,44,42,40,39,38,37]
 const shaft=input.shaft,[ax,ay,az]=shaft.center
 const yaw=Math.atan2(shaft.forward[0],-shaft.forward[2])
 let witness
 for(const q of qOrder){
  sky.quality(q)
  assert.equal(sky.sun.shadow.mapSize.width,[512,1024,1536,2048][q])
  let prev=null
  const add=(c,k,i,ref,photo=false,walker=[0,0,0],time=1.5)=>{
   const row=audit(scene,sky,grass,c,q,k,i,prev,q===2?ref:null,q===2&&photo,walker,time)
   output.push(row)
   prev=new Set(row.w.map(x=>x.k))
   return row
  }
  for(const [i,[p,quat,mat]]of input.cameras.entries()){
   const c=camera(p)
   c.quaternion.fromArray(quat);c.projectionMatrix.fromArray(mat);c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
   add(c,'route',i,input.geo[i],shots.has(i))
  }
  for(let j=0;j<2;j++)for(let i=0;i<2;i++){
    const c=landing[j][i],from=input.orig[j]
    const z=add(c,'landing',j*2+i,from.geo[i],j===0&&i===0,from.actor[i])
    if(q===2&&j===0&&i===0)witness=maskWitness(nature,c.position,z)
  }
  // Stress poses use the existing free camera tilt and horizontal input gains.
  const pivot=(p,h,v,f)=>camera(p,.005*h,.115+.004*v,f)
  const eye=input.orig[0].positions[1],fov=landing[0][1].fov
  for(const [i,[dx,dy]]of [[0,0],[0,-60],[0,-120],[0,-210],[0,-320],[628,-210],[628,0],[0,0]].entries()){
   add(pivot(eye,dx,dy,fov),'look',i,null,[1,3,5].includes(i),input.orig[0].actor[1],i+.25)
  }
  for(const [i,d]of ramp.entries()){
   const c=camera([strata.mineX,atEyes(d),-d],Math.PI,-.21)
   add(c,'mouth',i,null,[8,9,20].includes(i))
  }
  for(const [i,y]of shaft.levels.entries()){
   add(camera([ax,y+1.46,az],yaw,-.20),'shaft',i,null,[0,4,8].includes(i))
  }
  for(const [i,dx]of [0,628,0].entries())add(pivot(input.cameras[0][0],dx,0,53),'reverse',i,null,i!==2)
  console.log('quality',q,'observations',output.length,'baseline matches',sums.originalRouteDigests,sums.arrivalDigests)
 }
 assert.equal(start,protect());assert.equal(sums.originalRouteDigests,182);assert.equal(sums.arrivalDigests,4)
 sums.directPriorBuffers=originalDraws.size
 assert.equal(originalDraws.size,34)
 flush('samples.json',output)
 flush('exposures.json',poseList)
 flush('audit.json',{sums,witness,stepsChanged:0,guards:true,grassOnly:true,web:false,android:false,optimization:false,levels:shaft.levels.map(y=>+(y-ay).toFixed(6)),mouthStations:ramp})
 console.log('PASS visibility',JSON.stringify(sums),'masks',witness.residentCalls,'poses',poseList.length)
}
await withHost(null,null,run,'tour')
