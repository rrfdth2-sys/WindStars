import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import {Vector3} from "three";
import {loadForge} from "../tools/forge-loader.mjs";
import {withBrowser} from "./browser.mjs";

const prev="c85faab455e7a0a68236bd7f5007182e618e28a3";
const receipt=JSON.parse(readFileSync("checks/m01game/rail-qa3.json"));
const priorAPK=process.env.QA3_APK;
assert(priorAPK,"verify the exact QA3 baseline archive");
const hash=b=>createHash("sha256").update(b).digest("hex");
assert.equal(hash(readFileSync(priorAPK)),receipt.APK.sha256);
const baseline=JSON.parse(execFileSync("git",["show",prev+":studio/examples/m01-gameplay-line.json"]));
const recipe=JSON.parse(readFileSync("studio/examples/m01-gameplay-line.json"));
const {compileRailLine}=await loadForge("/src/cartography/rail-line.ts");
const {railFrame,wheelCenterM,bogieOffsets,wheelRadiusM,railHeadTopM}=await loadForge("/src/cartography/rail-volume.ts");
function contacts(spec,articulated){
  const line=compileRailLine(spec);
  const metrics={samples:0,minM:Infinity,maxM:-Infinity,maxLateralM:0,overTolerance:0};
  for(const r of Object.values(line.routes))for(let s=1.25;s<r.lengthM-1.25;s+=.085){
    const chassis=railFrame(r.at(s));
    for(const ds of bogieOffsets)for(const z of [-line.gaugeM/2,line.gaugeM/2]){
      const axle=railFrame(r.at(s+ds));
      const head=axle.p.clone().addScaledVector(axle.u,railHeadTopM).addScaledVector(axle.right,z);
      const bottom=articulated?new Vector3(0,wheelCenterM-wheelRadiusM,z).applyQuaternion(axle.q).add(axle.p)
        :new Vector3(ds,.363-.16,z).applyQuaternion(chassis.q).add(chassis.p);
      const delta=bottom.clone().sub(head);
      const y=delta.dot(axle.u),lat=delta.dot(axle.right);
      metrics.minM=Math.min(metrics.minM,y);metrics.maxM=Math.max(metrics.maxM,y);
      metrics.maxLateralM=Math.max(metrics.maxLateralM,Math.abs(lat));metrics.samples++;
      if(y<-.003 || y>.003)metrics.overTolerance++;
    }
  }
  return metrics;
}
const old=contacts(baseline,false),newer=contacts(recipe,true);
assert(old.minM<-.007&&old.overTolerance>10,"actual QA3 fixed bogie contribution");
assert(newer.minM>-.003&&newer.maxM<.003&&newer.maxLateralM<.003);
assert.equal(newer.overTolerance,0);
const original=compileRailLine(baseline),current=compileRailLine(recipe);
assert.equal(original.routes.main.lengthM,current.routes.main.lengthM);
const banks=Object.values(current.routes).flatMap(r=>r.edges.map(e=>e.bankDeg));
assert(Math.max(...banks)>=8&&Math.min(...banks)<=-8);
const invalid=structuredClone(recipe);invalid.common[1].bankDeg=14;
assert.throws(()=>compileRailLine(invalid),/bank angle/);

let footing;
await withBrowser(async page=>{
 await page.goto("/__blank");
 footing=await page.evaluate(async recipe=>{
  const {R,T}=await import("/tests/m01p-host-deps.ts");
  const {createServiceWalkway}=await import("/src/cartography/rail-walkway.ts");
  const {compileRailLine}=await import("/src/cartography/rail-line.ts");
  await R.init();
  const line=compileRailLine(recipe),world=new R.World({x:0,y:0,z:0}),solids=new Set();
  const walk=createServiceWalkway(line,new T.Group(),world,()=>{},c=>solids.has(c.handle),true);
  world.updateSceneQueries();
  let samples=0,both=0,one=0;
  for(const r of Object.values(line.routes)){
    for(let s=line.homeM;s<=r.berthM;s+=.16){
      const options=[1,-1].map(side=>walk.landing(r.branch,s,side)).filter(l=>l&&walk.clearPath(l));
      if(!options.length)throw Error("no safe exit on "+r.branch+" "+s);
      samples++;if(options.length===2)both++;else one++;
    }
  }
  const legal=side=>{const spot=walk.landing("main",13.72,side);return !!spot&&walk.clearPath(spot);};
  function block(side){
   const p=walk.target("main",13.72,side);
   const c=world.createCollider(R.ColliderDesc.cuboid(.51,.96,.39).setTranslation(p.x,p.y+.96,p.z));
   solids.add(c.handle);world.updateSceneQueries();return c;
  }
  const clear=legal(-1)&&legal(1);
  const right=block(1),leftEscape=!legal(1)&&legal(-1);
  solids.delete(right.handle);world.removeCollider(right,false);world.updateSceneQueries();
  block(-1);const rightEscape=!legal(-1)&&legal(1);
  block(1);const bothDeny=!legal(1)&&!legal(-1);
  const skipped=walk.skippedCrossings;
  world.free();
  return {samples,both,one,skipped,clear,leftEscape,rightEscape,bothDeny};
 },recipe);
});
assert(footing.clear&&footing.leftEscape&&footing.rightEscape&&footing.bothDeny);
assert(footing.one>0&&footing.skipped>0);
console.log(JSON.stringify({schema:"windstars.rail.qa4.geometry.v1",qa3APK:receipt.APK.sha256,
  qa3FixedAxles:old,qa4FrameTrackedAxles:newer,footing,banks:[Math.min(...banks),Math.max(...banks)],
  limits:"Analytic sample of the shape frames used by the retained production renderer, not additional wheel physics. QA3 had fixed camera/no yaw drag; existing signed-payload seated, grade and off-station egress were executed in that exact APK."}));
