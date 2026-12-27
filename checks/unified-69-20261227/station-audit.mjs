import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const path = name => fileURLToPath(new URL(name,import.meta.url));
const read = name => readFileSync(path(name));
const get = name => JSON.parse(read(name));
const pre=get('station-preflight.json');
assert.equal(pre.base,'ff12fa2238238fc9f6d805095eda5c2d16fe1ac2');
assert.equal(pre.zip,'1c683e91ae54856b1be498bf55a78f8f81bdbdf0e41b8ae08d40abb94a042dfe');
assert.equal(pre.web,'6306e2c92ceeb58afcafb48e907a004604f6ceb8d1e72b531671c0e893af7d56');
assert.equal(pre.driver,'c4169c2cdb540d39b0e969d639ff825ef723f1718d7f64588edbc9c1ed76bae5');
assert.equal(pre.fixture,'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6');
const files=['verify-recovery.py','recover-fixture.mjs','prepare-station.mjs','verify-browser.mjs','old-keys.mjs','recovery.json','review.json','pack.json','old-keys.json'];
assert.deepEqual(Object.keys(pre.verifiedGitBlobs).sort(),[...files].sort());
for(const file of files){
 const bytes=read(file);
 const blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 assert.equal(blob,pre.verifiedGitBlobs[file],file);
}
const recovered=get('recovery.json'),review=get('review.json'),pack=get('pack.json'),old=get('old-keys.json');
assert(recovered.allFilesIdentical&&recovered.crc&&pack.identical&&pack.crc);
for(const n of [recovered.members,pack.members,pre.verifiedMembers])assert.equal(n,123);
for(const n of [review.manifest.files,pack.web,pre.webFiles])assert.equal(n,101);
for(const n of [recovered.bytes,pack.zipBytes,pre.bytes])assert.equal(n,17845093);
assert.equal(recovered.archive,pre.zip);
assert.equal(pack.zipSHA256,pre.zip);
for(const digest of [recovered.web,review.manifest.sha256,pack.manifest])assert.equal(digest,pre.web);
assert.equal(review.entry,pre.entry);
assert.equal(review.launcher,pre.launcher);
assert.equal(review.model,pre.model);
assert.equal(old.fixture,pre.fixture);
assert.equal(old.legacyUnchanged,8);
assert.equal(pre.unchangedModuleKeys,8);
assert.equal(recovered.sourceFiles,849);
assert.equal(recovered.flags,34);
const audit=spawnSync(process.execPath,[path('verify-browser.mjs')],{encoding:'utf8'});
assert.equal(audit.status,0,audit.stderr);
console.log(audit.stdout.trim());
if(!existsSync(path('station.json'))){
 console.log('HOLD no completed same-build station receipt');
 process.exitCode=2;
}else{
 const a=get('station.json');
 assert(audit.stdout.includes('PASS station '+pre.web));
 for(const key of ['web','launcher','entry','model','driver'])assert.equal(a[key],pre[key],key);
 assert.equal(a.rejectedCopies,12);
 assert(!Object.hasOwn(a.events[0],'yaw'));
 assert.deepEqual(a.images.map(i=>i.name),['open','seat']);
 assert(a.images.every(i=>i.bytes>0&&/^[0-9a-f]{64}$/.test(i.sha256)));
 assert.notEqual(a.images[0].sha256,a.images[1].sha256);
 const walk=a.events.filter(e=>e.label);
 assert.equal(walk.length,13);
 for(const e of walk) {
   assert(e.pushes.length>0&&e.pushes.every(([k,n])=>/^Key[WASD]$/.test(k)&&Number.isInteger(n)&&n>0),e.name);
 }
 const markers=Object.fromEntries(a.events.map(e=>[e.name,e]));
 assert(markers.foot.delta>8&&markers.up.delta>3&&markers.down.delta<0&&markers.world.delta< -8);
 assert(markers.aisle.delta>0&&markers.plate.delta<0&&markers.deck.delta<0);
 assert(markers['inside-refused'].door&&markers['plate-refused'].door&&!markers.closed.door);
 assert(!markers['inside-refused'].deck&&markers['plate-refused'].deck&&markers.closed.deck);
 console.log('PASS input, identity, directions, plate interlocks and original checks',JSON.stringify(a.summary));
}
