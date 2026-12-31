// Opt-in QA only. No object substitution in the scene, no cache of visibility or transforms.
// Three r180 has already culled, sorted and produced the per-object CPU matrices on entry.
export function staticGate(r,world,main,mirror,reflection,sun,mark){
 const name='m02.return.foothill.s43.turnout'
 const root=world.getObjectByName(name),children=root?.children??[],g=children[0]?.geometry
 const gl=r.getContext(),limit=gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS)
 const direct=r.renderBufferDirect
 const off={known:0,reason:'unrecognized fixed source or context',limit,enable:()=>false,disable:()=>true}
 if(!root?.isGroup||root.parent!==world||children.length!==993||!r.renderLists?.get||!r.sortObjects||
   !g?.isBoxGeometry&&g?.type!=='BoxGeometry'||g?.index?.count!==36||g?.attributes?.position?.count!==24||
   g?.isInstancedBufferGeometry||!Number.isFinite(limit)||limit<512||!gl.drawElementsInstanced)return off
 const color=[0x516b74,0x718992,0xc1d4d3],height=[.024,.062,.032],width=[.105,.038,.077]
 const map=new Map(),used=new Set(),materials=[],buckets=new Map()
 function plain(o,m){
  return o.isMesh&&!o.isInstancedMesh&&!o.isBatchedMesh&&!o.isSkinnedMesh&&o.parent===root&&o.geometry===g&&
   o.material===m&&!o.castShadow&&!o.receiveShadow&&o.layers.mask===1&&o.renderOrder===0&&o.frustumCulled&&
   o.onBeforeRender===o.constructor.prototype.onBeforeRender&&o.onAfterRender===o.constructor.prototype.onAfterRender&&
   m.isMeshLambertMaterial&&m.visible&&!m.map&&!m.alphaMap&&!m.envMap&&!m.transparent&&m.opacity===1&&m.side===0&&
   !m.alphaTest&&!m.alphaHash&&!m.wireframe&&!m.vertexColors&&!m.clippingPlanes&&!m.polygonOffset&&m.depthTest&&m.depthWrite&&
   m.onBeforeRender===m.constructor.prototype.onBeforeRender&&m.onBeforeCompile===m.constructor.prototype.onBeforeCompile
 }
 let slot=0
 for(const [section,n] of [49,42,40].entries())for(let hand=0;hand<2;hand++)for(let p=0;p<3;p++)for(let j=0;j<n;j++){
  const o=children[slot],m=o?.material
  if(!m||!plain(o,m)||m.color.getHex()!==color[p]||o.scale.y!==height[p]||o.scale.z!==width[p]||
    !(o.scale.x>0&&o.scale.x<.12)||o.matrixWorld.determinant()<=0||!o.matrixWorld.elements.every(Number.isFinite))return off
  if(materials[p]&&materials[p]!==m)return off
  materials[p]=m;used.add(m)
  map.set(o,{slot,section,p,m,version:m.version,world:o.matrixWorld.clone()})
  slot++
 }
 if(map.size!==786||used.size!==3)return off
 // Share original buffer/VAO identity. The view only requests drawElementsInstanced.
 const view=Object.create(g)
 view.isInstancedBufferGeometry=true
 const adapters=[]
 for(const cap of [2,16]){
  const w=new Float32Array(cap*16),v=new Float32Array(cap*16),n=new Float32Array(cap*9)
  const pairs=materials.map(src=>[0,1].map(()=>{
   const m=src.clone()
   m.customProgramCacheKey=()=>src.customProgramCacheKey()+'|fixed876-'+cap
   m.onBeforeCompile=(s,renderer)=>{
    src.onBeforeCompile(s,renderer)
    s.uniforms.wsW={value:w};s.uniforms.wsV={value:v};s.uniforms.wsN={value:n}
    s.vertexShader='uniform mat4 wsW['+cap+'];\nuniform mat4 wsV['+cap+'];\nuniform mat3 wsN['+cap+'];\n'+
      '#define modelMatrix wsW[gl_InstanceID]\n#define modelViewMatrix wsV[gl_InstanceID]\n#define normalMatrix wsN[gl_InstanceID]\n'+s.vertexShader
   }
   adapters.push(m)
   return m
  }))
  buckets.set(cap,{w,v,n,pairs})
 }
 // Alternate materials so Three refreshes uniforms even in back-to-back runs.
 const queue=[]
 let frame=-1,list,cursor=0,cam,last,active=false,dead=false
 let groups=0,members=0,capacity=0,unrecognized=0,seen=0
 function flush(){
  const len=queue.length
  if(!len)return
  const first=queue[0],e=map.get(first)
  if(len===1){
   queue.length=0
   return direct.call(r,cam,world,g,e.m,first,null)
  }
  const cap=len===2?2:16
  const {w,v,n,pairs}=buckets.get(cap)
  for(let i=0;i<len;i++){
   const o=queue[i]
   o.matrixWorld.toArray(w,i*16)
   o.modelViewMatrix.toArray(v,i*16)
   o.normalMatrix.toArray(n,i*9)
  }
  const pair=pairs[e.p]
  last=pair[0]===last?pair[1]:pair[0]
  view.instanceCount=len
  groups++;members+=len;capacity+=cap
  if(mark)mark(cam===main?'main':'mirror',e.section,e.p,queue,map)
  queue.length=0
  direct.call(r,cam,world,view,last,first,null)
 }
 function valid(o,e,c){
  return e&&children[e.slot]===o&&plain(o,e.m)&&o.visible&&o.layers.test(c.layers)&&
   e.m.version===e.version&&e.m.color.equals(buckets.get(2).pairs[e.p][0].color)&&o.matrixWorld.equals(e.world)
 }
 function intercept(c,s,geo,m,o,gr){
  if(queue.length&&(c!==cam||frame!==r.info.render.frame||list[cursor]?.object!==o))flush()
  if(o.parent!==root||s!==world||geo!==g||gr!=null||s.overrideMaterial||r.xr.isPresenting||!root.visible||
    !((c===main&&!r.getRenderTarget())||(c===mirror&&r.getRenderTarget()===reflection))){
   if(queue.length)flush()
   return direct.apply(this,arguments)
  }
  const e=map.get(o)
  if(!e||m!==e.m||!valid(o,e,c)){
   if(queue.length)flush()
   if(e)unrecognized++
   return direct.apply(this,arguments)
  }
  if(frame!==r.info.render.frame||c!==cam){
   frame=r.info.render.frame;cam=c;cursor=0;list=r.renderLists.get(world,0).opaque
  }
  while(cursor<list.length&&list[cursor].object!==o)cursor++
  const current=list[cursor++]
  if(!current||current.material!==m||current.geometry!==g||current.group!=null){
   flush();unrecognized++
   return direct.apply(this,arguments)
  }
  seen++;queue.push(o)
  const next=list[cursor],f=next&&map.get(next.object)
  if(queue.length===16||!f||f.section!==e.section||f.m!==m||next.material!==m||next.geometry!==g||next.group!=null||
    next.groupOrder!==current.groupOrder||next.renderOrder!==current.renderOrder||!valid(next.object,f,c))flush()
 }
 return {known:map.size,limit,root,slot:o=>map.get(o)?.slot,
  enable(){
   if(dead||active||r.renderBufferDirect!==direct||gl.isContextLost())return false
   frame=-1;active=true;r.renderBufferDirect=intercept;return true
  },
  disable(){
   if(!active||r.renderBufferDirect!==intercept)return false
   const clean=!queue.length
   flush();r.renderBufferDirect=direct;active=false;return clean
  },
  stats:()=>({seen,members,groups,saved:members-groups,capacity,unrecognized,pending:queue.length}),
  dispose(){if(active||dead)return false;for(const m of adapters)m.dispose();dead=true;return true}
 }
}
