// Isolated Rapier contact/rejection cases. No claim of input on a physical device.
// The five in-game routes live separately. This executable only seeds fresh test worlds.
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const dir=fileURLToPath(new URL('.',import.meta.url)),[installation,lab,target,older]=process.argv.slice(2).map(k=>resolve(k))
const src=join(installation,'source/coach'),web=join(installation,'production/runner/web/assets')
const parse=p=>JSON.parse(read(p))
const hash=x=>createHash('sha256').update(x).digest('hex')
const inputs=parse(join(dir,'dock-source.json')),pin=parse(join(dir,'pins-dock.json')).B
const verify=(s,h)=>{assert.equal(hash(read(s)),h);return s}
const helper=verify(join(src,'src/world/rail-footing.ts'),inputs.changed['src/world/rail-footing.ts'][1])
const {railWalkRequest:request,bindRunningFaces:bind}=await import(helper)
const {P:R}=await import(verify(join(web,pin.rapFile),pin.rap))
await R.init();assert.equal(R.version(),'0.17.3')
const run=parse(join(lab,'dock/straight-repair.json')),sample=run.geometry,seed=parse(join(lab,'live/straight.json')).inspection[0]
const dt=1/60,world=()=>new R.World({x:0,y:-9.81,z:0})
const xyz=([x,y,z])=>({x,y,z}),quat=a=>({...xyz(a),w:a[3]}),arr=v=>[v.x,v.y,v.z],norm=d=>Math.hypot(d.x,d.y,d.z)
const unit={x:0,y:0,z:0,w:1}
const out={rapier:R.version(),manifest:pin.observed,helper:hash(read(helper)),tests:{}}
function character(w,p){
 const body=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...p))
 const c=w.createCollider(R.ColliderDesc.capsule(.56,.30),body)
 const k=w.createCharacterController(.012)
 k.enableSnapToGround(.31);k.enableAutostep(.32,.22,false);k.setMaxSlopeClimbAngle(.88);k.setMinSlopeSlideAngle(.92);k.setCharacterMass(49);k.setApplyImpulsesToDynamicBodies(true)
 return {body,c,k}
}
function box(w,h,p,q=unit,movable=false){
 let desc=R.ColliderDesc.cuboid(...h)
 const body=movable?w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...p).setRotation(q)):undefined
 if(!body)desc=desc.setTranslation(...p).setRotation(q)
 return w.createCollider(desc,body)
}
const checks=(field,stats)=>{assert(!Object.hasOwn(out.tests,field));out.tests[field]=stats}



const source=src,json=parse,sha=p=>hash(read(p));
async function checked(name,pin){const f=join(source,'src/cartography/'+name+'.ts');assert.equal(sha(f),pin);return import(f)}
const {compileFixedRailLane}=await checked('rail-line','05d0301bf6f1ea6cabf6b0d8cf5db773172a7897fc60892552c9ea7a9a219e38');
const {railFrame,railSteels}=await checked('rail-volume','8b3fa6055690198327b3f0bc90c54f62239a7586bc92dd610aba3487b087d025');
const data=(name,id)=>{const f=join(source,'studio/examples/m02/creekwind-'+name+'.json');assert.equal(sha(f),id);return json(f)};
const raw=data('return-foothill-s43.candidate','5f5974e08638741a7b9c1f745c054587e8486c4185f60a56ebbd93663ac800af');
const stock=data('south.route','01af9ed62078c029e11bfd8a07ad72c369e1d1c43675b3fe5d9fff90faa91c0f');
const old=compileFixedRailLane("main",stock.map.runs[0].edges,.16,6,0),joinM=raw.candidate.start;
const branch=compileFixedRailLane("main",[{id:raw.stableDeviceCandidateId+".closed-test",points:raw.candidate.controls}],.16,6,0);
const T=await import(join(source,'node_modules/three/build/three.module.js')), V=T.Vector3,Q=T.Quaternion;
assert.equal(joinM,43);assert.equal(raw.authority.authorityGrant,false);assert.equal(raw.authority.routeConnections.length,0);
const vehicleId='m02.meadow-jade.loaded.cart',haltM=51.18;
const config={old,branch,startM:joinM,id:raw.stableDeviceCandidateId,prefix:'m02.s43.',vehicleId};
const oldEdge=old.edges.find(e=>e.id===raw.candidate.oldEdge);assert.ok(oldEdge);

const {c:mount}=await import(verify(join(web,pin.steelFile),pin.steel))

