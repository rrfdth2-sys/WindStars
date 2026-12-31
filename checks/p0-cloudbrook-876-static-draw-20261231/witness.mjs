// Same-callback replay of the renderer's actual sorted calls. No pixels, no real GPU or GL work.
// Input tuples are captured after original projection, callbacks, and per-object CPU transforms.
// Timing excludes scene preparation, whole-frame overhead, driver costs, GLSL and GPU work.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {staticGate} from './gate.mjs'
export async function witness(base,hash,dig,cpu,us){
 const shader=resolve(base,'src/renderers/shaders/ShaderLib/meshlambert.glsl.js')
 const sha=hash(readFileSync(shader))
 assert.equal(sha,'a32844736bdb29b558f6b92dd75a3d0677f9c3ef0304fffc207a18af797d6f85')
 const {vertex,fragment}=await import(pathToFileURL(shader))
 const {WebGLInfo}=await import(pathToFileURL(resolve(base,'src/renderers/webgl/WebGLInfo.js')))
 const scope={layer:'replay',info:WebGLInfo({TRIANGLES:4,LINES:1,POINTS:0,LINE_STRIP:3,LINE_LOOP:2})}
 const clock=()=>({cpu:cpu(),wall:us()})
 const elapsed=t=>[cpu()-t.cpu,Math.round(us()-t.wall)]
 const gl={getParameter:()=>1024,drawElementsInstanced(){throw Error('no GL')},isContextLost:()=>false}
 let oldDescriptor,main,mirror,target,gate,api,original,live,cmds,checking=false,packet=null,idx=0,sequence,output,row,setupUs,previous
 function tuple(c,s,g,m,o,gr){
  return [c.id,s?.id??-1,g.id,m.id,o.id,gr?.materialIndex??-1,gr?.start??-1,gr?.count??-1]
 }
 const before=[],after=[]
 function match(c,s,g,m,o,gr){
  const entry=cmds[idx++]
  for(let i=0;i<6;i++){
   const x=arguments[i],y=entry[i]
   if(x==null&&y==null)continue
   assert(x===y,'different identity or ordering')
  }
  output.push(tuple(c,s,g,m,o,gr))
 }
 function take(c,s,g,m,o,gr){
  if(checking){
   if(!packet)match(c,s,g,m,o,gr)
   else{
    const [cam,section,profile,instances,slots]=packet
    const orig=o.material
    assert(instances[0]===o&&g.isInstancedBufferGeometry&&instances.length===g.instanceCount&&m!==previous&&o.geometry===Object.getPrototypeOf(g))
    assert.equal(m.type,orig.type);assert(m.color.equals(orig.color)&&m.emissive.equals(orig.emissive))
    for(const k of ['map','alphaMap','vertexColors','transparent','opacity','side','depthTest','depthWrite','alphaTest','wireframe','fog','toneMapped','blending','clipShadows','flatShading','polygonOffset','emissiveIntensity','normalMap','aoMap','envMap','lightMap','bumpMap','stencilWrite','colorWrite'])assert.equal(m[k],orig[k],k)
    const prog={vertexShader:vertex,fragmentShader:fragment,uniforms:{}}
    m.onBeforeCompile(prog,api)
    assert(prog.vertexShader.endsWith(vertex)&&prog.fragmentShader===fragment)
    const {wsW,wsV,wsN}=prog.uniforms
    const cap=instances.length===2?2:16
    assert(wsW.value.length===cap*16&&wsV.value.length===cap*16&&wsN.value.length===cap*9)
    for(const [i,q]of instances.entries()){
     assert(q.geometry===o.geometry&&q.material===orig&&q.parent===gate.root&&!q.castShadow&&!q.receiveShadow)
     match(c,s,q.geometry,orig,q,gr)
     for(const [a,u,d]of [[q.matrixWorld,wsW,16],[q.modelViewMatrix,wsV,16],[q.normalMatrix,wsN,9]]){
      for(let k=0;k<d;k++){
       const f=Math.fround(a.elements[k]),v=u.value[i*d+k]
       assert(Number.isFinite(f)&&Object.is(f,v),'matrix value changed')
       before.push(f);after.push(v)
      }
     }
    }
    row.runs.push([cam,section,profile,idx-instances.length,...slots])
    packet=null
   }
   previous=m
  }
  original.call(scope,c,s,g,m,o,gr)
 }
 const mark=(phase,block,profile,group,map)=>{
  if(checking){assert(!packet);packet=[phase,block,profile,group.slice(),group.map(o=>map.get(o).slot)]}
 }
 const snapshot=()=>Object.values(gate.stats())
 function execute(label){
  const b=label==='B',st=snapshot()
  scope.info.reset()
  const t=clock()
  if(b)assert(gate.enable())
  const fn=api.renderBufferDirect
  for(let i=0;i<cmds.length;i++){
   const a=cmds[i]
   fn.call(api,a[0],a[1],a[2],a[3],a[4],a[5])
  }
  if(b)assert(gate.disable())
  const time=elapsed(t)
  assert(api.renderBufferDirect===take)
  const {calls,triangles,lines,points}=scope.info.render
  return {label,time,draw:[calls,triangles,lines,points],counts:snapshot().map((x,i)=>x-st[i])}
 }
 return {
  begin(pass,s,c,r,frame){
   if(pass==='mirror'){mirror=c;target=r.getRenderTarget()}
   if(pass==='main')main=c
   if(!frame)return
   if(!gate){
    assert(main&&mirror&&target)
    api={renderLists:{get:()=>r.list},xr:{isPresenting:false},getRenderTarget:()=>r.getRenderTarget(),info:r.info,sortObjects:r.sortObjects,
      renderBufferDirect:take,getContext:()=>gl}
    const t=clock()
    gate=staticGate(api,s,main,mirror,target,null,mark)
    setupUs=elapsed(t)
    assert.equal(gate.known,786)
   }
   if(pass==='main')assert(c===main)
   if(pass==='mirror')assert(c===mirror&&target===r.getRenderTarget())
   assert(!live)
   cmds=[];live=r;original=r.renderBufferDirect;oldDescriptor=Object.getOwnPropertyDescriptor(r,'renderBufferDirect')
   r.renderBufferDirect=function(c,s,g,m,o,gr){
    cmds.push([c,s,g,m,o,gr])
    return original.apply(r,arguments)
   }
  },
  end(pass,s,c,r,frame){
   if(!frame)return
   assert(live===r)
   if(oldDescriptor)Object.defineProperty(r,'renderBufferDirect',oldDescriptor)
   else delete r.renderBufferDirect
   assert(r.renderBufferDirect===original)
   live=null
   sequence=cmds.map(a=>tuple(...a))
   row={pass,n:cmds.length,source:dig(sequence),runs:[],triplet:[],bench:[]}
   for(const label of ['A1','B','A2']){
    idx=0;output=[];packet=null;previous=null
    checking=true;const v=execute(label);checking=false
    assert.equal(idx,cmds.length);assert(!packet)
    const actual=dig(output);assert.equal(actual,row.source)
    row.triplet.push({label,draw:v.draw,counts:v.counts,actual})
   }
   const [a,b,z]=row.triplet
   assert.deepEqual(a.draw,z.draw)
   assert.deepEqual(a.draw.slice(1),b.draw.slice(1))
   assert.equal(a.draw[0]-b.draw[0],b.counts[3])
   assert.equal(b.counts[5]+b.counts[6],0)
   row.scalars=before.length
   const bytes=x=>hash(Buffer.from(new Float32Array(x).buffer))
   row.f32=[bytes(before),bytes(after)]
   assert.equal(row.f32[0],row.f32[1]);assert.equal(row.scalars,41*b.counts[1])
   before.length=after.length=0
   // One warmed A/B/A triplet and nine measured triplets per selected fixed-camera pass.
   if(['east','meadow','edge'].includes(frame.label)&&pass!=='grade'){
    for(let i=0;i<10;i++){
     const triplet=[]
     for(const ref of row.triplet){
      const item=execute(ref.label)
      assert.deepEqual(item.draw,ref.draw);assert.deepEqual(item.counts,ref.counts)
      triplet.push(item.time)
     }
     if(i)row.bench.push(triplet)
    }
   }
   frame.same??=[];frame.same.push(row)
  },
  finish(){
   assert(gate&&!live&&!checking&&api.renderBufferDirect===take)
   assert(gate.dispose());assert(!gate.enable())
   return {sha,setupUs,disposed:true,guard:'CPU dispatch facade only. max uniforms=1024 is a fixture input. GL not available.'}
  }
 }
}
