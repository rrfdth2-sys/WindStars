import assert from 'node:assert/strict'
import {writeFileSync as write,readFileSync as read} from 'node:fs'
import * as T from 'three'
import {boot,json,hash} from './world.mjs'

const recipe='studio/examples/m04-d/swallow-pass.json'
const out='src/preview/m04-d/swallow-pass.generated.json'
const r=json(recipe)
const h=await boot({withRail:false})
try{
 const {plantPass}=await h.v.ssrLoadModule('/studio/forge/m04-d.ts')
 const pack=plantPass(r,h.land.height,h.floor)
 console.log('E09',pack.plants.length,pack.triangles,pack.findings.map(a=>a.msg))
 const stones=json('src/world/plots.json').stones
 h.scene.updateMatrixWorld(true)
 const evidence=[]
 const wings=r.halfWings.map(({plot,x,z,pinY,side,span})=>{
   const [rx,rz,s,angle]=stones[plot], model=angle>3?'Rock_Medium_3':'Rock_Medium_1'
   const expected=new T.Object3D()
   expected.position.set(rx,h.land.height(rx,rz)-.3*s,rz)
   expected.rotation.y=angle;expected.scale.setScalar(.57*s);expected.updateMatrix()
   const parts=[]
   const names=[]
   h.scene.traverse(o=>{
     if(!o.isInstancedMesh||!o.name.startsWith('cc0/'+model+'/'))return
     const m=new T.Matrix4()
     for(let i=0;i<o.count;i++){
       o.getMatrixAt(i,m)
       m.premultiply(o.matrixWorld)
       if(m.elements.some((v,k)=>Math.abs(expected.matrix.elements[k]-v)>1e-4))continue
       const p=new T.Mesh(o.geometry,new T.MeshBasicMaterial({side:T.DoubleSide}))
       p.matrixWorld.copy(m)
       parts.push(p);names.push(o.name+'#'+i)
     }
   })
   assert(parts.length,'missing original stone '+plot)
   const samples=[]
   const radius=.29*span/1.46
   for(const ring of [0,.55,1])for(let i=0;i<(ring?16:1);i++){
     const t=i*Math.PI/8
     const from=new T.Vector3(x+ring*radius*Math.cos(t),pinY+1,z+ring*radius*Math.sin(t))
     const hit=new T.Raycaster(from,new T.Vector3(0,-1,0),0,8).intersectObjects(parts,false)[0]
     assert(hit,'unsupported base ring on original stone '+plot)
     samples.push(hit.point.y)
   }
   const low=Math.min(...samples),high=Math.max(...samples)
   assert(high-low<.55&&pinY>high+1,'unstable socket '+[plot,low,high])
   evidence.push({plot,model,names,originalMatrix:expected.matrix.toArray(),radius,samples: samples.length,low,high,center:samples[0]})
   console.log('stone',plot,parts.length,low,high)
   return {plot,pivot:[x,low-.035,z],center:[x,pinY,z],side,span,socket:high+.095}
 })
 const stops=r.sites.map(s=>{
   const [x,z]=s.at,p=new T.Vector3(x,h.floor(x,z),z)
   assert.equal(h.world.layer(p),r.layer)
   assert(!h.waters.sample(p,0,.02))
   assert(h.phys.canStand(p),'cannot stand at '+s.key)
   return {...s,at:p.toArray(),region:h.world.identify(p)}
 })
 for(const [x,z] of [...r.chips,...pack.plants.map(o=>[o.xyz[0],o.xyz[2]])]){
   const p=new T.Vector3(x,h.floor(x,z),z)
   assert(!h.waters.sample(p,0,.02))
   assert.equal(h.world.layer(p),r.layer)
 }
 const result={id:r.id,title:r.title,layer:r.layer,tile:r.tile,seed:r.seed,
   stops,reward:r.reward,sight:r.sight,wings,plants:pack.plants,chips:r.chips}
 const body=JSON.stringify(result,(_,v)=>typeof v==='number'?+v.toFixed(7):v,2)+'\n'
 if(process.argv.includes('--write')) write(out,body)
 else assert.equal(read(out,'utf8'),body,'Forge replay differs')
 const details={source:hash(read(recipe)),output:hash(body),world:h.receipt.source.world,
   pack:{findings:pack.findings.map(({code,msg,item})=>({code,msg,item})),triangles:pack.triangles,
   e09:pack.records,sourceDeltaBytes:pack.delta},supports:evidence}
 if(process.env.M04D_AUDIT)write(process.env.M04D_AUDIT,JSON.stringify(details,null,2)+'\n')
 console.log('verified',hash(body))
}finally{await h.v.close()}
