import {compileFixedRailLane,type RailEdge,type RailVec} from "../../src/cartography/rail-line";
import {railHeadTopM} from "../../src/cartography/rail-volume";
import type {RailRegionSpec} from "../../src/cartography/rail-region";
import {checkTransferContract,type TransferContract,type ExchangeRole,type BerthPose} from "../../src/cartography/m02-transfer-dispatch";
import {offset} from "./m02-earthwork";

type Segment={radiusM:number;angleDeg:number;straightM:number};
type Vehicle={id:string;lengthM:number;halfWidthM:number;halfLengthM:number;heightM:number;stopMarginM:number;sillAboveHeadM:number;doorOffsetM:number};
export type TransferSiteRecipe={
 schema:"windstars.forge.transfer-site.v1";id:string;title:string;
 source:{ref:string;terrain:string;originalStop:string;mineLead:string;shaft:string};
 takeoffM:number;lead:Segment&{riseM:number};
 platform:{lengthM:number;runM:number;widthM:number;offsetM:number;side:1|-1};
 storage:{passenger:Segment;mine:Segment};surfaceLeadM:number;surfaceLanding:{transitionM:number;fallM:number};
 vehicles:Record<ExchangeRole,Vehicle>;
};
type P=readonly [number,number];
const {abs,sin,cos,tan,atan2,PI,hypot}=Math;
const next=(p:P,a:number,d:number):P=>[p[0]+cos(a)*d,p[1]+sin(a)*d];
const xy=(p:RailVec):P=>[p[0],p[2]];
const vec=(p:P,y:number):RailVec=>[p[0],y,p[1]];
const bounded=(x:number,a:number,b:number)=>Number.isFinite(x)&&a<=x&&x<=b;
function demand(c:unknown,msg:string):asserts c{if(!c)throw Error("M02 transfer Forge: "+msg)}
/** Assemble the same cubic fixed-track source the gameplay host consumes. */
function compile(id:string,origin:P,start:number,shape:readonly (Segment|number)[],profile:(m:number)=>[number,number],minRadiusM:number){
 let p=origin,a=start,m=0;
 const edges:RailEdge[]=[];
 function emit(q:P,b:number,length:number,handles:number){
   const [Y,v]=profile(m),[h,w]=profile(m+length);
   edges.push({id:id+".e"+edges.length,points:[vec(p,Y),vec(next(p,a,handles),Y+v*handles),vec(next(q,b,-handles),h-w*handles),vec(q,h)]});
   p=q;a=b;m+=length;
 }
 function straight(d:number){for(let n=Math.ceil(d/8),i=0;i<n;i++)emit(next(p,a,d/n),a,d/n,d/n/3);}
 for(const part of shape){
   if(typeof part==="number"){straight(part);continue;}
   const {radiusM:r,angleDeg,straightM}=part;
   const n=Math.ceil(abs(angleDeg)/25),delta=angleDeg*PI/(180*n),s=Math.sign(delta);
   for(let i=0;i<n;i++){
     const t=a+delta,c=next(p,a+s*PI/2,r);
     emit(next(c,t-s*PI/2,r),t,abs(delta)*r,4/3*r*tan(abs(delta)/4));
   }
   if(straightM)straight(straightM);
 }
 const run={id,layer:"L0",gaugeM:1.06,maxGrade:.16,minRadiusM,direction:"both",edges} as const;
 return {run,lane:compileFixedRailLane("main",edges,.16,minRadiusM,0),p,a};
}
export function buildTransferSite(r:TransferSiteRecipe, donor:RailRegionSpec["runs"][number],topology:string){
 demand(r.schema==="windstars.forge.transfer-site.v1"&&donor.id===r.source.mineLead&&donor.layer==="L0"&&donor.gaugeM===1.06,
  "wrong mine or foreign gauge");
 const old=compileFixedRailLane("main",donor.edges,donor.maxGrade,donor.minRadiusM,0);
 demand(bounded(r.takeoffM,8,old.lengthM-8),"outside protected switch window");
 const person=r.vehicles.passenger,mine=r.vehicles.mine,site=r.platform;
 for(const v of [person,mine])demand(bounded(v.lengthM,2,16)&&bounded(v.halfWidthM,.55,1.5)&&v.halfLengthM>=v.lengthM/2&&
   bounded(v.heightM,1.4,2.85)&&bounded(v.stopMarginM,2,4)&&bounded(v.sillAboveHeadM,.18,.8)&&
   abs(v.doorOffsetM)<v.halfLengthM,"vehicle envelope");
 demand(person.lengthM>mine.lengthM&&person.halfLengthM>mine.halfLengthM,"vehicles are distinct");
 demand(site.side===1||site.side===-1,"door side");
 demand(bounded(site.widthM,2.2,4)&&bounded(site.offsetM-site.widthM/2-person.halfWidthM,.05,.4)&&
    bounded(site.lengthM,person.lengthM+.8,site.runM-4)&&
    site.runM/2>=person.halfLengthM+person.stopMarginM,"platform clearance");
 demand(r.surfaceLeadM>=5+2*person.halfLengthM+2.8&&
   r.storage.passenger.straightM>=2*(person.halfLengthM+person.stopMarginM)&&
   r.storage.mine.straightM>=2*(mine.halfLengthM+mine.stopMarginM),"straight full vehicle capacity");
 for(const [p,floor] of [[r.lead,6.5],[r.storage.passenger,12.3],[r.storage.mine,6.5]] as const){
   demand(bounded(p.radiusM,floor,36)&&bounded(abs(p.angleDeg),18,125)&&bounded(p.straightM,4.8,30),"track curvature or tangent");
 }
 const toe=old.at(r.takeoffM), grade=toe.tangent[1]/hypot(toe.tangent[0],toe.tangent[2]);
 const entry=atan2(toe.tangent[2],toe.tangent[0]),Y=toe.position[1]+r.lead.riseM;
 const z=r.lead.straightM+r.lead.radiusM*abs(r.lead.angleDeg)*PI/180;
 demand(abs(grade)+1.5*abs(r.lead.riseM)/z<=.158,"unusable access gradient");
 const constant=():[number,number]=>[Y,0];
 const lead=compile(r.id+".lead",xy(toe.position),entry,[r.lead],(s)=>{
   const t=s/z,d=r.lead.riseM;
   return [toe.position[1]+d*t*t*(3-2*t)+grade*z*t*(1-t)**2,
     d*6*t*(1-t)/z+grade*(1-4*t+3*t*t)];
 },6);
 const common=compile(r.id+".platform",lead.p,lead.a,[site.runM],constant,12);
 const surfaceDrop=r.surfaceLanding;
 demand(bounded(surfaceDrop.transitionM,5.7,9)&&bounded(surfaceDrop.fallM,.01,.45)&&
    1.5*surfaceDrop.fallM/surfaceDrop.transitionM<=.08&&
    r.surfaceLeadM-person.halfLengthM-2.15-person.lengthM/2>=surfaceDrop.transitionM,"flat passenger staging and grade");
 const surface=compile(r.id+".surface",common.p,common.a,[surfaceDrop.transitionM,r.surfaceLeadM-surfaceDrop.transitionM],s=>{
   const t=Math.min(1,s/surfaceDrop.transitionM);
   return [Y-surfaceDrop.fallM*t*t*(3-2*t),-surfaceDrop.fallM*6*t*(1-t)/surfaceDrop.transitionM];
 },12);
 const store=compile(r.id+".passenger-store",lead.p,lead.a+PI,[r.storage.passenger],constant,12);
 const mineStore=compile(r.id+".mine-store",common.p,common.a,[r.storage.mine],constant,6);
 const lanes={lead,common,surface,store,mineStore};
 const station=common.lane.at(common.lane.lengthM/2),A=common.lane.at(0),B=common.lane.at(common.lane.lengthM);
 const deckY=Y+railHeadTopM+person.sillAboveHeadM;
 const deck={center:offset(station.position,station.tangent,0,site.side*site.offsetM,deckY),
   rail:station,deckY,side:site.side,widthM:site.widthM,lengthM:site.lengthM,
   doorLongitudinalM:person.doorOffsetM,mineEntryStepM:person.sillAboveHeadM-mine.sillAboveHeadM,
   undersideY:deckY-.25};
 const stop=r.id+".station";
 const berth=(role:ExchangeRole,zone:BerthPose["zone"],runId:string,sM:number,facing:1|-1):BerthPose=>
   ({id:r.id+"."+role+"."+zone,zone,runId,sM,facing});
 const contract=checkTransferContract({
   schema:"windstars.forge.rail-transfer.v1",scope:"isolated-candidate",topology,units:"m",hub:r.id,cableShaftId:r.source.shaft,
   vehicles:{passenger:person.id,mine:mine.id},
   berths:{
     passenger:[berth("passenger","surface",surface.run.id,surface.lane.lengthM-person.halfLengthM-2.15,-1),
       berth("passenger","platform",common.run.id,common.lane.lengthM/2,-1),
       berth("passenger","passenger-store",store.run.id,store.lane.lengthM-r.storage.passenger.straightM/2,1)],
     mine:[berth("mine","mine-store",mineStore.run.id,mineStore.lane.lengthM-r.storage.mine.straightM/2,1),
       berth("mine","platform",common.run.id,common.lane.lengthM/2,-1),
       // Fare terminus for the distributor is the upper approach marker. The
       // reversible loaded-shaft host, not this hub or the passenger train, owns a move onto the actual deck.
       berth("mine","shaft",donor.id,r.takeoffM-7.15,1)],
   },
 } satisfies TransferContract);
 const map:RailRegionSpec={schema:"windstars.rail.region.v1",id:r.id,revision:1,world:"windstars",units:"m",north:"-Z",
  runs:Object.values(lanes).map(p=>p.run),stops:[{id:stop,title:r.title,runId:common.run.id,sM:common.lane.lengthM/2}],
  lines:[{id:r.id+".unopened",title:r.title,runs:Object.values(lanes).map(p=>p.run.id)}],
  devices:["west","east"].map((tag,i)=>({id:r.id+"."+tag,runId:common.run.id,sM:i?common.lane.lengthM:0,kind:"turnout",resources:[]})),
  // External connections are physical-point gated, not fixed joins or automatic grants.
  ports:[{id:r.id+".future-surface",runId:surface.run.id,end:"end"}],links:[],resources:[]};
 return {map,contract,deck,toe,old,donorToeM:r.takeoffM,liftHolding:old.at(r.takeoffM-7.15),junctions:{west:A,east:B},lanes,
   lengths:Object.fromEntries(Object.entries(lanes).map(([k,p])=>[k,p.lane.lengthM])),
   wallTarget: {minGroundSupportM:.50,maxSupportRiseM:3.65,featherM:1.6,maxCutM:1.75}};
}
