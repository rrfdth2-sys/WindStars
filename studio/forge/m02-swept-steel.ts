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

// Build separately bounded meshes at exact compiled joints. Each window shares
// the same final/initial ring with its neighbour. This does not grant traffic
// authority or make the chunks safe to unload while a vehicle occupies them.
export function sweepRailSteelWindows(lane:Lane,firstEdge:number,edgesPerWindow:number,gauge:number){
 if(!Number.isSafeInteger(firstEdge)||firstEdge<0||firstEdge>=lane.edges.length||
    !Number.isSafeInteger(edgesPerWindow)||edgesPerWindow<1||edgesPerWindow>lane.edges.length-firstEdge)
   throw Error("unsupported compiled rail window partition");
 const windows=[];
 for(let j=firstEdge;j<lane.edges.length;j+=edgesPerWindow){
   const start=lane.edges[j].s0,end=lane.edges[j+edgesPerWindow]?.s0??lane.lengthM;
   windows.push({start,end,meshes:sweepRailSteel(lane,start,end,gauge)});
 }
 return windows;
}
