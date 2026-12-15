import type {RailVec} from "./rail-line";
export const radial=(yaw:number):RailVec=>[Math.cos(yaw),0,Math.sin(yaw)];
export const plus=(a:RailVec,b:RailVec,n=1):RailVec=>[a[0]+n*b[0],a[1]+n*b[1],a[2]+n*b[2]];
export const separation=(a:RailVec,b:RailVec)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const wrap=(x:number)=>Math.atan2(Math.sin(x),Math.cos(x));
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
    return [r.id,{...r,heading,position}];
  }));
  const ports=[...map.values()];
  if(ports.length!==spec.ports.length||!ports.some(p=>p.role==="in")||!ports.some(p=>p.role==="out"))throw Error("invalid network ports");
  for(const p of ports)for(const q of ports){
    if(p!==q&&separation(p.position,q.position)<2.25)throw Error("rotary sockets overlap");
  }
  return {schema:"windstars.rail.rotary-hub.v1",...spec,ports,map,
    gap(yaw:number,id:string){
      const p=map.get(id);if(!p)return Infinity;
      return separation(plus(spec.center,radial(yaw),(p.role==="in"?-1:1)*spec.radiusM),p.position);
    }};
}
export type RotarySpec=ReturnType<typeof compileRotary>;
export function rotaryBed(spec:RotarySpec,first:string){
  const initial=spec.map.get(first);
  if(!initial||initial.role!=="in")throw Error("rotary initial port");
  let degree=initial.heading,last=degree,from=degree,target=initial,aligned=initial.id;
  let phase:"locked"|"turning"|"latching"|"fault"="locked",age=0,duration=0,held=false,offset=0,denied="";
  const match=(id:string)=>{
    const p=spec.map.get(id);
    return !!p&&Math.abs(wrap(degree-p.heading))<.00262&&spec.gap(degree,id)<.025;
  };
  function begin(id:string,car:{m:number;v:number;contained:boolean}|null){
    const p=spec.map.get(id);
    if(!p||phase!=="locked"||held){denied="ROTARY_BUSY_OR_UNKNOWN";return false;}
    if(car){
      if(p.role!=="out"||!spec.map.get(aligned)||spec.map.get(aligned)?.role!=="in"||!match(aligned)||
        !Number.isFinite(car.v)||Math.abs(car.v)>0.0005||!car.contained||
        !Number.isFinite(car.m)||Math.abs(car.m)>.045||Math.abs(car.m)+1.7>spec.radiusM-.15){
        denied="ROTARY_NOT_CENTERED_OR_WRONG_PORT";return false;
      }
      offset=car.m;held=true;
    }else{
      if(p.role!=="in"){denied="ROTARY_WRONG_EMPTY_PORT";return false;}
      if(match(id)){aligned=id;return true;}
    }
    target=p;from=degree;age=0;duration=1.6+.95*Math.abs(wrap(p.heading-degree));phase="turning";denied="";
    return true;
  }
  function step(dt:number){
    if(!(dt>0&&dt<=1/30))throw Error("rotary fixed step");
    last=degree;
    if(phase==="turning"){
      age=Math.min(duration,age+dt);const t=age/duration;
      degree=from+wrap(target.heading-from)*t*t*(3-2*t);
      if(t>=1){phase="latching";age=0;}
    }else if(phase==="latching"){
      if(!match(target.id)||Math.abs(wrap(degree-last)/dt)>.015){phase="fault";denied="ROTARY_ALIGNMENT_LOST";return;}
      age+=dt;if(age>.24){phase="locked";aligned=target.id;}
    }
  }
  function release(id:string){
    if(!held||phase!=="locked"||aligned!==id||spec.map.get(id)?.role!=="out"||!match(id)){
      denied="ROTARY_WRONG_OR_UNLOCKED_EXIT";return false;
    }
    held=false;denied="";return true;
  }
  return {begin,step,release,
    lockedAt:(id:string)=>phase==="locked"&&id===aligned&&match(id),
    view:(alpha=1)=>{
      const yaw=last+wrap(degree-last)*Math.max(0,Math.min(1,alpha)),dir=radial(yaw);
      return {phase,held,offset,yaw,dir,anchor:plus(spec.center,dir,offset),target:target.id,aligned,
        gapM:spec.gap(yaw,target.id),locked:phase==="locked",denied};
    }};
}
