import * as T from "three";
import {activePassengerProfile as candidate} from "./m02-vehicle-profile";
import {COACH_ROOM} from "./m02-coach-room";
import {railFrame,type FrameSample} from "./rail-volume";

export const R02_CANDIDATE_VEHICLE_SOURCES=Object.freeze({
 archiveSHA256:"06cfbb640713d0f15a6ab4f7f1bdbd1c8d7a7494d781e6dd85ad9e3e5eba474b",
 locomotiveSHA256:"34538050a5df52c7d0d3329b2269050837bc73dd978c5a7cfad4e1c7b927c471",
 coachSHA256:"785a78512eb55a1e0d64f176f4c9106255a2fdc438d1d51e967fc3057bd43a88",
 sourceLicense:"CC0-1.0 / project-internal commercial permission as declared in the source; private evaluation only",
 admission:"HOLD, not a formal map registration",
});

// Reuse a private R02 near-body donor, never its shared wheel node or
// double-active LOD. The vehicle is the only owner of gauge and wheel pivots.
export function fitR02LocomotiveBody(source:T.Object3D){
 const donor=source.getObjectByName("FIXED_LocomotiveBody_LOD0");
 if(!donor)return null;
 donor.updateWorldMatrix(true,true);
 const space=donor.matrixWorld.clone().invert(),rotate=new T.Matrix4().makeRotationY(Math.PI/2),b=new T.Box3();
 const chunks:{geometry:T.BufferGeometry;source:T.Mesh}[]=[];
 donor.traverse(o=>{
  if(!(o instanceof T.Mesh)||!(o.geometry instanceof T.BufferGeometry))return;
  const g=o.geometry.clone().applyMatrix4(space.clone().multiply(o.matrixWorld)).applyMatrix4(rotate);
  g.computeBoundingBox();if(g.boundingBox)b.union(g.boundingBox);
  chunks.push({geometry:g,source:o});
 });
 const span=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());
 if(span.toArray().some(v=>!Number.isFinite(v)||v<.01)){chunks.forEach(x=>x.geometry.dispose());return null;}
 const donorLOD0=new T.Group();donorLOD0.name="R02.near-hull-only";
 for(const [i,{geometry:g,source:o}] of chunks.entries()){
  g.translate(-center.x,-center.y,-center.z).scale(3.55/span.x,2.11/span.y,1.60/span.z);
  const copy=new T.Mesh(g,o.material);copy.name="R02.near-hull-only.mesh."+i;donorLOD0.add(copy);
 }
 donorLOD0.position.y=candidate.railHeadAboveFrameM+1.295;return donorLOD0;
}

