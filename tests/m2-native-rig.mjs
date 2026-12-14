// DEV-only rail bench. The body, mount, impulses and base force law are the
// 130c77b/6c0e09f fixture. A true rail can vanish; a position is never written
// after spawn. A host tick owns all actuation; CCD is kept on at every substep.
import {fixture as f,nativeMain} from "./m2-steel-head.mjs";
export function makeRig(host,models,scene,options={}){
 const {R,T,Physics,step}=host;
 const {show=false,substeps=1,rectangular=true,missingNose=false,layout=nativeMain,
  pitch=false,steer=false,roll=false,lateralDamping=false}=options;
 if(!Number.isSafeInteger(substeps)||substeps<1||substeps>16)throw Error("invalid substep budget");
 const physics=new Physics(),w=physics.world;
 if(Math.abs(w.timestep-step)>1e-7||step!==1/60)throw Error("host timestep changed");
 w.timestep=step/substeps;
 const X=-32,Y=142,Z=31,origin={X,Y,Z},C=R.ColliderDesc;
 const V=(x,y,z)=>new T.Vector3(x,y,z),q=new T.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2);
 const group=new T.Group(),cart=new T.Group(),proxy=new Map();
 if(show){group.add(cart);scene.add(group)}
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
 const floor=(s0,s1)=>box(X+(s0+s1)/2,Y-.25,Z,s1-s0,.5,3.6,0x4d535c);
 floor(0,S0);floor(S1,length);
 for(let s=.25;s<length;s+=.62)
  if(s+.12<S0||s-.12>S1)box(X+s,Y+.035,Z,.24,.07,1.63,0x775946);
 const addRail=(a,b,tag)=>{
  for(const side of [-1,1])proxy.set(tag+(side<0?"_right":"_left"),
   box(X+(a+b)/2,Y+.124,Z+side*f.halfGauge,b-a,.112,f.headWidth,0xacb3bf));
 };
 addRail(0,S0,"entry"); addRail(S1,length,"runout");
 const assembly=layout({R,T,models,w,group,vec:V,show,box,origin,rectangular,missingNose,mesh,options});
 const steel=new Map([...proxy,...assembly.steel]);
 const steelNames=new Map([...steel].map(([key,v])=>[v.handle,key]));
 const other=new Map([...assembly.extras].map(([key,v])=>[v.handle,key]));
 const bodyDesc=R.RigidBodyDesc.dynamic().setTranslation(X+2.55,Y+.805,Z)
    .setCanSleep(false).setCcdEnabled(true);
 if(pitch||steer||roll)bodyDesc.enabledRotations(roll,steer,pitch);else bodyDesc.lockRotations();
 const body=w.createRigidBody(bodyDesc);
 function cartBox(x,y,z,sx,sy,sz,color,mass){
   if(show)mesh(cart,new T.BoxGeometry(sx,sy,sz),color,x,y,z);
   return w.createCollider(fixed(C.cuboid(sx/2,sy/2,sz/2),x,y,z).setMass(mass),body);
 }
 const hull=cartBox(0,-.16,0,f.carLength,.68,1.24,0x835444,220);
 const load=cartBox(0,.413,0,2.04,.50,1.03,0xd69556,60);
 const pivots=[];
 function cylinder(x,z,r,half,color){
   if(show){
    mesh(cart,new T.CylinderGeometry(r,r,half*2,24),color,x,-.46,z,q);
    if(r===.16){
     const pivot=new T.Group();pivot.position.set(x,-.46,z+Math.sign(z)*(half+.005));
     cart.add(pivot);pivots.push(pivot);
     mesh(pivot,new T.BoxGeometry(.024,.205,.01),0xaf8150,0,0,0);
    }
   }
   return w.createCollider(fixed(C.cylinder(half,r),x,-.46,z).setRotation(q).setMass(0),body);
 }
 const treads=[],flanges=[];
 for(const x of [-f.wheelbase/2,f.wheelbase/2])for(const side of [-1,1]){
   treads.push(cylinder(x,side*f.halfGauge,.16,.06,0x344458));
   flanges.push(cylinder(x,side*.454,.212,.022,0xadb9c2));
 }
 if(body.mass()!==f.mass)throw Error("M2_BENCH_MASS_DRIFT");
 const startX=body.translation().x;
 function sync(){
  if(!show)return;
  cart.position.copy(body.translation());cart.quaternion.copy(body.rotation());
  for(const pivot of pivots)pivot.rotation.z=-(body.translation().x-startX)/.16;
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
  const v=body.linvel(),m=body.mass(),sign=Math.sign(v.x);
  // This is the previous one-sided flat A/P test law, not a new controller.
  // A negative motor limit is a braking limit; no signed A grants are issued.
  const drag=sign*Math.min(Math.abs(v.x)*m/step,108+34*Math.abs(v.x));
  const motor=free?0:Math.max(-900,Math.min(640,command*m+drag));
  const side=lateralDamping&&supported>=2?Math.max(-50,Math.min(50,-m*v.z)):0;
  body.resetForces(true);
  body.addForce(V(motor-drag,0,side),true);
  for(let i=0;i<substeps;i++){
    tickBefore?.(i);w.step();collect(load,i,details);observeSub?.(load,i);
  }
  last=load;supported=load.filter(o=>!o.blank.length).length;
  sync();return {wheels:load,supported,motor,drag,side};
 }
 const criticalContacts=()=>{
   const result={};
   for(const [name,list] of [["flange",flanges],["body",[hull,load]]])
    for(const c of list)w.contactPairsWith(c,b=>{
     const role=steelNames.get(b.handle)??other.get(b.handle);
     if(!role)return;
     w.contactPair(c,b,m=>{
      for(let i=0;i<m.numContacts();i++){
       const impulse=m.contactImpulse(i);
       if(impulse>0)result[name+"."+role]=(result[name+"."+role]??0)+impulse;
      }
     });
    });
   return result;
 };
 const free=()=>{if(show)scene.remove(group);w.free()};
 return {w,origin,group,body,hull,load,treads,flanges,assembly,sample,sync,advance,
   last:()=>last,criticalContacts,substeps,free};
}
