// Bootstrap from 54's exact driver. Stop at the North Ring brake, never change cart or player state.
import {readFileSync as read,writeFileSync as put} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
process.umask(0o077)
const sha=b=>createHash('sha256').update(b).digest('hex')
const h=resolve(process.argv[5])
const pinned=(file,digest)=>{const t=read(join(h,file),'utf8');assert.equal(sha(t),digest);return t}
const ref=JSON.parse(pinned('native.json','de2e276ce6c845966381ec7d591a1e9841aa857c4825953641dc2ceb3a4031fb')).closest
const original=pinned('drive.mjs','5d60dc166d2a418023cb478a38e9276da83d2ed6a0d9082d5913703842b39c66')
pinned('disk.mjs','516bf40966a0bb0669c8d35056e2f4e1e7b3ce1f090ad348660d60f6590f3504')
pinned('host.mjs','c387345aa322f17c7626f6b3bd79b42d30456c2b5f3e79e5f79d135b30a5e776')
const run=resolve(process.argv[4]+'.mjs')
const prefix=original.slice(0,original.indexOf('   const c=[]')).replaceAll("from './","from '"+pathToFileURL(h).href+'/')
assert(prefix.includes('refuse(label)'))
const inspect=()=>{

   assert.equal(label,'north')
   const ref=globalThis.ref55
   const s=q()[0][1],f=frame(s)
   assert.equal(s,ref.s)
   const verified=test(3.365,-1,.02,true)
   for(const a of ['seat','rail','rim','stream','goal','corridors','exit','board'])assert.deepEqual(JSON.parse(JSON.stringify(verified[a])),ref[a])
   const solid=g=>g.isEnabled()&&!g.isSensor()&&g.handle!==phys.capsule.handle
   const rimCentre=new V(...ref.rim),pairs=[]
   scene.traverse(m=>{if(m.isMesh&&m.material?.color?.getHex()===0xcd9b59&&f.p.distanceTo(m.getWorldPosition(new V()))<1.3)pairs.push(m)})
   assert.equal(pairs.length,2)
   pairs.sort((a,b)=>rimCentre.distanceTo(a.getWorldPosition(new V()))-rimCentre.distanceTo(b.getWorldPosition(new V())))
   const lips=pairs.map(m=>{
     const center=m.getWorldPosition(new V()),size=m.getWorldScale(new V()),rot=m.getWorldQuaternion(new T.Quaternion())
     assert(size.distanceTo(new V(2.36,.064,.10))<1e-6&&rot.angleTo(f.q)<1e-5)
     return {center,size,rot,shape:new R.Cuboid(size.x/2,size.y/2,size.z/2)}
   })
   const center=f.p.clone().addScaledVector(f.u,.63)
   const own=w.intersectionWithShape(center,Q,new R.Ball(.01),undefined,undefined,undefined,undefined,
     g=>solid(g)&&g.shapeType()===R.ShapeType.Cuboid&&center.distanceTo(g.translation())<.00001)
   assert(own&&own.isValid()&&Math.abs(own.halfExtents().x-1.20)<1e-5)
   const cargo=new R.Capsule(.545,.287)
   const sweep=(goal,amp,n,reverse=false)=>{
     const trace=[],hits=[]
     let gap=Infinity,critical
     const at=i=>{
       const t=(reverse?n-i:i)/n
       const lift=n===8?amp*Math.sin(Math.PI*t):amp*4*t*(1-t)
       return p.clone().lerp(goal.foot,t).addScaledVector(up,.897+lift)
     }
     for(let i=1;i<=n;i++){
       const a=at(i-1),b=at(i),delta=b.clone().sub(a)
       const scene=w.castShape(a,Q,delta,cargo,.01,1,true,undefined,undefined,undefined,undefined,g=>solid(g)&&g.handle!==own.handle)
       const car=w.castShape(a,Q,delta,cargo,.01,1,true,undefined,undefined,undefined,undefined,g=>g.handle===own.handle)
       const [near,far]=lips.map(m=>cargo.castShape(a,Q,delta,m.shape,m.center,m.rot,zero,.01,1,true))
       const flags=[scene,car,near,far].map(Boolean)
       if(flags.some(Boolean))hits.push([i,...flags])
       const m=lips[0]
       const distance=u=>cargo.contactShape(a.clone().lerp(b,u),Q,m.shape,m.center,m.rot,5)?.distance??5
       let lo=0,hi=1
       for(let k=0;k<19;k++){
         const x=(2*lo+hi)/3,y=(lo+2*hi)/3
         if(distance(x)<distance(y))hi=y;else lo=x
       }
       const mid=(lo+hi)/2,edge=Math.min(distance(0),distance(mid),distance(1))
       if(edge<gap){gap=edge;critical=i}
       trace.push([i,...b.toArray(),edge,...flags.map(Number)])
     }
     return {gap,critical,hits,trace}
   }
   const groups=[]
   for(const [lat,along] of [[3.365,.02],[3.35,.10],[3.25,.02],[3.20,.02],[3.15,.02],[3.10,.02],[3.05,.02],[3.00,.02],[2.95,.02],[2.90,.02],[2.85,.02]]){
     const data=test(lat,-1,along,true),{goal}=data
     const group={lat,along,reason:goal.reason}
     groups.push(group)
     if(!goal.exact)continue
     Object.assign(group,{ground:goal.ground,normalY:goal.exact.normalY,rise:goal.rise,range:goal.exact.max-goal.exact.min,reach:data.nominalReach,rays:goal.rays,stand:goal.clear,corridors:data.corridors?.map(x=>x.n)})
     if(goal.reason||!data.carFree||data.nominalReach>1.36)continue
     group.arcs=[]
     for(const [amp,n] of [[.20,8],[.22,8],[.28,36],[.34,36],[.40,36]]){
       const a=sweep(goal,amp,n),b=sweep(goal,amp,n,true)
       const {trace:out,...exit}=a,{trace:back,...board}=b
       group.arcs.push({amp,n,exit,board})
       if((lat===3.365&&n===8)||(amp===.34||amp===.40))put('sweep-'+lat+'-'+amp+'.json',JSON.stringify({out,back}))
     }
     console.log(lat,group.reason,group.reach,group.arcs.map(x=>[x.amp,x.exit.gap,x.exit.hits.length,x.board.hits.length]))
   }
   assert(r.mounted()&&!phys.capsule.isEnabled()&&q()[0][1]===s&&q()[0][2]===0)
   return {status:'MEASURED_ONLY',edge:service.line.routes.main.at(s).edgeId,s,rail:ref.rail,seat:p.toArray(),rims:lips.map(x=>[...x.center.toArray(),...x.size.toArray()]),groups}
}
const body=inspect.toString().split('=>{').slice(1).join('=>{').trim().slice(0,-1)
globalThis.ref55=ref
put(run,prefix+"   if(label==='foothills')continue\n"+body+'\n }\n})\n',{flag:'wx'})
await import(pathToFileURL(run))
