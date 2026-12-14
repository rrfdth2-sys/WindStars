import assert from "node:assert/strict";
import {readFileSync,writeFileSync,realpathSync} from "node:fs";
import {dirname,resolve} from "node:path";
import {loadForge} from "../tools/forge-loader.mjs";
import {digest} from "../tools/forge.mjs";
const [input,out,variant]=process.argv.slice(2);
assert(variant===undefined||variant==='grounded'||variant==='roof'||variant==='loading');
assert(input&&out&&realpathSync(dirname(out))===resolve(".studio-build/prism"),"output needs a fresh Prism workspace file");
const read=p=>JSON.parse(readFileSync(p,"utf8")), base=read(input);
const r=read("studio/examples/prism-b19-support.json"), artifact=structuredClone(base);
const {compiler,assertReady}=await loadForge(), run=p=>assertReady(compiler()(p));
const original=run(base);
assert.equal(digest(original),"ad7bb3427d72304143adcfbce78909a860276620c29c92d761e58e528d0363b9");
const group=artifact.areas.find(a=>a.id===r.area).caveStudy.production.find(a=>a.id===r.child);
const fits=group.caveStudy.fittings.filter(f=>r.fittings.includes(f.id));
assert.equal(fits.length,2);
for(const f of fits){
  assert(!f.support);
  f.support=f.id==='entry-collar'&&variant ? (variant==='grounded'?'prism-grounded-v2':'prism-roof-v3') :
    f.id==='loading-bay'&&variant==='loading' ? 'prism-bay-v4' : r.support;
}
const cooked=run(artifact), stripped=structuredClone(cooked);
if(variant==='loading'){
  const b22=structuredClone(cooked);
  b22.find(a=>a.id===r.area).caveStudy.fittings.find(f=>f.id==="loading-bay").support=r.support;
  assert.equal(digest(b22),"2e20a3ca2722d9977140f4a545c9545a0dbba4fd75f335b3deba03537830df2d",
    "loading-bay recovery must preserve every B22 datum except its opt-in");
}
for(const f of stripped.find(a=>a.id===r.area).caveStudy.fittings)delete f.support;
assert.deepEqual(stripped,original,"repair cannot alter coordinates, host data or content closure");
const bad=structuredClone(artifact);
bad.areas.find(a=>a.id===r.area).caveStudy.production.find(a=>a.id===r.child).caveStudy.fittings.find(a=>a.id==="loading-bay").at[0]+=.25;
assert.throws(()=>run(bad),/锚件/);
writeFileSync(out,JSON.stringify(artifact)+"\n",{flag:"wx"});
console.log(JSON.stringify({base:digest(original),candidate:digest(cooked),fixtureIds:fits.map(f=>f.id)}));
