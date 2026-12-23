// Borrow the already verified private world payload, not the signed B25
// APK or official public assets. This only builds a candidate Web directory.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {existsSync,lstatSync,readFileSync as read,readdirSync,writeFileSync as write,cpSync,mkdtempSync,mkdirSync,rmSync} from "node:fs";
import {dirname,join,resolve,sep} from "node:path";
import {build} from "vite";
import {railRecipe} from "./u01-rail-mount.mjs";
import {shaftCivilSHA,shaftFloraSHA,shaftPath} from "./m02-shaft-pin.mjs";
const sha=b=>createHash("sha256").update(b).digest("hex"),json=p=>JSON.parse(read(p));
const enc=v=>JSON.stringify(v);
const inventory=root=>readdirSync(root,{recursive:true})
 .map(name=>process.env.WS_M03_CREEKWIND_CHECK==="1"?name.replaceAll("\\","/"):name)
 .sort().flatMap(name=>{
  const f=join(root,name),s=lstatSync(f);
  assert(!s.isSymbolicLink(),"candidate cannot borrow unverifiable symlinks");
  return s.isFile()?[{name,bytes:s.size,sha256:sha(read(f))}]:[];
});
const [base,outDir,flora]=process.argv.slice(2).map(x=>resolve(x));
assert(base&&outDir&&!existsSync(outDir),"usage: node tools/m02-world-preview.mjs <verified field snapshot> <new Web directory> [private scenery-batch recipe.json]");
assert(!(outDir===base||outDir.startsWith(base+sep)),"build must not modify the verified snapshot");
const vetted=join(base,"web"),socket=join(base,"districts.json"),m=json(join(base,"summary.json"));
const expectedField="5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4";
const expectedWeb="7018579ea37abc4e4d3e8cd30276fe41e3ceaf8f12e7c5b17925ddaa158d92d7";
assert.equal(sha(read(socket)),expectedField,"wrong sampled terrain");
assert.equal(m.frontFiles,3,"wrong preflight facade context");
assert.equal(m.web.sha256,expectedWeb,"wrong verified field build");
const regional=railRecipe(expectedField);
const g=process.env.WS_U01_G==="1",northBore=process.env.WS_M02_NORTH_BORE==="1",cleanScene=g||northBore;
const cleanSeal="b5de759d07ade14caf8d92b6ad65337afbaf355716fd659b2b14836ff75a6ed7";
const pinned=inventory(vetted);
assert.equal(sha(enc(pinned)),expectedWeb,"changed authored resources or candidate folder");
mkdirSync(dirname(outDir),{recursive:true});
const pub=mkdtempSync(join(dirname(outDir),"m02-borrowed-"));
const initialNodeEnv=process.env.NODE_ENV;
const retained=r=>r.name!=="index.html"&&r.name!=="sw.js"&&!r.name.startsWith("assets/");
try{
 const approved=pinned.filter(retained).map(asset=>cleanScene&&asset.name==="scenery.glb"?{...asset,sha256:cleanSeal}:asset);
 if(cleanScene)assert.equal(approved.filter(a=>a.name==="scenery.glb").length,1);
 for(const {name} of approved){
  const to=join(pub,name);mkdirSync(dirname(to),{recursive:true});
  if(cleanScene&&name==="scenery.glb"){
   const {localPrivacyCopy}=await import("./u01-mask-offline-source.mjs");
   const {clean}=localPrivacyCopy(read(join(vetted,name)));
   assert.equal(sha(clean),cleanSeal);write(to,clean,{flag:"wx",mode:0o600});
  }else cpSync(join(vetted,name),to,{errorOnExist:true});
 }
 const coldInput=process.env.WS_U01_RETURN_COLD_DATA;
 if(coldInput){
   const data=read(coldInput),name="v01f/return-closed.json",to=join(pub,name),fingerprint=sha(data);
   if(process.env.WS_U01_RETURN_MOUTH_PILOT==="lap")
     assert.equal(fingerprint,"33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868","latest isolated operating trial requires the validated east profile");
   else assert.equal(fingerprint,"ece9a83632874055b21f231c16c3babc636973ab26e451ef5a2c4ce927c5c70c");
   assert(g&&process.env.WS_U01_G_MANUAL_LIFT==="1"&&process.env.WS_U01_G_S43==="1");
   mkdirSync(dirname(to),{recursive:true});write(to,data,{flag:"wx",mode:0o600});
   approved.push({name,bytes:data.length,sha256:fingerprint});
   approved.sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
   process.env.WS_U01_RETURN_COLD=fingerprint;
 } else if(process.env.WS_U01_RETURN_COLD)throw Error("Cold-source fingerprint without scoped local data");
 const shaftSite=process.env.WS_M02_SHAFT_SITE,unified=process.env.WS_M02_UNIFIED==="1";
 if(unified)assert(g&&shaftSite&&coldInput&&!flora&&!process.env.VITE_WS_M02_JADE_MIRROR,"M02 unified consumes two explicit pinned payloads and one prior flora stream");
 if(shaftSite){
   const content=read(shaftSite),path=join(pub,shaftPath),key=sha(content);
   assert.equal(key,shaftCivilSHA,"not the measured private shaft build input");
   assert(g&&(unified?coldInput&&process.env.WS_U01_RETURN_MOUTH_PILOT==="lap":process.env.WS_M02_RIDGE_LINK==="1"&&!coldInput),"no other active rail terrain owner");
   mkdirSync(dirname(path),{recursive:true});write(path,content,{flag:"wx",mode:0o600});
   approved.push({name:shaftPath,sha256:key,bytes:content.length});
   approved.sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
   process.env.WS_M02_SHAFT_PIN=key;
 } else if(process.env.WS_M02_SHAFT_PIN)throw Error("M02 shaft fingerprint has no sealed source file");
 let westProbe;
 if(process.env.WS_U01_WEST_REV2_INSPECT==="1"){
   const raw=process.env.WS_U01_WEST_REV2_DATA;
   assert(raw&&g&&process.env.WS_U01_JADE_BANK_NEXT==="1","native inspection requires verified sealed G and explicit Forge input directory");
   const spec=json("src/cartography/m02-west-rev2-inspection.json");
   westProbe={scope:process.env.WS_U01_WEST_CHAIN==="cut"?"COLD_CLOSED_CONSTRUCTION":"MOUNT_AND_REMOVE_BEFORE_PLAY",cuts:false,traffic:false,recipe:sha(read("src/cartography/m02-west-rev2-inspection.json")),sources:spec};
   for(const {id,sha256} of spec){
      const from=join(raw,"m02-"+id+".json"),name="v01f/west-inspect/"+id+".json",to=join(pub,name);
      const content=read(from);assert.equal(sha(content),sha256,"wrong exact western Forge payload: "+id);
      mkdirSync(dirname(to),{recursive:true});write(to,content,{flag:"wx",mode:0o600});
      approved.push({name,bytes:content.length,sha256});
   }
   const chain=process.env.WS_U01_WEST_CHAIN;
   if(chain)westProbe.chain={mode:chain,ambientRain:"NOT RUN",traffic:false,
     manifest:sha(read("studio/examples/m02/jade-s43-return-west-chain-rev2-batch.hold.json")),
     ...(["1","2"].includes(process.env.WS_U01_WEST_RUNOFF)?{runoff:sha(read("studio/examples/m02/jade-s43-return-west-runoff.candidate.json")),
       ...(process.env.WS_U01_WEST_RUNOFF==="2"?{saddles:sha(read("studio/examples/m02/jade-s43-return-west-runoff-saddle-rev2.candidate.json"))}:{})}:{})};
   approved.sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
 }
 let variant;
 if(flora) {
   assert.equal(process.env.WS_M02_DUAL,"1","U01 only dresses the sealed dual private candidate");
   const {makeSurfaceFlora}=await import("./u01-surface-flora.mjs");
   variant=await makeSurfaceFlora(base,flora,outDir);
 }else if(shaftSite){
   const file=process.env.WS_M02_SHAFT_FLORA;
   const content=read(file),fingerprint=sha(content);
   assert.equal(fingerprint,shaftFloraSHA,"must reuse exact accepted overlay bytes");
   variant={path:file,fingerprint};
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
 // Keep M03 validation caches outside the recovery host's shared dependency junction.
 const isolated=process.env.WS_M03_CREEKWIND_CHECK==="1"
   ? {configLoader:"runner",cacheDir:join(dirname(outDir),"vite-cache")} : {};
 await build({...isolated,configFile:resolve("vite.m02-world.config.ts"),mode:"production",build:{outDir,emptyOutDir:false}});
 const result=inventory(outDir);
 assert.deepEqual(result.filter(retained),approved,"an authored asset was changed by rail build");
 const returning=process.env.WS_M02_RETURN_SAMPLE==="1";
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
 const gManual=process.env.WS_U01_G_MANUAL_LIFT==="1";
 const receipt={scope:"ISOLATED WEB ONLY",source:{world:expectedField,earlierWeb:expectedWeb,
   ...(coldInput?{closedReturn:{sha256:process.env.WS_U01_RETURN_COLD,authorized:false,weather:"NOT RUN",mouthPilot:process.env.WS_U01_RETURN_MOUTH_PILOT??null}}:{}),
   ...(westProbe?{westProbe:{...westProbe,
     ...(process.env.WS_U01_WEST_PINE_TRANSPLANT==="1"?{pineTransplant:sha(read("studio/examples/m02/jade-s43-return-pine-490-transplant.candidate.json"))}:{})}}:{}),
   ...(variant?{surfaceFlora:variant.fingerprint}:{}),
   ...(shaftSite?{shaft:{pin:shaftCivilSHA,site:shaftPath,saveScope:"read-only-original-v2-to-g-ridge-tide-shaft",
     inherited:sha(read("checks/m02/ridge-tide-link.handover.json")),
     harness:sha(read("tests/m02-shaft-touch.mjs")),android:"NOT RUN",test:"NOT RUN",publicRoute:false}}:{}),
   ...(regional?{regional}:{}),
   ...(process.env.WS_M02_RIDGE_LINK==="1"?{ridgeLink:sha(read("studio/examples/m02/ridge-link.candidate.json"))}:{}),
   ...(process.env.WS_M02_RIDGE_WEST==="1"?{ridgeWest:sha(read("studio/examples/m02/ridge-west.candidate.json"))}:{}),
   ...(g?{saveScope:unified?"read-only-v2-to-u01-g-m02-unified":shaftSite?"read-only-v2-to-u01-g-ridge-tide-shaft":process.env.WS_M02_RIDGE_LINK==="1"?"read-only-v2-to-u01-g-ridge-link":process.env.WS_M02_RIDGE_WEST==="1"?"read-only-v2-to-u01-g-ridge-west":process.env.WS_M02_DUAL_END_POCKETS==="1"?"read-only-v2-to-u01-g-dual-end":process.env.WS_M02_MIRROR_TRUNK_SHORE==="1"?"read-only-v2-to-u01-g-mirror-trunk-shore":process.env.WS_M02_SILVER_WEST_POCKET==="1"?"read-only-v2-to-u01-g-silver-west":process.env.WS_M02_MIRROR_TRUNK_POCKET==="1"?"read-only-v2-to-u01-g-mirror-trunk":coldInput?(process.env.WS_U01_RETURN_MOUTH_PILOT==="lap"?"read-only-v2-to-u01-g-return-first-lap":"read-only-v2-to-u01-g-return-cold"):gManual?"read-only-v2-to-u01-g-lift-optin":"read-only-v2-to-u01-g-v1",sceneryDerivative:cleanSeal}:process.env.WS_U01_V2_COPY==="1"?{saveScope:"read-only-v2-to-sandbox-v1"}:{}),
   ...(process.env.WS_U01_JADE_BANK_NEXT==="1"?{jadeBankConstruction:{externalClosed:true,withheld:process.env.WS_U01_JADE_BANK_WITHHOLD==="1",
    south:sha(read("studio/examples/m02/jade-s43-return-jade-bank-south.candidate.json")),
    outer:sha(read("studio/examples/m02/jade-s43-return-jade-bank-south-outer.candidate.json")),
    pines:sha(read("studio/examples/m02/jade-s43-return-jade-pine-bypass.candidate.json"))}}:{}),
   ...(process.env.WS_U01_S43_NEXT==="1"?{s43Construction:{externalClosed:true,oldStopIntentionallyWithheld:process.env.WS_U01_S43_NEXT_WITHHOLD==="1",
    dryApproach:sha(read("studio/examples/m02/jade-s43-return-foothill-next.candidate.json")),
    innerTurn:sha(read("studio/examples/m02/jade-s43-return-inner-turn.candidate.json")),
    ...(process.env.WS_U01_S43_FRONT?{stage:process.env.WS_U01_S43_FRONT,
    retainedElbow:sha(read("studio/examples/m02/jade-s43-return-north-elbow.candidate.json")),
    farm:sha(read("studio/examples/m02/jade-s43-return-s43-farm-bypass.candidate.json")),
    ...(["bridge","bridge3"].includes(process.env.WS_U01_S43_FRONT)?{bridge:sha(read("studio/examples/m02/jade-s43-return-cw-ring-span-"+(process.env.WS_U01_S43_FRONT==="bridge3"?"rev3":"rev2")+".candidate.json"))}:{})}:{})}}:{}),
   ...(gManual?{manualLoadedLift:{geometry:sha(read("studio/examples/m02/meadow-jade-lift.geometry.json")),globalRouting:false}}:{}),
   ...(process.env.WS_U01_SIGHT==="1"?{riderSight:"seat-geometry-v1"}:{}),
   route:sha(read("studio/examples/m02/"+route)),surveyedWorks:sha(read("studio/examples/m02/"+works)),
   ...(northBore?{northBore:{scope:"isolated closed engineering sample",sceneryDerivative:cleanSeal,
      bore:sha(read("studio/examples/m02/jade-s43-return-north-cw-main-underpass.candidate.json")),
      inspection:sha(read("studio/examples/m02/jade-s43-return-north-cw-main-inspection.candidate.json")),
      ...(process.env.WS_M02_NORTH_WALL_RELIEF==="1"?{wallRelief:sha(read("studio/examples/m02/jade-s43-return-north-cw-main-wall-relief.candidate.json"))}:{}),
      ...(process.env.WS_M02_NORTH_BAY_RELIEF==="1"?{bayRelief:sha(read("studio/examples/m02/jade-s43-return-north-cw-main-platform-clearance.candidate.json"))}:{}),
      ...(process.env.WS_M02_NORTH_BATCH_DATA?{stagedBatch:sha(read(process.env.WS_M02_NORTH_BATCH_DATA))}:{}),
      ...(process.env.WS_M02_NORTH_SPLICE_DATA?{splice:sha(read(process.env.WS_M02_NORTH_SPLICE_DATA)),predecessor:sha(read(process.env.WS_M02_NORTH_OLD_RIDGE)),
       scopeOfAssembly:"two exterior caps remain; exact isolated inner fixture withdrawals only"}:{}),
      ...(process.env.WS_M02_NORTH_PINE_DATA?{pine:sha(read(process.env.WS_M02_NORTH_PINE_DATA))}:{}),
      ...(process.env.WS_M02_NORTH_WELD_DATA?{ridgeHeadWeld:sha(read(process.env.WS_M02_NORTH_WELD_DATA))}:{}),routeGrant:false}}:{}),
   ...(returning?{returnSample:{closed:true,terrainCut:process.env.WS_M02_RETURN_RAW!=="1",geometry:sha(read("studio/examples/m02/jade-s43-return-bridge-portal.candidate.json")),
    ...(process.env.WS_M02_RETURN_WEST==="1"?{westApproach:sha(read("studio/examples/m02/jade-s43-return-batch-west.json"))}:{}),
    ...(process.env.WS_M02_RETURN_VALLEY==="1"?{valleyApproach:sha(read("studio/examples/m02/jade-s43-return-west-valley.candidate.json"))}:{}),dock:sha(read(process.env.WS_M02_RETURN_DOCK))}}:{}),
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
