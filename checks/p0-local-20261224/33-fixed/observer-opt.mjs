// Test-only. Installed on identical P0-32 source overlays.
import fs from "node:fs";
import {resolve} from "node:path";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const w=resolve("checks/p0/work/33-fixed"),s=resolve(w,"source");
const get=k=>fs.readFileSync(k,"utf8"),hash=x=>createHash("sha256").update(x).digest("hex");
const {inputs}=JSON.parse(get(resolve(w,"before.json"))),delta={};
const B=process.argv[2]==="opt",A=B?JSON.parse(get(resolve(w,"audit.json"))):{};
const changes=B?JSON.parse(get(resolve(w,"runtime.json"))):{};
function mutate(k,op){
 const p=resolve(s,k),before=inputs[k]??null;
 if(B&&A[k])assert.equal(hash(get(p)),A[k].after);
 else if(before)assert.equal(hash(get(p)),before);
 else assert(!fs.existsSync(p));
 if(!changes[k]&&B){delta[k]=A[k];return}
 let src=changes[k]?get(resolve(w,"runtime",k)):before?get(p):"";
 const change=(a,b)=>{assert.equal(src.split(a).length,2,k+" "+a);src=src.replace(a,b);};
 const res=op(change,src);if(typeof res==="string")src=res;
 if(!B&&before){
   const original=resolve(w,"meter-base",k);fs.mkdirSync(resolve(original,".."),{recursive:true});fs.writeFileSync(original,get(p),{flag:"wx"});
 }
 fs.writeFileSync(p,src);delta[k]={before,after:hash(src)};
}
mutate("src/world/p0-33-shadow.ts",()=>get(resolve(w,"shadow.ts")));
mutate("src/world/p0-clock.ts",r=>r("t32={step:0,","t32={step:0,rail:0,observe:0,reads:0,pose:0,poseSave:0,"));
mutate("src/world/dock-sweep.ts",r=>r('  Object.defineProperty(canvas,"__p0DockSweepRead",','  Object.defineProperty(canvas,"__p33ParkedHandles",{value:()=>Array.from(parked.keys())});\n  Object.defineProperty(canvas,"__p0DockSweepRead",'));
mutate("src/world/solver-regions.ts",r=>{
 r('import {t32} from "./p0-clock";','import {t32} from "./p0-clock";\nimport {inspect33} from "./p0-33-shadow";');
 r("  const handles:number[]=[];",'  const handles:number[]=[];\n  Object.defineProperty(canvas,"__p33Shadow",{value:()=>inspect33(canvas,w,handles)});');
});
mutate("src/world/local-index.ts",r=>r("  function poses(save:boolean) {",`  function poses(save:boolean){
    const start=performance.now();
    try{return posesCore(save)}finally{if(save)t32.poseSave+=performance.now()-start;else t32.pose+=performance.now()-start;}
  }
  function posesCore(save:boolean) {`));
mutate("src/main.ts",r=>{
 r('import {createFullWorldPerf}', 'import {t32} from "./world/p0-clock";\nimport {createFullWorldPerf}');
 r("    const transported=rail?.tick(dt);","    const start33=performance.now();const transported=rail?.tick(dt);t32.rail+=performance.now()-start33;");
});
mutate("src/cartography/m02-s43-carrier.ts",r=>{
 r('import { markSteel }','import {t32} from "../world/p0-clock";\nimport { markSteel }');
 r('   const settled=index!==null&&(repeat||','   if(repeat)(t32 as any).poseAvoided=((t32 as any).poseAvoided??0)+1;\n   const settled=index!==null&&(repeat||');
 r(' function observe():S43Observation{',` function observe():S43Observation{
   const start=performance.now();t32.reads++;
   try{return read33()}finally{t32.observe+=performance.now()-start}
 }
 function read33():S43Observation{`);
});
for(const k of Object.keys(changes))if(!delta[k])mutate(k,()=>{});
const out=JSON.stringify(delta,null,2)+"\n";
if(!B)fs.writeFileSync(resolve(w,"audit.json"),out,{flag:"wx"});
fs.writeFileSync(resolve(w,"delta.json"),out,{flag:B?"w":"wx"});console.log(hash(out));
