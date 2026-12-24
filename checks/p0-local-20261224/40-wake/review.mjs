// Read-only replay of already measured full-world intervals. Run in the 40-wake directory.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const pins={
  "35-water/opt.build.json": "7f34aadd879d293efdb3ec77f66c700be5f7cf50",
  "35-water/web-opt-meadow.json": "62a52a7f65bcb5c5be55505fa8275d30f79cee4b",
  "35-water/web-opt-tide.json": "5897204e075fd9a93e94c19fc278f2b48628d706",
  "38-draw/web-query-meadow.json": "1bb80c92c3ba5aea03c717783be26e9d0a4c1955",
  "39-simulation/diagnosis.json": "6155dfcc3dba07e1f472ea5461cfe289d0646321"
};
const load=n=>{
  const b=readFileSync(new URL("../"+n,import.meta.url));
  assert.equal(createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex"),pins[n],n);
  return JSON.parse(b);
};
const build=load("35-water/opt.build.json");
for(const f of ["SOLVER_REGIONS","DOCK_SWEEP","DOCK_LEAVES","LOCAL_INDEX"])assert.equal(build.flags["VITE_WS_PRIVATE_P0_"+f],"1");
assert.equal(build.inventory.sha256,"12a2f4696dfe02a3566dc6b56fcec32708ab666ffbcbe3e5c8698bbd93689897");
const prior=load("39-simulation/diagnosis.json").trials.filter(t=>t.mode!=="velocity");
assert.equal(prior.length,2);
assert(prior.every(t=>t.moving===852&&t.maxV>0&&t.changed===0));
const r=n=>Number(n.toFixed(4));
function derive(file) {
 const data=load(file);
 assert.equal(data.status,"PASS");assert.deepEqual(data.source,build.inventory);
 assert.equal(data.after.quality,1);
 const start=data.afterIdle?"afterIdle":"preIdle",a=data[start],b=data.afterWalk;
 const diff=(name,key)=>b[name][key]-a[name][key];
 for(const x of [a,b]){
  assert.equal(x.clock.step,x.cells.steps);assert.equal(x.clock.step,x.solver.steps);
  assert.equal(x.solver.steps,x.solver.restored);
  assert.equal(x.solver.bypass,0);assert(x.solver.remaining>0);assert(!x.cells.fallback);
  assert(x.cells.active<x.cells.total&&x.cells.buffers.every(Boolean));
  assert.deepEqual(x.res,[1280,720]);assert.match(x.gpu,/RX 7700S/);
 }
 const steps=diff("clock","step"),frames=diff("clock","frames");
 assert(steps>0&&frames>0);assert.equal(diff("cells","controllers"),steps);
 const checks=diff("solver","scans"),full=diff("cells","scans"),reused=checks-full;
 // solver.scans includes the cached path, whereas cells.scans is after the reuse early return.
 // visits counts the wake() callback for an individual tile, including empty or repeated keys.
 const calls=diff("solver","visits"),retired=-diff("solver","unvisited");
 assert(full>=0&&reused>=0&&calls>=retired&&retired>=0);
 assert.equal(checks,1414*steps);assert.equal(full,232*steps);assert.equal(reused,1182*steps);
 const ms=k=>diff("clock",k),warm=ms("warm"),frame=ms("frame");
 assert(frame>ms("sim")&&ms("sim")>=warm&&warm>0);
 return {file,start,end:"afterWalk",steps,frames,solverSweeps:checks,
  fullSweepsBeforeUnionReject:full,dockReusesDerived:reused,
  perStep:{solverChecks:r(checks/steps),fullSweeps:r(full/steps),dockReuses:r(reused/steps),tileCalls:r(calls/steps)},
  tileCalls:calls,removedKeys:retired,activated:diff("solver","activated"),
  sealedChanges:diff("cells","changes"),queries:diff("cells","queries"),
  fullIndexes:diff("cells","fullIndexes"),maskedAtEnd:b.solver.masked,solverBypasses:diff("solver","bypass"),
  timeMs:{warm:r(warm),frame:r(frame),sim:r(ms("sim")),native:r(ms("native"))},
  meanMsPerFrame:{warm:r(warm/frames),frame:r(frame/frames),sim:r(ms("sim")/frames),native:r(ms("native")/frames)},
  warmSharePct:r(warm*100/frame),warmMsPerStep:r(warm/steps)};
}
const windows=["35-water/web-opt-meadow.json","38-draw/web-query-meadow.json","35-water/web-opt-tide.json"].map(derive);
console.log(JSON.stringify({stage:"P0-40",base:"f853b82a3d76727992b400f8ae752fe51e89f0f7",web:build.inventory,
 status:"HOLD",runtimeChanged:false,source:"Existing Windows full-world captures of P0-35. No new browser run.",
 window:"After idle (or preIdle for Tide) to afterWalk, includes key dispatch and settling. Different from the timed key-only FPS window.",
 meaning:"warm is the entire pre-step hook, not just the expense of visiting tiles. Separate query-time reach() scans have no measured candidate counts. CPU time share is not an FPS prediction.",
 windows},null,2));
