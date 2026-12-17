// The donor rails are never removed. Only the two short branch tongues swing
// about their surveyed heels. Running-head probes cannot hit the old stock,
// the deck, or the other switch. The player's fixed-step host steps Rapier.
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import {railFrame,wheelCenterM,wheelRadiusM} from "./rail-volume";
import type {RailLine} from "./rail-line";
import {prepareReturnMeshes,mountReturnMeshes,type ReturnMesh} from "./m02-return-shared-mesh";
type Lane=RailLine["routes"]["main"];
const V=T.Vector3,Q=T.Quaternion,up=new V(0,1,0),down=new V(0,-1,0);
export type SwitchDriver={s:number;v:number;arm:string;body:R.Collider};
const travel=.18, hold=.00055;
function piece(p:ReturnMesh,from:number,to:number,id:string):ReturnMesh{
 const positions=p.positions.slice(12*from,12*(to+1)),indices:number[]=[];
 for(let i=0;i<to-from;i++)for(let k=0;k<4;k++){
   const a=4*i+k,b=4*i+(k+1)%4;indices.push(a,b,a+4,a+4,b,b+4);
 }
 const a=4*(to-from);
 indices.push(0,2,1,0,3,2,a,a+1,a+2,a,a+2,a+3);
 return {id,color:p.color,positions,indices};
}
export function mountIntertiePoints(scene:T.Scene,world:R.World,lane:Lane,geometry:readonly ReturnMesh[],prefix:string){
 const heads=new Set<R.Collider>(),movable:ReturnMesh[][]=[[],[]],middle:ReturnMesh[]=[];
 let heelM=-1;
 for(const p of geometry){
  if(!p.id.startsWith(prefix+"."))throw Error("Foreign turnout context");
  if(!/\.(head|profile)\./.test(p.id)){middle.push(p);continue;}
  const n=p.positions.length/12-1,h=Math.ceil(n*3.48/lane.lengthM);
  if(!Number.isInteger(n)||n<4*h||h<8)throw Error("Intertie tongue section not measurable");
  if(heelM!==-1&&Math.abs(heelM-h*lane.lengthM/n)>.00001)throw Error("Rail crown and web disagree");
  heelM=h*lane.lengthM/n;
  middle.push(piece(p,h,n-h,p.id));
  movable[0].push(piece(p,0,h,p.id+".north"));
  movable[1].push(piece(p,n-h,n,p.id+".south"));
 }
 if(movable.some(q=>q.length!==6))throw Error("Missing rails in turnout");
 const fixed=mountReturnMeshes(scene,world,prepareReturnMeshes(middle),true);
 for(const [id,c]of fixed.colliders)if(id.includes(".head."))heads.add(c);
 const valid=(c:R.Collider)=>c.isValid()&&c.isEnabled()&&!c.isSensor()&&world.getCollider(c.handle)===c;
 const list=movable.map((components,index)=>{
   const at=(s:number)=>railFrame(lane.at(index?lane.lengthM-s:s)),root=new T.Group(),id=prefix+(index?".south":".north");
   root.name=id;scene.add(root);
   const base=at(2.05),hinge=at(heelM),throwSign=index?1:-1;
   const railHeads=new Set<R.Collider>();
   const arms=([-1,1] as const).map(hand=>{
    const pivot=hinge.p.clone().addScaledVector(hinge.right,hand*.53);
    const yaw=(t:number)=>new Q().setFromAxisAngle(up,throwSign*hand*(1-t)*.049);
    const body=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(pivot.x,pivot.y,pivot.z).setRotation(yaw(0)));
    const group=new T.Group();root.add(group);group.position.copy(pivot);group.quaternion.copy(yaw(0));
    const all=prepareReturnMeshes(components.filter(q=>q.id.includes(hand===1?".east.":".west.")).map(q=>({
      ...q,positions:q.positions.map((v,j)=>v-pivot.getComponent(j%3))})));
    if(all.length!==3)throw Error("Incomplete moving rail");
    const steel=all.map(q=>{
     const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(q.positions,3));g.setIndex(new T.BufferAttribute(q.indices,1));g.computeVertexNormals();
     const m=new T.Mesh(g,new T.MeshLambertMaterial({color:q.id.includes(".head.")?0xe4c181:q.color,side:T.DoubleSide}));
     m.name=q.id;group.add(m);
     const c=world.createCollider(R.ColliderDesc.trimesh(q.positions,q.indices),body);
     if(q.id.includes(".head.")){railHeads.add(c);heads.add(c);}
     return c;
    });
    const read=(t:number)=>{
      if(!body.isValid()||!body.isEnabled()||!steel.every(valid))return false;
      const q=body.rotation(),p=body.translation();
      group.quaternion.set(q.x,q.y,q.z,q.w).normalize();group.position.set(p.x,p.y,p.z);
      return group.position.distanceTo(pivot)<hold&&group.quaternion.angleTo(yaw(t))<.00014;
    };
    return {advance:(t:number)=>body.setNextKinematicRotation(yaw(t)),read};
   });
   const box=new T.BoxGeometry(1,1,1);
   const block=(name:string,xyz:T.Vector3,size:T.Vector3,color:number,moving=false)=>{
     const mesh=new T.Mesh(box,new T.MeshLambertMaterial({color}));mesh.name=id+"."+name;
     mesh.scale.copy(size);mesh.position.copy(xyz);mesh.quaternion.copy(base.q);root.add(mesh);
     const body=moving?world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(xyz.x,xyz.y,xyz.z).setRotation(base.q)):undefined;
     const desc=R.ColliderDesc.cuboid(size.x/2,size.y/2,size.z/2);
     if(!body)desc.setTranslation(xyz.x,xyz.y,xyz.z).setRotation(base.q);
     return {mesh,c:world.createCollider(desc,body),body};
   };
   const loc=(forward:number,out:number,height:number)=>base.p.clone().addScaledVector(base.f,forward).addScaledVector(base.right,out).addScaledVector(base.u,height);
   const railTie=block("throw-bar",loc(0,0,.068),new V(.112,.073,1.78),0x7d652f);
   const bracket=block("keeper",loc(0,.87,.07),new V(.36,.16,.29),0x544430);
   const pinAt=(s:number,locked:number)=>loc(-travel*(1-s),.87,.142+(1-locked)*.102);
   const pin=block("lock-pin",pinAt(0,1),new V(.054,.123,.054),0xffb847,true);
   const drive=block("slide",loc(-travel,.87,.123),new V(.145,.041,.193),0x997144,true);
   const rel=(q:typeof pin,p:T.Vector3)=>{
      if(!q.body?.isValid()||!valid(q.c))return false;
      const a=q.c.translation();q.mesh.position.set(a.x,a.y,a.z);
      return q.mesh.position.distanceTo(p)<hold;
   };
   function observed(side:number){
      const seated=arms.map(v=>v.read(side)).every(Boolean)&&rel(drive,loc(-travel*(1-side),.87,.123))&&valid(bracket.c)&&valid(railTie.c);
      const locked=rel(pin,pinAt(side,1));
      return {seated,locked,ready:seated&&locked};
   }
   const clear=(actors:readonly R.Collider[])=>{
      if(!actors.length||!actors.every(valid))return false;
      const envelope=new R.Cuboid(heelM/2+1.42,1.84,2.06);
      return !world.intersectionWithShape(base.p.clone().addScaledVector(base.u,1.01),base.q,envelope,undefined,undefined,undefined,undefined,c=>actors.includes(c));
   };
   const driveAt=(t:number,l:number)=>{
      arms.forEach(a=>a.advance(t));
      drive.body!.setNextKinematicTranslation(loc(-travel*(1-t),.87,.123));
      pin.body!.setNextKinematicTranslation(pinAt(t,l));
   };
   const proof=()=>{
      for(const s of [.14,heelM*.5,heelM-.13])for(const hand of [-1,1]){
        const q=at(s),ray=new R.Ray(q.p.clone().addScaledVector(q.right,hand*.53).addScaledVector(up,.38),down);
        const hit=world.castRayAndGetNormal(ray,.28,true,undefined,undefined,undefined,undefined,c=>railHeads.has(c)&&valid(c));
        if(!hit||hit.normal.y<.92||Math.abs(hit.timeOfImpact-.174)>.008)return false;
      }
      return true;
   };
   return {id,observed,driveAt,clear,proof,unlocked:(t:number)=>rel(pin,pinAt(t,0)),pin:pin.c,heads:railHeads};
 });
 world.updateSceneQueries();
 let phase:"closed"|"unlock"|"throw"|"pin"|"open"|"fault"="closed",goal=0,s=0,bolt=1,age=0;
 const view=()=>{
   const readings=list.map(p=>({...p.observed(goal),steel:p.proof()}));
   return {phase,goal,s,bolt,readings,ready:phase==="open"&&goal===1&&readings.every(q=>q.ready&&q.steel)};
 };
 function request(open:boolean,actors:readonly R.Collider[],braked:boolean){
   const desired=open?1:0;
   if(!braked||phase!==(open?"closed":"open")||!list.every(p=>p.clear(actors)&&p.observed(s).ready)||(open?list.some(p=>p.proof()):list.some(p=>!p.proof())))return false;
   age=0;phase="unlock";goal=desired;return true;
 }
 function tick(dt:number,actors:readonly R.Collider[],braked:boolean){
   if(phase==="fault"||phase==="open"||phase==="closed")return;
   age+=dt;
   if(!Number.isFinite(dt)||dt<=0||dt>.1||age>4||!braked||!list.every(p=>p.clear(actors))){phase="fault";return;}
   if(phase==="unlock"){
     bolt=Math.max(0,bolt-4*dt);
     if(bolt===0&&list.every(p=>p.unlocked(s)))phase="throw";
   }else if(phase==="throw"){
     s=goal===1?Math.min(1,s+dt):Math.max(0,s-dt);
     if(s===goal&&list.every(p=>p.observed(goal).seated))phase="pin";
   }else{
     bolt=Math.min(1,bolt+4*dt);
     if(bolt===1&&list.every(p=>p.observed(goal).ready))phase=goal===1?"open":"closed";
   }
   for(const p of list){p.observed(s);p.driveAt(s,bolt);}
 }
 if(heads.size!==6||!list.every(p=>p.observed(0).ready&&!p.proof()))throw Error("Unproved starting turnout position");
 return {view,tick,request,heads,points:list,valid,heelM,fixed};
}

