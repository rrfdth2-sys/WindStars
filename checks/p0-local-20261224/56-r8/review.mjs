// Offline evidence checks. Private world, fixture, assets and R8 source
// are deliberately not part of this package. Use replay.sh for a live run.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
const here=fileURLToPath(new URL('.',import.meta.url));
const base=resolve(here,'../55-r8'),dir=process.argv[2]?resolve(process.argv[2]):here;
const sha=b=>createHash('sha256').update(b).digest('hex');
const read=(k,d=dir)=>JSON.parse(readFileSync(join(d,k+'.json')));
const prev=k=>read(k,base);
const sum=a=>a.reduce((n,k)=>n+k,0);
const eq=assert.deepEqual;
const ref=prev('native-55'),source=read('source'),types=read('types'),tiles=read('tiles'),gates=read('gates');
eq(ref.state,'PASS_NATIVE_YARD');
eq(ref.ticks,3542);
eq(source.parentCandidate,'b8f49a3954f40d2b6a103e8e7d50f17963777da05a991007cca99c1ae03ad149');
eq(source.source,'5fcf8b23357958b9d89dd1c897358a4b7b6500cf6c1c034c9e6e21048f075381');
eq(source.patch,sha(readFileSync(join(here,'query56.patch'),'utf8').replace(/\r\n/g,'\n')));
eq([source.inputs,source.sourceFiles,source.candidateFiles,source.changed,Object.keys(source.files).length],[829,829,843,22,22]);
const before=prev('source');
const delta=Object.keys(source.files).filter(k=>before.files[k]!==source.files[k]).sort();
eq(delta,['src/cartography/m02-transfer-native-fixture.ts','src/world/local-index.ts','src/world/p0-dock55.ts','src/world/p0-query56.ts','src/world/sealed-cells.ts']);
eq([types.candidate,types.exit,types.outputBytes,types.checkedDeltas,types.strict],[source.candidate,0,0,22,true]);
eq(types.versions,prev('types').versions);
eq(tiles,prev('tiles'));
eq(gates.baseline,prev('gates').baseline);eq(gates.staticIdentical,70);
eq(gates.off.owners,gates.baseline.owners);
eq(gates.off,prev('gates').off);
eq(source.candidate,'e2c00ceac69c830fd62be677b3d0cf1142607853c5e944b057d6def15d356d53');
eq(gates.modes.map(m=>m.manifest.files),[97,97]);
eq(gates.modes.map(m=>m.owners),[prev('gates').modes.at(-1).owners,prev('gates').modes.at(-1).owners]);
eq(gates.modes.map(m=>m.mode),[55,56]);
const flags=prev('gates').modes.at(-1).keys;
eq(gates.modes.map(m=>m.keys),[flags,[...flags,'FORGE_56']]);
const find=(a,label)=>{const q=a.find(x=>x.label===label);assert(q,label);return q};
function validate(x,version,route){
  eq([x.version,x.route,x.state],[version,route,'PASS_NATIVE_YARD']);
  eq(x.inputs,ref.inputs);eq(x.streaming,ref.streaming);eq(x.roster,ref.roster);
  eq(x.parentHarness,'b31467a14ca140b94597e7740038e9ed8067385345b05a73000861537e82e972');
  if(route==='audit'){
    eq(x.main,ref.main);eq(x.contacts,ref.contacts);eq(x.events,ref.events);
    eq(x.retraction,ref.retraction);eq(x.secondTrip,ref.secondTrip);
    eq(x.ticks,3542);eq(x.control,ref.control);
  }else eq(x.main,source.files['src/main.ts']);
  if(route!=='block')eq(x.traversal,ref.traversal);
  let prev,calls=0;
  const rows=x.ownership.map(r=>{
    const start=prev,prior=start?.local,l=r.local,delta=k=>l[k]-(prior?.[k]??0);
    assert(!r.fallback&&!r.guardReason&&r.epoch===1&&r.steps===r.tick&&r.actual<7784);
    eq(l.steps,r.steps);eq(l.steps,l.deferred+l.stepBuilds);
    eq(r.fullIndexes,1+l.stepBuilds+l.explicit);assert(l.maxAge<=59&&l.maxChanges<=256);
    const reasons=Object.fromEntries(Object.entries(l.why).map(([k,v])=>[k,v-(prior?.why[k]??0)]).filter(([,v])=>v));
    const updates=r.fullIndexes-(start?.fullIndexes??1),forced=delta('explicit')-delta('demand');
    eq(sum(Object.values(reasons))+forced,updates);
    const trace=r.trace,steps=delta('steps');
    eq(trace.steps,steps);assert(/^[a-f0-9]{64}$/.test(trace.states));
    const reads=sum(Object.values(trace.count).map(v=>v.calls));
    calls+=reads;
    for(const [k,c] of Object.entries(trace.count)){
      assert(c.calls>0&&c.mine+c.player<=c.positive);
      if(['castRay','castRayAndGetNormal','castShape','intersectionWithShape'].includes(k)){
        eq(c.calls,c.negative+c.positive);
        if(route==='audit')assert(/^[0-9a-f]{64}$/.test(trace.outcomes[k]));
      }
    }
    const z=r.query56;
    eq(!!z,version==='56');
    if(z){
      eq(z.mine+z.player,z.controllerFar+z.covered+z.separate+z.inside+z.rayMiss+z.shapeMiss+z.railNegative+z.refused);
      eq(z.railChecked,z.railNegative);assert(z.rayTests>=z.rayMiss&&z.shapeTests>=z.shapeMiss);
      eq(sum(Object.values(z.declined)),z.refused);
    }
    prev=r;
    return {label:r.label,tick:r.tick,steps,active:r.actual,epoch:r.dock.epoch,reads,updates,forced,reasons};
  });
  eq(prev.tick,x.ticks);eq(calls,prev.queries);
  if(route==='audit'){
    eq(prev.dock.epoch,6);eq(prev.dock.refusals,1);eq(prev.dock.rebinds,6);
    if(version==='55')eq(prev.fullIndexes,2768);
  }
  return {rows,queries:calls,total:prev.fullIndexes,proof:prev.query56};
}
const stable=x=>x.ownership.map(({label,tick,actual,queries,controllers,woken,retired,epoch,dock,trace})=>
  ({label,tick,actual,queries,controllers,woken,retired,epoch,dock,trace}));
