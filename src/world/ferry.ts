import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import type {Physics} from "../physics";
import {group,mesh,V,cyl,glow} from "../art";
import {height} from "../land";
import {terrace} from "./terrace";

const stone=0xbfcada, gold=0xf4be71, jade=0x268c92;
const block=new T.BoxGeometry();
export const ridgeY=height(130,-142)+.05;
const lower=new V(139.3,100,-208),upper=new V(159.7,112,-208);

export function skyPass(scene:T.Scene,phys:Physics,hall:T.Group){
 const deck=group(scene,0,ridgeY,-140);
 // Connect the flat summit to a second overlook below the high isles.
 phys.box(143,ridgeY-.18,-140,15,.36,3.6);
 for(let i=0;i<25;i++){
   mesh(deck,block,i%2?0x98624d:0xbb7954,135.8+i*.6,-.12,0).scale.set(.58,.24,3.6);
 }
 for(const s of [-1,1]){
   phys.box(143,ridgeY+.45,-140+s*1.7,14,.9,.14);
   for(let j=0;j<7;j++){
    const x=136+2.3*j;
    cyl(deck,jade,x,.51,s*1.7,.09,.14,1.02);
    cyl(deck,gold,x,1.09,s*1.7,.01,.16,.22);
    if(j<6)for(const h of [.48,.92]){
      const curve=new T.CatmullRomCurve3([new V(x,h,s*1.7),new V(x+1.15,h-.18,s*1.7),new V(x+2.3,h,s*1.7)]);
      mesh(deck,new T.TubeGeometry(curve,10,.043,6),gold);
    }
   }
 }
 cyl(deck,stone,154,-.48,0,5.5,4.8,.96,48);
 phys.disc(154,ridgeY-.48,-140,5.5,.48);
 cyl(deck,0x62758c,154,-7,0,4.8,1,12.1);
 terrace(scene,phys,hall,{kind:"sky-terrace",x:171,y:112,z:-208,r:9,hall:true},"windstars.base.zenith");
 for(const [x,y,z,r] of [[154,ridgeY,-140,4.8],[171,112,-208,7.8]]){
   const root=group(scene,x,y,z);
   for(const rad of [r-.42,r-.63,1.92])mesh(root,new T.TorusGeometry(rad,.042,6,80),gold,0,.04,0).rotation.x=Math.PI/2;
   for(const i of [-3,-2,-1,0,1,2,3]){
     const a=i*.72,dx=r*Math.cos(a),dz=r*Math.sin(a),h=2.4+3.6*Math.cos(i*2.3)**2;
     cyl(root,stone,dx,h/2,dz,.28,.43,h,10);
     phys.disc(x+dx,y+h/2,z+dz,.4,h/2);
     for(const t of [.2,h-.22,h])cyl(root,gold,dx,t,dz,.48,.47,.12);
     if(i%2===0){
       mesh(root,new T.OctahedronGeometry(.36),jade,dx,h+.78,dz).scale.y=1.65;
       glow(root,dx,h+.78,dz,2.2,0x6cffff);
     }
   }
 }
 // Raised lips bridge the curved banks and keep the capsule clear of the deck edge.
 for(const [x,y] of [[135.4,100],[163.6,112]]){
   phys.box(x,y-.018,-208,3.2,.2,3.6);
   for(let j=-3;j<=3;j++)mesh(scene,block,j%2?0x8f5743:0xba8056,x+.455*j,y-.018,-208).scale.set(.45,.2,3.6);
 }
 const ship=group(scene,...lower.toArray());
 ship.userData.dynamic=true;
 mesh(ship,block,jade,0,-.21,0).scale.set(5,.42,4);
 for(let i=-5;i<=5;i++)mesh(ship,block,i%2?stone:0xf2dfc3,i*.44,-.032,0).scale.set(.43,.07,3.84);
 for(const s of [-1,1]){
   mesh(ship,block,gold,0,-.15,s*1.99).scale.set(5,.2,.08);
   for(const x of [-2.24,2.24]){
    cyl(ship,jade,x,-.46,s*1.7,.26,.02,1.24,6);
    mesh(ship,new T.OctahedronGeometry(.21),gold,x,.42,s*1.7);
    glow(ship,x,.42,s*1.7,1.7,0x76ffff);
   }
 }
 for(const r of [1.3,1.5])mesh(ship,new T.TorusGeometry(r,.044,6,64),gold,0,.04,0).rotation.x=Math.PI/2;
 const body=phys.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(lower.x,lower.y,lower.z));
 const collider=phys.world.createCollider(R.ColliderDesc.cuboid(2.5,.21,2).setTranslation(0,-.21,0),body);
 const old=lower.clone(),pos=lower.clone(),delta=new V();
 let frame=0,goal=0;
 const duration=360;
 function aboard(p:T.Vector3){
   return Math.abs(p.x-pos.x)<2.5&&Math.abs(p.z-pos.z)<2&&Math.abs(p.y-pos.y)<.075;
 }
 const ferry={
   aboard,collider,
   floor:()=>pos.y,
   advance(p:T.Vector3,canRide:boolean){
     const carry=canRide&&aboard(p);
     old.copy(pos);
     frame+=Math.sign(goal-frame);
     const u=frame/duration;
     pos.lerpVectors(lower,upper,u*u*(3-2*u));
     body.setNextKinematicTranslation(pos);
     return carry?delta.subVectors(pos,old):null;
   },
   draw(alpha:number){ship.position.lerpVectors(old,pos,alpha)},
   // The moving deck isn't a persistent spawn surface. Save the nearer safe berth.
   berth(){return frame<duration/2?new V(130,100,-208):new V(167,112,-208)},
   interact(p:T.Vector3){
      if(goal!==frame)return;
      const on=aboard(p)&&Math.abs(p.x-pos.x)<2.05;
      const call=goal===0?p.distanceTo(new V(163,112,-208))<3:p.distanceTo(new V(136,100,-208))<3;
      if(on||call)return {prompt:call?"召回云舟":goal===0?"乘云舟去天衡台":"乘云舟回云栈",action:()=>{goal=duration-goal}};
   }
 };
 phys.ferry=ferry;
 return ferry;
}
