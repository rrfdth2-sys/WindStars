// One strict branch-entry comparison, no player or dispatch acceptance.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
import { manual, ready, withBrowser } from "./browser.mjs";

const [base, candidate, archive, out] = process.argv.slice(2);
const proof=JSON.parse(readFileSync("checks/m2/b3-entry-geometry-v1.json"));
const archived=JSON.parse(readFileSync("checks/m2/b3-rolling-18.json"));
const sha=b=>createHash("sha256").update(b).digest("hex");
const b=readFileSync(base),c=readFileSync(candidate),origin=readFileSync(archive);
assert.equal(proof.authority,"HOLD");
assert.equal(sha(b),proof.baseSha256);
assert.equal(sha(c),proof.sha256);
assert.equal(sha(origin),archived.rolling.privateTraceSha256);
assert(proof.archiveClearanceDeltaM>.003&&proof.allOtherBuffersUnchanged&&proof.sameUpperPlaneAndUndersideY);
const archivedFrames=JSON.parse(origin)[0].data[0].frames;
mkdirSync(out,{recursive:true});
const sourceNames=["m2-b3-entry.mjs","m2_b3_leadin.py","m2-b3-roll.mjs","m2-native-rig.mjs",
  "m2-b3-assembly.mjs","m2-b3-stock.mjs","m2-b3-shape-bound.mjs","m01m2-seat-interlock.mjs"];
