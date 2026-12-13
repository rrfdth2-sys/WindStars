// Same Vite compiler as Studio; no separate report algorithm.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {loadForge} from "../tools/forge-loader.mjs";
import {digest} from "../tools/forge.mjs";
import {signatures} from "./s6-geometry.mjs";
const api=await loadForge(), {buildWest}=await loadForge("/src/cartography/west-cuts.ts");
const input=JSON.parse(readFileSync(process.argv[2]));
const valid=()=>structuredClone(input);
const safe=api.assertReady(api.compile(input)).find(a=>a.caveStudy?.west?.length);
const one=buildWest(safe.caveStudy).packet;
assert.deepEqual(signatures(buildWest(safe.caveStudy).packet),signatures(one));
const variants=[
  (p)=>p.west[0].from=73.8,(p)=>p.west[0].to=79,(p)=>p.west[1].to=108.1,
  (p)=>p.west[1].from=102,(p)=>p.west[0].relief=5,(p)=>p.west[0].frames=2,
  (p)=>p.west[1].frames=3,(p)=>p.west[1].id="ornamental-water",
  (p)=>p.west[0].other="newCode",(p)=>p.preserveLegacy=false,
  (p)=>p.west.push(p.west[0]),(p)=>p.keep=[[0,1,2]],
];
for (const change of variants) {
  const item=valid();
  change(item.areas.at(-1).caveStudy);
  assert.throws(()=>api.assertReady(api.compile(item)),"authoring slipped unsupported dry wall placement");
}
const re=valid();re.areas.at(-1).caveStudy.west[0].profile="stope";
const changed=api.assertReady(api.compile(re)).find(a=>a.caveStudy?.west);
assert.notEqual(signatures(buildWest(changed.caveStudy).packet).positions,signatures(one).positions,
  "profiles must change silhouette rather than only palette");
console.log("PASS immutable approved dry geometry, two profiles and",variants.length,
  "invalid cases rejected; no added model, object, water, route or floor",one.stats.facets,digest(safe));
