// Offline candidate. Only the opaque stationary furniture emitted in three
// caverns.ts loops is supplied here. A renderer without WEBGL_multi_draw keeps A.
export function prepareFixtures(T, entries, canMultiDraw) {
 if(canMultiDraw !== true || entries.length!==84)return null
 const root=entries[0].object.parent
 if (!root || !root.isGroup || root.userData.dynamic || root.isLOD) return null
 const groups=new Map(),seen=new Set(),v=new T.Vector3()
 const counts={lamp:0,ring:0,crest:0}
 const mats=new Set()
 for(const {role,object:o} of entries){
  const m=o.material,g=o.geometry
  if(!Object.hasOwn(counts,role)||seen.has(o)||o.parent!==root||!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||
    !o.visible||!o.castShadow||!o.receiveShadow||!o.frustumCulled||o.renderOrder!==0||o.layers.mask!==1||
    o.children.length||o.userData.dynamic||Object.hasOwn(o,'onBeforeRender')||Object.hasOwn(o,'onBeforeShadow')||
    Object.hasOwn(o,'onAfterRender')||Object.hasOwn(o,'onAfterShadow')||o.customDepthMaterial||o.customDistanceMaterial||
    !m.isMeshBasicMaterial||!m.visible||m.opacity!==1||m.alphaTest||m.alphaHash||m.side!==T.FrontSide||!m.depthTest||!m.depthWrite||
    m.transparent||m.map||m.vertexColors||m.wireframe||m.polygonOffset||m.stencilWrite||
    o.morphTargetInfluences||Object.keys(g.morphAttributes).length||g.drawRange.start!==0||g.drawRange.count!==Infinity||
    g.isInstancedBufferGeometry||Object.values(g.attributes).some(a=>a.isInterleavedBufferAttribute))return null
  if(g.type!==({lamp:'CylinderGeometry',ring:'TorusGeometry',crest:'OctahedronGeometry'})[role])return null
  if(!o.matrix.elements.every(Number.isFinite)||!(o.matrix.determinant()>0))return null
  // Confirm identical raw topology, not just matching primitive names.
  const id=role+'/'+m.id+'/'+Math.floor(-o.position.z/16)
  const bin=groups.get(id)??{members:[],geometry:g,box:new T.Box3()}
  const ref=bin.geometry
  const equal=(a,b)=>a===b||!!(a&&b&&a.itemSize===b.itemSize&&a.normalized===b.normalized&&a.gpuType===b.gpuType&&
    a.array.constructor===b.array.constructor&&a.array.length===b.array.length&&a.array.every((x,j)=>Object.is(x,b.array[j])))
  if(!equal(ref.index,g.index)||Object.keys(ref.attributes).length!==Object.keys(g.attributes).length||
     !Object.keys(ref.attributes).every(n=>equal(ref.attributes[n],g.attributes[n])))return null
  bin.box.expandByPoint(o.position);bin.box.getSize(v)
  if(Math.max(v.x,v.y,v.z)>16)return null
  mats.add(m);seen.add(o);counts[role]++;bin.members.push(o);groups.set(id,bin)
 }
 if(counts.crest!==40||counts.ring!==14||counts.lamp!==30||groups.size!==12||mats.size!==2)return null
 const prepared=[],replace=new Map(),slots=new Map()
 const PV=new T.Matrix4(),frustum=new T.Frustum(),local=new T.Sphere(),scratch=new T.Matrix4()
 let bytes=0,matrixBytes=0,remapBytes=0,commands=0,maxDrift=0
 for(const {members,geometry:g} of groups.values()){
  const k=members.length
  const b=new T.BatchedMesh(k,g.attributes.position.count,g.index?.count??0,members[0].material)
  b.castShadow=b.receiveShadow=true
  b.perObjectFrustumCulled=false
  b.sortObjects=false
  b.matrixAutoUpdate=false
  const geometryId=b.addGeometry(g),spheres=[],matrices=[]
  const bounds=new T.Sphere().makeEmpty()
  for(const o of members){
   const slot=b.addInstance(geometryId)
   b.setMatrixAt(slot,o.matrix)
   b.getMatrixAt(slot,scratch)
   for(let j=0;j<16;j++)maxDrift=Math.max(maxDrift,Math.abs(scratch.elements[j]-o.matrix.elements[j]))
   if(!g.boundingSphere)g.computeBoundingSphere()
   const matrix=o.matrix.clone()
   matrices.push(matrix)
   spheres.push(g.boundingSphere.clone())
   bounds.union(local.copy(g.boundingSphere).applyMatrix4(matrix))
  }
  // Broad phase contains the original spheres, not a reduced vertex hull.
  // Exact membership uses the original double-precision transforms and camera.
  bounds.radius+=1e-6
  b.boundingSphere=bounds
  const previous=new T.Matrix4()
  let fresh=true
  const base=b.onBeforeRender
  b.onBeforeRender=function(renderer,scene,camera,geo,mat,group){
   if(fresh||!previous.equals(b.matrixWorld)){
    for(let i=0;i<k;i++)spheres[i].copy(g.boundingSphere).applyMatrix4(scratch.multiplyMatrices(b.matrixWorld,matrices[i]))
    previous.copy(b.matrixWorld);fresh=false
   }
   PV.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
   frustum.setFromProjectionMatrix(PV,camera.coordinateSystem,camera.reversedDepth)
   for(let i=0;i<k;i++)b.setVisibleAt(i,frustum.intersectsSphere(spheres[i]))
   base.call(b,renderer,scene,camera,geo,mat,group)
  }
  // r180 onBeforeShadow delegates to onBeforeRender with the shadow camera.
  slots.set(b,members)
  replace.set(members[0],b)
  prepared.push(b)
  bytes+=Object.values(b.geometry.attributes).reduce((s,a)=>s+a.array.byteLength,0)+(b.geometry.index?.array.byteLength??0)
  matrixBytes+=b._matricesTexture.image.data.byteLength;remapBytes+=b._indirectTexture.image.data.byteLength
  commands+=b._multiDrawStarts.byteLength+b._multiDrawCounts.byteLength
 }
 const original=root.children
 const trial=[]
 for(const item of original){
  if(!seen.has(item))trial.push(item)
  else if(replace.has(item))trial.push(replace.get(item))
 }
 if(trial.length!==original.length-entries.length+prepared.length)throw Error("owner changed")
 for(const b of prepared)b.parent=root
 return {root,original,trial,slots,seen,prepared,stats:{counts,bins:prepared.map(o=>slots.get(o).length),bytes,matrixBytes,remapBytes,commands,maxDrift},
  // Test-only swap, no rendering or simulation occurs while constructing the groups.
  switchForQA(on){root.children=on?trial:original}}
}
