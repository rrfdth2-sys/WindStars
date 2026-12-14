// DEV-only sensor/grant rejection rig. M2 is real; the grant is an
// intentionally adversarial INPUT. There is no positive movement authority.
import { makeRig } from "./m2-native-rig.mjs";
import { gates, oneAssembly } from "./m2-b3-assembly.mjs";

function check(v,msg){if(!v)throw Error("M2/negative: "+msg)}
const snapshot=t=>({catches:t.pawls,flags:t.flags.map(Number).join(""),locked:t.locked,
  missing:t.missing,occupied:t.occupancy,stroke:Object.fromEntries(Object.entries(t.p)
    .map(([k,x])=>[k,Number.isFinite(x)?+x.toFixed(6):null]))});
const actual=(a,observeSub)=>a.advance(0,{free:true,observeSub,tickBefore(i){a.assembly.drive(i)}});
const grant=(tr,tick,turnout="main")=>({tick,turnout,routeId:tr.ids[turnout],
  direction:1,moveGrantM:.01,targetSpeedMps:.5});

// Sum only solver contacts. Comparison of requested positions is not force transfer.
function contactPairNs(w,c,b){
 let ns=0;
 w.contactPair(c,b,m=>{
   for(let j=0;j<m.numContacts();j++)ns+=Math.max(0,m.contactImpulse(j));
 });
 return ns;
}
function chain(a){
 const names=new Map(),ns={};
 const tr=a.assembly,rod=tr.parts.get("connecting_rod");
 for(const n of tr.parts.values())if(n.motion&&n!==rod){
   ns[n.id]=0;
   n.cols.forEach(c=>names.set(c.handle,n.id));
 }
 return {ns,observe(){
   for(const c of rod.cols)a.w.contactPairsWith(c,b=>{
     const name=names.get(b.handle);
     if(name)ns[name]+=contactPairNs(a.w,c,b);
   });
 }};
}

function proofLoad(host,models,scene,withdraw,deepSolve=false){
 const a=makeRig(host,models,scene,{layout:oneAssembly,localFrame:true,substeps:6,deepSolve}),tr=a.assembly;
 try{
   prime(a,gates());
   const r=tr.parts.get("connecting_rod").body,t=chain(a),z=r.translation().z;
   if(withdraw)tr.withdraw("lock");
   let maxTravelM=0;
   // A measured pin must actually carry side load; a withdrawal comparison
   // is made in a separate world. The standing car is never driven here.
   r.addForce({x:0,y:0,z:-100},true);
   for(let i=0;i<12;i++)actual(a,()=>{t.observe();maxTravelM=Math.max(maxTravelM,Math.abs(r.translation().z-z))});
   r.resetForces(true);
   return {withdraw,inputN:100,ticks:12,maxTravelM,lockContactNs:t.ns.locking_pin};
 }finally{a.free()}
}

function prime(a,g){
 const tr=a.assembly;
 for(let n=0;n<50;n++)actual(a);
 for(let n=0;n<14;n++){
   const r=tr.sensors();
   check(r.locked==="main"&&!r.occupancy.busy,"wrong initial setup");
   const reply=g.step(tr.m2Input(n,r,a.sample()));
   check(!reply.permit&&!!reply.handshake===(n===13),"initial handshake "+n);
   actual(a);
 }
}

