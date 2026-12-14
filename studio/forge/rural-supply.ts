// Read-only Forge preflight for one named open tributary and one inspected rural trough.
// S4 remains the sole field owner. A good head is necessary, never a supply, pump,
// flow credit, pressure network, W11 boundary condition or gameplay permission.
import {check} from "../../src/core/protocol";
import type {ruralSection} from "./rural-section";

type Reach={version:number;id:string;source:string;flowTo:string;points:readonly number[][]};
type Surface=(x:number,z:number,t:number)=>null|{
  body:{id:string;layer:string};surfaceY:number;bedY:number;depth:number;
  current:{x:number;y:number;z:number}
};
type Plot={id:string;at:number[]};
type Trough=ReturnType<typeof ruralSection>;
const valid=(p:readonly number[])=>p.length===3&&p.every(Number.isFinite);
const gap=(p:readonly number[],q:readonly number[])=>Math.hypot(p[0]-q[0],p[2]-q[2]);

export function inspectGravityFeed(reach:Reach,section:Trough,plots:readonly Plot[],
    water:Surface,gravity:number,time_s=0){
  check(reach.version===1&&reach.source==="spring"&&reach.id.length>0&&reach.flowTo.length>0&&
    reach.id!==reach.flowTo&&reach.points.length>=2&&reach.points.length<=4096,"bad source");
  check(Number.isFinite(time_s)&&time_s>=0&&Number.isFinite(gravity)&&gravity>0,"invalid field constants");
  const input=section.inlet,output=section.outlet,invert=input.invert_m,end=output.invert_m;
  const key=section.id.slice(0,-"/reach".length),prefix=key.split("/")[0]+"/";
  check(section.schema==="forge-rural-section/1"&&section.id===key+"/reach"&&
    input.id===key+"/hydrology_inlet"&&output.id===key+"/hydrology_outlet"&&
    valid(invert)&&valid(end)&&Math.abs(gap(invert,end)-section.length_m)<1e-6&&
    section.status==="SHADOW_ONLY"&&section.drop_m>0&&section.grade>0&&
    Math.abs(section.drop_m-section.length_m*section.grade)<1e-6&&
    Math.abs(invert[1]-end[1]-section.drop_m)<1e-6,"invalid inspected trough");
  const ids=new Set<string>();
  const beds=plots.map(({id,at})=>{
    check(id.startsWith(prefix)&&id.endsWith("/hydrology_inlet")&&id!==input.id&&
      !ids.has(id)&&valid(at),"duplicate or invalid plot port");
    ids.add(id);
    return {id,horizontalGap_m:gap(end,at),sensorAboveOutletBed_m:at[1]-end[1],
      waterId:water(at[0],at[2],time_s)?.body.id??null};
  });
  let highest=-Infinity,idealHead=-Infinity,minDepth=Infinity,samples=0,nearest=Infinity;
  let error=0,lowest=Infinity;
  const nodes=[];
  for(let i=1;i<reach.points.length;i++){
    const a=reach.points[i-1],b=reach.points[i],run=gap(a,b);
    check(valid(a)&&valid(b)&&run>.001&&run<=1024&&b[1]<=a[1],"bad creek profile");
    const count=Math.ceil(run/.5);
    check(samples+count<=20000,"survey budget");
    for(let j=i===1?0:1;j<=count;j++){
      const f=j/count,x=a[0]+f*(b[0]-a[0]),z=a[2]+f*(b[2]-a[2]),y=a[1]+f*(b[1]-a[1]);
      const c=water(x,z,time_s);
      const mouth=i===reach.points.length-1&&j===count;
      check(c&&c.body.layer==="L0"&&(c.body.id===reach.id||mouth&&c.body.id===reach.flowTo),
        "missing or unrelated S4 column");
      const speed=Math.hypot(c.current.x,c.current.y,c.current.z);
      check(Number.isFinite(speed)&&Number.isFinite(c.depth)&&c.depth>0&&
        Math.abs(c.surfaceY-y)<=.001&&Math.abs(c.surfaceY-c.bedY-c.depth)<1e-5,"invalid S4 reading");
      error=Math.max(error,Math.abs(c.surfaceY-y));samples++;
      minDepth=Math.min(minDepth,c.depth);
      highest=Math.max(highest,c.surfaceY);lowest=Math.min(lowest,c.surfaceY);
      nearest=Math.min(nearest,gap(invert,[x,y,z]));
      idealHead=Math.max(idealHead,c.surfaceY+speed**2/(2*gravity));
      if(j===0||j===count)nodes.push({id:c.body.id,x,z,water_m:c.surfaceY,bed_m:c.bedY,speed_mps:speed});
    }
  }
  const deficits={freeSurface_m:invert[1]-highest,idealSampleHead_m:invert[1]-idealHead};
  const inlet=water(invert[0],invert[2],time_s),outlet=water(end[0],end[2],time_s);
  const reasons=[];
  if(deficits.freeSurface_m>=0)reasons.push("NO_FREE_SURFACE_HEAD");
  if(deficits.idealSampleHead_m>=0)reasons.push("NO_SAMPLED_HEAD_EVEN_LOSSLESS");
  if(!inlet||inlet.body.layer!=="L0"||inlet.body.id!==reach.id||
      !(inlet.bedY<=invert[1]&&inlet.surfaceY>invert[1]))reasons.push("NO_DIRECT_INLET");
  if(!beds.length||beds.some(b=>b.horizontalGap_m>.001))reasons.push("DISTRIBUTOR_REQUIRED");
  return {schema:"forge-rural-gravity/1",status:reasons.length?"HOLD":"ROUTE_PROOF_REQUIRED",
    mode:"S4_PARAMETRIC_NO_TRANSFER",time_s,source:reach.id,receiving:reach.flowTo,channel:section.id,
    head_m:{highest,lowest,maxSampleLossless:idealHead,invert:invert[1],outletBed:end[1]},
    deficits,nearestSampleXZ_m:nearest,beds,samples,nodes,minDepth_m:minDepth,
    maxDatumError_m:error,inletColumn:inlet?.body.id??null,outletColumn:outlet?.body.id??null,reasons};
}
