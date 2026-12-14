// DEV-only rail bench. The body, mount, impulses and base force law are the
// 130c77b/6c0e09f fixture. A true rail can vanish; a position is never written
// after spawn. A host tick owns all actuation; CCD is kept on at every substep.
import {fixture as f,nativeMain} from "./m2-steel-head.mjs";
// Reference damper for relative wheel/body heave only (not a guarantee
// that pitch, roll and lateral modes are critically damped). Carrier plus
// the equal sprung quarter form a reduced mass, k in N/m, c in N·s/m.
export function heaveDamper(total,carrier,k){
 if(![total,carrier,k].every(Number.isFinite)||carrier<=0||total<=4*carrier||k<=0)
   throw Error("M2_INVALID_QUARTER_CAR");
 return 2*Math.sqrt(k*carrier*(1-4*carrier/total));
}
export function makeRig(host,models,scene,options={}){
 const {R,T,Physics,step}=host;
 const {show=false,substeps=1,rectangular=true,missingNose=false,layout=nativeMain,
  pitch=false,steer=false,roll=false,lateralDamping=false}=options;
 if(!Number.isSafeInteger(substeps)||substeps<1||substeps>16)throw Error("invalid substep budget");
 const physics=new Physics(),w=physics.world;
 if(Math.abs(w.timestep-step)>1e-7||step!==1/60)throw Error("host timestep changed");
 w.timestep=step/substeps;
 const origin=options.localFrame?{X:0,Y:0,Z:0}:{X:-32,Y:142,Z:31};
 const {X,Y,Z}=origin,C=R.ColliderDesc;
 const V=(x,y,z)=>new T.Vector3(x,y,z),q=new T.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2);
 const group=new T.Group(),cart=new T.Group(),proxy=new Map();
 if(show){
   // Coordinates are local to this dedicated host Physics world. The display
   // group alone is placed over the original isolated test location.
   if(options.localFrame)group.position.set(-32,142,31);
   group.add(cart);scene.add(group)
 }
 const mesh=(parent,geo,color,x,y,z,rot)=>{
  if(!show)return;
  const obj=new T.Mesh(geo,new T.MeshBasicMaterial({color}));obj.position.set(x,y,z);
  if(rot)obj.quaternion.copy(rot);parent.add(obj);return obj;
 };
 const fixed=(shape,x,y,z)=>shape.setTranslation(x,y,z).setFriction(0).setRestitution(0);
 function box(x,y,z,sx,sy,sz,color){
  if(show)mesh(group,new T.BoxGeometry(sx,sy,sz),color,x,y,z);
  return w.createCollider(fixed(C.cuboid(sx/2,sy/2,sz/2),x,y,z));
 }
 // The deck and approach stop BEFORE the candidate; no slab or duplicate rail.
 const {start:S0,end:S1}=f,length=28;
 // Off-steel audit includes the old approach and run-out, not just B3's
 // own sleepers. Keep these in a distinct map; never include them as steel.
 const apron=new Map();
 const floor=(s0,s1)=>apron.set(box(X+(s0+s1)/2,Y-.25,Z,s1-s0,.5,3.6,0x4d535c).handle,"deck_"+s0);
 floor(0,S0);floor(S1,length);
 for(let s=.25;s<length;s+=.62)
  if(s+.12<S0||s-.12>S1)apron.set(box(X+s,Y+.035,Z,.24,.07,1.63,0x775946).handle,"approach_tie_"+s);
 const addRail=(a,b,tag)=>{
  for(const side of [-1,1])proxy.set(tag+(side<0?"_right":"_left"),
   box(X+(a+b)/2,Y+.124,Z+side*f.halfGauge,b-a,.112,f.headWidth,0xacb3bf));
 };
 addRail(0,S0,"entry"); addRail(S1,length,"runout");
 const assembly=layout({R,T,models,w,group,vec:V,show,box,origin,rectangular,missingNose,mesh,options,proxy,apron});
 const steel=new Map([...proxy,...assembly.steel]);
 const steelNames=new Map([...steel].map(([key,v])=>[v.handle,key]));
 const other=new Map([...assembly.extras].map(([key,v])=>[v.handle,key]));
 if(options.auditApron)for(const [handle,role] of apron){
   if(steelNames.has(handle)||other.has(handle))throw Error("M2_AMBIGUOUS_BEARING");
   other.set(handle,role);
 }
 const bodyDesc=R.RigidBodyDesc.dynamic().setTranslation(X+2.55,Y+.805,Z)
    .setCanSleep(false).setCcdEnabled(true);
 if(pitch||steer||roll)bodyDesc.enabledRotations(roll,steer,pitch);else bodyDesc.lockRotations();
 const body=w.createRigidBody(bodyDesc);
 if(options.sprung)body.setAdditionalSolverIterations(options.deepSolve?12:8);
 function cartBox(x,y,z,sx,sy,sz,color,mass){
   if(show)mesh(cart,new T.BoxGeometry(sx,sy,sz),color,x,y,z);
   return w.createCollider(fixed(C.cuboid(sx/2,sy/2,sz/2),x,y,z).setMass(mass),body);
 }
 // Experimental suspension only, not a change to the rigid B2 comparator.
 // Move 4 × 12 kg out of the chassis into wheel carriers. Nothing is added to
 // the original 280 kg. Guide dynamics and sprung mass belong to this rig
 // only; this test does not install any parallel A2 runtime.
 const sprung=!!options.sprung,wm=sprung?12:0;
 const rates=sprung?{stiffnessNPerM:24000,dampingNsPerM:options.critical?heaveDamper(f.mass,wm,24000):720}:null;
 const hull=cartBox(0,-.16,0,f.carLength,.68,1.24,0x835444,220-4*wm);
 const load=cartBox(0,.413,0,2.04,.50,1.03,0xd69556,60);
 const pivots=[],displayWheels=[],wheelDistance=[0,0,0,0];
 function cylinder(x,z,r,half,color,axle){
   const edge=options.fillet??0;
   if(![0,.006].includes(edge))throw Error("unreviewed wheel profile");
   if(show){
    // Match the optional rounded rim of the physical collider. No change to
    // the measured outboard bounds, rolling radius, flange lip or wheelbase.
    const section=[];
    if(edge)for(const side of [-1,1])for(let i=0;i<=6;i++){
       const theta=(side<0?i-6:i)*Math.PI/12;
       section.push(new T.Vector2(r-edge+edge*Math.cos(theta),side*(half-edge)+edge*Math.sin(theta)));
    }
    if(edge){section.unshift(new T.Vector2(0,-half));section.push(new T.Vector2(0,half))}
    const parent=sprung?displayWheels.at(-1):cart;
    const wx=sprung?0:x, wy=sprung?0:-.46, wz=sprung&&r===.16?0:z;
    mesh(parent,edge?new T.LatheGeometry(section,40):new T.CylinderGeometry(r,r,half*2,24),color,wx,wy,wz,q);
    if(r===.16){
     const pivot=new T.Group();pivot.position.set(wx,wy,wz+Math.sign(z)*(half+.005));
     parent.add(pivot);pivots.push(pivot);
     mesh(pivot,new T.BoxGeometry(.024,.205,.01),0xaf8150,0,0,0);
    }
   }
   return w.createCollider(fixed(edge?C.roundCylinder(half-edge,r-edge,edge):C.cylinder(half,r),sprung?0:x,sprung?0:-.46,sprung?(r===.16?0:z):z).setRotation(q).setMass(r===.16?wm:0),axle);
 }
 const treads=[],flanges=[],bogies=[];
 for(const x of [-f.wheelbase/2,f.wheelbase/2])for(const side of [-1,1]){
   const axle=sprung?w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(X+2.55+x,Y+.345,Z+side*f.halfGauge)
     .setCanSleep(false).setCcdEnabled(true)):body;
   if(sprung){
      bogies.push(axle);
      if(show){
        const assembly=new T.Group();group.add(assembly);displayWheels.push(assembly);
        mesh(assembly,new T.BoxGeometry(.062,.23,.045),0xe9aa63,0,.14,.01*side);
        mesh(cart,new T.BoxGeometry(.105,.15,.084),0x684d30,x,-.236,side*f.halfGauge);
      }
      const jd=R.JointData.prismatic(V(x,-.46,side*f.halfGauge),V(0,0,0),V(0,1,0));
      const j=w.createImpulseJoint(jd,body,axle,true);j.setContactsEnabled(false);
      // 38 mm each way. Rest offset is the quarter-car static sag at
      // 24 kN/m. Passive ForceBased spring and damper (720 N·s/m control);
      // no commanded height, no rail samples and no artificial downforce.
      j.setLimits(-.038,.038);
      j.configureMotorModel(R.MotorModel.ForceBased);
      j.configureMotorPosition(-(f.mass-4*wm)*9.81/4/rates.stiffnessNPerM,rates.stiffnessNPerM,rates.dampingNsPerM);
   }
   treads.push(cylinder(x,side*f.halfGauge,.16,.06,0x344458,axle));
   flanges.push(cylinder(x,sprung?side*(.454-f.halfGauge):side*.454,.212,.022,0xadb9c2,axle));
 }
 const combinedMass=()=>body.mass()+bogies.reduce((sum,b)=>sum+b.mass(),0);
 if(combinedMass()!==f.mass)throw Error("M2_BENCH_MASS_DRIFT");
 const startX=body.translation().x;
 let rollDistance=0;
 const direction=()=>V(1,0,0).applyQuaternion(new T.Quaternion().copy(body.rotation())).setY(0).normalize();
 function sync(){
  if(!show)return;
  cart.position.copy(body.translation());cart.quaternion.copy(body.rotation());
  for(const [i,pivot] of pivots.entries()){
    if(sprung){
      displayWheels[i].position.copy(bogies[i].translation());
      displayWheels[i].quaternion.copy(bogies[i].rotation());
    }
    pivot.rotation.z=-(sprung?wheelDistance[i]:options.axialDrive?rollDistance:body.translation().x-startX)/.16;
  }
  assembly.sync?.();
 }
 const norm=v=>Math.hypot(v.x,v.y,v.z);
 function sample(){
   const p=body.translation(),v=body.linvel(),om=body.angvel();
   return {s:p.x-X,y:p.y-Y,z:p.z-Z,vx:v.x,vy:v.y,vz:v.z,speed:norm(v),angular:norm(om)};
 }
 // Active contact, normal impulse and positive vertical reaction are separate.
 const collect=(wheels,sub,details)=>{
  treads.forEach((t,i)=>{
   const s=t.translation().x-X;
   const o=wheels[i];
   let present=false,up=0;
   w.contactPairsWith(t,b=>{
    const role=steelNames.get(b.handle),nonRail=other.get(b.handle);
    if(!role&&!nonRail)return;
    w.contactPair(t,b,(m,flipped)=>{
     const n=m.normal(),ny=flipped?n.y:-n.y;
     for(let j=0;j<m.numContacts();j++){
      const impulse=Math.max(0,m.contactImpulse(j));
      if(!role){if(impulse>0)o.offSteelNs+=impulse;continue}
      if(ny<=0)continue;
      present=true;
      o.minGap=Math.min(o.minGap,m.contactDist(j));
      o.maxNormalY=Math.max(o.maxNormalY,ny);
      o.ns+=impulse;
      up+=impulse*ny;
      if(impulse>0)o.roles[role]=(o.roles[role]??0)+impulse;
     }
    });
   });
   o.s=s;o.upNs+=up;
   if(!present)o.blank.push(sub);
   if(up>0)o.loaded++;
   if(details)o.samples.push([s,present?1:0,up]);
  });
 };
 const record=()=>treads.map(()=>({ns:0,upNs:0,roles:{},maxNormalY:0,offSteelNs:0,
  s:0,minGap:Infinity,blank:[],loaded:0,samples:[]}));
 let last=record(),supported=0;
 function advance(command=0,{details=false,tickBefore,observeSub,free=false}={}){
  const load=record();
  const v=body.linvel(),m=combinedMass();
  const axis=options.axialDrive?direction():V(1,0,0),lon=axis.dot(v),sign=Math.sign(lon);
  // This is the previous one-sided flat A/P test law, not a new controller.
  // A negative motor limit is a braking limit; no signed A grants are issued.
  const drag=sign*Math.min(Math.abs(lon)*m/step,108+34*Math.abs(lon));
  const force=command*m+drag;
  const motor=free?0:options.axialDrive&&force*lon>=0?
    Math.max(-640,Math.min(640,force)):options.axialDrive?
    Math.max(-900,Math.min(900,force)):Math.max(-900,Math.min(640,force));
  const side=lateralDamping&&supported>=2?Math.max(-50,Math.min(50,-m*v.z)):0;
  // The new diagnostic may use the earlier 50 N side-force ceiling, but
  // projected on the *actual car's* transverse axis, never a route tangent.
  // Only dissipate kinetic energy with load on two or more physical treads.
  let guide=0;
  if(!sprung&&options.contactDamping&&last.filter(t=>t.upNs>0).length>=2){
    const slip=v.z*axis.x-v.x*axis.z;
    const gain=Math.abs(lon)<.05?1/step:5;
    guide=Math.max(-50,Math.min(50,-gain*m*slip));
  }
  body.resetForces(true);if(sprung)body.resetTorques(true);
  body.addForce(V(axis.x*(motor-drag)-guide*axis.z,0,axis.z*(motor-drag)+side+guide*axis.x),true);
  if(sprung&&options.contactDamping&&last.filter(t=>t.upNs>0).length>=2){
    for(let i=0;i<4;i+=2){
      if(!last[i].upNs&&!last[i+1].upNs)continue;
      const c=V().copy(treads[i].translation()).lerp(treads[i+1].translation(),.5);
      const vel=body.velocityAtPoint(c);
      const slip=vel.z*axis.x-vel.x*axis.z;
      // Oppose lateral slip at each loaded axle; the 50 N total stays
      // unchanged. Reset both accumulated forces and moments every tick.
      const load=Math.min(25,Math.max(-25,-m*40*.5*slip));
      guide+=load;
      body.addForceAtPoint(V(-load*axis.z,0,load*axis.x),c,true);
    }
  }
  for(let i=0;i<substeps;i++){
    tickBefore?.(i);w.step();
    if(options.axialDrive)rollDistance+=direction().dot(body.linvel())*w.timestep;
    if(show&&sprung)for(const [i,b] of bogies.entries())wheelDistance[i]+=direction().dot(b.linvel())*w.timestep;
    collect(load,i,details);observeSub?.(load,i);
  }
  last=load;supported=load.filter(o=>!o.blank.length).length;
  sync();return {wheels:load,supported,motor,drag,side,guide};
 }
 const criticalContacts=(visit)=>{
   const result={};
   for(const [name,list] of [["flange",flanges],["body",[hull,load]]])
    for(const c of list)w.contactPairsWith(c,b=>{
     const role=steelNames.get(b.handle)??other.get(b.handle);
     if(!role)return;
     w.contactPair(c,b,(m,flip)=>{
      for(let i=0;i<m.numContacts();i++){
       const impulse=m.contactImpulse(i);
       if(impulse>0&&visit)visit(name,list.indexOf(c),role,b,m,i,flip,impulse);
       if(impulse>0)result[name+"."+role]=(result[name+"."+role]??0)+impulse;
      }
     });
    });
   return result;
 };
 const free=()=>{if(show)scene.remove(group);w.free()};
 return {w,origin,group,rates,combinedMass,bogies,body,hull,load,treads,flanges,assembly,sample,sync,advance,direction,steelNames,other,
   last:()=>last,criticalContacts,substeps,free};
}
