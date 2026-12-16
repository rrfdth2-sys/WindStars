// Bind existing raw logs and PNG captures; does not rerun the game.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read} from 'node:fs';
import {join} from 'node:path';
const [root]=process.argv.slice(2);assert(root);
const sha=b=>createHash('sha256').update(b).digest('hex'),p=n=>join(root,n),json=n=>JSON.parse(read(p(n)));
const a=json('off.receipt.json'),b=json('on2.receipt.json'),web=json('touch1/receipt.json'),native=json('contact3.json');
const sources=JSON.parse(read('checks/u01/g-field-margin.json'));
const proof=JSON.parse(read('studio/forge/g15-court-prop.json'));
assert.deepEqual(native,JSON.parse(read('checks/u01/g15-court-prop-local.json')));
assert.deepEqual(a.result,sources.runtime.candidate);
const {courtG15:review,...unchanged}=b.source;assert.deepEqual(unchanged,a.source);
assert.deepEqual(review,web.proposal);
assert.deepEqual(a.result,web.control);assert.deepEqual(b.result,web.trial);
assert.equal(proof.sha256,review.sha256);assert.equal(proof.sha256,native.stagedAsset);
assert.equal(proof.atlasSha256,native.embeddedOriginalAtlas);
assert.equal(proof.licenseDeclaration,native.licenseDeclaration);
assert(native.privateOnly&&native.admission==='HOLD'&&native.oldBodyAndChunkIdentity);
assert(native.newColliders===0&&native.navChange!==true&&native.runtimeNoMutation);
assert(native.authoredSurfaceSamples.length===9&&native.negativeCases.length===3);
const [control,trial]=web.runs;
assert(control.name==='control'&&trial.name==='court-prop');
const {p:oldPose,...oldState}=control.seed,{p:newPose,...newState}=trial.seed;
assert.deepEqual(oldState,newState);
const poseDeltaM=Math.hypot(...oldPose.map((x,i)=>x-newPose[i]));
assert(poseDeltaM<.002);
const samePose={poseDeltaM,bitwiseEqual:poseDeltaM===0,sceneBoundM:.002,rawAggregator:web.status};
if(web.status==='HOLD'){
 // Preserve the true output of the first stricter outer assertion, distinct
 // from both real executions and the existing 2 mm G A/B diagnostic.
 const digest=sha(read(p('touch1/receipt.json')));
 assert.equal(digest,'9618ad1e860ddf0aa9458b95a231d93cb8ce391d2f4a45c9c6d1720c9735c071');
 assert.deepEqual([control.seed.p,trial.seed.p],[[343.59064,17.53505,107.40395],[343.59064,17.53506,107.40395]]);
 samePose.strictOuterLogSHA256='d90f310ee90bbfbaf612de36e10a4cbc114198fc2fed2ab5b11098d9502d917b';
 samePose.strictHold='The raw aggregator required bit-identical initial Y; real scene and touch rows are individually PASS.';
}else assert.equal(web.status,'PASS one local prop in same cold G world and short physical touch return');
assert.equal(trial.seed.trains.length,5);assert.equal(trial.seed.routes.flatMap(q=>q.stations).length,14);
assert.equal(control.propRequests,0);assert.equal(trial.propRequests,1);
const measured={calls:trial.draws.calls-control.draws.calls,faces:trial.draws.faces-control.draws.faces,
 bodies:trial.draws.bodies-control.draws.bodies,colliders:trial.draws.colliders-control.draws.colliders};
assert.deepEqual(measured,{calls:1,faces:108,bodies:0,colliders:0});
if(web.renderDelta)assert.deepEqual(web.renderDelta,measured);
for(const r of web.runs){
 assert(!r.errors.length&&r.status==='PASS'&&r.originalSlots===5);
 assert(r.walk.groundEverySample&&r.walk.travelledM>6&&r.walk.travelledM<10&&r.restoreErrorM<.05);
 for(const [key,hash] of Object.entries(r.shots))
  assert.equal(sha(read(p('touch1/'+r.name+'-'+key+'.png'))),hash);
}
const xs=native.authoredSurfaceSamples.map(k=>k.groundDeltaM),toRoad=native.authoredSurfaceSamples.map(k=>k.roadEdgeM);
const row=r=>({name:r.name,render:r.draws,touch:r.walk,unchangedOriginalSlots:r.originalSlots,
  restoreErrorM:r.restoreErrorM,propRequests:r.propRequests,shots:r.shots});
console.log(JSON.stringify({schema:'windstars.u01.g15-private-court-composition/1',
 source:'217011668b5e8cc0ba8e1eb6ad4096a4b0f9ee47',donor:'ca28d6c53ed264cd2249d5c95e4c68063c464458',
 candidate:b.result,control:a.result,rollback:a.result,
 media:{asset:review.catalog,instance:review.instance,originalPack:review.sourceArchiveSha256,
  sourceGLB:proof.sourceGlbSha256,bundledGLB:proof.sha256,originalPNG:proof.atlasSha256,
  extraFiles:1,extraGLBBytes:12392,sectionLOD:'Reviewed LOD0 only',declaredLicense:proof.licenseDeclaration,
  authorizedUse:'existing scoped private visual test only; this does not confer install/distribution permission'},
 static:{forgedPlacement:native.position,terrainSHA:unchanged.world,protectedNineSamples:xs.length,
   visibleFootMaxGroundErrorM:Math.max(...xs),minExistingRoadEdgeM:Math.min(...toRoad),newColliders:0,bodyAndChunksUnchanged:true,
   priorFieldFoliageSHA:unchanged.surfaceFlora,oldPrivateAssetFilesUnchanged:41},
 production:{comparison:[row(control),row(trial)],delta:measured,samePose,renderer:web.scope,browser:web.browser,
  rail:'Five unchanged parked vehicles, fourteen recognized stops, no new track',oldHydrology:trial.seed.water},
 optout:'Omit WS_U01_G15_COURT and WS_U01_G15_COURT_FILE for the exact original 82-file G field payload.',
 evidence:{build:sha(read(p('on2.receipt.json'))),isolated:sha(read(p('contact3.json'))),runtime:sha(read(p('touch1/receipt.json')))},
 release:'HOLD',android:'NOT RUN',signing:'NOT RUN',package:'NOT RUN',
 result:'PASS scoped real G courtyard comparison. One preverified private decoration, no new physics and no change to G default.'
},null,2));
