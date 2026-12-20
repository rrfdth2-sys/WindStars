// Scoped rendering repair for a genuinely dry, existing portal in a selected
// regional preview. The stock lake quad covers the world; through portals it
// can obscure the real open sky when viewed from below. Verify the terrain
// bed first, then remove only those authored, invalid screen fragments.
import { Mesh,ShaderMaterial,type Scene } from "three";
import { cellAt } from "./cells";
import type { RegionalPlan } from "./regional-rock";
import type { Point } from "./layout";
import { mineX } from "../world/strata";
import { hostWestSegments,westSection } from "./west-sweep";
import type { WestBand } from "./geology";
import { baseWater,surveyedBed,waters } from "./water/map";
import original from "./world.json";
type P={x:number;y:number;z:number};
type Run=[x:number,from:number,to:number];
type Lake=NonNullable<ReturnType<typeof lookupLake>>;
const lookupLake=()=>baseWater.bodies.find(w=>w.id==="moon-lake");
function dryRuns(lake:Lake,minX:number,maxX:number,minZ:number,maxZ:number): Run[]{
  const yLake=lake.points[0][1];
  const runs:Run[]=[];
  for(let x=minX;x<maxX;x++){
    let row:Run|undefined;
    for(let z=minZ;z<maxZ;z++){
      let dry=true;
      for(const [u,v] of [[0,0],[0,1],[.5,.5],[1,0],[1,1]]){
        const bed=surveyedBed(lake,x+u,z+v);
        if(bed===undefined||bed<yLake+.38 ||
          waters.sample({x:x+u,y:yLake-.05,z:z+v},0,.08))dry=false;
      }
      if(dry){
        if(row&&row[2]===z)row[2]=z+1;
        else{row=[x,z,z+1];runs.push(row)}
      } else row=undefined;
    }
  }
  return runs;
}

export function portalSurvey(plan:RegionalPlan) {
  const cut=plan.cuts.find(c=>c.profile==="karst"&&original.features.some(f=>f.id===c.target&&f.kind==="portal"));
  const portal=cut&&original.features.find(f=>f.id===cut.target&&f.kind==="portal");
  const lake=baseWater.bodies.find(w=>w.id==="moon-lake");
  if(!cut||!portal||!lake)return;
  const points=portal.points as Point[];
  const [head]=points, tail=points.at(-1)!, r=(portal.width??4)*.5;
  const yLake=lake.points[0][1];
  const dx=tail[0]-head[0],dz=tail[2]-head[2],len=Math.hypot(dx,dz)||1;
  const minX=Math.floor(Math.min(head[0],tail[0])-r),maxX=Math.ceil(Math.max(head[0],tail[0])+r);
  const minZ=Math.floor(Math.min(head[2],tail[2])-r),maxZ=Math.ceil(Math.max(head[2],tail[2])+r);
  const runs=dryRuns(lake,minX,maxX,minZ,maxZ);
  if(!runs.length)return;
  const allowed=(cam:P)=>{
    const [a,b,u,v]=cut.box, cell=cellAt(cam.x,cam.z);
    if(cam.y>=yLake-.24 || cam.x<a+.04||cam.x>b-.04||cam.z<u+.04||cam.z>v-.04 ||
       cell?.id!==portal.id || cell.open||cell.shaft)return false;
    const floor=cell.floor(cam.x,cam.z);
    return cam.y>floor+.15 && cam.y<floor+cell.height-.07 &&
      !waters.sample(cam,0,.12);
  };
  const blocks=(cam:P,at:P)=>allowed(cam) && Math.abs(at.y-yLake)<.085 &&
    (at.x-cam.x)*dx+(at.z-cam.z)*dz>0 &&
    runs.some(([x,a,b])=>at.x>=x&&at.x<x+1&&at.z>=a&&at.z<b);
  const css=(n:number)=>n.toFixed(4);
  const mask=runs.map(([x,a,b])=>
    `(p.x>=${css(x)}&&p.x<${css(x+1)}&&p.z>=${css(a)}&&p.z<${css(b)})`
  ).join("\n  || ");
  const shader=`
uniform float s6bDryPortalCamera;
bool s6bDryPortalWater(vec3 p){
  if(s6bDryPortalCamera<.5 || abs(p.y-${css(yLake)})>=.085 ||
     dot(p.xz-cameraPosition.xz,vec2(${css(dx/len)},${css(dz/len)}))<=0.)return false;
  return ${mask};
}`;
  return {allowed,blocks,runs,shader,portal:portal.id};
}

