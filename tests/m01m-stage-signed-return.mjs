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
export async function stagePartnerA(checkout,archive,returnPatch,returnConfig){
 const version="v2";
 const sha=revisions[version];assert(sha,"unknown pinned adapter");
 if(!checkout||!archive)throw Error("M01P_A_ROOT and M01P_A_ZIP both required");
 const sourceArchive=digest(readFileSync(archive));
 assert.equal(sourceArchive,"974052ba49b9142f526e1989e7965c32ccba35971f21de227054eeb3e44511b6");
 const exact=(arg,expected)=>{
  assert.equal(execFileSync("git",["hash-object",arg],{encoding:"utf8"}).trim(),expected);
  return readFileSync(arg);
 };
 const config=JSON.parse(exact(returnConfig,"7f113fc0b529622ec1ec7aa4557c63e49fec338b"));
 const baseHashes={"m01-transit-a-sim.patch":"edce3be4a85c9b83c3b79174d493bf4a52b6e127","m01-transit-a-physical.patch":"d13a26b186e4cedda6f3f671b439debb89cbfbe5","m01-transit-a-braking-envelope.patch":"abe07538a31aaa066eb2ccfd5139c709cdd66b41","m01p-flat-proxy-contract.mjs":"a6383265abdf581abfe4d6c221c4912ecb1a8edb"};
 const atCommit=name=>exact(join(checkout,name),baseHashes[name]);
 const signed=exact(returnPatch,"ffbedc01fe0eb552f088d75761a265c7b0f61a8d");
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
  const v3=join(dir,"signed-return.patch");writeFileSync(v3,signed);
  execFileSync("git",["apply","--check",v3],{cwd:dir});
  execFileSync("git",["apply",v3],{cwd:dir});
  writeFileSync(join(dir,"contract.mjs"),atCommit("m01p-flat-proxy-contract.mjs"));
  writeFileSync(join(dir,"entry.mjs"),'export {createSim} from "./prototype/sim.ts"; export {validateFlatProxy} from "./contract.mjs";\n');
  const compiled=await build({entryPoints:[join(dir,"entry.mjs")],bundle:true,write:false,platform:"browser",format:"esm",target:"es2022"});
  assert.equal(compiled.outputFiles.length,1);
  const module=compiled.outputFiles[0].text;
  return {config,module,provenance:{controllerA:"cfa3307f2beb904dc88215a95249bee7cb43420b",baseA:sha,version:"v3",sourceArchive,moduleSha256:digest(module)}};
 }finally{rmSync(dir,{recursive:true,force:true});}
}