const missingParts={
    guard_near:["guard_branch",0],
    guard_far:["guard_branch",-1],
    wing:["wing_branch_in",0],
    closure:["closure_branch",-1]
};
const disconnectedParts={
  guide_mask:["guard_branch",c=>c.setCollisionGroups(0)],
  lock_mask:["locking_pin",c=>c.setSolverGroups(0)],
  blade_mask:["switch_blade_str_side",c=>c.setActiveCollisionTypes(0)],
  sensor_nose:["frog_point_movable",c=>c.setSensor(true)],
  open_seat:["tie_04",c=>c.setEnabled(false)]
};
// Keep tag, handle and shape type intact. Only the physical hull changes.
function lowerHull(c,R){
  check(c.shapeType()===R.ShapeType.ConvexPolyhedron,"expected convex steel");
  const v=c.vertices();
  for(let i=1;i<v.length;i+=3)v[i]*=.6;
  c.setShape(new R.ConvexPolyhedron(v));
}
const componentFaults={
  cut_closure:["closure_branch:9","closure_branch",lowerHull],
  cut_wing:["wing_branch_in:0","wing_branch_in",lowerHull],
  cut_blade:["switch_blade_div_side:4","switch_blade_div_side",lowerHull],
  offset_blade:["switch_blade_str_side:4","switch_blade_str_side",c=>{
     c.setTranslationWrtParent({x:0,y:-.016,z:0});
  }],
  twisted_blade:["switch_blade_div_side:4","switch_blade_div_side",c=>{
     c.setRotationWrtParent({x:0,y:Math.sin(.12),z:0,w:Math.cos(.12)});
  }],
  branch_exit_sensor:["branch_runout_1","branch_runout_1",c=>c.setSensor(true)],
  straight_exit_disabled:["runout_right","runout_right",c=>c.setEnabled(false)],
  entry_unloaded:["entry_left","entry_left",c=>c.setSolverGroups(0)],
  branch_seat_disabled:["branch_tie_0.25","branch_tie_0.25",c=>c.setCollisionGroups(0)],
  closure_dropped:["closure_branch:9","closure_branch",c=>{
    const p=c.translation();c.setTranslation({x:p.x,y:p.y-.006,z:p.z});
  }],
  wing_rotated:["wing_branch_in:0","wing_branch_in",c=>c.setRotation({x:0,y:0,z:0,w:1})],
  shrunken_entry:["entry_right","entry_right",c=>{
    const h=c.halfExtents();c.setHalfExtents({x:h.x,y:h.y-.004,z:h.z});
  }]
};
const mutations=[...Object.keys(missingParts),...Object.keys(componentFaults),...Object.keys(disconnectedParts),"missing_nose","missing_dog","pin_removed","missing_catch","unlocked","jam","frog_jam","not_seated",
     "occupied_entry","occupied_main","occupied_diverging","occupied_middle",
     "occupied_during_throw","wrong_route"];
