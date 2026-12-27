// Run from the overlay checkout or unpacked portable overlay. Never edits the original entry or asset files.
import assert from "node:assert/strict";
import {readFileSync as read,existsSync,realpathSync,writeFileSync,mkdirSync,lstatSync} from "node:fs";
import {resolve,join,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
import {hash,json} from "../../tools/m04-a/pins.mjs";
const source=resolve(dirname(fileURLToPath(import.meta.url)),"../..");
const meta="checks/m04-ab/manifest.json",manifest=json(join(source,meta));
const [action,target]=process.argv.slice(2);
assert(target&&["--pack","--install"].includes(action),"--pack NEW.tar | --install ISOLATED_R8_COPY");
const files=[...Object.keys(manifest.modules),meta,"tests/m04-ab-native.mjs","tests/m04-abd-native.mjs",
  "tests/m04-tour/scenario.mjs","tests/m04-tour/legacy.mjs","tests/m04-tour/approach.mjs",
  "tests/m04-tour/handoffs.mjs","tests/m04-tour/view-cases.mjs",
  "studio/examples/m04-tour/walk-back.json","tests/m04-tour/walk-back.mjs",
  "tests/m04-tour/clearance.mjs","tests/m04-tour/walk-proof.mjs","tests/m04-tour/touch-proof.mjs",
  "tests/m04-tour/visit.mjs","tests/m04-tour/browser.mjs",
  "tests/m04-tour/back.mjs","tests/m04-tour/journal-check.mjs","tests/m04-tour/journal.mjs","tests/m04-tour/landing.mjs","tests/m04-tour/operator.mjs","tests/m04-tour/train.mjs","tests/m04-tour/surface.mjs"];
for(const [p,h] of Object.entries(manifest.modules)){
  assert(/^(?:src|studio|checks|tests|tools)\/[\w./-]+$/.test(p)&&!p.includes(".."));
  assert.equal(hash(read(join(source,p))),h,"Overlay drift "+p);
}
if(action==="--pack"){
  assert(!existsSync(target));
  const paths=[...files,"checks/m04-ab/attach.mjs","checks/m04-ab/README.md","checks/m04-ab/compare.mjs","checks/m04-ab/web.json","checks/m04-ab/native.json","checks/m04-ab/abd-web.json","checks/m04-ab/abd-native.json",
    "checks/m04-ab/walk-back.json","checks/m04-ab/touch.json","checks/m04-ab/observation.json","checks/m04-ab/observe-web.json",
    "checks/m04-ab/entry.json","checks/m04-ab/handoffs.json",
    "checks/m04-ab/tide-native.json","checks/m04-ab/tour-web.json","checks/m04-ab/tour-native.json","checks/m04-ab/d-compat.json","checks/m04-ab/exploration.json"];
  const pack=spawnSync("git",["archive","--format=tar","--mtime=2026-12-24T00:00:00Z","--output="+resolve(target),"HEAD^{tree}","--",...paths],{cwd:source,stdio:"inherit"});
  assert.equal(pack.status,0);console.log(paths.length,"files",hash(read(target)));
}else{
  const root=realpathSync(target);
  assert.notEqual(root,source);
  const cfg=join(root,"vite.m02-world.config.ts");
  assert(!lstatSync(cfg).isSymbolicLink()&&lstatSync(cfg).nlink===1,"Use a private config copy");
  for(const [name,want] of Object.entries(manifest.host))
    assert.equal(hash(read(join(root,name))),want,"R8 mismatch "+name);
  let code=read(cfg,"utf8");
  const before=hash(code);
  const old='import {habitatPlugin} from "./tools/m04-a/overlay.mjs";\n';
  if(before===manifest.config.a)code=code.replace(old,"").replace("...habitatPlugin(process.env),","");
  if(before!==manifest.config.ab){
    assert.equal(hash(code),manifest.config.r8,"Unexpected Vite config");
    code='import {pairedPlugins} from "./tools/m04-ab.mjs";\n'+code.replace("  plugins:[","  plugins:[...pairedPlugins(process.env),");
  }
  assert.equal(hash(code),manifest.config.ab);
  const missing=[];
  for(const p of files){
    const dest=join(root,p);
    for(let dir=dirname(dest);dir!==root;dir=dirname(dir))if(existsSync(dir))assert.equal(realpathSync(dir),dir);
    if(existsSync(dest)){
      assert.equal(realpathSync(dest),dest);
      assert(read(dest).equals(read(join(source,p))),"Conflicting destination "+p);
    }else missing.push(p);
  }
  for(const p of missing){
    const dest=join(root,p);mkdirSync(dirname(dest),{recursive:true});writeFileSync(dest,read(join(source,p)),{flag:"wx"});
  }
  if(before!==manifest.config.ab)writeFileSync(cfg,code);
  console.log("M04-A+B ready",missing.length,"new files. Default OFF.");
}
