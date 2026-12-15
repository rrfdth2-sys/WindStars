/**
 * Assemble a disposable local-only Web experiment from two reviewed commits.
 * No checkout writes, no signed/unsigned package output, no store migration.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const sha=b=>createHash("sha256").update(b).digest("hex");
const digest=o=>sha(JSON.stringify(o));
const read=f=>readFileSync(f);
const json=f=>JSON.parse(read(f));
const shell=(cmd,args,opts={})=>execFileSync(cmd,args,{maxBuffer:64*1024*1024,...opts});
const git=(...args)=>shell("git",args);
const [run, stageMode] = process.argv.slice(2);
assert((process.argv.length === 3 || (process.argv.length === 4 && stageMode === "--build-only")) && /^[a-z][a-z0-9-]{1,31}$/.test(run), "unique local QA run ID required; optional --build-only skips the already archived touch replay");
assert(process.env.WS_B24_SIGNED && process.env.WS_V01_F);
const upstream="49de70ae96217fb7c356bb05e28964af78568383";
const control="68d391d4a4cf95286cb4b298fdbf66c57d35bd23";
const original="9f32f9c7f71ad661cac8a64403fdf3426cf46636";
assert.equal(git("rev-parse",upstream+"^{tree}").toString().trim(),
  "fff1590af5d0f69f263b5c87c59630152b1e812b");
const paths=["src","tools","studio","index.html","tsconfig.json","vite.config.ts","public","package.json","package-lock.json"];
const names=git("diff","--name-only",original,upstream,"--",...paths);
assert.equal(sha(names),"826fea49db8151037dd4b7d5e60673eda37507543c0289f9803930e9b507ae45","unreviewed F files");
assert.equal(sha(git("diff","--name-only",original,control,"--",...paths,"android")),
  "8c2ccda7b678d2580e2ad63f293492731c5a5b47493e86f6a888a2f6ed8a7c91","unreviewed wrapper");
assert.equal(git("diff","--name-only",original,upstream,"--","src/core","android","src/resources","public","src/cartography/districts.json","package*.json").length,0);
const calibration=JSON.parse(git("show",control+":checks/b25/identity.json"));
const apk=resolve(process.env.WS_B24_SIGNED);
assert.equal(sha(read(apk)),calibration.old.sha256);
const sourceAudit=JSON.parse(shell(process.execPath,["tests/b25-origin-audit.mjs"]));
assert.deepEqual(sourceAudit,JSON.parse(git("show",control+":checks/b25/sources.json")));
const workspace=resolve(".studio-build/b25-review");
mkdirSync(workspace,{mode:0o700,recursive:true});
assert.equal(workspace,realpathSync(workspace));
const stage=join(workspace,run);
mkdirSync(stage,{mode:0o700});
const put=(name,bytes)=>{
  assert(/^[\w/.-]+$/.test(name)&&!name.includes("..")&&!name.startsWith("/"));
  const file=join(stage,name);
  mkdirSync(dirname(file),{mode:0o700,recursive:true});
  writeFileSync(file,bytes,{mode:0o600,flag:"wx"});
};
const emit=(name,obj)=>put(name,JSON.stringify(obj,null,2)+"\n");
const archive=(rev,paths)=>shell("tar",["-xf","-","-C",stage],{input:git("archive",rev,"--",...paths)});
archive(control,[...paths,"android/Game.java","android/AndroidManifest.xml","android/res","tests/journal.mjs",
  "tests/saves.mjs","updates"]);
// No background Vite HTML optimizer scan in short-lived storage-only test servers.
const browser=git("show",control+":tests/browser.mjs").toString();
put("tests/browser.mjs",browser.replace('logLevel: "error",','logLevel: "error", optimizeDeps:{noDiscovery:true,include:[]},'));
const overlays=names.toString().trim().split("\n").filter(file=>file!=="src/main.ts");
archive(upstream,[...overlays,"checks/v01-f/e/layout.json","checks/v01-f/lots/garden-layout.json",
  "checks/v01-f/lots/web-default.sha256","checks/v01-f/runtime-assets.sha256"]);
const relative=".studio-build/b25-review/"+run;
shell("git",["apply","--directory="+relative,"--whitespace=nowarn","-"],{
  input:git("diff",original,upstream,"--","src/main.ts")});
const main=read(join(stage,"src/main.ts")).toString();
assert.equal(main.replace('import { showInstalledBuild } from "./core/installed-build";\n',"")
  .replace('    void showInstalledBuild(el("installed-build"));\n',""),
  git("show",upstream+":src/main.ts").toString(),"only wrapper lines allowed");
for(const p of ["src/core/save.ts","src/core/library.ts","package-lock.json","android/Game.java","index.html"])
  assert.deepEqual(read(join(stage,p)),git("show",control+":"+p));

mkdirSync(join(stage,".studio-build"),{mode:0o700});
shell("unzip",["-q",apk,"assets/*","-d",join(stage,".studio-build/b24")]);
for(const f of ["basis/basis_transcoder.js","basis/basis_transcoder.wasm","liora.glb","pavilion-far.glb","pavilion.glb","scenery.glb"])
  put("public/"+f,read(join(stage,".studio-build/b24/assets",f)));
const harvest=(file,key)=>{
  const abs=resolve(process.env.WS_V01_F,file);
  assert(lstatSync(abs).isFile()&&realpathSync(abs)===abs);
  const raw=read(abs);
  assert.equal(sha(raw),key,file);
  put(file,raw);
  return raw;
};
const roads="0138ddd1fe07e0b91ddd4a6e38718069ef91973592fc5933d6be3126844ca81c";
harvest(".studio-build/f/roads/project.json",roads);
const list=sourceAudit.manifest;
const set=JSON.parse(harvest(".studio-build/f04-inputs-"+list+".json",list));
for(const row of set){
  assert(/^(v01b-private|f04-private)\/[a-z0-9_]+\.(glb|png|json)$/.test(row.path));
  harvest(".studio-build/"+row.path,row.sha256);
}
const districts=read(".studio-build/production-probe/districts.json");
assert.equal(digest(JSON.parse(districts)),calibration.probe.forgeDigest);
put(".studio-build/production-probe/districts.json",districts);
const tsc=resolve("node_modules/.bin/tsc");
const local=(script,...args)=>shell(process.execPath,[script,...args],{cwd:stage,env:{...process.env,NODE_ENV:"production"}}).toString();
const started=performance.now();
local(tsc,"--noEmit");
const regression=["tests/journal.mjs","tests/saves.mjs"].flatMap(test=>local(test).split("\n")
  .filter(row=>row.startsWith("PASS ")).map(row=>row.slice(5)));
assert.deepEqual(regression,JSON.parse(git("show",control+":checks/b25/storage.json")).tests);
const time=performance.now();
local("tools/creekwind-build.mjs","--unsigned-private-test","joint");
const webBuildMs=Math.round(performance.now()-time);
const root=join(stage,".studio-build/f/production/joint");
const web=join(root,"web");
const rows=json(join(root,"inventory.json")),summary=json(join(root,"summary.json"));
const initial=json("checks/b25/f05a-scope.json");
assert.equal(initial.upstream,upstream);
assert.equal(initial.readiness,"HOLD");
assert.equal(digest(rows),summary.web.sha256);
const raw=JSON.parse(git("show",upstream+":checks/v01-f/private/unsigned-web.json"));
assert.deepEqual({...summary,web:raw.web},raw);
const reference=json(resolve(process.env.WS_V01_F,".studio-build/f/production/f03/inventory.json"));
assert.equal(digest(reference),raw.web.sha256);
const constant=r=>!/^index\.html$|^assets\/(index|settlement-trial)-[\w-]+\.(css|js)$/.test(r.name);
const chunk=(inventory,pattern)=>{const found=inventory.filter(r=>pattern.test(r.name));assert.equal(found.length,1);return found[0];};
const entry=inv=>chunk(inv,/^assets\/index-[\w-]+\.js$/).name.slice(7);
const scene=inv=>chunk(inv,/^assets\/settlement-trial-[\w-]+\.js$/);
// The dynamic module links back to hashed main. Only that exact ES import
// may differ; never ignore the rest of this chunk or normalize arbitrary JS.
const relink=scene(reference);
const src=read(resolve(process.env.WS_V01_F,".studio-build/f/production/f03/web",relink.name));
assert.equal(sha(src),relink.sha256);
const from='from"./'+entry(reference)+'"', to='from"./'+entry(rows)+'"';
assert.equal(src.toString().split(from).length,2);
assert.equal(read(join(web,scene(rows).name)).toString(),src.toString().replace(from,to),"unexpected scene edits");
assert.equal(rows.length,71);
assert.deepEqual(rows.filter(constant),reference.filter(constant),"unrecognized payload change");
const requested=rows.filter(o=>o.name.startsWith("v01f/"));
assert.equal(digest(requested.map(r=>[r.name,r.sha256,r.bytes])),sourceAudit.assetsSha256);
const html=read(join(web,"index.html")).toString();
const mainJs=read(join(web,rows.find(r=>/^assets\/index-[\w-]+\.js$/.test(r.name)).name)).toString();
assert(html.includes('id="installed-build"')&&mainJs.includes("/__windstars_installed_build.json"));
const snapshot={schema:"windstars.b25.joint-web/1",upstream,control,original,roads,main:sha(main),
  overlay:sha(names),storageTests:regression.length,typecheck:true,mode:summary.mode,
  web:summary.web,unchangedFromF:rows.filter(constant).length,linkedSceneImportOnly:true,
  localFiles:requested.length,sourceSet:sourceAudit.assetsSha256,
  districts:summary.embedded,activation:summary.origin,webBuildMs,totalPrepMs:Math.round(performance.now()-started),
  shell:"not yet added, exact Web probe",apk:"NOT RUN",android:"NOT RUN",admission:"HOLD"};
emit("build.json",snapshot);
console.log(JSON.stringify(snapshot));

if (stageMode !== "--build-only") {
  const {replay}=await import("./b25-production-replay.mjs");
  const {versionName,versionCode}=calibration.probe;
  const trace=await replay(join(stage,".studio-build/b24/assets"),web,{versionCode,versionName},
    {variant:"F05a-version",expectedLocal:requested.map(q=>q.name).sort()});
  const report={...trace,upstream,control,payload:summary.web,metadataSource:calibration.probe.sha256,
    admission:"HOLD",scope:"B24 meadow save + version reader + whole chart; not an Android or village acceptance"};
  emit("touch.json",report);
  console.log(JSON.stringify(report));
}