// The cart's axle is at p + localUp * wheelCenterM, not p + worldUp *
// wheelCenterM. On the downhill point a ray anchored over p sees the near
// vertical *end* face for ~13 mm. Keep the vertical face test and thresholds;
// also sweep the actual wheel on its surveyed axle. Both must be supported
// by this tongue's own, enabled steel. Neither stock nor deck is eligible.
export function pointWheelWitness(world:R.World,lane:Lane,northM:number,hollowM:number,points:ReturnType<typeof mountIntertiePoints>){
 const wheel=new R.Cylinder(.0655,wheelRadiusM),axle=new Q().setFromAxisAngle(new V(1,0,0),Math.PI/2);
 const lift=.174;
 return (s:number,hand:number)=>{
   const i=s-northM<=hollowM-s?0:1,toe=i?hollowM:northM,along=Math.abs(s-toe);
   if(s<northM||s>hollowM||along>points.heelM+wheelRadiusM)return null;
   const steel=along<=points.heelM-wheelRadiusM?points.points[i].heads:points.heads;
   const owns=(c:R.Collider)=>steel.has(c)&&points.valid(c);
   const f=railFrame(lane.at(s)),centre=f.p.clone().addScaledVector(f.right,hand).addScaledVector(f.u,wheelCenterM);
   // On the exact cut (70 µm float32 seam guard, as in the welded host)
   // measure the top 2 mm into this owner. The wheel stays at unmodified s.
   const at=along<=.00007?railFrame(lane.at(toe+(i?-.002:.002))):f;
   const from=at.p.clone().addScaledVector(at.right,hand).addScaledVector(at.u,wheelCenterM-wheelRadiusM).addScaledVector(up,lift);
   const face=world.castRayAndGetNormal(new R.Ray(from,down),.29,true,undefined,undefined,undefined,undefined,owns);
   const rim=world.castShape(centre.addScaledVector(f.u,lift),f.q.clone().multiply(axle),f.u.clone().negate(),wheel,0,.29,true,
     undefined,undefined,undefined,undefined,owns);
   const errorM=face&&rim?Math.max(Math.abs(face.timeOfImpact-lift),Math.abs(rim.time_of_impact-lift)):Infinity;
   return {s,hand,faceY:face?.normal.y,faceM:face?.timeOfImpact,rimY:rim?.normal1.y,rimM:rim?.time_of_impact,
     errorM,supported:!!face&&!!rim&&face.normal.y>=.92&&rim.normal1.y>=.92&&errorM<=.024};
 };
}

