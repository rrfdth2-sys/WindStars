// Fold replay logs into a compact and verifiable index. A failure is retained
// even when an unchanged Web payload is retested with corrected observation.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join} from 'node:path';
const [scopeFile,destination,...runs]=process.argv.slice(2);
assert(runs.length,'usage: node tools/u01-world-receipt.mjs scope.json NEW_REPORT DIRECTORY_WITH_RAW_RECEIPT ...');
const sha=b=>createHash('sha256').update(b).digest('hex');
const json=p=>JSON.parse(read(p)),scope=json(scopeFile);
const activeHash=sha(read('tests/u01-world-production.mjs'));
const regional=scope.railway.services===5;
assert(regional||scope.railway.services===2);
const required=regional?['ravine','river','mine']:['before','ravine','river','mine'],recent=new Map();
const ids=['m02.creekwind-south','m02.jade-south'];
if(regional){
 const north=scope.railway.replacesService==='m02.mirror-lake';
 assert.deepEqual(scope.railway.regions.slice(3).map(q=>q.region),
   ['m02.silver-ridge','m02.tide-ledge','m02.mirror-lake',...(north?['m02.north-ring']:[])]);
 ids.push('m02.silver-ridge','m02.tide-ledge',north?'m02.north-ring':'m02.mirror-lake');
}
const idle=ids.map(id=>[id,id==='m02.tide-ledge'?1.8:3.6,0,0]);
const proof={schema:'windstars.u01.world-touch/1',status:'HOLD',scope:sha(read(scopeFile)),web:scope.web,
 method:'Independent old-v2 synthetic cold starts, original production origin, real browser touch. Separate areas, not one continuous trip. Wall times shared CPU SwiftShader only, not a device benchmark.',
 release:'HOLD',android:'NOT RUN',hardwareHaptics:'NOT RUN',signing:'NOT RUN',
 runs:[],unfulfilled:[]};
