#!/usr/bin/env node
/** Prepare the additive rolling delta. Human art choices are required and
 * checked against the exact shared Studio + WebGL proof. Never auto-publish. */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync,mkdirSync,lstatSync,cpSync,readdirSync} from "node:fs";
import {join} from "node:path";
import {planApproved,prepareStudio,fromStage} from "./e10b-build.mjs";

const js=(p)=>JSON.parse(readFileSync(p,"utf8"));
const sha=(b)=>createHash("sha256").update(b).digest("hex");
const write=(p,obj)=>writeFileSync(p,JSON.stringify(obj,null,2)+"\n",{flag:"wx"});
const checked=(base,d)=>{
 const p=join(base,"objects",d.path);assert(/^[a-f0-9]{64}\.(gltf|bin|png|jpg)$/.test(d.path));
 const info=lstatSync(p);assert(info.isFile()&&!info.isSymbolicLink()&&info.size===d.bytes);
 const b=readFileSync(p);assert.equal(sha(b),d.path.split(".")[0]);return b;
};
const [previousFile,stage,proofFile,decisionFile,previousCache,dest,rasterEvidence,geometryEvidence]=process.argv.slice(2);
assert(dest,"node tools/e10b-cohort-release.mjs <previous-registry> <stage-cache> <live-proof> <art-decisions> <previous-cache> <new-output-dir>");
const base=js(previousFile), proof=js(proofFile), decision=js(decisionFile);
assert.equal(base.schema,"windstars.e10b.approved.1");
const frameProof=proof.schema==="windstars.e10b.frame-runtime.1";
const railProof=proof.schema==="windstars.e10b.rail-runtime.1",solidProof=frameProof||railProof;
const facadeProof=proof.schema==="windstars.e10b.facade-runtime.1";
assert(solidProof||facadeProof||proof.schema==="windstars.e10b.environment-fixture.1");
assert.equal(decision.schema,"windstars.e10b.art-decisions.1");
assert.equal(decision.batch,proof.label);
assert(proof.reviewOnly&&proof.oneStudioBoot===1&&proof.oneRuntimeBoot===1);
const digest=sha(readFileSync(proofFile));
const raster=rasterEvidence?js(rasterEvidence):null;
if(raster)assert(["windstars.e10b.mask-visual-review.1","windstars.e10b.pbr-visual-review.1"].includes(raster.schema));
const rasterSHA=raster?sha(readFileSync(rasterEvidence)):null;
const geometry=geometryEvidence?js(geometryEvidence):null,geometrySHA=geometry?sha(readFileSync(geometryEvidence)):null;
assert(solidProof===!!geometry,"compound approvals require distinct exact source geometry evidence");
if(facadeProof)assert.equal(proof.support,"opaque outside of existing timber inn geometry; separate pass does not modify the surface or collider");
if(frameProof)assert.equal(proof.modelOfPhysics,"real existing Rapier capsule and four manifest-specified static cuboids per frame, no test-only colliders");
if(railProof){
 assert.equal(geometry.schema,"windstars.e10b.rail-source.1");
 assert.equal(proof.modelOfPhysics,"real existing Rapier capsule and manifest-specified fixed beams only; no test-only colliders or bridge payload");
}
const staged=js(join(stage,"stage.json"));
assert.equal(staged.batch,decision.batch);
const original=new Set(base.rows.map(q=>q.id)),approved=new Set();
const artifacts=Object.fromEntries(staged.rows.map(r=>[r.id,r]));
const results=Object.fromEntries(proof.checks.map(r=>[r.id,r]));
const added=[];
for(const item of decision.promote){
 assert(!original.has(item.id)&&!approved.has(item.id),"existing ID cannot be republished");
 const row=artifacts[item.id],res=results[item.id];
 assert(row&&res?.technicalPass&&res.studio.rendered&&res.artifact===row.model.path);
 assert.deepEqual(row.source,res.source);
 assert([item.art,item.placementRule].every(t=>typeof t==="string"&&t.length>=8&&t.length<=160));
 assert(!("proofOnly" in row)&&row.anchor===(facadeProof?"rear":"ground"));
 if(frameProof){
  assert.deepEqual(item.layers,["L0"]);assert.deepEqual(row.placementScale,[1,1]);
  assert(row.role==="solid-offpath"&&row.lod.mode==="full-mesh"&&row.colliders.length===4&&row.colliders.every(c=>c.shape==="box"));
  const g=geometry.records.find(p=>p.id===item.id);
  assert(g&&g.sourceSetSha256===row.source.sourceSetSha256&&g.triangles===row.triangles&&g.minClearWidthAt96HeightSlices>1.08
   &&g.lastClosedAtLowThreshold>.03&&g.lastClosedAtLowThreshold<.078&&g.headWidth["2.24"]===0);
  const live=res.physics;
  assert(live.colliderCount===4&&live.negativeRoadClearance&&live.paths.length===6&&live.paths.every(p=>p.crossed&&p.dry&&!p.climbed&&p.maxSide<.17));
  assert(live.collisions.length===4&&live.collisions.every(c=>c.contact&&!c.climbed&&!c.penetrated));
  assert(live.opening.every(r=>r.visual>=3.69&&r.physics>=3.69)&&live.lintel.every(r=>r.visual<3.66&&r.physics<3.66));
  assert(live.art.worldPigment&&live.art.pixels.every(v=>v.graphicsOK&&v.live.changed>=8));
 }else if(railProof){
  assert.deepEqual(item.layers,["L0"]);assert.deepEqual(row.placementScale,[1,1]);
  assert(row.role==="solid-offpath"&&row.lod.mode==="full-mesh"&&[2,4].includes(row.colliders.length)&&row.colliders.every(c=>c.shape==="box"));
  const g=geometry.records.find(p=>p.id===item.id);
  assert(g&&g.sourceSetSha256===row.source.sourceSetSha256&&g.triangleCount===row.triangles&&g.axisEvidence.length*2===row.colliders.length
    &&g.axisEvidence.every(a=>a.rigidBeams.length===12));
  const live=res.physics;
  assert(live.colliderCount===row.colliders.length&&live.negativeRoadClearance&&live.blocks.length===2*row.colliders.length);
  assert(live.blocks.every(b=>b.contact&&!b.crossed&&!b.climbed));
  assert(live.openPaths.length>=2&&live.openPaths.every(p=>p.dry&&p.ok&&p.layer==="L0"));
  assert(live.faces.length===24*g.axisEvidence.length&&live.faces.every(v=>v.visual<3.69&&v.physics<3.69&&Math.abs(v.error)<.022));
  assert(live.preservedCutouts.every(v=>v.physics>=3.69)&&live.art.worldPigment&&live.art.pixels.every(v=>v.graphicsOK&&v.live.changed>=8));
 }else if(facadeProof){
  assert.deepEqual(item.layers,["L0"]);assert.deepEqual(row.placementScale,[1,1]);
  assert(row.role==="mount-decor"&&row.lod.mode==="cull"&&!row.colliders.length);
  const a=res.attachment;
  assert(a.layer==="L0"&&a.dry&&a.ground&&a.fixed===0&&a.far&&a.back&&a.standOffNegative&&a.solidNegative);
  assert(a.valid.length>=1&&a.valid.every(t=>t.opaqueSupport&&t.anchorGap>=-.004&&t.anchorGap<=.038&&
     t.rearGap>=-.018&&t.rearGap<=.035));
  assert(a.photos.worldPigment&&a.photos.pixels.every(v=>v.graphicsOK&&v.live.changed>=8));
 }else{
  assert(item.layers.length>0&&item.layers.every(l=>res.placementLayers.includes(l)&&res.runtime[l]));
  assert(!row.colliders.length&&row.lod.mode==="cull");
  for(const l of item.layers){
   const live=res.runtime[l];
   assert(live.stand&&!live.wet&&live.farCulled&&live.returns&&live.worldPigment);
   assert(live.pixels.every(v=>v.graphicsOK&&v.live.changed>=8));
  }
 }
 const adaptedMap=row.textures.filter(t=>t.policyVersion);
 if(adaptedMap.length){
  const pbr=adaptedMap.some(t=>t.policyVersion==="windstars.e10b.textures.opaque-pbr.1");
  assert.equal(raster?.schema,pbr?"windstars.e10b.pbr-visual-review.1":"windstars.e10b.mask-visual-review.1");
  if(pbr)assert(solidProof?res.physics.art.pbrMaps:facadeProof?res.attachment.photos.pbrMaps:item.layers.every(l=>res.runtime[l].pbrMaps),
    "native rendered material did not keep all three source channels");
  const measured=raster?.records.find(q=>q.id===item.id);
  assert(measured?.passesRasterAppearanceGate&&measured.renderAlphaIou>=.98&&measured.foregroundMeanRgbDelta<=10,
    "Mapped texture filter needs its bounded visible same-camera result: "+item.id);
  assert.deepEqual(measured.textures,row.textures);
 }
 approved.add(item.id);
 const {geometrySha256,normalizedGeometrySha256,sourcePreviewSha256,...kept}=row;
 added.push({...kept,layers:item.layers,approval:{scope:item.placementRule,desktopProofSha256:digest,
    runtimeVersion:"e10b-approved.1",mapUse:"isolated fixture only",artDecision:item.art,...(adaptedMap.length?{textureProofSha256:rasterSHA}:{}),...(solidProof?{geometryProofSha256:geometrySHA}:{})}});
}
assert(added.length>0);
for(const row of proof.checks)assert(approved.has(row.id)!==Object.hasOwn(decision.hold,row.id),
 "every tested material needs either independent art authorization or reason for hold");
