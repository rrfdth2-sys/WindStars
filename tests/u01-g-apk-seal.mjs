// Offline seal of the unsigned archive Web replay. Use only the committed
// native package inspection and retained synthetic observations/screenshots.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read} from 'node:fs';
import {join} from 'node:path';
const [root]=process.argv.slice(2);assert(root);
const sha=b=>createHash('sha256').update(b).digest('hex'),json=b=>JSON.parse(read(b)),file=n=>join(root,n);
const native=read('checks/u01/g-field-unsigned-apk.json'),apk=JSON.parse(native),
  g=json('checks/u01/g-field-margin.json'),data=json(file('receipt.json'));
assert.equal(data.hostInspectionSHA256,sha(native));assert.equal(data.artifact,apk.package.sha256);
assert.deepEqual(data.containedWeb,apk.containedWeb);assert.deepEqual(data.containedWeb,g.runtime.candidate);
assert.deepEqual(data.manifest,apk.manifest);assert.equal(data.observer,sha(read('tests/u01-g-apk-touch.mjs')));
assert.equal(data.entry,'https://appassets.androidplatform.net/index.html');
assert.equal(data.status,'PASS exact unsigned archive Web: both new seams and eligible old progress copies');
assert(!data.readyForUser&&data.release==='HOLD'&&data.overlay==='NOT RUN'&&data.android==='NOT RUN');
assert.deepEqual(Object.keys(data.cases),['jade','foothill']);
const witnesses={};
for(const [k,r] of Object.entries(data.cases)){
 assert.equal(r.status,'PASS actual archive: cold copy, ride across new seam');
 assert(r.launch.exactCopy&&r.launch.restoreErrorM<.05&&r.launch.stationCount===14&&r.launch.workers.length===5);
 assert.equal(r.crossed.otherOwnersUnchanged,4);
 assert.equal(r.save.preservedSlots,5);assert.equal(r.save.copyStars,2);assert(r.save.privateWrites>0&&!r.errors.length);
 const sign=k==='jade'?-1:1,raw=read(file(k+'-trace.json')),t=JSON.parse(raw);
 assert.equal(sha(raw),r.trace.sha256);assert.equal(t.length,r.trace.samples);
 const others=x=>x.other.filter(q=>q[0]!==r.owner),fixed=others(t[0]);
 assert(fixed.length===4&&fixed.every(v=>v[2]===0&&v[3]===0));
 for(const q of t){
  assert.deepEqual(others(q),fixed);assert(!q.blocker);
  if(q.phase==='ride')assert(q.owner===r.owner&&!q.body&&q.step[1]<.052&&q.v*sign>=-.001&&q.v*sign<=3.101);
 }
 const ride=t.filter(x=>x.phase==='ride'),cross=ride.findIndex(x=>(x.s-r.seamExpectedM)*sign>0);
 assert(cross>0&&ride[cross-1].s===r.crossed.previousS&&ride[cross].s===r.crossed.nextS);
 assert(ride[cross-1].v*sign>.1&&ride[cross].v*sign>.1);
 assert((r.crossed.s-r.seamExpectedM)*sign>.08);
 assert(r.crossed.seam[0]>=12&&r.crossed.seam[1]<.023);
 assert.equal(sha(read(file(k+'-seam.png'))),r.crossed.screenshotSHA256);
 const shown=r.version??null;
 if(k==='jade'){
  assert.equal(shown.visible,'版本 0.4.0 · B26');assert(shown.requests>0);
  assert.equal(sha(read(file('jade-version.png'))),shown.sha256);
 }
 witnesses[k]={owner:r.owner,initialStation:r.from,targetStation:r.target,restoreErrorM:r.launch.restoreErrorM,
  exactCopy:r.launch.exactCopy,oldSlotsUnchanged:r.save.preservedSlots,stars:r.save.copyStars,
  actual:{...r.crossed,remainingAfterSeam:'not exercised in this small replay'},trace:r.trace,assetReads:r.assetReads,
  ...(shown?{settings:shown}:{})};
}
console.log(JSON.stringify({schema:'windstars.u01.g-field-unsigned-seal/1',
 status:'PASS static unsigned package and scoped archive-backed Web. No device install or signature.',
 source:'64dab129eb4d3e12a67e2f1317b973bf86e40d8c',inspection:sha(native),web:apk.containedWeb,
 package:apk.package,manifest:apk.manifest,webRunSHA256:sha(read(file('receipt.json'))),browser:data.browser,renderer:data.renderer,
 oldReference:apk.parents.B25,privateSaveScope:apk.saveScope,metadataFromActualManifest:data.versionOrigin,witnesses,
 admission:{heldFiles:41,authorizedInstall:false,officialRelease:'HOLD',android:'NOT RUN',userSave:'NOT RUN',
   inPlaceOverlay:'NOT RUN',deviceVersionBridge:'NOT RUN',performance:'NOT RUN',signature:'ABSENT'},
 notRerun:['511 m previous village tour','both new seams beyond the physical pass in either direction',
   'all five routes in motion','physical closed loop','lift','previous 18 plant scene tour unchanged from byte-identical Web inputs']
},null,2));
