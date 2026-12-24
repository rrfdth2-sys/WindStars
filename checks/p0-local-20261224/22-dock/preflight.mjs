// Read-only, no writes. Run from an isolated app root, with this file next to its manifest.
import fs from "node:fs";
import {resolve,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
const dir=dirname(fileURLToPath(import.meta.url));
const state=process.argv[2]??"before";
assert(["before","after","windows"].includes(state));
const name=state==="windows"?"windows-uncommitted.patch":"runtime.patch";
const file=resolve(dir,name),m=JSON.parse(fs.readFileSync(resolve(dir,"manifest.json")));
const sha=f=>createHash("sha256").update(fs.readFileSync(f)).digest("hex");
assert.equal(sha(file),m.patches[name].sha256,name);
const paths=["src/cartography/m02-s43-carrier.ts","src/world/sealed-cells.ts","src/world/dock-sweep.ts"];
if(state==="windows")paths.push("tests/p0-dock-native.mjs");
for(const path of paths){
  const expected=state==="windows"?m.windowsHead[path]:m.source[path][state];
  if(expected===null)assert(!fs.existsSync(path),"Already present: "+path);
  else assert.equal(sha(path),expected,path+" differs. Stop and inspect.");
}
execFileSync("git",["-c","core.autocrlf=false","apply","--check","--whitespace=error-all",
  ...(state==="after"?["--reverse"]:[]),file],{stdio:"inherit"});
console.log("PASS",state,name,paths.length,"paths checked, no edits.");
