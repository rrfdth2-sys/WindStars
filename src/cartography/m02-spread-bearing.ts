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

// A vertical jump in the bearing datum otherwise leaves one tapered opening
// on each side beyond either end of the lower ledge, between adjacent rows.
// Recover the real two vertices used by mountM02Earthwork and return to the
// surveyed ground under the ledge, with 85 mm toe depth on the outer datum.
export function spreadReturns(strips:readonly Course[]){
  return strips.flatMap(base=>{
    const to=base.footingFor;
    if(!to)return [];
    const bed=strips.find(s=>s.id===to.id)!;
    return [0,base.rows.length-1].flatMap(j=>{
      const i=to.startRow+j;
      const above=bed.rows[i],adjacent=bed.rows[i+(j?1:-1)],foot=base.rows[j];
      return (["left","right"] as const).map(label=>{
        const key=label==="left"?"leftGroundY":"rightGroundY";
        const [x,,z]=above[label],[u,,v]=adjacent[label];
        const a=[u,Math.min(adjacent[label][1]-.06,adjacent[key]-.024),v] as const;
        const b=[x,above[key]-.024,z] as const;
        const toe=[x,foot[key]-.085,z] as const;
        if(!(b[1]-toe[1]>.1&&b[1]-toe[1]<=3&&Math.hypot(x-u,z-v)>.05))throw Error("M02 invalid abutment return");
        return {id:base.id,index:i,label,a,b,toe,reverse:(j===0)!==(label==="left")};
      });
    });
  });
}
