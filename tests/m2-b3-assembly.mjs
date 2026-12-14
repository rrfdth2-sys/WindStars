import {weighRod} from "./m2-b3-stock.mjs";
// One opt-in COL asset, one world. No route-specific colliders are swapped.
// Sensor data comes from Rapier bodies / queries, never from commands or meshes.
import { createM2SeatInterlock } from "./m01m2-seat-interlock.mjs";

// Do not accept a model that remains visible but is decoupled physically.
// Fields are sampled at construction, then re-read from each actual handle.
// The test segment includes approach/run-out rails and supporting ties.
// Presence is not enough if a fixed part slides off its designed pose.
// Never compare a hinge to its initial pose; moving feedback is sensed
// separately by independent body, contact and position measurements.
// Validate the actual Rapier shape, including each moving part's local
// mounting transform. Do not use cached JS .shape, display mesh, command
// feedback, or absolute poses for the moving mechanism.
function relativeFrame(T,body){
 return {p:new T.Vector3().copy(body.translation()),inv:new T.Quaternion().copy(body.rotation()).invert()};
}
function pose(T,c,ref){
 const p=c.translation(),q=c.rotation();
 if(!ref)return {p,q};
 return {p:new T.Vector3().copy(p).sub(ref.p).applyQuaternion(ref.inv),
         q:ref.inv.clone().multiply(new T.Quaternion().copy(q))};
}
function stampCollider(R,T,c,ref){
 const kind=c.shapeType(),box=kind===R.ShapeType.Cuboid;
 check(box||kind===R.ShapeType.ConvexPolyhedron,"UNKNOWN_STEEL_SHAPE");
 const h=box?c.halfExtents():null,points=box?null:c.vertices();
 check(box?Math.min(h.x,h.y,h.z)>0:points?.length>=12&&points.every(Number.isFinite),"EMPTY_STEEL_SHAPE");
 return {mask:c.collisionGroups(),solver:c.solverGroups(),active:c.activeCollisionTypes(),kind,
         ...pose(T,c,ref),half:h,points};
}
const same3=(a,b,e=1e-6)=>Math.abs(a.x-b.x)<=e&&Math.abs(a.y-b.y)<=e&&Math.abs(a.z-b.z)<=e;
const sameQ=(a,b)=>{ // q and −q are the same rotation.
 const s=Math.sign(a.w*b.w+a.x*b.x+a.y*b.y+a.z*b.z);
 return s!==0&&Math.abs(a.w-s*b.w)<=1e-6&&Math.abs(a.x-s*b.x)<=1e-6&&
        Math.abs(a.y-s*b.y)<=1e-6&&Math.abs(a.z-s*b.z)<=1e-6;
};
function isPhysical(T,c,s,ref){
 if(!c.isValid()||!c.isEnabled()||c.isSensor()||c.collisionGroups()!==s.mask||
    c.solverGroups()!==s.solver||c.activeCollisionTypes()!==s.active||c.shapeType()!==s.kind)return false;
 const {p,q}=pose(T,c,ref);
 if(!same3(s.p,p,ref?3e-6:1e-6)||!sameQ(s.q,q))return false;
 if(s.half)return same3(s.half,c.halfExtents());
 // Exact local vertices are immutable across a legitimate stroke; querying
 // raw storage also catches shrinkage with an unchanged type and handle.
 const pts=c.vertices();
 if(!pts||pts.length!==s.points.length)return false;
 for(let j=0;j<pts.length;j++)if(pts[j]!==s.points[j])return false;
 return true;
}
const check=(v,msg)=>{if(!v)throw Error("B3_"+msg)};
const clamp=x=>Math.max(0,Math.min(1,x));
const roles=["stock","blade","frog","wing","closure","exit"];
const ids={main:"m2.b3.left.main",branch:"m2.b3.left.branch"};
const pins={blade:"m2.b3.blade",frog:"m2.b3.frog",lock:"m2.b3.lock",occupancy:"m2.b3.occupancy"};
export const gates=()=>createM2SeatInterlock({routeIds:ids,sensorIds:pins,
  leverOptions:{stations:[2.55,7.5],stationWindow:.05,settleTicks:12}});
const label={main:"switch_blade_div_side",branch:"switch_blade_str_side",nose:"frog_point_movable",
  rod:"connecting_rod",lever:"throw_lever",lock:"locking_pin"};
