// Observer for the pinned r180 CPU submission adapter. No scene writes or culling changes.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const sha=b=>createHash('sha256').update(b).digest('hex')
const digest=x=>sha(JSON.stringify(x))
const point=v=>v.toArray()
const keyMat=m=>m.elements.join(',')
function camera(c){
 return {pos:point(c.position),layers:c.layers.mask,projection:c.projectionMatrix.elements.slice(),view:c.matrixWorldInverse.elements.slice(),vp:digest([c.projectionMatrix.elements,c.matrixWorldInverse.elements])}
}
const counters=()=>({calls:0,triangles:0,lines:0,points:0})
function delta(r,b){return Object.fromEntries(Object.keys(counters()).map(k=>[k,r[k]-b[k]]))}
const cached=new WeakMap()
function getBox(g,T){
 let a=g.getAttribute('position')
 if(!a||a.isGLBufferAttribute||!a.count||a.itemSize!==3)return null
 let t=cached.get(a)
 if(!t||t.v!==a.version){
  const b=new T.Box3().setFromBufferAttribute(a)
  t={v:a.version,b};cached.set(a,t)
 }
 return t.b
}
// A coarse raw POSITION test independent of Three's original bounding-sphere test.
// No conclusions for deformation or unknown vertex transforms.
function geometric(o,g,mat,cam,n,T){
 const inst=!!o.isInstancedMesh
 if(!o.isMesh||o.isSkinnedMesh||g.isInstancedBufferGeometry||o.morphTargetInfluences?.length||o.skeleton||mat.displacementMap||mat.isShaderMaterial||mat.isRawShaderMaterial||g.morphAttributes?.position?.length)return ['unclassified',-1,0,0]
 const b=getBox(g,T)
 if(!b||b.isEmpty()||![...point(b.min),...point(b.max)].every(Number.isFinite))return ['unclassified',-1,0,0]
 // A custom compile hook can move vertices, even when no displacement map is present.
 const mode=/^[^(]*\([^)]*\)\s*\{\s*\}\s*$/.test(mat.onBeforeCompile.toString())?'plain':'hook'
 const vp=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
 const inv=new T.Matrix4().multiplyMatrices(vp,o.matrixWorld)
 const fr=new T.Frustum(),local=new T.Matrix4(),pm=new T.Matrix4()
 const v=new T.Vector3(),center=b.getCenter(new T.Vector3())
 let outside=0,far=0,near=Infinity,maximum=0,whole=63
 const wm=new T.Matrix4(),wb=new T.Box3();let lo=Infinity,hi=-Infinity
 for(let i=0;i<n;i++){
  let M=inv
  if(inst){
   o.getMatrixAt(i,local)
   M=pm.multiplyMatrices(inv,local)
  }
  fr.setFromProjectionMatrix(M,T.WebGLCoordinateSystem,cam.reversedDepth)
  if(inst)wm.multiplyMatrices(o.matrixWorld,local)
  else wm.copy(o.matrixWorld)
  wb.copy(b).applyMatrix4(wm)
  lo=Math.min(lo,wb.min.y);hi=Math.max(hi,wb.max.y)
  let mask=0
  for(let k=0;k<6;k++){
   const p=fr.planes[k],w=p.normal
   v.set(w.x>=0?b.max.x:b.min.x,w.y>=0?b.max.y:b.min.y,w.z>=0?b.max.z:b.min.z)
   if(p.distanceToPoint(v)<-0.02)mask|=1<<k
  }
  whole&=mask
  v.copy(center)
  if(inst)v.applyMatrix4(local)
  v.applyMatrix4(o.matrixWorld)
  const distance=v.distanceTo(cam.position)
  near=Math.min(near,distance)
  maximum=Math.max(maximum,distance)
  if(mask){outside++;if(distance>=100)far++}
 }
 return [mode,outside,far,whole,Math.round(near*10)/10,Math.round(maximum*10)/10,Math.floor(lo*10)/10,Math.ceil(hi*10)/10]
}
function owners(o){
 const chain=[],tree=[]
 let a=o
 while(a&&!a.isScene){if(a.name)chain.unshift(a.name);tree.unshift(a);a=a.parent}
 const root=tree[0]??o
 return {chain,root:root.id,rootType:root.type,levels:tree.length,rootIndex:a?.children.indexOf(root)??-1,parent:o.parent?.id}
}
function countScene(s,c,r){
 const visibleIds=new Set([...r.list.opaque,...r.list.transparent].map(x=>x.object.id))
 const m={nodes:0,primitives:0,hidden:0,differentLayer:0,outside:0,material:0,listed:0,other:0}
 const ids={}
 function visit(o,off){
  m.nodes++
  off=off||!o.visible
  if(o.isMesh||o.isLine||o.isPoints||o.isSprite){
   const id=o.id
   m.primitives++
   const a=Array.isArray(o.material)?o.material:[o.material]
   let why
   if(off)why='hidden'
   else if(!o.layers.test(c.layers))why='differentLayer'
   else if(visibleIds.has(id))why='listed'
   else if(o.frustumCulled&&!(o.isSprite?r.f.intersectsSprite(o):r.f.intersectsObject(o)))why='outside'
   else if(!a.some(x=>x?.visible))why='material'
   else why='other'
   m[why]++;ids[id]=why
  }
  for(const ch of o.children)visit(ch,off)
 }
 visit(s,false)
 assert.equal(m.listed,visibleIds.size)
 return {m,ids}
}
export function reader(){
 const frames=[],objects={}
 let f=null,pass=null
 const obs={
  begin(p,scene,cam,r){
   if(!f)return
   assert(!pass)
   const target=r.getRenderTarget(),v=countScene(scene,cam,r)
   pass={name:p,base:{...r.info.render},projected:v.m,ids:v.ids,shadows:r.shadows.length,auto:r.shadowMap.autoUpdate,
    target:target?[target.width,target.height]:[r.domElement.width,r.domElement.height],
    camera:camera(cam),opaque:r.list.opaque.length,transparent:r.list.transparent.length}
   f.passes.push(pass)
  },
  draw(p,cam,g,m,o,grp,start,count,n,tris,T,r){
   if(!f)return
   assert(pass)
   const light=p==='shadow'
   if(light){
    const a=r.shadows.find(x=>x.shadow.camera===cam)
    assert(a)
    const id='shadow'+a.id
    if(!f.light)f.light={id,cam:camera(cam),from:pass.name,map:[a.shadow.map.width,a.shadow.map.height]}
    assert.equal(f.light.id,id);assert.equal(pass.name,'main')
   }else{assert.equal(p,pass.name);assert.equal(pass.ids[o.id],'listed')}
   const mat=Array.isArray(o.material)?o.material[grp.materialIndex]:o.material
   const k=o.id
   if(!objects[k])objects[k]={...owners(o),geo:g.id,type:g.type,kind:o.type,inst:!!o.isInstancedMesh,skinned:!!o.isSkinnedMesh,
    material:mat.id,name:mat.name,mt:mat.type,alphaTest:mat.alphaTest,alpha:mat.opacity,layer:o.layers.mask,frustum:o.frustumCulled,
    cast:o.castShadow,receiver:o.receiveShadow,visible:mat.visible,cb:mat.onBeforeCompile.toString().length,hook:sha(mat.onBeforeCompile.toString()).slice(0,12),
    side:mat.side,geomBounds:Array.isArray(g.groups)?g.groups.length:null,geoName:g.name,attrs:Object.keys(g.attributes),loc:o.position.toArray(),rootColor:mat.color?.getHex(),map:mat.map?.name,
    uniform:mat.isShaderMaterial?Object.keys(mat.uniforms).slice(0,12):null}
   const world=keyMat(o.matrixWorld)
   const bounds=geometric(o,g,mat,cam,n,T)
   const row={p,id:k,t:tris,n,geo:g.id,mat:mat.id,activeMat:m.id,side:m.side,start,count,offset:grp?.materialIndex??-1,sourceTransparent:!!mat.transparent,visible:!!m.visible,
    frustum:o.frustumCulled,opacity:mat.opacity,colorWrite:m.colorWrite,depthWrite:m.depthWrite,custom:!!o.customDepthMaterial,
    pos:o.matrixWorld.elements.slice(12,15),mw:sha(world),bounds}
   f.draws.push(row)
  },
  end(p,s,c,r){
   if(!f)return
   assert.equal(p,pass.name)
   const executed=f.draws.filter(x=>x.p===p)
   const done=new Set(executed.map(x=>x.id))
   const v=pass.projected
   v.directObjects=done.size;v.listedNoDraw=v.listed-done.size
   pass.actual=delta(r.info.render,pass.base);delete pass.base
   if(p==='grade'){
    const a=r.info.render
    f.info={calls:a.calls,triangles:a.triangles,lines:a.lines,points:a.points}
    assert.equal(f.draws.length,a.calls)
    assert.equal(f.draws.reduce((s,x)=>s+x.t,0),a.triangles)
    assert.equal(f.passes.reduce((s,v)=>s+v.actual.calls,0),a.calls)
   }
   pass=null
  }
 }
 function hook(){
  const orig=globalThis.CPUOnly.prototype.copyFramebufferToTexture
  // CPU-only renderer stub; record copies even though WebGLInfo doesn't count them as draws.
  class Counting extends globalThis.CPUOnly{
   copyFramebufferToTexture(t,...args){
    if(f)f.copies.push([pass?.name??'between',this.info.render.calls,t.image.width,t.image.height])
    return orig.call(this,t,...args)
   }
  }
  globalThis.CPUOnly=Counting
 }
 const start=(name,step)=>{assert(!f&&!pass);f={name,step,draws:[],passes:[],copies:[]}}
 const finish=state=>{assert(f?.info&&!pass);f.state=state;assert.equal(state.step,f.step);frames.push(f);f=null}
 return {obs,hook,start,finish,frames,objects}
}
