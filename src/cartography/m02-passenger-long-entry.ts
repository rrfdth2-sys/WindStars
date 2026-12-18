import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import approaches from "../../studio/examples/m02/passenger-long-lab.approaches.json";
import candidate from "../../studio/examples/m02/passenger-long-lab.candidate.json";
import { standingSpawnClearanceM } from "../game";
import type { mountWorldRail } from "./m02-world-ride";
import { withinWorld } from "./active";
import { compileFixedRailLane, type RailEdge, type RailLine } from "./rail-line";
import { mountMeasuredRunningHeads } from "./m02-measured-heads";
import { mountRailTrack, type RailPart } from "./rail-fixed-track";
import { railFrame } from "./rail-volume";
import { createRailCart, type RailProbe } from "./rail-cart";
import { SURFACE_PASSENGER_PROFILE,ROOMIER_SURFACE_PASSENGER_PROFILE } from "./m02-vehicle-profile";
import { createM02PassengerPreview } from "./m02-passenger-preview";
import { height,reserved,path } from "../land";
import { waters } from "./water/map";
import {PASSENGER_COLD_BERTH,berthMetres,passengerAutomation,passengerBerthCheckpoint,validatePassengerBerthCheckpoint,type PassengerRead} from "./m02-passenger-auto-contract";
const wider=import.meta.env.VITE_WS_M02_COACH_ROOM==="1";
const stock=wider?ROOMIER_SURFACE_PASSENGER_PROFILE:SURFACE_PASSENGER_PROFILE;
const coachCenter=stock.cells.find(c=>c.id==="coach")!.centerSM;
const autoScope=import.meta.env.VITE_WS_M02_PASSENGER_AUTO_COLD==="1";
function coldBerth(){
 if(!autoScope)return null;
 try{return validatePassengerBerthCheckpoint(JSON.parse(localStorage.getItem(PASSENGER_COLD_BERTH)??"null"));}catch{return null;}
}
type Host=Parameters<typeof mountWorldRail>[0];
type Input=Pick<Host,"scene"|"phys"|"game"|"canvas"|"save"|"toast"|"uiAvailable"|"dryRail"|"clearFootInput"|"seatedPhysics"|"releasePhysics">;
const V=T.Vector3,Q=T.Quaternion,up=new V(0,1,0),down=up.clone().negate(),zero=new Q();
export function passengerRoadStart(){
 if(import.meta.env.VITE_WS_M02_LONG_PASSENGER!=="1")throw Error("Private passenger spawn only");
 const a=approaches[coldBerth()==="east"?1:0],d=a.len+.62,x=a.begin[0]+a.vector[0]*d,z=a.begin[1]+a.vector[1]*d;
 if(!withinWorld(x,z)||reserved(x,z,1)||waters.surface(x,z,10.35)||path(x,z)<3.4)throw Error("Entrance changed");
 return {p:new V(x,height(x,z),z),yaw:Math.atan2(-a.vector[0],a.vector[1])};
}
export async function mountM02Landscape(){ /* Existing renderer and physical terrain are the only world geometry owner. */ }
export async function openM02WorldRail(o:Input){
 if(import.meta.env.VITE_WS_M02_LONG_PASSENGER!=="1"||candidate.scope!=="PRIVATE_PHYSICAL_LAB_NOT_ADMITTED"||
 candidate.world!=="6644c4fca4abf56598e3be3bc54091fb0999768163c0af5066cb312a33710204"||
 candidate.profile!==stock.id||candidate.berths.length!==2||candidate.berths.some(p=>p.publicRoute))
  throw Error("Wrong sealed passenger construction");
 const {scene,phys,game,canvas}=o,world=phys.world;
 const [west,east]=candidate.berths.map((b,i)=>({...b,side:approaches[i].side,center:approaches[i].center}));
 const lane=compileFixedRailLane("main",candidate.edges as unknown as RailEdge[],.04,40,8,5);
 if(Math.abs(lane.lengthM-160.69659390442672)>1e-6||Math.abs(lane.berthM-east.sM)>1e-6||west.sM!==8)throw Error("Passenger alignment shifted");
 for(let i=0;i<=lane.lengthM;i+=.22){
  const f=railFrame(lane.at(i));
  for(const j of [-1.55,0,1.55]){
   const q=f.p.clone().addScaledVector(f.right,j),[x,y,z]=q.toArray();
   if(!withinWorld(x,z)||reserved(x,z,1)||waters.surface(x,z,10.35)||y-height(x,z)<(path(x,z)<3.35?3.57:.395))
    throw Error("Passenger protection mismatch at "+i);
  }
 }
 const line:RailLine={schema:"windstars.rail.gameplay.v1",id:"m02.passenger.long-lab",gaugeM:stock.gaugeM,maxGrade:.04,
 routes:{main:lane,siding:lane},homeM:west.sM,switchM:lane.lengthM};
 // All old authored scene colliders already exist at this call. Check
 // before adding a single rail prop or claiming the route or player seat.
 const prior=(c:R.Collider)=>c.isEnabled()&&!c.isSensor()&&c.handle!==phys.capsule.handle;
 world.updateSceneQueries();
 const check=(p:T.Vector3,q:T.Quaternion,shape:R.Shape)=>world.intersectionWithShape(p,q,shape,undefined,undefined,undefined,undefined,prior);
 const clearance={routeQueries:0,walkingQueries:0};
 for(let s=west.sM;s<=east.sM;s+=.22)for(const b of stock.cells){
   const f=railFrame(lane.at(s+b.centerSM)),lo=b.bottomAboveRailM+.206,hi=stock.topSweepAboveRailM+.206;
   clearance.routeQueries++;
   const hit=check(f.p.clone().addScaledVector(f.u,(hi+lo)/2),f.q,new R.Cuboid(b.lengthM/2,(hi-lo)/2,stock.halfSweepM));
   if(hit){
    canvas.dataset.m02PassengerLongHold=JSON.stringify({at:s,kind:"old-scene-rolling",shape:hit.shapeType(),position:hit.translation(),...clearance});
    throw Error("客运候选封闭 · 原场景侵入车体净空 "+s.toFixed(2));
   }
 }
 const accessCapsule=new R.Capsule(.58,.29);
 for(const a of approaches){
   for(let s=0;s<a.len+.62;s+=.18){
     const [X,Z]=a.begin,x=X+a.vector[0]*s,z=Z+a.vector[1]*s;
     const y=s>a.len?height(x,z):a.top-a.grade*s;
     clearance.walkingQueries++;
     const hit=check(new V(x,y+.93,z),zero,accessCapsule);
     if(hit){
      canvas.dataset.m02PassengerLongHold=JSON.stringify({at:s,kind:"old-scene-pedestrian",id:a.id,shape:hit.shapeType(),position:hit.translation(),...clearance});
      throw Error("客运候选封闭 · 原场景阻挡步行入口 "+a.id+" "+s.toFixed(2));
     }
   }
 }
 const rebuilt=wider?([west,east] as const):([west] as const);
 const work=candidate.works.filter(w=>!rebuilt.some(b=>w.id.startsWith((b===west?"west":"east")+"-berth")));
 for(const b of rebuilt){
   const key=b===west?"west":"east",face=railFrame(lane.at(b.sM)),spot=new V(...b.center);
   if(wider)spot.addScaledVector(face.right,.35*b.side);
   work.push({id:key+"-berth",center:spot.clone().addScaledVector(up,.525).toArray(),rotation:face.q.toArray(),size:[12,.15,1.40]});
   for(const dx of [-5.5,-2.7,0,2.7,5.5]){
     const p=spot.clone().addScaledVector(face.f,dx);
     let lower=Infinity,upper=-Infinity;
     for(const x of [-.34,0,.34])for(const z of [-.34,0,.34]){
      const X=p.x+x,Z=p.z+z;
      if(!withinWorld(X,Z)||reserved(X,Z,1)||waters.surface(X,Z,10.35)||path(X,Z)<3.4)throw Error("Protected revised "+key+" platform footing");
      const ground=height(X,Z);lower=Math.min(lower,ground);upper=Math.max(upper,ground);
     }
     lower-=.16;const top=p.y+.45;
     if(upper>=top||top-lower>6.2)throw Error("Revised "+key+" platform not founded");
     work.push({id:key+"-berth-support-"+dx,center:p.setY((top+lower)/2).toArray(),rotation:zero.toArray(),size:[.68,top-lower,.68]});
   }
 }
 for(const w of work.filter(w=>w.id==="west-berth"||w.id==="east-berth")){
   const [x,y,z]=w.size;
   if(check(new V(...w.center),new Q(...w.rotation),new R.Cuboid(x/2,y/2,z/2)))throw Error("Existing structure intersects platform deck "+w.id);
 }
 const group=new T.Group();group.name=line.id;scene.add(group);
 const parts:RailPart[]=[];
 mountRailTrack(line,[],()=>false,true,null,p=>{if(p.kind!=="support")parts.push(p)},group);
 const heads=mountMeasuredRunningHeads(world,line,parts);
 const box=new T.BoxGeometry(1,1,1), tones=new Map<number,{p:T.Vector3;q:T.Quaternion;s:T.Vector3}[]>();
 function visual(p:T.Vector3,q:T.Quaternion,s:T.Vector3,color:number){
   if(!tones.has(color))tones.set(color,[]);tones.get(color)!.push({p,q,s});
 }
 const floor=new Map<string,number>();
 for(const w of work){
   const p=new V(...w.center),q=new Q(...w.rotation),s=new V(...w.size);
   if(w.id.startsWith("pier-")||w.id.includes("berth-support")){
    if(path(p.x,p.z)<3.85||reserved(p.x,p.z,1)||waters.surface(p.x,p.z,10.35)||height(p.x,p.z)<p.y-s.y/2+.075)
     throw Error("Passenger footing is not founded on unprotected dry land");
   }
   const c=world.createCollider(R.ColliderDesc.cuboid(s.x/2,s.y/2,s.z/2).setTranslation(p.x,p.y,p.z).setRotation(q));
   if(w.id==="west-berth"||w.id==="east-berth")floor.set(w.id.split("-")[0],c.handle);
   visual(p,q,s,w.id.includes("berth")?0x5d4b39:0x575759);
 }
 for(const a of approaches){
   const run=new V(a.vector[0],-a.grade,a.vector[1]),right=new V(-a.vector[1],0,a.vector[0]);
   const tangent=run.clone().normalize(),n=right.clone().cross(tangent).normalize();
   const pitch=new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(tangent,n,right));
   const top=new V(a.begin[0],a.top,a.begin[1]),size=new V(a.len*run.length(),.115,1.08);
   for(let d=0;d<=a.len+.001;d+=.25)for(const j of [-.51,0,.51]){
     const q=top.clone().addScaledVector(run,d).addScaledVector(right,j);
     const gap=q.y-height(q.x,q.z);
     if(gap<-.060||gap>5.5||!withinWorld(q.x,q.z)||reserved(q.x,q.z,1)||path(q.x,q.z)<3.4||waters.surface(q.x,q.z,10.35))
       throw Error("Approach no longer physically supported: "+a.id+" "+d);
   }
   const center=top.clone().addScaledVector(run,a.len/2).addScaledVector(n,-size.y/2);
   world.createCollider(R.ColliderDesc.cuboid(size.x/2,size.y/2,size.z/2).setTranslation(center.x,center.y,center.z).setRotation(pitch));
   visual(center,pitch,size,0x735744);
   for(let d=.65;d<a.len-.22;d+=2.3){
     const foot=top.clone().addScaledVector(run,d),topY=foot.y-.11;
     const low=Math.min(...[-.23,0,.23].flatMap(dx=>[-.23,0,.23].map(dz=>height(foot.x+dx,foot.z+dz))))-.13;
     const h=topY-low;if(h<.18)continue;
     if(h>6||reserved(foot.x,foot.z,1)||path(foot.x,foot.z)<3.4)throw Error("Unfounded platform ramp");
     const point=foot.setY((topY+low)/2);
     world.createCollider(R.ColliderDesc.cuboid(.23,h/2,.23).setTranslation(point.x,point.y,point.z));
     visual(point,zero,new V(.46,h,.46),0x554a40);
   }
 }
 for(const end of [.8,lane.lengthM-.8]){
   const f=railFrame(lane.at(end)),p=f.p.clone().addScaledVector(f.u,.50),s=new V(.37,1.0,2.2);
   world.createCollider(R.ColliderDesc.cuboid(s.x/2,s.y/2,s.z/2).setTranslation(p.x,p.y,p.z).setRotation(f.q));
   visual(p,f.q,s,0xb77537);
 }
 for(const q of parts)visual(q.position,q.rotation,new V(...q.size),q.color);
 for(const [color,items] of tones){
   const mesh=new T.InstancedMesh(box,new T.MeshLambertMaterial({color}),items.length),m=new T.Matrix4();
   items.forEach(({p,q,s},i)=>mesh.setMatrixAt(i,m.compose(p,q,s)));mesh.computeBoundingSphere();group.add(mesh);
 }
 const rig=createM02PassengerPreview();group.add(rig.root);
 const hulls=stock.cells.map(b=>{
   const y=.206+(stock.topSweepAboveRailM+b.bottomAboveRailM)/2,shape=new R.Cuboid(b.lengthM/2,(stock.topSweepAboveRailM-b.bottomAboveRailM)/2,stock.halfSweepM);
   const rb=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
   const c=world.createCollider(R.ColliderDesc.cuboid(b.lengthM/2,(stock.topSweepAboveRailM-b.bottomAboveRailM)/2,stock.halfSweepM),rb);
   return {b,y,shape,rb,c,ax:b.bogies.flatMap(q=>q.axlesM.map(a=>b.centerSM+q.centerM+a))};
 });
 const bodyIds=new Set(hulls.map(b=>b.c.handle));
 const solid=(c:R.Collider)=>c.isEnabled()&&!c.isSensor()&&c.handle!==phys.capsule.handle&&!bodyIds.has(c.handle);
 let sweeps=0,headsRead=0;
 function wheels(at:number){
   for(const row of hulls)for(const a of row.ax){
    const f=railFrame(lane.at(at+a));
    for(const d of [-1,1]){
      const p=f.p.clone().addScaledVector(f.right,d*stock.gaugeM/2).addScaledVector(f.u,.34);
      const hit=world.castRayAndGetNormal(new R.Ray(p,f.u.clone().negate()),.18,true,undefined,undefined,undefined,undefined,solid);
      headsRead++;if(!hit||Math.abs(hit.timeOfImpact-(.34-.206))>.010||f.u.dot(hit.normal)<.94)return false;
    }
   }
   return heads.supports(at);
 }
 const probe:RailProbe=(a,b)=>{
   const length=Math.abs(b-a),steps=Math.max(1,Math.ceil(length/.13));
   for(let i=0;i<steps;i++){
    const s=a+(b-a)*i/steps,t=a+(b-a)*(i+1)/steps;
    if(!wheels(t))return {freeM:length*i/steps,blockerId:"m02.passenger.missing-head"};
    for(const h of hulls){
      const p=railFrame(lane.at(s+h.b.centerSM)),q=railFrame(lane.at(t+h.b.centerSM));
      const x=p.p.clone().addScaledVector(p.u,h.y),y=q.p.clone().addScaledVector(q.u,h.y);
      sweeps++;
      if(world.castShape(x,p.q,y.clone().sub(x),h.shape,.022,1,true,undefined,undefined,undefined,undefined,solid)||
         world.intersectionWithShape(y,q.q,h.shape,undefined,undefined,undefined,undefined,solid))return {freeM:length*i/steps,blockerId:"m02.passenger.physical-obstruction"};
    }
   }
   return {freeM:length,blockerId:null};
 };
 const cold=coldBerth(),auto=passengerAutomation();
 const start=cold?berthMetres(cold):west.sM;
 if(cold&&!wheels(start))throw Error("Cold berth lacks original rail support");
 const train=createRailCart(line,probe,{motion:stock.motion,fixedLane:"main",startM:start,endContinuous:true,reverseContinuous:true,
  localReverse:{minimum:()=>west.sM,maxMps:stock.motion.maxReverseMps}});
 const panel=document.createElement("section");panel.id="m02-long-passenger";panel.className="m02-transport-panel";
 panel.setAttribute("aria-label","地表客车乘车控制");
 const info=document.createElement("output"),actions=document.createElement("div");actions.dataset.m02Actions="";
 panel.append(info,actions);panel.style.display="none";
 const btn=(id:string,text:string,action:()=>void)=>{
   const e=document.createElement("button");e.type="button";e.id="m02-p-"+id;
   e.dataset.m02=id==="go"?"forward":id;
   e.textContent=text;e.style.touchAction="none";e.onclick=action;actions.append(e);return e;
 };
 document.body.append(panel);
 const upAt=standingSpawnClearanceM;
 type Berth=typeof west;
 let rider:"walk"|"boarding"|"ride"|"exit"="walk",m=0,from=new V(),to=new V(),anchor:Berth|null=null,hold=0,leg=0;
 const seated=()=>rider!=="walk",station=()=>{const x=train.view();return x.v===0?[west,east].find(p=>Math.abs(x.s-p.sM)<.028):undefined;};
 const read=():PassengerRead=>{
   const t=train.view(),at=station();
   return {tick:t.tick,s:t.s,v:t.v,seated:rider==="ride",dry:o.dryRail?.()===true,ui:o.uiAvailable(),
     blocker:t.blockedBy,reason:t.reason,berth:at===west?"west":at===east?"east":null};
 };
 let obstacle:R.Collider|null=null,obstacleModel:T.Mesh|null=null;
 function toggleObstacle(){
   if(!autoScope||rider!=="ride"||train.view().v!==0||!station())return;
   if(obstacle){world.removeCollider(obstacle,true);obstacle=null;obstacleModel?.removeFromParent();obstacleModel=null;}
   else {
     // Lab-only test witness. Real static Rapier shape in the wheel/vehicle
     // scene, not an injected result, automatic authority, or movement.
     const f=railFrame(lane.at(79)),p=f.p.clone().addScaledVector(f.u,1.22);
     obstacle=world.createCollider(R.ColliderDesc.cuboid(.31,.55,1.31).setTranslation(p.x,p.y,p.z).setRotation(f.q));
     obstacleModel=new T.Mesh(box,new T.MeshLambertMaterial({color:0xe39531}));
     obstacleModel.position.copy(p);obstacleModel.quaternion.copy(f.q);obstacleModel.scale.set(.62,1.10,2.62);group.add(obstacleModel);
   }
   world.updateSceneQueries();
 }
 const seat=()=>{const q=railFrame(lane.at(train.view().s+coachCenter));return q.p.clone().addScaledVector(q.u,1.366).addScaledVector(q.right,.44);};
 const stand=(p:Berth)=>{
   const f=railFrame(lane.at(p.sM+coachCenter)), pos=f.p.clone().addScaledVector(f.right,p.side*(wider?2.50:2.15)).addScaledVector(up,1.0);
   if(!floor.has(p===west?"west":"east"))return null;
   const result=world.castRayAndGetNormal(new R.Ray(pos,down),.9,true,undefined,undefined,undefined,undefined,solid);
   return result&&result.collider.handle===floor.get(p===west?"west":"east")&&result.normal.y>.92?pos.addScaledVector(down,result.timeOfImpact-upAt):null;
 };
 const capsule=new R.Capsule(.59,.29);
 const atFeet=(a:T.Vector3)=>a.clone().addScaledVector(up,.878);
 const transferClear=(a:T.Vector3,b:T.Vector3,p:Berth)=>{
   const id=floor.get(p===west?"west":"east"),accept=(c:R.Collider)=>solid(c)&&c.handle!==id;
   let old=atFeet(a);
   for(let j=1;j<=12;j++){
    const f=j/12,k=atFeet(a.clone().lerp(b,f)).addScaledVector(up,.28*Math.sin(Math.PI*f));
    if(world.castShape(old,zero,k.clone().sub(old),capsule,.01,1,true,undefined,undefined,undefined,undefined,accept))return false;
    old=k;
   }
   return true;
 };
 const footboard=()=>{const p=station();if(seated()||!p||!o.uiAvailable()||!phys.grounded||game.air||game.fly||game.swim||game.climb)return null;
   const k=stand(p);if(!k||game.p.distanceTo(k)>.60)return null;
   const hit=world.castRayAndGetNormal(new R.Ray(game.p.clone().addScaledVector(up,.26),down),.38,true,undefined,undefined,undefined,undefined,solid);
   return hit&&hit.collider.handle===floor.get(p===west?"west":"east")?p:null;};
 function startTransfer(p:Berth,next:"boarding"|"exit",dest:T.Vector3){
    if(!transferClear(game.p,dest,p))return false;
    o.clearFootInput();train.input("brake");hold=0;anchor=p;m=0;from=game.p.clone();to=dest;rider=next;
    phys.capsule.setEnabled(false);game.v.setScalar(0);game.queue.length=0;game.action="idle";game.anim="idle";
    return true;
 }
 function board(){const p=footboard();if(!p)return false;o.save();return startTransfer(p,"boarding",seat());}
 function exit(){const p=station();if(!p||rider!=="ride"||!o.uiAvailable())return;const k=stand(p);if(k)startTransfer(p,"exit",k);}
 const go=btn("go","前进",()=>{}),rev=btn("back","后退",()=>{}), b=btn("board","上车",()=>{board();}),x=btn("exit","下车",exit);
 const autoButton=autoScope?btn("auto","自动到另一站",()=>{
   if(auto.view().status==="running"){auto.cancel();train.input("brake");return;}
   const at=read();const dst=at.berth==="east"?"west":"east";auto.start(dst,at);
 }):null;
 const blockButton=autoScope?btn("test-block","设置试验障碍",toggleObstacle):null;
 let coldSaved:false|"west"|"east"=false;
 const pauseManual=()=>{hold=0;auto.cancel();train.input("brake");};
 for(const [e,d] of [[go,1],[rev,-1]] as const){
    e.onpointerdown=ev=>{ev.preventDefault();e.setPointerCapture(ev.pointerId);if(rider==="ride"&&o.uiAvailable()){auto.cancel();hold=d;}};
    e.onpointerup=pauseManual;e.onlostpointercapture=pauseManual;e.onpointercancel=pauseManual;
 }
 const sync=(a:number)=>{
   const x=train.view();rig.pose(x.prev+(x.s-x.prev)*a,x.travelM,lane.at,anchor&&rider!=="ride"?anchor.side as 1|-1:undefined);
   for(const h of hulls){
     const p=railFrame(lane.at(x.s+h.b.centerSM)), q=p.p.clone().addScaledVector(p.u,h.y);
     h.rb.setTranslation(q,false);h.rb.setRotation(p.q,false);h.rb.setNextKinematicTranslation(q);h.rb.setNextKinematicRotation(p.q);
   }
   world.propagateModifiedBodyPositionsToColliders();world.updateSceneQueries();
 };
 sync(1);
 function tick(dt:number){
   if(!seated())return false;
   if(rider==="ride"){
     const st=train.view();
     const intent=auto.view().status==="running"?auto.command(read()):hold;
     if(!intent||o.dryRail?.()===false||!o.uiAvailable())train.input("brake");
     else if(intent!==st.direction){
       train.input("brake");if(st.v===0)train.input("reverse");
     }else train.input("power");
     train.step(dt);sync(1);game.p.copy(seat());
   }else if(anchor){
     m=Math.min(.62,m+dt);const u=T.MathUtils.smoothstep(m,0,.62);
     game.p.copy(from).lerp(to,u).addScaledVector(up,.28*Math.sin(Math.PI*u));
     if(m>=.62){
       if(rider==="boarding"){rider="ride";leg++;game.p.copy(seat());}
       else {const k=stand(anchor);if(!k||k.distanceTo(to)>.035){rider="ride";game.p.copy(seat());}
       else {
          game.p.copy(k);game.prev.copy(k);rider="walk";anchor=null;o.releasePhysics(k);o.save();
          if(autoScope){
            const t=read(),checkpoint=passengerBerthCheckpoint(t,true);
            try{if(checkpoint&&t.berth){localStorage.setItem(PASSENGER_COLD_BERTH,JSON.stringify(checkpoint));coldSaved=t.berth;}}catch{}
          }
          return true;
       }}
     }
   }
   o.seatedPhysics(game.p,game.time);return true;
 }
 function updateUI(){
   const p=footboard(),shown=(seated()||!!p)&&o.uiAvailable(), st=train.view();
   panel.style.display=shown?"grid":"none";
   b.hidden=seated();go.hidden=rev.hidden=x.hidden=!seated();
   if(autoButton){
      autoButton.hidden=rider!=="ride";
      autoButton.disabled=auto.view().status!=="running"&&(!station()||o.dryRail?.()!==true);
      autoButton.textContent=auto.view().status==="running"?"取消自动巡航":"自动到另一站";
   }
   if(blockButton){
      blockButton.hidden=rider!=="ride";
      blockButton.disabled=!station()||auto.view().status==="running";
      blockButton.textContent=obstacle?"移除试验障碍":"设置试验障碍";
   }
   x.disabled=rider!=="ride"||!station();info.textContent="客运试验 · "+Math.abs(st.v).toFixed(2)+" m/s";
   canvas.dataset.m02PassengerLong=JSON.stringify({s:st.s,v:st.v,reason:st.reason,rider,station:station()?.id??null,riderLeg:leg,nativeSweeps:sweeps,headChecks:headsRead,gauge:stock.gaugeM,vehicleWidthM:stock.motion.widthM,vehicleLengthM:stock.lengthM,sweptHalfM:stock.halfSweepM,...clearance,westDoorFoot:(stand(west)?.toArray()??null),spanM:lane.lengthM,pose:game.p.toArray(),floor:!!p,routeGrant:false,...(autoScope?{auto:auto.view(),cold,coldSaved,blocker:st.blockedBy,obstacle:!!obstacle,eastDoorFoot:(stand(east)?.toArray()??null)}: {})});
 }
 return {board,busy:seated,mounted:seated,tick,updateUI,keyEvent:()=>false,pauseManual,restoreHero:()=>{},draw:(a:number)=>{const t=train.view();rig.pose(t.prev+(t.s-t.prev)*a,t.travelM,lane.at,rider!=="ride"&&anchor?anchor.side as 1|-1:undefined)}};
}