const compare=route=>{
  const a=read(route+'-55'),b=read(route+'-56');
  const left=validate(a,'55',route),right=validate(b,'56',route);
  const old=stable(a),fresh=stable(b);
  eq(fresh.length,old.length);
  for(const [i,v] of fresh.entries())for(const k of Object.keys(v)){
    if(route==='audit'&&k==='trace'){
      const {outcomes,...game}=v.trace,{outcomes:baseline,...previous}=old[i].trace;
      eq(game,previous,v.label+' game state or count');
      eq(Object.keys(outcomes).sort(),Object.keys(baseline).sort());
      for(const method of Object.keys(outcomes)){
        if(!['castRayAndGetNormal','castShape'].includes(method))eq(outcomes[method],baseline[method],v.label+' '+method);
      }
    }else eq(v[k],old[i][k],route+' '+v.label+' '+k);
  }
  eq(b.events,a.events);eq(b.contacts,a.contacts);
  const rows=right.rows.map((r,i)=>({...r,base:left.rows[i].updates}));
  if(route!=='block'){
    const arrived=find(rows,'arrived');
    eq([arrived.steps,arrived.active,arrived.base],[692,203,683]);
    eq([arrived.reads,arrived.updates,arrived.forced],[334876,366,0]);
    eq(arrived.reasons,{periodic:1,intersectionWithShape:77,wide:48,controller:240});
    const item=find(b.ownership,'arrived').trace;
    eq([item.notGrounded,item.maxDelta],[0,0]);
    eq(item.count.intersectionWithShape,{calls:256288,positive:10539,negative:245749,mine:10539,player:0});
    assert(right.proof.railNegative>0);
    eq(find(left.rows,'arrived').reasons.intersectionWithShape,635);
  }
  if(route==='block'){
    eq(a.obstruction,b.obstruction);const t=b.obstruction;
    assert(t.firstHit===t.when&&t.hits>0&&t.decision==='brake-both'&&t.stopSpeed===0&&t.initialSpeed>0);
    assert(t.proof.every(r=>r.raisedMiss&&r.normalY>.92&&r.errorM<.024)&&t.realAvatar&&t.realCart);
    assert(t.held===60&&t.otherTrainUnchanged&&t.clearDistance>3);
  }
  if(route==='audit'){
    eq([right.queries,left.total,right.total],[1281991,2768,1047]);
    for(const name of ['restored-2','restored-3']){
      const t=find(rows,name);
      eq([t.base,t.steps,t.forced,t.updates],[116,115,1,2]);eq(t.reasons,{periodic:1});
      eq(find(left.rows,name).reasons.intersectionWithShape,115);
    }
  }
  return {steps:b.ticks,updates:[left.total,right.total],queries:right.queries,
    sameGameplayAndCounts:true,rows,proof:right.proof,obstruction:b.obstruction};
};
const short=compare('short'),audit=compare('audit'),block=compare('block');

