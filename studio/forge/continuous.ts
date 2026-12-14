import { cellAt } from "../../src/cartography/cells";
import { check } from "../../src/core/protocol";
import { g03Areas, sceneArea, sceneArgs } from "./scenes";
import type { Project } from "./spec";
import type { RockPocket } from "../../src/cartography/regional-rock";
type Own=Readonly<Record<string,string>>;
type Raw=Record<string,unknown>;
function fields(value:unknown,keys:string[]):Raw {
  check(value&&typeof value==="object"&&!Array.isArray(value)&&Object.keys(value).every(k=>keys.includes(k)),"未知连续生产字段");
  return value as Raw;
}
export function applyContinuous(base:Project,raw:unknown,prior:Own={}) {
  const spec=fields(raw,["kind","area","segments"]);
  check(spec.kind==="continuous-host-v1"&&typeof spec.area==="string"&&Array.isArray(spec.segments)&&
    spec.segments.length>0&&spec.segments.length<=8,"连续生产需要 1–8 段及现有合立工程 ID");
  const project=structuredClone(base), a=project.areas.find(a=>a.id===spec.area);
  check(a?.caveStudy?.production,"仅允许原有经勘合立工程，不能另造旧世界");
  const parts=a!.caveStudy!.production!, ownership={...prior};
  const report:{id:string;source:"G03"|"G04";target:string;state:"applied"|"unchanged";configBytes:number;held:number}[]=[];
  const any=new Set();
  for(const value of spec.segments as unknown[]){
    const s=fields(value,["source","recipe"]);
    check(s.source==="G03"||s.source==="G04","只允许已接入 G03/G04 原件契约");
    const source=s.source as "G03"|"G04";
    if(source==="G03"){
      const task=s.recipe as {params?:{start?:number[];end?:number[];layer?:string}};
      const params=task?.params;
      check(params&&[params.start,params.end].every(x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite)), "G03 连续矿段需要旧 3D 起止点");
      const start=params!.start!,end=params!.end!,host=cellAt(start[0],start[2]);
      const metres=Math.hypot(end[0]-start[0],end[2]-start[2]);
      check(host&&metres>2&&metres<=26,"G03 连续矿段长度或宿主不符");
      const sampleCount=Math.ceil(metres*2);
      for(let i=0;i<=sampleCount;i++){
        const t=i/sampleCount, [x,y,z]=start.map((v,n)=>v+(end[n]-v)*t), cell=cellAt(x,z);
        check(cell?.id===host!.id&&cell?.layer===params!.layer&&!cell?.open&&!cell?.shaft&&!cell?.exit&&
          Math.abs(cell!.floor(x,z)-y)<.25,"G03 矿道中途离开旧层、旧干路或实际坡面");
      }
    }else{
      const q=sceneArgs(s.recipe), [x,y,z]=q.center, cell=cellAt(x,z);
      check(cell&&!cell.open&&!cell.shaft&&!cell.exit&&Math.abs(cell.floor(x,z)-y)<.16,"G04 连续岩壳坐标必须落在已勘旧地板");
    }
    const made=source==="G03"?g03Areas({tasks:[s.recipe]}):sceneArea(sceneArgs(s.recipe));
    const areas="area" in made?[made.area]:made.areas, region=areas[0]?.caveStudy?.regional;
    check(areas.length===1&&region?.cuts.length===1,"当前只组合已勘旱矿道和天然岩壳");
    const gen=region!.cuts[0], id=areas[0].id;
    check(!any.has(id),"连续配方 ID 重复");any.add(id);
    const other=parts.flatMap(p=>p.caveStudy?.regional?.cuts??[]).filter(c=>c.target===gen.target);
    check(other.length===1&&other[0].profile===gen.profile&&gen.profile!=="erosion","生成轮廓必须匹配原旱岩壳，不能替换水洞或移动路网");
    const host=other[0], [a0,b0,c0,d0]=host.box,[a1,b1,c1,d1]=gen.box;
    const box:RockPocket["box"]=[Math.max(a0,a1),Math.min(b0,b1),Math.max(c0,c1),Math.min(d0,d1)];
    check(box[1]-box[0]>=5&&box[3]-box[2]>=5,"配方在原岩壳内的有效交集不足");
    const key=gen.target+":"+id;
    const pocket={id,box,relief:gen.relief,seed:areas[0].seed};
    const expected=JSON.stringify(pocket), i=host.pockets?.findIndex(p=>p.id===id)??-1;
    const existing=i>=0?JSON.stringify(host.pockets![i]):undefined;
    if(existing!==expected){
      check(existing===undefined||existing===prior[key],"保留工坊后续人工修正，旧配方不匹配");
      host.pockets??=[];
      if(i<0)host.pockets.push(pocket);else host.pockets[i]=pocket;
    }
    ownership[key]=expected;
    report.push({id,source,target:gen.target,state:existing===expected?"unchanged":"applied",
      configBytes:new TextEncoder().encode(JSON.stringify(s.recipe)).length,held:made.held.length});
  }
  return {project,ownership,report,area:a!.id};
}
