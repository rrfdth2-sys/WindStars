// Isolated Three r180 experiment only. No automatic registration.
// Invoke drawView(renderer, camera, () => previousRender(scene, camera)) only around
// this world's synchronous main or reflection pass after normal LOD selection.
import type * as T from "three"

export function makeFarTreeView(scene:T.Scene) {
  const sun=scene.children.find(x=>(x as T.DirectionalLight).isDirectionalLight&&x.castShadow) as T.DirectionalLight|undefined
  if(!sun)return
  const fr=sun.shadow.getFrustum().clone(), pv=scene.matrixWorld.clone(), identity=pv.clone().identity()
  const registry:NonNullable<ReturnType<typeof prepare>>[]=[]
  function prepare(o:T.InstancedMesh) {
    if(!o.isInstancedMesh||!/^cc0\/CommonTree_5\/CommonTree_1\/-?\d+\/-?\d+\/-?\d+$/.test(o.name))return
    const g=o.geometry,m=o.material as T.MeshStandardMaterial,n=o.count,a=o.instanceMatrix,b=o.instanceColor
    const p=g.getAttribute("position") as T.BufferAttribute, leaf=m.name==="Leaves_NormalTree"
    if(o.castShadow||!m.isMeshStandardMaterial||!p?.isBufferAttribute||!g.boundingBox||!g.index||
      (leaf ? p.count!==2600||g.index.count!==3900||m.customProgramCacheKey()!=="windstars-canopy-pigment"
       : m.name!=="Bark_NormalTree"||p.count!==2273||g.index.count!==5646||!m.customProgramCacheKey().endsWith("-pigmentcedar"))||
      n<2||a.count!==n||a.itemSize!==16||!(a.array instanceof Float32Array)||a.normalized||
      leaf!==!!b||(b&&(b.count!==n||b.itemSize!==3||!(b.array instanceof Float32Array)||b.normalized))||
      p.itemSize!==3||p.normalized||!(p.array instanceof Float32Array))return
    const map=m.map,name=o.name,ma=a.array,cc=b?.array,copy=ma.slice(),packed=new Float32Array(ma.length)
    const colors=cc?new Float32Array(cc.length):null, pos=p.array, v=p.version, hook=m.onBeforeCompile
    const local=g.boundingBox.clone().setFromBufferAttribute(p)
    // scenery.ts expands X by .018 * max(y,0) * sin(...), Z by .31 of X.
    const x=leaf ? .018*Math.max(0,local.max.y):0
    local.min.x-=x;local.max.x+=x;local.min.z-=x*.31;local.max.z+=x*.31
    const boxes:T.Box3[]=[]
    for(let j=0;j<n;j++){
      o.getMatrixAt(j,pv)
      const e=pv.elements
      if(!e.every(Number.isFinite)||e[3]||e[7]||e[11]||e[15]!==1)return
      const box=local.clone().applyMatrix4(pv).expandByScalar(.1)
      if(box.isEmpty()||![...box.min.toArray(),...box.max.toArray()].every(y=>Number.isFinite(y)&&Math.abs(y)<1000))return
      boxes.push(box)
    }
    let version=a.version,colorVersion=b?.version
    function stage(cam:T.Camera){
      if(!o.visible||o.parent!==scene||o.name!==name||m.map!==map||o.count!==n||!o.layers.test(cam.layers)||o.children.length||
        o.geometry!==g||o.material!==m||o.instanceMatrix!==a||o.instanceColor!==b||a.array!==ma||b?.array!==cc||
        a.version!==version||b?.version!==colorVersion||a.updateRanges.length||b?.updateRanges.length||g.getAttribute('position')!==p||p.array!==pos||p.version!==v||
        Object.hasOwn(o,'onBeforeRender')||Object.hasOwn(o,'onAfterRender')||o.castShadow||o.customDepthMaterial||o.customDistanceMaterial||o.morphTexture||Object.keys(g.morphAttributes).length||
        !o.matrixWorld.equals(identity)||m.onBeforeCompile!==hook||m.transparent||m.displacementMap||m.wireframe||
        !m.visible||!o.frustumCulled||!o.boundingSphere||!fr.intersectsObject(o))return false
      for(let i=0;i<ma.length;i++)if(ma[i]!==copy[i])return false
      let k=0
      for(let j=0;j<n;j++)if(fr.intersectsBox(boxes[j])){
        for(let q=0;q<16;q++)packed[k*16+q]=ma[j*16+q]
        if(colors&&cc)for(let q=0;q<3;q++)colors[k*3+q]=cc[j*3+q]
        k++
      }
      if(k===n)return false
      if(k){
        a.array=packed;a.needsUpdate=true
        if(b&&colors){b.array=colors;b.needsUpdate=true}
      }
      o.count=k
      return true
    }
    function restore(){
      if(a.array===packed){
        a.array=ma;a.needsUpdate=true
        if(b&&cc){b.array=cc;b.needsUpdate=true}
        version=a.version;colorVersion=b?.version
      }
      o.count=n
    }
    return {stage,restore}
  }
  for(const o of scene.children){
    const item=prepare(o as T.InstancedMesh)
    if(item)registry.push(item)
  }
  if(!registry.length)return
  const staged:NonNullable<ReturnType<typeof prepare>>[]=[]
  let running=false
  return function drawView(r:T.WebGLRenderer,cam:T.Camera,draw:()=>void) {
    if(running||!(cam as T.PerspectiveCamera).isPerspectiveCamera||(cam as T.ArrayCamera).isArrayCamera||
       cam.parent||cam.reversedDepth||r.xr.enabled||!r.shadowMap.enabled||scene.overrideMaterial||r.shadowMap.type!==2||
       r.localClippingEnabled||r.clippingPlanes.length||r.capabilities.logarithmicDepthBuffer)return draw()
    const before=scene.onBeforeRender,own=Object.hasOwn(scene,"onBeforeRender")
    let visited=false
    running=true
    scene.onBeforeRender=function(...args) {
      before.apply(this,args)
      if(visited||args[0]!==r||args[2]!==cam)return
      visited=true
      pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
      fr.setFromProjectionMatrix(pv)
      if(!fr.planes.every(p=>Number.isFinite(p.constant)&&Math.abs(1-p.normal.lengthSq())<1e-6))return
      for(const s of registry)if(s.stage(cam))staged.push(s)
    }
    try{return draw()}
    finally{
      for(const s of staged)s.restore()
      staged.length=0
      if(own)scene.onBeforeRender=before
      else Reflect.deleteProperty(scene,"onBeforeRender")
      running=false
    }
  }
}
