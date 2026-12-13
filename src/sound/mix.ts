import {AMBIENCE,finite,unit,validatePosition,type AudioFrame,type Mix,type Zone} from './types.js';
export function validateZones(zones:readonly Zone[]):Zone[]{
  const ids=new Set<string>();
  return zones.map(z=>{
    if(!z.id.trim()||ids.has(z.id)||!AMBIENCE.includes(z.kind))throw new Error('invalid/duplicate zone '+z.id);
    ids.add(z.id);validatePosition(z.center);
    if(finite(z.inner,'inner')<0||finite(z.outer,'outer')<=z.inner)throw new RangeError('zone radius');
    return {...z,center:{...z.center},gain:unit(z.gain,'zone gain')};
  });
}
export function attenuation(distance:number,inner:number,outer:number):number{
  if(finite(distance,'distance')<0||finite(inner,'inner')<0||finite(outer,'outer')<=inner)throw new RangeError('attenuation');
  const t=unit((distance-inner)/(outer-inner),'distance ratio');
  return 1-t*t*(3-2*t);
}
export function daylight(hour:number):number {
  const h=((finite(hour,'hour')%24)+24)%24;
  return unit((Math.sin((h-6)*Math.PI/12)+0.15)/0.45,'daylight');
}
/** Pure targets; indoor transition is applied by the backend gain ramps. */
export function computeMix(frame:AudioFrame,zones:readonly Zone[]):Mix{
  validatePosition(frame.position);
  const rain=unit(frame.weather.rain,'rain'),wind=unit(frame.weather.wind,'wind'),day=daylight(frame.hour);
  const mix:Mix={wind:0.08+wind*0.32,rain:0,water:0,forest:0,village:0};
  for(const z of zones){
    const d=Math.hypot(frame.position.x-z.center.x,frame.position.y-z.center.y,frame.position.z-z.center.z);
    mix[z.kind]=Math.max(mix[z.kind],z.gain*attenuation(d,z.inner,z.outer));
  }
  // Rain weather is authoritative, including rain zones; local zone may boost active rain.
  mix.rain=rain*Math.max(0.5,mix.rain);
  mix.forest*= (0.25+0.75*day)*(1-0.35*rain);
  mix.village*=0.2+0.8*day;
  const indoor:Mix={wind:0.18,rain:0.30,water:0.25,forest:0.20,village:0.35};
  for(const id of AMBIENCE)mix[id]=unit(mix[id]*(frame.indoor?indoor[id]:1),'mix');
  // Bound aggregate targets to leave headroom for footsteps.
  const sum=AMBIENCE.reduce((a,id)=>a+mix[id],0);
  if(sum>0.85)for(const id of AMBIENCE)mix[id]*=0.85/sum;
  return mix;
}
