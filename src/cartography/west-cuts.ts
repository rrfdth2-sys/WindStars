// Adapter for the original sectional tunnel (not a new layout or runtime).
// It emits only decorative upper walls, using shared Karst's exact triangles
// and the old longitudinal profile. The old floor, roof, and up-to-2.23 m
// side faces belong to the original mine's collider without reshaping.
import { mineX, sections } from "../world/strata";
import { walkingBand, type Bed, type Study, type WestCut } from "./geology";
import { shapeRock } from "./karst";
import { fitMine } from "./mine-kit";

const authorised = {
  "selenite-fan": { begins: 74, from: 74.65, to: 78.35 },
  "selenite-throat": { begins: 103, from: 103.65, to: 107.35 },
} as const;
export function westProfile(c: WestCut) {
  const b = Object.hasOwn(authorised,c.id) ? authorised[c.id] : undefined;
  if (!b || !Number.isFinite(c.from) || !Number.isFinite(c.to) ||
      c.from < b.from || c.to > b.to || c.to - c.from < .75 ||
      !["karst","stope"].includes(c.profile) ||
      !Number.isFinite(c.relief) || c.relief < 0.05 || c.relief > 1 ||
      (c.frames!==undefined && (!Number.isInteger(c.frames) || c.frames<0 || c.frames>2 || c.profile!=="stope")))
    return;
  const k=sections.findIndex(([d])=>d===b.begins);
  const [a,y,w]=sections[k],
    [end,kY,v]=sections[k+1];
  if(y!==kY || y!==-9.7) return; // never shape a transition or a dry ramp
  return {a,end,y,w,v,ceiling:1};
}
type Profile=NonNullable<ReturnType<typeof westProfile>>;
export const westWidth=(p:Profile,d:number)=>p.w+(p.v-p.w)*(d-p.a)/(p.end-p.a);
const clamp=(t:number,a:number,b:number)=>Math.max(a,Math.min(b,t));

export function buildWest(plan:Study) {
  const trim = new Map<number,WestCut[]>();
  const geo=shapeRock(plan);
  const facets:{id:string;profile:WestCut["profile"];sides:number;frames:number}[]=[];
  const remember=new Set<string>();
  for(const cut of plan.west??[]) {
    const checked=westProfile(cut);
    if(!checked||remember.has(cut.id)||!plan.preserveLegacy)throw Error("未核准的西线干廊");
    const p:Profile=checked;
    remember.add(cut.id);
    if(!trim.has(p.a))trim.set(p.a,[]);
    trim.get(p.a)!.push(cut);
    const bed:Bed={
      target:cut.id,preset:cut.profile==="karst"?"crystal":"abandoned",
      relief:cut.relief,clusters:0,drips:0,shade:0.96,
    };
    const roof = p.ceiling, lower=p.y+walkingBand,
      bay=cut.to-cut.from, n=Math.ceil(bay/.41),
      seed=plan.seed*.002713;
    const rows= [0,.026,.071,.126,.183,.264,.36,.466,.6,.77,1];
    for(const sign of [-1,1]) {
      geo.measuredWall(roof-p.y);
      function point(j:number,k:number) {
        const t=j/n,d=cut.from+t*bay, r=rows[k];
        const width=westWidth(p,d);
        // Fixed room lip, floor-independent wall waveform; exact shared
        // perimeter. None of the low player capsule can reach these points.
        const taper=Math.sin(t*Math.PI);
        const atPlane= k===0 || k===rows.length-1 || j===0 || j===n;
        const h=lower+r*(roof-lower);
        if(atPlane)return [mineX+width*sign,h,-d];
        const v = Math.sin(d*2.38 + seed*0.89 + sign*0.91 + r*7.81);
        const f = Math.sin(d*3.98 + seed*1.21 - sign*0.87 - r*24.71);
        let relief;
        if(cut.profile==="karst") {
          const shoulder=Math.sin(Math.PI*(r**.62));
          const rib=Math.cos(d*1.54 + sign*.74 + seed*.61 - r*7.55);
          relief=clamp(0.32+shoulder*(.48+.46*rib)+.17*v+.09*f,-.08,1.4)*taper;
        } else {
          const banc = [0,.09,.13,.11,.68,.25,.61,.18,.57,.28,0][k];
          const fractures = (j%5===1 || j%5===2 ? .42 : -.02) *
            Math.sin(Math.PI*r**.41);
          relief=clamp(banc+fractures+v*.13+f*.087,-.06,1.04)*taper;
        }
        const rise=(.065*v+.029*f)*taper*Math.sin(r*Math.PI);
        return [mineX+sign*(width-relief*cut.relief),h+rise,-d];
      }
      for(let j=1;j<=n;j++) {
        for(let k=1;k<rows.length;k++) {
          const pts=[point(j-1,k-1),point(j,k-1),point(j,k),point(j-1,k)];
          const band=cut.profile==="karst"?.85+.25*Math.cos(k*1.47+j*.42):
            (k===3||k===6||k===9)?.54:.99+Math.sin(j*.88+k*.78)*.18;
          geo.patch(sign===1?pts:pts.reverse(),bed,1,band);
        }
      }
      if(cut.profile==="karst"){
        // Triangular, hanging fault crowns near the walls, not decorations
        // placed in the old corridor. Rooted on the actual generated sheet.
        for(let j=2;j<n-1;j+=2) {
          const root=point(j,7);
          const len=.57+.27*Math.sin(seed+j*1.72+sign*.89);
          geo.rockTip(root,[-sign*.22,-len,.09*Math.sin(j*2)],.11+.14*Math.abs(Math.sin(seed+j)),bed,j*7+sign,p.y);
        }
      }
    }
    const frames=cut.frames??0;
    for(let n=1;n<=frames;n++){
      const d=cut.from+n*bay/(frames+1), width=westWidth(p,d);
      fitMine({id:cut.id+"-brace-"+n,kind:"brace",along:"z",at:[mineX,-d],span:width*2-.52},p.y,bed,{
        face:(p,tag,tint)=>geo.fixedPatches.face(p,tag,tint,bed),
        glow:geo.fixedPatches.glaze,
        ore:(a,v,r,i)=>geo.fixedPatches.ore(a,v,r,i,bed),
      },true);
      geo.addFrame();
    }
    facets.push({id:cut.id,profile:cut.profile,sides:n*20*2,frames});
  }
  const packet=geo.finish();
  if(packet.indices.length>18000)throw Error("西线生成器超出 6,000 三角面预算");
  return { packet:{...packet,stats:{...packet.stats,west:facets}}, trim };
}
