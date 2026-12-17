// Borrow the already verified private world payload, not the signed B25
// APK or official public assets. This only builds a candidate Web directory.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {existsSync,lstatSync,readFileSync as read,readdirSync,writeFileSync as write,cpSync,mkdtempSync,mkdirSync,rmSync} from "node:fs";
import {dirname,join,resolve,sep} from "node:path";
import {build} from "vite";
import {railRecipe} from "./u01-rail-mount.mjs";
import {u01FieldSceneryMode} from "./u01-field-scenery-mode.mjs";
import prop from "../studio/forge/g15-court-prop.json" with {type:"json"};
const sha=b=>createHash("sha256").update(b).digest("hex"),json=p=>JSON.parse(read(p));
const enc=v=>JSON.stringify(v);
const inventory=root=>readdirSync(root,{recursive:true}).sort().flatMap(name=>{
  const f=join(root,name),s=lstatSync(f);
  assert(!s.isSymbolicLink(),"candidate cannot borrow unverifiable symlinks");
  return s.isFile()?[{name,bytes:s.size,sha256:sha(read(f))}]:[];
});
const [base,outDir,flora,append,prior]=process.argv.slice(2).map(x=>resolve(x));
assert(base&&outDir&&!existsSync(outDir),"usage: node tools/m02-world-preview.mjs <verified field> <new private Web> [east recipe [field-margin recipe original-G.instances.json]]");
assert(Boolean(append)===Boolean(prior)&&(!append||!!flora)&&process.argv.length<=7,
  "append is explicitly opt-in and requires the sealed previous batch");
assert(!(outDir===base||outDir.startsWith(base+sep)),"build must not modify the verified snapshot");
const vetted=join(base,"web"),socket=join(base,"districts.json"),m=json(join(base,"summary.json"));
const expectedField="5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4";
const expectedWeb="7018579ea37abc4e4d3e8cd30276fe41e3ceaf8f12e7c5b17925ddaa158d92d7";
assert.equal(sha(read(socket)),expectedField,"wrong sampled terrain");
assert.equal(m.frontFiles,3,"wrong preflight facade context");
assert.equal(m.web.sha256,expectedWeb,"wrong verified field build");
const regional=railRecipe(expectedField);
const g=process.env.WS_U01_G==="1";
const {composed,pixels,g15}=u01FieldSceneryMode(process.env);
const lake=process.env.WS_U01_G_LAKE_OPTICS??"";
assert(["","1"].includes(lake)&&(!lake||composed),
  "Lake optics require the explicit composed private G field");
assert(!pixels||g&&append&&prior,"Dwelling pixels require private G and its exact field batch");
const source=process.env.WS_U01_G15_COURT_FILE;
assert(g15===Boolean(source)&&(!g15||g&&append&&prior),
  "The private court prop requires exact G field plus its explicit local asset");
