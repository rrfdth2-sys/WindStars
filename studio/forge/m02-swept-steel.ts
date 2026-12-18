import {railFrame,railSteels} from "../../src/cartography/rail-volume";
import type {RailLine} from "../../src/cartography/rail-line";
type Lane=RailLine["routes"]["main"];
// An indexed, frame-sampled physical rail, not overlapping rotated boxes.
// Longitudinal faces share the very same ring, including the two top corners.
export function sweepRailSteel(lane:Lane,start:number,end:number,gauge:number){
 if(![start,end,gauge].every(Number.isFinite)||start<0||end<=start||end>lane.lengthM||gauge<.95||gauge>1.50||end-start>100)
  throw Error("unsupported surveyed rail sweep window");
 const knots=[start,...lane.edges.map(e=>e.s0).filter(s=>s>start&&s<end),end];
 const distances:number[]=[start];
 for(let j=1;j<knots.length;j++){
   const length=knots[j]-knots[j-1],n=Math.ceil(length/.085);
   for(let i=1;i<=n;i++)distances.push(i===n?knots[j]:knots[j-1]+length*i/n);
 }
 const nodes=distances.map(s=>railFrame(lane.at(s)));
 return railSteels.flatMap((part,profile)=>[-1,1].map(side=>{
   const vertices:number[]=[],indices:number[]=[];
   for(const f of nodes)for(const [w,h] of [[-1,1],[1,1],[1,-1],[-1,-1]]){
     vertices.push(...f.p.clone().addScaledVector(f.right,gauge*side*.5+part.width*w*.5)
       .addScaledVector(f.u,part.y+part.height*h*.5).toArray());
   }
   for(let i=1;i<nodes.length;i++)for(let k=0;k<4;k++){
     const a=(i-1)*4+k,b=(i-1)*4+(k+1)%4,c=i*4+k,d=i*4+(k+1)%4;
     indices.push(a,b,c,b,d,c);
   }
   const n=(nodes.length-1)*4;
   indices.push(0,2,1,0,3,2,n,n+1,n+2,n,n+2,n+3);
   return {vertices,indices,color:part.color,head:profile===railSteels.length-1,side};
 }));
}
