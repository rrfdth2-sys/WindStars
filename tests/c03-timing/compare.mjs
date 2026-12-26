// Offline consistency check. No source, GLB, real storage or browser required.
// Exit zero verifies the evidence, including the unresolved assertions.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const sha=value=>createHash('sha256').update(value).digest('hex');
const file=(name,folder='timing')=>'../../checks/cloud-c03-'+folder+'-20261226/'+name;
const json=(key,folder)=>JSON.parse(read(file(key+'.json',folder)));
const library=path=>read('../c03-world-motion/'+path);
const same=(x,y,keys)=>{for(const k of keys)assert.deepEqual(x[k],y[k],k);};
const other=(x,...keys)=>Object.fromEntries(Object.entries(x).filter(([k])=>!keys.includes(k)));
const anchor=json('anchor'),prior=json('source-check','touch');
const {base,candidate,compatibilityOnly:compat}=anchor;
assert.equal(anchor.baseCommit,'3ad40a218a1bf1841aa4b461dd1887a3fc82de2e');
assert.equal(anchor.order.length,11);
for(const p of [...anchor.order,compat.overlay])assert.equal(sha(read('../../'+p.path)),p.sha256,p.path);
assert.equal(base.tree,prior.afterTree);
assert.equal(candidate.tree,'a8fc8ec213681ccb7744b88583fb909a6eb221a46f2219691141043785835332');
assert.equal(base.files,273);assert.equal(candidate.files,273);
assert.deepEqual(anchor.changes,['src/animation/motion.ts','src/game.ts']);
assert.deepEqual(compat.changes,['src/animation/beats.ts']);
assert(anchor.reverseToBase && anchor.reverseAllToClean && compat.bothOrdersIdentical);
assert.deepEqual(other(base.selected,'game.ts','animation/motion.ts'),other(candidate.selected,'game.ts','animation/motion.ts'));
const build=json('build');
assert.equal(build.staticIdentical,70);assert.deepEqual(build.modulesReachable,[23,23]);
assert.equal(build.candidate.files,95);
assert.equal(build.model,'c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588');
const host=library('host.ts');
const digest={};
function suite(name,pass,total) {
  const raw=read(file(name+'.json')),a=JSON.parse(raw);
  digest[name]=sha(raw);
  assert.equal(a.pass,pass,name);assert.equal(a.total,total,name);
  assert.equal(a.cases.length,total);assert.equal(a.cases.filter(r=>r.ok).length,pass);
  assert.equal(a.state==='HOLD',pass!==total);
  const src=/-(before|ar)$/.test(name)?base.selected:candidate.selected;
  if(a.inputs){
    const first=a.events[0],last=a.events.at(-1);
    assert.equal(a.main,src['main.ts']);
    assert.equal(a.inputs.model,build.model);
    assert.equal(a.inputs.manifest,build.baseline.sha256);
    for(const [p,h] of Object.entries(src))if('src/'+p in a.characterSources)
      assert.equal(a.characterSources['src/'+p],h);
    assert(first.bones===65 && first.clips===28 && first.colliders===66100 && first.owners===3);
    assert(first.closedShaft && first.closedForge && last.protectedKeys===6 && last.copyReopened && last.privateStorageOnly);
  } else {
    assert.equal(a.game,src['game.ts']);assert.equal(a.physics,src['physics.ts']);assert.equal(a.entry,src['main.ts']);
    assert.equal(a.model,build.model);assert.equal(a.rig.bones,65);assert.equal(a.rig.clips,28);
    const mode=name.split('-')[0];
    if(a.suite) {
      const present=['entry','turn','onset'].includes(mode);
      const test=mode==='onset'?read('onset.ts'):library((mode==='core'?'cases':mode==='turn'?'turn-entry':mode)+'.ts');
      assert.equal(a.tests,sha((present?library('entry-loader.mjs'):'')+library('run.mjs')+host+test));
    } else {
      const part=(text,start,end)=>text.slice(text.indexOf(start),text.indexOf(end,text.indexOf(start)+start.length));
      const checks=part(library('cases.ts'),'const horizontal =','await run(')+'\n'+
        part(library('contact.ts'),'const hits =','const combo =')+'\n'+
        (mode==='release'?library('release-input.ts'):read(mode+'.ts'));
      assert.equal(a.tests,sha(library('release-input.mjs')+host+checks));
    }
  }
  return a;
}
const air=suite('air-before',10,12);
assert.deepEqual(other(air,'test'),other(json('air-final','control'),'test'));
assert.equal(air.ticks,2700);
const world=suite('world-before',6,10), fixed=suite('world-final',6,10), early=suite('world-early',7,10);
assert.equal(world.test,sha(library('yard.mjs')+host+read('world.mjs')));
assert.equal(world.test,fixed.test);
assert.equal(world.ticks,1880);
same(world,fixed,['inputs','ticks','contacts','events']);
same(fixed,early,['characterSources','inputs','ticks']);
assert.notEqual(early.test,fixed.test);
assert.equal(early.test,'94b818e4986b4eb4ef347f966655020416840ef020936fb3f43c462791012539');
assert.deepEqual(fixed.cases.slice(0,9),early.cases.slice(0,9));
for(const [i,row] of fixed.cases.entries())if(i!==8)assert.deepEqual(row,world.cases[i]);
const damage=fixed.cases.slice(0,8).map(c=>c.lost);
assert.deepEqual(damage,[196,241,241,99,241,241,241,241]);
const missed=[];
for(const [i,r] of fixed.cases.slice(0,8).entries()){
  assert.deepEqual(r.hits.slice(0,4).map(h=>h.step),[13,29,45,67]);
  assert(r.practice && r.startHp===500 && r.startGap===2.3);
  if(i<4) {
    const orig=air.cases[7+i];
    assert.deepEqual(r.hits.map(h=>[h.step,h.action,h.lost]),orig.hits.map(h=>[h.step,h.action,h.lost]));
    assert.deepEqual(r.hits.map(h=>h.dy),orig.hits.map(h=>h.trace.dy));
  } else {
    assert(r.startFloor.fixed && r.startFloor.normal[1]===1);
    assert.deepEqual(r.hits.map(h=>[h.step,h.lost]),[[13,34],[29,54],[45,54],[67,54],[89,45]]);
  }
  for(const h of r.hits) {
    assert.equal(h.lost,h.blockers.length?0:h.damage);
    if(!h.lost)missed.push([r.deg,h.action,h.blockers]);
  }
}
assert.deepEqual(missed,[[0,'plungeLand',['height']],[-90,'riser',['occlusion']],
  [-90,'returnCut',['height']],[-90,'wheelCut',['facing','height']]]);
