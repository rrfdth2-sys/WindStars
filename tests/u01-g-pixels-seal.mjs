// Offline seal for the restricted F08 composition. Inputs are production
// receipts/screenshots and the original native decoder fixture, not assets.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read} from 'node:fs';
import {join} from 'node:path';
const [root]=process.argv.slice(2);assert(root);
const path=n=>join(root,n),json=n=>JSON.parse(read(path(n))),sha=b=>createHash('sha256').update(b).digest('hex');
const control=json('off.receipt.json'),variant=json('on.receipt.json'),native=json('decoder.json'),web=json('touch2/receipt.json');
const stable=JSON.parse(read('checks/u01/g-field-margin.json'));
const unsign=JSON.parse(read('checks/u01/g-field-unsigned-apk.json'));
assert.deepEqual(control.result,stable.runtime.candidate);assert.deepEqual(control.result,unsign.containedWeb);
assert.deepEqual(web.frozen,control.result);assert.deepEqual(web.trial,variant.result);
assert.equal(web.status,'PASS scoped game native PNG counts and short contact-safe touch return');
const {dwellingPixels:mode,...source}=variant.source;assert.equal(mode,'F08-shared-dwelling-PNG-v1');
assert.deepEqual(source,control.source);assert.equal(source.world,stable.protectedTerrainAndWater);
assert.equal(source.sceneryDerivative,stable.stockSceneryGLB);
assert.equal(web.observer,sha(read('tests/v01-f-pixel-observer.mjs')));
assert.equal(source.saveScope,'read-only-v2-to-u01-g-v1');
assert.equal(native.status,'PASS isolated only');assert(native.refused&&native.foreignCache&&native.decodeFailureRejected&&Number.isSafeInteger(native.lateDecodesClosed)&&native.lateDecodesClosed>0);
assert(native.failedSiblingsClosed===4&&native.fallbackImages===5);assert.equal(native.three,'180');
assert.deepEqual(native.control.both,native.trial.both);assert.deepEqual(native.control.survivor,native.trial.survivor);
assert.equal(native.control.residentTextures,11);assert.equal(native.trial.residentTextures,7);
for(const r of [native.control,native.trial])assert(r.afterRelease===0&&r.textures===11&&r.survivorTextures===5);
const [a,b]=web.runs;
assert(a.name==='control'&&b.name==='shared');assert.deepEqual(a.seed,b.seed);assert.equal(a.seed.trains.length,5);
assert.equal(a.seed.routes.flatMap(q=>q.stations).length,14);
assert.equal(a.drawSample.bodies,b.drawSample.bodies);assert.equal(a.drawSample.colliders,b.drawSample.colliders);
const results=[];
for(const [i,r] of [a,b].entries()){
 const want=i===0?11:7;
 assert(!r.errors.length&&r.status==='PASS'&&r.oldSlotsUnchanged===5&&r.startErrorM<.05);
 assert(r.walk.lengthM>12&&r.walk.grounded&&r.walk.returnM<.39);assert.equal(r.localReads.dwellings,4);
 assert.equal(r.pixelAudit.samples.length,3);
 assert(r.pixelAudit.samples.every(s=>s.active&&s.generation===1&&s.live===want&&s.decoded===want&&s.closed===0));
 assert.equal(sha(read(path('touch2/'+r.name+'.png'))),r.screenshotSHA256);
 results.push({name:r.name,images:r.pixelAudit.samples,locallyRead:r.localReads,bootWebMs:r.startupWebMs,
  frames:r.drawSample,startErrorM:r.startErrorM,walk:r.walk,oldSlotsUnchanged:r.oldSlotsUnchanged,screenshotSHA256:r.screenshotSHA256});
}
const old=JSON.parse(read(path('touch/receipt.json')));
assert(old.status==='HOLD'&&old.runs[0].status==='HOLD'&&old.runs[0].pixelAudit.samples.length===2);
assert(old.runs[0].error.includes('assert(native)'));
const packagingDelta=variant.result.bytes-control.result.bytes;
assert.equal(web.change.packBytes,packagingDelta);assert.equal(web.change.rgba8EquivalentSavedBytes,262144);
const out={schema:'windstars.u01.g-f08-dwelling-pixels/1',
 scope:'Independent web only. Two existing cottages share four decoded PNGs within a scene.',
 code:'5af7ecdd3d2df44f2026ebbcd6226691d82234df',
 donor:{tip:'df118f79f5494dcba2b6d022409180a5efc84602',pluginGitBlob:'53a6728be19b04dae45203e3ac337651b14819a4',decoderHostVersion:native.three},
 unchanged:{frozenG:stable.frozenG,b26Package:unsign.package.sha256,terrain:source.world,scenery:source.sceneryDerivative,
   heldFiles:41,nonBundleFileCount:68,services:5,stations:14,railM:stable.rideStatus.M02Metres,saveScope:source.saveScope},
 selector:'WS_U01_DWELLING_PIXELS=1 with exact private G field; omitted returns the exact previously checked 82-file G Web',
 before:control.result,after:variant.result,rollback:control.result,additionalJSFiles:variant.result.files-control.result.files,
 additionalAuthoredAssetFiles:0,packagingDeltaBytes:packagingDelta,
 browser:{version:web.browser,renderer:web.softwareRenderer,viewport:web.viewport,pixelRatio:web.pixelRatio},
 comparison:results,
 measuredBenefit:{nativeDecodedImages:[11,7],rgba8EquivalentBytes:[720896,458752],rgba8EquivalentDelta:262144,
   cautions:'Image dimensions times 4 only; not RAM, VRAM, device frame time, power, or an overall percentage.'},
 lifecycle:{
   rendererFixture:{native:sha(read(path('decoder.json'))),viewHashesEqual:true,remainingSingleDwelling:5,afterFullExplicitRelease:0,
      lateDecodesClosed:native.lateDecodesClosed,failingSiblingCloseCount:native.failedSiblingsClosed,legacyNativeFallback:native.fallbackImages},
   game:'Both houses remain resident during actual road traversal, matching G. Distance-triggered unload is deliberately NOT introduced.',
   F06_F07:'Remains isolated; no claim of large-region residency, last-route continuous acceptance, or Android improvement.',
 },
 firstObserverIssue:{receiptSHA:sha(read(path('touch/receipt.json'))),
   reason:'Renderer counter read before the normal HUD update. Waited for that same real UI observation on retry; no runtime change.'},
 evidenceSHA:{coldTouch:sha(read(path('touch2/receipt.json'))),buildOn:sha(read(path('on.receipt.json')))},
 android:'NOT RUN',productionAdmission:'HOLD',signing:'NOT RUN',package:'NOT RUN',
 result:'PASS narrow game A/B, controlled explicit resource release and byte-identical opt-out; no mobile claim',
};
console.log(JSON.stringify(out,null,2));
