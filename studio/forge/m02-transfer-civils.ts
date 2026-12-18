import type {RailVec} from "../../src/cartography/rail-line";
import {offset,type GroundProbe} from "./m02-earthwork";
import type {buildTransferSite,TransferSiteRecipe} from "./m02-transfer-site";
type Site=ReturnType<typeof buildTransferSite>;
type Fixture={id:string;kind:"deck"|"pier"|"stringer"|"bumper"|"walk";
  center:RailVec;size:RailVec;forward:RailVec;topY:number;bottomY:number};
type TrackFrame={p:RailVec;t:RailVec;source:string;sM:number};
const max=Math.max,min=Math.min;
const smooth=(q:number)=>{q=max(0,min(1,q));return q*q*(3-2*q)};
function gate(ok:unknown,msg:string):asserts ok{if(!ok)throw Error("M02 transfer civils: "+msg)}
const heading=(t:RailVec):RailVec=>{const n=Math.hypot(t[0],t[2]);return [t[0]/n,0,t[2]/n]};
export function forgeTransferCivils(site:Site,r:TransferSiteRecipe,raw:GroundProbe,protect:(x:number,z:number)=>boolean){
 const frames:TrackFrame[]=[];
 for(const [source,o] of Object.entries(site.lanes)){
   const N=Math.ceil(o.lane.lengthM/.30);
   for(let i=0;i<=N;i++){const sM=i/N*o.lane.lengthM,f=o.lane.at(sM);frames.push({p:f.position,t:f.tangent,source,sM});}
 }
 const old:{s:number;p:RailVec}[]=[];
 for(let s=0;s<=site.old.lengthM;s+=.32)old.push({s,p:site.old.at(s).position});
 const buckets=new Map<string,TrackFrame[]>();
 const cell=4,key=(x:number,z:number)=>Math.floor(x/cell)+":"+Math.floor(z/cell);
 for(const v of frames){
    const k=key(v.p[0],v.p[2]);let group=buckets.get(k);if(!group)buckets.set(k,group=[]);group.push(v);
 }
 const ground=(x:number,z:number)=>{
   const H=raw(x,z),ix=Math.floor(x/cell),iz=Math.floor(z/cell);let Y=H;
   if(protect(x,z))return Y;
   for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)for(const f of buckets.get((ix+u)+":"+(iz+v))??[]){
      let d=Math.hypot(x-f.p[0],z-f.p[2]);if(d>=3.0)continue;
      const overlap=f.source==="lead"&&f.sM<5.5;
      if(!overlap&&old.some(o=>Math.hypot(x-o.p[0],z-o.p[2])<1.48))continue;
      const cut=H-(f.p[1]-.31);if(cut>0)Y=min(Y,H-cut*(1-smooth((d-1.55)/1.45)));
   }
   return Y;
 };
 const bounds={a:Math.floor(min(...frames.map(f=>f.p[0]))-4),b:Math.ceil(max(...frames.map(f=>f.p[0]))+4),
  c:Math.floor(min(...frames.map(f=>f.p[2]))-4),d:Math.ceil(max(...frames.map(f=>f.p[2]))+4)};
 const nodes:RailVec[]=[],faces:number[]=[],dx=Math.ceil((bounds.b-bounds.a)*2),dz=Math.ceil((bounds.d-bounds.c)*2);
 const changes={count:0,maxDepthM:0,oldStockSourcesUnchanged:0};
 for(let i=0;i<=dx;i++)for(let j=0;j<=dz;j++){
   const x=bounds.a+i*.5,z=bounds.c+j*.5,Y=ground(x,z),h=raw(x,z);
   nodes.push([x,Y,z]);
   if(h-Y>1e-5){
     gate(!protect(x,z)&&h-Y<=site.wallTarget.maxCutM,"protected or deep grading");
     changes.count++;changes.maxDepthM=max(changes.maxDepthM,h-Y);
   }
   if(i<dx&&j<dz){const k=i*(dz+1)+j;faces.push(k,k+1,k+dz+1,k+1,k+dz+2,k+dz+1);}
 }
 for(const o of old)if(Math.abs(o.s-r.takeoffM)>6.2){
   gate(Math.abs(ground(o.p[0],o.p[2])-raw(o.p[0],o.p[2]))<1e-9,"changed old receiver outside point window");
   changes.oldStockSourcesUnchanged++;
 }
 const solids:Fixture[]=[],pilePlans:{on:string;center:RailVec;foundation:RailVec[];seatY:number}[]=[];
 const add=(id:string,kind:Fixture["kind"],X:RailVec,F:RailVec,len:number,width:number,lo:number,hi:number)=>{
   gate(hi>lo&&[...X,...F,len,width,lo,hi].every(Number.isFinite)&&len>0&&width>0,"invalid box "+id);
   const center:RailVec=[X[0],(hi+lo)/2,X[2]],size:RailVec=[len,hi-lo,width];
   solids.push({id,kind,center,size,forward:heading(F),topY:hi,bottomY:lo});
 };
 function pile(on:string,X:RailVec,F:RailVec,seat:number,width=.48){
   const g:RailVec[]=[];
   for(const a of [-1,0,1])for(const b of [-1,0,1]){
      const p=offset(X,F,a*width/2,b*width/2);
      gate(!protect(p[0],p[2]),"foundation below protected asset");
      g.push([p[0],ground(p[0],p[2]),p[2]]);
   }
   const bottom=min(...g.map(p=>p[1]))-.35;
   gate(seat-bottom<=site.wallTarget.maxSupportRiseM&&seat-bottom>.13,"unsupported column "+on);
   add(on+".foot."+(pilePlans.length+1),"pier",X,F,width,width,bottom,seat);
   pilePlans.push({on,center:X,foundation:g,seatY:seat});
 }
 for(const [tag,P] of Object.entries(site.lanes)){
   const len=P.lane.lengthM,N=Math.ceil((len-.24)/1.78),pitch=(len-.24)/N;
   for(let i=0;i<N;i++){
     const f=P.lane.at(.12+pitch*(i+.5)),y=f.position[1],Y=ground(f.position[0],f.position[2]);
     gate(Y<=y-.14,"unexcavated grade "+tag);
     // Paired sill courses seat the same rail geometry above native terrain.
     for(const side of [-.65,.65]){
       const X=offset(f.position,f.tangent,0,side),id=P.run.id+".sill."+i+"."+(side<0?"l":"r");
       // Slightly overlapping continuous wood stringers. Keep timber below the loaded swept envelope.
       add(id,"stringer",X,f.tangent,pitch+.038,.34,y-.27,y-.084);
       pile(id,X,f.tangent,y-.27, y-Y>2.6?.66:.48);
     }
   }
 }
 const d=site.deck,id=site.map.id,F=d.rail.tangent;
 add(id+".board","deck",d.center,F,d.lengthM,d.widthM,d.undersideY,d.deckY);
 for(const along of [-4,-1.35,1.35,4])for(const cross of [-.94,.94]){
   const X=offset(d.center,F,along,cross);
   pile(id+".board",X,F,d.undersideY,.64);
 }
 // A short real exit ramp descends on the outside, never across either rail.
 const u=heading(F),out:RailVec=[-u[2]*d.side,0,u[0]*d.side];
 const nose=offset(d.center,F,2.8,d.side*d.widthM*.5);
 let prev=d.deckY,approach:{end:RailVec;stepRiseM:number}|undefined;
 for(let k=0;k<7;k++){
   const P:RailVec=[nose[0]+out[0]*(k+.5)*.33,d.deckY,nose[2]+out[2]*(k+.5)*.33];
   const target=ground(P[0]+out[0]*.74,P[2]+out[2]*.74),Y=max(target+.03,d.deckY-(k+1)*.125);
   gate(Y-prev<.05&&prev-Y<=.15,"unsafe deck exit");
   const bottom=min(ground(P[0],P[2])-.14,Y-.18);
   add(id+".exit."+k,"walk",P,out,.365,1.45,bottom,Y);
   approach={end:[P[0],Y,P[2]],stepRiseM:prev-Y};prev=Y;
 }
 for(const from of ["surface","store","mineStore"] as const){
   const P=site.lanes[from],f=P.lane.at(P.lane.lengthM-.26),y=f.position[1];
   for(const m of [-.61,.61]){
      const x=offset(f.position,f.tangent,0,m);
      add(P.run.id+".bumper-post."+(m<0?"l":"r"),"bumper",x,f.tangent,.25,.20,y-.28,y+.58);
   }
   add(P.run.id+".buffer","bumper",f.position,f.tangent,.25,1.49,y+.39,y+.63);
 }
 return {fixtureSchema:"windstars.forge.transfer-civil.v1" as const,bounds,nodes,faces,solids,pilePlans,changes,ground,approach:approach!};
}