export function clearDryPortalView(scene:Scene,plan:RegionalPlan){
  const gate=portalSurvey(plan);
  if(!gate)return;
  const lake=scene.getObjectByName("s4/lake-and-river");
  if(!(lake instanceof Mesh)||!(lake.material instanceof ShaderMaterial))
    throw Error("portal preview requires existing S4 water");
  const mat=lake.material,prev=lake.onBeforeRender;
  const marker="void main(){";
  if(!mat.fragmentShader.includes(marker))throw Error("cannot find original S4 fragment entry");
  const camera={value:0};
  mat.fragmentShader=mat.fragmentShader.replace(marker,gate.shader+"\n"+marker+"\nif(s6bDryPortalWater(w))discard;\n");
  mat.uniforms.s6bDryPortalCamera=camera;
  mat.userData.s6bDryPortal=gate.portal;
  lake.onBeforeRender=function(...args){
    prev.apply(this,args);
    camera.value=Number(gate.allowed(args[2].position));
    mat.uniformsNeedUpdate=true;
  };
  mat.needsUpdate=true;
}

export function westApproachSurvey(bands:WestBand[]){
  const cut=bands.find(x=>x.id==="low-adit"), lake=lookupLake();
  if(!cut||!lake)return;
  const runs=dryRuns(lake,mineX-10,mineX+10,-96,-58);
  if(!runs.length)return;
  const yLake=lake.points[0][1];
  const cameraIn=(cam:P)=>{
    const d=-cam.z, sample=westSection(d), segment=hostWestSegments.find(s=>d>=s.a&&d<=s.b);
    if(!segment||!sample||d<=cut.from+.065||d>=cut.to-.065||cam.y>=yLake-.24||
      Math.abs(cam.x-mineX)>=sample.width-.04||cam.y<=sample.floor+.18)return false;
    const top=segment.H+(segment.K-segment.H)*(d-segment.a)/(segment.b-segment.a);
    return cam.y<top-.04&&!waters.sample(cam,0,.1);
  };
  const blocks=(cam:P,at:P)=>cameraIn(cam)&&at.z<cam.z&&Math.abs(at.y-yLake)<.085&&
    runs.some(([x,a,b])=>at.x>=x&&at.x<x+1&&at.z>=a&&at.z<b);
  const num=(x:number)=>x.toFixed(4);
  const mask=runs.map(([x,a,b])=>`(p.x>=${num(x)}&&p.x<${num(x+1)}&&p.z>=${num(a)}&&p.z<${num(b)})`).join("\n  || ");
  const shader=`
uniform float s6bWestApproachCamera;
bool s6bWestApproachWater(vec3 p){
  if(s6bWestApproachCamera<.5 || abs(p.y-${num(yLake)})>=.085 || p.z>=cameraPosition.z)return false;
  return ${mask};
}`;
  return {cameraIn,runs,blocks,shader};
}
export function clearWestApproachView(scene:Scene,bands:WestBand[]){
  const gate=westApproachSurvey(bands);
  if(!gate)return;
  const lake=scene.getObjectByName("s4/lake-and-river");
  if(!(lake instanceof Mesh)||!(lake.material instanceof ShaderMaterial))throw Error("West approach requires original S4 water");
  const mat=lake.material,prev=lake.onBeforeRender;
  const marker="void main(){";
  if(!mat.fragmentShader.includes(marker))throw Error("Cannot find S4 water profile");
  const camera={value:0};
  mat.fragmentShader=mat.fragmentShader.replace(marker,gate.shader+"\n"+marker+"\nif(s6bWestApproachWater(w))discard;\n");
  mat.uniforms.s6bWestApproachCamera=camera;
  mat.userData.s6bWestApproach=true;
  lake.onBeforeRender=function(...args){
    prev.apply(this,args);
    camera.value=Number(gate.cameraIn(args[2].position));
    mat.uniformsNeedUpdate=true;
  };
  mat.needsUpdate=true;
}
