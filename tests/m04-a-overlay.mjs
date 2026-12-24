import assert from "node:assert/strict";
import {join,resolve} from "node:path";
import {readFileSync as read} from "node:fs";
import {habitatPlugin} from "../tools/m04-a/overlay.mjs";
import {buildEnv,pins,json} from "../tools/m04-a/pins.mjs";
const [root]=process.argv.slice(2);
assert(root,"MEASURED_PLAN_DIR");
const env={...buildEnv,WS_M02_DISTRICT_SHA256:pins.field,WS_U01_FLORA_SHA256:pins.surface,
  WS_M02_UNIFIED:"1",WS_M04_A_MODE:"on",WS_M04_A_PLAN:join(root,"habitat.plan.json")};
const sha=json(join(root,"native.json")).planSHA256;
assert.deepEqual(habitatPlugin({}),[]);
const invalid=[{WS_M04_A_MODE:""},{WS_M04_A_PLAN:""},{WS_M04_A_MODE:"query"},{WS_M02_UNIFIED:""},
  {WS_ANDROID_RAIL_PREVIEW:"shaft"},{WS_ANDROID_RAIL_PREVIEW_MINI:"1"},{WS_M03_RIVER_LOOKOUT_RECEIPT:"1"},
  {WS_M02_DISTRICT_SHA256:"altered"},{WS_U01_FLORA_SHA256:"altered"},{WS_RECOVERY_SEALED_FORGE:""},
  {VITE_WS_PRIVATE_FORGE_COLD_COHORT:""},{WS_M04_A_PLAN:join(root,"native.json")}];
for(const change of invalid)assert.throws(()=>habitatPlugin({...env,...change}));
for(const mode of ["on","compare"]){
  const [plugin]=habitatPlugin({...env,WS_M04_A_MODE:mode});
  assert.throws(()=>plugin.generateBundle());
  assert.equal(plugin.transform("noop",resolve("src/game.ts")),null);
  const file=resolve("src/main.ts"),body=read(file,"utf8");
  assert.throws(()=>plugin.transform(body+" ",file));
  const source=plugin.transform(body,file);
  plugin.generateBundle();
  assert(source.includes("meadow04.update(camera, quality, underground)"));
  assert.equal(source.includes("witness04."),mode==="compare");
  assert.equal(source.includes(sha),mode==="compare");
  if(mode==="compare"){
    assert(source.indexOf("witness04.place()")<source.indexOf("lod(camera, quality, underground);"));
    assert(source.indexOf("witness04.afterPasses(")>source.indexOf("grade.apply("));
  }
}
console.log("PASS: 12 refusals, ordinary build OFF, opt-in and comparison isolated.");
