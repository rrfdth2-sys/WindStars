// Reproducible private Web build. A matching previously-generated civil
// payload may be passed to skip Forge again. Does not start a browser.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync as read,writeFileSync as write,existsSync,mkdtempSync,rmSync,realpathSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {join,resolve,sep} from "node:path";
import {tmpdir} from "node:os";
import {shaftCivilSHA,shaftFloraSHA} from "./m02-shaft-pin.mjs";
const input=process.argv.slice(2);
assert(input.length>=3&&input.length<=4,"usage: node tools/m02-shaft-web-build.mjs FIELD_ROOT FLORA_INSTANCES NEW_WEB_DIR [SEALED_SITE_JSON]");
const [field,flora,out,cache]=input.map(x=>resolve(x));
assert(!existsSync(out)&&!existsSync(out+".receipt.json")&&!out.startsWith(realpathSync(field)+sep),"must use an unused separate candidate destination");
const hash=b=>createHash("sha256").update(b).digest("hex");
assert.equal(hash(read(flora)),shaftFloraSHA,"wrong approved G scenery-instance cache");
if(cache)assert.equal(hash(read(cache)),shaftCivilSHA,"wrong Forge site cache");
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^((VITE_)?WS_M02|(?:VITE_)?WS_U01)_/.test(k)));
const local=cache?null:mkdtempSync(join(tmpdir(),"ws-m02-shaft-input-"));
const site=cache??join(local,"site.json");
try{
 if(!cache){
   const run=spawnSync(process.execPath,["tools/m02-ridge-tide.mjs",join(field,"districts.json"),"--web-site"],
    {env,maxBuffer:1600000,stdio:["ignore","pipe","inherit"]});
   assert.equal(run.status,0,"Forge site build failed");
   assert.equal(hash(run.stdout),shaftCivilSHA,"Forge payload no longer matches the proven site");
   write(site,run.stdout,{flag:"wx",mode:0o600});
 }
 Object.assign(env,{
  WS_U01_G:"1",WS_U01_REGIONAL:"1",WS_U01_JOINT:"1",WS_U01_V2_COPY:"1",WS_U01_NORTH:"1",WS_U01_SIGHT:"1",
  WS_M02_DUAL:"1",WS_M02_THROUGH:"1",WS_M02_MIRROR_TRUNK_POCKET:"1",WS_M02_MIRROR_TRUNK_SHORE:"1",
  WS_M02_DUAL_END_POCKETS:"1",WS_M02_SILVER_WEST_POCKET:"1",WS_M02_RIDGE_LINK:"1",WS_M02_RIDGE_WEST:"1",
  WS_M02_SHAFT_SITE:site,WS_M02_SHAFT_FLORA:flora,
 });
 const run=spawnSync(process.execPath,["tools/m02-world-preview.mjs",field,out],{env,stdio:"inherit"});
 assert.equal(run.status,0,"private production build failed");
}finally{if(local)rmSync(local,{force:true,recursive:true});}
