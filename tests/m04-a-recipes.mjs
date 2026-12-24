import assert from "node:assert/strict";
import {loadForge} from "../tools/forge-loader.mjs";
import {run} from "../tools/forge.mjs";
import {json} from "../tools/m04-a/pins.mjs";

const {validateMeadow,windcombSample}=await loadForge("/studio/forge/m04-a-habitat.ts");
const seed=json("studio/examples/m04-a/windcomb.json");
assert.deepEqual(seed,windcombSample);
const q=seed.sites[0],site=diff=>({sites:[{...q,...diff}]});
const rejected=[
  {layer:"L-1"},{world:"other"},{lane:"M03"},{schema:2},{enabled:true},{sites:[]},
  {sites:[q,q]},site({site:"silver-yard"}),site({site:"mirror-north"}),site({rock:0}),
  site({model:"Rock_Medium_1"}),site({plot:495}),site({collision:"box"}),site({path:[[0,0]]}),
  site({x:12}),site({seed:0.2}),site({seed:-1}),site({seed:NaN}),site({seed:0x80000000}),
  site({flowerDensity:.54}),site({flowerDensity:1.26}),site({flowerDensity:"1"}),
  site({ribbonWidth:Infinity}),site({ribbonWidth:.64}),site({ribbonWidth:1.26})
];
for(const delta of rejected)assert.throws(()=>validateMeadow({...seed,...delta}));
for(const name of ["windcomb","windcomb-thin","windcomb-broad","petalshade","meadow-pair"]){
  const valid=json("studio/examples/m04-a/"+name+".json");
  assert.equal(validateMeadow(valid),valid);
}
await assert.rejects(run(["surface-habitat","bad"]));
await assert.rejects(run(["surface-habitat",".",".",".","studio/examples/m04-a/windcomb.json","."]),/Keep prior proof/);
console.log("PASS",rejected.length,"wrong fields/ranges, 5 recipes, CLI usage + overwrite protection");