const landing=fixed.cases[0].hits.at(-1), obstruction=fixed.cases[3].hits[0];
assert(landing.dy===4.77916 && landing.targetFloor===5.741419 && landing.targetYFromHome===0);
assert(obstruction.sight.shape==='Cuboid' && obstruction.sight.fixed && !obstruction.sight.inTerrainChunks);
assert(obstruction.sight.room===.316148 && obstruction.sight.length===1.436895 && !obstruction.verticalAfter);
const full=fixed.cases[9],short=early.cases[9];
same(full,short,['startHp','startGap','startFloor','startFloorAtTarget','steps','practice']);
assert(!full.practice && full.startHp===95);
assert.deepEqual(full.hits.slice(0,2),short.hits.slice(0,2));
assert.deepEqual(full.hits.map(h=>[h.step,h.lost]),[[13,34],[29,54],[45,0],[67,0]]);
assert(full.states.some(([n,s])=>n===87&&s==='hit') && full.final.hp===82);
assert.deepEqual(short.hits.map(h=>[h.step,h.lost]),[[13,34],[29,54],[51,45]]);
assert(short.endHp===-38 && short.final.hp===100 && short.final.empty);
const walk0=world.cases[8],walk1=fixed.cases[8];
assert.deepEqual(other(walk0,'states','trajectory'),other(walk1,'states','trajectory'));
assert.deepEqual([walk0.states[1],walk1.states[1]],[[10,'charge'],[8,'charge']]);
assert.equal(walk1.movedM,.420327);assert.equal(walk1.contacts.length,0);
const w0=suite('walk-before',9,10),w=suite('walk-final',9,10);
assert.deepEqual(w0.reference,w.reference);
for(const [i,c] of w.cases.entries()) {
  const prev=w0.cases[i];
  assert.deepEqual(other(c,'samples'),other(prev,'samples'));
  assert.deepEqual(c.samples.map(row=>row.slice(0,-1)),prev.samples.map(row=>row.slice(0,-1)));
  assert.equal(c.measured.maxVelocityError,0);
}
const walk=w.cases[0];
assert(!walk.ok && walk.at38M===.3918 && walk.measured.movedM===.420296 && walk.resumedM===1.499054);
assert.equal(walk.samples[26][4],w.reference.walkMps);
assert.equal(walk.samples[25][4],w.reference.chargeMps);
assert.equal(w.reference.targetIntegralM,.446114);
const onset0=suite('onset-before',8,24),onset=suite('onset-final',24,24);
assert.deepEqual(onset.cases,suite('onset-joint',24,24).cases);
for(const [i,c] of onset.cases.entries()) {
  const prev=onset0.cases[i];
  same(c,prev,['name','path','gait','hits']);
  if(c.name.startsWith('strike lock'))assert.deepEqual(c,prev);
  else assert(c.firstCharge===8 && !c.missingLight && !c.masked);
}
const edge0=suite('windows-before',42,53),edge=suite('windows-final',53,53);
const art=suite('windows-ar',53,53),joint=suite('windows-joint',53,53);
assert.deepEqual(edge0.windows,edge.windows);
assert.deepEqual(art.windows,joint.windows);assert.deepEqual(art.cases,joint.cases);
assert.deepEqual(edge.windows.openings,[7,9,11]);assert.deepEqual(art.windows.openings,[5,7,10]);
for(const [i,c] of edge.cases.entries()) {
  const prev=edge0.cases[i],extra=joint.cases[i];
  assert.equal(c.name,prev.name);assert.equal(c.name,extra.name);
  assert.equal(c.edge?.queued,prev.edge?.queued);
  assert.deepEqual(c.actual,c.expected);
  assert.deepEqual(extra.actual,extra.expected);
  if(prev.ok)assert.deepEqual(c.actual,prev.actual);
  if(c.reset)assert.deepEqual(c.reset,{queued:0,hold:-1,free:true});
}
const expiring=['slash2 / age 9 / clean','slash3 / age 11 / clean'].map(name=>{
  const a=edge0.cases.find(c=>c.name===name),b=edge.cases.find(c=>c.name===name);
  assert(a.edge.queued && b.edge.queued && a.link.queued && b.link.queued);
  assert.equal(a.link.before,a.link.after);
  assert.notEqual(b.link.before,b.link.after);
  assert(a.link.marginMs<0 && b.link.marginMs>=0 && b.link.marginMs<.001);
  return {name,wait:a.edge.wait,link:a.link.step,marginMs:[a.link.marginMs,b.link.marginMs]};
});
assert.deepEqual(expiring.map(x=>x.marginMs[0]),[-.333333,-5]);
const four=[edge0,edge,joint].map(s=>s.cases.at(-1).actual);
assert.deepEqual(four.map(list=>list.reduce((s,row)=>s+row[2],0)),[43,106,106]);
assert.deepEqual(four[1],four[2]);
const tails0=suite('tails-before',15,15),tails=suite('tails-final',15,15),tailsJoint=suite('tails-joint',15,15);
assert.deepEqual(tails0.cases,tails.cases);
for(const [i,c] of tailsJoint.cases.entries()) {
  assert.deepEqual(c.actual,tails.cases[i].actual);
  if(i>=9)assert.deepEqual(c.edge,{age:10,level:1,code:'heavy'});
}
assert.deepEqual(tailsJoint.cases[10].actual.at(-1),[93,'heavy',57]);
const release0=suite('release-before',24,25),release=suite('release-final',24,25),releaseJoint=suite('release-joint',24,25);
assert.deepEqual(release0.cases,release.cases);
for(const [i,c] of release.cases.entries()) {
  const d=releaseJoint.cases[i];
  assert.deepEqual(other(c,'saved'),other(d,'saved'));
  if(c.saved) {
    same(c.saved,d.saved,['code','level']);
    const diff=c.saved.code==='slash'?.034:0;
    assert(Math.abs(d.saved.remaining-c.saved.remaining-diff)<1e-8);
  }
}
const regression={};
for(const [name,count] of [['entry',54],['turn',19],['core',42],['contact',25]]){
  const a=suite(name+'-final',count,count),b=suite(name+'-joint',count,count);
  assert.deepEqual(a.cases,b.cases);
  if(name==='entry')assert.deepEqual(a.cases,json('skills-final','control').cases);
  if(name==='turn')assert.deepEqual(a.cases,json('entry-final','control').cases);
  regression[name]=count;
}
for(const variant of ['final','joint']){
  const raw=read(file('math-'+variant+'.txt'));
  assert.deepEqual([...raw.matchAll(/ℹ pass (\d+)/g)].map(m=>+m[1]),[19,2,2]);
  assert(!/ℹ (fail|skipped|cancelled) [1-9]/.test(raw));
  digest['math-'+variant]=sha(raw);
}
const footwork={};
for(const [name,passed,total] of [['gait',19,20],['sole',11,11],['transfer',32,32],['transitions',48,48]]){
  const previous=suite(name+'-before',passed,total),now=suite(name+'-final',passed,total);
  assert.deepEqual(previous.cases,now.cases);
  assert.equal(previous.webManifest,build.baseline.sha256);
  assert.equal(now.webManifest,previous.webManifest);
  const result=footwork[name]={passed,total,allCasesEqual:true};
  if(name==='gait'){
    const failures=now.cases.filter(c=>!c.ok);
    assert.equal(failures.length,1);
    const sprint=failures[0].result;
    assert(sprint.sprint && sprint.r===1 && sprint.angle===0);
    result.lossAt=sprint.loss.map(row=>row[0]);
    assert.deepEqual(result.lossAt,[65,151,152,153]);
  }
}
const diagnostics={
  state:'HOLD',scope:'C03 fixed-step input and charge presentation. No map, AI, Android, signing or AR2.',
  base:anchor.baseCommit,testsAt:'c95f4db57a33a660eac8f6a5e1847458aaa199aa',
  anchor:candidate.tree,changes:anchor.changes,
  air:{baselineSteps:air.ticks,baseline:[air.pass,air.total],pairedWorldSteps:fixed.ticks,
    spawn:damage.slice(0,4),starCourt:damage.slice(4),matchedAllEight:true,missed,
    obstruction:obstruction.sight,plungeDy:landing.dy,targetFloor:landing.targetFloor},
  live:{start:full.startHp,firstTwoIdentical:true,
    long:{hits:full.hits.map(h=>[h.step,h.lost]),heroHP:full.final.hp,enemyHP:full.startHp-full.lost},
    early:{hits:short.hits.map(h=>[h.step,h.lost]),heroHP:short.final.hp,enemyHP:short.endHp}},
  shortWalk:{at38M:walk.at38M,afterBrakeM:walk.measured.movedM,referenceM:w.reference.targetIntegralM,
    resumeM:walk.resumedM,restM:walk.restM,worldAfterBrakeM:walk1.movedM,thresholdM:.5,unchanged:true},
  charge:{passes:[onset0.pass,onset.pass],total:onset.total,motionAndPhaseEqual:onset.total,
    at60Hz:onset.cases.slice(0,6).map((c,i)=>[c.name,onset0.cases[i].firstCharge,c.firstCharge])},
  windows:{passes:[edge0.pass,edge.pass],total:edge.total,expiring,four,allAdmittedEdgesUnchanged:true},
  arBuffersOnly:{jointSource:compat.joint,opens:joint.windows.openings,windows:joint.total,tails:tailsJoint.total,
    admittedHeavy:tailsJoint.cases[10].actual.at(-1),artOnlyAndJointEdgesEqual:true},
  footwork,
  regression:{...regression,math:23,originalCancellation:[release.pass,release.total]},
  holds:['Original spawn slope still misses four hits across two headings','Original 38-step distance threshold',
    'Full pursuit against the active metal opponent is interrupted on step 87',
    'Existing sprint support loss at steps 65, 151, 152, 153'],
};

