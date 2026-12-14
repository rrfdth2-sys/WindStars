// Forge quality evidence contract v1.0. Pure, deterministic, no filesystem or runtime effects.
import {createHash} from "node:crypto";
export const QUALITY_VERSION = "windstars.forge.quality/1.0";
const metrics = {
  footGapM: "max", bearingGapM: "max", unsupportedLoadPaths: "zero",
  orphanWaterSegments: "zero", reversedWaterSegments: "zero", dryVisualEndpoints: "zero",
  unrootedInstances: "zero", blockedHabitats: "zero",
  peakAmbientCount: "max", cameraReanchorJumps: "zero",
  fallActivationFrames: "max", landingImpactCount: "one", depthHoldErrorM: "max",
  blockedLegacyPaths: "zero", saveIdentityMismatches: "zero", mobileP95Ms: "max", mobilePeakMiB: "max",
};
export const QUALITY_AREAS = Object.freeze({
  structure: ["footGapM","bearingGapM","unsupportedLoadPaths"],
  water: ["orphanWaterSegments","reversedWaterSegments","dryVisualEndpoints"],
  geology: [],
  ecology: ["unrootedInstances","blockedHabitats"],
  atmosphere: ["peakAmbientCount","cameraReanchorJumps"],
  "flight-attack": ["fallActivationFrames","landingImpactCount"],
  "diving": ["depthHoldErrorM"],
});
const token = x => typeof x === "string" && /^[A-Za-z0-9][A-Za-z0-9._/-]{0,127}$/.test(x);
const hex = (x,n) => typeof x === "string" && x.length === n && /^[a-f0-9]+$/.test(x);
const finite = x => typeof x === "number" && Number.isFinite(x) && x >= 0;
const object = x => x!==null && typeof x==="object" && !Array.isArray(x);
const keys = (x, allowed) => object(x) && Object.keys(x).every(k=>allowed.includes(k));
const reference = x => keys(x,["id","sha256"]) && token(x.id) && hex(x.sha256,64);

// Profile hashes are over the exact UTF-8 bytes supplied by the operator.
export function checkQuality(receipt, profileText) {
  let limits, profileHash;
  if(typeof profileText==="string" && profileText.length<=65536) {
    try {
      limits=JSON.parse(profileText);
      profileHash=createHash("sha256").update(profileText).digest("hex");
    } catch {}
  }
  const validProfile=keys(limits,["version","id","limits"]) && limits.version===QUALITY_VERSION &&
    token(limits.id) && keys(limits.limits,Object.keys(metrics).filter(k=>metrics[k]==="max")) &&
    Object.values(limits.limits).every(finite);
  const failures=[];
  const fail=(code,where)=>failures.push({code,where});
  const result=()=>({version:QUALITY_VERSION,status:failures.length?"hold":"reviewable",
    approval:"not-issued",failures});
  if(!keys(receipt,["version","candidate","profile","scope","checks","manual"]) ||
     receipt.version!==QUALITY_VERSION) {fail("INVALID_CONTRACT","receipt");return result();}
  if(!hex(receipt.candidate,40))fail("MISSING_SOURCE_PIN","candidate");
  if(!validProfile||!reference(receipt.profile)||receipt.profile.id!==limits.id||receipt.profile.sha256!==profileHash)fail("MISSING_PROFILE_PIN","profile");
  if(!Array.isArray(receipt.scope)||receipt.scope.length<1||
     receipt.scope.length>Object.keys(QUALITY_AREAS).length||
     new Set(receipt.scope).size!==receipt.scope.length||
     receipt.scope.some(s=>typeof s!=="string"||!Object.hasOwn(QUALITY_AREAS,s))) {
    fail("INVALID_SCOPE","scope");return result();
  }
  const mandatory=["blockedLegacyPaths","saveIdentityMismatches","mobileP95Ms","mobilePeakMiB",
    ...receipt.scope.flatMap(k=>QUALITY_AREAS[k])];
  if(!keys(receipt.checks,mandatory)) {fail("INVALID_METRICS","checks");return result();}
  for(const id of mandatory) {
    const row=Object.hasOwn(receipt.checks,id)?receipt.checks[id]:null;
    if(!keys(row,["value","limit","limitSource","tier","proof"])||
      !finite(row.value)||!reference(row.proof)||
      !["rapier-game","android-device"].includes(row.tier)){
      fail("MISSING_MEASUREMENT",id);continue;
    }
    if(id.startsWith("mobile")&&row.tier!=="android-device")fail("ANDROID_REQUIRED",id);
    if(metrics[id]==="max"){
      if(!finite(row.limit)||!reference(row.limitSource)||
         !reference(receipt.profile)||row.limitSource.sha256!==receipt.profile.sha256||
         row.limitSource.id!==receipt.profile.id)fail("MISSING_LIMIT_PIN",id);
      else if(!validProfile||!Object.hasOwn(limits.limits,id)||limits.limits[id]!==row.limit)fail("LIMIT_PROFILE_MISMATCH",id);
      else if(row.value>row.limit)fail("OVER_LIMIT",id);
    } else if(row.limit!==undefined||row.limitSource!==undefined||
              row.value!==(metrics[id]==="one"?1:0))fail("NONCONFORMING_RESULT",id);
  }
  if(!keys(receipt.manual,["reviewer","decision","screenshots","notes"])||
     !token(receipt.manual.reviewer)||receipt.manual.decision!=="accept"||
     typeof receipt.manual.notes!=="string"||receipt.manual.notes.trim().length<12||
     receipt.manual.notes.length>4000||!Array.isArray(receipt.manual.screenshots)||
     receipt.manual.screenshots.length<2||receipt.manual.screenshots.length>24||
     !receipt.manual.screenshots.every(s=>keys(s,["capture","proof"])&&
       s.capture==="game-frame"&&reference(s.proof))||
     new Set(receipt.manual.screenshots.map(s=>s.proof.sha256)).size!==receipt.manual.screenshots.length)
    fail("HUMAN_ART_REVIEW_REQUIRED","manual");
  return result();
}
