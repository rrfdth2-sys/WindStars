import assert from "node:assert/strict";
import {join} from "node:path";
import {writeFileSync as write} from "node:fs";
import {digest,json,pins} from "../tools/m04-a/pins.mjs";
const [baseline,thin,broad,file]=process.argv.slice(2);
assert(file,"BASELINE_DIR THIN_DIR BROAD_DIR OUTPUT_JSON");
const cases=[baseline,thin,broad].map(dir=>{
  const summary=json(join(dir,"forge.json")),native=json(join(dir,"native.json"));
  const plan=json(join(dir,"habitat.plan.json")),plants=plan.islands[0].plants;
  const rows=json(join(dir,"windcomb-transforms.json"));
  assert.equal(summary.planSHA256,digest(plan));
  assert.equal(summary.recipeSHA256,digest(summary.recipe));
  assert.equal(summary.generated[0].transformsSHA256,digest(rows));
  assert.equal(summary.build.sha256,pins.r8);
  assert.equal(summary.entry,"forge surface-habitat");
  assert.equal(summary.repeats,2);
  assert.equal(native.route.sameAsOriginal,true);
  assert.deepEqual(native.ownersBefore,native.ownersAfterReenable);
  assert(summary.generated[0].support.clear===plants.length&&plants.length===rows.length);
  assert(native.stamps[0].collisionOwner.startsWith("None"));
  const blooms=plants.filter(p=>p.kind==="bloom5");
  return {summary,plants,blooms,anchored:plants.filter(p=>p.kind!=="bloom5")};
});
const [base,a,b]=cases;
const options=base.summary.recipe.sites[0];
assert.equal(base.summary.planSHA256,"c6daceafe8cf9bad54088fde735627e60b94335b8bfa4d69c92bd5e185c62bc2");
assert.deepEqual(a.summary.recipe.sites[0],{...options,flowerDensity:.62});
assert.deepEqual(b.summary.recipe.sites[0],{...options,ribbonWidth:1.22});
for(const variant of [a,b]){
  assert.deepEqual(base.summary.terrain,variant.summary.terrain);
  assert.equal(base.summary.route,variant.summary.route);
  assert.equal(variant.summary.sourceDeltaBytes,0);
  assert.deepEqual(base.anchored,variant.anchored,"Structural plants must stay put");
  assert.notDeepEqual(base.blooms.map(p=>p.xyz),variant.blooms.map(p=>p.xyz));
}
assert(a.blooms.length<base.blooms.length);
const missed=variant=>{
  const reference=new Set(base.blooms.map(p=>JSON.stringify(p.xyz)));
  return variant.blooms.filter(v=>!reference.has(JSON.stringify(v.xyz))).length;
};
assert(missed(b)>=b.blooms.length*.8,"Width control has no spatial effect");
const output={lane:"M04-A",layer:"L0",world:"windstars",build:base.summary.build,test:"node tests/m04-a-variants.mjs",
  status:"PASS_CLI_VARIANTS",fixedStructure:base.anchored.length,rows:cases.map(c=>({
    parameters:c.summary.recipe.sites[0],plan:c.summary.planSHA256,roots:c.plants.length,flowers:c.blooms.length,
    newFlowerCoordinates:missed(c),triangles:c.summary.added.triangles,instances:c.summary.added.instances,
    materials:c.summary.added.materials,guardedRoute:c.summary.route,
    lod:c.summary.generated[0].lod.map(l=>l.triangles),clearance:c.summary.generated[0].support.minBentEnvelopeToWalkM}))};
write(file,JSON.stringify(output,null,2)+"\n",{flag:"wx",mode:0o600});
console.log(output.status,output.rows.map(r=>[r.roots,r.triangles,r.newFlowerCoordinates]));
