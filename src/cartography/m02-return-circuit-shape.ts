import type {RailLine} from "./rail-line";
import {railFrame} from "./rail-volume";
type Lane=RailLine["routes"]["main"];
type NativePart={lane:Lane;fromM:number;toM:number;physical:string};
const bad=(m:string):never=>{throw Error("M02 measured circuit: "+m);};
const section=(s:NativePart)=>{
 if(!Number.isFinite(s.fromM)||!Number.isFinite(s.toM)||s.fromM<0||s.toM<0||
   s.fromM>s.lane.lengthM||s.toM>s.lane.lengthM||Math.abs(s.fromM-s.toM)<.25||!s.physical)
    return bad("bad bounded physical course section");
 const orientation=(s.toM>s.fromM?1:-1) as 1|-1,metres=Math.abs(s.toM-s.fromM);
 return {...s,orientation,metres,sample(m:number){
   const q=s.lane.at(s.fromM+Math.max(0,Math.min(m,metres))*orientation);
   return orientation===1?q:{...q,tangent:[-q.tangent[0],-q.tangent[1],-q.tangent[2]] as typeof q.tangent,bankRad:-q.bankRad};
 }};
};
/** An isolated read-only course geometry. The existing loaded lane (itself
 * reading the actual physical deck) retains its lift and control ownership.
 * This never selects a switch, offers traction, emits a public route, or
 * rewrites the cart phase/odometer. Actual boundaries are separate gates. */
export function compileMeasuredReturnCircuit(input:{
 loaded:Lane;footing:Lane;westThroat:Lane;returning:Lane;homeM:number;switchM:number;westNativeM:number;liftDockM:number;
}){
 const {loaded,footing,westThroat,returning,homeM,switchM,westNativeM,liftDockM}=input;
 if(![homeM,switchM,westNativeM,liftDockM].every(Number.isFinite)||
    !(homeM>1.7&&homeM<footing.lengthM&&footing.lengthM<liftDockM&&liftDockM<switchM&&westNativeM>1.7)||
    loaded===returning||returning.lengthM<100)
   return bad("requires real distinct return line, origin before original lift and switch after it");
 const legs=[
  section({lane:loaded,fromM:homeM,toM:switchM,physical:"existing-loaded-outbound"}),
  section({lane:westThroat,fromM:0,toM:westNativeM,physical:"existing-actual-s43-west"}),
  section({lane:returning,fromM:returning.lengthM,toM:0,physical:"surveyed-physical-return"}),
  section({lane:footing,fromM:0,toM:homeM,physical:"existing-stock-west-approach"}),
 ];
 let stations=0;
 const spans=legs.map(q=>{const startM=stations;stations+=q.metres;return {...q,startM,endM:stations};});
 const fits=spans.map((a,i)=>{
   const b=spans[(i+1)%spans.length],end=railFrame(a.sample(a.metres)),start=railFrame(b.sample(0));
   const gapM=end.p.distanceTo(start.p),tangentDot=end.f.dot(start.f),rollDot=end.u.dot(start.u);
   if(gapM>.001||tangentDot<.99985||rollDot<.99985)return bad("open/incompatible measured joint "+a.physical+"→"+b.physical);
   return {before:a.physical,after:b.physical,atM:a.endM,gapM,tangentDot,rollDot};
 });
 const beginning=spans[0].sample(0).position,ending=spans.at(-1)!.sample(spans.at(-1)!.metres).position;
 const metres=spans.at(-1)!.endM,liftStopM=liftDockM-homeM;
 const at=(s:number)=>{
   if(!Number.isFinite(s)||s<0||s>metres)return bad("must request a bounded non-wrapping physical metre");
   const a=spans.find(q=>s<=q.endM)??spans.at(-1)!;
   return a.sample(s-a.startM);
 };
 return {metres,liftStopM,fits,beginning,ending,at,authorization:false as const,observationOnly:true as const};
}