const masses={lever:6,rod:8,pin:1};
const colors={stock:0xb7c9dd,guard:0x708ea8,wing:0xb88556,blade:0x76d8df,frog:0xffce55,
  closure:0x95aebe,exit:0xa6b1c6,sleeper:0x785744,rod:0xba5838,stand:0x58717f,lever:0xe03d1c,pin:0xfde025};
const normalize=(x,[lo,hi])=>(x-lo)/(hi-lo);

// The supplier COL exposes a box at each 12-triangle span. In the host,
// tapered tips and mitered bends are exact 8-corner convex prisms instead.
// The SHA and primitive topology are checked before constructing any solid.
function colliders(R,T,g){
 const p=g.attributes.position,idx=g.index?.array;
 check(p&&idx&&p.count%24===0&&idx.length===p.count*1.5,"NOT_SOLID");
 const out=[];
 for(let i=0;i<p.count;i+=24){
   const corners=new Map(),bounds=new T.Box3();
   for(const k of idx.slice(i*1.5,i*1.5+36)){
     check(k>=i&&k<i+24,"SPAN_INDEX");
     const v=new T.Vector3().fromBufferAttribute(p,k);
     bounds.expandByPoint(v);corners.set(v.toArray().join(),v);
   }
   check(corners.size===8,"SHAPE_DRIFT");
   const vv=[...corners.values()];
   if(vv.every(v=>["x","y","z"].every(k=>v[k]===bounds.min[k]||v[k]===bounds.max[k]))){
     const halves=bounds.getSize(new T.Vector3()).multiplyScalar(.5);
     check(Math.min(...halves.toArray())>0,"DEGENERATE_BOX");
     out.push(R.ColliderDesc.cuboid(...halves.toArray()).setTranslation(...bounds.getCenter(new T.Vector3()).toArray()));
   }else{
     const c=R.ColliderDesc.convexHull(Float32Array.from(vv.flatMap(v=>v.toArray())));
     check(c,"DEGENERATE_HULL");out.push(c);
   }
 }
 return out;
}