const nativeArrival=['55','56'].map(mode=>{
  const x=read('short-'+mode),r=find(x.measurements,'arrived'),m=find(x.ownership,'arrived'),prior=find(x.ownership,'revisit-rest');
  eq([r.count,r.tick,r.rebuilds],[692,m.tick,m.fullIndexes-prior.fullIndexes]);
  for(const key of ['sim','solver','refresh'])assert(r[key].length===2&&r[key][1]>=r[key][0]&&r[key][0]>=0);
  return {mode,steps:r.count,reads:m.queries-prior.queries,active:m.actual,updates:r.rebuilds,
    sim:r.sim,solver:r.solver,refresh:r.refresh,queries:m.trace.count};
});
const as=read('audit-56').ownership;
const arrival=find(as,'arrived'),last=find(as,'revisit-rest');
const arrivalProof=Object.fromEntries(Object.entries(arrival.query56).filter(([,n])=>typeof n==='number').map(([k,n])=>[k,n-last.query56[k]]));
eq(arrivalProof.railChecked,22000);eq(arrivalProof.railNegative,22000);
const ordered=Object.fromEntries(as.map(r=>[r.label,{steps:r.trace.steps,
  calls:sum(Object.values(r.trace.count).map(v=>v.calls)),hashes:Object.keys(r.trace.outcomes).length}]));
eq(sum(Object.values(ordered).map(r=>r.calls)),1281991);
for (const r of as){
  eq(Object.keys(r.trace.count).filter(k=>k!=='intersectionsWithShape').sort(),Object.keys(r.trace.outcomes).sort());
  eq(Object.keys(r.trace.count).filter(k=>!['castRay','castRayAndGetNormal','castShape','intersectionWithShape','intersectionsWithShape'].includes(k)),[]);
}

const methods={};
for(const {trace} of as)for(const [method,values] of Object.entries(trace.count)){
  const sums=methods[method]??={};for(const [k,n] of Object.entries(values))sums[k]=(sums[k]??0)+n;
}
eq(methods.intersectionWithShape,{calls:967277,positive:31589,negative:935688,player:1,mine:31588});
eq(methods.intersectionsWithShape.calls,6);eq(methods.castRay.calls,157920);
eq(methods.castRayAndGetNormal.calls,149881);eq(methods.castShape.calls,6907);

// An earlier complete rebuild may choose another primitive at overlapping
// steel. Keep every different result visible and demand two live witnesses.
const tape=read('ties-55'),check=read('ties-56');
eq(tape.version,'55');eq(check.version,'56');
for(const t of [tape,check]){
  eq(t.driver,sha(readFileSync(join(here,'native.mjs'),'utf8').replace(/\r\n/g,'\n')));
  eq([t.replayMatchesAudit,t.ticks,t.windows.length],[true,3542,ref.ownership.length]);
}
eq(tape.multi,check.multi);eq(tape.multi.calls,6);
assert(/^[a-f0-9]{64}$/.test(tape.multi.ordered));
const a55=read('audit-55'),a56=read('audit-56');
const changedRows=[];
for(const [i,z] of check.windows.entries()){
  const x=a55.ownership[i].trace,y=a56.ownership[i].trace;
  const calls=(x.count.castRayAndGetNormal?.calls??0)+(x.count.castShape?.calls??0);
  eq([z.label,z.calls,tape.windows[i].calls],[ref.ownership[i].label,calls,calls]);
  const keys=Object.keys(x.outcomes).filter(k=>x.outcomes[k]!==y.outcomes[k]);
  if(!keys.length){eq(z.changed,0);continue}
  assert(['arrived','stored','recalled'].includes(z.label));
  eq(keys.sort(),Object.keys(z.keys).sort());
  eq(sum(Object.values(z.keys)),z.changed);
  eq([z.changedInput,z.changedPresence],[0,0]);
  eq([z.steel,z.eligible,z.sameDecision],[z.changed,z.changed,z.changed]);
  eq([z.witnesses,z.raisedMisses],[2*z.changed,2*z.changed]);
  eq([z.normalLimit,z.heightLimit],[.92,.024]);
  assert(z.minNormal>=.92&&z.maxError<=.024);
  eq(z.accepted,z.changed);
  assert(/^[0-9a-f]{64}$/.test(z.reconciled));
  const {examples,...metrics}=z;changedRows.push(metrics);
}
eq(changedRows.map(q=>q.label),['arrived','stored','recalled']);
const support={ordered:sum(check.windows.map(q=>q.calls)),changed:sum(check.windows.map(q=>q.changed)),
  directMatches:sum(changedRows.map(q=>q.witnesses)),raisedMisses:sum(changedRows.map(q=>q.raisedMisses)),changedRows};

