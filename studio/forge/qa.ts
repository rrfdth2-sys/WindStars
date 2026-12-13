import type { Built } from "./compile";
import { cellAt } from "../../src/cartography/cells";
import { layout, type Point } from "../../src/cartography/layout";
import { onSpan } from "../../src/cartography/paths";
import { requireApproved } from "../../src/resources/registry";
import { artByKey } from "../../src/resources/e10b-approval";
import { waters } from "../../src/cartography/water/map";

type Level="warning"|"error";
type Issue={level:Level;code:string;id:string;at?:Point};
const finite=(v:number)=>Number.isFinite(v);
export function reviewPlan(work:Built) {
  const areas=work.results.map((r,i)=>{
    const {district:d,terrain:t}=r, authored=work.project.areas[i];
    const issue:Issue[]=r.findings.map(f=>({level:f.level,code:f.code,id:f.item,...(f.at?{at:f.at}:{})}));
    const models=d.features.filter(f=>f.kind==="model");
    let sampled=0, maxDelta=0, wet=0;
    const missing:{id:string;reason:string}[]=[], counts:Record<string,number>=Object.create(null);
    const grades:number[]=[];
    for(const feature of models){
      const asset=requireApproved(feature.model!);
      counts[asset.id]=(counts[asset.id]??0)+1;
      const [x,y,z,l]=feature.points[0];
      if(l==="L0"){
        const floor=t.y(x,z), grade=t.grade(x,z);
        if(!finite(floor)||!finite(grade)){
          missing.push({id:feature.id,reason:"no real terrain sample"}); continue;
        }
        sampled++;
        grades.push(grade);
        maxDelta=Math.max(maxDelta,Math.abs(y-floor));
        if(waters.sample({x,y,z},0,.015)) {
          wet++;
          if(!issue.some(f=>f.id===feature.id&&f.level==="error"))
            issue.push({id:feature.id,code:"QA_WET_DECOR",level:"error",at:feature.points[0]});
        }
      } else if(l==="L-1"||l==="L-2") {
        const cell=cellAt(x,z);
        if(cell&&cell.layer===l&&!!d.caveStudy?.beds.length){sampled++;}
        else missing.push({id:feature.id,reason:"underground feature needs the exact Rapier support test"});
      } else {
        const island=[...layout.features,...d.features].find(f=>f.kind==="island"&&
          f.points[0][3]===l&&Math.hypot(f.points[0][0]-x,f.points[0][2]-z)<(f.width??0)*.8);
        // Known platform location is not evidence of the top-face collision.
        missing.push({id:feature.id,reason:island?"upper deck support needs actual Rapier contact":"no surveyed island for this object"});
      }
    }
    let centerlineSamples=0;
    for(const w of d.ways)for(let j=1;j<w.points.length;j++){
      const [a,b]=[w.points[j-1],w.points[j]];
      const s=onSpan((a[0]+b[0])/2,(a[2]+b[2])/2,a,b);
      if(finite(s.y)&&finite(s.d))centerlineSamples++;
    }
    const resources=[...Object.entries(counts)].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
    if(models.length>8&&resources[0]?.[1]/models.length>.9)
      issue.push({id:d.id,code:"QA_REPETITION",level:"warning"});
    const approved=(d.caveStudy?.dryNooks??[]).map(n=>artByKey(n.asset)?.id??null);
    if(approved.includes(null))issue.push({id:d.id,code:"QA_ASSET",level:"error"});
    const testWindows=["Rapier collider and support","walkable joints / transit","live material / lighting","save and reload"];
    return {area:d.id, sourceBytes:r.audit.sourceBytes, triangles:r.audit.triangles,
      selected:models.length,lights:authored.atmosphere.flatMap(a=>a.lights).length,
      approvedNooks:approved, wet, centerlineSamples, modelsByAsset:resources,
      sampled, missing, maxDelta, maxGrade:grades.length?Math.max(...grades):null, issues:issue,
      runtime:{state:"NOT_RUN",checks:testWindows}};
  });
  const errors=areas.reduce((n,a)=>n+a.issues.filter(i=>i.level==="error").length,0);
  return {schema:"windstars.forge.review.1",state:errors?"REJECTED":"NEEDS_GAME",releaseReady:false,errors,areas};
}
