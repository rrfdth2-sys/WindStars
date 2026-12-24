import assert from "node:assert/strict";
import {join} from "node:path";

import {withHost} from "../tools/m04-a/native-host.mjs";
import {json,digest,pins} from "../tools/m04-a/pins.mjs";
import {sites} from "../tools/m04-a/sites.mjs";
import {cameraEvidence} from "../tools/m04-a/audit.mjs";
import {styleEvidence,sightEvidence} from "../tools/m04-a/sight.mjs";
const [rec,atlas,proof,before]=process.argv.slice(2);
assert(before,"RECOVERY ATLAS PROOF_DIR BEFORE");
const plan=json(join(proof,"habitat.plan.json")),evidence=json(join(proof,"native.json"));
assert.equal(evidence.planSHA256,digest(plan));assert.equal(evidence.build.sha256,pins.r8);
await withHost(rec,atlas,async base=>{
  const {mountHabitat}=await base.mod("cartography/m04-a-surface");
  const layer=mountHabitat(base.scene,base.collection,plan);
  base.scene.updateMatrixWorld(true);
  const zones=plan.islands.map(p=>sites.find(z=>z.id===p.site));
  const originals=zones.map(z=>json(join(before,z.id+"-before.json")));
  const style=styleEvidence(base,layer,plan,zones);
  const sight=sightEvidence(base,layer,originals,zones,cameraEvidence);
  const record={lane:"M04-A",world:plan.world,build:base.build,planSHA256:digest(plan),
    layer:"L0",test:"certify / tests/m04-a-sight.mjs",status:"PASS_NATIVE_LOCAL_RAYS",style,sight};
  assert.deepEqual(JSON.parse(JSON.stringify(record)),json(join(proof,"sight.json")));
  console.log(sight.map(s=>[s.site,s.tests.map(t=>t.clearTips),s.sweep.map(t=>t.cpu.objects)]));
  layer.dispose();
});
