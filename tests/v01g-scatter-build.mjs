// Run from a disposable, B05-pinned overlay. Compare complete asset trees,
// not just entry byte counts or transformed module totals.
import {readFileSync, readdirSync} from "node:fs";
import {join} from "node:path";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const [before,after]=process.argv.slice(2);
const digest=b=>createHash("sha256").update(b).digest("hex");
const hash=f=>digest(readFileSync(f));
const index=path=>Object.fromEntries(readdirSync(path,{recursive:true,withFileTypes:true})
  .filter(entry=>entry.isFile()).map(entry=>join(entry.parentPath,entry.name).slice(path.length+1))
  .sort().map(file=>[file,hash(join(path,file))]));
assert.notEqual(before,after);
const ref=index(before),trial=index(after);
assert.deepEqual(trial,ref);
for(const file of ["index.html","liora.glb","scenery.glb"])assert.equal(ref[file]?.length,64);
assert(Object.keys(trial).some(f=>/^assets\/index-.+\.js$/.test(f)));
const files=Object.fromEntries(["package-lock.json","vite.config.ts","src/eco.ts","src/scatter-trial.ts",
  "src/nature.ts","src/main.ts"].map(f=>[f,hash(f)]));
console.log(JSON.stringify({
  schema:"ws.v01g.scatter-vite/1",BSource:"9f09af27d1541dacc1f8ee4cb83d5e58b036686a",
  baseline:"B05 + B24 public GLBs",overlay:"only src/{nature,eco,scatter-trial}.ts",files,
  command:"vite build --base=./ (separate outDir)",vite:JSON.parse(readFileSync("node_modules/vite/package.json")).version,
  node:process.version,identical:Object.keys(ref).length,outputs:ref,android:"NOT RUN"
},null,2));
