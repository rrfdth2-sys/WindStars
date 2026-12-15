import type {RailVec} from "./rail-line";
export const radial=(yaw:number):RailVec=>[Math.cos(yaw),0,Math.sin(yaw)];
export const plus=(a:RailVec,b:RailVec,n=1):RailVec=>[a[0]+n*b[0],a[1]+n*b[1],a[2]+n*b[2]];
export const separation=(a:RailVec,b:RailVec)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const wrap=(x:number)=>Math.atan2(Math.sin(x),Math.cos(x));
const positive=(x:number)=>((x%(2*Math.PI))+2*Math.PI)%(2*Math.PI);
const radiusOfCar=(m:number)=>Math.hypot(Math.abs(m)+1.70,1.145);
type PortInput={id:string;label:string;outwardDeg:number;role:"in"|"out"};
type Spec={center:RailVec;radiusM:number;ports:PortInput[]};
export function compileRotary(spec:Spec){
  if(spec.center.length!==3||!spec.center.every(Number.isFinite)||!(spec.radiusM>=4&&spec.radiusM<=9)||
    spec.ports.length<2||spec.ports.length>5)throw Error("rail hub dimensions");
  const map=new Map(spec.ports.map(r=>{
    if(!/^[a-z][a-z-]+$/.test(r.id)||!r.label||!Number.isFinite(r.outwardDeg)||!["in","out"].includes(r.role))
      throw Error("rail hub port contract");
    const ray=radial(r.outwardDeg*Math.PI/180),position=plus(spec.center,ray,spec.radiusM);
    const heading=wrap(r.outwardDeg*Math.PI/180+(r.role==="in"?Math.PI:0));
    return [r.id,{...r,heading,outward:wrap(r.outwardDeg*Math.PI/180),position}];
  }));
  const ports=[...map.values()];
  if(ports.length!==spec.ports.length||!ports.some(p=>p.role==="in")||!ports.some(p=>p.role==="out"))throw Error("invalid network ports");
  for(const p of ports)for(const q of ports){
    if(p!==q&&separation(p.position,q.position)<2.25)throw Error("rotary sockets overlap");
  }
  return {schema:"windstars.rail.rotary-hub.v1",...spec,ports,map,
    gap(yaw:number,id:string,noseOut=false){
      const p=map.get(id);if(!p)return Infinity;
      return separation(plus(spec.center,radial(yaw),(p.role==="in"&&!noseOut?-1:1)*spec.radiusM),p.position);
    }};
}
export type RotarySpec=ReturnType<typeof compileRotary>;
export function rotaryBed(spec:RotarySpec,first:string){
  const initial=spec.map.get(first);
  if(!initial||initial.role!=="in")throw Error("rotary initial port");
  let degree=initial.heading,last=degree,from=degree,delta=0,target=initial,aligned=initial.id;
  let phase:"locked"|"turning"|"latching"|"fault"="locked",age=0,duration=0,held=false,offset=0,denied="";
  let alignedNoseOut=false,targetNoseOut=false,turnSign:1|-1|0=0;
  const sequence=[...spec.ports].sort((a,b)=>positive(a.outward)-positive(b.outward));
  const fit=(m:number)=>Number.isFinite(m)&&radiusOfCar(m)<=spec.radiusM-.15;
  const match=(id:string,noseOut=id===aligned?alignedNoseOut:targetNoseOut)=>{
    const p=spec.map.get(id);
    return !!p&&Math.abs(wrap(degree-(noseOut?p.outward:p.heading)))<.00262&&spec.gap(degree,id,noseOut)<.025;
  };
  type Capture={m:number;v:number;contained:boolean;fromOutgoing?:boolean;};
  function begin(id:string,car:Capture|null,relative:1|-1|0=0){
    const p=spec.map.get(id),current=spec.map.get(aligned);
    if(!p||!current||phase!=="locked"){denied="ROTARY_BUSY_OR_UNKNOWN";return false;}
    const noseOut=relative!==0||p.role==="out";
    if(car){
      const validSource=match(aligned)&&
        (held?Math.abs(car.m-offset)<=.0015:current.role==="in"?Math.abs(car.m)<=.045:car.fromOutgoing===true);
      if(!validSource||(!relative&&p.role!=="out")||!Number.isFinite(car.v)||Math.abs(car.v)>.0005||
        !car.contained||!fit(car.m)){
        denied="ROTARY_NOT_CENTERED_OR_WRONG_PORT";return false;
      }
      const nextYaw=noseOut?p.outward:p.heading;
      if(Math.abs(wrap(nextYaw-degree))<.00262){denied="ROTARY_ALREADY_ALIGNED";return false;}
      if(!held)offset=car.m;
      held=true;
    }else{
      if(held||p.role!=="in"||relative){denied="ROTARY_WRONG_EMPTY_PORT";return false;}
      if(match(id,false)){aligned=id;alignedNoseOut=false;return true;}
    }
    const d=wrap((noseOut?p.outward:p.heading)-degree);
    delta=relative===1?positive(d):relative===-1?-positive(-d):d;
    target=p;targetNoseOut=noseOut;turnSign=relative;from=degree;
    age=0;duration=1.35+.96*Math.abs(delta);phase="turning";denied="";
    return true;
  }
  function adjacent(dir:1|-1){
    return [...sequence].map(p=>({p,sweep:positive(dir*(p.outward-degree))}))
      .filter(x=>x.sweep>.005&&x.sweep<2*Math.PI-.005).sort((a,b)=>a.sweep-b.sweep)[0]?.p;
  }
  function step(dt:number){
    if(!(dt>0&&dt<=1/30))throw Error("rotary fixed step");
    last=degree;
    if(phase==="turning"){
      age=Math.min(duration,age+dt);const t=age/duration;
      degree=from+delta*t*t*(3-2*t);
      if(t>=1){phase="latching";age=0;}
    }else if(phase==="latching"){
      if(!match(target.id,targetNoseOut)||Math.abs(wrap(degree-last)/dt)>.015){phase="fault";denied="ROTARY_ALIGNMENT_LOST";return;}
      age+=dt;if(age>.24){phase="locked";aligned=target.id;alignedNoseOut=targetNoseOut;}
    }
  }
  const gateOpen=()=>phase==="locked"&&match(aligned)&&!(spec.map.get(aligned)?.role==="in"&&alignedNoseOut);
  function release(id:string){
    if(!held||!gateOpen()||aligned!==id||spec.map.get(id)?.role!=="out"){
      denied="ROTARY_WRONG_OR_UNLOCKED_EXIT";return false;
    }
    held=false;denied="";return true;
  }
  return {begin,adjacent,fit,step,release,
    lockedAt:(id:string)=>gateOpen()&&id===aligned,
    alignedAt:(id:string)=>phase==="locked"&&id===aligned&&match(id),
    view:(alpha=1)=>{
      const yaw=last+wrap(degree-last)*Math.max(0,Math.min(1,alpha)),dir=radial(yaw);
      return {phase,held,offset,yaw,dir,anchor:plus(spec.center,dir,offset),target:target.id,aligned,
        gapM:spec.gap(yaw,target.id,targetNoseOut),noseOut:targetNoseOut,
        ordinal:sequence.findIndex(p=>p.id===aligned)+1,portCount:sequence.length,
        alignedRole:spec.map.get(aligned)!.role,gateOpen:gateOpen(),turnSign,locked:phase==="locked",denied};
    }};
}