eq([support.ordered,support.changed,support.directMatches,support.raisedMisses],[156788,47,94,94]);
eq(changedRows.map(x=>x.changed),[22,14,11]);
eq(sum(changedRows.map(x=>x.changedNormal)),7);
eq(sum(changedRows.map(x=>x.keys.castRayAndGetNormal)),40);
eq(sum(changedRows.map(x=>x.keys.castShape)),7);
for(const r of changedRows){
  eq([r.changedHandle,r.changedImpact,r.maxImpactDelta],[r.changed,0,0]);
  assert(r.maxNormalDelta<.000001);
}

const slope=read('slope-56'),oldSlope=prev('slope-55');
eq([slope.version,slope.state,slope.ticks],['56','PASS_R8_SLOPE',690]);
for(const k of ['main','characterSources','inputs','events','streaming','field','contacts'])eq(slope[k],oldSlope[k],k);
for(const k of ['reference','anchors','checked','air','offGround','wet','minHP','maxStep','maxDrop','metres','path','rise','strictGround','exitRestorable'])
  eq(slope.slope[k],oldSlope.slope[k],k);
assert(!slope.slope.firstFallback&&slope.ownership.every(r=>r.query56&&!r.fallback&&r.epoch===1));
const raw=read('raw-56'),raw55=prev('native-raw55');
eq([raw.state,raw.main,raw.ticks,raw.firstFallback.tick,raw.firstFallback.fallback,raw.firstFallback.actual],
   ['HOLD',source.files['src/main.ts'],raw55.ticks,1475,'out-of-domain-or-motion',7784]);
