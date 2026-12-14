import {createHash} from "node:crypto";
import assert from "node:assert/strict";
import {checkQuality,QUALITY_VERSION,QUALITY_AREAS} from "../tools/forge-quality.mjs";

const proof=(id="synthetic",hex="a")=>({id,sha256:hex.repeat(64)});
const profileText=JSON.stringify({version:QUALITY_VERSION,id:"synthetic-test-profile",
 limits:Object.fromEntries([["footGapM",1],["bearingGapM",1],["peakAmbientCount",1],
  ["fallActivationFrames",1],["depthHoldErrorM",1],["mobileP95Ms",2],["mobilePeakMiB",2]])});
const profile={id:"synthetic-test-profile",sha256:createHash("sha256").update(profileText).digest("hex")};
const receipt={
 version:QUALITY_VERSION,candidate:"a".repeat(40),profile,scope:Object.keys(QUALITY_AREAS),
 checks:Object.fromEntries([
  ...["footGapM","bearingGapM","peakAmbientCount","fallActivationFrames","depthHoldErrorM"]
    .map(k=>[k,{value:0,limit:1,limitSource:profile,tier:"rapier-game",proof:proof()}]),
  ...["mobileP95Ms","mobilePeakMiB"].map(k=>[k,{value:1,limit:2,limitSource:profile,tier:"android-device",proof:proof()}]),
  ...["unsupportedLoadPaths","orphanWaterSegments","reversedWaterSegments","dryVisualEndpoints",
    "unrootedInstances","blockedHabitats","cameraReanchorJumps","blockedLegacyPaths","saveIdentityMismatches","landingImpactCount"]
    .map(k=>[k,{value:k==="landingImpactCount"?1:0,tier:"rapier-game",proof:proof()}]),
 ]),
 manual:{reviewer:"synthetic-reviewer",decision:"accept",notes:"Synthetic fixture only; not real acceptance.",
  screenshots:["c","d"].map(x=>({capture:"game-frame",proof:proof("synthetic-frame",x)}))},
};
assert.equal(checkQuality(receipt,profileText).status,"reviewable");
assert.equal(checkQuality(receipt,profileText).approval,"not-issued");
const negatives=[
 [o=>o.version="future","INVALID_CONTRACT"],
 [o=>o.scope.push("structure"),"INVALID_SCOPE"],
 [o=>delete o.checks.unsupportedLoadPaths,"MISSING_MEASUREMENT"],
 [o=>o.checks.unsupportedLoadPaths.value=1,"NONCONFORMING_RESULT"],
 [o=>o.checks.footGapM.value=2,"OVER_LIMIT"],
 [o=>o.checks.footGapM.limitSource=proof(),"MISSING_LIMIT_PIN"],
 [o=>o.checks.footGapM.limit=100,"LIMIT_PROFILE_MISMATCH"],
 [o=>o.checks.cameraReanchorJumps.value=1,"NONCONFORMING_RESULT"],
 [o=>o.checks.reversedWaterSegments.value=1,"NONCONFORMING_RESULT"],
 [o=>o.checks.unrootedInstances.value=1,"NONCONFORMING_RESULT"],
 [o=>o.checks.landingImpactCount.value=2,"NONCONFORMING_RESULT"],
 [o=>o.checks.depthHoldErrorM.value=2,"OVER_LIMIT"],
 [o=>o.checks.mobileP95Ms.tier="rapier-game","ANDROID_REQUIRED"],
 [o=>o.checks.saveIdentityMismatches.value=1,"NONCONFORMING_RESULT"],
 [o=>o.manual.screenshots[0].capture="concept","HUMAN_ART_REVIEW_REQUIRED"],
 [o=>o.manual.screenshots[1].proof=o.manual.screenshots[0].proof,"HUMAN_ART_REVIEW_REQUIRED"],
 [o=>o.manual.decision="pending","HUMAN_ART_REVIEW_REQUIRED"],
];
for(const [mutate,expected] of negatives){
 const actual=structuredClone(receipt);mutate(actual);
 const result=checkQuality(actual,profileText);
 assert.equal(result.status,"hold");
 assert.ok(result.failures.some(f=>f.code===expected),JSON.stringify(result));
}
console.log(`PASS 1 synthetic positive and ${negatives.length} negative Forge quality-contract cases; no release approval.`);