// Last fixed step of the failed horizontal slide with 2 contact labels.
// Only the recorded initial foot pose and horizontal velocity from the old counterexample are reused.
// Fresh fixture with every stock S43 rail row, no writes to the gameplay world.
for(const [name,want] of Object.entries({'approach-inner':'2739a38cd9cc116d9e3033d0809b68f77e44f7ed4f34d57b805748747fa97dbb','hop-inner':'88353c28ba3c5ad1b580a218d5e44cbd5b5c01ee1e00ab14c3e2050a34281053'})){
 const historical=parse(verify(join(older,name+'.json'),want)),last=historical.steps[historical.last-1],before=historical.steps[historical.last-2]
 const labels=[...new Set(last.at(-1).map(r=>r[0]))]
 assert.equal(labels.length,2);assert(before[7]&&last[7])
 const start=[...before[3]];start[1]+=.86
 const v=xyz(last[11]);v.y=-9.81*dt
 const w=world(),scene=new T.Scene(),{at,put,beam,names,carriers}=mount({...config,world:w,scene});
 const fixed=new Map(),faces=[];
 for(const [name,r,a,b] of [['stock',0,oldEdge.s0-joinM,-.004],['main',0,5.004,oldEdge.s1-joinM],['west',1,5.004,9.0]]){
   const n=Math.ceil((b-a)/.10);
   for(const hand of [-1,1])for(const p of railSteels)for(let j=0;j<n;j++){
     const q=beam(at(r,a+(b-a)*j/n,p.y,hand),at(r,a+(b-a)*(j+1)/n,p.y,hand));
     const c=put(q,p.height,p.width,p.color,undefined,q.span,name+"."+hand+"."+p.y+"."+j).c;
     if(p.y===.19&&((name==='west'&&hand===-1)||(name==='main'&&hand===1))){fixed.set(c.handle,name);faces.push(c)}
   }
 }
 const mech=carriers().engage(),{rows,pin:lock}=mech,heads=new Set(rows.filter(v=>v.mesh.scale.y===.032).map(v=>v.c.handle));

 const car=box(w,sample.driver.half,sample.driver.pos,quat(sample.driver.rot))
 const {body,c,k}=character(w,start)
 w.updateSceneQueries()
 const proof=()=>({turnout:mech.observe(),v:sample.actual.v,cartM:sample.actual.s,arm:sample.actual.arm,occupied:mech.carInSwitch(car)})
 const live=proof();assert(live.turnout.railProved&&live.turnout.locked==='main'&&!live.occupied)
 bind(faces,proof)
 const vec=new V().copy(v).multiplyScalar(dt);k.computeColliderMovement(c,vec)
 const prior=k.computedMovement(),contacts=[],planes={}
 for(let i=0;i<k.numComputedCollisions();i++){
  const h=k.computedCollision(i),key=names.get(h.collider.handle)
  contacts.push([key,h.toi,arr(h.normal1)])
  if(planes[key])continue
  const q=h.collider.contactShape(c.shape,c.translation(),c.rotation(),1)
  planes[key]=[q.distance,arr(q.normal1)]
 }
 const candidate=request(w,c,k,v,dt,prior)
 const result={previous:want,previousStep:last[0],labels,start,velocity:arr(v),risers:faces.length,moving:rows.length,live,prior,contacts,planes,request:candidate??null}
 if(candidate){
  const cast=w.castShape(c.translation(),c.rotation(),candidate,c.shape,0,1,true,undefined,undefined,c)
  assert(!cast)
  k.computeColliderMovement(c,candidate)
  const d=k.computedMovement(),end=new V().copy(c.translation()).add(d),gap=[]
  w.forEachCollider(b=>{
   if(b===c)return
   const hit=b.contactShape(c.shape,end,c.rotation(),.03)
   if(hit)gap.push([names.get(b.handle)??'body',hit.distance,hit.normal1.y])
  })
  Object.assign(result,{ground:k.computedGrounded(),d:arr(d),gap})
  assert(gap.every(x=>x[1]>=0))
 }

 // Continue the same velocity in a miniature contact harness for 0.2 s.
 // Use native kinematic integration and never replace the capsule's transform.
 const trail=[]
 if(candidate){
   let ground=result.ground
   for(let i=0;i<12;i++) {
     const from=new V().copy(c.translation())
     let retry=candidate
     if(i){
       k.computeColliderMovement(c,vec)
       const raw=k.computedMovement()
       retry=ground&&norm(raw)<k.offset()?request(w,c,k,v,dt,raw):undefined
       if(retry)k.computeColliderMovement(c,retry)
     }
     const movement=k.computedMovement()
     ground=k.computedGrounded()
     body.setNextKinematicTranslation(from.add(movement));w.step()
     const foot=c.translation(),near=[]
     w.forEachCollider(b=>{
       if(b===c)return
       const hit=b.contactShape(c.shape,foot,c.rotation(),.04)
       if(hit)near.push([names.get(b.handle)??'body',hit.distance,hit.normal1.y])
     })
     trail.push({retry:!!retry,d:arr(movement),p:arr(foot),ground,near})
   }
 }
 result.trail=trail
 if(trail.length)console.log('0.2s',name,Math.hypot(...trail.at(-1).p.map((q,j)=>q-start[j])),trail.filter(x=>x.ground).length,trail.filter(x=>x.retry).length,Math.min(...trail.flatMap(x=>x.near.map(y=>y[1]))))
 checks(name,result)
 console.log(name,'planes',Object.keys(planes),'before',norm(prior),'after',result.d,'ground',result.ground)
 w.free()
}
write(target,JSON.stringify(out)+'\n',{flag:'wx'})
