import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadForge } from "../tools/forge-loader.mjs";
const data=JSON.parse(readFileSync(process.argv[2]));
const {portalSurvey}=await loadForge("/src/cartography/regional-portal-view.ts");
const scope=data.find(d=>d.caveStudy)?.caveStudy.regional;
const g=portalSurvey(scope);
assert(g&&g.portal==="fern-descent"&&g.runs.length<20);
const underground={x:-114,y:-6.86,z:-81.5};
const witness=[[-112.9976,0,-65.7961],[-112.7182,0,-61.4186],[-114.4066,0,-66.1349],[-111.4825,0,-65.2079]];
for(const [x,y,z] of witness)assert(g.blocks(underground,{x,y,z}));
for(const [camera,frag] of [
  [{x:17.15,y:-2.07,z:47.7},{x:19.2,y:0,z:49.2}],
  [{x:-8.75,y:7.95,z:65.4},{x:14.5,y:0,z:44.1}],
  [{x:-113,y:3,z:-53},{x:-113,y:0,z:-60}],
  [underground,{x:-84,y:-27,z:-178}],
  [underground,{x:-113,y:0,z:-110}],
])assert(!g.blocks(camera,frag));
console.log("PASS only dry alpha leak region; four true ray witnesses, upper/lower real lake, underground water, behind camera and daylight unaffected",JSON.stringify(g.runs));