const web=json('web');
assert.equal(web.state,'PASS_WEB_TOUCH');
assert.equal(web.test,sha(library('touch-web.mjs')));
assert.equal(web.driver,sha(read('web-gesture.mjs')));
assert.equal(web.manifest,build.candidate.sha256);
assert.equal(web.entry,build.entry[1]);
assert.equal(web.style,candidate.selected['style.css']);
assert.equal(web.game,candidate.selected['game.ts']);
assert.equal(web.model,build.model);assert.equal(web.synthetic,air.inputs.seed);
assert(web.browserRun && web.loadedModel && !web.faults.length && !web.blocked);
assert.deepEqual(web.layout.viewport,[960,540,.5]);
const items=Object.values(web.layout.items);
assert.equal(items.length,20);
assert(items.every(i=>i.self && i.owned===i.pixels && !i.overlap));
const controls=['attack','E','Q','R','F','dodge','jump','run','stick'];
const area=controls.reduce((n,k)=>n+web.layout.items[k].owned,0);
assert.equal(area,25596);
assert(web.observations.every(o=>o.protectedKeys===6 && o.closed && o.bones===65 && o.clips===28 &&
  o.courtSkills && o.grounded && !o.busy && o.rendered && o.meter===o.charge));
assert.deepEqual(web.owners,{attack:{up:4,cancel:3},stick:{up:0,cancel:1}});
assert(web.trace.events.every(e=>e[7]===true && ['attack','stick'].includes(e[4])));
const events=web.trace.events;
for(const [type,count] of [['pointerdown',8],['pointerup',4],['pointercancel',4],
  ['lostpointercapture',8],['gotpointercapture',8]])assert.equal(events.filter(e=>e[2]===type).length,count);