// No physics step. The path controller supplies frame(sM), signed travelled
// metres, and authoritative stop/door state. Template may be mounted only in
// an explicitly enabled isolated host, after full route and berth admission.
export function createM02PassengerPreview(r02Locomotive?:T.Object3D){
 const {id,railHeadAboveFrameM:railY,cells,gaugeM}=candidate;
 const roofShape=new T.Shape();
 roofShape.moveTo(-.88,0);roofShape.lineTo(.88,0);roofShape.lineTo(.88,.058);
 roofShape.quadraticCurveTo(.55,.166,0,.183);roofShape.quadraticCurveTo(-.55,.166,-.88,.058);roofShape.closePath();
 const roofGeometry=new T.ExtrudeGeometry(roofShape,{depth:4.40,bevelEnabled:false,curveSegments:6});
 roofGeometry.rotateY(Math.PI*.5);roofGeometry.translate(-2.2,railY+2.27,0);
 const badgeColor=new T.MeshLambertMaterial({color:0xe0c185});
 const wider=import.meta.env.VITE_WS_M02_COACH_ROOM==="1";
 // Keep the original 0.36 m coupling gap and 1.06 m gauge. Move the
 // coach reference aft by half its added length; never scale wheelsets.
 const bodyCenter=(body:(typeof cells)[number])=>body.centerSM-(wider&&body.id==="coach"?.506:0);
 const halfLength=(body:(typeof cells)[number])=>body.lengthM/2*(wider&&body.id==="coach"?COACH_ROOM.lengthScale:1);
 const root=new T.Group(),bodyViews=new Map<string,T.Group>(),wheels:T.Group[]=[],doors=new Map<number,T.Group>();
 root.name=id;
 const geom=new T.BoxGeometry(1,1,1),disc=new T.CylinderGeometry(1,1,1,24),ball=new T.SphereGeometry(1,10,6);
 const lacquer=new T.MeshLambertMaterial({color:0x38564a}),beams=new T.MeshLambertMaterial({color:0x343d42}),
  wood=new T.MeshLambertMaterial({color:0x8d633e}),brass=new T.MeshLambertMaterial({color:0xc4964c}),
  quilt=new T.MeshLambertMaterial({color:0x813e33}),glass=new T.MeshLambertMaterial({color:0x799f9d,transparent:true,opacity:.24,depthWrite:false}),
  amber=new T.MeshBasicMaterial({color:0xffda9d}),red=new T.MeshBasicMaterial({color:0xf15745});
 const box=(g:T.Group,name:string,sz:readonly [number,number,number],at:readonly [number,number,number],mat:T.Material)=>{
  const m=new T.Mesh(geom,mat);m.name=name;m.position.set(...at);m.scale.set(...sz);g.add(m);return m;
 };
 const light=(g:T.Group,name:string,x:number,y:number,z:number,r:number,m:T.Material)=>{
  const lamp=new T.Mesh(ball,m);lamp.name=name;lamp.position.set(x,y,z);lamp.scale.setScalar(r);g.add(lamp);
 };
 const wrap=(id:string,x:number,y:number,z:number,g:T.Group)=>{
  const o=new T.Group();o.name=id;o.position.set(x,y,z);g.add(o);return o;
 };
 for(const body of cells){
  const unit=new T.Group();unit.name=body.id;root.add(unit);bodyViews.set(body.id,unit);
  box(unit,body.id+".chassis",[body.lengthM,.16,body.widthM-.06],[0,railY+.36,0],beams);
  if(body.id==="loco"){
   const hull=r02Locomotive?fitR02LocomotiveBody(r02Locomotive):null;
   if(hull)unit.add(hull);
   else {
    box(unit,"loco.cab",[1.12,1.35,1.59],[-.96,railY+1.34,0],lacquer);
    box(unit,"loco.cab-roof",[1.29,.14,1.62],[-.96,railY+2.10,0],beams);
    const boiler=new T.Mesh(disc,beams);boiler.name="loco.boiler";boiler.rotation.z=Math.PI/2;boiler.scale.set(.48,1.98,.48);boiler.position.set(.44,railY+1.14,0);unit.add(boiler);
    const stack=new T.Mesh(disc,brass);stack.name="loco.smokestack";stack.scale.set(.14,.46,.14);stack.position.set(.84,railY+1.82,0);unit.add(stack);
    box(unit,"loco.front-buffer",[.13,.32,1.57],[1.70,railY+.55,0],brass);
   }
   light(unit,"loco.front-lamp",1.68,railY+1.63,0,.105,amber);
  }else {
   const room=import.meta.env.VITE_WS_M02_COACH_ROOM==="1"?wrap("coach.room-body",0,0,0,unit):unit;
   const wide=room!==unit;
   if(wide){room.scale.set(COACH_ROOM.lengthScale,COACH_ROOM.heightScale,COACH_ROOM.widthScale);
    room.position.y=(railY+.56)*(1-COACH_ROOM.heightScale);}
   box(room,"coach.floor",[4.32,.15,1.74],[0,railY+.485,0],wood);
   const roof=new T.Mesh(roofGeometry,lacquer);roof.name="coach.roof";room.add(roof);
   box(room,"coach.roof-vent-rail",[3.15,.041,.26],[0,railY+2.447,0],beams);
   for(const x of [-1.32,0,1.32])box(room,"coach.roof-vent",[.29,.037,.23],[x,railY+2.478,0],lacquer);
   for(const end of [-1,1]){
    const endX=end*2.16;
    for(const z of [-.27,.27])box(room,"coach.vestibule-jamb",[.076,1.56,.085],[endX,railY+1.37,z],beams);
    box(room,"coach.vestibule-door",[.089,1.33,.42],[endX,railY+1.36,0],wood);
    box(room,"coach.vestibule-glazing",[.015,.43,.31],[endX+end*.047,railY+1.66,0],glass);
    box(room,"coach.end-step",[.10,.07,.66],[endX,railY+.51,0],beams);
   }
   for(const sign of [-1,1]){
    const side=sign*.879;
    box(room,"coach.eaves-band",[4.31,.098,.036],[0,railY+2.235,side],lacquer);
    for(const x of [-1.38,1.38]){
      box(room,"coach.belt-stripe",[1.62,.046,.036],[x,railY+1.072,side],badgeColor);
      box(room,"coach.skirt",[1.61,.27,.037],[x,railY+.60,side],lacquer);
      box(room,"coach.panel-inset",[1.32,.19,.027],[x,railY+.728,side+sign*.026],wood);
    }
    box(room,"coach.serial-plaque",[.26,.13,.025],[1.38,railY+.83,side+sign*.041],badgeColor);
    box(room,"coach.entrance-handrail",[.043,.74,.047],[-.5,railY+1.135,side+sign*.036],brass);
    box(room,"coach.entrance-step",[.72,.077,.105],[0,railY+.545,side+sign*.056],beams);
   }
   for(const sign of [-1,1]){
    box(room,"coach.end",[.105,1.70,1.74],[sign*2.135,railY+1.410,0],lacquer);
    const z=sign*.847;
    for(const x of [-1.35,1.35]){
     box(room,"coach.sill",[1.65,.50,.065],[x,railY+.81,z],lacquer);
     box(room,"coach.lintel",[1.65,.16,.065],[x,railY+2.13,z],lacquer);
     box(room,"coach.window",[1.44,.97,.022],[x,railY+1.585,z],glass);
     box(room,"coach.window-apron",[1.48,.054,.079],[x,railY+1.10,z],brass);
     for(const u of [-.72,0,.72])box(room,"coach.mullion",[.058,1.00,.063],[x+u,railY+1.59,z],brass);
    }
    box(room,"coach.door-head",[.90,.14,.063],[0,railY+2.145,z],lacquer);
    const panel=wrap(sign<0?"coach.left-door":"coach.right-door",0,railY+.56,z,room);doors.set(sign,panel);
    box(panel,"coach.door-leaf",[.81,1.44,.047],[0,.72,0],lacquer);
    box(panel,"coach.door-trim",[.54,.07,.021],[0,1.24,-sign*.028],brass);
    const step=body.doors.find(x=>x.side===sign)!;
    wrap("dock."+step.id,...[step.anchorM[0],step.anchorM[1]+railY,step.anchorM[2]] as [number,number,number],room);
   }
   for(const seat of body.seats){
    const [x,y,baseZ]=seat.anchorM,z=wide?Math.sign(baseZ)*.57:baseZ;
    box(room,seat.id+".leg",[.34,.40,.35],[x,railY+.76,z],beams);
    box(room,seat.id+".bench",[.46,.10,.44],[x,railY+y-.15,z],quilt);
    box(room,seat.id+".back",[.08,.47,.44],[x-seat.facing*.20,railY+y+.115,z],wood);
    const h=wrap("seat."+seat.id,x,y+railY,z,room);h.rotation.y=seat.facing===1?0:Math.PI;
   }
   light(room,"coach.cabin-lamp",0,railY+2.19,0,.078,amber);
   for(const z of [-.58,.58])light(room,"coach.tail-lamp",-2.123,railY+1.22,z,.07,red);
  }
  for(const [i,bogie] of body.bogies.entries()){
   const mount=new T.Group();mount.name=body.id+".bogie."+i;root.add(mount);
   box(mount,"axle-frame",[.57,.13,1.12],[0,railY+.335,0],beams);
   for(const [j,x] of bogie.axlesM.entries()){
    const a=wrap(body.id+".axle."+i+"."+j,x,railY+body.wheelRadiusM,0,mount);wheels.push(a);a.userData.radiusM=body.wheelRadiusM;
    for(const z of [-gaugeM/2,gaugeM/2]){
     const w=new T.Mesh(disc,beams);w.name="wheel";w.position.z=z;w.scale.set(body.wheelRadiusM,.105,body.wheelRadiusM);
     w.rotation.x=Math.PI/2;a.add(w);
    }
   }
  }
 }
 const coupling=new T.Mesh(geom,brass);coupling.name="articulated.coupler";root.add(coupling);
 const poses=(sM:number,travelM:number,sample:(sM:number)=>FrameSample,door:1|-1|0=0)=>{
  const ends:T.Vector3[]=[];
  for(const body of cells){
   const f=railFrame(sample(sM+bodyCenter(body))),view=bodyViews.get(body.id)!;
   view.position.copy(f.p);view.quaternion.copy(f.q);
   ends.push(f.p.clone().addScaledVector(f.f,body.id==="loco"?-halfLength(body):halfLength(body)).addScaledVector(f.u,railY+.39));
   for(const [i,b] of body.bogies.entries()){
    const bf=railFrame(sample(sM+bodyCenter(body)+b.centerM)),view=root.getObjectByName(body.id+".bogie."+i)!;
    view.position.copy(bf.p);view.quaternion.copy(bf.q);
   }
  }
  for(const wheel of wheels)wheel.rotation.z=-travelM/Number(wheel.userData.radiusM);
  for(const [side,node] of doors)node.position.x=side===door ? .78 : 0;
  const delta=new T.Vector3().subVectors(ends[1],ends[0]);
  coupling.position.copy(ends[0]).lerp(ends[1],.5);coupling.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),delta.clone().normalize());
  coupling.scale.set(delta.length()+.05,.10,.10);
  root.updateMatrixWorld(true);
 };
 const dispose=()=>{
  root.traverse(o=>{if(o instanceof T.Mesh&&o.name.startsWith("R02.near-hull-only.mesh."))o.geometry.dispose();});
  [geom,disc,ball,roofGeometry,badgeColor,lacquer,beams,wood,brass,quilt,glass,amber,red].forEach(x=>x.dispose());
 };
 return {root,pose:poses,dispose};
}
