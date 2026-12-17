/** Shared native S43 mechanism. No clock, cart integration, route grants,
 * scene switches or substitute rails. Install with exact measured donor lanes. */
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import type {RailLine} from "./rail-line";
import {railFrame,railSteels} from "./rail-volume";
import type {S43Side,S43Observation} from "./m02-s43-scoped-route";
type Lane=RailLine["routes"]["main"];
const V=T.Vector3,Q=T.Quaternion,up=new V(0,1,0),down=new V(0,-1,0),windowM=5;
type Driver={s:number;v:number;arm:string;body:R.Collider};
export function createS43Carrier(o:{world:R.World;scene:T.Scene;old:Lane;branch:Lane;
  startM:number;id:string;vehicleId:string;prefix:string;segments?:number;bothArms?:boolean}){
 const {world}=o,paths=[o.old,o.branch],starts=[o.startM,0],n=o.segments??32;
 if(!o.id||!o.vehicleId||!o.prefix||!Number.isSafeInteger(n)||n<32||n>96||
    !Number.isFinite(o.startM)||o.startM<1.4||o.startM+windowM+1.4>o.old.lengthM||o.branch.lengthM<windowM)
    throw Error("S43 carrier needs two measured approaches");
 const toe=o.old.at(o.startM),mate=o.branch.at(0);
 if(!(new V(...toe.position).distanceTo(new V(...mate.position))<=.001&&
      new V(...toe.tangent).dot(new V(...mate.tangent))>=.99985))
    throw Error("S43 carrier jaws are not coaxial");
 const sleeve=new T.Group();o.scene.add(sleeve);sleeve.name=o.id;
 const names=new Map<number,string>();
 const box=new T.BoxGeometry(1,1,1),mats=new Map<number,T.MeshLambertMaterial>();
 const mat=(c:number)=>{if(!mats.has(c))mats.set(c,new T.MeshLambertMaterial({color:c}));return mats.get(c)!;};
 type Steel={p:T.Vector3;q:T.Quaternion;span:number};
 function beam(a:T.Vector3,b:T.Vector3):Steel{
   const f=b.clone().sub(a),span=f.length();f.normalize();
   const r=f.clone().cross(up).normalize(),u=r.clone().cross(f);
   return {p:a.clone().lerp(b,.5),q:new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(f,u,r)),span};
 }
 const at=(r:number,s:number,h:number,hand:number)=>{const f=railFrame(paths[r].at(starts[r]+s));
   return f.p.clone().addScaledVector(f.u,h).addScaledVector(f.right,.53*hand);};
 function put(z:Steel,h:number,w:number,color:number,body?:R.RigidBody,span=z.span,label="tool"){
   const mesh=new T.Mesh(box,mat(color));mesh.position.copy(z.p);mesh.quaternion.copy(z.q);mesh.scale.set(span,h,w);sleeve.add(mesh);
   const d=R.ColliderDesc.cuboid(span/2,h/2,w/2);
   if(!body)d.setTranslation(z.p.x,z.p.y,z.p.z).setRotation(z.q);
   const c=world.createCollider(d,body);
   names.set(c.handle,o.prefix+label);return {mesh,c};
 }
 let seated=false,live=false;
 function carriers(){
  if(seated)throw Error("Duplicate S43 assembly");
  seated=true;
 const rows:{body:R.RigidBody;active:(t:number)=>Steel;mesh:T.Mesh;c:R.Collider}[]=[];
 for(const hand of [-1,1])for(const p of railSteels)for(let j=0;j<n;j++){
   const a=.004+j*(windowM-.008)/n,b=.004+(j+1)*(windowM-.008)/n;
   const active=(t:number)=>beam(at(0,a,p.y,hand).lerp(at(1,a,p.y,hand),t),at(0,b,p.y,hand).lerp(at(1,b,p.y,hand),t));
   const z=active(0),body=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...z.p.toArray()).setRotation(z.q));
   const assembly=put(z,p.height,p.width,p.color,body,Math.min(z.span,active(1).span),"carrier."+hand+"."+p.y+"."+j);
   rows.push({body,active,...assembly});
 }
  function engage(){
   if(live)throw Error("Duplicate S43 carrier pin");
   live=true;
 const pinAt=(t:number)=>at(0,windowM-.03,.14,0).lerp(at(1,windowM-.03,.14,0),t);
 const pin=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...pinAt(0).toArray()));
 const pinMesh=put({p:pinAt(0),q:new Q(),span:.028},.044,.028,0xdc985c,pin,.028,"real-locking-pin");
 let t=0,goal=0,stage:"dock"|"unlock"|"move"|"lock"="dock",tick=0,q:Driver|null=null;
 const occup=(body:R.Collider)=>o.bothArms?[0,1].some(k=>Array.from({length:17},(_,j)=>{
     const s=Math.min(windowM,.16+j*.30),p=at(k,s,.68,0),basis=railFrame(paths[k].at(starts[k]+s));
     return !!world.intersectionWithShape(p,basis.q,new R.Cuboid(.18,.80,1.2),undefined,undefined,undefined,undefined,c=>c.handle===body.handle);
   }).some(Boolean)):((body:R.Collider)=>{
   const h=body.handle;return Array.from({length:16},(_,j)=>{
     const p=at(0,.16+j*.32,.68,0);
     return !!world.intersectionWithShape(p,new Q(),new R.Cuboid(.18,.80,1.2),undefined,undefined,undefined,undefined,c=>c.handle===h);
   }).some(Boolean);
 })(body);
 const railPart=new Set(rows.map(i=>i.c.handle));
 function observe():S43Observation{
   const index=t<.001?0:t>.999?1:null,target=index===0?"main":index===1?"west":null;
   const settled=index!==null&&rows.every(e=>new V().copy(e.c.translation()).distanceTo(e.active(index).p)<.002);
   const locked=settled&&new V().copy(pinMesh.c.translation()).distanceTo(pinAt(index!))<.002;
   // Independent surface rays use liveness of actual colliders, not an
   // authority flag from the previously requested route.
   const railProved=settled&&[.20,2.5,4.75].every(s=>[-1,1].every(side=>{
     const p=at(index!,s,.28,side),hit=world.castRay(new R.Ray(p,down),.113,true,undefined,undefined,undefined,undefined,c=>railPart.has(c.handle));
     return !!hit&&Math.abs(hit.timeOfImpact-.074)<.009;
   }));
   return {tick,vehicleId:o.vehicleId,cartM:q?.s??0,speedMps:q?.v??0,brakeHeld:q?.arm==="brake",
     occupied:!!q&&occup(q.body),seated:settled?target:null,locked:locked?target:null,moving:stage!=="dock",railProved};
 }
 function update(dt:number,next:Driver){
   q=next;tick++;
   if(o.bothArms&&stage==="dock")return; // No idle writes; physical feedback stays live.
   if(stage==="unlock"&&new V().copy(pinMesh.c.translation()).distanceTo(pinAt(t).addScaledVector(up,.09))<.002)stage="move";
   if(stage==="move"&&!occup(q.body)){
     t+=Math.sign(goal-t)*Math.min(Math.abs(goal-t),dt/0.8);if(t===goal)stage="lock";
   }
   for(const row of rows){
     const z=row.active(t);
     row.body.setNextKinematicTranslation(z.p);row.body.setNextKinematicRotation(z.q);
     row.mesh.position.copy(row.c.translation());row.mesh.quaternion.copy(row.c.rotation());
   }
   pin.setNextKinematicTranslation(pinAt(t).addScaledVector(up,stage==="unlock"||stage==="move"?.09:0));
   pinMesh.mesh.position.copy(pinMesh.c.translation());
   if(stage==="lock"&&new V().copy(pinMesh.c.translation()).distanceTo(pinAt(t))<.002)stage="dock";
 }
 const nativeThrow=(side:S43Side)=>{if(stage!=="dock"||!q||occup(q.body))return false;goal=side==="west"?1:0;stage="unlock";return true;};
 return {observe,nativeThrow,update,rows,pin:pinMesh.c,get stage(){return stage},get goal(){return goal}};
  }
  return {engage};
 }
 return {at,put,beam,names,carriers};
}
