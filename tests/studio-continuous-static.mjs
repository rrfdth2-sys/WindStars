import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {performance} from "node:perf_hooks";
import {loadForge} from "../tools/forge-loader.mjs";
import {digest} from "../tools/forge.mjs";
const [file,output]=process.argv.slice(2);
const read=p=>JSON.parse(readFileSync(p,"utf8"));
const recipe=read("studio/examples/s6b-continuous-lookout.json");
const {compiler,assertReady,parseProject}=await loadForge();
const {applyContinuous}=await loadForge("/studio/forge/continuous.ts");
const {inspectRegional}=await loadForge("/src/cartography/regional-rock.ts");
const base=parseProject(read(file));
const cached=compiler(), b=assertReady(cached(base));
const stamp=performance.now();
const plan=applyContinuous(base,recipe);
const adapterMs=performance.now()-stamp;
const pass=cached(plan.project);
assert.deepEqual(pass.rebuilt,[recipe.area]);
const c=assertReady(pass);
const combinedMs=performance.now()-stamp;
const replay=applyContinuous(plan.project,recipe,plan.ownership);
assert.deepEqual(replay.project,plan.project);
assert(replay.report.every(a=>a.state==="unchanged"));
const noop=cached(replay.project);
assert.deepEqual(noop.rebuilt,[]);
assert.deepEqual(assertReady(noop),c);
assert.deepEqual(b[0],c[0]);
const stem=(rows)=>rows.find(d=>d.id===recipe.area).caveStudy.regional;
const [older,now]=[stem(b),stem(c)];
function withoutPockets(rows){
 return rows.map(o=>({ ...o,caveStudy:!o.caveStudy?undefined:{
  ...o.caveStudy,regional:{...o.caveStudy.regional,cuts:o.caveStudy.regional.cuts.map(({pockets,...fields})=>fields)}
 }}));
}
assert.deepEqual(withoutPockets(b),withoutPockets(c));
assert.deepEqual(inspectRegional(older),inspectRegional(now));
const tweak=structuredClone(recipe);tweak.segments=[tweak.segments[1]];
tweak.segments[0].recipe.terrainRelief.amplitude=.77;
const replan=applyContinuous(plan.project,tweak,plan.ownership);
assert.throws(()=>applyContinuous(plan.project,tweak),/人工修正/);
const manual=structuredClone(plan.project);
manual.areas[1].caveStudy.production.find(x=>x.id==="gallery-seep-study").caveStudy.regional.cuts[0].pockets[0].relief=.33;
assert.throws(()=>applyContinuous(manual,tweak,plan.ownership),/人工修正/);
const local=cached(replan.project);
assert.deepEqual(local.rebuilt,[recipe.area]);
const regenerated=assertReady(local);
assert.deepEqual(regenerated[0],c[0]);
for(const cut of stem(regenerated).cuts)
  if(cut.target!=="river-balcony")assert.deepEqual(cut,now.cuts.find(p=>p.target===cut.target));
assert.notDeepEqual(stem(regenerated),now);
const dup=structuredClone(recipe);
dup.segments.push(structuredClone(dup.segments[0]));
assert.throws(()=>applyContinuous(base,dup),/重复/);
const overlap=structuredClone(recipe);overlap.segments.push(structuredClone(overlap.segments[1]));
overlap.segments[2].recipe.prefix="lookout-duplicate";
assert.throws(()=>assertReady(cached(applyContinuous(base,overlap).project)),/重叠/);
const result={inputsBytes:Buffer.byteLength(JSON.stringify(recipe)),adapterMs,combinedMs,
  git:"B16 plus pinned G03/G04; inspect HEAD for this isolated checkout",
  engineTokens:null, manualRecipeCorrections:0, areasUnchanged:b.length-1, protectedSurvey:inspectRegional(now),
  output:{base:digest(b),composed:digest(c),localRegeneration:digest(regenerated)},sections:plan.report,
  tests:["same input same bytes","deterministic local regeneration","unchanged B16 fields and unnamed areas","old wet guard equality","reject duplicate ids, overlap and manual replacement"]};
if(output)writeFileSync(output,JSON.stringify(result,null,2)+"\n");
console.log(JSON.stringify(result,null,2));