eq(raw.error,raw55.error);eq(raw.events,raw55.events);
const safety={};
for(const kind of ['main','faults','dock','proof']){
  const u=read('safety-'+kind);
  eq(u.status,'PASS');eq(u.version,'0.17.3');
  for(const [k,digest] of Object.entries(u.sources))if(source.files[k])eq(digest,source.files[k],k);
  eq(u.sources['src/world/p0-query56.ts'],source.files['src/world/p0-query56.ts']);
  if(kind!=='proof'){
    const r=prev('safety-'+kind);eq(u.faults,r.faults);
    eq(u.runs.map(x=>x.mode),r.runs.map(x=>x.mode));
    if(kind==='main'){
      for(const [i,run] of u.runs.entries())for(const k of ['parity','drive','walk','support','audit','bufferRays','endCoverage','shaft'])
        eq(run[k],r.runs[i][k],k);
    }
  }
  if(kind==='proof'){
    eq(u.runs[0],{mode:'dock/off56',builds:1,hit:true});
    const rotation=u.runs.find(r=>r.mode==='dock/check56-rotation');
    const r=rotation.trace[0],wall=find(rotation.trace,'live wall');
    eq([r.points,r.hits,r.misses,r.builds],[1120,554,566,5]);
    eq([find(rotation.trace,'near controller').updates,find(rotation.trace,'far controller').updates],[1,0]);
    assert(wall.witness&&wall.advance>0&&wall.advance<.09&&wall.updates===1);
    assert(u.runs.slice(1).every(r=>r.stats&&r.trace.length));
    assert(u.faults.every(r=>r.initial===7784&&r.after110===7784));
    eq(u.faults.map(r=>r.reason),['query56-owner','query56-owner','dock55-unexpected-coSetHalfExtents','query56-player-edit','query56-player-edit']);
  }
  if(kind==='main')eq(u.gates,prev('safety-main').gates);
  safety[kind]={faults:u.faults.length,runs:u.runs.map(r=>r.mode)};
}
eq(safety.dock.faults+safety.faults.faults,52);
function webRun(file,mode){
  const w=read(file),gate=gates.modes.find(m=>m.mode===Number(mode));
  eq(w.state,'PASS_R8_WEB_'+mode);eq(w.mode,mode);
  eq(w.manifest,gate.manifest);eq(w.receipt,gate.receipt);eq(w.seed,ref.inputs.seed);
  eq(w.blocked,0);eq(w.faults,[]);assert(w.loadedModel&&w.loadedOwner===1&&w.gpu.includes('SwiftShader'));
  eq(w.viewport,{width:1280,height:840});eq(w.deviceScaleFactor,.36);
  eq(w.callMetres,16.886921);eq(w.travel.length,96);
  eq(w.phases.map(p=>p.label),['idle','moving','open-idle','closed-idle']);
  assert(w.observations.every(r=>r.protectedKeys===6&&r.grounded&&r.active===106&&!r.fallback&&
    r.total===7784&&r.pins.every(Boolean)&&r.quality===0&&!r.adaptive&&r.closed&&r.guard.epoch===1&&
    r.size[0]===460&&r.size[1]===302&&!!r.proof===(mode==='56')));
  const last=w.observations.at(-1);
  eq(last.dock.epoch,2);eq(last.dock.rebinds,2);
  if(mode==='56')assert(last.proof.railChecked>0&&last.proof.railNegative===last.proof.railChecked);
  const phases=w.phases.map(p=>{
    const n=p.label==='moving'?96:12;
    eq([p.n,p.steps,p.span,p.samples.length,p.active],[n,n*6,n,n,[106,106]]);
    const rows=p.samples.map(v=>Object.fromEntries(w.columns.map((k,i)=>[k,v[i]])));
    eq(p.fullIndexes,sum(rows.map(r=>r.queryStepCalls+r.queryOtherCalls)));
    for(const [i,r] of rows.entries()){
      eq([r.fixed,r.steps,r.serial,r.active],[6,6,p.fromSerial+i+1,106]);
      if(p.label==='moving'){
        const [s,t,at,v,a,q,grant,...ground]=w.travel[i];eq(ground,[true,false,false,false]);
        eq([s,t,a,q,grant],[r.serial,r.ownerSteps,106,r.fullIndexes,false]);
        assert(Number.isFinite(at)&&Math.abs(v)>0&&Math.abs(v)<=2.20001);
      }
      assert(r.draw>0&&r.tri>0&&r.reads>0&&r.frame>0&&r.raf>0);
    }
    for(const [k,v] of Object.entries(p.pairs)){
      const list=rows.map(r=>k==='refresh'?r.queryStep+r.queryOther:r[k]).sort((a,b)=>a-b);
      for(const [i,f] of [.5,.95].entries())assert(Math.abs(list[Math.ceil(n*f)-1]-v[i])<.002,k);
    }
    return {label:p.label,n,steps:p.steps,active:p.active[1],updates:p.fullIndexes,
      reads:sum(rows.map(r=>r.reads)),...Object.fromEntries(['frame','raf','sim','solver','readMs','refresh','render','draw','tri'].map(k=>[k,p.pairs[k]]))};
  });
  return {file,mode,engine:[w.chromium,w.playwright,w.gpu,w.harness],phases};
}

const beams=['55','56'].map(v=>read('reads-'+v)),priorBeams=prev('reads-55');
for(const [i,b] of beams.entries()){
  eq(b.version,['55','56'][i]);
  for(const k of ['main','inputs','harness','state','ticks','events'])eq(b[k],priorBeams[k],k);
  for(const [j,item] of b.readWindows.entries()){
    const {evidence,updates,...rest}=item;
    const {updates:old,...before}=priorBeams.readWindows[j];
    eq(rest,before);if(i===0)eq(updates,old);
    eq([item.steps,item.tagged,evidence.hits,evidence.misses],[144,4320,4320,4320]);
    eq(item.calls['roster-services/castRay'],144*18);
    eq(item.calls['service-4/castRay'],144*12);
    assert(evidence.unique>0&&evidence.minImpact>=0&&evidence.maxImpact>=evidence.minImpact);
    assert(/^[a-f0-9]{64}$/.test(evidence.ordered));
    eq(evidence,beams[0].readWindows[j].evidence);
  }
  eq(b.readWindows.length,3);
}
const guards={windows:beams[1].readWindows.map(({label,steps,tagged,active,evidence})=>({label,steps,active,tagged,...evidence})),
  hits:sum(beams[1].readWindows.map(r=>r.evidence.hits)),misses:sum(beams[1].readWindows.map(r=>r.evidence.misses))};