function negative(host,models,scene,kind,deepSolve=false){
 const a=makeRig(host,models,scene,{layout:oneAssembly,localFrame:true,substeps:6,deepSolve}), tr=a.assembly;
 try{
   const g=gates();prime(a,g);
   const at=a.sample().s;
   let obstacle,contactNs=0,requested=null;
   const wind=(n)=>{
     for(let i=0;i<n;i++){
       actual(a,()=>{
         if(!obstacle)return;
         const name=kind==="jam"?"switch_blade_div_side":"frog_point_movable";
         for(const c of tr.parts.get(name).cols)contactNs+=contactPairNs(a.w,c,obstacle);
       });
     }
   };
   if(Object.hasOwn(componentFaults,kind)){
     const [role,name,breakIt]=componentFaults[kind];
     const h=[...a.steelNames,...a.other].find(([,id])=>id===role)?.[0];
     check(h!==undefined,"role absent before injection");
     const c=a.w.getCollider(h);
     check(c.isValid()&&c.isEnabled()&&!c.isSensor()&&tr.sameSet(),"invalid initial member");
     breakIt(c,host.R);
     // WrtParent changes are reflected in raw world pose at the next solve.
     if(kind==="offset_blade"||kind==="twisted_blade")wind(1);
     check(c.isValid()&&c.handle===h&&!tr.sameSet()&&tr.sensors().missing.includes(name),"drift accepted");
     check(!tr.sensors().locked&&!tr.request("branch"),"motion with broken approach");
     wind(2);
     check(tr.state().trip==="MISSING_SOLID","drift not latched");
   }else if(Object.hasOwn(disconnectedParts,kind)){
     const [name,breakIt]=disconnectedParts[kind],part=tr.parts.get(name);
     const hardware=part.cols[0],handle=hardware.handle;
     breakIt(hardware);
     check(hardware.isValid()&&hardware.handle===handle,"expected retained hardware");
     check(!tr.sameSet()&&!tr.sensors().locked&&!tr.request("branch"),"decoupled hardware accepted");
     wind(2);
     check(tr.state().trip==="MISSING_SOLID"&&tr.sensors().missing.includes(name),"unlatched hardware loss");
   }else if(Object.hasOwn(missingParts,kind)){
     const [name,index]=missingParts[kind];
     tr.withdraw(name,index);wind(2);
     const seen=tr.sensors();
     check(!tr.sameSet()&&!seen.locked&&seen.missing.includes(name)&&
           tr.state().trip==="MISSING_SOLID"&&!tr.request("branch"),"fixed loss not detected");
   }else if(kind==="missing_catch"){
     tr.removeCatch("nose");wind(2);
     check(tr.state().trip==="MISSING_CATCH"&&!tr.sensors().locked,"missing latch rearmed");
   }else if(kind==="missing_nose"||kind==="pin_removed"||kind==="missing_dog"){
     tr.withdraw(kind==="pin_removed"?"lock":"nose",kind==="missing_dog"?-1:0);wind(2);
     check(!tr.sameSet(),"loss not detected");
   }else if(kind==="frog_jam"||kind==="jam"||kind==="not_seated"||kind==="unlocked"||kind==="occupied_during_throw"){
     if(kind==="jam")obstacle=tr.blocker([-.415,.149,1.55],[.02,.022,.04]);
     if(kind==="frog_jam")obstacle=tr.blocker([-.405,.148,4.880],[.012,.020,.016]);
     a.w.updateSceneQueries();requested=tr.request("branch");
     check(requested,"release refused before fault");
     wind(kind==="unlocked"?10:kind.endsWith("jam")?152:38);
     if(kind==="occupied_during_throw"){
       tr.blocker([0.,.8,3.5],[.22,.3,.3]);a.w.updateSceneQueries();wind(5);
       check(tr.state().trip==="OCCUPIED","late obstruction ignored");
     }
     if(kind.endsWith("jam")){
       check(contactNs>0&&tr.state().trip&&!tr.sensors().lock,"no physical obstruction or unsafe lock");
     }
     if(kind==="unlocked")check(tr.sensors().p.lock>.9&&!tr.sensors().lock,"pin retraction not observed");
     if(kind==="not_seated"){
       const {p}=tr.sensors();check(p.main>.05&&p.main<.95&&!tr.sensors().seated,"not mid-stroke");
     }
   }else if(kind.startsWith("occupied_")){
     const zone={occupied_entry:"entry",occupied_main:"straight_exit",occupied_diverging:"diverging_exit"}[kind];
     const key="occupancy_sensor_"+zone;
     const p=zone?[...tr.info.sensors[key]]:[0.,.18,3.5];p[1]=.71;
     tr.blocker(p,[.14,.32,.13]);a.w.updateSceneQueries();wind(1);
     const r=tr.sensors();
     check(r.occupancy.busy&&(!zone||r.occupancy.zones[key]>0),"occupancy probe miss "+kind);
     requested=tr.request("branch");check(!requested,"live switch accepted over object");
     check(r.locked==="main","occupied turnout changed");
   }
   const sensor=tr.sensors(),next=grant(tr,14,kind==="wrong_route"?"branch":"main");
   const o=g.step(tr.m2Input(14,sensor,a.sample(),next));
   check(!o.permit&&o.motorDirection===0&&o.handshake===null&&o.brake!=="none","unsafe grant "+kind);
   if(Object.hasOwn(componentFaults,kind)||Object.hasOwn(disconnectedParts,kind)||Object.hasOwn(missingParts,kind)||["missing_nose","missing_dog","pin_removed","missing_catch","jam","frog_jam","wrong_route"].includes(kind)||kind.startsWith("occupied_"))
     check(o.brake==="emergency","expected emergency: "+kind);
   check(Math.abs(a.sample().s-at)<.001,"negative moved the stationary cart");
   return {kind,permit:o.permit,handshake:o.handshake,brake:o.brake,reason:o.m2Reason,
      trip:tr.state().trip,requested,obstructionImpulseNs:contactNs,observed:snapshot(sensor)};
 }finally{a.free()}
}

// Examine real contact pairs when an actuator refuses a stroke. Report
// instantaneous readings, including end-gap and impulse; no physics writes.
function failurePairs(a){
 const entries=[],map=new Map(),pairs=[];
 for(const n of a.assembly.parts.values())for(const [j,c] of n.cols.entries()){
   if(!c.isValid())continue;
   const part={c,index:entries.length,name:n.id+":"+j,moving:!!n.motion};
   entries.push(part);map.set(c.handle,part);
 }
 for(const x of entries)a.w.contactPairsWith(x.c,b=>{
    const y=map.get(b.handle);if(!y||x.index>=y.index||(!x.moving&&!y.moving))return;
    a.w.contactPair(x.c,b,(m,rev)=>{
      for(let i=0;i<m.numContacts();i++){
        const force=m.contactImpulse(i);if(force<=0)continue;
        const p=m.normal();
        pairs.push({a:x.name,b:y.name,impulseNs:force,gapM:m.contactDist(i),
          normal:[p.x,p.y,p.z].map(v=>rev?-v:v)});
      }
    });
 });
 return pairs.sort((a,b)=>b.impulseNs-a.impulseNs).slice(0,10);
}