await withBrowser(async (page,context,url,browser)=>{
 await page.route("**/__b3_entry_original.glb",r=>r.fulfill({contentType:"model/gltf-binary",body:b}));
 await page.route("**/__b3_entry_lead.glb",r=>r.fulfill({contentType:"model/gltf-binary",body:c}));
 await manual(page);await page.goto("/");await ready(page);
 const record=await page.evaluate(async ()=>{
   const deps=await import("/tests/m01p-host-deps.ts");
   const {runLeadIn}=await import("/tests/m2-b3-roll.mjs");
   const {scene,camera,renderer,p,phys}=debug;
   const loader=new deps.GLTFLoader();
   const state=()=>JSON.stringify([localStorage,sessionStorage,p.toArray(),phys.carriers.length]);
   const before=state();
   const base=(await loader.loadAsync("/__b3_entry_original.glb")).scene;
   const lead=(await loader.loadAsync("/__b3_entry_lead.glb")).scene;
   const render=(rig)=>{
      const X=rig.origin.X+rig.group.position.x,Y=rig.origin.Y+rig.group.position.y,Z=rig.origin.Z+rig.group.position.z;
      const pos=camera.position.clone(),q=camera.quaternion.clone();
      camera.position.set(X+6.4,Y+3.2,Z+4.3);camera.lookAt(new deps.T.Vector3(X+5.45,Y+.20,Z));
      camera.updateMatrixWorld();renderer.render(scene,camera);renderer.getContext().finish();
      camera.position.copy(pos);camera.quaternion.copy(q);camera.updateMatrixWorld();
   };
   const control=runLeadIn(deps,{steelRod:true,single:base},scene);
   const changed=runLeadIn(deps,{steelRod:true,single:lead},scene,render);
   return {unchanged:before===state(),baseline:control,candidate:changed,
     rapier:deps.R.version(),three:deps.T.REVISION};
 });
 const {baseline,candidate:variant}=record;
 assert(record.unchanged);

 const old=archived.rolling.trials[0];
 const reading=baseline.rows[0].frames;
 let identicalPrefix=0;
 while(identicalPrefix<reading.length&&identicalPrefix<archivedFrames.length&&
       JSON.stringify(reading[identicalPrefix])===JSON.stringify(archivedFrames[identicalPrefix])) identicalPrefix++;
 assert(identicalPrefix>=100,"unmatched pre-entry reference");
 // Additional per-step readbacks changed source/JIT; preserve the actual
 // difference rather than claim exact full-trajectory reproduction.
 const identity=t=>[t.reason,t.wheel,t.tick,t.substep,t.lock,t.occupied,t.shaftNs];
 assert.deepEqual(identity(baseline.lost),identity(old.lost));
 const metres=Math.abs(baseline.lost.s-old.lost.s);
 const count=t=>t.legs[0].wheels.map(w=>w.zeroReactionChecks.length);
 assert.deepEqual(count(baseline),count(old));
 assert(metres<.0005,"archived trigger world position mismatch");
 assert(baseline.legs[0].wheels[2].zeroReactionChecks[0].shape.minSeparationM>0);
 assert.equal(baseline.legs[0].peakImpacts[0].role,"switch_blade_str_side:4");
 // Separate private detailed traces from the small public report.
 const traces={schema:"m2.b3.entry.trace.v1",
    substepColumns:["tick","substep","cartX","cartZ","cartSpeed","lock","occupied","wheels"],
    wheelIds:["rear -Z","rear +Z","front -Z","front +Z"],
    wheelColumns:["x","y","z","vy","upwardManifold","rawUpwardNs","flange"],
    flangeColumns:["role","rawImpulseNs","normalX","normalY","normalZ","gapM"],
    tests:[baseline,variant].map(t=>({rows:t.rows,entry:t.entryOnly.trace}))};
 const text=JSON.stringify(traces)+"\n";
 const picture=await page.screenshot({timeout:90000});
 const summarize=t=>{
    const leg=t.legs[0];
    const approach=t.entryOnly.trace.filter(row=>row[0]*6+row[1]<=t.lost.tick*6+t.lost.substep);
    const impact=(rows,i)=>{
      let peak=null;
      for(const row of rows)for(const event of row[7][i][6])
        if(!peak||event[1]>peak.flange[1]) peak={tick:row[0],substep:row[1],cartX:row[2],
           wheelX:row[7][i][0],treadNs:row[7][i][5],wyMps:row[7][i][3],flange:event};
      return peak;
    };
    return {lost:t.lost,observedTicks:leg.ticks,range:{armedUntilM:t.entryOnly.entryStopM,maxWheelX:t.maxWheelX,
      heelM:t.entryOnly.boundM},numbers:{massKg:t.assemblyKg,substeps:t.substeps,filletM:t.filletM,
      solverExtra:t.solverExtra,pgs:t.internalPgs,commandSpeedMps:t.targetMps},stop:leg.stop,
      sameHardware:t.oneSet,tripStop:Object.fromEntries(Object.entries(leg.tripStop).filter(([k])=>k!=="rows")),
      deniedWhileOccupied:t.deniedWhileOccupied,benchTickMs:t.benchTickMs,offRail:leg.bodyOrNonrail,
      wheels:leg.wheels.map((w,i)=>({id:w.id,missingManifoldSubsteps:approach.filter(r=>!r[7][i][4]).length,
          zeroSubsteps:w.zeroReactionChecks.length,noManifoldWitnesses:w.zeroReactionChecks.filter(z=>!z.manifold).length,
          firstZero:w.zeroReactionChecks[0]??null, minFlangeGapM:w.gap.head,peakFlangeBeforeCut:impact(approach,i)})),
      atArchiveFirstImpact:(()=>{const row=approach.find(r=>r[0]===118&&r[1]===5);
        return row?{cartXM:row[2],frontNegativeZ:row[7][2]}:null})()};
 };
 const aa=summarize(baseline),bb=summarize(variant);
 const evidence={schema:"m2.b3.entry.compare.v1",scope:"single forward branch entry with unchanged external drawbar and strict brake",
   baseSha256:sha(b),candidateSha256:sha(c),baselineArchivedRawSha256:sha(origin),comparisonPrivateRawSha256:sha(text),
   imageSha256:sha(picture),sourceSha256:Object.fromEntries(sourceNames.map(k=>[k,sha(readFileSync("tests/"+k))])),
   gameStorageAndPlayerUnchanged:record.unchanged,chromium:browser.version(),rapier:record.rapier,three:record.three,
   archivedReference:{observedFrames:archivedFrames.length,identicalPrefix,positionDifferenceAtFirstTriggerM:metres,
     matchedTriggerIncident:true,matchedWheelLossCounts:true},baseline:aa,candidate:bb,
   entryObservation:bb.lost.reason==="ENTRY_LIMIT"&&bb.wheels.every(w=>w.zeroSubsteps===0)&&!bb.offRail.length?
       "NO LOSS IN THIS SINGLE BOUNDED ENTRY":"HOLD; FAILED OR NOT REACHED",
   note:"Raw Rapier normal impulses are comparative readouts, not calibrated force or load. Nonzero manifolds alone do not mean support.",
   furtherTravel:"NOT RUN",reverse:"NOT RUN",authority:"HOLD",gamePlay:"HOLD",android:"NOT RUN"};
 writeFileSync(join(out,"entry-traces.json"),text,{flag:"wx"});
 writeFileSync(join(out,"entry-diagnostic.png"),picture,{flag:"wx"});
 writeFileSync(join(out,"entry-report.json"),JSON.stringify(evidence,null,2)+"\n",{flag:"wx"});
 console.log(JSON.stringify({result:evidence.entryObservation,base:aa.lost,candidate:bb.lost,
      zeros:[aa,bb].map(x=>x.wheels.map(w=>w.zeroSubsteps)),sha:evidence.comparisonPrivateRawSha256}));
},{viewport:{width:1040,height:520},deviceScaleFactor:1,isMobile:false,hasTouch:false});

