import * as T from "three";
import type {ridgeNetwork} from "./rail-network-recipe";
import {mountRailRotor,terminalStationSign} from "./rail-terminal-view";
import {mountJunctionIndication,mountRailWaymark} from "./rail-signal";
import {mountRailLift} from "./rail-lift-view";
import type {createRailNetworkCart} from "./rail-network";
const V=T.Vector3,Q=T.Quaternion,UP=new V(0,1,0),box=new T.BoxGeometry(1,1,1);
type Layout=typeof ridgeNetwork;
type State=ReturnType<ReturnType<typeof createRailNetworkCart>["state"]>;
type Collider={setTranslation(p:{x:number;y:number;z:number}):void};
export function mountNetworkDevices(data:Layout,root:T.Group,addDisc:(p:T.Vector3,r:number,h:number)=>void,
  addCollider:(p:T.Vector3,size:[number,number,number],yaw:number,hard?:boolean)=>Collider){
 const {hub,lift}=data,nodes=mountRailRotor(root,{center:hub.center,radiusM:hub.radiusM,gaugeM:data.representative.gaugeM},addDisc);
 const physical=(p:T.Vector3,size:[number,number,number],yaw:number)=>{addCollider(p,size,yaw);};
 const base=data.hub.center[1]-.39;
 const forkLine={...data.representative,routes:{main:data.paths.toLift,siding:data.paths.bypass},
   homeM:1.4,switchM:data.paths.toLift.edges.find(e=>e.id==="east.choice.throat")!.s1};
 const forkSign=mountJunctionIndication(forkLine,root,physical,{title:"岔口驿站",reverse:"回中央转盘",
   names:{main:"升降台 · 高环",siding:"低环 · 缓坡"}});
 const raised=mountRailLift(root,lift,(p,size,yaw,kind)=>addCollider(p,size,yaw,kind==="gate"&&size[2]>1.4));
 const docks=hub.ports.map(p=>{
   const yaw=-p.outwardDeg*Math.PI/180,point=new V(...p.position);
   const cross=new V(Math.cos(-yaw),0,Math.sin(-yaw)).cross(UP);
   const stopBar=new T.Mesh(box,new T.MeshLambertMaterial({color:0xf3a946}));
   const size:[number,number,number]=[.13,.105,2.25];
   stopBar.scale.set(...size);stopBar.rotation.y=yaw;stopBar.position.copy(point).addScaledVector(UP,1.16);
   const collider=addCollider(stopBar.position.clone(),size,yaw,true);
   const lit=new T.Mesh(new T.SphereGeometry(.09,9,6),new T.MeshBasicMaterial({color:0xd49c48}));
   lit.position.copy(point).addScaledVector(cross,1.44);lit.position.y+=1.24;
   const post=new T.Mesh(box,new T.MeshLambertMaterial({color:0x4e6765}));
   post.scale.set(.19,1.62,.24);post.position.copy(lit.position).addScaledVector(UP,-.62);root.add(stopBar,post,lit);
   const direction=new V(...p.position).sub(new V(...hub.center)).setY(0).normalize().multiplyScalar(p.role==="in"?-1:1);
   const right=direction.clone().cross(UP);
   const site=point.clone().addScaledVector(right,3.56).addScaledVector(direction,p.role==="in"?-1.22:.9);
   const sign=mountRailWaymark(root,site,direction,p.role==="in"?"中央转盘 · "+p.label:p.label,base,physical);
   return {p,point,stopBar,collider,lit,sign,prev:Infinity};
 });
 for(const id of ["home","arrival","ridge","junction"] as const){
   const lane=id==="home"?"outbound":id==="arrival"?"return":id==="ridge"?"ridge":"fanout";
   const a=data.paths[lane].at(data.stops[id]);
   const f=new V(...a.tangent).setY(0).normalize(),side=f.clone().cross(UP),q=new Q().setFromAxisAngle(UP,-Math.atan2(f.z,f.x)+Math.PI/2);
   const name=id==="junction"?"岔口驿站":id==="home"?data.names.start:data.names[id==="arrival"?"return":"ridge"];
   terminalStationSign(root,name,new V(...a.position).addScaledVector(side,2.97).addScaledVector(UP,.48),q);
 }
 const liftForward=new V(...lift.forward),liftRight=liftForward.clone().cross(UP);
 const liftSigns=[lift.lowPort,lift.highPort].map((port,i)=>mountRailWaymark(root,
   new V(...port.position).addScaledVector(liftRight,3.38).addScaledVector(liftForward,i?1.34:-.76),
   liftForward,i?"上层 · 观景高台":"升降台 · 上高环",base,physical));
 let measurement=-1;
 let assembly={join:0,jaw:0,gap:0};
 function draw(state:State){
   const fork=forkSign.draw({occupied:state.forkOccupied,denied:false,reading:state.fork});
   const signs:Record<string,{title:string;status:string;arrow:string}>={};
   const yaw=nodes.draw(state.hub.yaw);
   for(const r of docks){
     const busyIn=r.p.role==="in"&&(state.phase==="rotaryReady"||state.hub.held);
     const live=state.hub.gateOpen&&!busyIn&&state.hub.aligned===r.p.id&&hub.gap(yaw,r.p.id,state.hub.noseOut)<.025;
     const y=r.point.y+(live?2.84:1.16);
     const mode=state.hub.phase!=="locked"?"busy":state.hub.held&&r.p.id===state.hub.aligned&&r.p.role==="in"?"inbound":
       live?"open":busyIn||state.hub.held?"occupied":"wait";
     signs[r.p.id]=r.sign.draw(mode);
     r.lit.material.color.setHex(mode==="open"?0x83e4ac:0xefaa56);
     if(r.prev!==y){r.prev=y;r.stopBar.position.y=y;r.collider.setTranslation(r.stopBar.position);}
   }
   const rise=raised.draw(state.lift);
   const band=Math.round(state.lift.heightM*20);
   if(band!==measurement){
     measurement=band;const reading=raised.assembly();
     assembly={join:Math.min(...reading.contacts.map(x=>x.overlapM)),jaw:Math.min(...reading.sliding),
       gap:Math.max(...reading.ropes.flatMap(r=>[r.cabinEyeGapM,r.cabinTangentGapM,r.counterTangentGapM,r.counterEyeGapM]))};
   }
   signs["lift-low"]=liftSigns[0].draw(state.lift.boardOpen?"open":state.lift.attached?"occupied":"wait");
   signs["lift-high"]=liftSigns[1].draw(state.lift.releaseOpen?"open":state.lift.attached?"busy":"wait");
   return {yaw,fork,signs,assembly,gapM:hub.gap(yaw,state.hub.target,state.hub.noseOut),ports:docks.filter(r=>r.prev>r.point.y+2).map(r=>r.p.id),liftY:rise.platformY};
 }
 return {draw};
}
