import * as T from "three";
import type R from "@dimforge/rapier3d-compat";
import inner from "../../studio/examples/m02/jade-s43-return-inner-turn.candidate.json";
import raw from "../../studio/examples/m02/jade-s43-return-foothill-next.candidate.json";
import legacy from "../../studio/examples/m02/creekwind-south.earthwork.json";
import {compileFixedRailLane,type RailEdge,type RailLine} from "./rail-line";
import {railFrame} from "./rail-volume";
import {prepareReturnMeshes,mountReturnMeshes} from "./m02-return-shared-mesh";
import {auditReturnRunningHeads} from "./m02-return-seam";
type Lane=RailLine["routes"]["main"];
type Vec=number[];
const g=raw.geometry;
const cross=(a:number[],b:number[])=>a[0]*b[1]-a[1]*b[0];
const xz=(a:Vec)=>[a[0],a[2]];
const minus=(a:number[],b:number[])=>a.map((x,i)=>x-b[i]);
const lerp=(a:Vec,b:Vec,t:number)=>a.map((x,i)=>x+t*(b[i]-x));

export function cropS43NextDecks(){
 const old=legacy.strips.find(x=>x.id==="m02.east-meadow.creekwind-sw.formation");
 if(!old)throw Error("s43 next requires original measured formation edge");
 const edge=old.rows.map(r=>xz(r.right));
 const join=(left:Vec,right:Vec)=>{
   const a=xz(left),v=minus(xz(right),a),intersections:number[]=[];
   for(let i=1;i<edge.length;i++){
     const w=minus(edge[i],edge[i-1]),d=minus(edge[i-1],a),p=cross(v,w);
     if(Math.abs(p)<1e-9)continue;
     const t=cross(d,w)/p,u=cross(d,v)/p;
     if(t>=0&&t<=1&&u>=0&&u<=1)intersections.push(t);
   }
   return intersections.length?Math.max(...intersections):0;
 };
 let cuts=0,maxTrimRatio=0;
 const data=g.parts.map(s=>{
   let v=s.vertices;
   if(s.role==="rail-deck"){
     const n=+(s.id.split(".").at(-1)??NaN);
     const t0=join(v[0],v[1]),t1=join(v[4],v[5]);
     if((t0||t1)&&n>5)throw Error("native shared formation needs trim beyond authorized prefix");
     if(t0||t1){
       cuts++;maxTrimRatio=Math.max(maxTrimRatio,t0,t1);
       if(maxTrimRatio>.46)throw Error("s43 deck crop removes primary founded span");
       v=v.map(q=>q.slice());
       for(const [l,r,t] of [[0,1,t0],[3,2,t0],[4,5,t1],[7,6,t1]])v[l]=lerp(v[l],v[r],t);
     }
   }
   return {id:s.id,positions:v.flat(),indices:s.indices,color:s.role==="running-head"?0x82939c:s.role==="rail-deck"?0x726451:0x685a4a};
 });
 if(!cuts)throw Error("s43 expected duplicated formation at guarded mouth");
 return {data,cuts,maxTrimRatio};
}

export function mountS43Next(world:R.World,scene:T.Scene,stockWest:Lane,stockHeads:readonly R.Collider[]){
 if(g.gaugeM!==1.06||g.sockets.some(s=>s.lockedClosed!==true)||
   g.sockets[0].originalSteelAtS!==9||g.maxGrade>.16||g.minRadiusM<6)
   throw Error("s43 next requires pinned closed geographic receiver");
 const cropped=cropS43NextDecks(),turn=inner.geometry;
 if(turn.gaugeM!==1.06||turn.links.length||turn.sockets.some(s=>s.lockedClosed!==true)||
   turn.sockets[0].peer!==g.sockets[1].id||turn.measurement.radiusMin<6)
   throw Error("s43 internal curve requires the pinned sealed terrain batch");
 const adapt=(p:typeof turn.parts[number])=>({id:p.id,positions:p.vertices.flat(),indices:p.indices,
   color:p.role==="running-head"?0x82939c:p.role==="rail-deck"?0x726451:0x685a4a});
 const parts=prepareReturnMeshes([...cropped.data,...turn.parts.map(adapt)]);
 const next=compileFixedRailLane("main",g.edges as unknown as RailEdge[],.16,6,0);
 const innerLane=compileFixedRailLane("main",turn.edges as unknown as RailEdge[],.16,6,0);
 const fit=(a:Lane,b:Lane)=>{
   const u=railFrame(a.at(a.lengthM)),v=railFrame(b.at(0));
   const gapM=u.p.distanceTo(v.p),tangentDot=u.f.dot(v.f),rollDot=u.u.dot(v.u);
   if(gapM>.001||tangentDot<.99985||rollDot<.99985)throw Error("s43 next receiver fails exact native route geometry");
   return {before:a,after:b,gapM,tangentDot,rollDot};
 };
 const before={...stockWest,lengthM:9},fits=[fit(before,next),fit(next,innerLane)];
 if(Math.abs(next.lengthM-g.lengthM)>.001||Math.abs(innerLane.lengthM-turn.lengthM)>.001)
   throw Error("s43 surveyed physical arc length has drifted");
 const native=mountReturnMeshes(scene,world,parts);
 const heads=(parts:readonly {id:string;role:string}[])=>parts.filter(p=>p.role==="running-head").map(p=>native.colliders.get(p.id)!);
 const nextHeads=heads(g.parts),innerHeads=heads(turn.parts),groups=[stockHeads,nextHeads,innerHeads];
 const seams=[9,9+next.lengthM];
 const proof=(index:number)=>auditReturnRunningHeads(world,fits[index],{before:groups[index],after:groups[index+1]});
 const combined:Lane={...stockWest,lengthM:seams[1]+innerLane.lengthM,berthM:seams[1]+innerLane.lengthM,
   at:m=>m<=9?stockWest.at(m):m<=seams[1]?next.at(m-9):innerLane.at(m-seams[1])};
 return {combined,proof,seams,fit:fits.map(q=>({gapM:q.gapM,dot:q.tangentDot})),steel:nextHeads.length+innerHeads.length,mounted:parts.length,
   cuts:cropped.cuts,maxTrimRatio:cropped.maxTrimRatio};
}
