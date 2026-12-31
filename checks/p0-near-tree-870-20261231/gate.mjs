// Isolated r180 Seat experiment. Importing this module changes nothing.
// The caller passes the original, verified scene, cameras and render targets.
export function treeGate(renderer,scene,main,mirror,reflection,sun,observe=null){
 const entries=new WeakMap(),boxes=new WeakMap(),prefix='cc0/CommonTree_1/CommonTree_1/'
 const original=renderer.renderBufferDirect
 const pc=main.projectionMatrix.clone(),fr=sun.shadow.getFrustum().clone(),identity=scene.matrixWorld.clone().identity()
 let installed=false,known=0
 const fixed=a=>a&&a.count>0&&!a.normalized
 for(const o of scene.children){
  if(!o?.isInstancedMesh||typeof o.name!=='string'||!o.name.startsWith(prefix)||!o.castShadow||!o.frustumCulled||o.children.length)continue
  const m=o.material,g=o.geometry,p=g?.attributes?.position,ix=g?.index,im=o.instanceMatrix
  if(!m||!g||typeof m.customProgramCacheKey!=='function')continue
  const leaf=m.name==='Leaves_NormalTree',n=o.count
  if(!leaf&&m.name!=='Bark_NormalTree'||!m.isMeshStandardMaterial||m.transparent||!fixed(p)||!fixed(ix)||!fixed(im)||
   p.itemSize!==3||ix.itemSize!==1||im.itemSize!==16||ix.count!==(leaf?5760:13035)||!Number.isInteger(n)||n<1||n>64||im.count!==n||
   !(im.array instanceof Float32Array)||im.array.length!==16*n||im.isInterleavedBufferAttribute)continue
  let key
  try{key=m.customProgramCacheKey()}catch{continue}
  if(typeof key!=='string')continue
  if(leaf?!key.startsWith('windstars-canopy'):!key.endsWith('-pigmentcedar'))continue
  let box=boxes.get(p)
  if(!box){
   const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
   for(let j=0;j<p.count;j++){
    const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
    lo[0]=Math.min(lo[0],x);lo[1]=Math.min(lo[1],y);lo[2]=Math.min(lo[2],z)
    hi[0]=Math.max(hi[0],x);hi[1]=Math.max(hi[1],y);hi[2]=Math.max(hi[2],z)
   }
   if(!lo.concat(hi).every(Number.isFinite))continue
   box={lo,hi};boxes.set(p,box)
  }
  entries.set(o,{m,g,p,ix,im,n,box,name:o.name,part:m.name,hook:m.onBeforeCompile,keygen:m.customProgramCacheKey,
   pv:p.version,pbuf:p.array,interleaved:p.data,bv:p.data?.version,pc:p.count,ic:ix.count,mv:m.version,ps:p.itemSize,po:p.offset,pt:p.data?.stride,iv:ix.version,ibuf:ix.array,v:im.version,
   array:im.array,copy:im.array.slice(),wind:leaf?.018*Math.max(0,box.hi[1]):0})
  known++
 }
 function classify(a,o,cam,s,g,m,group){
  const src=a.m
  if(group!==null||o.parent!==scene||o.name!==a.name||o.children.length||!o.isInstancedMesh||!o.visible||!o.frustumCulled||
    o.count!==a.n||o.renderOrder||o.layers.mask!==1||!o.castShadow||!o.matrixWorld.equals(identity)||!scene.matrixWorld.equals(identity)||
    !o.matrixAutoUpdate&&o.matrixWorldNeedsUpdate||o.customDepthMaterial||o.customDistanceMaterial||o.morphTexture||
    g!==a.g||o.geometry!==g||o.material!==src||!src.visible||src.name!==a.part||src.onBeforeCompile!==a.hook||
    src.customProgramCacheKey!==a.keygen||src.displacementMap||src.wireframe||src.transparent||!m||m.displacementMap||m.wireframe||
    g.attributes.position!==a.p||a.p.array!==a.pbuf||a.p.data!==a.interleaved||a.p.version!==a.pv||a.p.data?.version!==a.bv||
    a.p.count!==a.pc||a.ix.count!==a.ic||src.version!==a.mv||a.p.itemSize!==a.ps||a.p.offset!==a.po||a.p.data?.stride!==a.pt||
    a.p.normalized||a.ix.normalized||a.im.itemSize!==16||a.im.count!==a.n||a.im.normalized||
    g.index!==a.ix||a.ix.version!==a.iv||a.ix.array!==a.ibuf||g.drawRange.start!==0||!(g.drawRange.count>=a.ix.count)||
    g.groups.length||g.morphAttributes.position||o.instanceMatrix!==a.im||a.im.version!==a.v||a.im.array!==a.array||
    renderer.xr?.enabled||renderer.clippingPlanes?.length||renderer.localClippingEnabled||scene.overrideMaterial||
    cam?.reversedDepth||cam?.isArrayCamera||cam?.parent||!cam?.isCamera||cam.coordinateSystem!==2000)return 0
  const dst=renderer.getRenderTarget()
  let pass=0
  if(cam===main&&cam.isPerspectiveCamera&&s===scene&&m===src&&dst===null)pass=1
  else if(cam===mirror&&cam.isPerspectiveCamera&&s===scene&&m===src&&reflection&&dst===reflection&&cam.layers.mask===1&&!renderer.shadowMap.autoUpdate)pass=2
  else if(cam===sun.shadow.camera&&cam.isOrthographicCamera&&sun.isDirectionalLight&&sun.castShadow&&sun.parent===scene&&
    !s&&sun.shadow.map&&dst===sun.shadow.map&&renderer.shadowMap.type===2&&m.isMeshDepthMaterial)pass=3
  if(!pass)return 0
  // Derive planes afresh from the actual camera of this draw, including the sun.
  pc.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  if(!pc.elements.every(Number.isFinite))return 0
  fr.setFromProjectionMatrix(pc,cam.coordinateSystem,false)
  const planes=fr.planes
  for(let k=0;k<6;k++){
   const q=planes[k]
   if(!(Math.abs(q.normal.lengthSq()-1)<1e-6&&Number.isFinite(q.constant)))return 0
  }
  const v=a.array,b=a.box.lo,t=a.box.hi
  if(v.length!==16*a.n)return 0
  for(let i=0;i<v.length;i+=16){
   // Also reject unversioned instance writes. Do not reuse a previous visibility decision.
   for(let j=i;j<i+16;j++)if(v[j]!==a.copy[j]||!Number.isFinite(v[j]))return 0
   if(v[i+3]||v[i+7]||v[i+11]||v[i+15]!==1)return 0
   let out=false
   for(let k=0;k<6;k++){
    const plane=planes[k],x=plane.normal.x,y=plane.normal.y,z=plane.normal.z
    const u=x*v[i]+y*v[i+1]+z*v[i+2],w=x*v[i+4]+y*v[i+5]+z*v[i+6],h=x*v[i+8]+y*v[i+9]+z*v[i+10]
    const support=plane.constant+x*v[i+12]+y*v[i+13]+z*v[i+14]+Math.max(u*b[0],u*t[0])+
      Math.max(w*b[1],w*t[1])+Math.max(h*b[2],h*t[2])+a.wind*Math.abs(u+.31*h)
    if(Number.isFinite(support)&&support<-.25){out=true;break}
   }
   if(!out)return -pass
  }
  return pass
 }
 function dispatch(cam,s,g,m,o,group){
  const entry=o?.isInstancedMesh&&entries.get(o)
  if(entry&&this===renderer){
   let decision=0
   try{decision=classify(entry,o,cam,s,g,m,group)}catch{decision=0}
   if(observe)observe(decision,o,cam,g,m,group)
   if(decision>0)return
  }
  return original.apply(this,arguments)
 }
 function enable(){
  if(installed||renderer.renderBufferDirect!==original||!known)return false
  renderer.renderBufferDirect=dispatch
  installed=true
  return true
 }
 function disable(){
  if(!installed||renderer.renderBufferDirect!==dispatch)return false
  renderer.renderBufferDirect=original
  installed=false
  return true
 }
 return {enable,disable,known}
}
