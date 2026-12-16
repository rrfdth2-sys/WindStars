import assert from "node:assert/strict";
/** One removable graduated carrier; no fitted prototype outside this fixture.
 * Coordinates are two cross-sections of the already surveyed s43 lanes. */
export function carryNearCommon({R,T,main,branch,railFrame,railSteels,soilWorld,land,pinnedRegionStart}){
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
 station("common",0,-1.4,-.004);station("main",0,windowM+.004,windowM+1.4);station("west",1,windowM+.004,windowM+1.4);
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
 return {fixture:"single articulated running pair, one common entrance, actual selected bolts and switch-occupancy body",
   nativeSteelParts:members.length,fixedReceivingParts:fixed.size,sharedApproachCount:1,localRestWindowM:windowM,
   longestGeometricMemberDeltaM:Math.max(...members.map(m=>Math.abs(m.endLengthM[0]-m.endLengthM[1]))),
   testedMovingStates:81,interferingStates:sweep.length,firstInterference:sweep[0]??null,lastInterference:sweep.at(-1)??null,
   stoppingReadbacks:rest,negativePinAndOccupancyNoAuthorization:true,routeConnections:[],
   installedInOperationalG:false,result:sweep.length||rest.some(r=>r.wheelUnsupported||r.maxWheelDropM>.004||r.clearanceHits||r.railTopMaxM>.004)?"HOLD":"NATIVE_PRECHECK_ONLY"};
}
