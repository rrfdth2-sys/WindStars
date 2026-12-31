// Independent r180 boundary and mutation cases with the shipped GLB vertices and indices.
// Small fixture transforms and cameras, never a navigation or Web claim.
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {treeGate} from './gate.mjs'
const [glb,base,out]=process.argv.slice(2)
const T=await import(pathToFileURL(resolve(base,'src/Three.Core.js')).href)
assert.equal(T.REVISION,'180')
const buf=readFileSync(glb)
const asset=createHash('sha256').update(buf).digest('hex')
assert.equal(asset,'b5de759d07ade14caf8d92b6ad65337afbaf355716fd659b2b14836ff75a6ed7')
const n=buf.readUInt32LE(12),spec=JSON.parse(buf.subarray(20,20+n))
const data=28+n,parts=spec.meshes[spec.nodes.find(x=>x.name==='CommonTree_1').mesh].primitives
const f=(idx,Type)=>{
 const a=spec.accessors[idx],v=spec.bufferViews[a.bufferView]
 assert(!v.byteStride&&!a.sparse&&!a.normalized&&!a.byteOffset)
 return new Type(buf.buffer,buf.byteOffset+data+v.byteOffset,v.byteLength/Type.BYTES_PER_ELEMENT).slice()
}
const scene=new T.Scene(),sun=new T.DirectionalLight()
sun.castShadow=true;scene.add(sun)
const main=new T.PerspectiveCamera(55,1,.1,90),mirror=main.clone()
const shadow=sun.shadow.camera=new T.OrthographicCamera(-10,10,10,-10,.1,90)
const map=sun.shadow.map=new T.WebGLRenderTarget(1536,1536),reflection=new T.WebGLRenderTarget(768,480)
const depth=new T.MeshDepthMaterial()
function mesh(leaf,poses){
 const h=parts[+leaf],g=new T.BufferGeometry(),m=new T.MeshStandardMaterial()
 m.name=spec.materials[h.material].name
 m.customProgramCacheKey=()=>leaf?'windstars-canopy-pigmentcedar':'test-pigmentcedar'
 g.setAttribute('position',new T.BufferAttribute(f(h.attributes.POSITION,Float32Array),3))
 g.setIndex(new T.BufferAttribute(f(h.indices,Uint16Array),1))
 g.computeBoundingBox()
 const o=new T.InstancedMesh(g,m,poses.length)
 poses.forEach(([x,y,z,t=0],i)=>o.setMatrixAt(i,new T.Matrix4().makeRotationY(t).setPosition(x,y,z)))
 o.name='cc0/CommonTree_1/CommonTree_1/fixture';o.castShadow=true;scene.add(o)
 return o
}
const bark=mesh(false,[[22,0,-16]]),leaf=mesh(true,[[22,0,-16]]),mixed=mesh(true,[[22,0,-16],[0,0,-16]]),rotated=mesh(true,[[22,0,-16,.77],[-19,1,-16,-.63]])
scene.updateMatrixWorld()
let target=null,calls=0,decision=null,owner=null,originalArgs=null
const original=function(...args){calls++;owner=this;originalArgs=args;return 73}
const r={getRenderTarget:()=>target,renderBufferDirect:original,shadowMap:{type:2,autoUpdate:true},clippingPlanes:[],xr:{enabled:false}}
const gate=treeGate(r,scene,main,mirror,reflection,sun,d=>decision=d)
assert.equal(gate.known,4);assert.equal(r.renderBufferDirect,original);assert(gate.enable())
const cases=[]
function send(name,o,cam,want,alter=null){
 const s=cam===shadow
 target=s?map:cam===mirror?reflection:null
 r.shadowMap.autoUpdate=cam!==mirror;decision=null;owner=null;originalArgs=null
 const args=[cam,s?null:scene,o.geometry,s?depth:o.material,o,null]
 const restore=alter?.(args)
 const n=calls
 try{
  const ret=r.renderBufferDirect(...args)
  assert.equal(decision,want,name)
  if(want>0)assert(calls===n&&ret===undefined)
  else{
   assert(calls===n+1&&owner===r&&ret===73)
   assert(args.every((v,i)=>originalArgs[i]===v))
  }
  cases.push([name,decision,calls-n])
 }finally{restore?.()}
}
function move(c,x){
 c.position.set(x,0,0);c.rotation.set(0,0,0);c.updateProjectionMatrix();c.updateMatrixWorld()
}
move(main,0);move(mirror,22);move(shadow,22)
send('main outside',leaf,main,1)
send('mirror still visible',leaf,mirror,-2)
send('shadow still visible',leaf,shadow,-3)
send('one instance visible',mixed,main,-1)
send('two outside on opposite sides',rotated,main,1)
move(main,22);move(mirror,0);move(shadow,0)
send('main enters',leaf,main,-1)
send('mirror exits',leaf,mirror,2)
send('shadow exits',leaf,shadow,3)
move(main,0);send('back out',leaf,main,1)
const edge=(o,d,wind=0)=>move(shadow,22+o.geometry.boundingBox.min.x-wind-d-10)
const w=leaf.geometry.boundingBox.max.y*.018
edge(leaf,.30)
send('wind can reach safety band',leaf,shadow,-3)
edge(leaf,.2499,w);send('0.1mm inside wind band',leaf,shadow,-3)
edge(leaf,.2501,w);send('0.1mm outside wind band',leaf,shadow,3)
edge(bark,.2499);send('0.1mm inside static band',bark,shadow,-3)
edge(bark,.25);send('static at boundary',bark,shadow,-3)
edge(bark,.2501);send('0.1mm outside static band',bark,shadow,3)
move(shadow,0)
const edit=(obj,k,v)=>()=>{const old=obj[k];obj[k]=v;return ()=>{obj[k]=old}}
const g=leaf.geometry,m=leaf.material,im=leaf.instanceMatrix,p=g.attributes.position
for(const [name,obj,k,v]of [
 ['changed projection',main.projectionMatrix.elements,0,NaN],['wrong coordinate system',main,'coordinateSystem',2001],
 ['renamed',leaf,'name','unknown'],['different instance matrix',leaf,'instanceMatrix',im.clone()],
 ['unversioned move',im.array,12,0],['nonfinite instance',im.array,12,NaN],['instance version',im,'version',im.version+1],
 ['position version',p,'version',p.version+1],['different attribute',g.attributes,'position',p.clone()],
 ['element version',g.index,'version',g.index.version+1],['draw range',g.drawRange,'count',6],
 ['wrong owner',leaf,'parent',new T.Group()],['wrong world',leaf.matrixWorld.elements,12,3],
 ['new program',m,'onBeforeCompile',()=>{}],['variant',m,'version',m.version+1],['transparent',m,'transparent',true],
 ['displaced',m,'displacementMap',{}],['override',scene,'overrideMaterial',m],['XR',r.xr,'enabled',true],
 ['custom depth',leaf,'customDepthMaterial',depth],['morph',g.morphAttributes,'position',[p]],
 ['clip',r,'clippingPlanes',[new T.Plane()]],['bad view',main.matrixWorldInverse.elements,1,Infinity]
])send(name,leaf,main,0,edit(obj,k,v))
send('unknown camera',leaf,main.clone(),0)
send('reflection target replaced',leaf,mirror,0,()=>{target=map})
send('shadow target replaced',leaf,shadow,0,()=>{target=reflection})
send('variance shadow',leaf,shadow,0,edit(r.shadowMap,'type',3))
send('unknown material',leaf,main,0,args=>{args[3]=depth})
send('draw group',leaf,main,0,args=>{args[5]={start:0,count:6}})
send('throw in guard',leaf,main,0,edit(r,'getRenderTarget',()=>{throw Error('fixture')}))
const later=mesh(false,[[22,0,-16]])
send('late object unregistered',later,main,null)
send('recovered',leaf,main,1)
assert(gate.disable()&&!gate.disable()&&r.renderBufferDirect===original)
send('fully rolled back',leaf,main,null)
const report={scope:'r180 real GLB, synthetic boundaries and mutations, no WebGL',asset,windX:w,windZ:w*.31,registered:gate.known,cases,
 fallback:cases.filter(x=>x[1]===0).length,ignored:cases.filter(x=>x[1]===null).length,retained:cases.filter(x=>x[1]<0).length,
 dropped:cases.filter(x=>x[1]>0).length,restored:r.renderBufferDirect===original}
writeFileSync(out,JSON.stringify(report,null,1)+'\n',{flag:'wx'})
console.log(cases.length,'checks',report.fallback,'fallbacks',report.restored)
