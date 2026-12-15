import {createRailCart,railCartPreset,type RailOrder,type RailProbe} from "./rail-cart";
import {createRailLift,type LiftSample} from "./rail-lift";
import {plus,radial,rotaryBed,separation} from "./rail-rotary";
import {ridgeNetwork,compileNetworkRecipe} from "./rail-network-recipe";
import type {RailBranch,RailVec} from "./rail-line";
import {junctionActuation} from "./rail-signal";
type Data=ReturnType<typeof compileNetworkRecipe>;
export type NetworkLeg=keyof Data["paths"];
export type Destination="arrival"|"ridge"|"junction";
type Arrived=Destination|"home";
type Phase="road"|"rotaryReady"|"rotaryCall"|"rotaryBusy"|"rotaryDocked"|"forkReady"|"forkSwitch"|"liftReady"|"liftBusy"|"station"|"fault";
type DriverMode="drive"|"hold"|"manual";
const dot=(a:RailVec,b:RailVec)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const startPort:Partial<Record<NetworkLeg,string>>={return:"west-return",fanout:"east-loop"};
const portRoad:Record<string,NetworkLeg|undefined>={"west-return":"return","east-loop":"fanout"};
const endPort:Partial<Record<NetworkLeg,string>>={outbound:"west-in",bypass:"north-in",ridge:"north-in"};
const named:Record<Arrived,string>={home:"出发站",arrival:"归谷站",ridge:"观景高台",junction:"岔口驿站"};
const nid:Record<Destination,NetworkLeg>={arrival:"return",ridge:"ridge",junction:"fanout"};
const ids=["outbound","return","fanout","bypass","toLift","ridge","closure"] as const;
const has=(x:string):x is NetworkLeg=>(ids as readonly string[]).includes(x);
export const networkReverseCapMps=1.25;
const tailClearance=railCartPreset.occupiedHalfM+.24;
const rotaryBlock="rotary.port.not.aligned";
const callEnvelopeM=Math.hypot(railCartPreset.occupiedHalfM,1.145)+.22;

// Stop one complete vehicle envelope short of a moving deck or a shared
// junction. A driver can back within the current clear segment, never reverse
// through a switch, lift or turntable, or change directed auto topology.
export function networkBackingCorridor(data:Data,leg:NetworkLeg,s:number){
  const r=data.paths[leg],edge=(id:string)=>r.edges.find(e=>e.id===id)!;
  let min=0,max=r.berthM;
  if(leg==="outbound"||leg==="bypass"||leg==="ridge")max=Math.min(max,r.lengthM-data.hub.radiusM-tailClearance);
  if(leg==="return"||leg==="fanout")min=data.handoff+data.hub.radiusM+tailClearance;
  if(leg==="outbound")min=data.stops.home;
  if(leg==="closure")min=data.handoff+tailClearance;
  if(leg==="fanout")max=r.berthM; // waiting berth remains more than one car-length before the fork
  if(leg==="bypass"||leg==="toLift")
    min=edge(leg==="bypass"?"ring.low.right":"ring.lift.approach").s0+9;
  if(leg==="toLift")max=Math.min(max,r.lengthM-data.lift.deckLengthM/2-tailClearance);
  if(leg==="ridge")min=data.handoff+data.lift.deckLengthM/2+tailClearance;
  if(leg==="bypass"||leg==="ridge"){
    const merge=edge(data.merge?.sharedEdge??"ring.common.rejoin").s0;
    if(s<merge)max=Math.min(max,merge-7.3); // converging split is not a reverseable edge
    else min=Math.max(min,merge+tailClearance);
  }
  if(min>=max||s<min-.001||s>max+.001)return null;
  return {min,max};
}

/** A destination follows legal directed successors; road motion/authorization
 * remains in the existing cart. Positive edge weights prefer a real shortcut. */
