// Validate retained evidence only, not a new game run. All inputs are
// production readbacks or synthetic-scene receipts; no device/player files.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const [root]=process.argv.slice(2);assert(root,'pass the reviewed field-G evidence directory');
const path=p=>join(root,p),json=p=>JSON.parse(read(path(p))),digest=b=>createHash('sha256').update(b).digest('hex');
const after=json('a.receipt.json'),rollback=json('off.receipt.json'),raw=json('a-touch/receipt.json'),
 lab=json('a.support.json'),scope=json('a.scope.json'),stage=json('a.scenery.json'),
 old=JSON.parse(read('checks/u01/scope-g.json'));
assert.equal(raw.overall,'PASS');
assert.deepEqual(raw.inventory,[old.web,after.result]);
assert.deepEqual(rollback.result,old.web);
assert.equal(rollback.source.surfaceFlora,stage.preservedPayload.sha256);
assert.deepEqual(scope.railway,old.railway);assert.deepEqual(scope.S6B,old.S6B);
assert.equal(after.source.world,old.district);assert.equal(scope.district,old.district);
for(const k of ['paths','water','V01B','V01G','privateFiles'])assert.deepEqual(scope.village[k],old.village[k]);
const {fieldMargin:append,surfaceFlora,...base}=after.source;
const {surfaceFlora:east,...control}=rollback.source;
assert.deepEqual(base,control);assert.equal(base.saveScope,'read-only-v2-to-u01-g-v1');
assert.equal(base.sceneryDerivative,old.sceneryGLB);
assert.deepEqual(append,{recipe:stage.recipeSha256,prior:east,additional:18});
assert.equal(stage.instancePayloadSha256,surfaceFlora);
assert.equal(stage.scenes.textureObjectsAdded,0);assert.equal(scope.newLogicalAssets,0);
assert.equal(scope.village.E09.models,old.village.E09.models);assert.equal(scope.village.E09.placements,79);
assert.equal(scope.village.E09.physicalCollidersAdded,0);
assert.equal(stage.changes.length,18);assert.equal(stage.combinedInstances,51);
assert.equal(Object.values(scope.village.E09.fieldMargin).flat().length,18);
assert.deepEqual(stage.changes.map(f=>f.id).sort(),Object.values(scope.village.E09.fieldMargin).flat().sort());
assert.equal(lab.fieldSha256,old.district);assert.equal(lab.stageReceiptSha256,digest(read(path('a.scenery.json'))));
assert.equal(lab.confirmedRootSamples,18);assert(lab.maxRootGapM<.00055&&lab.spec50Mm.pass&&lab.noAdditionalSceneryColliders);
const [a,b]=raw.runs;
assert.deepEqual(a.joint,b.joint);assert.deepEqual(a.seed,b.seed);assert.equal(b.joint.lines.length,5);
for(const r of raw.runs){
 assert.equal(r.result,'PASS');assert.equal(r.groundedFraction,1);assert.equal(r.originalSlotsByteIdentical,5);
 assert(r.saveIsolation&&!r.faults.length&&r.travelM>=14&&r.restoreErrorM<.05);
 assert(r.steps.every(s=>s.onGround&&s.collider&&!s.water&&s.twoServicesUnchanged&&s.notRiding));
 assert.equal(digest(read(path('a-touch/'+r.name+'-field-margin.png'))),r.photos.verge);
}
assert.notEqual(a.photos.verge,b.photos.verge);assert(raw.assetsUnchanged>0);
assert.equal(a.samePoseRender.colliders,b.samePoseRender.colliders);assert.equal(a.samePoseRender.bodies,b.samePoseRender.bodies);
assert.deepEqual(raw.diff,{draws:b.samePoseRender.draws-a.samePoseRender.draws,
  triangles:b.samePoseRender.triangles-a.samePoseRender.triangles,
  worldArchiveBytes:after.result.bytes-old.web.bytes,textureBytes:0,colliders:0});
const summarize=r=>({cameraXYZ:r.seed.xyz,touchSamples:r.steps.length,travelM:r.travelM,returnM:r.returnM,
  groundedFraction:r.groundedFraction,restoreErrorM:r.restoreErrorM,oldSlotsByteIdentical:r.originalSlotsByteIdentical,
  render:r.samePoseRender,screenshotSHA256:r.photos.verge,io:r.requests});
const dry=['bankSetbackM','railSetbackM','roadSetbackM'].map(k=>[k,Math.min(...stage.probes.map(r=>r[k]))]);
console.log(JSON.stringify({
 schema:'windstars.u01.g-field-seal/1',status:'PASS: isolated G field-margin touch and byte-identical rollback',
 source:'561f31234640debb836977d012fa82c090a97d6c',frozenG:'e41db14098f6f21e0dfe8e408247e2d182e8855d',
 donor:'ca0fc5b0aadefae1d3bd752c3bf6e8251bc46801',forgeRecipe:append.recipe,
 protectedTerrainAndWater:old.district,stockSceneryGLB:old.sceneryGLB,unchangedPublicFiles:raw.assetsUnchanged,
 runtime:{control:old.web,candidate:after.result,rollback:rollback.result,privateSaveCopy:base.saveScope,
  screenshotBrowser:raw.browser,viewportFixture:raw.camera},
 plantBindings:{original:28,earlier:33,new:18,total:79,existingModels:5,newModels:0,newTextureObjects:0,
  extraIDs:scope.village.E09.fieldMargin,instanceGeometryTriangles:stage.scenes.actualNewInstanceTriangles,
  combinedPayload:surfaceFlora,rollbackPayload:east,rootGapM:lab.maxRootGapM,gradeAndClearanceProbes:stage.probes.length,
  grassMinClearanceM:Object.fromEntries(dry),activeRailGeometry:stage.activeRailGeometry,observedRailGuardSections:stage.railSections,
  L1RapierRoadM:lab.westRoad.travelM,L1CapsuleMaxContactM:lab.westRoad.maxCapsuleContact},
 rideStatus:{sameFiveIdle: true,M02Metres:old.railway.totalM,stops:14,seams:4,controlsChanged:false,
  repeatFullRides:'NOT RUN here; geometry and runtime unchanged, scoped cold-boot states/evidence only'},
 actualTouch:{control:summarize(a),candidate:summarize(b),delta:raw.diff,hydrologyFingerprints:b.joint.water,
  notes:'Actual two mobile-size Chromium WebGL passes. Live total-frame triangle count includes other visible passes; not the authored plant geometry budget, and not mobile performance.'},
 localEvidence:{build:digest(read(path('a.receipt.json'))),scope:digest(read(path('a.scope.json'))),summary:digest(read(path('a-touch/receipt.json')))},
 optOut:'Build standard G with only the prior east recipe; do not pass the field-margin recipe or the original G instance path.',
 runtimeAccess:'Independent candidate only. Original world, certified F/V2P and B25 not modified.',
 android:'NOT RUN',signing:'NOT RUN',release:'HOLD'
},null,2));