const all={schema:base.schema,rows:[...base.rows,...added]};
const byLayer={};
for(const row of added)for(const l of row.layers){
 (byLayer[l]??=[]).push({id:"proof-"+row.model.path.slice(0,12)+"-"+l,kind:"model",model:row.id,
   points:[[0,l==="L0"?8:-6,0,l]],scale:1,solid:Boolean(row.colliders.length)});
}
const districts=Object.entries(byLayer).map(([layer,features])=>({id:"approved-proof-"+layer,features}));
const fullPlan=planApproved(districts,all);
assert.equal(fullPlan.rows.length,added.length);
assert.throws(()=>planApproved([{id:"unreviewed-wet",features:[{...districts[0].features[0],points:[[0,-14,0,"L-2"]]}]}],all),
 "wet-layer use was not demonstrated in this cohort");
for(const [key] of Object.entries(decision.hold))assert.throws(()=>planApproved([{id:"held",features:[
 {...districts[0].features[0],model:key}]}],all));
const prior=Object.fromEntries(base.rows.flatMap(r=>r.dependencies.map(d=>[d.path,d])));
assert(fullPlan.objects.every(d=>!prior[d.path]||prior[d.path].bytes===d.bytes));
mkdirSync(dest);const release=join(dest,"delta"),patch=join(release,"objects");
mkdirSync(patch,{recursive:true});
let newBytes=0;
for(const d of fullPlan.objects){
 const bytes=checked(stage,d);
 if(prior[d.path]){assert.deepEqual(bytes,checked(previousCache,d));continue;}
 newBytes+=d.bytes;writeFileSync(join(patch,d.path),bytes,{flag:"wx"});
}
const restore=join(dest,"developer-restore");
mkdirSync(join(restore,"e10b-assets"),{recursive:true});
cpSync(join(previousCache,"objects"),join(restore,"e10b-assets","objects"),{recursive:true,errorOnExist:true});
const first=prepareStudio(release,restore,all);
const again=prepareStudio(release,restore,all);
assert.equal(first.reused,Object.keys(prior).length);assert.equal(first.addedBytes,newBytes);
assert.equal(again.added,0);assert.equal(again.addedBytes,0);
const exported=fromStage(fullPlan,join(restore,"e10b-assets"),join(dest,"reference-only"));
assert.equal(Object.keys(exported).length,fullPlan.objects.length);
assert.equal(readdirSync(patch).length,first.added);
write(join(dest,"e10b-approved.json"),all);
write(join(release,"approved-new.json"),{schema:base.schema,rows:added});
write(join(release,"reference-closure.json"),{schema:fullPlan.schema,areas:fullPlan.areas,objects:fullPlan.objects,
 fixtureOnly:true,breakdown:{new:fullPlan.objects.filter(d=>!prior[d.path]),borrowed:fullPlan.objects.filter(d=>prior[d.path])}});
const result={schema:"windstars.e10b.rolling-delivery.1",priorApproved:base.rows.length,
 approved:added.map(r=>r.id),actuallyUsedByOfficialMap:0,totalE10BApproved:all.rows.length,
 testedReady:proof.checks.filter(x=>x.technicalPass).length,holds:decision.hold,
 seconds:proof.seconds,proofSha256:digest,patch:first,identicalRepeat:again,
 areas:fullPlan.areas,evidence:"isolated Studio V2 + WebGL game only; no Android or official map changes"};
write(join(release,"rolling-proof.json"),result);
console.log(JSON.stringify(result,null,2));