eq([guards.hits,guards.misses],[12960,12960]);

const cause=prev('cause');
eq([cause.tick,cause.actionAtGuard,cause.reason,cause.sameTrace],[1475,'lunge','out-of-domain-or-motion',true]);
eq([cause.denial.player,cause.denial.valid,cause.denial.inside,cause.denial.span,cause.denial.cells,
    cause.denial.maxCells,cause.denial.rejectedCells],[true,true,true,[26,26,26],17576,8192,true]);
const roles=read('roles');
eq([roles.status,roles.version],['PASS',types.versions['@dimforge/rapier3d-compat']]);
eq(roles.driver,sha(readFileSync(join(here,'safety.mjs'),'utf8').replace(/\r\n/g,'\n')));
eq(roles.mine,'m02.ridge-tide.exchange.car.mine');eq(roles.passenger,'m02.ridge-tide.exchange.car.passenger');
eq(roles.owner,source.files['src/world/p0-dock55.ts']);eq(roles.query,source.files['src/world/p0-query56.ts']);
eq(roles.faults.map(r=>[r.mode,r.reason]),[['dock/passenger-id','dock55-live-roster'],['dock/passenger-shape','shape-change:setShape']]);
for(const z of roles.faults)eq([z.initial,z.after110,z.epoch,z.rebinds],[7784,7784,0,0]);
assert(roles.faults[1].otherHull&&roles.faults[1].unchangedMine);

const off=read('walk-off');
eq([off.state,off.owner,off.loadedOwner,off.loadedModel,off.blocked,off.faults,off.staticIdentical],
   ['PASS_R8_WEB','cold-cohort',1,true,0,[],70]);