export function oneAssembly({R,T,w,group,models,origin,show,options,proxy,apron}){
 const {X,Y,Z}=origin;
 const V=(...v)=>new T.Vector3(...v),Q=()=>new T.Quaternion();
 const base=Q().setFromAxisAngle(V(0,1,0),Math.PI/2), shift=V(X+4,Y,Z);
 const toWorld=v=>V(...v).applyQuaternion(base).add(shift);
 const local=b=>V().copy(b.translation()).sub(shift).applyQuaternion(base.clone().invert());
 const asset=models.single.clone(true).children[0],info=asset.userData;
 check(info.schema==="m2.b3.lab.v1"&&asset.children.length===33,"WRONG_ASSET");
 check(Object.keys(info.sensors).length===9,"SENSOR_SET");
 // The slot has 80 µm clearance on either side; the solver's factory
 // contact tolerance (1 mm) would swallow it. Candidate local world only.
 w.integrationParameters.normalizedAllowedLinearError=.00005;
 if(options.deepSolve)w.numInternalPgsIterations=4;
 let slider=null;
 const anchor=w.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(...shift.toArray()).setRotation(base));
 const parts=new Map(),steel=new Map(),extras=new Map(),owned=new Set();
 const grade=(name)=>parts.get(name);
 const one=(id)=>grade(label[id]);
 const zero=V(0,0,0);
 for(const m of [...asset.children]){
   check(m.isMesh&&!parts.has(m.name),"ROLE_MISSING_OR_DUPLICATE");
   const {component:role,motion,limits}=m.userData;
   const pos=m.position.clone(), game=toWorld(pos.toArray()), q=base.clone().multiply(m.quaternion);
   const descs=colliders(R,T,m.geometry),isRail=roles.includes(role);
   const node={id:m.name,role,motion,limits,axis:motion?.slice(-1),mesh:m,pos,cols:[]};
   node.top=m.userData.headSpans??descs.length;
   if(role==="blade"||role==="frog")check(node.top===(role==="blade"?13:1)&&descs.length>node.top,"MISSING_DOG");
   parts.set(m.name,node);
   if(show){
     m.material=new T.MeshBasicMaterial({color:colors[role]});
     m.position.copy(game);m.quaternion.copy(q);group.add(m);
   }
   const d=motion?R.RigidBodyDesc.dynamic().setCanSleep(false).setGravityScale(0):
     R.RigidBodyDesc.fixed();
   node.body=w.createRigidBody(d.setTranslation(...game.toArray()).setRotation(q));
   if(motion)node.body.setAdditionalSolverIterations(options.deepSolve?12:8);
   if(role==="rod"&&models.steelRod)slider=weighRod(m.geometry);
   for(const [i,desc] of descs.entries()){
     const name=(i>=node.top?"link_":"")+m.name+":"+i;
     // Candidate steel density (kg/m³), not supplied or calibrated A2 mass.
     if(motion==="hinge_y")desc.setDensity(7850);
     else if(role==="rod"&&slider)desc.setMass(slider.massKg[i]);
     else if(motion)desc.setMass(masses[role]/descs.length);
     const c=w.createCollider(desc.setFriction(0).setRestitution(0),node.body);
     node.cols.push(c);owned.add(c.handle);
     (isRail&&i<node.top?steel:extras).set(name,c);
   }
   if(role==="rod"&&slider){
     slider.physicalKg=node.body.mass();
     check(Math.abs(slider.physicalKg-slider.totalKg)<1e-4,"WEIGHT_DRIFT");
   }
   if(motion){
     const a=V();a[node.axis]=1;
     const revolute=motion.startsWith("hinge");
     const pivot=pos.clone();
     if(!revolute)pivot[node.axis]=0;
     const data=revolute?R.JointData.revolute(pivot,zero,a):R.JointData.prismatic(pivot,zero,a);
     if(motion==="hinge_y"){
       const journal=R.JointData.revolute(zero,zero,a);
       journal.limitsEnabled=true;journal.limits=[Math.min(...limits)-limits[0],Math.max(...limits)-limits[0]];
       // One bearing pedestal per spindle. A shared root for all three
       // multibodies gave an unreachable trap on Rapier 0.17.3.
       const bearing=w.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(...game.toArray()).setRotation(q));
       node.joint=w.createMultibodyJoint(journal,bearing,node.body,true);
       node.guided=true;node.bearing=bearing;
       const moment=node.body.principalInertia(),u=V(0,1,0).applyQuaternion(Q().copy(node.body.principalInertiaLocalFrame()).invert());
       const offset=node.body.localCom();
       node.inertia=moment.x*u.x**2+moment.y*u.y**2+moment.z*u.z**2+node.body.mass()*(offset.x**2+offset.z**2);
       continue;
     }
     if(motion==="slide_x"||motion==="slide_y"){
       const support=R.JointData.prismatic(zero,zero,a);
       support.limitsEnabled=true;support.limits=[Math.min(...limits)-limits[0],Math.max(...limits)-limits[0]];
       const shield=w.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(...game.toArray()).setRotation(q));
       node.joint=w.createMultibodyJoint(support,shield,node.body,true);
       node.slide=true;
       continue;
     }
     const joint=w.createImpulseJoint(data,anchor,node.body,true);
     joint.setLimits(Math.min(...limits),Math.max(...limits));
     joint.configureMotorModel(R.MotorModel.AccelerationBased);
     node.joint=joint;
   }
 }
 // A measured exit continuation: two separate steel rails on visible ties.
 // No overlay in the frog or throat; join exactly at the surveyed exit plane.
 const port=info.ports.branch,v=V(...port.gameOutward),side=V(-v.z,0,v.x);
 const exitBase=V(X,Y,Z).add(V(...port.gameRelative)),outQ=Q().setFromAxisAngle(V(0,1,0),-Math.atan2(v.z,v.x));
 const span=7.5;
 function outlet(name,lateral,along,height,size,role){
   const center=exitBase.clone().addScaledVector(v,along).addScaledVector(side,lateral);
   center.y+=height;
   const c=w.createCollider(R.ColliderDesc.cuboid(...size.map(x=>x/2))
     .setFriction(0).setRestitution(0).setTranslation(...center.toArray()).setRotation(outQ));
   owned.add(c.handle); (role==="exit"?steel:extras).set(name,c);
   if(show){
     const m=new T.Mesh(new T.BoxGeometry(...size),new T.MeshBasicMaterial({color:colors[role]}));
     m.position.copy(center);m.quaternion.copy(outQ);group.add(m);
   }
 }
 for(const s of [-1,1])outlet("branch_runout_"+s,s*.53,span/2,-.03,[span,.06,.06],"exit");
 for(let j=.25;j<span;j+=.50)outlet("branch_tie_"+j,0,j,-.09,[.16,.06,1.58],"sleeper");
 const movers=[...parts.values()].filter(n=>n.motion);
 check(movers.length===6&&Object.values(label).every(k=>grade(k)?.joint),"NO_MECHANISM");
 const original=[...parts.values()];
 const ref=original.map(n=>[n.id,n.body.handle,n.cols.map(c=>c.handle),n.joint?.handle]);
 for(const n of original) {
   const mount=n.motion?relativeFrame(T,n.body):null;
   n.stamps=n.cols.map(c=>stampCollider(R,T,c,mount));
 }
 // These handles are not children of the B3 COL node, but are essential
 // parts of the exact same protected segment. Capture after construction.
 const runout=[...steel,...extras].filter(([id])=>id.startsWith("branch_runout_")||id.startsWith("branch_tie_"));
 const external=[...proxy,...runout,...[...apron].map(([h,id])=>[id,w.getCollider(h)])].map(
   ([id,c])=>({id,c,stamp:stampCollider(R,T,c,null)}));
 check(proxy.size===4&&runout.length===17&&apron.size>2&&
   new Set(external.map(e=>e.id)).size===external.length&&
   new Set(external.map(e=>e.c.handle)).size===external.length,"INCOMPLETE_APPROACH");
 const sound=e=>isPhysical(T,e.c,e.stamp,null);
 const attached=n=>!!n&&n.body.isValid()&&n.body.isEnabled()&&n.body.isDynamic()===!!n.motion&&
   (!n.motion||n.joint.isValid())&&n.cols.length>0&&n.cols.length===n.stamps.length&&n.cols.every(c=>c.isValid());
 // One full geometry scan per synchronous readback, independent of lever,
 // pin, and occupancy. Never memoize across a step or an M2 request.
 const intact=n=>{
   if(!attached(n))return false;
   const mount=n.motion?relativeFrame(T,n.body):null;
   return n.cols.every((c,i)=>isPhysical(T,c,n.stamps[i],mount));
 };
 const sync=()=>{
    if(!show)return;
    for(const n of parts.values()){
      n.mesh.visible=intact(n);
      if(n.mesh.visible){n.mesh.position.copy(n.body.translation());n.mesh.quaternion.copy(n.body.rotation());}
    }
 };
 const val=n=>{
   // Read only after verifying this part in the current acquisition.
   if(n.motion.startsWith("slide"))return local(n.body)[n.axis];
   const q=base.clone().invert().multiply(Q().copy(n.body.rotation()));
   const a=2*Math.atan2(q[n.axis],q.w);
   return Math.atan2(Math.sin(a),Math.cos(a));
 };
 const u=n=>normalize(val(n),n.limits);
 const command=(id,x)=>{
   const n=one(id);
   if(!intact(n))return;
   const [a,b]=n.limits;
   if(id==="rod")return; // passive only: eccentric crank, captured pins and guides
   if(n.guided){
      const v=n.body.angvel().y;
      n.body.resetTorques(true);
      n.body.addTorque(V(0,-n.inertia*3*v,0),true);return;
   }
   if(n.slide){
     const velocity=n.body.linvel().y;
     n.body.resetForces(true);
     const f=Math.max(-80,Math.min(80,n.body.mass()*(3600*(a+clamp(x)*(b-a)-val(n))-120*velocity)));
     n.body.addForce(V(0,f,0),true);return;
   }
   n.joint.configureMotorPosition(a+clamp(x)*(b-a),3600,120);
 };
 const hit=(state,id,p,top)=>{
    const n=one(id);
    if(!Number.isFinite(state[id]))return false;
    return n.cols.some(c=>c.containsPoint(toWorld([p[0],top-.020,p[2]])));
 };
 const anchors=info.sensors;
 const readPin=(state,name)=>{
   if(!Number.isFinite(state.rod)||!Number.isFinite(state.lock))return false;
   // A pin has only vertical travel. Route identity comes from the *other*
   // solid: which physical hole of the carriage is under the seated pin.
   const rod=one("rod"),slot=V(...anchors[name]).sub(rod.pos)
     .applyQuaternion(Q().copy(rod.body.rotation())).add(rod.body.translation());
   const lock=one("lock"),b=lock.body.translation();
   return Math.hypot(b.x-slot.x,b.z-slot.z)<.0015&&Math.abs(b.y-Y-.035)<.0006&&
     lock.cols.some(c=>c.containsPoint(slot));
 };
 const occupied=()=>{
   const zones={};
   for(const [k,where] of Object.entries(anchors))if(k.startsWith("occupancy_")){
     const exit=k.endsWith("diverging_exit"),rot=exit?
       base.clone().multiply(Q().setFromAxisAngle(V(0,1,0),-Math.PI/6)):base;
     let count=0;
     const p=toWorld(where);p.y+=.865;
     w.intersectionsWithShape(p,rot,new R.Cuboid(.76,.85,.35),c=>{
       if(!owned.has(c.handle)&&!c.isSensor())count++;return true;
     });
     zones[k]=count;
   }
   // Also protect the gaps between detectors, including a stationary vehicle
   // fully inside the turnout, not just wheel pulses at the three ports.
   let block=0;
   w.intersectionsWithShape(toWorld([-.75,1.05,3.45]),base,new R.Cuboid(1.58,.852,3.45),c=>{
     if(!owned.has(c.handle)&&!c.isSensor())block++;return true;
   });
   return {zones,block,busy:block>0||Object.values(zones).some(Boolean)};
 };
 const sensors=()=>{
    const ready=new Set(original.filter(intact));
    const p=Object.fromEntries(Object.keys(label).map(k=>[k,ready.has(one(k))?u(one(k)):NaN]));
    const speed=Object.fromEntries(Object.keys(label).map(k=>{
      const n=one(k);if(!ready.has(n))return [k,Infinity];
      const v=n.motion.startsWith("slide")?n.body.linvel():n.body.angvel();
      return [k,Math.hypot(v.x,v.y,v.z)];
    }));
    const b0=hit(p,"main",anchors.blade_div_closed_sensor,.18);
    const b1=hit(p,"branch",anchors.blade_str_closed_sensor,.18);
    const n0=hit(p,"nose",anchors.frog_straight_seat_sensor,.18);
    const n1=hit(p,"nose",anchors.frog_diverging_seat_sensor,.18);
    const l0=readPin(p,"lock_pin_straight_sensor"), l1=readPin(p,"lock_pin_diverging_sensor");
    const occupancy=occupied(),missing=original.filter(n=>!ready.has(n)).map(n=>n.id);
    for(const e of external)if(!sound(e))missing.push(e.id);
    const end=(a,b,list)=>!missing.length&&a!==b&&list.every(k=>Math.abs(p[k]-(b?1:0))<=.002&&speed[k]<.012)?
        (b?"branch":"main"):null;
    const blade=end(b0,b1,["main","branch","rod","lever"]),nose=end(n0,n1,["nose"]);
    const lock=end(l0,l1,["rod"])&&speed.lock<.004?(l1?"branch":"main"):null;
    const seated=blade&&blade===nose?blade:null;
    const bolt=!trip&&seated&&lock===seated?lock:null;
    const pawls=["main","branch","nose"].map(id=>{
      const n=one(id),j=dogs.get(id);
      return !!j&&j.isValid()&&j.body1().handle===n.bearing.handle&&j.body2().handle===n.body.handle;
    });
    const locked=pawls.every(Boolean)?bolt:null;
    return {p,speed,bolt,pawls,flags:[b0,b1,n0,n1,l0,l1],occupancy,missing,blade,nose,lock,seated,locked};
 };
 function m2Input(tick,t,sample,grant=null){
   const {p,blade,nose,lock,locked,occupancy}=t;
   const tag=(key,route)=>({sensorId:pins[key],tick,routeId:ids[route]??null});
   return {tick,s:sample.s,velocityMps:sample.vx,actual:{
     // Fixed forward fixture, not a new gearbox or a game movement grant.
     gearPosition:1,gearDetent:true,turnoutPosition:clamp(p.lever),turnoutDetent:!!locked},
     grant,m2:{
       blade:{...tag("blade",blade),position:clamp(p.main),seated:!!blade,travelling:t.speed.main>.012||t.speed.branch>.012},
       frog:{...tag("frog",nose),position:clamp(p.nose),seated:!!nose,travelling:t.speed.nose>.012},
       lock:{...tag("lock",lock),locked:!trip&&!!t.locked},
       occupancy:{...tag("occupancy",locked??t.seated??"main"),clear:!occupancy.busy}
     }};
 }
 const holdOnTrip=new Map();
 let phase="locked",goal="main",elapsed=0,trip=null,handle=0;
 function request(route){
   const t=sensors();
   if(!Object.hasOwn(ids,route)||trip||phase!=="locked"||!t.locked||t.occupancy.busy||route===t.locked)return false;
   phase="release";goal=route;elapsed=0;return true;
 }
 // Ideal pin-operated spindle catches, expressed as supplementary solver
 // constraints at existing bearings. A catch locks the ACTUAL measured
 // relative frames without changing either solid or overwriting its pose.
 // Finite backlash and the separate jaw solids remain active. The catches
 // are not proof of a detailed pawl geometry or structural load rating.
 const dogs=new Map();
 function lockJaw(id,arm){
   const n=one(id);
   if(!arm&&dogs.has(id)){
     w.removeImpulseJoint(dogs.get(id),true);
     dogs.delete(id);
   }else if(arm&&!dogs.has(id)){
     const b=n.bearing;
     const angle=Q().copy(b.rotation()).invert().multiply(Q().copy(n.body.rotation()));
     const lock=R.JointData.fixed(zero,angle,zero,Q());
     dogs.set(id,w.createImpulseJoint(lock,b,n.body,true));
   }
 }
 function drive(sub=0){
   const t=sensors();
   if(t.missing.length)trip="MISSING_SOLID";
   else if(!Object.values(t.p).every(Number.isFinite))trip="NONFINITE_POSE";
   if(phase!=="locked"&&t.occupancy.busy)trip="OCCUPIED";
   if(!sub&&phase!=="locked"&&!trip){
      if(++elapsed>145)trip="STROKE_TIMEOUT";
      if(Math.abs(t.p.rod-t.p.lever)>.15||Math.abs(handle-t.p.lever)>.15)trip="ROD_STALL";
      if(["main","branch","nose"].some(k=>Math.abs(t.p.rod-t.p[k])>.12))trip="FOLLOWER_DISAGREEMENT";
   }
   // Missing hardware must never self-heal, even for a single substep.
   if(dogs.size&&!t.pawls.every(Boolean))trip="MISSING_CATCH";
   if(!trip&&phase==="locked"&&!dogs.size&&t.bolt&&!t.occupancy.busy)
     for(const id of ["main","branch","nose"])lockJaw(id,true);
   if((!trip&&phase==="release"&&!t.occupancy.busy)||t.missing.includes(label.lock))
     for(const id of ["main","branch","nose"])lockJaw(id,false);
   if(trip){
      for(const k of ["lever","lock"]){
        if(!Number.isFinite(t.p[k]))continue;
        if(!holdOnTrip.has(k))holdOnTrip.set(k,t.p[k]);
        command(k,holdOnTrip.get(k));
      }
      for(const k of ["main","branch","nose"])command(k);
      phase="fault";return;
   }
   if(phase==="release"&&Math.abs(t.p.lock-1)<.005&&t.speed.lock<.012)phase="travel";
   if(!sub&&phase==="travel"){
     handle=clamp(handle+(goal==="main"?-1:1)/60);
     if(t.seated===goal)phase="engage";
   }
   if(phase==="engage"&&t.bolt===goal)phase="locked";
   // Only the handle and the locking pin are actuated. The rod receives
   // no commands; all three hinge joints have passive bearing drag only.
   // Their positions are consequences of load transfer at the solid jaws.
   command("lock",phase==="release"||phase==="travel"?1:0);
   command("lever",handle);
   for(const k of ["main","branch","nose"])command(k);
 }
 function removeCatch(id){
    const j=dogs.get(id);check(j?.isValid(),"NO_CATCH");
    w.removeImpulseJoint(j,true);
 }
 function withdraw(id,index=0){
    const n=one(id)??grade(id);check(intact(n)&&n.cols.at(index),"BAD_WITHDRAWAL");
    w.removeCollider(n.cols.at(index),true);
    n.mesh.visible=false;
 }
 function blocker(center,half){
   const p=toWorld(center);
   const c=w.createCollider(R.ColliderDesc.cuboid(...half).setRotation(base).setTranslation(...p.toArray()));
   if(show){
     const m=new T.Mesh(new T.BoxGeometry(...half.map(v=>2*v)),new T.MeshBasicMaterial({color:0xff1010}));
     m.position.copy(p);m.quaternion.copy(base);group.add(m);
   }
   return c;
 }
 const sameSet=()=>external.every(sound)&&parts.size===original.length&&original.every((n,i)=>intact(n)&&parts.get(ref[i][0])===n&&
    n.body.handle===ref[i][1]&&n.joint?.handle===ref[i][3]&&n.cols.length===ref[i][2].length&&
    n.cols.every((c,j)=>c.handle===ref[i][2][j]));
 return {steel,extras,info,slider,parts,sync,sensors,drive,m2Input,request,withdraw,removeCatch,blocker,sameSet,
  state:()=>({phase,goal,elapsed,trip}),ids};
}
