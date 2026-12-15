import {compileFixedRailLane,type RailEdge,type RailLine,type RailVec} from "./rail-line";
import {compileRotary,plus,radial,separation} from "./rail-rotary";
import {makeRailLiftSpec} from "./rail-lift";
import raw from "../../studio/examples/m01-network-batch.json";

type Id="outbound"|"return"|"fanout"|"bypass"|"toLift"|"ridge";
const cubic=(id:string,points:RailEdge["points"],bankDeg=0):RailEdge=>({id,points,bankDeg});
const p=(x:number,y:number,z:number):RailVec=>[x,y,z];
const d=(a:RailVec,b:RailVec):RailVec=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const straight=(id:string,a:RailVec,b:RailVec)=>cubic(id,[a,plus(a,d(b,a),1/3),plus(a,d(b,a),2/3),b]);
const k=4*(Math.SQRT2-1)/3;
function arc(id:string,a:RailVec,b:RailVec,ha:number,hb:number,r:number,bank:number,hump=0){
  const first=plus(a,radial(ha),r*k),last=plus(b,radial(hb),-r*k);
  return {...cubic(id,[a,first,last,b],bank),undulationM:hump};
}
type Contract=Omit<typeof raw,"hub">&{topology?:"double-loop"|"low-loop";hub:{center:RailVec;radiusM:number;ports:{id:string;label:string;outwardDeg:number;role:"in"|"out"}[]}};
export function compileNetworkRecipe(q:Contract){
  if(q.schema!=="windstars.rail.network-workshop.v1"||!Number.isFinite(q.gaugeM)||q.gaugeM<.90||q.gaugeM>1.16
    ||q.maxBankDeg<8||q.maxBankDeg>12.8)throw Error("invalid network recipe/gauge");
  const hub=compileRotary(q.hub),C=q.hub.center, y=C[1],z=C[2],ra=q.branch.radiusM;
  const n=(id:string)=>{const out=hub.map.get(id);if(!out)throw Error("required rail socket absent: "+id);return out;};
  const wIn=n("west-in"),wOut=n("west-return"),east=n("east-loop"),north=n("north-in");
  const f=q.branch.forkX,high=y+q.branch.liftRiseM,handoff=1.4;
  if(ra<6||ra>12||f<east.position[0]+9||q.branch.liftCenterX<f+10)throw Error("invalid network batch spacing");
  const lift=makeRailLiftSpec({id:q.id+".lift",center:p(q.branch.liftCenterX,y,z),forward:[1,0,0],
    deckLengthM:q.branch.liftLengthM,riseM:q.branch.liftRiseM,gaugeM:q.gaugeM});
  const outboundFan=cubic("west.out.fan",[p(C[0]-14,y,0),p(C[0]-10.1,y,0),plus(wIn.position,radial(wIn.heading),-2.2),wIn.position]);
  const mirror=(x:RailVec)=>p(x[0],x[1],2*z-x[2]);
  const back=cubic("west.back.fan",[...outboundFan.points].reverse().map(mirror) as unknown as RailEdge["points"]);
  const lead=p(f-3.05,y,z), overlap=p(f-3.05-handoff,y,z), fork=p(f,y,z);
  const join=p(C[0]+ra,y,z+2*ra), mouth=p(C[0],y,z+ra);
  const shared=[arc("ring.common.sweep",join,mouth,Math.PI,-Math.PI/2,ra,-12.6,.19),
    straight("ring.north.throat",mouth,north.position),straight("rotary.north",north.position,C)];
  const hidden=new Set(["rotary.west-in","rotary.west-return","rotary.east","rotary.north","lift.low.deck","lift.high.deck","east.shared.overlap"]);
  const startUpper=plus(lift.highPort.position,[1,0,0],-lift.deckLengthM/2-handoff);
  const x=lift.highPort.position[0],crest=p(x,high+q.branch.highCrestM,z+2*ra);
  const eastLead=[straight("east.shared.overlap",overlap,lead),straight("east.choice.throat",lead,fork)];
  const a=(id:Id,es:RailEdge[],inset=0)=>compileFixedRailLane(id==="return"?"siding":"main",es,q.maxGrade,q.minimumRadiusM,inset,q.maxBankDeg);
  const paths={
    outbound:a("outbound",[straight("west.out.start",p(0,y,0),outboundFan.points[0]),outboundFan,straight("rotary.west-in",wIn.position,C)]),
    return:a("return",[straight("rotary.west-return",plus(C,radial(wOut.heading),-handoff),wOut.position),back,
      straight("west.back.finish",back.points[3],p(0,y,2*z))],2.1),
    fanout:a("fanout",[straight("rotary.east",plus(C,radial(east.heading),-handoff),east.position),straight("east.approach",east.position,lead)]),
    bypass:a("bypass",[...eastLead,arc("ring.low.right",fork,p(f+ra,y,z+ra),0,Math.PI/2,ra,12.5,.43),
      arc("ring.low.second",p(f+ra,y,z+ra),p(f,y,z+2*ra),Math.PI/2,Math.PI,ra,12.1,.27),
      straight("ring.low.rejoin",p(f,y,z+2*ra),join),...shared]),
    toLift:a("toLift",[...eastLead,straight("ring.lift.approach",fork,lift.lowPort.position),
      straight("lift.low.deck",lift.lowPort.position,lift.center)]),
    ridge:a("ridge",[straight("lift.high.deck",startUpper,lift.highPort.position),
      arc("ring.high.rise",lift.highPort.position,p(x+ra,high+.12,z+ra),0,Math.PI/2,ra,12.7,.12),
      arc("ring.high.outlook",p(x+ra,high+.12,z+ra),crest,Math.PI/2,Math.PI,ra,12.4,.22),
      cubic("ring.high.descent",[crest,p(x-8.8,crest[1],crest[2]),p(join[0]+8.8,y,join[2]),join],-11.8),
      ...shared]),
  };
  const representative:RailLine={schema:"windstars.rail.gameplay.v1",id:q.id,gaugeM:q.gaugeM,maxGrade:q.maxGrade,
    routes:{main:paths.outbound,siding:paths.return},switchM:paths.outbound.lengthM,homeM:3};
  const verify=(a:RailVec,b:RailVec)=>{if(separation(a,b)>.001)throw Error("network joins must share physical endpoint");};
  verify(paths.outbound.at(paths.outbound.lengthM).position,C);
  verify(paths.ridge.at(paths.ridge.lengthM).position,C);
  verify(paths.bypass.at(paths.bypass.lengthM).position,C);
  for(const id of ["fanout","return"] as const)verify(paths[id].at(handoff).position,C);
  verify(paths.fanout.at(paths.fanout.lengthM).position,paths.bypass.at(handoff).position);
  verify(paths.fanout.at(paths.fanout.lengthM).position,paths.toLift.at(handoff).position);
  verify(paths.toLift.at(paths.toLift.lengthM).position,lift.center);
  verify(paths.ridge.at(handoff).position,p(lift.center[0],high,lift.center[2]));
  if(q.topology!==undefined&&!["double-loop","low-loop"].includes(q.topology))throw Error("unsupported rail topology");
  const enabled=new Set<Id>(q.topology==="low-loop"?["outbound","return","fanout","bypass"]:["outbound","return","fanout","bypass","toLift","ridge"]);
  const graph:Record<Id,readonly Id[]>={
    outbound:["return","fanout"],return:[],fanout:q.topology==="low-loop"?["bypass"]:["bypass","toLift"],
    bypass:["return","fanout"],toLift:q.topology==="low-loop"?[]:["ridge"],ridge:q.topology==="low-loop"?[]:["return","fanout"],
  };
  const topology=q.topology??"double-loop";
  const stops={home:3,arrival:paths.return.berthM,ridge:paths.ridge.edges.find(e=>e.id==="ring.high.outlook")!.s1,
    junction:paths.fanout.berthM};
  return {schema:q.schema,id:q.id,hub,lift,paths,graph,enabled,topology,representative,hidden,handoff,stops,names:q.stations};
}
export const ridgeNetwork=compileNetworkRecipe(raw as unknown as Contract);

export function networkRecipeReceipt(n:ReturnType<typeof compileNetworkRecipe>){
 const rows=([...n.enabled]).map(id=>({id,successors:n.graph[id],lengthM:n.paths[id].lengthM,
  edges:n.paths[id].edges.map(e=>({id:e.id,grade:e.grade,minRadiusM:e.radius,bankDeg:e.bankDeg,
    start:e.at(0).position,end:e.at(e.lengthM).position,physicalFixed:!n.hidden.has(e.id)}))}));
 return {schema:n.schema,id:n.id,topology:n.topology,directed:rows,ports:n.hub.ports,
  stops:n.topology==="low-loop"?{home:n.stops.home,arrival:n.stops.arrival,junction:n.stops.junction}:n.stops,
  note:"static recipe validation, not in-game or Android evidence"};
}
