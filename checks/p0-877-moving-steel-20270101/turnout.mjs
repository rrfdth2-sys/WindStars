// Compiled 877 steel A/B. No changes to scoping, power, braking, bodies' feedback or route data.
// Fixture coordinates are local chainage within the donor lane. No restored world or grants.
import {readFileSync as read,writeFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const [source,base,candidate,out]=process.argv.slice(2),here=dirname(fileURLToPath(import.meta.url));
const json=p=>JSON.parse(read(p,'utf8')), sha=p=>createHash('sha256').update(read(p)).digest('hex');
const pins=json(join(here,'pins.json')), digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
async function src(name,pin){const f=join(source,'src/cartography/'+name+'.ts');assert.equal(sha(f),pin);return import(f)}
const {compileFixedRailLane}=await src('rail-line','05d0301bf6f1ea6cabf6b0d8cf5db773172a7897fc60892552c9ea7a9a219e38');
const {railFrame,railSteels}=await src('rail-volume','8b3fa6055690198327b3f0bc90c54f62239a7586bc92dd610aba3487b087d025');
const {makeS43ScopedRoute}=await src('m02-s43-scoped-route','4ac7b62ba54ef4bda9924691815e71755206ef635ebd7b1d5898dfb5b10dc737');
const {createRailCart}=await src('rail-cart','ff5e4d2f1d01ed98fc21c3ff71e185096b91d9488d05c81515e0a6668f1b432d');
const data=(name,id)=>{const f=join(source,'studio/examples/m02/creekwind-'+name+'.json');assert.equal(sha(f),id);return json(f)};
const raw=data('return-foothill-s43.candidate','5f5974e08638741a7b9c1f745c054587e8486c4185f60a56ebbd93663ac800af');
const stock=data('south.route','01af9ed62078c029e11bfd8a07ad72c369e1d1c43675b3fe5d9fff90faa91c0f');
const old=compileFixedRailLane("main",stock.map.runs[0].edges,.16,6,0),joinM=raw.candidate.start;
const branch=compileFixedRailLane("main",[{id:raw.stableDeviceCandidateId+".closed-test",points:raw.candidate.controls}],.16,6,0);
const T=await import(join(source,'node_modules/three/build/three.module.js')), V=T.Vector3,Q=T.Quaternion;
assert.equal(joinM,43);assert.equal(raw.authority.authorityGrant,false);assert.equal(raw.authority.routeConnections.length,0);
const vehicleId='m02.meadow-jade.loaded.cart',dt=1/60,haltM=51.18;
const config={old,branch,startM:joinM,id:raw.stableDeviceCandidateId,prefix:'m02.s43.',vehicleId};
const oldEdge=old.edges.find(e=>e.id===raw.candidate.oldEdge);assert.ok(oldEdge);
const snapshots=[],pair={faces:0,headSamples:0,maxHeadShiftM:0,maxCastingShiftM:0,maxCastingRadians:0,maxMeshShiftM:0,maxMeshQ:0};
function compare(mode,rows,tick) {
 const tar=rows.map(({mesh,c})=>[new V().copy(c.translation()),new Q().copy(c.rotation()).normalize(),mesh.position.clone(),mesh.quaternion.clone()]);
 if(mode==='A'){snapshots.push(tar);return}
 for(let j=0;j<tar.length;j++){
  const p=snapshots[tick][j],q=tar[j],shift=p[0].distanceTo(q[0]);
  if((j%96)>=64){pair.headSamples++;pair.maxHeadShiftM=Math.max(pair.maxHeadShiftM,shift);assert.equal(shift,0);assert.deepEqual(p[1].toArray(),q[1].toArray())}
  else {pair.maxCastingShiftM=Math.max(pair.maxCastingShiftM,shift);pair.maxCastingRadians=Math.max(pair.maxCastingRadians,p[1].angleTo(q[1]))}
  pair.maxMeshShiftM=Math.max(pair.maxMeshShiftM,p[2].distanceTo(q[2]));
  pair.maxMeshQ=Math.max(pair.maxMeshQ,...p[3].toArray().map((c,i)=>Math.abs(c-q[3].toArray()[i]))); pair.faces++;
 }
}
async function run(mode,app){
 const dir=join(app,'web/assets'),pin=pins[mode];
 for(const k of ['steel','rap'])assert.equal(sha(join(dir,pin[k+'File'])),pin[k]);
 const {c:mount}=await import(join(dir,pin.steelFile)),{P:R}=await import(join(dir,pin.rapFile));await R.init();
 const makeWorld=()=>new R.World({x:0,y:-9.81,z:0});
 const guards={};
 if(mode==='B'){
   for(const [key,change] of Object.entries({otherVehicle:{vehicleId:'qa.mismatch'},otherPrefix:{prefix:'qa.'},explicitSegments:{segments:32},bank:{branch:{...branch,at:m=>({...branch.at(m),bankRad:.05})}}})){
    const world=makeWorld(),m=mount({...config,...change,scene:new T.Scene(),world}).carriers().engage();
    guards[key]=new Set(m.rows.map(v=>v.body.handle)).size;assert.equal(guards[key],192);world.free();
   }
 }
 const w=makeWorld(),scene=new T.Scene(),{at,put,beam,names,carriers}=mount({...config,world:w,scene});
 const fixed=new Map();
 for(const [name,r,a,b] of [['stock',0,oldEdge.s0-joinM,-.004],['main',0,5.004,oldEdge.s1-joinM],['west',1,5.004,9.0]]){
   const n=Math.ceil((b-a)/.10);
   for(const hand of [-1,1])for(const p of railSteels)for(let j=0;j<n;j++){
     const q=beam(at(r,a+(b-a)*j/n,p.y,hand),at(r,a+(b-a)*(j+1)/n,p.y,hand));
     const c=put(q,p.height,p.width,p.color,undefined,q.span,name+"."+hand+"."+p.y+"."+j).c;
     if(p.y===.19)fixed.set(c.handle,name);
   }
 }
 const mech=carriers().engage(),{rows,pin:lock}=mech,heads=new Set(rows.filter(v=>v.mesh.scale.y===.032).map(v=>v.c.handle));
 assert.equal(heads.size,64);assert.equal(rows.length,192);
 const summary={mode,pin,guards,steel:rows.length,parents:new Set(rows.map(v=>v.c.parent().handle)).size,heads:heads.size,
  staticHeads:fixed.size,orderedNames:digest(rows.map(v=>names.get(v.c.handle))),
  meshes:digest(rows.map(({mesh:m})=>[m.scale.toArray(),m.material.type,m.material.color.getHex(),m.geometry.type,m.visible,m.castShadow,m.receiveShadow,m.layers.mask])),
  lockIndependent:!rows.some(v=>v.c.parent()===lock.parent()),support:[],changes:[],faults:{},run:[],casts:0,overlaps:0};
 assert(summary.lockIndependent);assert.equal(summary.parents,mode==='B'?64:192);
 const car=w.createCollider(R.ColliderDesc.cuboid(1.20,.36,.65));let late=null;
 const shape=new R.Cuboid(1.70,(2.56-.352)/2,1.145), center=f=>f.p.clone().addScaledVector(f.u,(2.56+.352)/2);
 const solid=c=>c.handle!==car.handle&&c.isEnabled()&&!c.isSensor();
 function query(a,b){
  const length=Math.abs(b-a),n=Math.max(1,Math.ceil(length/.26)),block=c=>c.handle===late?.handle?'late':names.get(c.handle)??'other';
  let prev=railFrame(scope.routeAt(a));
  for(let j=1;j<=n;j++){
    const f=railFrame(scope.routeAt(a+(b-a)*j/n)),start=center(prev),to=center(f);
    summary.casts++;const h=w.castShape(start,prev.q,to.clone().sub(start),shape,.022,1,true,undefined,undefined,undefined,undefined,solid);
    if(h)return {freeM:length*(j-1+Math.max(0,Math.min(1,h.time_of_impact)))/n,blockerId:block(h.collider)};
    summary.overlaps++;const c=w.intersectionWithShape(to,f.q,shape,undefined,undefined,undefined,undefined,solid);
    if(c)return {freeM:length*(j-1)/n,blockerId:block(c)};
    prev=f;
  }
  return {freeM:length,blockerId:null}
 }
 const scope=makeS43ScopedRoute({vehicleId,stock:old,west:branch,joinM,testEndM:haltM,carrierEndM:5,
   observer:mech.observe,nativeThrow:mech.nativeThrow,stockProbe:query,westProbe:query});
 const lane={...old,at:scope.routeAt,berthM:haltM},startM=40.6;
 const cart=createRailCart({routes:{main:lane,siding:lane},homeM:startM,switchM:old.lengthM},scope.safeProbe,
   {fixedLane:'main',startM,speedLimitMps:1.15,endContinuous:true});
 const place=s=>{const f=railFrame(scope.routeAt(s));car.setTranslation(f.p.clone().addScaledVector(f.u,.63));car.setRotation(f.q);w.updateSceneQueries()};
 place(startM);
 let tick=0;
 function advance(driving=false){
  const q=cart.view();mech.update(dt,{...q,body:car});const v=scope.refresh();assert(v);
  if(driving){cart.step(dt);place(cart.view().s)}
  w.step();w.updateSceneQueries();tick++;
  return v
 }
 advance();advance();
 assert(scope.view().authorized);
 const wheel=new R.Cylinder(.0655,.16),axis=new Q().setFromAxisAngle(new V(1,0,0),Math.PI/2),capsule=new R.Capsule(.56,.30);
 // Rail-only control port. No ferry, teleport, terrain or assist. Integrate the ordinary
 // game.ts stride-1 velocity and gravity at 60 Hz. Steering targets a point ahead of
 // measured chainage. Neither the carrier nor the harness can set the computed motion.
 // Also retain the first over-driven -3.3 m/s vertical harness as a separate stress case.
 function walk(side,r,hand,stress=false){
   const k=w.createCharacterController(.012);k.enableSnapToGround(.31);k.enableAutostep(.32,.22,false);k.setMaxSlopeClimbAngle(.88);k.setMinSlopeSlideAngle(.92);k.setCharacterMass(49);k.setApplyImpulsesToDynamicBodies(true);
   const foot=d=>at(d<0?0:r,d,.206,hand),spawn=foot(-.13).add(new V(0,.88,0));
   const body=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...spawn.toArray())),actor=w.createCollider(R.ColliderDesc.capsule(.56,.30),body);
   w.updateSceneQueries();
   const path=[],count=162,velocity=new V();let missed=0,gap=0,tracking=0,topContacts=0,progress=-.13,free=0,longestAir=0;
   const samples=Array.from({length:561},(_,i)=>foot(-.2+i*.01));
   function nearest(p){
     let gap=Infinity,j=-1;for(let i=0;i<samples.length;i++){
       const a=samples[i],d=(a.x-p.x)**2+(a.z-p.z)**2;if(d<gap){gap=d;j=i}
     }
     return [j*.01-.2,Math.sqrt(gap)]
   }
   for(let i=0;i<=count;i++){
     const goal=foot(stress?-.13+5.26*i/count:progress+.32),now=new V().copy(body.translation()),desired=goal.clone().sub(now);desired.y=0;
     if(stress){desired.clampLength(0,.041);desired.y=-.055}
     else{
       const speed=Math.hypot(velocity.x,velocity.z),k1=1-Math.exp(-dt*(free?6:speed<1.2?16:12));
       desired.normalize().multiplyScalar(4.62);
       velocity.x+=(desired.x-velocity.x)*k1;velocity.z+=(desired.z-velocity.z)*k1;
       velocity.y=Math.max(-32,velocity.y-dt*9.81);desired.copy(velocity).multiplyScalar(dt);
     }
     k.computeColliderMovement(actor,desired);const grounded=k.computedGrounded(),d=k.computedMovement();
     for(let x=0;x<k.numComputedCollisions();x++){const c=k.computedCollision(x)?.collider;if(c&&(heads.has(c.handle)||fixed.has(c.handle)))topContacts++}
     body.setNextKinematicTranslation(now.add(d));w.step();w.updateSceneQueries();
     const p=body.translation();path.push([p.x,p.y,p.z,grounded]);if(!grounded){missed++;free++;longestAir=Math.max(longestAir,free)}else{free=0;velocity.y=0}
     const [s,lateral]=nearest(p);progress=s;
     const expected=stress?goal:foot(s);
     gap=Math.max(gap,Math.abs(p.y-.86-expected.y));tracking=Math.max(tracking,stress?Math.hypot(p.x-goal.x,p.z-goal.z):lateral);
     if(progress>=5.13&&!stress)break;
   }
   w.removeCharacterController(k);w.removeRigidBody(body);w.updateSceneQueries();
   const rec={side,hand,stress,steps:path.length,missed,longestAir,gap,tracking,topContacts,progress,path:digest(path),ends:[path[0],path.at(-1)]};
   // Keep the initial hard predicate in the record, including any failure on stock.
   rec.firstPredicate=missed===0&&gap<.05&&tracking<.10&&topContacts>0;
   console.log('kcc',mode,JSON.stringify(rec));(summary.walk??=[]).push(rec);
 }
 function support(side){
  const hits={side,wheels:0,capsules:0,maxDropM:0,maxCapsuleErrorM:0,exactSide:0,firstHeadOffArm:[],capsuleSelected:0};
  const obs=mech.observe();assert(obs.seated===side&&obs.locked===side&&obs.railProved&&!obs.moving);
  const eligible=c=>heads.has(c.handle)||['stock',side].includes(fixed.get(c.handle));
  for(const d of [0,...Array.from({length:65},(_,i)=>.004+i*4.992/64),5]){
    const r=side==='west'?1:0,f=railFrame(scope.routeAt(joinM+d)),down=f.u.clone().negate();
    for(const hand of [-1,1]){
     const p=at(r,d,.370,hand),hw=w.castShape(p,f.q.clone().multiply(axis),down,wheel,0,.008,true,undefined,undefined,undefined,undefined,eligible);
     assert(hw,'unsupported '+side+' '+d+' '+hand);hits.wheels++;hits.maxDropM=Math.max(hits.maxDropM,hw.time_of_impact-.004);
     const cp=at(r,d,.206,hand).add(new V(0,.9,0)),hc=w.castShape(cp,new Q(),new V(0,-1,0),capsule,0,.09,true,undefined,undefined,undefined,undefined,solid);
     if(!(hc&&eligible(hc.collider)))hits.firstHeadOffArm.push([d,hand,hc&&names.get(hc.collider.handle),hc?.time_of_impact]);
     assert(hc&&(heads.has(hc.collider.handle)||fixed.has(hc.collider.handle)),'first solid is not a physical rail head '+side+' '+d);
     const reserved=w.castShape(cp,new Q(),new V(0,-1,0),capsule,0,.09,true,undefined,undefined,undefined,undefined,eligible);
     assert(reserved&&eligible(reserved.collider),'missing selected-arm capsule support '+side+' '+d);hits.capsuleSelected++;hits.capsules++;hits.maxCapsuleErrorM=Math.max(hits.maxCapsuleErrorM,Math.abs(hc.time_of_impact-.04));
    }
  }
  for(const {c,mesh} of rows){
    const sideV=new V(0,0,1).applyQuaternion(mesh.quaternion),ray=new R.Ray(new V().copy(c.translation()).addScaledVector(sideV,.09),sideV.negate());
    const hit=w.castRay(ray,.19,true);assert(hit?.collider.handle===c.handle,'missing steel face '+names.get(c.handle));hits.exactSide++;
  }
  summary.support.push(hits)
  if(summary.support.length===1)walk(side,0,-1,true);
  if(summary.support.length<=2)for(const hand of [-1,1])walk(side,side==='west'?1:0,hand)
 }
 support('main');
 function fault(id,c,dy){
  const p={x:0,y:(mode==='A'||id==='pin')?0:railSteels[id==='foot'?0:1].y-railSteels[2].y,z:0};
  const predicted=new V().copy(p).applyQuaternion(c.parent().rotation()).add(c.parent().translation());
  assert(predicted.distanceTo(c.translation())<.00005);
  c.setTranslationWrtParent({x:p.x,y:p.y+dy,z:p.z});w.propagateModifiedBodyPositionsToColliders();w.updateSceneQueries();advance();advance();
  const obs=mech.observe(),denied=scope.safeProbe(41,42,'main');summary.faults[id]={obs,denied};
  assert(denied.blockerId&&!scope.view().authorized,id+' granted');assert(id==='pin'?obs.locked===null:obs.seated===null);
  c.setTranslationWrtParent(p);advance();advance();assert(scope.view().authorized,id+' did not recover')
 }
 fault('foot',rows[9].c,.012);fault('web',rows[47].c,.012);fault('pin',lock,.09);
 const proof=w.castRay(new R.Ray(at(0,.2,.28,-1),new V(0,-1,0)),.113,true);
 assert(heads.has(proof.collider.handle));proof.collider.setEnabled(false);advance();
 summary.faults.head={obs:mech.observe(),denied:scope.safeProbe(41,42,'main')};assert(!summary.faults.head.obs.railProved&&summary.faults.head.denied.blockerId);
 proof.collider.setEnabled(true);advance();advance();assert(scope.view().authorized);
 place(44.1);advance();summary.faults.occupied={obs:mech.observe(),denied:scope.safeProbe(41,42,'main'),request:scope.command('west')};
 assert(summary.faults.occupied.obs.occupied&&!summary.faults.occupied.request&&summary.faults.occupied.denied.blockerId==='s43.unowned-occupancy');
 place(startM);advance();
 let sample=0;
 for(const side of ['west','main','west']){
  const entry={side,start:tick,phases:{},held:0,blocked:0,poses:[]};assert(scope.command(side));assert(!scope.command(side));
  let frozen;
  for(let j=0;j<70;j++){
   if(j===12){place(44.1);frozen=digest(rows.map(x=>x.c.translation()))}
   if(j===16)place(startM);
   const read=advance();
   entry.phases[mech.stage]=(entry.phases[mech.stage]??0)+1;
   if(j>=12&&j<16){assert(read.occupied&&mech.stage==='move'&&digest(rows.map(x=>x.c.translation()))===frozen);entry.held++}
   compare(mode,rows,sample++);
   if(j%8===0)entry.poses.push([tick,mech.stage,new V().copy(rows[95].c.translation()).toArray(),read.occupied]);
   if(mech.stage==='dock')break;
   assert(!scope.view().authorized&&scope.safeProbe(41,42,'main').blockerId);entry.blocked++
  }
  advance();assert.equal(scope.view().selected,side);assert(scope.view().authorized&&entry.held===4&&entry.phases.move&&entry.phases.lock&&entry.phases.unlock);
  entry.end=tick;summary.changes.push(entry);support(side)
 }
 assert.equal(scope.safeProbe(50.5,51.5,'main').blockerId,'s43.closed-test-end');
 const log=label=>{const {s,v,reason,blockedBy,arm}=cart.view();summary.run.push({label,tick,s,v,reason,blockedBy,arm,auth:scope.view(),read:mech.observe()})};
 const track=[];let braking=false,admitted=0,minMargin=99,wallM=0,seen=false,stopped=false,deniedOccupiedThrow=false;
 assert(cart.input('power'));log('power');
 for(let i=0;i<900;i++){
   const q=cart.view();
   if(!seen&&q.s>=42.8){
    assert(scope.safeProbe(q.s,q.s+1.8,'main').blockerId===null);
    wallM=q.s+2.7;const f=railFrame(scope.routeAt(wallM)),p=center(f);
    late=w.createCollider(R.ColliderDesc.cuboid(.07,.9,1.25).setTranslation(p.x,p.y,p.z).setRotation(f.q));w.updateSceneQueries();
    const hit=scope.safeProbe(q.s,q.s+1.8,'main');assert.equal(hit.blockerId,'late');seen=true;summary.faults.late={wallM,hit};log('late-added')
   }
   const read=advance(true),v=cart.view();track.push([v.s,v.v,v.arm,v.reason,v.blockedBy,read.occupied,scope.view().owned]);
   assert(read.locked==='west'&&read.railProved&&scope.view().authorized&&v.reason!=='QUERY_FAULT');
   if(read.occupied){admitted++;assert(scope.view().owned);if(!deniedOccupiedThrow){assert(!scope.command('main'));deniedOccupiedThrow=true}}
   if(late){
    minMargin=Math.min(minMargin,wallM-v.s-1.70-.07);
    assert(!car.intersectsShape(late.shape,late.translation(),late.rotation()));
    if(v.v===0&&v.blockedBy==='late'){assert(v.arm==='brake'&&v.reason==='OBSTACLE');log('auto-stop');stopped=true;
     w.removeCollider(late,false);late=null;w.updateSceneQueries();assert(cart.input('power'));log('resume')}
   }
   if(!braking&&v.s>=48.15){assert(cart.input('brake'));braking=true;log('brake')}
   if(braking&&v.v===0){log('stop');break}
 }
 assert(seen&&stopped&&minMargin>0&&admitted>0&&deniedOccupiedThrow&&braking&&cart.view().s>48.15&&cart.view().s<haltM&&cart.view().v===0);
 summary.travel={track:digest(track),steps:track.length,admitted,minMargin,deniedOccupiedThrow,final:cart.view()};
 summary.sample=sample;w.free();return summary
}
const A=await run('A',base),B=await run('B',candidate);
const report={node:process.version,A,B,pair};writeFileSync(join(out,'turnout.json'),JSON.stringify(report)+'\n');
for(const k of ['steel','heads','staticHeads','orderedNames','meshes','lockIndependent','changes','run','travel','casts','overlaps','faults','support','walk','sample'])assert.deepEqual(A[k],B[k],k);
for(const s of B.walk.filter(t=>!t.stress))assert(s.progress>=5.13&&s.gap<.05&&s.tracking<.10&&s.topContacts>0&&s.ends[1][3],'crossing '+s.side+' '+s.hand);
assert(pair.maxCastingShiftM<.0005&&pair.maxCastingRadians<.001&&pair.maxMeshShiftM<.00005&&pair.maxMeshQ<.00001);
console.log('MATCH',JSON.stringify({pair,samples:B.sample,run:B.travel,checks:B.support,guards:B.guards}));
