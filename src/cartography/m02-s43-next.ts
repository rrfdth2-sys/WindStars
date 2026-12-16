import * as T from "three";
import type R from "@dimforge/rapier3d-compat";
import inner from "../../studio/examples/m02/jade-s43-return-inner-turn.candidate.json";
import raw from "../../studio/examples/m02/jade-s43-return-foothill-next.candidate.json";
import elbow from "../../studio/examples/m02/jade-s43-return-north-elbow.candidate.json";
import farm from "../../studio/examples/m02/jade-s43-return-s43-farm-bypass.candidate.json";
import nextBridge from "../../studio/examples/m02/jade-s43-return-cw-ring-span-rev3.candidate.json";
import bridge from "../../studio/examples/m02/jade-s43-return-cw-ring-span-rev2.candidate.json";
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
 const mode=import.meta.env.VITE_WS_U01_S43_FRONT??"";
 const next=compileFixedRailLane("main",g.edges as unknown as RailEdge[],.16,6,0);
 const innerLane=compileFixedRailLane("main",turn.edges as unknown as RailEdge[],.16,6,0);
 const section=(edges:unknown,parts:readonly (typeof turn.parts[number])[],length:number)=>({
   lane:compileFixedRailLane("main",edges as RailEdge[],.16,6,0),parts,length
 });
 const extra:ReturnType<typeof section>[]=[];
 if(mode){
   const f=farm.geometry,p=f.prefix,e=elbow.geometry,r=(mode==="bridge3"?nextBridge.geometry:bridge.geometry),hasBridge=mode==="bridge"||mode==="bridge3";
   for(const item of [e,f,...(hasBridge?[r]:[])])
     if(item.gaugeM!==1.06||item.links.length||item.sockets.some(s=>s.lockedClosed!==true))throw Error("S43 front requires sealed geometry");
   if(e.sockets[0].peer!==turn.sockets[1].id||p.retainedArcM!==6||
      (hasBridge&&r.sockets[0].peer!==f.sockets[1].id))throw Error("S43 front old socket mismatch");
   const edits=new Map(p.partEdits.map(e=>[e.id,e]));
   if(edits.size!==p.partEdits.length||p.partEdits.some(m=>!e.parts.some(pt=>pt.id===m.id)))throw Error("S43 front unrecognized prefix edit");
   const kept=e.parts.flatMap(part=>{
     const edit=edits.get(part.id);
     if(!edit)return [part];
     if(edit.edit==="omit"&&!edit.part)return [];
     if(edit.edit==="replace"&&edit.part?.id===part.id)return [edit.part];
     throw Error("S43 front invalid prefix edit");
   });
   extra.push(section(p.edges,kept,p.retainedArcM),section(f.edges,f.parts,f.lengthM));
   if(hasBridge)extra.push(section(r.edges,r.parts.map(x=>{if(typeof x.role!=="string"||!x.vertices.every(row=>row.every(v=>typeof v==="number")))throw Error("S43 bridge malformed world mesh");return {...x,role:x.role,vertices:x.vertices.map(row=>row.map(Number))};}),r.lengthM));
 }
 const data=[...cropped.data,...turn.parts.map(adapt),...extra.flatMap(x=>x.parts.map(adapt))];
 if(data.length>(mode==="bridge3"?680:512)||new Set(data.map(p=>p.id)).size!==data.length)
   throw Error("S43 closed native parts exceed the bounded candidate contract");
 const batches=[];
 for(let i=0;i<data.length;i+=400)batches.push(prepareReturnMeshes(data.slice(i,i+400)));

 const fit=(a:Lane,b:Lane)=>{
   const u=railFrame(a.at(a.lengthM)),v=railFrame(b.at(0));
   const gapM=u.p.distanceTo(v.p),tangentDot=u.f.dot(v.f),rollDot=u.u.dot(v.u);
   if(gapM>.001||tangentDot<.99985||rollDot<.99985)throw Error("s43 next receiver fails exact native route geometry");
   return {before:a,after:b,gapM,tangentDot,rollDot};
 };
 const before={...stockWest,lengthM:9};
 const lanes=[before,next,innerLane,...extra.map(x=>x.lane)];
 const fits=lanes.slice(1).map((x,i)=>fit(lanes[i],x));
 for(const [actual,expected] of [[next.lengthM,g.lengthM],[innerLane.lengthM,turn.lengthM],...extra.map(x=>[x.lane.lengthM,x.length])])
   if(Math.abs(actual-expected)>.001)throw Error("S43 native section measured length differs from pinned geography");
 const colliders=new Map<string,R.Collider>();
 for(const batch of batches)for(const [id,collider] of mountReturnMeshes(scene,world,batch,!!mode).colliders)colliders.set(id,collider);
 const heads=(parts:readonly {id:string;role:string}[])=>parts.filter(p=>p.role==="running-head").map(p=>colliders.get(p.id)!);
 const groups=[stockHeads,heads(g.parts),heads(turn.parts),...extra.map(x=>heads(x.parts))];
 const ends=lanes.map((_,i)=>lanes.slice(0,i+1).reduce((s,x)=>s+x.lengthM,0));
 const seams=ends.slice(0,-1),lengthM=ends.at(-1)!;
 const proof=(index:number)=>auditReturnRunningHeads(world,fits[index],{before:groups[index],after:groups[index+1]});
 const combined:Lane={...stockWest,lengthM,berthM:lengthM,at:m=>{
   const q=ends.findIndex(e=>m<=e),i=q<0?ends.length-1:q;
   return lanes[i].at(m-(ends[i-1]??0));
 }};
 return {combined,proof,seams,fit:fits.map(q=>({gapM:q.gapM,dot:q.tangentDot})),steel:groups.slice(1).flat().length,mounted:data.length,
   cuts:cropped.cuts,maxTrimRatio:cropped.maxTrimRatio,owners:new Map([...colliders].map(([n,c])=>[c.handle,n]))};
}
