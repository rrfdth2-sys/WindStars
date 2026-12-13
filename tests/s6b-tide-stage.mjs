// Local browser validation only. Cannot write an APK or distribution folder.
import { readFileSync,writeFileSync,mkdirSync,existsSync,realpathSync } from "node:fs";
import { resolve,join,dirname } from "node:path";
import assert from "node:assert/strict";
import { build } from "vite";
import { loadForge } from "../tools/forge-loader.mjs";
import { digest } from "../tools/forge.mjs";
import { approvedForDistricts,approvedVite,fromStage } from "../tools/e10b-build.mjs";
const [input,review,nooks]=process.argv.slice(2),root=resolve(".studio-build"),dir=resolve(review??"");
assert(input&&review&&(process.argv.length===4||process.argv.length===5)&&dirname(dir)===root&&realpathSync(root)===root&&!existsSync(dir),"node tests/s6b-tide-stage.mjs BASE_PROJECT.json .studio-build/FRESH_REVIEW [NICHES.json]");
const parent=JSON.parse(readFileSync(input,"utf8")),
 fixture=JSON.parse(readFileSync("studio/examples/s6b-tide-hall-finish.json","utf8"));
const stripped=structuredClone(parent);
const area=parent.areas.find(a=>a.id==="windstars-underground-review");
assert(area?.caveStudy&&!area.caveStudy.tidalFinish);
area.caveStudy.tidalFinish=fixture;
if(nooks){
  const patch=JSON.parse(readFileSync(nooks,"utf8"));
  assert.deepEqual(Object.keys(patch),["dryNooks"]);
  area.dryNooks=patch.dryNooks;
}
const f=await loadForge();
const base=f.assertReady(f.compiler()(stripped)), data=f.assertReady(f.compiler()(parent));
assert.equal(digest(base),"b4e220f71a96198847bc65f1c12e15695af24d393f420ec1dbd66537fce0ae76");
const old=structuredClone(data); const asBefore=old.find(d=>d.id===area.id).caveStudy;
delete asBefore.tidalFinish;
if(nooks)delete asBefore.dryNooks;
assert.deepEqual(old,base,"candidate needs to remain exactly B14 except dry-face finish and declared niches");
mkdirSync(dir,{recursive:false});
writeFileSync(join(dir,"project.json"),JSON.stringify(parent)+"\n");
writeFileSync(join(dir,"districts.json"),JSON.stringify(data)+"\n");
const plan=approvedForDistricts(data);
const used=data.find(x=>x.id===area.id).caveStudy;
assert.deepEqual(plan.rows.map(x=>x.id).sort(),[...new Set([used.westDress.asset,...(used.dryNooks??[]).map(x=>x.asset)])].sort());
process.env.NODE_ENV="production";
const out=join(dir,"web"); 
let injections=0;
await build({mode:"production",logLevel:"error",build:{outDir:out,emptyOutDir:false},
  plugins:[approvedVite(plan),{name:"B14-local-patina-candidate",enforce:"pre",
  load(id){if(id!==resolve("src/cartography/districts.json"))return;injections++;return JSON.stringify(data);}
}]});
const art=fromStage(plan,resolve("studio/approved-west"),out);
assert.equal(injections,1);
console.log("PASS B14 data unchanged except selected visual finishes, no release artifact",digest(data),out,JSON.stringify(art));
