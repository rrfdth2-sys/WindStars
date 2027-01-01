// Isolated Rapier contact/rejection cases. No claim of input on a physical device.
// The five in-game routes live separately. This executable only seeds fresh test worlds.
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const dir=fileURLToPath(new URL('.',import.meta.url)),[installation,lab,target]=process.argv.slice(2).map(k=>resolve(k))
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


const w=world(),{c,k}=character(w,seed.from),all=[],names=new Map()
for (const hit of seed.bodies){
 const obstacle=box(w,hit.half,hit.pos,quat(hit.rot),hit.kinematic)
 names.set(obstacle,hit.label)
 if(/^((west\.-1)|(main\.1))\.0\.19\./.test(hit.label))all.push(obstacle)
}
const velocity=xyz(seed.requested.map(x=>x/dt))
w.updateSceneQueries();k.computeColliderMovement(c,xyz(seed.requested))
const prior=k.computedMovement(),n=k.numComputedCollisions()
const proof=run.attempts[0]?.state, base=()=>proof
assert(proof&&proof.turnout.locked==='main'&&proof.v===0&&proof.arm==='brake'&&!proof.occupied)
const get=()=>request(w,c,k,velocity,dt,prior)
assert.equal(get(),undefined)
bind(all,base)
const expected=get()
assert(expected&&norm(expected)>0&&k.computedGrounded()&&n>=2)
assert(Math.abs(norm(expected)-Math.hypot(seed.requested[0],seed.requested[2]))<1e-9)
checks('first',{unbound:'declined',contacts:n,prior,head:names.get(k.computedCollision(0).collider),expected,proof})
console.log('positive',expected,n)
const negatives={}
function no(name,fn){assert.equal(fn(),undefined,name);negatives[name]=true}
for(const [tag,obj] of Object.entries({nanX:{x:NaN},infZ:{z:Infinity},air:{y:1},fall:{y:-10},empty:{x:0,z:0},huge:{x:150}})){
 no(tag,()=>request(w,c,k,{...velocity,...obj},dt,prior))
}
for(const t of [0,NaN,Infinity,-.1])no('dt:'+t,()=>request(w,c,k,velocity,t,prior))
for(const [tag,read] of Object.entries({revoked:()=>void 0,exception:()=>{throw Error('invalid')},unbraked:()=>({...proof,arm:'drive'}),speed:()=>({...proof,v:2}),occupied:()=>({...proof,occupied:true}),badTick:()=>({...proof,turnout:{...proof.turnout,tick:NaN}}),badCar:()=>({...proof,cartM:NaN}),lostProof:()=>({...proof,turnout:{...proof.turnout,railProved:false}})})){
 bind(all,read);no(tag,get)
}
bind(all,base);assert.deepEqual(get(),expected);checks('exceptions',negatives)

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


