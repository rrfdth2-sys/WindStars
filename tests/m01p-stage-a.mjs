import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {build} from "esbuild";

const digest=x=>createHash("sha256").update(x).digest("hex");
const revisions={v1:"74d49a25ba766f5bd7707c07633c5c4f0fa271ee",v2:"d0ad6c2148abab1c6ea4c286c0a9b258334f84a6"};
const dirs="studio/forge/partner-a/";
export async function stagePartnerA(checkout,archive,version="v1"){
 const sha=revisions[version];assert(sha,"unknown pinned adapter");
 if(!checkout||!archive)throw Error("M01P_A_ROOT and M01P_A_ZIP both required");
 const sourceArchive=digest(readFileSync(archive));
 assert.equal(sourceArchive,"974052ba49b9142f526e1989e7965c32ccba35971f21de227054eeb3e44511b6");
 const git=(...args)=>execFileSync("git",["-C",checkout,...args],{encoding:"utf8"});
 assert.equal(git("rev-parse","HEAD").trim(),sha,"checkout exact A fixture, don't use unverified worktree content");
 const atCommit=name=>git("show",sha+":"+dirs+name);
 const config=JSON.parse(atCommit("m01p-flat-proxy-a.json"));
 const dir=mkdtempSync(join(tmpdir(),"m01p-pinned-a-"));
 try{
  mkdirSync(join(dir,"prototype"));
  for(const file of ["prototype/sim.ts","transport.types.ts"]){
   const input=execFileSync("unzip",["-p",archive,"WindStars_M01_Transit_A/"+file]);
   assert(input.length>500);writeFileSync(join(dir,file),input);
  }
  for(const name of ["m01-transit-a-sim.patch","m01-transit-a-physical.patch",...(version==="v2"?["m01-transit-a-braking-envelope.patch"]:[])]){
   const p=join(dir,name);writeFileSync(p,atCommit(name));
   execFileSync("git",["apply","--check",p],{cwd:dir});
   execFileSync("git",["apply",p],{cwd:dir});
  }
  writeFileSync(join(dir,"contract.mjs"),atCommit("m01p-flat-proxy-contract.mjs"));
  writeFileSync(join(dir,"entry.mjs"),'export {createSim} from "./prototype/sim.ts"; export {validateFlatProxy} from "./contract.mjs";\n');
  const compiled=await build({entryPoints:[join(dir,"entry.mjs")],bundle:true,write:false,platform:"browser",format:"esm",target:"es2022"});
  assert.equal(compiled.outputFiles.length,1);
  const module=compiled.outputFiles[0].text;
  return {config,module,provenance:{controllerA:sha,version,sourceArchive,moduleSha256:digest(module)}};
 }finally{rmSync(dir,{recursive:true,force:true});}
}
