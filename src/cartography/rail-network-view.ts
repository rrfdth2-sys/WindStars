import * as T from "three";
import type {ridgeNetwork} from "./rail-network-recipe";
import {mountRailRotor,terminalStationSign} from "./rail-terminal-view";
import {mountRailLift} from "./rail-lift-view";
import type {createRailNetworkCart} from "./rail-network";
const V=T.Vector3,Q=T.Quaternion,UP=new V(0,1,0),box=new T.BoxGeometry(1,1,1);
type Layout=typeof ridgeNetwork;
type State=ReturnType<ReturnType<typeof createRailNetworkCart>["state"]>;
type Collider={setTranslation(p:{x:number;y:number;z:number}):void};
export function mountNetworkDevices(data:Layout,root:T.Group,addDisc:(p:T.Vector3,r:number,h:number)=>void,
  addCollider:(p:T.Vector3,size:[number,number,number],yaw:number,hard?:boolean)=>Collider){
 const {hub,lift}=data,nodes=mountRailRotor(root,{center:hub.center,radiusM:hub.radiusM,gaugeM:data.representative.gaugeM},addDisc);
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
   terminalStationSign(root,p.label,point.clone().addScaledVector(cross,2.95).addScaledVector(UP,-.39),
      new Q().setFromAxisAngle(UP,yaw+Math.PI/2));
   return {p,point,stopBar,collider,lit,prev:Infinity};
 });
 for(const id of ["home","arrival","ridge","junction"] as const){
   const lane=id==="home"?"outbound":id==="arrival"?"return":id==="ridge"?"ridge":"fanout";
   const a=data.paths[lane].at(data.stops[id]);
   const f=new V(...a.tangent).setY(0).normalize(),side=f.clone().cross(UP),q=new Q().setFromAxisAngle(UP,-Math.atan2(f.z,f.x)+Math.PI/2);
   const name=id==="junction"?"岔口驿站":id==="home"?data.names.start:data.names[id==="arrival"?"return":"ridge"];
   terminalStationSign(root,name,new V(...a.position).addScaledVector(side,2.97).addScaledVector(UP,.48),q);
 }
 function draw(state:State){
   const yaw=nodes.draw(state.hub.yaw);
   for(const r of docks){
     const live=state.hub.locked&&state.hub.aligned===r.p.id&&hub.gap(yaw,r.p.id)<.025;
     const y=r.point.y+(live?2.84:1.16);
     r.lit.material.color.setHex(live?0x83e4ac:0xefaa56);
     if(r.prev!==y){r.prev=y;r.stopBar.position.y=y;r.collider.setTranslation(r.stopBar.position);}
   }
   const rise=raised.draw(state.lift);
   return {yaw,gapM:hub.gap(yaw,state.hub.target),ports:docks.filter(r=>r.prev>r.point.y+2).map(r=>r.p.id),liftY:rise.platformY};
 }
 return {draw};
}
