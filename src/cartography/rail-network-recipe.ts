import {compileFixedRailLane,type RailEdge,type RailLine,type RailVec} from "./rail-line";
import {compileRotary,plus,radial,separation} from "./rail-rotary";
import {makeRailLiftSpec} from "./rail-lift";
import raw from "../../studio/examples/m01-network-batch.json";

type Id="outbound"|"return"|"fanout"|"bypass"|"toLift"|"ridge"|"closure";
const cubic=(id:string,points:RailEdge["points"],bankDeg=0):RailEdge=>({id,points,bankDeg});
const p=(x:number,y:number,z:number):RailVec=>[x,y,z];
const d=(a:RailVec,b:RailVec):RailVec=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const straight=(id:string,a:RailVec,b:RailVec)=>cubic(id,[a,plus(a,d(b,a),1/3),plus(a,d(b,a),2/3),b]);
const k=4*(Math.SQRT2-1)/3;
function arc(id:string,a:RailVec,b:RailVec,ha:number,hb:number,r:number,bank:number,hump=0){
  const first=plus(a,radial(ha),r*k),last=plus(b,radial(hb),-r*k);
  return {...cubic(id,[a,first,last,b],bank),undulationM:hump};
}
type BranchTuning="highExtensionM"|"highOffsetM"|"mergeAheadM";
type Contract=Omit<typeof raw,"hub"|"branch">&{branch:Omit<typeof raw.branch,BranchTuning>&Partial<Pick<typeof raw.branch,BranchTuning>>;topology?:"double-loop"|"low-loop";hub:{center:RailVec;radiusM:number;ports:{id:string;label:string;outwardDeg:number;role:"in"|"out"}[]}};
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
  const extension=q.branch.highExtensionM??13, highOffset=q.branch.highOffsetM??11.8, mergeAhead=q.branch.mergeAheadM??3;
  if(![extension,highOffset,mergeAhead].every(Number.isFinite)||extension<6||extension>13||
      highOffset<9||highOffset>15||mergeAhead<2.5||mergeAhead>4)throw Error("invalid separated loops/merge recipe");
  const merge=p(f-mergeAhead,y,join[2]), pinchX=merge[0]+5.78;
  if(merge[0]-join[0]<2||pinchX-f>4)throw Error("minimum shared rail return length/approach");
  const shared=[straight("ring.common.rejoin",merge,join),arc("ring.common.sweep",join,mouth,Math.PI,-Math.PI/2,ra,-12.6,.19),
    straight("ring.north.throat",mouth,north.position),straight("rotary.north",north.position,C)];
  const hidden=new Set(["rotary.west-in","rotary.west-return","rotary.east","rotary.north","lift.low.deck","lift.high.deck","east.shared.overlap","closure.shared.arrival","closure.shared.departure"]);
  const startUpper=plus(lift.highPort.position,[1,0,0],-lift.deckLengthM/2-handoff);
  const x=lift.highPort.position[0]+extension,crest=p(x,high+q.branch.highCrestM,z+2*ra+highOffset);
  const lowReturn=p(f,y,join[2]);
  const lowQuarter=p(f+ra,y,z+ra),lowMiddle=p(f,y,join[2]);
  // Forge generates two genuinely separated branches. The at-grade throat and
  // north return reuse shared edge IDs on both itineraries and are rendered once.
  const lowApproach:[RailEdge,...RailEdge[]]=[
    {...arc("ring.low.second",lowQuarter,lowMiddle,Math.PI/2,Math.PI,ra,12.1,.18),bankWindow:[0,.57],undulationWindow:[0,.57]},
    straight("ring.low.rejoin",lowReturn,merge),
  ];
  const settled=p(merge[0]+8.5,y,merge[2]+3.20);
  const settleLead=p(settled[0]+7.2,y,settled[2]+3.08);
  const highDescent=cubic("ring.high.descent",[crest,p(x-7.7,crest[1],crest[2]),settleLead,settled],-11.8);
  const highRejoin=cubic("ring.high.rejoin",[settled,plus(settled,d(settled,settleLead),.41),
    p(merge[0]+2.75,y,merge[2]),merge]);
  const mergeLayout={id:"network.trailing.merge",at:merge,pinchX,
    lowEdges:lowApproach.map(e=>e.id),highEdges:[highRejoin.id],sharedEdge:shared[0].id};
  const highStart=p(x,high,z),highBendA=p(x+ra,high+.12,z+ra),highBendB=p(x+ra,high+.12,z+ra+highOffset);
  const eastLead=[straight("east.shared.overlap",overlap,lead),straight("east.choice.throat",lead,fork)];
  const a=(id:Id,es:RailEdge[],inset=0)=>compileFixedRailLane(id==="return"?"siding":"main",es,q.maxGrade,q.minimumRadiusM,inset,q.maxBankDeg);
  const closedZ=2*z,turnR=6.4,loopX=-16,backZ=-2*turnR;
  const closeAt=p(loopX,y,backZ),midTurn=p(loopX-turnR,y,-turnR),exitTurn=p(loopX,y,0);
  if(closedZ>=-4.8||closedZ<=backZ+1.0)throw Error("west return closure needs safe parallel track spacing");
  const paths={
    outbound:a("outbound",[straight("west.out.start",p(0,y,0),outboundFan.points[0]),outboundFan,straight("rotary.west-in",wIn.position,C)]),
    return:a("return",[straight("rotary.west-return",plus(C,radial(wOut.heading),-handoff),wOut.position),back,
      straight("west.back.finish",back.points[3],p(0,y,2*z))],2.1),
    fanout:a("fanout",[straight("rotary.east",plus(C,radial(east.heading),-handoff),east.position),straight("east.approach",east.position,lead)]),
    bypass:a("bypass",[...eastLead,{...arc("ring.low.right",fork,p(f+ra,y,z+ra),0,Math.PI/2,ra,12.5,.25),bankWindow:[.38,1],undulationWindow:[.38,1]},
      ...lowApproach,...shared]),
    toLift:a("toLift",[...eastLead,straight("ring.lift.approach",fork,lift.lowPort.position),
      straight("lift.low.deck",lift.lowPort.position,lift.center)]),
    closure:a("closure",[
      // Both short overlaps are already-built rails, not virtual gaps or second slabs.
      straight("closure.shared.arrival",p(2.1+handoff,y,closedZ),p(0,y,closedZ)),
      cubic("west.closure.flare",[p(0,y,closedZ),p(-6.2,y,closedZ),p(loopX+6.2,y,backZ),closeAt]),
      arc("west.closure.turn.a",closeAt,midTurn,Math.PI,Math.PI*.5,turnR,10.9,.13),
      arc("west.closure.turn.b",midTurn,exitTurn,Math.PI*.5,0,turnR,-10.2,.09),
      straight("west.closure.approach",exitTurn,p(0,y,0)),
      straight("closure.shared.departure",p(0,y,0),p(3,y,0))]),
    ridge:a("ridge",[straight("lift.high.deck",startUpper,lift.highPort.position),
      straight("ring.high.departure",lift.highPort.position,highStart),
      arc("ring.high.rise",highStart,highBendA,0,Math.PI/2,ra,12.7,.12),
      straight("ring.high.outside",highBendA,highBendB),
      arc("ring.high.outlook",highBendB,crest,Math.PI/2,Math.PI,ra,12.4,.22),
      highDescent,highRejoin,...shared]),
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
  verify(paths.return.at(paths.return.berthM).position,paths.closure.at(handoff).position);
  verify(paths.closure.at(paths.closure.lengthM).position,paths.outbound.at(3).position);
  verify(paths.ridge.at(handoff).position,p(lift.center[0],high,lift.center[2]));
  if(q.topology!==undefined&&!["double-loop","low-loop"].includes(q.topology))throw Error("unsupported rail topology");
  const enabled=new Set<Id>(q.topology==="low-loop"?["outbound","return","fanout","bypass","closure"]:["outbound","return","fanout","bypass","toLift","ridge","closure"]);
  const graph:Record<Id,readonly Id[]>={
    outbound:["return","fanout"],return:["closure"],closure:["outbound"],fanout:q.topology==="low-loop"?["bypass"]:["bypass","toLift"],
    bypass:["return","fanout"],toLift:q.topology==="low-loop"?[]:["ridge"],ridge:q.topology==="low-loop"?[]:["return","fanout"],
  };
  const topology=q.topology??"double-loop";
  const stops={home:3,arrival:paths.return.berthM,ridge:paths.ridge.edges.find(e=>e.id==="ring.high.outlook")!.s1,
    junction:paths.fanout.berthM};
  return {schema:q.schema,id:q.id,hub,lift,paths,graph,enabled,topology,representative,hidden,handoff,stops,names:q.stations,
    merge:topology==="double-loop"?mergeLayout:null};
}
export const ridgeNetwork=compileNetworkRecipe(raw as unknown as Contract);

