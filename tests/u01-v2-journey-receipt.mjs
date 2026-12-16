/** Revalidate the single-take trace separately, offline.
 * node tests/u01-v2-journey-receipt.mjs <continuous-*.json> <*-trace.json[.gz]>
 * No user saves, private model names or machine-specific inputs in output.
 */
import assert from 'node:assert/strict';
import { readFileSync as read } from 'node:fs';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
const sha=b=>createHash('sha256').update(b).digest('hex');
const pinned=(p,h)=>{const b=read(p);assert.equal(sha(b),h,p);return JSON.parse(b)};
const F=pinned('checks/u01/continuous-f.json','d4865ca0f032a103401bc6422f8b3fac722b19bf184e45e67ac6cb4238634b97');
const A=pinned('checks/u01/android-v2-local-unsigned.json','af6593eadebfce133d6624b0bd312212374d35e04dd0fdb895b6405c72a8d488');
const P=pinned('checks/u01/android-v2-archive-web.json','a6d6f42a57df9ecb239fa820f7918fbe10eabe32259b9f87883e24abd8f6d96e').postPackageWeb;
const [receipt,trace]=process.argv.slice(2);
const b=read(receipt),r=JSON.parse(b),raw=trace.endsWith('.gz')?gunzipSync(read(trace)):read(trace);
assert.equal(r.schema,'windstars.u01.village-touch-archive/1');
assert.equal(r.status,'PASS one continuous production Web journey');
assert(!r.failure&&!r.pending&&r.release==='HOLD'&&r.android==='NOT RUN');
assert.equal(r.archive.earlierProfile,'a6d6f42a57df9ecb239fa820f7918fbe10eabe32259b9f87883e24abd8f6d96e');
assert.deepEqual(r.archive.packages,[A.reference.signed,A.package.sha256]);
assert.deepEqual(r.archive.web,[P.web.b25,P.web.trial]);assert.deepEqual(r.web,A.web);
assert.equal(r.observer,sha(read('tests/u01-village-touch.mjs')));
assert.equal(r.archive.source,sha(read('tests/u01-v2-journey-start.mjs')));
for(const k of ['terrain','entry','privateScope','requestedPrivateFiles','consumedSHA','operations'])
  assert.deepEqual(r[k],F[k],k);
assert.equal(r.requestedPrivateFiles,41);assert(r.versionRequests>0);
assert.equal(r.endpoint.versionCode,A.manifest.versionCode);assert.equal(r.endpoint.versionName,A.manifest.versionName);
assert(r.formalSlotsUnchanged&&r.copyLandingM<.05);
const proof=r.observed;
assert(proof.firstCopyExact&&proof.observedIncludingPagehide&&proof.navigations===1&&!proof.enteredViaSaveImport);
assert.deepEqual(Object.keys(r.originWitness).sort(),['wind-stars-v1','windstars.backup.import','windstars.backup.pre2','windstars.save.2','windstars.wayfinding.1']);
assert.deepEqual(proof.originalSlotHashes,r.originWitness);
assert.equal(r.originWitness['windstars.save.2'],r.seedPayload);
assert.equal(r.originWitness['windstars.backup.import'],r.backupSHA256);
assert(proof.lastSaveOffsetM<.05&&proof.writeCount>0&&proof.approvedWrites.includes('windstars.u01-copy-v2.windstars.save.2'));
assert(proof.approvedWrites.every(k=>k.startsWith('windstars.u01-copy-v2.')));
assert.deepEqual(r.house.map(h=>[h.id,h.walkedThrough,h.opened,h.closed]),[['cw-home',true,true,true],['cw-loft',true,true,true]]);
assert(r.garden.opened&&r.garden.closed&&r.garden.dry&&r.bridge.deck.xyz[1]>17.6&&r.bridge.far.region==='windstars.base.network.creekwind');
assert(r.start.region===r.end.region&&r.end.region==='windstars.base.site.meadow'&&r.start.layer==='L0'&&r.end.layer==='L0');
const xyz=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
assert(xyz(r.start.xyz,r.end.xyz)<.3);
assert.deepEqual(r.legs.map(x=>[x.tag,x.target,x.gateM]),F.legs.map(x=>[x.tag,x.target,x.gateM]));
assert(r.legs.length===31&&r.legs.every((x,i)=>x.endpointM<=x.gateM&&x.from<x.to&&(!i||x.from>=r.legs[i-1].to)));
assert.equal(raw.length,r.trace.bytes);assert.equal(sha(raw),r.trace.sha256);
const {rows,touches}=JSON.parse(raw);
assert(rows.length===r.trace.samples&&touches.length>0&&touches.every(t=>t[4]===true));
assert(rows.every(q=>q[5]==='奔跑'&&q[6]===1.75&&q[4].startsWith('L0')));
const spans=rows.slice(1).map((v,i)=>Math.hypot(v[1]-rows[i][1],v[2]-rows[i][2]));
assert.deepEqual(rows.slice(1).filter((v,i)=>(v[1]>248)!==(rows[i][1]>248)).map(v=>v[3]),['溪风村','风语草原']);
const pathM=spans.reduce((a,b)=>a+b,0);
assert(Math.max(...spans)===r.trace.maxGapM&&r.trace.maxGapM<.85&&pathM===r.trace.actualPathM&&pathM>235);
console.log(JSON.stringify({schema:'windstars.u01.archive-journey-audit/1',status:'PASS production Web via isolated local APK entries',
  apk:A.package.sha256,receipt:sha(b),trace:sha(raw),traceSamples:rows.length,routeM:pathM,maxGapM:r.trace.maxGapM,
  copyLandingM:r.copyLandingM,returnM:xyz(r.start.xyz,r.end.xyz),finalSaveOffsetM:proof.lastSaveOffsetM,
  uninterruptedStarts:proof.navigations,protectedKeys:Object.keys(r.originWitness).length,writesOnlyIntoCopy:proof.writeCount,
  stages:r.legs.length,operations:r.operations.length,privateInputs:r.requestedPrivateFiles,
  Android:'NOT RUN',overlay:'NOT RUN',signing:'NOT RUN',admission:'HOLD',release:'HOLD'},null,2));
