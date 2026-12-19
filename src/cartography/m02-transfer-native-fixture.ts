/** Render+cold Rapier assembly for the isolated transfer candidate. No registration in the main game. */
import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import type {buildTransferSite,TransferSiteRecipe} from "../../studio/forge/m02-transfer-site";
import type {forgeTransferCivils} from "../../studio/forge/m02-transfer-civils";
import type {RailLine,RailVec} from "./rail-line";
import {railFrame,railHeadTopM} from "./rail-volume";
import {mountRailTrack,type RailPart} from "./rail-fixed-track";
import {MINE_CART_PROFILE,SURFACE_PASSENGER_PROFILE} from "./m02-vehicle-profile";
import {createM02PassengerPreview} from "./m02-passenger-preview";
import {createS43Carrier} from "./m02-s43-carrier";
import type {ExchangeRole,Side} from "./m02-transfer-dispatch";
type Lane=RailLine["routes"]["main"];
type Site=ReturnType<typeof buildTransferSite>;
type Works=ReturnType<typeof forgeTransferCivils>;
type Pose=ReturnType<Lane["at"]>;
export const transferVehicleProfiles={passenger:SURFACE_PASSENGER_PROFILE,mine:MINE_CART_PROFILE} as const;
const V=T.Vector3,Q=T.Quaternion;
const up=new V(0,1,0), down=new V(0,-1,0);
function check(c:unknown,msg:string):asserts c{if(!c)throw Error("M02 transfer physical: "+msg)}
function reverse(p:Pose):Pose{return {...p,tangent:p.tangent.map(f=>-f) as unknown as RailVec,bankRad:-p.bankRad}}
export function mountIsolatedTransfer(scene:T.Scene,world:R.World,site:Site,r:TransferSiteRecipe,works:Works,locomotive?:T.Object3D,externalTerrain=false,stationaryMineDoorTrial=false,stationaryMineBenchTrial=false,stationaryMineSealTrial=false,closedOriginalShaftReceiverTrial=false,stationaryPassengerDoorTrial=false,stationaryPassengerSeatTrial=false,boundedPassengerRollTrial=false,occupiedPassengerEastRoundTripTrial=false){
 check(!occupiedPassengerEastRoundTripTrial||boundedPassengerRollTrial,"seated east route requires existing coach sealing and movement support");
 check(!boundedPassengerRollTrial||stationaryPassengerSeatTrial,"bounded movement requires the measured coach seat and door");
 check(!stationaryPassengerSeatTrial||stationaryPassengerDoorTrial,"passenger seat test requires the measured stationary cabin");
 const group=new T.Group();group.name=r.id+".physical-lab";scene.add(group);
 const s43Scene=new T.Scene();group.add(s43Scene);
 const mat=new Map<number,T.MeshLambertMaterial>();
 const box=new T.BoxGeometry(1,1,1),m=(c:number)=>{let l=mat.get(c);if(!l)mat.set(c,l=new T.MeshLambertMaterial({color:c}));return l};
 const physical=new Map<number,{id:string;group:string}>();
 const norm=(p:RailVec)=>new V(...p).normalize();
 function frame(f:RailVec):T.Quaternion{const x=norm(f),z=x.clone().cross(up).normalize();return new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,z.clone().cross(x),z))}
 function place(id:string,tag:string,color:number,p:T.Vector3,q:T.Quaternion,size:RailVec, movable?:R.RigidBody,localVisual?:T.Group){
   const mesh=new T.Mesh(box,m(color));mesh.scale.set(...size);mesh.position.copy(p);mesh.quaternion.copy(q);mesh.name=id;(localVisual??group).add(mesh);
   const c=R.ColliderDesc.cuboid(size[0]/2,size[1]/2,size[2]/2);
   if(!movable||localVisual)c.setTranslation(...p.toArray()).setRotation(q);
   const coll=world.createCollider(c,movable);
   physical.set(coll.handle,{id,group:tag});
   return {c:coll,mesh};
 }
 const terrainV=new Float32Array(works.nodes.flat()),terrainF=new Uint32Array(works.faces);
 const geom=new T.BufferGeometry();geom.setAttribute("position",new T.BufferAttribute(terrainV,3));geom.setIndex(new T.BufferAttribute(terrainF,1));geom.computeVertexNormals();
 const ground=new T.Mesh(geom,m(0x7a875c));ground.name=r.id+".terrain";if(!externalTerrain)group.add(ground);
 // Original Physics already streams the shared terrain in a world mount.
 const soil=externalTerrain?null:world.createCollider(R.ColliderDesc.trimesh(terrainV,terrainF));
 if(soil)physical.set(soil.handle,{id:ground.name,group:"soil"});
 const materials={deck:0x826049,walk:0x9c8d63,stringer:0x654a36,pier:0x747c79,bumper:0xb56c44};
 for(const b of works.solids)place(b.id,b.kind,materials[b.kind],new V(...b.center),frame(b.forward),b.size);
 const joinView=(a:Lane,b:Lane,revA=false,revB=false):Lane=>{
    const lengthM=a.lengthM+b.lengthM;
    return {...a,lengthM,berthM:lengthM,at(s){
      if(s<a.lengthM){const p=a.at(revA?a.lengthM-s:s);return revA?reverse(p):p;}
      const t=s-a.lengthM,p=b.at(revB?b.lengthM-t:t);return revB?reverse(p):p;
    }};
 };
 const modes={
   donor:{old:site.old,at:r.takeoffM,branch:site.lanes.lead.lane},
   west:{old:joinView(site.lanes.common.lane,site.lanes.lead.lane,true,true),at:site.lengths.common,branch:site.lanes.store.lane},
   east:{old:joinView(site.lanes.common.lane,site.lanes.surface.lane),at:site.lengths.common,branch:site.lanes.mineStore.lane}
 };
 type Key=keyof typeof modes;
 // The co-installed shaft already owns its entire straight in this trial.
 // Until it can explicitly share one physical turnout, do not install a
 // second set of donor points or donor-side rails at all. This is a closure,
 // not a geometry handoff and not a travel permit.
 check(!closedOriginalShaftReceiverTrial||externalTerrain,"shared shaft trial needs the actual original terrain");
 const keys:Key[]=closedOriginalShaftReceiverTrial?["west","east"]:["donor","west","east"];
 function point(id:Key){
    const q=modes[id],name=r.id+".points."+id;
    return createS43Carrier({world,scene:s43Scene,old:q.old,branch:q.branch,startM:q.at,id:name,
      prefix:name+".",vehicleId:r.id+".local-shunting",bothArms:true,segments:71}).carriers().engage();
 }
 const points={donor:closedOriginalShaftReceiverTrial?undefined:point("donor"),west:point("west"),east:point("east")};
 const names=keys;
 for(const id of names){
   const p=points[id]!;
   for(const row of p.rows)physical.set(row.c.handle,{id:r.id+".native."+id,group:"steel"});
   physical.set(p.pin.handle,{id:r.id+".lock."+id,group:"point-pin"});
 }
 /** Mechanisms occupy the real five metre slot. Splitting uses the original
  * compiled arc length only, so no coincident invisible rail is left behind. */
 function slice(l:Lane,a:number,b:number,tag:string):Lane{
   check(a>=0&&a<b&&b<=l.lengthM+1e-8,"invalid rail interval "+tag);
   let len=0;
   const ed=l.edges.filter(e=>e.s0<b&&e.s1>a).map((e,i)=>{
     const from=Math.max(e.s0,a),to=Math.min(e.s1,b),s0=len,d=to-from;len+=d;
     return {...e,id:e.id+"."+tag+"."+i,s0,s1:len,lengthM:d,at(s:number){return e.at(s+from-e.s0)}};
   });
   return {...l,edges:ed,lengthM:len,berthM:len,at(s){return l.at(a+s)}};
 }
 const outer=[
   ...closedOriginalShaftReceiverTrial?[]:[
     slice(site.old,r.takeoffM-10.5,r.takeoffM,"approach"),
     slice(site.old,r.takeoffM+5,r.takeoffM+11,"old-exit"),
   ],
   slice(site.lanes.lead.lane,5,site.lengths.lead-5,"transfer"),
   site.lanes.common.lane,slice(site.lanes.surface.lane,5,site.lengths.surface,"surface"),
   slice(site.lanes.store.lane,5,site.lengths.store,"pstore"),
   slice(site.lanes.mineStore.lane,5,site.lengths.mineStore,"mstore"),
 ];
 const base=site.lanes.common.lane;
 const line:RailLine={schema:"windstars.rail.gameplay.v1",id:r.id,gaugeM:1.06,maxGrade:.16,
    switchM:0,homeM:0,routes:{main:base,siding:base}};
 mountRailTrack(line,outer.filter(a=>a!==base),()=>false,true,null,(p:RailPart)=>{
    place(p.id,p.kind,p.color,p.position,p.rotation,p.size);
 },group);
 let receiverBuffer:R.Collider|undefined;
 if(closedOriginalShaftReceiverTrial){
   const at=railFrame(site.lanes.lead.lane.at(5.44));
   const loc=(x:number,y:number)=>at.p.clone().addScaledVector(at.right,x).addScaledVector(at.u,railHeadTopM+y);
   for(const lateral of [-.53,.53])place(r.id+".receiver-closed-upright."+lateral,"receiver-closed",0x745037,loc(lateral,.34),at.q,[.22,.68,.17]);
   receiverBuffer=place(r.id+".receiver-closed-crossbar","receiver-closed",0xb05b36,loc(0,.84),at.q,[.28,.32,1.70]).c;
 }

 type Witness={role:ExchangeRole;group:R.RigidBody[];c:R.Collider[];shell:T.Mesh[];
   position:RailVec;facing:1|-1;stationary:boolean};
 const travel:Record<ExchangeRole,Witness>=Object.create(null);
 const passengerVisual=createM02PassengerPreview(locomotive,stationaryPassengerDoorTrial);
 group.add(passengerVisual.root);
 function initial(role:ExchangeRole,f:Pose,facing:1|-1){
   check(!travel[role],"duplicate stable vehicle");
   const parts=transferVehicleProfiles[role].cells.map(x=>({a:x.centerSM*facing,length:x.lengthM,width:x.widthM,
       height:x.topAboveRailM-x.bottomAboveRailM,bottom:x.bottomAboveRailM}));
   if(role==="passenger"){
     const raw=facing===1?f:reverse(f);
     passengerVisual.pose(0,0,s=>({...raw,position:raw.position.map((p,i)=>p+raw.tangent[i]*s) as unknown as RailVec}));
   }
   const bodies:R.RigidBody[]=[],colls:R.Collider[]=[],shells:T.Mesh[]=[];
   for(const [i,p] of parts.entries()){
      const F=railFrame(f),H=F.p.clone().addScaledVector(F.f,p.a).addScaledVector(F.u,railHeadTopM+p.bottom+p.height/2);
      const q=boundedPassengerRollTrial&&role==="passenger"?railFrame(facing===1?f:reverse(f)).q:frame(f.tangent),b=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...H.toArray()).setRotation(q));
      const object=place(r.vehicles[role].id+".body."+i,"vehicle",role==="mine"?0x9b764f:0x315a57,H,q,[p.length,p.height,p.width],b);
      if(role==="passenger")object.mesh.visible=false;
      bodies.push(b);colls.push(object.c);shells.push(object.mesh);
   }
   travel[role]={role,group:bodies,c:colls,shell:shells,position:f.position,facing,stationary:true};
   return travel[role];
 }
 const occupied=(id:Key)=>{
   const q=modes[id],found=new Set<R.Collider>();
   for(const [l,o] of [[q.old,q.at],[q.branch,0]] as const)for(let s=0;s<5.01;s+=.22){
      const f=railFrame(l.at(o+s));
      const seen=world.intersectionWithShape(f.p.clone().addScaledVector(f.u,.70),f.q,new R.Cuboid(.23,.9,1.38),
       undefined,undefined,undefined,undefined,c=>physical.get(c.handle)?.group==="vehicle");
      if(seen)found.add(seen);
   }
   return [...found];
 };
 function feedback(id:Key){
   const point=points[id];
   if(!point)return {valid:false,moving:false,set:null,blade:null,pin:null,runningHeadProved:false,occupied:[] as string[],stage:"shaft-receiver-closed"};
   const h=point.observe(),m={main:"through",west:"store"} as const;
   return {valid:true,moving:h.moving,set:h.seated?m[h.seated]:null,blade:h.seated?m[h.seated]:null,pin:h.locked?m[h.locked]:null,
     runningHeadProved:h.railProved,occupied:occupied(id).map(x=>physical.get(x.handle)!.id),stage:point.stage};
 }
 let tick=0;
 function prepareFixed(h:number){
   check(Number.isFinite(h)&&h>0&&h<=1/30,"native fixed tick");
   const any=travel.mine?.c[0]??travel.passenger?.c[0];check(any,"vehicles are not mounted");
   for(const id of keys){
     const blocks=occupied(id);
     points[id]!.update(h,{s:0,v:0,arm:"brake",body:blocks[0]??any});
   }
   tick++;
 }
 function fixed(h:number){prepareFixed(h);world.timestep=h;world.step();}
 function request(id:Key,value:Side){
   const native=points[id];
   if(!native||board?.cabin||occupied(id).length)return false;
   const p=feedback(id);return !p.moving&&p.set===value&&p.pin===value&&p.runningHeadProved||
     native.nativeThrow(value==="store"?"west":"main");
 }
 const head=(f:Pose,hand:number)=>{
    const I=railFrame(f),p=I.p.clone().addScaledVector(I.right,hand*.53).addScaledVector(I.u,.39),dir=I.u.clone().negate();
    const filter=(c:R.Collider)=>physical.get(c.handle)?.group==="steel"&&c.isEnabled()&&!c.isSensor();
    const ray=(x:T.Vector3)=>world.castRayAndGetNormal(new R.Ray(x,dir),.51,true,undefined,undefined,undefined,undefined,filter);
    const report=(hit:NonNullable<ReturnType<typeof ray>>)=>({errorM:Math.abs(hit.timeOfImpact-.39+railHeadTopM),
       normalY:I.u.dot(new V(hit.normal.x,hit.normal.y,hit.normal.z)),name:physical.get(hit.collider.handle)!.id});
    const hit=ray(p);
    if(hit){const r=report(hit);if(r.normalY>=.92&&r.errorM<=.024)return {...r,bridged:false};}
    // A seam line can fall between the box ends. Require actual area contact
    // from the centred 42mm wheel tread, plus working-face normals on both
    // sides of the seam. Still reject absent steel or an upright end-face.
    const l=ray(p.clone().addScaledVector(I.f,-.014)),r=ray(p.clone().addScaledVector(I.f,.014));
    if(!l||!r)return null;
    const L=report(l),R0=report(r);
    if(Math.min(L.normalY,R0.normalY)<.92||Math.max(L.errorM,R0.errorM)>.024)return null;
    const tread=world.castShape(p,I.q,dir,new R.Cuboid(.021,.005,.022),0,.51,true,undefined,undefined,undefined,undefined,filter);
    if(!tread)return null;
    const d=Math.abs(tread.time_of_impact+.005-.39+railHeadTopM);
    const n=Math.abs(I.u.dot(new V(tread.normal1.x,tread.normal1.y,tread.normal1.z)));
    if(n<.92||d>.024)return null;
    return {errorM:Math.max(d,L.errorM,R0.errorM),normalY:Math.min(n,L.normalY,R0.normalY),name:physical.get(tread.collider.handle)!.id,bridged:true};
 };
 type Cabin={bench?:{collider:R.Collider;surface:T.Vector3;stand:T.Vector3};body:R.RigidBody;hull:R.Collider;closed:R.Shape;visual:T.Group;parked:T.Vector3;parkedRotation:T.Quaternion;threshold:{center:RailVec;size:RailVec};gate?:ReturnType<typeof place>;seal?:{actor:number;revision:number};rails:ReturnType<typeof place>[];original:T.Mesh;originalVisible?:boolean};
 let board:{role:ExchangeRole;object:ReturnType<typeof place>;at:T.Vector3;rot:T.Quaternion;length:number;cabin?:Cabin;doorSide?:1|-1}|null=null;
 // Opt-in native trial. The cabin is already stopped at the interlocked dock.
 // Hold its existing body fixed for ordinary grounded walking; retain its
 // collider, rigid pose, conservative travel sweep and dispatch identity.
 function openMineCabin(car:Witness,f:ReturnType<typeof railFrame>,side:T.Vector3):Cabin{
   const unit=MINE_CART_PROFILE.cells[0],hull=car.c[0],closed=hull.shape;
   const pos=hull.translation(),rot=hull.rotation(),q=new Q(rot.x,rot.y,rot.z,rot.w);
   const sideSign=side.dot(new V(0,0,1).applyQuaternion(q))>=0?1:-1;
   const w=unit.widthM,L=unit.lengthM,H=unit.topAboveRailM-unit.bottomAboveRailM;
   const ground=railHeadTopM+r.vehicles.mine.sillAboveHeadM+f.p.y-pos.y;
   const data:{center:[number,number,number];size:[number,number,number]}[]=[
    {center:[0,(-H/2+ground)/2,0],size:[L,ground+H/2,w]},
    {center:[0,ground+.23,-sideSign*(w/2-.035)],size:[L,.46,.07]},
    {center:[-(L+.9)/4,ground+.23,sideSign*(w/2-.035)],size:[(L-.9)/2,.46,.07]},
    {center:[(L+.9)/4,ground+.23,sideSign*(w/2-.035)],size:[(L-.9)/2,.46,.07]},
    {center:[-(L/2-.045),ground+.23,0],size:[.09,.46,w]},
    {center:[L/2-.045,ground+.23,0],size:[.09,.46,w]},
   ];
   check(ground+H/2>.08,"mine cabin floor geometry");
   // Keep the walking sole a single convex body: triangle seams on the
   // cabin floor can stop the player's kinematic capsule in both directions.
   const [floor,...rim]=data,vertices:number[]=[];
   for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){
      vertices.push(floor.center[0]+x*floor.size[0]/2,floor.center[1]+y*floor.size[1]/2,floor.center[2]+z*floor.size[2]/2);
   }
   const body=car.group[0];
   check(body.bodyType()===R.RigidBodyType.KinematicPositionBased,"expected ordinary mine motion body at dock");
   body.setBodyType(R.RigidBodyType.Fixed,true);
   hull.setShape(new R.ConvexPolyhedron(new Float32Array(vertices)));
   const visual=new T.Group();visual.name=r.id+".mine-open-cabin.visual";
   visual.position.set(pos.x,pos.y,pos.z);visual.quaternion.copy(q);group.add(visual);
   const cabinPart=(id:string,tag:string,color:number,center:RailVec,size:RailVec)=>
       place(r.id+".mine-open-cabin."+id,tag,color,new V(...center),new Q(),size,body,visual);
   const floorVisual=new T.Mesh(box,m(0x9b764f));
   floorVisual.name=r.id+".mine-open-cabin.floor";floorVisual.position.set(...floor.center);
   floorVisual.scale.set(...floor.size);visual.add(floorVisual);
   const rails=rim.map(({center,size},i)=>cabinPart("rail."+i,"mine-cabin-railing",0x9b764f,center,size));
   let bench:Cabin["bench"];
   if(stationaryMineBenchTrial){
      const shelf=cabinPart("bench","mine-cabin-bench",0x755035,[-.81,ground+.394,0],[.43,.092,.90]);
      const legA=cabinPart("bench.left","mine-cabin-bench",0x444b50,[-.83,ground+.174,-.36],[.14,.348,.11]);
      const legB=cabinPart("bench.right","mine-cabin-bench",0x444b50,[-.83,ground+.174,.36],[.14,.348,.11]);
      rails.push(shelf,legA,legB);
      bench={collider:shelf.c,surface:new V(-.81,ground+.440,0),stand:new V(-.13,ground+.015,0)};
   }
   car.shell[0].visible=false;
   const threshold={center:[0,ground+.23,sideSign*(w/2-.035)] as RailVec,size:[.90,.46,.07] as RailVec};
   return {body,hull,closed,visual,parked:visual.position.clone(),parkedRotation:visual.quaternion.clone(),threshold,rails,original:car.shell[0],bench};
 }

 // The opt-in coach remains the original rigid body and berth. Open the
 // conservative transit envelope into an interior only while immobilised.
 // All surfaces remain inside the existing outer vehicle dimensions.
 function openPassengerCabin(car:Witness,f:ReturnType<typeof railFrame>,side:T.Vector3):Cabin{
   const u=SURFACE_PASSENGER_PROFILE.cells[1],hull=car.c[1],body=car.group[1],closed=hull.shape;
   const pos=hull.translation(),rot=hull.rotation(),q=new Q(rot.x,rot.y,rot.z,rot.w);
   const sideSign=side.dot(new V(0,0,1).applyQuaternion(q))>=0?1:-1;
   const y=railHeadTopM+f.p.y-pos.y,H=u.topAboveRailM-u.bottomAboveRailM,L=u.lengthM,W=u.widthM;
   const floorY=y+.56,ceiling=y+2.32,door=.93,wall=.07;
   check(floorY+H/2>.08&&floorY+1.72<ceiling&&ceiling+.10<=H/2+.009,"coach interior must fit checked transit envelope");
   check(body.bodyType()===R.RigidBodyType.KinematicPositionBased,"expected ordinary coach motion body at dock");
   const boxVertices:number[]=[];
   for(const a of [-1,1])for(const b of [-H/2,floorY])for(const c of [-1,1])boxVertices.push(a*L/2,b,c*W/2);
   body.setBodyType(R.RigidBodyType.Fixed,true);
   hull.setShape(new R.ConvexPolyhedron(new Float32Array(boxVertices)));
   const visual=new T.Group();visual.name=r.id+".coach-cabin-collision";
   visual.visible=false;
   visual.position.set(pos.x,pos.y,pos.z);visual.quaternion.copy(q);group.add(visual);
   const parts:Cabin["rails"]=[];
   const add=(id:string,center:RailVec,size:RailVec)=>{
     const part=place(r.id+".coach-cabin."+id,"coach-cabin",0x315a57,new V(...center),new Q(),size,body,visual);
     parts.push(part);return part;
   };
   const openZ=sideSign*(W/2-wall/2),closedZ=-openZ,wallY=(ceiling+floorY)/2,wallH=ceiling-floorY;
   add("roof",[0,ceiling+.05,0],[L,.10,W]);
   add("far-wall",[0,wallY,closedZ],[L,wallH,wall]);
   for(const sign of [-1,1]){
     add("near-wall."+sign,[sign*(L+door)/4,wallY,openZ],[(L-door)/2,wallH,wall]);
     add("end."+sign,[sign*(L/2-.0525),wallY,0],[.105,wallH,W]);
   }
   let bench:Cabin["bench"];
   for(const seat of u.seats){
     const [a,b,c]=seat.anchorM;
     const shelf=add(seat.id+".bench",[a,y+b-.15,c],[.46,.10,.44]);
     if(stationaryPassengerSeatTrial&&seat.id==="rear-left")
       bench={collider:shelf.c,surface:new V(a+seat.facing*.065,y+b-.10,c),stand:new V(a+seat.facing*.59,floorY+.015,0)};
     add(seat.id+".back",[a-seat.facing*.20,y+b+.115,c],[.08,.47,.44]);
   }
   return {body,hull,closed,visual,parked:visual.position.clone(),parkedRotation:q,
     threshold:{center:[0,wallY,openZ],size:[door,wallH,wall]},bench,rails:parts,original:car.shell[1],originalVisible:car.shell[1].visible};
 }
 function openBoarding(role:ExchangeRole,p:Pose,facing:1|-1){
   const car=travel[role];
   check(!board&&car&&car.stationary&&new V(...car.position).distanceTo(new V(...p.position))<=.001&&
      new V(...p.position).distanceTo(new V(...site.deck.rail.position))<=.002,"board only at proved stopped berth");
   const {deck}=site,f=railFrame(p),planar=railFrame(deck.rail),side=planar.right.clone().multiplyScalar(deck.side);
   const v=r.vehicles[role],doorWidth=role==="passenger"?.88:.62;
   let p0=f.p.clone().addScaledVector(f.f,v.doorOffsetM*facing);
   if(role==="passenger"&&stationaryPassengerDoorTrial){
     // Berth facing is expressed in the map-run axes, whereas a live
     // arriving drive's tangent can be the reverse of those axes. Use the
     // actual stopped coach hull longitudinal anchor, never a dwell default.
     const movingCoach=car.c[1].translation(),delta=new V(movingCoach.x,movingCoach.y,movingCoach.z).sub(f.p);
     check(Math.abs(delta.dot(f.right))<.018,"coach must be on the actual station centreline");
     check(Math.abs(Math.abs(delta.dot(f.f))-Math.abs(v.doorOffsetM))<.020,"coach doorway anchor does not match its designed offset");
     p0=f.p.clone().addScaledVector(f.f,delta.dot(f.f));
   }
   const edge=new V(...deck.center).addScaledVector(side,-deck.widthM/2);
   edge.addScaledVector(planar.f,p0.clone().sub(edge).dot(planar.f));
   const sill=p0.clone().addScaledVector(side,doorWidth).addScaledVector(f.u,railHeadTopM+v.sillAboveHeadM);
   const delta=sill.clone().sub(edge),length=delta.length();
   check(length>=.40&&length<=.88&&Math.abs(delta.y)<=.31,"unreachable door anchor");
   const tangent=delta.normalize(),right=tangent.clone().cross(up).normalize(),normal=right.clone().cross(tangent);
   const rot=new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(tangent,normal,right));
   const at=edge.clone().lerp(sill,.5).addScaledVector(normal,-.028);
   const object=place(r.id+".boarding-plate","board-plate",0x866d56,at,rot,[length+.046,.056,.75]);
   board={role,object,at,rot,length,cabin:role==="mine"&&stationaryMineDoorTrial?openMineCabin(car,f,side):role==="passenger"&&stationaryPassengerDoorTrial?openPassengerCabin(car,f,side):undefined};
   if(role==="passenger"){
     if(stationaryPassengerDoorTrial){
       const coach=passengerVisual.root.getObjectByName("coach");
       check(coach,"passenger coach view missing");
       const q=coach.getWorldQuaternion(new Q());
       const door=side.dot(new V(0,0,1).applyQuaternion(q))>0?1:-1;
       board.doorSide=door;passengerVisual.setDoor(door);
     }else{
       const door=side.dot(f.right)*facing>0?1:-1,head=facing===1?p:reverse(p);
       passengerVisual.pose(0,0,s=>({...head,position:head.position.map((v,i)=>v+head.tangent[i]*s) as unknown as RailVec}),door);
     }
   }
   world.updateSceneQueries();
   return {c:object.c,length,edge,sill,at,rot};
 }
 /** An enabled physical walker standing on this stopped vehicle, not merely
  * nearby or over the platform. This is a read-only witness, never a seat claim. */
 function cabinFooting(role:ExchangeRole,feet:T.Vector3,actor:R.Collider){
   const car=travel[role],cabin=board?.role===role?board.cabin:null;
   if(!cabin||!car?.stationary||!world.getCollider(actor.handle)||!actor.isEnabled()||actor.isSensor()||
      !world.getCollider(cabin.hull.handle)||!cabin.hull.isEnabled()||
      cabin.body.bodyType()!==R.RigidBodyType.Fixed)return false;
   const at=actor.translation();
   if(Math.hypot(feet.x-at.x,feet.z-at.z)>.012||Math.abs(feet.y+.86-at.y)>.014)return false;
   const pos=cabin.hull.translation(),q=cabin.hull.rotation();
   const relative=feet.clone().sub(new V(pos.x,pos.y,pos.z)).applyQuaternion(new Q(q.x,q.y,q.z,q.w).invert());
   const unit=role==="mine"?MINE_CART_PROFILE.cells[0]:SURFACE_PASSENGER_PROFILE.cells[1];
   // The center must be inside by a capsule radius on both sides; this
   // rejects overhanging edges and the last portion of the deployed plate.
   if(Math.abs(relative.x)>unit.lengthM*.5-.31||Math.abs(relative.z)>unit.widthM*.5-.31)return false;
   const hit=world.castRayAndGetNormal(new R.Ray(feet.clone().addScaledVector(up,.10),up.clone().negate()),.15,
       true,undefined,undefined,undefined,undefined,c=>c.handle===cabin.hull.handle);
   return !!hit&&hit.normal.y>.98&&Math.abs(hit.timeOfImpact-.10)<.036;
 }
 const mineCabinFooting=(feet:T.Vector3,actor:R.Collider)=>cabinFooting("mine",feet,actor);
 const coachCabinFooting=(feet:T.Vector3,actor:R.Collider)=>stationaryPassengerSeatTrial&&cabinFooting("passenger",feet,actor);
 // Measured hard points only. A physical seat does not give the world
 // authority to attach or move the avatar.
 function syncCabinVisual(role:ExchangeRole){
   const cab=board?.role===role?board.cabin:null;if(!cab)return null;
   const pos=cab.body.translation(),q=cab.body.rotation();
   cab.visual.position.set(pos.x,pos.y,pos.z);cab.visual.quaternion.set(q.x,q.y,q.z,q.w);
   return cab.visual;
 }
 function cabinBenchReadback(role:ExchangeRole,actor:R.Collider){
   const cab=board?.role===role?board.cabin:null,b=cab?.bench,hull=cab?.hull;
   const visual=syncCabinVisual(role);
   if(!b||!hull||!visual||!b.collider.isEnabled())return null;
   const surface=b.surface.clone().applyQuaternion(visual.quaternion).add(visual.position);
   const stand=b.stand.clone().applyQuaternion(visual.quaternion).add(visual.position);
   const rotation=visual.quaternion;
   const down=new V(0,-1,0);
   const top=world.castRayAndGetNormal(new R.Ray(surface.clone().addScaledVector(up,.12),down),.17,true,
     undefined,undefined,undefined,undefined,c=>c.handle===b.collider.handle);
   const floor=world.castRayAndGetNormal(new R.Ray(stand.clone().addScaledVector(up,.10),down),.16,true,
     undefined,undefined,undefined,undefined,c=>c.handle===hull.handle);
   const solid=(c:R.Collider)=>c.handle!==actor.handle&&c.isEnabled()&&!c.isSensor();
   const standingClear=!world.intersectionWithShape(stand.clone().addScaledVector(up,.86),rotation,new R.Capsule(.56,.30),
     undefined,undefined,undefined,undefined,solid);
   const torsoClear=!world.intersectionWithShape(surface.clone().addScaledVector(up,.50),rotation,new R.Capsule(.27,.205),
     undefined,undefined,undefined,undefined,solid);
   return {surface:surface.toArray(),stand:stand.toArray(),benchSupported:!!top&&top.normal.y>.98&&Math.abs(top.timeOfImpact-.12)<.006,
      standSupported:!!floor&&floor.normal.y>.98&&Math.abs(floor.timeOfImpact-.115)<.007,standingClear,torsoClear};
 }
 const mineBenchReadback=(actor:R.Collider)=>cabinBenchReadback("mine",actor);
 const coachBenchReadback=(actor:R.Collider)=>stationaryPassengerSeatTrial?cabinBenchReadback("passenger",actor):null;
 /** Proof-stage only. Retract the station plate without turning the cabin
  * into a solid box around a real seated avatar. This gives no traction:
  * board ownership, fixed body and both dispatch lockouts are unchanged. */
 type SeatSealProof={actor:R.Collider;revision:number;phase:string;feet:T.Vector3};
 function setCabinDockSeal(role:ExchangeRole,proof:SeatSealProof,seal:boolean){
   const cab=board?.role===role?board.cabin:null,car=travel[role];
   const enabled=role==="mine"?stationaryMineSealTrial:stationaryPassengerSeatTrial;
   if(!enabled||!board||!cab||!car?.stationary||cab.body.bodyType()!==R.RigidBodyType.Fixed||
       proof.phase!=="seated"||!Number.isSafeInteger(proof.revision)||proof.revision<=0||
       !proof.actor.isValid()||proof.actor.isEnabled()||proof.actor.isSensor()||
       world.getCollider(proof.actor.handle)!==proof.actor||
       !proof.feet.toArray().every(Number.isFinite))return false;
   const seat=cabinBenchReadback(role,proof.actor);
   if(!seat?.benchSupported||!seat.standSupported||!seat.torsoClear||
      new V(...seat.surface).addScaledVector(up,-.448).distanceTo(proof.feet)>.018)return false;
   if(seal?!!cab.seal||!board.object.c.isEnabled():!cab.seal||cab.seal.actor!==proof.actor.handle||
       cab.seal.revision!==proof.revision||!cab.gate?.c.isValid()||!cab.gate.c.isEnabled())return false;
   // The plate is station-owned; check its whole operating pocket for
   // actors, moving colliders or unfamiliar solids before changing state.
   const foreign=(c:R.Collider)=>c.isEnabled()&&!c.isSensor()&&
     c.handle!==cab.hull.handle&&c.parent()?.handle!==cab.body.handle&&
     (c.parent()?.bodyType()!==undefined&&c.parent()?.bodyType()!==R.RigidBodyType.Fixed||!physical.has(c.handle));
   const p=board.at.clone().addScaledVector(up,.83);
   const shape=new R.Cuboid(board.length/2+.03,.82,.43);
   if(world.intersectionWithShape(p,board.rot,shape,undefined,undefined,undefined,undefined,foreign))return false;
   if(seal){
     const local=new V(...cab.threshold.center),rot=cab.visual.quaternion;
     const center=local.clone().applyQuaternion(rot).add(cab.visual.position);
     const size=cab.threshold.size;
     const threshold=new R.Cuboid(size[0]/2,size[1]/2,size[2]/2);
     if(threshold.intersectsShape(center,rot,new R.Capsule(.27,.205),
         new V(...seat.surface).addScaledVector(up,.50),new Q())||
         world.intersectionWithShape(center,rot,threshold,undefined,undefined,undefined,undefined,foreign))return false;
     cab.gate=place(r.id+"."+role+"-open-cabin.threshold",role+"-cabin-threshold",0x9b764f,local,new Q(),size,cab.body,cab.visual);
     cab.seal={actor:proof.actor.handle,revision:proof.revision};
     board.object.c.setEnabled(false);board.object.mesh.visible=false;
     if(role==="passenger")passengerVisual.setDoor(0);
   }else{
     const door=cab.gate!;
     board.object.c.setEnabled(true);board.object.mesh.visible=true;
     cab.visual.remove(door.mesh);physical.delete(door.c.handle);world.removeCollider(door.c,true);
     delete cab.gate;delete cab.seal;
     if(role==="passenger"&&board.doorSide)passengerVisual.setDoor(board.doorSide);
   }
   world.updateSceneQueries();return true;
 }
 const setMineDockSeal=(proof:SeatSealProof,seal:boolean)=>setCabinDockSeal("mine",proof,seal);
 const setCoachDockSeal=(proof:SeatSealProof,seal:boolean)=>setCabinDockSeal("passenger",proof,seal);
 function sealedDockRider(role:ExchangeRole,actor:R.Collider,revision:number,requireDock=false){
   const cab=board?.role===role?board.cabin:null;
   const enabled=role==="mine"?stationaryMineSealTrial:boundedPassengerRollTrial;
   if(!enabled||!board||!cab?.seal||!cab.gate||cab.seal.actor!==actor.handle||cab.seal.revision!==revision||
      !actor.isValid()||actor.isEnabled()||actor.isSensor()||world.getCollider(actor.handle)!==actor||
      !cab.gate.c.isValid()||!cab.gate.c.isEnabled()||cab.gate.c.isSensor()||cab.gate.c.parent()?.handle!==cab.body.handle||
      !cab.hull.isValid()||!cab.hull.isEnabled()||cab.hull.isSensor()||
      !board.object.c.isValid()||board.object.c.isEnabled())return null;
   if(requireDock){
     const p=cab.body.translation(),q=cab.body.rotation();
     if(!travel[role].stationary||cab.body.bodyType()!==R.RigidBodyType.Fixed||
        cab.parked.distanceTo(new V(p.x,p.y,p.z))>.002||
        cab.parkedRotation.angleTo(new Q(q.x,q.y,q.z,q.w))>.002)return null;
   }
   return cabinBenchReadback(role,actor);
 }
 const sealedMineRider=(actor:R.Collider,revision:number,requireDock=false)=>sealedDockRider("mine",actor,revision,requireDock);
 const sealedCoachRider=(actor:R.Collider,revision:number,requireDock=false)=>sealedDockRider("passenger",actor,revision,requireDock);
 /** Private motion-fixture transition. Being sealed does not issue a
  * dispatch grant; the independently bounded rail owner calls this only
  * after checking its own wheel/body/rider clearance and scoped authority. */
 function setSealedDockBodyKinematic(role:ExchangeRole,actor:R.Collider,revision:number,on:boolean){
   const b=board?.role===role?board.cabin:null;
   if(!b||!sealedDockRider(role,actor,revision,on))return false;
   if(!on){
     const p=b.body.translation(),q=b.body.rotation();
     if(b.parked.distanceTo(new V(p.x,p.y,p.z))>.002||
        b.parkedRotation.angleTo(new Q(q.x,q.y,q.z,q.w))>.002||!travel[role].stationary)return false;
   }
   const from=on?R.RigidBodyType.Fixed:R.RigidBodyType.KinematicPositionBased;
   if(b.body.bodyType()!==from)return false;
   const p=b.body.translation(),q=b.body.rotation();
   b.body.setBodyType(on?R.RigidBodyType.KinematicPositionBased:R.RigidBodyType.Fixed,true);
   if(on){b.body.setNextKinematicTranslation(p);b.body.setNextKinematicRotation(q);}
   return true;
 }
 const setSealedMineBodyKinematic=(actor:R.Collider,rev:number,on:boolean)=>setSealedDockBodyKinematic("mine",actor,rev,on);
 const setSealedCoachBodyKinematic=(actor:R.Collider,rev:number,on:boolean)=>setSealedDockBodyKinematic("passenger",actor,rev,on);
 /** No traction while the deck is open. A world hit, not a UI request,
  * guards retracting under a rider. Actor handles come from the seated host. */
 function closeBoarding(actorHandles:ReadonlySet<number>){
   if(!board||board.cabin?.seal)return false;
   const p=board.at.clone().addScaledVector(up,.86);
   const hit=world.intersectionWithShape(p,board.rot,new R.Cuboid(board.length/2+.03,.89,.43),
     undefined,undefined,undefined,undefined,c=>actorHandles.has(c.handle)&&c.isEnabled()&&!c.isSensor());
   if(hit)return false;
   if(board.cabin){
     const {body,hull,closed,visual,rails,original}=board.cabin;
     if(world.intersectionWithShape(hull.translation(),hull.rotation(),closed,
        undefined,undefined,undefined,undefined,c=>actorHandles.has(c.handle)&&c.isEnabled()&&!c.isSensor()))return false;
     hull.setShape(closed);
     const park=body.translation(),facing=body.rotation();
     body.setBodyType(R.RigidBodyType.KinematicPositionBased,true);
     body.setNextKinematicTranslation(park);body.setNextKinematicRotation(facing);
     group.remove(visual);original.visible=board.cabin.originalVisible??true;
     for(const {c} of rails){physical.delete(c.handle);world.removeCollider(c,true);}
   }
   group.remove(board.object.mesh);physical.delete(board.object.c.handle);world.removeCollider(board.object.c,true);
   const role=board.role;board=null;
   if(role==="passenger")passengerVisual.root.traverse(n=>{
      if(n.name==="coach.left-door"||n.name==="coach.right-door")n.position.x=0;
   });
   world.updateSceneQueries();return true;
 }
 return {group,ground,soil,physical,points,receiverBuffer,occupiedPassengerEastRoundTripTrial,initial,travel,feedback,fixed,prepareFixed,request,head,passengerVisual,openBoarding,closeBoarding,mineCabinFooting,mineBenchReadback,setMineDockSeal,coachCabinFooting,coachBenchReadback,setCoachDockSeal,sealedMineRider,sealedCoachRider,setSealedMineBodyKinematic,setSealedCoachBodyKinematic,
   get openBoardingRole(){return board?.role??null},
   get tick(){return tick},get outer(){return outer}};
}
