import assert from "node:assert/strict";
import {build} from "vite";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {approvedVite,approvedForDistricts,fromStage} from "../tools/e10b-build.mjs";
import {digest} from "../tools/forge.mjs";
const dir=resolve(".studio-build/production-probe"),outDir=dir+"/web",target=resolve("src/cartography/districts.json");
const districts=JSON.parse(readFileSync(dir+"/districts.json","utf8"));
assert.equal(digest(districts),"928ce5750be753d9886bc13ffe125608511c950004550ea55b5514970ea1b080");
const plan=approvedForDistricts(districts); let loads=0;
await build({mode:"production",logLevel:"error",build:{outDir},plugins:[approvedVite(plan),{
 name:"verified-candidate-native-origin-probe",enforce:"pre",
 configResolved(c){assert(c.isProduction&&c.env.PROD===true&&c.env.DEV===false);},
 load(id){if(id===target){loads++;return JSON.stringify(districts);}},
}]});
assert.equal(loads,1); 
const objects=fromStage(plan,resolve("studio/approved-west"),outDir);
console.log(JSON.stringify({loads,mode:"production",objects}));
