// Timings are host workload receipts, not frame rates or real-device QA.
// Compiler runs have an empty memo. Shell timings use the shared geometry;
// the library is loaded before timing, separately from git checkout/assets.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { loadForge } from "../tools/forge-loader.mjs";
import { modelTrial, signatures } from "./s6-geometry.mjs";
import { digest } from "../tools/forge.mjs";
const project = JSON.parse(readFileSync(process.argv[2]));
const api = await loadForge(), n = 21;
const { buildWest } = await loadForge("/src/cartography/west-cuts.ts");
function run(f) {
  f(); // warm Vite/SSR once, not the region compiler memo itself
  const wall = [], cpu = [];
  let result;
  for (let i=0;i<n;i++) {
    const cpuStart=process.cpuUsage(), wallStart=performance.now();
    result=f();
    wall.push(performance.now()-wallStart);
    const used=process.cpuUsage(cpuStart);
    cpu.push((used.user+used.system)/1e3);
  }
  const order=(s)=>s.sort((a,b)=>a-b);
  return {result,repeat:n,wallMedianMs:+order(wall)[n>>1].toFixed(3),
    cpuMedianMs:+order(cpu)[n>>1].toFixed(3),wallP95Ms:+wall[Math.ceil(n*.95)-1].toFixed(3)};
}
console.log("Node",process.version,"host",process.platform,process.arch);
const baseline = api.compile(project);
const proof = api.assertReady(baseline);
for (let i=0;i<project.areas.length;i++) {
  const a=project.areas[i];
  const one={...project,areas:[a]};
  const {result,...metrics}=run(()=>api.assertReady(api.compiler()(one))[0]);
  assert.deepEqual(result,proof[i]);
  console.log(a.id,"compile",JSON.stringify(metrics),digest(result));
  if (result.caveStudy?.west?.length) {
    for(const cut of result.caveStudy.west) {
      const position=[-144,-9.7,-(cut.from+cut.to)/2,"L-1"];
      const part={...structuredClone(a),start:position,caveStudy:{...a.caveStudy,west:[cut]}};
      const {result:one,...compile}=run(()=>api.assertReady(api.compiler()({...project,areas:[part]}))[0]);
      const {result:shape,...mesh}=run(()=>buildWest(one.caveStudy).packet);
      console.log(cut.id,"cut compile",JSON.stringify(compile),"shared shell",JSON.stringify(mesh),shape.stats.facets,signatures(shape).positions);
    }
  } else if (result.caveStudy) {
    const {result:mesh,...timings}=run(()=>modelTrial(result));
    console.log(a.id,"shared-shell",JSON.stringify(timings),mesh.stats.facets,signatures(mesh).positions);
  }
}
