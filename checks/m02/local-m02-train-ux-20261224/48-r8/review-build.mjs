// Public receipt consistency only. Actual tests require the pinned private R8 inputs.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {here,json,sha,p55,p55Web,p54,clean,recoveryPins,flags,slot,origin,namespace,originalWeb,seedSHA} from './inputs.mjs';
const get=f=>json(join(here,f+'.json'));
const source=get('source'),candidate=get('web-coach'),rollback=get('web-p55');
assert.equal(rollback.source,p55);assert.equal(rollback.manifest.sha256,p55Web);
assert.equal(rollback.receipt,'9c36476a3bb08a0abce4c82b41c58d343a2e12e644e8c049d64076be3ec7cdb7');
assert.equal(candidate.source,source.modes.coach.sha256);
assert.notEqual(candidate.source,p55);assert.notEqual(candidate.manifest.sha256,p55Web);
for(const build of [candidate,rollback]){
  assert.deepEqual(build.allowList,flags(build.mode));
  assert.equal(build.originalR8.sha256,originalWeb);
  assert.equal(build.entry.origin,origin+'/index.html');assert.equal(build.entry.namespace,namespace);
  assert.equal(build.entry.refusedBeforeRead,6);
  assert(build.entry.untouched&&build.typecheck&&build.buildToolsUnmodified&&build.privateBundleOnly);
  assert(build.scope===30&&build.manifest.files===97&&build.staticIdentical===70);
  for(const [id,n] of Object.entries(build.owners))assert.equal(n,/cold-cohort|co-install/.test(id)?0:1);
}
assert.deepEqual(Object.keys(candidate.allowList).filter(k=>!rollback.allowList[k]),['VITE_WS_PRIVATE_M02_R8_COACH']);
assert.equal(source.clean,clean);assert.equal(source.inputs,829);assert.equal(source.p54,p54);assert.equal(source.p55,p55);
assert.equal(source.modes.coach.reversed,p55);assert.equal(source.modes.sign.reversed,p55);
assert.equal(source.reviewed47.length,8);
assert.deepEqual(source.from47,['src/cartography/m02-coach-service.local.ts']);
assert.deepEqual(source.assets,recoveryPins);
assert.deepEqual(source.allowList.coach,flags('coach'));
assert.deepEqual(Object.keys(source.modes.sign.changes),['src/game.ts']);
const paths=['m02-cabin-camera.local','m02-coach-service.local','m02-docked-passenger.local','m02-dual-entry','m02-unified-yard.local']
  .map(s=>'src/cartography/'+s+'.ts').concat(['src/main.ts','vite.m02-world.config.ts']).sort();
assert.deepEqual(Object.keys(source.modes.coach.changes).sort(),paths);
const stack=source.modes.coach.steps;
assert.deepEqual(stack.map(s=>s.patch),['15.patch','22-runtime.patch','47-coach.patch','input-ownership.patch','48-port.patch']);
assert.equal(stack[3].appliedSHA256,'41e64da709b2ce79be10354b98a6232369b3fc04022f5a99bfca516c10b0c93b');
assert.deepEqual(stack[3].files,['src/main.ts']);
assert.deepEqual(stack[2].files,source.from47);
for(const [name,git] of Object.entries(source.patchGit)){
 if(name==='input-ownership.patch')continue; // Separate, pinned C03 checkout
 const body=readFileSync(join(here,name==='48-port.patch'?'.':'..',name),'utf8').replace(/\r\n/g,'\n');
 assert.equal(createHash('sha1').update('blob '+Buffer.byteLength(body)+'\0').update(body).digest('hex'),git,name);
 if(name==='48-port.patch')assert.equal(sha(body),stack.at(-1).appliedSHA256);
}
const survey=get('native-survey'),start=survey.events.find(q=>q.s==='restored');
assert(survey.state==='PASS_SURVEY'&&survey.inputs.seed===seedSHA&&survey.settlement&&survey.bootstrap.empty);
assert.equal(survey.source,candidate.source);assert.equal(survey.inputs.manifest,candidate.manifest.sha256);
assert(start.grounded&&start.yardHidden&&start.deckM>300&&start.legacyKeys===0&&start.p0.active===106&&!start.p0.fallback);
assert(Math.hypot(start.position[0],start.position[2]-115)<.05);
assert(survey.path.worldSteps===survey.ticks&&survey.path.noRescueWarp);
console.log(JSON.stringify({verified:'source, rollback, candidate and native blank-start receipts',source:candidate.source,
  rollback:rollback.manifest.sha256,coach:candidate.manifest.sha256,stationM:start.deckM,routeGrant:survey.bootstrap.publicRoute}));