const models={car:sample.driver,head:sample.motion,pin:sample.pin,stop:sample.stops['old-closed-stop'],buffer1:sample.buffers[0],buffer2:sample.buffers[1],upright:sample.upright[0][1]}
assert.equal(sample.buffers.length,2)
const late={}
function lateCase(name,obstacle){
 w.updateSceneQueries()
 const h=w.castShape(c.translation(),c.rotation(),expected,c.shape,0,1,true,undefined,undefined,c)
 assert(h&&h.collider===obstacle&&h.time_of_impact>0&&h.time_of_impact<1,name+' must physically hit late arrival')
 const original=arr(k.computedMovement()),hit=get()
 assert.equal(hit,undefined,name+' late obstruction')
 assert.deepEqual(arr(k.computedMovement()),original)
 late[name]={toi:h.time_of_impact,kinematic:!!obstacle.parent(),rejected:true}
 w.removeCollider(obstacle,false);w.updateSceneQueries()
 assert.deepEqual(get(),expected)
}
// Actual captured dimensions in a deliberately adverse orientation after the first KCC call.
// Separate tests below also use the original complete transforms.
for(const [name,g] of Object.entries(models)){
 assert(g.enabled&&!g.sensor&&g.shape===1&&g.groups===0xffffffff)
 const edge=[seed.from[0]+seed.r+.029+g.half[0],seed.from[1],seed.from[2]]
 lateCase(name,box(w,g.half,edge,unit,g.kinematic))
}
lateCase('ceiling',box(w,[.5,.025,.5],[seed.from[0],seed.from[1]+seed.hh+seed.r+.025+.009,seed.from[2]]))
checks('late',late)
console.log('late',Object.keys(late))
const scans={}
for (const [name,g] of Object.entries(models)){
 const trial=world(),q=new Q(...g.rot),axis=new V(1,0,0).applyQuaternion(q).normalize()
 const origin=new V(...g.pos).addScaledVector(axis,g.half[0]+.95)
 const obstacle=box(trial,g.half,g.pos,quat(g.rot),g.kinematic)
 const person=character(trial,origin.toArray()),cc=person.c,ck=person.k
 const delta=axis.clone().multiplyScalar(-1.3)
 trial.updateSceneQueries()
 const hit=trial.castShape(cc.translation(),cc.rotation(),delta,cc.shape,0,1,true,undefined,undefined,cc)
 assert(hit&&hit.collider===obstacle&&hit.time_of_impact>0&&hit.time_of_impact<1,name+' original placement')
 ck.computeColliderMovement(cc,delta)
 const response=ck.computedMovement(),p=new V().copy(cc.translation()).add(response)
 assert.equal(request(trial,cc,ck,new V().copy(delta).divideScalar(dt),dt,response),undefined)
 const contact=obstacle.contactShape(cc.shape,p,cc.rotation(),5)
 assert(contact&&contact.distance>=0,name+' penetration')
 scans[name]={toi:hit.time_of_impact,delta:arr(delta),movement:arr(response),clearance:contact.distance,contacts:ck.numComputedCollisions()}
 trial.free()
}
checks('atOriginalPoses',scans)
console.log('original',Object.keys(scans))


const {c:mount}=await import(verify(join(web,pin.steelFile),pin.steel))
const full=world(),scene=new T.Scene(),carrier=mount({...config,world:full,scene})
const mech=carrier.carriers().engage(),train=box(full,sample.driver.half,sample.driver.pos,quat(sample.driver.rot))
assert.equal(mech.rows.length,192)
const parked={s:sample.actual.s,v:sample.actual.v,arm:sample.actual.arm,body:train}
const checkLive=()=>({turnout:mech.observe(),cartM:parked.s,v:parked.v,arm:parked.arm,occupied:mech.carInSwitch(train)})
const tick=driver=>{mech.update(dt,driver);full.step();full.updateSceneQueries()}
full.updateSceneQueries();tick(parked);tick(parked)
bind(all,checkLive);assert.deepEqual(get(),expected)
const first=checkLive(),stages=[],only={}
// Use real switch API in a stand-alone mechanism, never request authority in the game.
const blocker=box(full,sample.driver.half,arr(carrier.at(0,1.5,.63,0)),railFrame(old.at(joinM+1.5)).q)
full.updateSceneQueries()
const other={s:joinM+1.5,v:0,arm:parked.arm,body:blocker}
tick(other)
const occupied=mech.observe()
assert(occupied.occupied&&mech.carInSwitch(blocker))
assert.equal(mech.nativeThrow('west'),false)
no('switchOccupied',get)
full.removeCollider(blocker,false);tick(parked)
assert.deepEqual(get(),expected);assert.equal(mech.nativeThrow('west'),true)
for(let i=0;i<70;i++){
 const state=checkLive(),key=mech.stage==='dock'?'dock-'+state.turnout.locked:mech.stage
 const choice=get()
 assert.equal(choice,undefined,'unexpected permission '+key)
 only[key]=(only[key]||0)+1
 stages.push([state.turnout.tick,mech.stage,state.turnout.seated,state.turnout.locked,state.turnout.railProved,state.turnout.moving])
 if(mech.stage==='dock')break
 tick(parked)
}
for(const tag of ['unlock','move','lock','dock-west'])assert(only[tag]>0,tag)
assert(mech.observe().locked==='west')
checks('liveSwitch',{first,occupied,blockedAttempt:true,only,stages,rows:mech.rows.length})
full.free()
console.log('stages',only)
bind(all,base);assert.deepEqual(get(),expected)
const lead=k.computedCollision(0).collider
lead.setSensor(true);no('changedSensor',get);lead.setSensor(false)
lead.setEnabled(false);no('changedEnabled',get);lead.setEnabled(true)
lead.setCollisionGroups(0);no('changedFilter',get);lead.setCollisionGroups(0xffffffff)
const original=arr(lead.translation())
lead.setTranslation(xyz([original[0]+.01,...original.slice(1)]));no('poseDrift',get)
lead.setTranslation(xyz(original));w.updateSceneQueries()
const size=arr(lead.halfExtents()),rot=lead.rotation()
w.removeCollider(lead,false);const replacement=box(w,size,original,rot)
w.updateSceneQueries();assert(!lead.isValid()&&replacement.isValid())
no('changedIdentity',get);w.free()


