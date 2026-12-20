// The only filesystem operation available to a G03 review writer is a NEW
// candidate in its dedicated root. There is no official-file option and no
// non-strict mode. Existing forge promotion has its own live-receipt gate.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync,lstatSync,existsSync,readFileSync,writeFileSync,fsyncSync,openSync,closeSync,renameSync,unlinkSync,rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { loadForge } from "./forge-loader.mjs";
import { digest } from "./forge.mjs";
const read=p=>JSON.parse(readFileSync(p,"utf8"));
const fmt=a=>JSON.stringify(a,null,2)+"\n";
const tree=(base,parts)=>{
  let dest=resolve(base);
  assert(lstatSync(dest).isDirectory()&&!lstatSync(dest).isSymbolicLink(),"workspace is not a real directory");
  for(const k of parts){
    dest=join(dest,k);
    try { mkdirSync(dest,{mode:0o700}); }
    catch(e){if(e.code!=="EEXIST")throw e;}
    const s=lstatSync(dest);
    assert(s.isDirectory()&&!s.isSymbolicLink(),"review directories cannot be aliases or links");
  }
  return dest;
};
function writeExactly(filename,bytes){
  const f=openSync(filename,"wx",0o600);
  try {writeFileSync(f,bytes,"utf8");fsyncSync(f);}
  finally{closeSync(f);}
}
const fsyncDirectory=p=>{const f=openSync(p,"r");try{fsyncSync(f);}finally{closeSync(f);}};
export function candidate(name,records,cwd=process.cwd()){
  assert(typeof name==="string"&&/^[a-z][a-z0-9-]{0,48}$/.test(name),"review id is not a filename or path");
  assert(records&&Object.keys(records).length&&Object.keys(records).every(k=>
    ["review.json","project.candidate.json","districts.candidate.json"].includes(k)&&typeof records[k]==="string"),"unknown review file");
  const root=tree(cwd,[".studio-build","scene-reviews"]),
    out=join(root,name), lock=join(root,"."+name+".lock");
  const fd=openSync(lock,"wx",0o600);
  let tmp;
  try {
    if(existsSync(out)){
      const dir=lstatSync(out);
      assert(dir.isDirectory()&&!dir.isSymbolicLink(),"candidate cannot follow a link");
      for(const [k,v] of Object.entries(records)){
        const path=join(out,k), st=lstatSync(path);
        assert(st.isFile()&&!st.isSymbolicLink()&&st.nlink===1&&readFileSync(path,"utf8")===v,"candidate id already holds different bytes");
      }
      return {out,state:"UNCHANGED"};
    }
    tmp=mkdtempSync(join(root,".pending-"));
    for(const [k,v] of Object.entries(records))writeExactly(join(tmp,k),v);
    fsyncDirectory(tmp);
    renameSync(tmp,out);
    tmp=undefined;
    fsyncDirectory(root);
    return {out,state:"WRITTEN"};
  } finally {if(tmp)rmSync(tmp,{recursive:true});closeSync(fd);unlinkSync(lock);}
}
const blankProject=()=>({schema:2,world:"windstars",prefabs:[],areas:[]});
async function reviewState(project,name,extra={}) {
  const { compiler,layout }=await loadForge(),
    { reviewPlan }=await loadForge("/studio/forge/qa.ts"),
    job=compiler()(project);
  const qa=reviewPlan(job);
  const report={...qa,...extra,base:digest(layout),project:digest(job.project),districts:digest(job.districts),
    title:"隔离候选：不能作正式输入、热装，或替代真实试走回执"};
  const files={"review.json":fmt(report)};
  if(!qa.errors){
    files["project.candidate.json"]=fmt(job.project);
    files["districts.candidate.json"]=fmt(job.districts);
  }
  return {...candidate(name,files),report};
}
export function sceneReview(path,name){
  assert(typeof path==="string"&&name,"scene-review requires project.json and a new review-id");
  return reviewState(read(path),name);
}
export async function scenePlan(base,plan,reviewName,oldPlan){
  const {applySceneBatch}=await loadForge("/studio/forge/scenes.ts");
  const input=base==="-"?blankProject():read(base);
  const old=oldPlan?applySceneBatch(blankProject(),read(oldPlan)).ownership:{};
  const run=applySceneBatch(input,read(plan),old);
  return reviewState(run.project,reviewName,{held:run.held,areasRequested:[...run.affected,...run.unchanged]});
}

export async function continuousPlan(base,plan,reviewName,oldPlan){
  const {applyContinuous}=await loadForge("/studio/forge/continuous.ts");
  const {parseProject}=await loadForge();
  const input=parseProject(read(base));
  const old=oldPlan?applyContinuous(input,read(oldPlan)).ownership:{};
  const run=applyContinuous(input,read(plan),old);
  return reviewState(run.project,reviewName,{area:run.area,segments:run.report});
}
