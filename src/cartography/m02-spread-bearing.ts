import type {EarthStrip} from "./m02-earthwork-mount";
type Course=EarthStrip & {footingFor?:{id:string;startRow:number}};
/** Shared Forge/host acceptance: the upper wall can start above native ground
 * only on a matching physical course, wider on BOTH sides on the same axis.
 * Never synthesize a height from the request, placement or scene visibility. */
export function spreadBearing(strips:readonly Course[]){
  const caps=new Map<string,number>();
  const need=(v:unknown)=>{if(!v)throw Error("M02 unsupported or misaligned spread footing");};
  for(const strip of strips){
    const to=strip.footingFor;
    if(!to)continue;
    const bed=strips.find(x=>x.id===to.id);
    need(bed&&!bed.footingFor&&bed.kind==="formation"&&strip.kind==="formation"&&
      strip.id.startsWith(to.id+".spread.")&&Number.isInteger(to.startRow)&&to.startRow>0&&strip.rows.length>=4&&
      to.startRow+strip.rows.length<bed.rows.length);
    for(const [j,row] of strip.rows.entries()){
      const i=j+to.startRow,top=bed!.rows[i],key=to.id+":"+i;
      const dx=top.left[0]-top.right[0],dz=top.left[2]-top.right[2],len=Math.hypot(dx,dz);
      need(len>=2.7&&!caps.has(key)&&row.left[1]===row.right[1]);
      for(const [name,datum,sign] of [["left","leftGroundY",1],["right","rightGroundY",-1]] as const){
        const ex=row[name][0]-top[name][0],ez=row[name][2]-top[name][2],height=row[name][1];
        need((dx*ex+dz*ez)*sign/len>=.119&&Math.abs(dx*ez-dz*ex)/len<.001&&
          height===top[datum]&&top[name][1]-height>=.15&&top[name][1]-height<=3.0001&&
          height-row[datum]>=.15&&height-row[datum]<=3.0001);
      }
      caps.set(key,row.left[1]);
    }
  }
  return (strip:string,row:number)=>caps.get(strip+":"+row);
}
