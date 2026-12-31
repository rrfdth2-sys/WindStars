// Contract tests only, independent Three r180 fixtures, without production object mutations.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {writeFileSync as save} from 'node:fs'
import {staticGate} from './gate.mjs'
const T=await import(pathToFileURL(resolve(process.argv[2],'src/Three.Core.js')))
assert.equal(T.REVISION,'180')
function exercise(name,mutate){
 const root=new T.Group(),world=new T.Scene(),cam=new T.PerspectiveCamera(),mirror=cam.clone(),sun=new T.OrthographicCamera(),reflection={},box=new T.BoxGeometry(1,1,1)
 root.name='m02.return.foothill.s43.turnout';world.add(root)
 const mats=[0x516b74,0x718992,0xc1d4d3].map(color=>new T.MeshLambertMaterial({color}))
 for(const n of [49,42,40])for(let hand=0;hand<2;hand++)for(let p=0;p<3;p++)for(let j=0;j<n;j++){
  const m=new T.Mesh(box,mats[p]);m.scale.set(.098,[.024,.062,.032][p],[.105,.038,.077][p]);m.position.set(j*.1,p*.04,hand)
  root.add(m)
 }
 for(let i=0;i<207;i++)root.add(new T.Mesh(box,mats[0]))
 world.updateMatrixWorld()
 const objs=root.children
 const seen=[]
 let correct=true
 const direct=(c,s,g,m,o,gr)=>{
  seen.push([objs.indexOf(o),g.isInstancedBufferGeometry?g.instanceCount:1])
  correct&&=m.color.equals(o.material.color)&&m.emissive.equals(o.material.emissive)&&m.opacity===o.material.opacity&&m.transparent===o.material.transparent&&m.fog===o.material.fog
 }
 const meta={slots:[0,1],camera:cam,target:null,scene:world,group:null}
 const gl={getParameter:()=>name==='limited'?256:1024,drawElementsInstanced(){throw Error('no GL')},isContextLost:()=>false}
 const api={renderLists:{get:()=>({opaque:rows})},xr:{isPresenting:false},getRenderTarget:()=>meta.target,info:{render:{frame:1}},sortObjects:true,renderBufferDirect:direct,getContext:()=>gl}
 const gate=staticGate(api,world,cam,mirror,reflection,sun)
 if(!gate.known){assert.equal(name,'limited');assert(!gate.enable());return {name,known:0,off:api.renderBufferDirect===direct}}
 assert.equal(gate.known,786);assert(gate.enable());assert(!gate.enable())
 mutate({meta,objs,root,world,cam,mirror,sun,reflection,api,m:mats[0]})
 const rows=meta.slots.map(j=>({object:objs[j],geometry:objs[j].geometry,material:objs[j].material,renderOrder:objs[j].renderOrder,groupOrder:0,group:meta.group}))
 for(const {object:o,material:m,geometry:g,group}of rows){
  o.modelViewMatrix.multiplyMatrices(meta.camera.matrixWorldInverse,o.matrixWorld);o.normalMatrix.getNormalMatrix(o.modelViewMatrix)
  api.renderBufferDirect(meta.camera,meta.scene,g,m,o,group)
 }
 assert(gate.disable());assert(api.renderBufferDirect===direct);assert(!gate.disable())
 const stats=gate.stats();assert(gate.dispose());assert(!gate.enable())
 assert.equal(stats.pending,0);assert.equal(seen.reduce((n,x)=>n+x[1],0),meta.slots.length)
 return {name,seen,correct,off:api.renderBufferDirect===direct,groups:stats.groups}
}
const tests=[
 ['limited',()=>{}],['normal',()=>{}],['mirror',({meta,mirror,reflection})=>{meta.target=reflection;meta.camera=mirror}],
 ['mirrorWithoutTarget',({meta,mirror})=>meta.camera=mirror],['shadow',({meta,sun})=>{meta.camera=sun;meta.scene=null}],
 ['unrecognizedCamera',({meta,cam})=>meta.camera=cam.clone()],['differentSection',({meta})=>meta.slots=[0,294]],
 ['independentPinOrMoving',({meta})=>meta.slots=[786,787]],['interveningMoving',({meta})=>meta.slots=[0,786,1]],
 ['differentProfile',({meta})=>meta.slots=[0,49]],['partlyVisible',({meta})=>meta.slots=[1]],
 ['oneMatrixChanged',({objs})=>{objs[1].position.x+=1;objs[1].updateMatrixWorld()}],
 ['distinctMaterial',({objs})=>objs[1].material=objs[1].material.clone()],
 ['transparent',({m})=>m.transparent=true],['receive',({objs})=>objs[1].receiveShadow=true],
 ['cast',({objs})=>objs[1].castShadow=true],['customCallback',({objs})=>objs[1].onAfterRender=()=>{}],
 ['color',({m})=>m.color.setHex(0xa1b2c3)],['changedVersion',({m})=>m.needsUpdate=true],
 ['override',({world,m})=>world.overrideMaterial=m],['xr',({api})=>api.xr.isPresenting=true],
 ['emissiveNoVersion',({m})=>m.emissive.setHex(0x910300)],['fogNoVersion',({m})=>m.fog=false]
]
const cases=tests.map(x=>exercise(...x))
for(const [i,v] of cases.entries()){
 assert(v.off)
 if(i>0&&i<21){assert(v.correct);assert.equal(v.groups,i<=2?1:0,v.name)}
}
const bad=cases.filter(v=>v.correct===false).map(v=>v.name)
console.log(JSON.stringify({tested:cases.length,bad}))
save(process.argv[3],JSON.stringify({kind:'synthetic contract, real Three objects; no GPU or game-state changes',bad,cases})+'\n',{flag:'wx'})
