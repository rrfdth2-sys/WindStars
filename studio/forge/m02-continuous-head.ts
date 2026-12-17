/** Opt-in Forge-generated continuous head for an explicitly owned edge.
 * Real gauge/profile and topology in one indexed render/native mesh stream;
 * there are no intermediate end-faces, fallback rays or parallel colliders. */
import {railFrame,railSteels} from "../../src/cartography/rail-volume";
import type {RailLine} from "../../src/cartography/rail-line";
import type {ReturnMesh} from "../../src/cartography/m02-return-shared-mesh";
type Edge=RailLine["routes"]["main"]["edges"][number];
export function continuousHeadAtEdge(edge:Edge,gaugeM:number,id:string):ReturnMesh[]{
 if(!edge||gaugeM!==1.06||!id.endsWith(edge.id.split(".").at(-1)!)||!/^m02\.[a-z0-9.-]{5,88}$/.test(id)||
    edge.lengthM<1||edge.lengthM>5||edge.grade>.16||(edge.radius??Infinity)<6)
   throw Error("Only a bounded, already-valid Forge edge can own an exact continuous railhead");
 const head=railSteels.at(-1)!,count=Math.ceil(edge.lengthM/.034),rows=Array.from({length:count+1},(_,i)=>railFrame(edge.at(edge.lengthM*i/count)));
 return [-1,1].map((side,n)=>{
   const positions:number[]=[],indices:number[]=[];
   for(const f of rows){
      const b=f.p.clone().addScaledVector(f.right,side*gaugeM/2).addScaledVector(f.u,head.y);
      for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]])positions.push(...b.clone()
         .addScaledVector(f.right,head.width*x/2).addScaledVector(f.u,head.height*y/2).toArray());
   }
   for(let i=0;i<count;i++)for(let j=0;j<4;j++){
      const a=i*4,b=a+4,k=(j+1)%4;indices.push(a+j,b+j,a+k,a+k,b+j,b+k);
   }
   const z=count*4;
   indices.push(0,2,1,0,3,2,z,z+1,z+2,z,z+2,z+3);
   return {id:id+(n?".right":".left"),positions,indices,color:head.color};
 });
}
