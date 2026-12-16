/** Isolated production mounting only. The only world step remains the native
 * host's seated physics step. No rail registry node or new player spawn. */
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import raw from "../../studio/examples/m02/creekwind-return-foothill-s43.candidate.json";
import {compileFixedRailLane,type RailEdge,type RailLine} from "./rail-line";
import {railFrame,railSteels} from "./rail-volume";
import {height} from "../land";
import {makeS43ScopedRoute,type S43Side,type S43Observation} from "./m02-s43-scoped-route";
import type {RailProbe} from "./rail-cart";

type Lane=RailLine["routes"]["main"];
const V=T.Vector3,Q=T.Quaternion,up=new V(0,1,0),down=new V(0,-1,0),windowM=5;
type Driver={s:number;v:number;arm:string;body:R.Collider};
export const s43Requested=import.meta.env.VITE_WS_U01_G_S43==="1";
export function mountS43InG(o:{world:R.World;scene:T.Scene;stock:Lane;old:Lane;offsetM:number;vehicleId:string;canvas:HTMLCanvasElement}){
 const {world}=o,joinM=o.offsetM+raw.candidate.start,testEndM=joinM+8.18;
 if(!s43Requested||raw.gaugeM!==1.06||raw.authority.authorityGrant||raw.authority.routeConnections.length)throw Error("s43 isolated geometry only");
 const stockEdge=o.old.edges.find(e=>e.id===raw.candidate.oldEdge);
 if(!stockEdge||stockEdge.s0>raw.candidate.start-1.4||stockEdge.s1<raw.candidate.start+windowM+1.4)throw Error("s43 crop not entirely inside one rail edge");
 const west=compileFixedRailLane("main",[{id:raw.stableDeviceCandidateId+".closed-test",points:raw.candidate.controls} as unknown as RailEdge],.16,6,0);
 const paths=[o.old,west],starts=[raw.candidate.start,0],fixed=new Map<number,string>();
 const sleeve=new T.Group();o.scene.add(sleeve);sleeve.name=raw.stableDeviceCandidateId;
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
 function put(z:Steel,h:number,w:number,color:number,body?:R.RigidBody,span=z.span){
   const mesh=new T.Mesh(box,mat(color));mesh.position.copy(z.p);mesh.quaternion.copy(z.q);mesh.scale.set(span,h,w);sleeve.add(mesh);
   const d=R.ColliderDesc.cuboid(span/2,h/2,w/2);
   if(!body)d.setTranslation(z.p.x,z.p.y,z.p.z).setRotation(z.q);
   const c=world.createCollider(d,body);
   return {mesh,c};
 }
 for(const [name,r,a,b] of [["stock",0,stockEdge.s0-raw.candidate.start,-.004],
   ["main",0,windowM+.004,stockEdge.s1-raw.candidate.start],["west",1,windowM+.004,9.0]] as const){
   const n=Math.ceil((b-a)/.10);
   for(const side of [-1,1])for(const p of railSteels)for(let j=0;j<n;j++){
     const q=beam(at(r,a+(b-a)*j/n,p.y,side),at(r,a+(b-a)*(j+1)/n,p.y,side));
     fixed.set(put(q,p.height,p.width,p.color).c.handle,name);
   }
 }
 const rows:{body:R.RigidBody;active:(t:number)=>Steel;mesh:T.Mesh;c:R.Collider}[]=[];
 for(const hand of [-1,1])for(const p of railSteels)for(let j=0;j<32;j++){
   const a=.004+j*(windowM-.008)/32,b=.004+(j+1)*(windowM-.008)/32;
   const active=(t:number)=>beam(at(0,a,p.y,hand).lerp(at(1,a,p.y,hand),t),at(0,b,p.y,hand).lerp(at(1,b,p.y,hand),t));
   const z=active(0),body=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...z.p.toArray()).setRotation(z.q));
   const assembly=put(z,p.height,p.width,p.color,body,Math.min(z.span,active(1).span));
   rows.push({body,active,...assembly});
 }
 // These five same measured dry sites are visible in the lab. They only
 // seat equipment and do not provide a hidden player/rail collision floor.
 const anchors=[[285.9886569,22.520606,135.2202199,.5674553],[289.1351734,22.1477445,134.8417541,.7410873],
 [292.3658643,21.762312,134.3237683,.9284384],[295.640284,21.3449,133.3997615,1.0240831],[298.7795892,20.8834494,131.7065029,1.0249118]];
 for(const [x,y,z,h] of anchors)put({p:new V(x,y-h/2,z),q:new Q(),span:1.1},h,1.1,0x746753);
 // Unregistered, isolated running bay: ties are real steel/wood geometry.
 // Keep the old shared sleepers; only add supports on the branch outside
 // the existing roadbed. Low parts are founded on unchanged terrain.
 for(let d=1.2;d<9;d+=.50){
   const f=railFrame(west.at(d)),ref=railFrame(o.old.at(raw.candidate.start+d));
   const oldDepth=Math.abs(f.p.clone().sub(ref.p).dot(ref.right));
   if(oldDepth<1.35)continue;
   const outside=f.p.clone().addScaledVector(f.right,-1.04),bottom=height(outside.x,outside.z)-.025;
   const top=f.p.y+.015,h=top-bottom;
   if(h>.06)put({p:outside.clone().setY((top+bottom)/2),q:new Q(),span:.36},h,.34,0x726458);
   put({p:f.p.clone().addScaledVector(f.u,.053),q:f.q,span:.26},.09,1.7,0x745640);
 }
 const stop=railFrame(west.at(9.45));
 const endBuffer=put({p:stop.p.clone().addScaledVector(stop.u,.51),q:stop.q,span:.14},.78,1.72,0xa96635).c.handle;
 const pinAt=(t:number)=>at(0,windowM-.03,.14,0).lerp(at(1,windowM-.03,.14,0),t);
 const pin=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...pinAt(0).toArray()));
 const pinMesh=put({p:pinAt(0),q:new Q(),span:.028},.044,.028,0xdc985c,pin);
 let t=0,goal=0,stage:"dock"|"unlock"|"move"|"lock"="dock",tick=0,q:Driver|null=null,armed=false;
 const occup=(body:R.Collider)=>{
   const h=body.handle;return Array.from({length:16},(_,j)=>{
     const p=at(0,.16+j*.32,.68,0);
     return !!world.intersectionWithShape(p,new Q(),new R.Cuboid(.18,.80,1.2),undefined,undefined,undefined,undefined,c=>c.handle===h);
   }).some(Boolean);
 };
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
 let probe:RailProbe=()=>({freeM:0,blockerId:"s43.unbound"});
 const choice=makeS43ScopedRoute({vehicleId:o.vehicleId,stock:o.stock,west,joinM,testEndM,carrierEndM:windowM,observer:observe,
   nativeThrow:side=>{if(stage!=="dock"||!q||occup(q.body))return false;goal=side==="west"?1:0;stage="unlock";return true;},
   stockProbe:(a,b,k)=>probe(a,b,k),westProbe:(a,b,k)=>probe(a,b,k)});
 function update(dt:number,next:Driver){
   q=next;tick++;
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
   const read=choice.refresh();
   o.canvas.dataset.m02S43=JSON.stringify({s:q.s,v:q.v,joinM,testEndM,stage,read,armed,selector:choice.view(),steel:rows.length,closed:true});
 }
 return {cutEdge:stockEdge.id,choice,update,joinM,testEndM,endBuffer,
   select(side:S43Side){const ok=choice.command(side);if(ok)armed=true;return ok;},
   bind(p:RailProbe){probe=p;},
   ask(a:number,b:number,k:"main"|"siding"){
     const lead=joinM-1.7;
     if(!armed&&b>=lead&&a<=lead)
       return {freeM:Math.max(0,Math.min(b-a,lead-a)),blockerId:"s43.stop-select"};
     return choice.safeProbe(a,b,k);
   }
 };
}
export type InstalledS43=ReturnType<typeof mountS43InG>;
