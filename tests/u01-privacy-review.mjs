/** Recompute the existing 50 mm progress condition on original AB1 data.
 * The strong unclocked end-frame equality experiment is NOT that gate.
 * Preserve its negative report verbatim; never count it as a passed test.
 * node tests/u01-privacy-review.mjs EVIDENCE_DIR
 */
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const out=process.argv[2],raw=read(join(out,'comparison.json'));
assert.equal(sha(raw),'0380759a57a7484722246099b2c256717730416d84e29c4a559e6b337ca796fa');
const ab=JSON.parse(raw),[a,b]=ab.cases;
const pack=JSON.parse(read('checks/u01/android-v2-privacy-package.json'));
const mesh=JSON.parse(read('checks/u01/android-v2-privacy-model.json'));
assert.equal(ab.source,sha(read('tests/u01-privacy-web.mjs')));
assert.equal(ab.status,'HOLD');assert.equal(ab.cases.length,2);
assert.deepEqual(a.initial,b.initial);assert.deepEqual(a.initial.save.xyz,b.initial.save.xyz);
assert.deepEqual([a.sha256,b.sha256],[pack.upstream,pack.package.sha256]);
assert.equal(mesh.images.texturesEqualRGBA,15);
const dist=(p,q)=>Math.hypot(...p.map((v,i)=>v-q[i]));
const agreedM=.05;
const origin=[0,.012,0],firstM=dist(a.initial.save.xyz,origin);
const lastM=ab.cases.map(x=>dist(x.lastPosition.xyz,origin));
const finalDifferenceM=dist(a.lastPosition.xyz,b.lastPosition.xyz);
assert(finalDifferenceM!==0);
assert(firstM<agreedM&&lastM.every(n=>n<agreedM)&&finalDifferenceM<agreedM);
for(const q of ab.cases){
 assert(q.status==='PASS scoped cold launch and touch'&&q.originalUnchanged&&q.version==='版本 0.4.0 · B26');
 assert(q.requested===73&&q.initial.owners===5&&q.initial.grounded==='true'&&q.initial.webgl);
 assert.equal(q.initial.save.region,'windstars.base.site.silver');
 assert.equal(q.lastPosition.region,q.initial.save.region);assert.equal(q.lastPosition.layer,'L0');assert.equal(q.lastPosition.yaw,0);
 assert.equal(sha(read(join(out,q.name+'.png'))),q.screen);
}
const diff=JSON.parse(execFileSync('python3',['-c',String.raw`
from PIL import Image, ImageChops, ImageStat
import json,sys
a,b=[Image.open(p).convert('RGB') for p in sys.argv[1:]]
assert a.size==b.size==(844,390) and min(ImageStat.Stat(a).stddev)>5 and min(ImageStat.Stat(b).stddev)>5
d=ImageChops.difference(a,b)
roi=(452,135,502,216)
print(json.dumps({'viewport':a.size,'fullRGBMAE':ImageStat.Stat(d).mean,'vineRegionXYXY':roi,'vineRegionRGBMAE':ImageStat.Stat(d.crop(roi)).mean,'identicalScreenshot':d.getbbox()==None}))
`,join(out,'control.png'),join(out,'clean.png')],{encoding:'utf8'}));
console.log(JSON.stringify({schema:'windstars.u01.privacy-review/1',status:'PASS scoped Web launch, settings and original 50 mm location gate',
 source:sha(read(new URL(import.meta.url))),control:a.sha256,trial:b.sha256,rawUnalteredSHA:sha(raw),
 originalColdLaunchComparison:'Raw HOLD preserved: two cold starts each passed but strict final-float equality did not. No common frame or elapsed-step count was imposed.',
 diagnosticExitBitEquality:{status:'HOLD',releaseGate:false,actualEqual:false,deltaM:finalDifferenceM},
 distance:{criterionM:agreedM,firstM,fromFixtureAfterExitM:lastM},initialObservationExactlyEqual:true,
 originalUnchanged:true,originalPrivateDataUsed:false,initialCartCount:a.initial.owners,viewportReadback:diff,
 visualScope:'Same Silver Forest gate and camera from the same synthetic save. Weather/idle motion left active; RGB difference statistics descriptive only, not identity. All 15 source texture RGBA arrays equal in independent model review.',
 referenceWalkOnly:ab.fullVillageRoute,android:'NOT RUN',signing:'NOT RUN',rollback:'NOT RUN',release:'HOLD'},null,2));