const changes=web.schedule.filter((r,i,a)=>!i || r.anim!==a[i-1].anim).map(s=>s.anim);
assert.deepEqual(changes,['idle','slash1','slash2','slash3','slash4','idle','start','charge','idle']);
const marks=[[8,'slash1',7],[21,'slash2',0],[30,'slash2',9],[43,'slash2',22],[44,'slash3',0],
  [55,'slash3',11],[69,'slash3',25],[70,'slash4',0],[121,'start',0],[122,'charge',0],[140,'charge',18]];
for(const [tick,anim,age] of marks) {
  const row=web.schedule.find(s=>s.tick===tick);
  assert(row && row.anim===anim && row.pose===anim && row.ageSteps===age && row.grounded && row.draw);
}
assert(web.schedule.find(r=>r.tick===140).tier===1 && web.rightM>0 && web.restM<.001);
diagnostics.web={manifest:web.manifest,files:build.candidate.files,staticIdentical:build.staticIdentical,
  chromium:web.chromium,gpu:web.gpu,viewport:web.layout.viewport,schedule:'Controlled display timestamps after production entry idle',
  trustedEvents:events.length,owners:web.owners,changes,verifiedAgeSteps:marks,centres:items.length,
  characterArea:area,rightM:web.rightM,residualM:web.restM,observedHP:false,android:false,signing:false};
digest.web=sha(read(file('web.json')));
for(const name of ['build','anchor'])digest[name]=sha(read(file(name+'.json')));
const witnesses=['anchor.mjs','replay.mjs','walk.ts','onset.ts','world.mjs','windows.ts','tails.ts','early-finish.patch','web-gesture.mjs','compare.mjs'];
diagnostics.drivers=Object.fromEntries(witnesses.map(k=>[k,sha(read(k))]));
diagnostics.raw=digest;
console.log(JSON.stringify(diagnostics,null,2));
