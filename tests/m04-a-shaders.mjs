import assert from "node:assert/strict";
import {writeFileSync} from "node:fs";
import {withHost} from "../tools/m04-a/native-host.mjs";
import {checkPrograms} from "../tools/m04-a/link.mjs";
import {json,digest} from "../tools/m04-a/pins.mjs";
import {dirname,join} from "node:path";
const [rec,atlas,file,out]=process.argv.slice(2);
assert(out,"RECOVERY ATLAS VERIFIED_PLAN NEW_OUTPUT");
const plan=json(file),evidence=json(join(dirname(file),"native.json"));
assert.equal(evidence.planSHA256,digest(plan));
await withHost(rec,atlas,async base=>{
  const {mountHabitat}=await base.mod("cartography/m04-a-surface");
  const layer=mountHabitat(base.scene,base.collection,plan);
  const result=checkPrograms(base,layer);
  writeFileSync(out,JSON.stringify({lane:"M04-A",world:plan.world,build:base.build,planSHA256:digest(plan),
    layer:"L0",test:"node tests/m04-a-shaders.mjs",...result},null,2)+"\n",{flag:"wx",mode:0o600});
  console.log(result.version,result.renderer,"linked",result.linked);
  layer.dispose();
});