export function routeTo(data:Data,from:NetworkLeg,target:Destination,startS=0){
  const goal=nid[target];
  if(from===goal&&(target!=="ridge"||startS<=data.stops.ridge+.03))return [from];
  const queue=data.graph[from].map(id=>({cost:data.paths[id].lengthM,path:[from,id] as NetworkLeg[]}));
  const visited=new Set<NetworkLeg>();
  while(queue.length){
    queue.sort((a,b)=>a.cost-b.cost||a.path.join(":").localeCompare(b.path.join(":")));
    const x=queue.shift()!,last=x.path.at(-1)!;
    if(last===goal)return x.path;
    if(visited.has(last))continue;
    visited.add(last);
    for(const next of data.graph[last])queue.push({cost:x.cost+data.paths[next].lengthM,path:[...x.path,next]});
  }
  return null;
}
export function createRailNetworkCart(query:(from:number,to:number,path:Data["paths"][NetworkLeg])=>ReturnType<RailProbe>,
 data:Data=ridgeNetwork){
  let id:NetworkLeg="outbound",phase:Phase="road",note="",pending:NetworkLeg|null=null,wait=0;
  let target:Destination|null=null,plan:NetworkLeg[]=[],arrived:Arrived|null=null;
  let autoStage:DriverMode="manual",cycles={bypass:0,ridge:0},lastArc=0,travel=0,serial=0,faultPose:ReturnType<typeof active.at>|null=null;
  const bed=rotaryBed(data.hub,"west-in");
  const lift=createRailLift(data.lift),fork=junctionActuation();
  let forkPick:RailBranch|null=null,forkLane:NetworkLeg|null=null;
  let ridgeStopAllowed=false,callPort:string|null=null,callRetry=0;
  const entryLimit=(leg:NetworkLeg)=>data.paths[leg].lengthM-data.hub.radiusM-callEnvelopeM;
  function road(leg:NetworkLeg,s:number) {
    const route=data.paths[leg];
    const line={...data.representative,routes:{main:route,siding:route}};
    return createRailCart(line,(a,b)=>{
      const port=endPort[leg];
      const limit=entryLimit(leg);
      if(b>a&&port&&!bed.lockedAt(port)&&b>limit){
        // Observe the real walkway/approach first; the intentional stop
        // boundary must never hide a genuine intervening physical blocker.
        const stop=Math.max(a,limit),seen=query(a,stop,route),span=stop-a;
        if(!seen||seen.blockerId!==null||!Number.isFinite(seen.freeM)||Math.abs(seen.freeM-span)>1e-6)return seen;
        return {freeM:span,blockerId:rotaryBlock};
      }
      const liftLimit=route.lengthM-data.lift.deckLengthM*.5-1.65;
      if(b>a&&leg==="toLift"&&!lift.view().boardOpen&&b>liftLimit)
        return {freeM:Math.max(0,Math.min(b-a,liftLimit-a)),blockerId:"lift.lower.gate.not.open"};
      return query(a,b,route);
    },{fixedLane:route.branch,startM:s,speedLimitMps:leg==="outbound"||leg==="return"?3.95:3.2,
      scopedStop:()=>leg==="ridge"&&ridgeStopAllowed&&target==="ridge"?data.stops.ridge:null,
      localReverse:{minimum:s=>networkBackingCorridor(data,leg,s)?.min??null,maxMps:networkReverseCapMps},
      endContinuous:leg==="closure"});
  }
  let active=road(id,data.stops.home);
  function pose(alpha:number,dx=0){
    if(phase==="fault"&&faultPose)return {...faultPose,position:plus(faultPose.position,faultPose.tangent,dx)};
    if(phase==="rotaryBusy"||phase==="rotaryDocked"){
      const o=bed.view(alpha);return {position:plus(o.anchor,o.dir,dx),tangent:o.dir,bankRad:0,edgeId:"network.rotary.deck"};
    }
    if(phase==="liftBusy"){
      const o=lift.view();
      return {position:plus(o.anchor,lift.spec.forward,dx),bankRad:0,tangent:lift.spec.forward,edgeId:"network.lift.deck"};
    }
    return active.at(alpha,dx);
  }
  function dock(next:NetworkLeg,s:number,source:ReturnType<typeof pose>){
    if(next==="ridge")ridgeStopAllowed=s<data.stops.ridge-.085;
    if(next==="fanout")forkPick=null;
    const o=road(next,s), dst=o.at(1);
    if(separation(source.position,dst.position)>.0015||dot(source.tangent,dst.tangent)<.9999){
      faultPose=source;phase="fault";note="接缝未对齐 · 已锁停";target=null;plan=[];return false;
    }
    id=next;active=o;phase="road";pending=null;wait=0;note="";lastArc=o.view().travelM;serial++;
    if(target)plan=routeTo(data,id,target,o.view().s)??[];
    return true;
  }
  const stopped=()=>active.view().v===0;
  const relativeS=()=>active.view().s-data.paths[id].berthM;
  const focusedStop=()=>id==="ridge"&&(active.view().limitM===data.stops.ridge||arrived==="ridge");
  const onDeck=()=>{
    if(phase==="rotaryBusy"||phase==="rotaryDocked"||phase==="liftBusy")return true;
    const s=active.view().s,entry=endPort[id];
    return !!(entry&&s>data.paths[id].lengthM-data.hub.radiusM-.06||
      startPort[id]&&s<data.handoff+data.hub.radiusM+.06||
      id==="toLift"&&s>data.paths[id].lengthM-data.lift.deckLengthM*.5-.03||
      id==="ridge"&&s<data.handoff+data.lift.deckLengthM*.5+.03);
  };
  function deckCapture(){
    const v=active.view(),o=bed.view();
    if(!stopped())return null;
    if(phase==="rotaryReady"&&endPort[id]&&bed.lockedAt(endPort[id]!))
      return {m:relativeS(),v:v.v,contained:onDeck()};
    if(phase==="rotaryDocked"&&o.held&&o.locked)
      return {m:o.offset,v:0,contained:true};
    if(phase==="road"&&startPort[id]&&bed.lockedAt(startPort[id]!)&&
      onDeck()&&bed.fit(v.s-data.handoff)&&dot(active.at(1).tangent,o.dir)>.99998){
      return {m:v.s-data.handoff,v:v.v,contained:true,fromOutgoing:true};
    }
    return null;
  }
  function callCandidate(){
    const entry=endPort[id],v=active.view(),h=bed.view();
    if(phase!=="road"||!entry||data.hub.map.get(entry)?.role!=="in"||
      h.held||h.phase!=="locked"||bed.lockedAt(entry)||onDeck()||
      v.v!==0||v.direction!==1||v.reason==="EMERGENCY"||v.reason==="QUERY_FAULT"||
      v.blockedBy&&v.blockedBy!==rotaryBlock)return null;
    const limit=entryLimit(id),p=active.at(1).position,c=data.hub.center;
    if(v.s<limit-2.8||v.s>limit+.001||Math.hypot(p[0]-c[0],p[2]-c[2])<data.hub.radiusM+callEnvelopeM-.01)return null;
    return {entry,limit,s:v.s};
  }
  function callEmpty(aboard:boolean){
    const q=callCandidate();
    if(!aboard||!q){note="停稳并离开转盘范围后才能召唤";return false;}
    // Terminal rocker can move only when all of this car is outside and
    // the accessible approach from its current position is actually clear.
    const to=Math.max(q.s,q.limit-.025);
    try{
      const a=query(q.s,to,data.paths[id]);
      if(!a||a.blockerId!==null||!Number.isFinite(a.freeM)||Math.abs(a.freeM-(to-q.s))>1e-6){
        note="进路有障碍 · 无法召唤转盘";callRetry=.32;return false;
      }
    }catch{note="进路检测异常 · 转盘未解锁";callRetry=.32;return false;}
    if(!bed.begin(q.entry,null)){note="转盘占用或运行中";return false;}
    active.input("brake");
    callPort=q.entry;callRetry=0;phase="rotaryCall";note="";
    return true;
  }
  function operate(next:string,aboard:boolean){
    if(next==="call-hub")return callEmpty(aboard);
    if(!aboard||!stopped()){note="先在可操作处停车";return false;}
    const capture=deckCapture();
    if(capture&&(phase==="rotaryReady"||phase==="rotaryDocked"||phase==="road")){
      const rel:1|-1|0=next==="turn-right"?1:next==="turn-left"?-1:0;
      const p=rel?bed.adjacent(rel)?.id:has(next)&&(phase!=="rotaryReady"||data.graph[id].includes(next as never))?startPort[next]:undefined;
      if(!p||!bed.begin(p,capture,rel)){
        note="转盘未停稳、已对齐或非允许出口";return false;
      }
      pending=portRoad[p]??null;phase="rotaryBusy";note="";return true;
    }
    if(phase==="forkReady"){
      if(next!=="bypass"&&next!=="toLift"||has(next)&&!data.enabled.has(next)){note="请选择真实支路";return false;}
      if(next==="toLift"&&!lift.view().boardOpen){note="升降台尚未回到底层";return false;}
      forkPick=next==="toLift"?"main":"siding";forkLane=next;
      phase="forkSwitch";note="";return true;
    }
    if(phase==="liftReady"){
      if(next!=="ridge"||!lift.request({aboard,sM:relativeS(),vMps:active.view().v,clear:onDeck()})){
        note="停稳居中才能升降";return false;
      }
      phase="liftBusy";note="";return true;
    }
    if(phase==="station"&&(id==="return"&&next==="closure"||id==="closure"&&next==="outbound")){
      const from=pose(1),s=next==="closure"?data.handoff+relativeS():data.stops.home;
      const ok=dock(next,s,from);
      if(ok)arrived=null;
      return ok;
    }
    if(phase==="station"&&focusedStop()&&next==="resume"){
      const s=active.view().s,src=pose(1);target=null;arrived=null;plan=[];
      return dock("ridge",s,src);
    }
    note="道岔、转盘或升降台此刻不可操作";return false;
  }
  function step(dt:number,aboard=true){
    bed.step(dt);callRetry=Math.max(0,callRetry-dt);
    const forkChanging=fork.step(forkPick,dt);
    if(phase==="forkSwitch"&&!forkChanging&&forkLane){
      const choice=forkLane;forkLane=null;
      dock(choice,data.handoff+relativeS(),pose(1));
    }
    if(phase==="liftBusy"){
      lift.step(dt,{aboard,sM:relativeS(),vMps:0,clear:true} as LiftSample);
      const state=lift.view();
      if(state.phase==="fault"){faultPose=pose(1);phase="fault";note="升降台占用失效 · 已锁停";target=null;plan=[];}
      else if(state.releaseOpen){const at=pose(1);dock("ridge",data.handoff+relativeS(),at);}
    }else{
      lift.step(dt,{aboard:false,sM:99,vMps:0,clear:true});
    }
    if(phase==="rotaryCall"){
      const v=bed.view(),entry=endPort[id];
      if(v.phase==="fault"||v.held||!entry||callPort!==entry){
        faultPose=active.at(1);phase="fault";note="空载转盘未能对齐 · 已锁停";callPort=null;target=null;plan=[];
      }else if(bed.lockedAt(entry)&&!v.noseOut&&v.gapM<.025){
        callPort=null;phase="road";wait=0;note="";
      }
    }else if(phase==="rotaryBusy"){
      const v=bed.view();
      if(v.phase==="fault"){faultPose=pose(1);phase="fault";note="转盘未对齐 · 已锁停";target=null;plan=[];}
      else if(bed.alignedAt(v.target)){phase="rotaryDocked";}
    }else if(phase==="road"){
      active.step(dt);
      const v=active.view();
      travel+=v.travelM-lastArc;lastArc=v.travelM;
      if(id==="fanout"&&v.s>data.handoff+data.hub.radiusM+1.9&&bed.view().target!=="north-in")bed.begin("north-in",null);
      const lv=lift.view();
      if(id==="ridge"&&lv.releaseOpen&&v.s-data.handoff>data.lift.deckLengthM*.5+data.lift.cartHalfM+.03){
        lift.clearAfterExit({aboard:false,sM:v.s-data.handoff,vMps:v.v});
        // Extended lift slices may safely park the now empty deck below.
        lift.requestReturnEmpty();
      }
      if(v.direction===1&&v.v===0&&v.s>=v.limitM-(id==="closure"?.00001:.038)&&!v.blockedBy){
        wait+=dt;
        if(wait>=.18){
          active.input("brake");
          if(id==="return"||id==="closure"||focusedStop()){
            phase="station";arrived=id==="return"?"arrival":id==="closure"?"home":"ridge";
            if(!target||target===arrived){target=null;plan=[];}
            note="";
          }else if(id==="fanout"){
            phase="forkReady";forkPick=null;
            if(target==="junction"){arrived=target;target=null;plan=[];}
          }else if(id==="toLift")phase="liftReady";
          else if(endPort[id]&&bed.lockedAt(endPort[id]!)){
            phase="rotaryReady";
            if(id==="bypass"||id==="ridge")cycles[id]++;
          }
        }
      }else wait=0;
    }
  }
  function updateAuto(aboard:boolean):DriverMode{
    if(!target){autoStage="manual";return autoStage;}
    if(!aboard||phase==="fault"){cancel();return "hold";}
    if(phase==="rotaryDocked"){
      if(pending&&bed.lockedAt(startPort[pending]!)&&routeTo(data,pending,target)){
        autoStage="drive";return autoStage;
      }
      const leg=(["return","fanout"] as const).find(k=>routeTo(data,k,target!));
      if(leg)operate(leg,aboard);
      autoStage="hold";return autoStage;
    }
    if(phase==="rotaryCall"){autoStage="hold";return autoStage;}
    if(phase==="road"){
      const before=active.view(),entry=endPort[id];
      if(entry&&!bed.lockedAt(entry)&&before.v===0&&callCandidate()&&callRetry===0){
        callEmpty(aboard);autoStage="hold";return autoStage;
      }
      if(before.blockedBy){autoStage="hold";return autoStage;}
      autoStage="drive";return autoStage;
    }
    const next=plan[1];
    if((phase==="rotaryReady"||phase==="forkReady"||phase==="liftReady"||phase==="station"&&(id==="return"||id==="closure"))&&next){
      if(operate(next,aboard)&&target&&id===next)plan=routeTo(data,id,target,active.view().s)??[];
    }
    autoStage="hold";return autoStage;
  }
  function cancel(){const was=!!target;target=null;plan=[];autoStage="manual";if(was)note="已切回手动";return was;}
  function destination(to:Destination,aboard:boolean){
    if(!aboard||!(to in nid)||phase==="fault" ){
      note="此刻不能设置该终点";return false;
    }
    if(phase==="station"&&focusedStop()&&to!=="ridge"){
      if(!operate("resume",aboard))return false;
    }
    const next=pending??(phase==="liftBusy"?"ridge":id),s=next===id?active.view().s:0;
    let found=routeTo(data,next,to,s);
    if(!found&&(phase==="rotaryDocked"||phase==="rotaryBusy"))
      found=routeTo(data,"fanout",to)??routeTo(data,"return",to);
    if(!found){note="当前行车方向无法到达该站";return false;}
    if(id==="ridge"&&to==="ridge"){
      const a=active.view(),ahead=data.stops.ridge-a.s;
      // A late destination request can choose a directed future lap, not cut
      // the currently moving wagon's braking corridor.
      ridgeStopAllowed=ahead>a.v*.32+a.v*a.v/(2*1.12)+.28;
      if(!ridgeStopAllowed){const longer=routeTo(data,id,to,data.stops.ridge+.1);
        if(!longer){note="已过高台停车点";return false;}found.splice(0,found.length,...longer);}
    }
    target=to;plan=found;arrived=null;note="";return true;
  }
  function input(cmd:RailOrder){
    if(cmd==="main"||cmd==="siding")return false;
    if(cmd==="reverse"){
      const s=active.view().s;
      if((phase!=="road"&&phase!=="forkReady"&&phase!=="station")||onDeck()){
        note="机械区内不能倒车";return false;
      }
      if(active.view().direction===1&&!networkBackingCorridor(data,id,s)){
        note="后方是道岔或机械平台 · 不能倒车";return false;
      }
      if(!active.input("reverse")){
        if(active.view().denied==="REVERSE_NOT_CLEAR")note="已到安全倒车边界";
        return false;
      }
      if(phase==="station"||phase==="forkReady"){
        phase="road";arrived=null;wait=0;
      }
      note="";
      return true;
    }
    if(phase==="rotaryDocked"&&cmd==="power"){
      const p=pending?startPort[pending]:null,m=bed.view();
      if(!p||!pending||!bed.lockedAt(p)||!m.held||!bed.fit(m.offset)){
        note="此口仅进场 · 转到可驶离的出口";return false;
      }
      const s=data.handoff+m.offset,from=pose(1),to=data.paths[pending].at(s);
      if(separation(from.position,to.position)>.0015||dot(from.tangent,to.tangent)<.9999){
        faultPose=from;phase="fault";note="接缝未对齐 · 已锁停";return false;
      }
      if(!bed.release(p)||!dock(pending,s,from))return false;
    }
    if(phase!=="road"&&cmd==="power")return false;
    return active.input(cmd);
  }
  function options(){
    if(callCandidate())return [{id:"call-hub",label:"召唤转盘"}];
    if(deckCapture()){
      const turns=[{id:"turn-left",label:"左转"},{id:"turn-right",label:"右转"}];
      if(phase==="rotaryReady")return [...turns,{id:"return",label:"转向归谷站"},{id:"fanout",label:"转向东侧双环"}];
      return turns;
    }
    if(phase==="forkReady")return [{id:"bypass",label:"低环 · 走缓坡"},{id:"toLift",label:"高环 · 升降台"}];
    if(phase==="liftReady")return [{id:"ridge",label:"升至观景高台"}];
    if(phase==="station"&&focusedStop())return [{id:"resume",label:"继续环线"}];
    if(phase==="station"&&id==="return")return [{id:"closure",label:"绕回出发站"}];
    if(phase==="station"&&id==="closure")return [{id:"outbound",label:"再次出发"}];
    return [];
  }
  return {at:pose,step,operate,onDeck,input,updateAuto,cancel,destination,
    view(){
      const o=active.view();
      const d=phase==="rotaryDocked"&&pending?{s:data.handoff+bed.view().offset,prev:data.handoff+bed.view().offset,branch:data.paths[pending].branch}:null;
      return {...o,...d,travelM:travel,tick:o.tick+serial*100000,switchContext:false};
    },
    state(alpha=1){return {id:phase==="rotaryDocked"&&pending?pending:id,phase,note,arrived,target,plan:[...plan],options:options(),
      callPort,callerName:callPort?data.hub.map.get(callPort)?.label??"":null,
      autoStage,backing:networkBackingCorridor(data,id,active.view().s),cycles:{...cycles},hub:bed.view(alpha),lift:lift.view(),stationNames:named,serial,
      fork:fork.view(),forkBusy:phase==="forkSwitch",forkOccupied:(id==="bypass"||id==="toLift")&&
        active.view().s>3.0&&active.view().s<7.2,
      port:endPort[id]??startPort[id]??null};}};
}
