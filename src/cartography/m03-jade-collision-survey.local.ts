import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import {Physics} from "../physics";
import {cellAt} from "./cells";
import {waters} from "./water/map";

export function jadeCollisionSurvey(canvas:HTMLCanvasElement,phys:Physics,player:()=>T.Vector3,swimming:()=>boolean) {
 const world=phys.world,q={x:0,y:0,z:0,w:1}, down={x:0,y:-1,z:0};
 const filter=(c:R.Collider)=>c.isEnabled()&&!c.isSensor()&&c.handle!==phys.capsule.handle;
 function ground(x:number,y:number,z:number){
   const a={x,y:y+.65,z}, hit=world.castRayAndGetNormal(new R.Ray(a,down),1.30,true,undefined,undefined,undefined,undefined,filter);
   return hit?{y:a.y-hit.timeOfImpact,ny:hit.normal.y,handle:hit.collider.handle,shape:hit.collider.shapeType()}:null;
 }
 const V=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
 function inspect(x:number,y:number,z:number){
   const g=ground(x,y,z),cell=cellAt(x,z);if(!g)return {x,y,z,g:null,cell:cell?.id};
   const at=V(x,g.y+.97,z);
   const blocked=world.intersectionWithShape(at,q,phys.capsule.shape,undefined,undefined,undefined,undefined,filter);
   const ceiling=world.castRay(new R.Ray(at,{x:0,y:1,z:0}),5.5,true,undefined,undefined,undefined,undefined,filter);
   const wet=[.03,.16,.6].some(h=>!!waters.sample({x,y:g.y+h,z},10.35,.04));
   return {x,y,z,g,wet,blocked:blocked?{handle:blocked.handle,shape:blocked.shapeType()}:null,
    ceilingM:ceiling?ceiling.timeOfImpact+.97:null,cell:cell?.id,open:cell?.open,layer:cell?.layer};
 }
 canvas.addEventListener("m03-jade-probe",()=>{
   const actor=player(), result=[];
   for(let i=0;i<=90;i++){
     const z=195-i*.25,x=174,y=Math.min(8,8+(z-192)*.4);
     if(Math.floor(z/8)!==Math.floor((z+.25)/8)||i===0){phys.stream(V(x,y,z));world.updateSceneQueries();}
     result.push(inspect(x,y,z));
   }
   const sweeps=[];
   for(let i=1;i<result.length;i++){
    const a=result[i-1],b=result[i];if(!a.g||!b.g){sweeps.push(null);continue;}
    phys.stream(V(a.x,a.g.y,a.z));world.updateSceneQueries();
    const p=V(a.x,a.g.y+.97,a.z),d=V(b.x,b.g.y+.97,b.z);
    const hits=[[p,d],[d,p]].map(([u,v])=>{
      const w=v.clone().sub(u);
      const h=world.castShape(u,q,w,phys.capsule.shape,0,1,true,undefined,undefined,undefined,undefined,filter);
      return h?{toi:h.time_of_impact,handle:h.collider.handle,shape:h.collider.shapeType()}:null;
    });
    sweeps.push(hits);
   }
   phys.stream(actor);world.updateSceneQueries();
   canvas.dataset.m03JadeProbe=JSON.stringify({samples:result,sweeps});
 });
 canvas.addEventListener("m03-jade-step",()=>{
   const p=player();
   canvas.dataset.m03JadeStep=JSON.stringify({actor:p.toArray(),grounded:phys.grounded,physical:phys.capsule.isEnabled(),swimming:swimming(),
      contact:inspect(p.x,p.y,p.z)});
 });
}
