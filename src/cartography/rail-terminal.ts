import { compileFixedRailLane,type RailEdge,type RailLine,type RailVec } from "./rail-line";
import { createRailCart,railCartPreset,type RailOrder,type RailProbe } from "./rail-cart";
const dot=(a:RailVec,b:RailVec)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const dist=(a:RailVec,b:RailVec)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const vec=(x:number,y:number,z:number):RailVec=>[x,y,z];
const end=(p:RailVec,v:RailVec,n:number):RailVec=>p.map((p,i)=>p+v[i]*n) as unknown as RailVec;
const sub=(a:RailVec,b:RailVec):RailVec=>a.map((p,i)=>p-b[i]) as unknown as RailVec;
const linear=(id:string,a:RailVec,b:RailVec):RailEdge=>({id,points:[a,end(a,sub(b,a),1/3),end(a,sub(b,a),2/3),b]});
const r=5.2, theta=Math.PI/9, yr=142, crossZ=-2.6, cx=36, handoffM=1.40;
const centre=vec(cx,yr,crossZ),out=vec(Math.cos(theta),0,-Math.sin(theta)),back=vec(-Math.cos(theta),0,-Math.sin(theta));
const inSock=end(centre,out,-r),outSock=end(centre,back,r);
const fold=(p:RailVec)=>vec(p[0],p[1],2*crossZ-p[2]);
const curve:RailEdge={id:"terminal.out.fan",points:[
  vec(22,yr,0),vec(26.9,yr,0),end(inSock,out,-2.2),inSock,
]};
const portIDs=["terminal.out.deck","terminal.home.deck"];
const main=compileFixedRailLane("main",[
  linear("terminal.out.crosscut",vec(0,yr,0),curve.points[0]),curve,
  linear(portIDs[0],inSock,centre),
],.16,4.45,0);
const reverseCurve:RailEdge={id:"terminal.home.fan",points:[...curve.points].reverse().map(fold) as unknown as RailEdge["points"]};
const siding=compileFixedRailLane("siding",[
  linear(portIDs[1],end(centre,back,-handoffM),outSock),reverseCurve,
  linear("terminal.home.crosscut",reverseCurve.points[3],vec(0,yr,-5.2)),
],.16,4.45,2.1);
export const terminalLine:RailLine={id:"trial.rail.double-terminal",schema:"windstars.rail.gameplay.v1",
  gaugeM:1.06, maxGrade:.16, routes:{main,siding},homeM:3,switchM:main.lengthM};
export const table={
  centre,inSock,outSock,radiusM:r,portIDs,
  entryHeading:-theta,returnHeading:-Math.PI+theta,
  enterM:main.lengthM-r,centreM:main.lengthM,returnCentreM:handoffM,leaveM:r+handoffM,
  durationS:3.9,stoppedS:.18,lockS:.24, portToleranceM:.025,angleToleranceRad:Math.PI*.15/180,
  rotationClearM:r-.16,
};
export function deckHeading(yaw:number):RailVec{return vec(Math.cos(yaw),0,Math.sin(yaw));}
export function portGap(yaw:number,returning:boolean){
  return dist(end(centre,deckHeading(yaw),returning?r:-r),returning?outSock:inSock);
}
type Stage="outbound"|"centered"|"rotating"|"latching"|"return"|"fault";
export function createTerminalRailCart(query:RailProbe):ReturnType<typeof createRailCart>&{
  rotate():boolean;
  onDeck():boolean;
  mechanism():{stage:Stage;heading:number;angularRate:number;gapM:number;canRotate:boolean;centringM:number;denied:string;nearTable:boolean;locked:boolean;}
}{
  let stage:Stage="outbound", active=createRailCart(terminalLine,query,{fixedLane:"main",startM:terminalLine.homeM});
  let age=0,stable=0,heading=table.entryHeading,lastHeading=heading,angularRate=0,offset=0,why="";
  const eps=.000001;
  function view(){return active.view();}
  const aboard=()=>view().branch==="main"?view().s>=table.enterM-.04:view().s<=table.leaveM+.04;
  const settled=()=>view().v===0&&Math.abs(view().s-table.centreM)<.040&&
    Math.abs(view().s-table.centreM)+railCartPreset.occupiedHalfM<table.rotationClearM&&
    portGap(heading,false)<table.portToleranceM;
  const ready=()=>stage==="centered"&&settled();
  function rotate(){
    if(!ready()){why=stage==="rotating"||stage==="latching"?"TABLE_BUSY":"NOT_CENTERED";return false;}
    offset=dot(sub(active.at(1).position,centre),out);
    angularRate=0;age=0;why="";stage="rotating";return true;
  }
  function input(order:RailOrder){
    if(stage==="rotating"||stage==="latching"||stage==="fault"){
      if(order==="power"||order==="reverse"){why="DECK_LOCKED";return false;}
      return true;
    }
    if(order==="power"){if(stage==="centered"){why="END_OF_LANE";return false;}why="";}
    return active.input(order);
  }
  function step(dt:number){
    lastHeading=heading;
    if(stage==="outbound"||stage==="return"){
      active.step(dt);
      if(stage==="outbound"){
        stable=settled()?stable+dt:0;
        if(stable>=table.stoppedS){stage="centered";active.input("brake");}
      }
    }else if(stage==="rotating"){
      age=Math.min(table.durationS,age+dt);
      const t=age/table.durationS,blend=t*t*(3-2*t);
      heading=table.entryHeading+(table.returnHeading-table.entryHeading)*blend;
      angularRate=(heading-lastHeading)/dt;
      if(t>=1){age=0;stage="latching";}
    }else if(stage==="latching"){
      angularRate=(heading-lastHeading)/dt;
      const aligned=Math.abs(heading-table.returnHeading)<table.angleToleranceRad&&
        portGap(heading,true)<table.portToleranceM&&Math.abs(angularRate)<.015;
      if(!aligned){stage="fault";why="ALIGNMENT_LOST";return;}
      age+=dt;
      if(age+eps>=table.lockS){
        const source=end(centre,deckHeading(heading),offset);
        const next=createRailCart(terminalLine,query,{fixedLane:"siding",startM:table.returnCentreM+offset});
        const pose=next.at(1);
        if(dist(pose.position,source)>.001||dot(pose.tangent,deckHeading(heading))<.99999){
          stage="fault";why="HANDOFF_MISMATCH";return;
        }
        active=next;stage="return";why="";
      }
    }
  }
  function at(alpha:number,dx=0){
    if(stage==="rotating"||stage==="latching"||stage==="fault"){
      const t=Math.max(0,Math.min(1,alpha)),tangent=deckHeading(lastHeading+(heading-lastHeading)*t);
      return {position:end(centre,tangent,offset+dx),tangent,bankRad:0,edgeId:"terminal.occupied.deck"};
    }
    return active.at(alpha,dx);
  }
  return {view,step,input,at,rotate,onDeck:aboard,mechanism:()=>({stage, heading,angularRate,
    gapM:portGap(heading,stage==="return"||stage==="latching"),canRotate:ready(),
    centringM:stage==="outbound"||stage==="centered"?view().s-table.centreM:offset,
    denied:why,nearTable:stage==="outbound"?view().s>table.enterM-4:stage!=="return"||view().s<table.leaveM+2,
    locked:stage!=="rotating"&&stage!=="latching"&&stage!=="fault"})};
}