function fullStroke(host,models,scene,render,deepSolve=false){
 const a=makeRig(host,models,scene,{layout:oneAssembly,localFrame:true,substeps:6,deepSolve, show:!!render}),tr=a.assembly;
 try{
   const g=gates();prime(a,g);
   const start=snapshot(tr.sensors());
   const inputs=tr.m2Input(14,tr.sensors(),a.sample(),grant(tr,14));
   const positive=g.step(inputs);
   check(positive.permit&&positive.motorDirection===1,"negative harness permanently closed");
   // No step ever hands the artificial positive output to the motor.
   const cycles=[];
   for(let lap=0;lap<6;lap++){
     const tchain=chain(a);
     const target=lap%2?"main":"branch";
     check(tr.request(target),"throw refused "+lap);
     let failure=null,mid,unlocked=0,arrived=0,maxError=0,early=0;
     const prior=tr.sensors(),minima={...prior.p},maxima={...prior.p};
     for(let k=1;k<=130;k++){
       actual(a,tchain.observe);const t=tr.sensors();
       if(!failure&&tr.state().trip)failure={k,position:t.p,pairs:failurePairs(a)};
       check(tr.sameSet(),"replaced member");
       for(const key of Object.keys(t.p)){
         minima[key]=Math.min(minima[key],t.p[key]);maxima[key]=Math.max(maxima[key],t.p[key]);
         check(t.p[key]>-.005&&t.p[key]<1.005,"limit breach "+key+":"+t.p[key]);
       }
       if(t.p.lock>.99)unlocked++;
       if(Math.abs(t.p.rod-.5)<.025&&!mid)mid=snapshot(t);
       if(t.p.rod>.02&&t.p.rod<.98&&(t.lock||t.locked||t.p.lock<.99))early++;
       for(const key of ["main","branch","nose"])maxError=Math.max(maxError,Math.abs(t.p.rod-t.p[key]));
       if(t.locked===target&&!arrived)arrived=k;
     }
     const final=tr.sensors();
     check(mid&&arrived&&final.locked===target&&unlocked>0&&!early&&!tr.state().trip,
       "throw failed: "+JSON.stringify({failure,lap,target,unlocked,arrived,mid,early,maxError,
         bounds:{minima,maxima},final:snapshot(final),speed:final.speed,state:tr.state()}));
     for(const key of Object.keys(minima))check(minima[key]<.005&&maxima[key]>.995,"incomplete "+key);
     for(const [name,ns] of Object.entries(tchain.ns))if(name!=="locking_pin")check(ns>0,"unloaded chain "+name);
     cycles.push({target,rodContactNs:tchain.ns,firstLockedTick:arrived,pinWithdrawnTicks:unlocked,maxFollowerDelta:maxError,
       prematureLockTicks:early,mid,final:snapshot(final)});
     if(lap===0)render?.(a);
   }
   return {initial:start,slider:tr.slider,samePhysicalBodies:tr.sameSet(),permanentJointCount:6,additionalCatches:3,
      strokeTicks:cycles.length*130,cycles,controlWitness:"hypothetical matching grant recognised at rest; not sent to traction"};
 }finally{a.free()}
}

export function preflight(host,models,scene,render,deepSolve=false){
 const t=performance.now();
 const negatives=mutations.map(k=>negative(host,models,scene,k,deepSolve));
 const pin=[false,true].map(remove=>proofLoad(host,models,scene,remove,deepSolve));
 check(pin[0].lockContactNs>0&&pin[1].lockContactNs===0&&pin[0].maxTravelM<pin[1].maxTravelM,"pin did not hold");
 const stroke=fullStroke(host,models,scene,render,deepSolve);
 return {schema:"m2.b3.host.rejections.v3",step:host.step,ms:performance.now()-t,
    negatives,pin,stroke,deepSolve,gate:"ISOLATED_STATIONARY_ONLY",authority:"HOLD",throughDrive:"NOT RUN",
    leverLink:"physical crank to carriage, both blade pins and insert crank; insert and blades are passive, no follower drives",
    android:"NOT RUN"};
}
