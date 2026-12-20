import assert from "node:assert/strict";
/** One removable graduated carrier; no fitted prototype outside this fixture.
 * Coordinates are two cross-sections of the already surveyed s43 lanes. */
export function carryNearCommon({R,T,main,branch,railFrame,railSteels,soilWorld,land,pinnedRegionStart,loadedDrivers}){
 const V=T.Vector3,Q=T.Quaternion,up=new V(0,1,0),w=soilWorld;
 const windowM=5,n=32,routes=[main,branch],offset=[pinnedRegionStart,0];
 const c=(half,p,q,body)=>w.createCollider(R.ColliderDesc.cuboid(...half).setTranslation(...p.toArray()).setRotation(q),body);
 const sect=(r,s,h)=>{const f=railFrame(routes[r].at(offset[r]+s));return f.p.clone().addScaledVector(f.u,h);};
 const run=(r,s,hand,h)=>{const f=railFrame(routes[r].at(offset[r]+s));return f.p.clone().addScaledVector(f.right,.53*hand).addScaledVector(f.u,h);};
 const solidStart=w.createRigidBody(R.RigidBodyDesc.fixed());
 const shape=(a,b,pad=.002)=>{
   const f=b.clone().sub(a),length=f.length();f.normalize();
   const right=f.clone().cross(up).normalize(),u=right.clone().cross(f);
   return {p:a.clone().lerp(b,.5),q:new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(f,u,right)),length:length+pad};
 };
 // Exact stock throat is represented once. Fixed receiving wings are
 // separated from the moving carrier by the actual 8mm local-style gap.
 const fixed=new Set(),active=new Set(),fixedBy=new Map(),members=[];
 const station=(sid,r,a,b)=>{
   for(const hand of [-1,1])for(const rail of railSteels)for(let i=0,l=Math.ceil((b-a)/.10);i<l;i++){
     const lo=a+(b-a)*i/l,hi=a+(b-a)*(i+1)/l;
     const f=shape(run(r,lo,hand,rail.y),run(r,hi,hand,rail.y),0);
     const id=c([f.length/2,rail.height/2,rail.width/2],f.p,f.q,solidStart).handle;
     fixed.add(id);fixedBy.set(id,sid);
   }
 };
 const apron=loadedDrivers?4.0:1.4;
 station("common",0,-apron,-.004);station("main",0,windowM+.004,windowM+apron);station("west",1,windowM+.004,windowM+apron);
 const lerp=(s,hand,h,t)=>run(0,s,hand,h).lerp(run(1,s,hand,h),t);
 function pose(m,t){
   return shape(lerp(m.a,m.hand,m.profile.y,t),lerp(m.b,m.hand,m.profile.y,t),0);
 }
 for(const hand of [-1,1])for(const profile of railSteels)for(let j=0;j<n;j++){
   const m={a:.004+j*(windowM-.008)/n,b:.004+(j+1)*(windowM-.008)/n,hand,profile};
   const f=pose(m,0),g=pose(m,1);
   const body=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...f.p.toArray()).setRotation(f.q));
   // Each discrete member keeps physical length during actuation. The
   // shorter telescopic setting is tested, never silently animated longer.
   const half=[Math.min(f.length,g.length)/2,profile.height/2,profile.width/2];
   const part=c(half,new V(),new Q(),body);
   active.add(part.handle);members.push({...m,half,body,part,endLengthM:[f.length,g.length]});
 }
 const end=[];for(const r of [0,1])end.push(sect(r,windowM-.03,.14));
 const pin=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...end[0].toArray()));
 const pinCol=c([.014,.022,.014],new V(),new Q(),pin);
 const actor=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(end[0].x+8,end[0].y,end[0].z));
 const actorShape=c([.55,.33,1.2],new V(),new Q(),actor);
 const guard=sect(0,windowM/2,.4);
 const occup=()=>!!w.intersectionWithShape(guard,new Q(),new R.Cuboid(2.6,.65,3.0),undefined,undefined,undefined,undefined,x=>x.handle===actorShape.handle);
 function step(t,engaged=false,busy=false){
   for(const e of members){
     const f=pose(e,t);e.body.setNextKinematicTranslation(f.p);e.body.setNextKinematicRotation(f.q);
   }
   const endp=end[0].clone().lerp(end[1],t);
   pin.setNextKinematicTranslation(endp.clone().addScaledVector(up,engaged?0:.09));
   actor.setNextKinematicTranslation(guard.clone().add(new V(busy?0:8,0,0)));
   w.step();w.updateSceneQueries();
 }
 function latch(which,dir){
   const wanted=end[which],measured=pinCol.translation();
   return dir===1&&!occup()&&new V(measured.x,measured.y,measured.z).distanceTo(wanted)<.002&&
     members.every(e=>new V().copy(e.part.translation()).distanceTo(pose(e,which).p)<.002);
 }
 const sweep=[];
 for(let i=0;i<=80;i++){
   const t=i/80;step(t);
   const bad=new Set();
   for(const m of members){
     const p=m.part.translation();
     w.intersectionsWithShape(p,m.part.rotation(),new R.Cuboid(...m.half),other=>{
       if(other.handle===land.handle)bad.add("soil");else if(fixed.has(other.handle))bad.add(fixedBy.get(other.handle));
       return true;
     },undefined,undefined,undefined,undefined,m.part);
   }
   if(bad.size)sweep.push({t,hits:[...bad]});
 }
 const rest=[];
 for(const r of [0,1]){
   step(r,true);
   assert(latch(r,1)&&!latch(r,-1)&&!latch(1-r,1));
   for(const direction of [1,-1]){
     let railTopRays=0,missed=0,clearanceHits=0,railTopMaxM=0,wheelUnsupported=0,maxWheelDropM=0;
     const expected=r===0?"main":"west",gaps=[];
     const wheel=new R.Cylinder(.131/2,.16),wheelAxis=new Q().setFromAxisAngle(new V(1,0,0),Math.PI/2);
     for(let i=0;i<=270;i++){
       const d=-.6+6.2*(direction===1?i:270-i)/270;
       const source=d<0?0:r;
       const f=railFrame(routes[source].at(offset[source]+d));
       for(const hand of [-1,1]){
         const p=run(source,d,hand,.206),ray=new R.Ray(p.clone().addScaledVector(f.u,.11),f.u.clone().negate());
         const hit=w.castRay(ray,.144,true,undefined,undefined,undefined,undefined,x=>active.has(x.handle)||["common",expected].includes(fixedBy.get(x.handle)));
         if(hit){railTopRays++;railTopMaxM=Math.max(railTopMaxM,Math.abs(hit.timeOfImpact-.11));}else {missed++;gaps.push(d);}
         // A point ray can fall into a nominal butt gap that a real
         // 320mm wheel bridges. Cast the real wheel solid through the
         // existing 4mm vertical allowance; no added contact geometry.
         const center=run(source,d,hand,.366).addScaledVector(f.u,.004);
         const hitWheel=w.castShape(center,f.q.clone().multiply(wheelAxis),f.u.clone().negate(),wheel,0,.008,true,
           undefined,undefined,undefined,undefined,x=>active.has(x.handle)||["common",expected].includes(fixedBy.get(x.handle)));
         if(!hitWheel)wheelUnsupported++;
         else maxWheelDropM=Math.max(maxWheelDropM,Math.max(0,hitWheel.time_of_impact-.004));
         const flange=run(source,d,hand,.18).addScaledVector(f.right,-hand*.057);
         if(w.intersectionWithShape(flange,f.q,new R.Cuboid(.014,.022,.013),undefined,undefined,undefined,undefined,
           x=>active.has(x.handle)||fixed.has(x.handle)))clearanceHits++;
       }
     }
     rest.push({route:expected,direction,railTopRays,missed,clearanceHits,railTopMaxM,wheelUnsupported,maxWheelDropM,firstGapM:gaps.length?Math.min(...gaps):null,lastGapM:gaps.length?Math.max(...gaps):null});
   }
   step(r,false);assert(!latch(r,1));step(r,true,true);assert(occup()&&!latch(r,1));
 }
 const loaded=loadedDrivers?runLoaded():undefined;
 function runLoaded(){
   const {createRailCart,createHoldDriver}=loadedDrivers,dt=1/60,origin=3.2,length=windowM+2*origin;
   const wheel=new R.Cylinder(.131/2,.16),wheelAxis=new Q().setFromAxisAngle(new V(1,0,0),Math.PI/2);
   const shell=new R.Cuboid(1.20,.36,.62),root=new V(0,.72,0);
   const vehicle=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,-90,0).setAdditionalMass(280));
   c([1.20,.36,.62],root,new Q(),vehicle).setDensity(0);
   for(const axle of [-.78,.78])for(const sign of [-1,1]){
     w.createCollider(R.ColliderDesc.cylinder(.131/2,.16).setDensity(0)
       .setTranslation(axle,.366,sign*.53).setRotation(wheelAxis),vehicle);
   }
   const gateProbe=sector=>railFrame(routes[0].at(offset[0]+sector));
   const zones=[];
   for(let d=.16;d<windowM;d+=.32)zones.push(gateProbe(d).p.addScaledVector(up,.68));
   const realOccupation=()=>zones.some(p=>!!w.intersectionWithShape(p,new Q(),new R.Cuboid(.18,.8,1.20),
     undefined,undefined,undefined,undefined,h=>h.parent()?.handle===vehicle.handle));
   const routesRun=[],wrap=(r,d)=>{const a=d<0?0:r;return routes[a].at(offset[a]+d);};
   function lockRead(r){
     const wanted=end[r],measured=pinCol.translation();
     return new V().copy(measured).distanceTo(wanted)<.002&&members.every(e=>new V().copy(e.part.translation()).distanceTo(pose(e,r).p)<.002);
   }
   function placed(r,d){
     const f=railFrame(wrap(r,d));vehicle.setNextKinematicTranslation(f.p);vehicle.setNextKinematicRotation(f.q);
     w.step();w.updateSceneQueries();
     assert(new V().copy(vehicle.translation()).distanceTo(f.p)<.0001);
   }
   for(const [r,name] of [[0,"main"],[1,"west"]])for(const direction of [1,-1]){
     const sample=s=>wrap(r,s-origin),lane={branch:"main",edges:[],lengthM:length,berthM:length,at:sample};
     const route={schema:"windstars.rail.gameplay.v1",id:"s43."+name,gaugeM:1.06,maxGrade:.16,homeM:0,
       routes:{main:lane,siding:lane},switchM:origin};
     const fallback=direction===1?0:length;
     step(r,false,false);placed(r,fallback-origin);
     assert.equal(Math.round(vehicle.mass()),280);
     let lease=false,rejectedWhileOccupied=0,physicalSteps=0,firstEntry=null,lastRelease=null,heldAfterSensorClear=0,prevS=fallback,maxDs=0;
     const requestTurn=(next)=>{if(realOccupation()||lease)return false;step(next,true,false);return lockRead(next);};
     let wheelsCount=0,unsupported=0,obstacle=null,maxWheelDrop=0;
     const probe=(from,to)=>{
       const sign=Math.sign(to-from)||direction, boundaries=[origin-1.7,origin+windowM+1.7],
         limit=sign===1?boundaries[0]:boundaries[1],inside=Math.max(from,to)>=boundaries[0]&&Math.min(from,to)<=boundaries[1];
       if(inside&&(!lease||!lockRead(r)||sign!==direction))return {freeM:Math.max(0,Math.min(Math.abs(to-from),sign*(limit-from))),blockerId:"s43.physical-pin-not-authorized"};
       return {freeM:Math.abs(to-from),blockerId:null};
     };
     // Wrong direction or retracted pin cannot move a real car into the
     // zone. No forced kinematic entry or per-route collision suppression.
     const rejected=createRailCart(route,probe,{fixedLane:"main",startM:fallback,speedLimitMps:.8,
       localReverse:{minimum:()=>0,maxMps:.8},endContinuous:true,reverseContinuous:true});
     if(direction<0){rejected.input("brake");assert(rejected.input("reverse"));}
     rejected.input("power");
     for(let i=0;i<900;i++){
       rejected.step(dt);placed(r,rejected.view().s-origin);
       assert(!realOccupation(),"unlocked physical probe entered: "+name+" "+direction+" "+(rejected.view().s-origin));
     }
     const denial=rejected.view();
     assert(denial.blockedBy==="s43.physical-pin-not-authorized"&&denial.v===0);
     step(r,true,false);assert(lockRead(r)&&!realOccupation());
     lease=true;
     const train=createRailCart(route,probe,{fixedLane:"main",startM:denial.s,speedLimitMps:1.15,
       localReverse:{minimum:()=>0,maxMps:1.15},endContinuous:true,reverseContinuous:true});
     if(direction<0){train.input("brake");assert(train.input("reverse"));}
     prevS=denial.s;
     const driver=createHoldDriver(train);
     const supports=h=>active.has(h.handle)||["common",name].includes(fixedBy.get(h.handle));
     const solidBox=h=>h.handle===land.handle||fixed.has(h.handle)||active.has(h.handle);
     for(let i=0;i<1300;i++){
       driver.apply(direction,dt);train.step(dt);
       const q=train.view(),d=q.s-origin,ds=Math.abs(q.s-prevS);maxDs=Math.max(maxDs,ds);prevS=q.s;
       placed(r,d);
       const f=railFrame(wrap(r,d)),bodyCentre=root.clone().applyQuaternion(f.q).add(f.p);
       if(w.intersectionWithShape(bodyCentre,f.q,shell,undefined,undefined,undefined,undefined,solidBox))
          {obstacle={d,kind:"vehicle shell intersects steel or ground"};break;}
       for(const axle of [-.78,.78]){
         const a=railFrame(wrap(r,d+axle));
         for(const sign of [-1,1]){
           const p=a.p.clone().addScaledVector(a.u,.370).addScaledVector(a.right,sign*.53);
           const hit=w.castShape(p,a.q.clone().multiply(wheelAxis),a.u.clone().negate(),wheel,0,.008,true,
             undefined,undefined,undefined,undefined,supports);
           wheelsCount++;if(!hit)unsupported++;else maxWheelDrop=Math.max(maxWheelDrop,Math.max(0,hit.time_of_impact-.004));
         }
       }
       const inside=realOccupation();
       if(inside){
         if(firstEntry===null)firstEntry=d;
         assert(lease&&lockRead(r));
         // The command may be asked, never physically moved while occupied.
         assert(!requestTurn(1-r));
         assert(lockRead(r));
         rejectedWhileOccupied++;
       }else if(firstEntry!==null&&lastRelease===null){
         if(direction===1?d>windowM+1.70:d< -1.70){lastRelease=d;lease=false;}
         else{assert(lease&&!requestTurn(1-r));heldAfterSensorClear++;}
       }
       physicalSteps++;
       if(direction>0?q.s>=length-.001:q.s<=.001)break;
     }
     // Values may fail; do not coerce to pass, or grant runtime authority.
     routesRun.push({name,direction,unlockedStoppedAtM:denial.s-origin,massKg:vehicle.mass(),physicalSteps,
       firstEntryM:firstEntry,releaseCentreM:lastRelease,occupancyLockedFrames:rejectedWhileOccupied,heldBeyondPhysicalSensorFrames:heldAfterSensorClear,maxDsM:maxDs,
       wheelsCount,unsupported,maxWheelDropM:maxWheelDrop,obstacle,farStopM:train.view().s-origin,
       complete:firstEntry!==null&&lastRelease!==null&&unsupported===0&&!obstacle&&(direction===1?train.view().s>=length-.001:train.view().s<=.001)});
   }
   return {model:"production RailCart and hold driver; one 280kg Rapier kinematic car, body clearance and actual four-wheel support sampled per tick",
     routes:routesRun,passed:routesRun.every(q=>q.complete),web:"NOT RUN",publicGrant:false};
 }
 return {fixture:"single articulated running pair, one common entrance, actual selected bolts and switch-occupancy body",
   nativeSteelParts:members.length,fixedReceivingParts:fixed.size,sharedApproachCount:1,localRestWindowM:windowM,
   longestGeometricMemberDeltaM:Math.max(...members.map(m=>Math.abs(m.endLengthM[0]-m.endLengthM[1]))),
   testedMovingStates:81,interferingStates:sweep.length,firstInterference:sweep[0]??null,lastInterference:sweep.at(-1)??null,
   stoppingReadbacks:rest,loaded,negativePinAndOccupancyNoAuthorization:true,routeConnections:[],
   installedInOperationalG:false,result:sweep.length||rest.some(r=>r.wheelUnsupported||r.maxWheelDropM>.004||r.clearanceHits||r.railTopMaxM>.004)?"HOLD":"NATIVE_PRECHECK_ONLY"};
}
