// Keep the pinned 62 fixed-step recorder and 61 controller scenarios.
// The added ride is a same-platform round trip on foot. Never route to the eastern terminus.
import assert from 'node:assert/strict';
import {existsSync,readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
process.umask(0o077);
const [c57,c62,n61,w62,w65,rec,seed,out]=process.argv.slice(2).map(p=>resolve(p));
const resume=process.argv[10]==='--resume';
assert.equal(process.argv.length,resume?11:10,'node native.mjs CHECKS57 CHECKS62 NATIVE61 WORK62 WORK65 REC SEED NEW_DIR [--resume]');
const sha=b=>createHash('sha256').update(b).digest('hex');
function pin(f,h){const b=read(f);assert.equal(sha(b),h);return b.toString()}
pin(join(c57,'inputs.mjs'),'a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262');
pin(join(n61,'native.json'),'f09e34ca40956efcae029a8979ae7bd39c68e7a17900634ad941da838035866b');
const {source,webInventory,baseEnv,save,json,sub}=await import(pathToFileURL(join(c57,'inputs.mjs')));
const src=pin(join(c62,'native.mjs'),'9099fe95da04cf4d5b33f552887bd7ccd754908c4f0b9dc07d11de1b9f794904');
const old='a65aaf3c1a03b7e15e2e14ac7092f2194235ae903b382141e3f19d849bbed931';
const web='6f2223615d19f01edcb743856b0f5e839c0a575d4c82ff1b991b9e7346570707';
const candidate='e7e760101cc69290c3f646a91bc1e2a87b6508b70a48a72b2c2396f2835f9e3d';
const prod='d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406';
if(!resume)mkdirSync(out);
const data={scope:'Native Rapier, real controllers and world, synthetic storage and simulated DOM, no browser or GPU. Passenger check stays at platform.',arms:{}};
for(const [arm,work,srcHash,webHash] of [['65',w65,candidate,prod],['62',w62,old,web]]){
 const inventory=source(join(work,'coach')),distribution=webInventory(join(work,'web-coach'));
 assert.equal(inventory.sha256,srcHash);assert.equal(distribution.manifest.sha256,webHash);
 let test=src;
 const edit=(k,v)=>test=sub(test,k,v);
 if(arm==='65'){
   edit(old,candidate);edit(web,prod);edit('s.count,847','s.count,848');
   edit('  PRIVATE_P0_S43_62: ',String.raw`  PRIVATE_P0_WARM59: "1",\n  PRIVATE_P0_S43_62: `);
 }
 edit("'switch','wall','dash'","'switch','wall','dash','ride'");
 edit("lane==='brake'||lane==='slope'","lane==='brake'||lane==='ride'||lane==='slope'");
 edit("!['fault','switch'].includes(lane)","!['fault','switch','ride'].includes(lane)");
 edit("put('host.ts',host);",String.raw`if(lane==='ride'){
    edit('const lane="brake";','const lane="ride";');
    // Stay at the platform after sitting. Retain idle, release, aisle, interlocks and disembarkation.
    edit(part("        click('depart');","        click('stand');"),"        assert(!button('stand').disabled&&q().v===0&&q().door&&q().fixed&&!q().lock);\n");
    edit(part("        click('deploy');tick(4);assert(q().door&&q().fixed&&q().same);","        walk('deck-to-ramp'"),"        assert(!q().door&&q().v===0&&!rail.busy());\n");
    edit(part("        report.trips={","      }\n    }\n  }\n  report.dock62="),"        assert(Math.abs(metres.calling-18.73928985)<.001&&q().peakGap<.001);\n");
 }
 put('host.ts',host);`);
 const oldTest=test;
 edit("assert.equal(r.state,'PASS_'+ref.toUpperCase());","assert.equal(r.state,'PASS_'+lane.toUpperCase());");
 const driver=join(out,'driver-'+arm+(resume?'-checked':'')+'.mjs');
 if(resume&&existsSync(driver))assert.equal(read(driver,'utf8'),test);
 else write(driver,test,{flag:'wx'});
 const result=data.arms[arm]={source:srcHash,web:webHash,driver:sha(test),tests:{}};
 for(const lane of ['dash','brake','ride']){
  const dir=join(out,arm+'-'+lane);
  if(resume&&existsSync(join(dir,'private.json'))){
   // A previous wrapper compared the ride to its brake fixture label after the controller had completed.
   // Only accept completed evidence bound to the exact same scenario source and pinned inventory.
   const initial=join(out,'driver-'+arm+'.mjs');
   const prior=read(existsSync(initial)?initial:driver,'utf8');
   assert(prior===oldTest||prior===test);
   const row=json(join(dir,'private.json'));
   assert.equal(row.source,srcHash);assert.equal(row.main,inventory.files['src/main.ts']);
   assert.equal(row.inputs.manifest,webHash);
   assert.equal(row.test,sha(read(join(dir,'yard.mjs'),'utf8')+read(join(dir,'host.ts'),'utf8')));
   assert(!row.error&&row.settlement&&row.state==='PASS_'+lane.toUpperCase()&&row.path.noRescueWarp);
   assert.equal(row.ticks,row.solver.steps);assert.equal(row.path.worldSteps,row.ticks);
   if(lane!=='ride'){
    assert(!row.firstFallback&&row.solver.bypass===0);
    const ref=json(join(n61,'native.json')).lanes[lane];
    assert.equal(row.ticks,ref.ticks);assert.equal(row.path.trace,ref.trace);
    if(lane==='brake')assert.deepEqual(row.events.at(-1),ref.emergency);
   }
  }else execFileSync(process.execPath,[driver,'B',lane,c57,n61,work,work,rec,seed,c62,dir],{cwd:out,env:baseEnv(),stdio:'inherit'});
  const r=json(join(dir,'private.json')),s=r.samples;
  assert.equal(r.state,'PASS_'+lane.toUpperCase());
  assert(s.length===r.ticks&&s.every(x=>x.health===100&&x.solves===1&&x.outers===1));
  const geometry=s.map(x=>[x.tick,x.position,x.action,x.animation,x.ground,x.air,x.fly,x.climb,x.speed,x.health,x.active,x.masked,x.full,x.scans,x.reused,x.reads,x.fallback]);
  const pick=label=>{const row=r.events.find(x=>x.s===label);assert(row,label);return row};
  const kept={ticks:r.ticks,trace:r.path.trace,rail:r.path.coachTrace,stepHash:sha(JSON.stringify(geometry)),
    worldSteps:r.path.worldSteps,noRescueWarp:r.path.noRescueWarp,buffers:r.bootstrap.buffers,
    maxActive:Math.max(...s.map(x=>x.active)),firstFallback:r.firstFallback??null,
    restored:r.bootstrap.restored,scansPerStep:[...new Set(s.slice(1).map((x,i)=>x.scans-s[i].scans))].sort((a,b)=>a-b),
    reused:r.dock62.reused,released:r.dock62.revoked,legacyKeys:pick('restored').legacyKeys};
  if(lane==='dash'){
    const d=pick('legal-dash');Object.assign(kept,{metres:d.distanceM,actions:d.actions,oldKeys:d.oldKeys});
    assert(d.distanceM>2&&d.actions.includes('lunge')&&kept.maxActive===2119&&kept.scansPerStep.includes(232));
  }else{
    const v=pick('choose');kept.approach={steps:v.steps,walkedM:v.walkedM,climbTicks:v.climbTicks};
    if(lane==='brake'){
      const e=pick('emergency');for(const k of ['at','speed','after','atNext','advanceM','held','door','rest','still','unchanged'])kept[k]=e[k];
      assert(e.after===0&&e.advanceM===0&&e.unchanged===8&&!e.door&&e.still===30);
    }else{
      const events=['called','opened','inside-refused','seated','stand-40','plate-refused','plate-clear','ordinary-reload'];
      kept.checks=events.map(k=>{const e=pick(k);return [k,e.tick,e.p0.active,e.grounded]});
      kept.driftM=pick('stand-40').driftM;kept.oldKeys=pick('ordinary-reload').legacy;
      assert(kept.oldKeys===8&&kept.driftM<.005&&pick('ordinary-reload').reopened);
      assert(pick('plate-clear').closed&&!pick('plate-refused').closed&&!pick('inside-refused').closed);
      assert(r.firstFallback.why==='dock55-owner'&&kept.maxActive===7784);
    }
  }
  result.tests[lane]=kept;
  const fragment=join(out,arm+'-'+lane+'.json');
  if(resume&&existsSync(fragment))assert.deepEqual(json(fragment),kept);
  else save(fragment,kept);
  if(arm==='62')assert.deepEqual(kept,data.arms['65'].tests[lane]);
 }
}
data.same=true;
const resultFile=join(out,'native.json');
if(resume&&existsSync(resultFile))assert.deepEqual(json(resultFile),data);
else save(resultFile,data);
console.log('PASS 62 vs 65 on all three native traces, passenger protection HOLD');