function terrain(kind,enabled){
 const sim=world(),block=(h,p,q)=>box(sim,h,p,q)
 let start=.876
 if(kind==='slope'){
   const angle=.3
   start+=.012-Math.tan(angle)
   block([4,.1,2],[0,-.1/Math.cos(angle),0],new Q().setFromAxisAngle(new V(0,0,1),angle))
 }else if(kind==='drop'){
   block([2,.1,2],[-2,-.1,0]);block([2,.1,2],[2,-1.1,0])
 }else{
  block([4,.1,2],[0,-.1,0])
  if(kind==='step')block([2,.08,1],[2,.08,0])
  if(kind==='wall')block([.12,1.6,1],[.12,1.6,0])
 }
 const {c,body,k}=character(sim,[-1,start,0]),points=[]
 let vy=0,attempted=0,support=false
 sim.updateSceneQueries()
 for(let i=0;i<80;i++){
  const v=new V(2,vy-9.81*dt,0),at=new V().copy(c.translation())
  k.computeColliderMovement(c,v.clone().multiplyScalar(dt))
  let d=k.computedMovement()
  if(enabled&&support&&norm(d)<k.offset()){
   attempted++
   assert.equal(request(sim,c,k,v,dt,d),undefined,kind)
  }
  support=k.computedGrounded()
  vy=support?0:v.y
  body.setNextKinematicTranslation(at.add(d));sim.step()
  points.push([...arr(c.translation()),support,k.numComputedCollisions()])
 }
 sim.free()
 return {attempted,points}
}
const ground={}
for(const kind of ['wall','drop','step','slope','flat']){
 const a=terrain(kind,false),b=terrain(kind,true)
 assert.deepEqual(a.points,b.points,kind)
 const p=b.points.at(-1)
 assert(p[3]&&p[1]>-.2,kind+' land')
 if(kind==='wall')assert(p[0]<-.29&&p[0]>-.36)
 else assert(p[0]>1,kind+' progress')
 if(kind==='step')assert(p[1]>1.01,kind)
 if(kind==='drop')assert(b.points.slice(20).some(x=>!x[3])&&p[1]<0,kind)
 if(kind==='slope')assert(p[1]>1.18,kind)
 const sha=d=>hash(JSON.stringify(d))
 ground[kind]={a:sha(a.points),b:sha(b.points),...b}
}
checks('terrain',ground)
console.log('terrain',Object.keys(ground))
out.status='bounded mechanical checks completed'
write(target,JSON.stringify(out)+'\n',{flag:'wx'})