const summary=o=>({
  name:o.label,position:o.p,region:o.name,layerHUD:o.height,actionHUD:o.mode,
  grounded:o.grounded,charged:o.charged,
  drawCalls:Number(o.perf.match(/(\d+) 次绘制/)?.[1])||undefined,
  triangles:Number(o.perf.match(/(\d+) 三角面/)?.[1])||undefined,
  colliders:Number(o.perf.match(/(\d+) 碰撞体/)?.[1])||undefined,
  heapDisplayMB:Number(o.perf.match(/([\d.]+) MB JS/)?.[1])||undefined
});
for(const dir of runs){
 const file=join(dir,'receipt.json'),data=json(file);
 assert.equal(data.schema,'windstars.u01.offline-player/1');
 assert.equal(data.entry,'https://appassets.androidplatform.net/index.html');
 assert(data.joint===scope.web.sha256&&data.control===scope.control.sha256&&data.district===scope.district);
 assert.equal(data.unchangedNonbundledFiles,scope.unmodifiedPublicFiles);
 const test={sha256:sha(read(file)),browser:data.browser,harness:data.harness??'prior observer, see failed log',cases:{}};
 proof.runs.push(test);
 for(const [key,v] of Object.entries(data.cases)){
  assert(['HOLD','PASS'].includes(v.attempt),'unfinished '+key);
  for(const [file,id] of Object.entries(v.screens)){
   assert(/^[a-z0-9-]+\.png$/i.test(file));
   assert.equal(sha(read(join(dir,file))),id,file);
  }
  const {attempt,region,layer,start,angle,initialReadyMs,reloadMs,settledDeltaM,reloadDeltaM,qualityMaxDriftM,travelM,legacyUnchanged,
    webVersionLabel,noApkEndpoint404,attackInput,descentTrace,descentM,screens,why,loc,errors}=v;
  const row=test.cases[key]={attempt,region,layer,start,angle,initialReadyMs,reloadMs,settledDeltaM,reloadDeltaM,qualityMaxDriftM,travelM,
    legacyUnchanged,webVersionLabel,noApkEndpoint404,attackInput,descentTrace,descentM,screens,why,loc,errors,
    observations:v.observations.map(summary)};
  recent.set(key,row);
  if(attempt!=='PASS')continue;
  // Keep the original comparison replayable; never transfer its evidence to a different build.
  const originalAB=data.joint==='53448e91170cd93c92feb673b016e7c00b3c43a73f37967cfb64786afb596a1a'&&
    data.harness==='5d2c9c4c05740df6714cd828fa7b80f480b28247bf27aecfd6d0ddd8b2d85f9a';
  const originalD=data.joint==='5a100c8f91994579b19625a8838dcc858f847e8a76864bc25048dbc540826ca5'&&
    data.harness==='8b57653e88e6f035db7f8df8bb53e58b7d978adf7ecf78b48e44282a5f1218a0'&&
    test.sha256==='7141b1eaf1e8077b2ee242862e904f5445053b58e6786efcd3594b5a3b69e04c';
  if(!originalAB&&!originalD)assert.equal(data.harness,activeHash);
  assert.equal(legacyUnchanged,true);assert.deepEqual(errors,[]);
  assert(v.served.includes('scenery.glb')&&v.served.includes('liora.glb'));
  for(const o of v.observations)assert.deepEqual(o.trains,key==='before'||key==='shelfBefore'?idle.slice(0,2):idle);
  assert(v.observations.length>=2&&v.observations.every(o=>
    o.phase==='walk'&&o.rail===''&&o.dev==='undefined'&&o.webgl&&o.touchable));
  if(!required.includes(key))continue;
  assert(webVersionLabel==='安装版本不可用'&&noApkEndpoint404>0,'Web must not fabricate installed native version');
  if(key!=='river')assert(settledDeltaM<.05&&reloadDeltaM<.05);
  if(key==='river')assert(travelM>.30&&travelM<9&&v.observations.every(o=>o.mode==='潜水'&&o.height.includes('潜深')));
  if(key==='mine')assert(layer==='L-1'&&travelM>.15&&v.observations.every(o=>o.height.includes('L-1')));
  if(key==='ravine'){
   const get=name=>v.observations.find(o=>o.label===name);
   assert(qualityMaxDriftM<.05&&get('charge-ready').charged&&!get('charge-released').charged);
   assert(attackInput.touch&&attackInput.flight&&!attackInput.grounded&&get('ground-contact').grounded);
   assert(descentM>2.5&&descentTrace.some(([h,f,g])=>!f&&!g&&h<attackInput.p[1]&&h>get('ground-contact').p[1]));
  }
 }
}
proof.unfulfilled=required.filter(k=>recent.get(k)?.attempt!=='PASS');
if(regional){
 proof.coverage={idleThroughout:idle,comparison:'Independent five-service play regression; dual Web counted only for public file hashes. No collider-count A/B or device claim.'};
 if(!proof.unfulfilled.length)proof.status='PASS scoped player interactions only';
}else if(!proof.unfulfilled.length){
 const before=recent.get('before'),after=recent.get('ravine');
 assert.deepEqual(before.start,after.start);assert.equal(before.angle,after.angle);
 const low=x=>x.observations.find(r=>r.name==='low'),a=low(before),b=low(after);
 const pointDeltaM=Math.hypot(...b.position.map((x,i)=>x-a.position[i]));
 assert(pointDeltaM<.05);assert(a.colliders&&a.colliders===b.colliders);assert(b.drawCalls&&a.drawCalls&&b.triangles&&a.triangles);
 proof.camera={pointDeltaM,drawDelta:b.drawCalls-a.drawCalls,triangleDelta:b.triangles-a.triangles,
    colliders:b.colliders,scope:'Observed HUD sample, not a whole-scene bound'};
 proof.status='PASS scoped player interactions only';
}
write(destination,JSON.stringify(proof,null,2)+'\n',{flag:'wx',mode:0o600});
console.log(proof.status,proof.unfulfilled,proof.camera);
if(proof.unfulfilled.length)process.exitCode=1;