const propPath="v01f/facades/"+prop.file;
let propBytes;
if(g15){
  assert(lstatSync(source).isFile(),"private G15 must be a regular file");
  assert.equal(sha(read("studio/forge/rural-court.json")),"c3c110046f1bf67846451591f61d571de199e64a04b851e6d2039d1e7b7724cc");
  propBytes=read(source);
  assert(propBytes.length===prop.bytes&&sha(propBytes)===prop.sha256,"wrong private G15 prop");
}
if(append){
  assert(g&&regional?.length===6,"field margin is scoped to the complete G host");
  assert.equal(sha(read(flora)),"5b97916c85ab9252322494d1a7e5da17661bc00ef90ec2333dd8826f6fb6e843","changed original east recipe");
  assert.equal(sha(read(append)),"cab6b30cad3bbcca70e66b5f161415ea5e4cfbdb6e89e03ffb6e9a9d97f06e2c","unreviewed field-margin recipe");
}
const cleanSeal="b5de759d07ade14caf8d92b6ad65337afbaf355716fd659b2b14836ff75a6ed7";
const pinned=inventory(vetted);
assert.equal(sha(enc(pinned)),expectedWeb,"changed authored resources or candidate folder");
mkdirSync(dirname(outDir),{recursive:true});
const pub=mkdtempSync(join(dirname(outDir),"m02-borrowed-"));
const initialNodeEnv=process.env.NODE_ENV;
const retained=r=>r.name!=="index.html"&&r.name!=="sw.js"&&!r.name.startsWith("assets/");
try{
 const approved=pinned.filter(retained).map(asset=>g&&asset.name==="scenery.glb"?{...asset,sha256:cleanSeal}:asset);
 if(g)assert.equal(approved.filter(a=>a.name==="scenery.glb").length,1);
 for(const {name} of approved){
  const to=join(pub,name);mkdirSync(dirname(to),{recursive:true});
  if(g&&name==="scenery.glb"){
   const {localPrivacyCopy}=await import("./u01-mask-offline-source.mjs");
   const {clean}=localPrivacyCopy(read(join(vetted,name)));
   assert.equal(sha(clean),cleanSeal);write(to,clean,{flag:"wx",mode:0o600});
  }else cpSync(join(vetted,name),to,{errorOnExist:true});
 }
 if(propBytes){
  assert(!approved.some(r=>r.name===propPath),"G15 cannot overwrite an existing resource");
  const f=join(pub,propPath);mkdirSync(dirname(f),{recursive:true});
  write(f,propBytes,{flag:"wx",mode:0o600});
  approved.push({name:propPath,bytes:prop.bytes,sha256:prop.sha256});
  approved.sort((a,b)=>a.name<b.name?-1:1);
 }
 let variant;
 if(flora) {
   assert.equal(process.env.WS_M02_DUAL,"1","U01 only dresses the sealed dual private candidate");
   const {makeSurfaceFlora}=await import("./u01-surface-flora.mjs");
   variant=append?await makeSurfaceFlora(base,append,outDir,{verify:true,previous:prior,regional}):await makeSurfaceFlora(base,flora,outDir);
   if(append)assert.equal(variant.fingerprint,"05ed1640f07ff2b53d984402b32820d9be3aca64f696ddf76f58f08931abfd53",
      "G field margin must reproduce all 51 measured placements");
 }
 // Never change the district import/hash: dwelling and bank-span
 // receipts bind to the entire original district. Decorative rows are a
 // separate read-only scene instance stream, not a new layout or save input.
 Object.assign(process.env,{WS_M02_DISTRICTS:socket,WS_M02_DISTRICT_SHA256:expectedField,WS_M02_PUBLIC:pub,
   WS_U01_FLORA_INSTANCES:variant?.path??"",WS_U01_FLORA_SHA256:variant?.fingerprint??""});
 // Vite's earlier Forge SSR server can leave NODE_ENV="development".
 // Its compiler ignores a mere build mode for import.meta.env.PROD.
 // Keep the genuine production native entry, not a development preview.
 process.env.NODE_ENV="production";
 await build({configFile:resolve("vite.m02-world.config.ts"),mode:"production",build:{outDir,emptyOutDir:false}});
 const result=inventory(outDir);
 assert.deepEqual(result.filter(retained),approved,"an authored asset was changed by rail build");
 const mode=process.env.WS_M02_TEMPLATE??"",through=process.env.WS_M02_THROUGH==="1";
 const route=through?"village-south-extension.route.json":mode?mode+".ride.json":"creekwind-south.route.json";
 const works=through?"village-south-extension.earthwork.json":mode?"terrain-reuse-results.json":"creekwind-south.earthwork.json";
 if(through){
  assert.equal(sha(read("studio/examples/m02/"+route)),"38688031419c1266e03eb84ab7a70798e562a23efe082bebdae180f27cfdde1e");
  assert.equal(sha(read("studio/examples/m02/"+works)),"71a327b36555d3aeaa1c454c524d175e66b63a0b9398a961216e738c8d71f1b2");
 }
 const dual=process.env.WS_M02_DUAL==="1";
 const jadeRoute="237d6e3c65f05d909bd05c1368dfd6e29682e9cdbc2180e6f21c576946f86f9a",jadeWorks="43150d9fe463c9d71f8a05d5b0ef62fc655a1ddd002aa56d54c7ecd50b81b4d3";
 if(dual){
   assert(through&&!mode);
   assert.equal(sha(read("studio/examples/m02/jade-south.route.json")),jadeRoute);
   assert.equal(sha(read("studio/examples/m02/jade-south.earthwork.json")),jadeWorks);
 }
 const receipt={scope:"ISOLATED WEB ONLY",source:{world:expectedField,earlierWeb:expectedWeb,
   ...(variant?{surfaceFlora:variant.fingerprint}:{}),
   ...(propBytes?{courtG15:{instance:"cw-ring-shared-court/g15-firewood",catalog:"SM_Prop_FirewoodStack",
     resource:propPath,sha256:prop.sha256,sourceArchiveSha256:prop.sourceArchiveSha256,
     triangles:prop.triangles,collision:false,scope:"private scenery only, official admission HOLD"}}:{}),
   ...(pixels?{dwellingPixels:"F08-shared-dwelling-PNG-v1"}:{}),
   ...(process.env.WS_U01_RAVINE_SAVE==="1"?{ravineSave:"private-copy-only-restorable-anchor-v1"}:{}),
   ...(composed?{fieldSceneryComposition:"G-field-margin+F08-dwellings+G15-one-court-v1"}:{}),
   ...(lake?{lakeOptics:"moon-lake-L0-existing-S4-render-budget-v1"}:{}),
   ...(append?{fieldMargin:{recipe:sha(read(append)),prior:sha(read(prior)),additional:18}}:{}),
   ...(regional?{regional}:{}),
   ...(g?{saveScope:process.env.WS_U01_RAVINE_SAVE==="1"?"read-only-v2-to-u01-g-ravine-save":"read-only-v2-to-u01-g-v1",sceneryDerivative:cleanSeal}:process.env.WS_U01_V2_COPY==="1"?{saveScope:"read-only-v2-to-sandbox-v1"}:{}),
   ...(process.env.WS_U01_SIGHT==="1"?{riderSight:"seat-geometry-v1"}:{}),
   route:sha(read("studio/examples/m02/"+route)),surveyedWorks:sha(read("studio/examples/m02/"+works)),
   ...(mode?{template:mode,obstruction:process.env.WS_M02_TEMPLATE_OBSTRUCTION==="1"}:through?{
    isolatedThrough:true,...(dual?{dual:true,jadeRoute,jadeWorks}:{}),originalRoute:sha(read("studio/examples/m02/creekwind-south.route.json")),
    originalWorks:sha(read("studio/examples/m02/creekwind-south.earthwork.json"))}:{})},
   result:{files:result.length,bytes:result.reduce((s,f)=>s+f.bytes,0),sha256:sha(enc(result))},android:"NOT RUN",signing:"NOT RUN"};
 write(outDir+".receipt.json",JSON.stringify(receipt,null,2)+"\n",{mode:0o600});console.log(receipt);
}finally{
 if(initialNodeEnv===undefined)delete process.env.NODE_ENV;
 else process.env.NODE_ENV=initialNodeEnv;
 rmSync(pub,{force:true,recursive:true});
}
