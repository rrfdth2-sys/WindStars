import type {RailLine} from "./rail-line";

export const cruiseMinMps=.5;
export const cruiseBaseMps=3.1;
export const cruiseSurfaceMps=5.2;

export function speedChoice(value:number,upper:number,fallback:number){
  return Number.isFinite(value)
    ?Math.max(cruiseMinMps,Math.min(upper,Math.round(value*10)/10)):fallback;
}

/** Uses compiled edge geometry and brings braking forward to an upcoming
 * slower edge. This is a demand envelope, not movement or an authority grant. */
export function railSpeedEnvelope(lane:RailLine["routes"]["main"],s:number,direction:1|-1,upper:number){
  let limit=upper;
  for(const edge of lane.edges){
    if(direction>0&&edge.s1<s-1.7||direction<0&&edge.s0>s+1.7)continue;
    const distance=Math.max(0,direction>0?edge.s0-s-1.7:s-edge.s1-1.7);
    const geometry=Math.min(upper,edge.radius===null?upper:Math.sqrt(edge.radius*1.55),
      edge.grade>.10?2.6:edge.grade>.06?3.5:upper,Math.abs(edge.bankDeg)>12?3.1:upper);
    limit=Math.min(limit,Math.sqrt(geometry*geometry+2*.85*Math.max(0,distance-upper*.35)));
  }
  return limit;
}