export function networkRecipeReceipt(n:ReturnType<typeof compileNetworkRecipe>){
 const rows=([...n.enabled]).map(id=>({id,successors:n.graph[id],lengthM:n.paths[id].lengthM,
  edges:n.paths[id].edges.map(e=>({id:e.id,grade:e.grade,minRadiusM:e.radius,bankDeg:e.bankDeg,
    start:e.at(0).position,end:e.at(e.lengthM).position,physicalFixed:!n.hidden.has(e.id)}))}));
 return {schema:n.schema,id:n.id,topology:n.topology,directed:rows,ports:n.hub.ports,
  stops:n.topology==="low-loop"?{home:n.stops.home,arrival:n.stops.arrival,junction:n.stops.junction}:n.stops,
  merge:n.merge,
  note:"static recipe validation, not in-game or Android evidence"};
}

/** Remove enclosed inner service slabs at the real trailing turnout. The
 * outer paths remain independently grounded and meet the shared beams once. */
export function keepNetworkWalkSide(n:ReturnType<typeof compileNetworkRecipe>,id:string,side:number,q:{position:RailVec}){
  const merge=n.merge;
  if(!merge||q.position[0]>merge.pinchX+2.95)return true;
  return !(merge.lowEdges.includes(id)&&side===-1||merge.highEdges.includes(id)&&side===1);
}