eq(off.baseline,gates.baseline.manifest);eq(off.manifest,gates.off.manifest);
eq(off.receipt,gates.off.receipt);eq(off.harness,prev('walk-off').harness);eq(off.seed,ref.inputs.seed);
assert(off.movedM>.02&&Math.abs(off.deltaHeightM)<.12&&off.observations.length===3);
let bridge={state:'NOT RUN'};
if(existsSync(join(dir,'bridge.json'))){
  bridge=read('bridge');
  eq(bridge.state,'PASS_READ_ONLY');eq(bridge.pin,'cc86dd39d6e0ac3c615d364d61e8d8b3d30c67b7');
  eq(bridge.coach,'02212c45830a701d04b14f91fe687ff3c17fef7a50afb5f34ec97ecef1093c29');
  eq(bridge.roles,{registered:roles.mine,excluded:roles.passenger,mineOnly:true,passengerPermit:false});
  eq(bridge.common,source.parentCandidate);eq(bridge.patch,source.patch);
  eq(bridge.unchangedMain,'b23eea1ce2667592a022fdf50b122b0628c618c3b2786138ba8fa1d04a77f306');
  eq([...bridge.checkedPaths].sort(),delta);
  eq(bridge.disjoint.length,7);eq(bridge.count,844);
  assert(bridge.disjoint.includes('src/main.ts')&&bridge.disjoint.every(k=>!delta.includes(k)));
  eq([bridge.build,bridge.combinedGameplay],['NOT RUN','NOT RUN']);
}
// Compare raw frame windows only when work and rendering match.
// Full elapsed time and independent rAF intervals remain separate.
const order=['55a','56a','56b','55b'];
const web=order.map(id=>webRun('web-'+id,id.slice(0,2)));
for(const row of web)eq(row.engine,web[0].engine);
const phases=web[0].phases.map(p=>p.label);
const quantiles=a=>{
  const values=[...a].sort((a,b)=>a-b);
  return [.50,.95].map(f=>+values[Math.ceil(f*values.length)-1].toFixed(3));
};
function pooled(mode,label){
  const views=web.filter(x=>x.mode===mode);
  const arrays=views.map(x=>{
    const w=read(x.file),p=find(w.phases,label);
    return p.samples.map(row=>Object.fromEntries(w.columns.map((k,i)=>[k,row[i]])));
  });
  const data=arrays.flat();
  const pairs=Object.fromEntries(['frame','raf','sim','solver','rapier','readMs','refresh','render','draw','tri'].map(k=>[
    k,quantiles(data.map(r=>k==='refresh'?r.queryStep+r.queryOther:r[k]))]));
  return {mode,label,frames:data.length,steps:sum(data.map(r=>r.fixed)),active:[Math.min(...data.map(r=>r.active)),Math.max(...data.map(r=>r.active))],
    calls:sum(data.map(r=>r.reads)),builds:sum(data.map(r=>r.queryStepCalls+r.queryOtherCalls)),pairs};
}
const pooledWeb=phases.map(label=>['55','56'].map(mode=>pooled(mode,label)));
const motion=pooledWeb.find(([a])=>a.label==='moving');
eq(motion[0].frames,192);eq(motion[0].steps,motion[1].steps);assert(motion[1].builds<motion[0].builds);
const travel=web.map(x=>read(x.file).travel.map(([, ,at,v])=>[at,v]));
const aligned=travel.every(series=>JSON.stringify(series)===JSON.stringify(travel[0]));
const perWindow=web.map(x=>find(x.phases,'moving'));
const sample=web.map(x=>{
  const w=read(x.file),p=find(w.phases,'moving');
  return p.samples.map(row=>Object.fromEntries(w.columns.map((k,i)=>[k,row[i]])));
});
const renderDifferences=sample.map((rows,i)=>{
  for(const key of ['fixed','steps','reads','active','colliders','cameraMoves']){
    eq(rows.map(r=>r[key]),sample[0].map(r=>r[key]),key);
  }
  const diff=k=>rows.map((r,j)=>Math.abs(r[k]-sample[0][j][k]));
  return {run:order[i],differentDrawFrames:diff('draw').filter(Boolean).length,
    differentTriangleFrames:diff('tri').filter(Boolean).length,
    maxDrawDifference:Math.max(...diff('draw')),maxTriangleDifference:Math.max(...diff('tri'))};
});
assert(aligned);
eq(perWindow.map(p=>p.reads),[298681,298681,298681,298681]);
eq(perWindow.map(p=>p.updates),[572,255,255,572]);
const sourceEvidence={source:source.source,parent:source.parentCandidate,candidate:source.candidate,
  delta,typesExit:types.exit,scopedBuilds:gates.modes.map(x=>[x.mode,x.proof,x.manifest.sha256]),
  baselineProof:gates.baselineProof,offProof:gates.offProof,offByteIdentical:gates.offByteIdentical};
eq([gates.baselineProof,gates.offProof,...gates.modes.map(m=>m.proof)],[0,0,0,1]);
const concise=x=>({steps:x.steps,queries:x.queries,updates:x.updates,sameGameplayAndCounts:x.sameGameplayAndCounts,
  windows:x.rows.map(({label,steps,active,reads,base,updates,forced,reasons})=>({label,steps,active,reads,base,updates,forced,reasons})),
  proof:x.proof,obstruction:x.obstruction});
const summary={scope:'P0-56 standalone R8 numeric evidence. No shipping approval or device inference.',
  sourceEvidence,nativeArrival,arrivalProof,methods,ordered,support,multi:tape.multi,guards,
  rollback:{state:off.state,owner:off.owner,movedM:off.movedM},bridge,
  short:concise(short),audit:concise(audit),block:concise(block),
  slope:{state:slope.state,ticks:slope.ticks,comparison:'P0-55',equalPath:true,results:slope.slope},
  raw:{state:raw.state,tick:raw.firstFallback.tick,reason:raw.firstFallback.fallback,active:raw.firstFallback.actual,priorDenial:cause.denial,activeLunge:'NOT RUN'},
  safety,distinctOwners:roles,web:{order,engine:web[0].engine,perWindow,aligned,renderDifferences,pooledWeb},
  disposition:{queries:'PASS on measured gameplay',netPerformance:'HOLD',stockSeat:'HOLD',hardware:'NOT RUN',
    map:'FROZEN',newRailM:0,android:'NOT RUN',signing:'NOT RUN'}};
console.log(JSON.stringify(summary,null,2));
