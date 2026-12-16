// Borrow the already verified private world payload, not the signed B25
// APK or official public assets. This only builds a candidate Web directory.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {existsSync,lstatSync,readFileSync as read,readdirSync,writeFileSync as write,cpSync,mkdtempSync,mkdirSync,rmSync} from "node:fs";
import {dirname,join,resolve,sep} from "node:path";
import {build} from "vite";
const sha=b=>createHash("sha256").update(b).digest("hex"),json=p=>JSON.parse(read(p));
const enc=v=>JSON.stringify(v);
const inventory=root=>readdirSync(root,{recursive:true}).sort().flatMap(name=>{
  const f=join(root,name),s=lstatSync(f);
  assert(!s.isSymbolicLink(),"candidate cannot borrow unverifiable symlinks");
  return s.isFile()?[{name,bytes:s.size,sha256:sha(read(f))}]:[];
});
const lake=process.env.WS_M02_LAKE==="1",north=process.env.WS_M02_NORTH_RING==="1",foothill=process.env.WS_M02_FOOTHILLS==="1";
assert(!foothill||north);
const ext=north?{northRoute:sha(read("studio/examples/m02/north-ring.route.json")),
 northEarth:sha(read("studio/examples/m02/north-ring.earthwork.json"))}:{};
if(north){
 assert(lake);assert.equal(ext.northRoute,"5e08e8a45c119bc504e4bc6337ba77643cb8bb231f7d53931d77a137e4874095");
 assert.equal(ext.northEarth,"1fe7875e4e06bc079d462e249deab4c7f5930d7054482410c1b1270bb2f2c42b");
}
if(foothill){
 ext.foothillRoute=sha(read("studio/examples/m02/silver-foothills.route.json"));
 ext.foothillEarth=sha(read("studio/examples/m02/silver-foothills.earthwork.json"));
 assert.equal(ext.foothillRoute,"047e651407c8af895b4e5455e420009c4fd4ec476e25c18e95bf0c8e588fccc7");
 assert.equal(ext.foothillEarth,"b23da4199b00a1949c24685118af967e798a46451520481de229307a335fa4c5");
}
const [base,outDir]=process.argv.slice(2).map(x=>resolve(x));
assert(base&&outDir&&!existsSync(outDir),"usage: node tools/m02-world-preview.mjs <verified field snapshot> <new Web directory>");
assert(!(outDir===base||outDir.startsWith(base+sep)),"build must not modify the verified snapshot");
const vetted=join(base,"web"),socket=join(base,"districts.json"),m=json(join(base,"summary.json"));
const expectedField="5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4";
const expectedWeb="7018579ea37abc4e4d3e8cd30276fe41e3ceaf8f12e7c5b17925ddaa158d92d7";
assert.equal(sha(read(socket)),expectedField,"wrong sampled terrain");
assert.equal(m.frontFiles,3,"wrong preflight facade context");
assert.equal(m.web.sha256,expectedWeb,"wrong verified field build");
const pinned=inventory(vetted);
assert.equal(sha(enc(pinned)),expectedWeb,"changed authored resources or candidate folder");
mkdirSync(dirname(outDir),{recursive:true});
const pub=mkdtempSync(join(dirname(outDir),"m02-borrowed-"));
const retained=r=>r.name!=="index.html"&&r.name!=="sw.js"&&!r.name.startsWith("assets/");
try{
 for(const {name} of pinned.filter(retained)){
  const to=join(pub,name);mkdirSync(dirname(to),{recursive:true});cpSync(join(vetted,name),to,{errorOnExist:true});
 }
 Object.assign(process.env,{WS_M02_DISTRICTS:socket,WS_M02_DISTRICT_SHA256:expectedField,WS_M02_PUBLIC:pub});
 await build({configFile:resolve("vite.m02-world.config.ts"),mode:"production",build:{outDir,emptyOutDir:false}});
 const result=inventory(outDir);
 assert.deepEqual(result.filter(retained),pinned.filter(retained),"an authored asset was changed by rail build");
 const mode=process.env.WS_M02_TEMPLATE??"",through=process.env.WS_M02_THROUGH==="1";
 const route=lake?"mirror-lake.route.json":through?"village-south-extension.route.json":mode?mode+".ride.json":"creekwind-south.route.json";
 const works=lake?"mirror-lake.earthwork.json":through?"village-south-extension.earthwork.json":mode?"terrain-reuse-results.json":"creekwind-south.earthwork.json";
 if(lake){
  assert.equal(sha(read("studio/examples/m02/"+route)),"04539160a7ba680648ff5739af9801cdfe24e62e8e6c7c9f17ac0439ced94819");
  assert.equal(sha(read("studio/examples/m02/"+works)),"7998abd951289231f86cd5310e8d29a09c944b45cfa069e0f65e66529d965e3c");
 }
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
   route:sha(read("studio/examples/m02/"+route)),surveyedWorks:sha(read("studio/examples/m02/"+works)),
   ...(lake?{lake:true,...ext}:mode?{template:mode,obstruction:process.env.WS_M02_TEMPLATE_OBSTRUCTION==="1"}:through?{
    isolatedThrough:true,...(dual?{dual:true,jadeRoute,jadeWorks}:{}),originalRoute:sha(read("studio/examples/m02/creekwind-south.route.json")),
    originalWorks:sha(read("studio/examples/m02/creekwind-south.earthwork.json"))}:{})},
   result:{files:result.length,bytes:result.reduce((s,f)=>s+f.bytes,0),sha256:sha(enc(result))},android:"NOT RUN",signing:"NOT RUN"};
 write(outDir+".receipt.json",JSON.stringify(receipt,null,2)+"\n",{mode:0o600});console.log(receipt);
}finally{rmSync(pub,{force:true,recursive:true});}
