// Same pinned R8-57 candidate as production. Adapt the audited M02-48 Node driver only.
// No import rewriting or transform of any game module in this adapter.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,copyFileSync,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join,resolve,dirname} from 'node:path';
import {here,save,text,json,sha,sub,baseEnv,checkedInput,pin,flags} from './inputs.mjs';
process.umask(0o077);
const [lane,work,inputs,c03,rec,seed,out]=process.argv.slice(2).map((p,i)=>i?resolve(p):p);
assert.equal(process.argv.length,9,'node native.mjs LANE WORK INPUTS C03 RECOVERY SEED NEW_OUT');
assert(['survey','ride','brake','mine','spawn','dash','fault','raw'].includes(lane));
const proof=json(join(work,'web-coach.json'));
assert.equal(proof.id,pin.id);assert.equal(proof.status,'PASS_BUILD');
assert.equal(proof.source,pin.result.sha256);assert.equal(proof.recipe,sha(text(join(here,'pinned.json'))));
assert.deepEqual(proof.allowList,flags());
let runner=checkedInput(inputs,'m-native.mjs'),drive=checkedInput(inputs,'m-drive.mjs');
const edit=(a,b)=>{runner=sub(runner,a,b)};
const change=(a,b)=>{drive=sub(drive,a,b)};
edit("['survey','ride','brake','spawn','mine']","['survey','ride','brake','spawn','mine','dash','fault']");
edit("const survey=lane==='survey'||lane==='spawn';","const survey=['survey','spawn','dash','fault'].includes(lane);");
edit('if(lane!=="survey"&&lane!=="spawn")','if(!["survey","spawn","dash","fault"].includes(lane))');
edit('R8 P0-55 + M02-48,','R8-57.1 P0-56 + M02-48 + C03 joint + M02-49,');
edit("  report.bootstrap={empty:!initial,", "  report.bootstrap={forgeCount:begin.total,guarded56:!!canvas.__p0Query56,empty:!initial,");
edit("  let observe=()=>{};","  let observe=()=>{};assert(report.bootstrap.guarded56&&g.owned===7784);");
change('  const mark=(label,extra={})=>note(label,{position:pos(),grounded:phys.grounded,...extra,p0:p0()});',[
 "  const snapshots={};report.perf=snapshots;",
 "  const mark=(label,extra={})=>{",
 "    const local=canvas.__p0LocalRead(),proof=canvas.__p0Query56(),mine=canvas.__p0Dock55();",
 "    snapshots[label]={tick:report.ticks,localReads:local.reads,builds:local.stepBuilds+local.explicit+local.demand,covered:proof.covered,",
 "      mineEpoch:mine.epoch,mineOpen:mine.open,mineParts:mine.parts,mineFixed:mine.fixed};",
 "    note(label,{position:pos(),grounded:phys.grounded,...extra,p0:p0()});",
 "  };"
].join('\n'));
change("  observe=()=>{",[
 "  let firstFallback;",
 "  observe=()=>{",
 "    const s=canvas.__p0SealedRead();",
 "    if(s.fallback&&!firstFallback)report.firstFallback=firstFallback={tick:report.ticks,active:s.active,why:s.fallback,",
 "      speed:round(game.v.length()),air:game.air,fly:game.fly,action:game.action,ground:phys.grounded,phase:q()?.phase??null};",
 "    if(firstFallback)assert(s.active===7784&&s.fallback===firstFallback.why);"
].join('\n'));
change("  if(lane==='survey'){",[
 "  if(lane==='dash'){",
 "    assert(!game.air&&phys.grounded&&!rail.busy()&&game.courtSkills&&game.queue.length===0);",
 "    const before=game.p.clone(),actions=[],points=[];let fastest=0;const a=report.ticks;",
 "    tapKey('KeyQ');assert.equal(game.queue[0]?.code,'drive');",
 "    for(let i=0;i<75;i++){",
 "      const last=game.p.clone();tick(1);const d=game.p.distanceTo(last);fastest=Math.max(fastest,d);",
 "      if(game.action!==actions.at(-1))actions.push(game.action);",
 "      if(i<35)points.push(game.p.toArray().map(round));",
 "    }",
 "    const moved=horizontal(before,game.p);",
 "    mark('legal-dash',{input:'KeyQ',from:a,actions,distanceM:round(moved),peakStepM:round(fastest),",
 "      positions:sha(JSON.stringify(points)),queue:game.queue.length,hits:report.contacts,oldKeys:keysOK()});",
 "    assert(actions.includes('lunge')&&moved>.5&&phys.grounded&&!game.queue.length&&!rail.busy());",
 "  }else if(lane==='fault'){",
 "    assert(!p0().fallback&&p0().active<7784);",
 "    const capsule=phys.capsule,radius=capsule.radius(),before=p0();",
 "    try{capsule.setRadius(radius+.003);const at=p0();",
 "      assert.equal(at.active,7784);assert.equal(at.fallback,'query56-player-edit');",
 "      mark('unsupported-edit',{testOnly:true,before:before.active,active:at.active,changed:capsule.radius()!==radius});",
 "    }finally{capsule.setRadius(radius)}",
 "    assert.equal(capsule.radius(),radius);tick(3);assert.equal(p0().active,7784);",
 "    mark('fallback-retained',{restoredShape:true});",
 "  }else if(lane==='survey'){"
].join('\n'));
change("  report.path={walkM:round(walkM)",[
 "  report.guards={proof:canvas.__p0Query56(),dock:canvas.__p0Dock55(),local:canvas.__p0LocalRead(),guard:canvas.__p0Guard53()};",
 "  assert.equal(report.guards.guard.owned,7784);",
 "  if(lane==='mine')assert(!p0().fallback&&report.guards.dock.epoch===2&&!report.guards.dock.open);",
 "  if(lane==='ride'){",
 "    assert.equal(firstFallback?.why,'dock55-owner');",
 "    assert.equal(report.guards.dock.epoch,0);assert.equal(snapshots.called.mineEpoch,0);",
 "    assert(firstFallback.tick>=snapshots.called.tick&&firstFallback.tick<=snapshots.opened.tick);",
 "  }",
 "  report.path={walkM:round(walkM)"
].join('\n'));
// The public radius setter is guarded before Rapier's raw shape guard.
// Exercise the public and cached-prototype paths separately, before the next solve.
if(lane==='fault'){
  change("assert.equal(at.fallback,'query56-player-edit');","assert.equal(at.fallback,'shape-change:setRadius');");
}
if(lane==='raw'){
  runner=runner.replaceAll("'dash','fault'","'dash','raw'").replaceAll('"dash","fault"','"dash","raw"');
  change("}else if(lane==='fault'){","}else if(lane==='raw'){");
  change("try{capsule.setRadius(radius+.003);","try{Object.getPrototypeOf(capsule).setRadius.call(capsule,radius+.003);");
}
if(lane==='fault'||lane==='raw'){
  change("mark('unsupported-edit',{testOnly:true,","assert(capsule.radius()!==radius);mark('unsupported-edit',{testOnly:true,");
}
const stage=out+'.driver';
assert(!existsSync(out));mkdirSync(stage,{mode:0o700});
for(const f of ['inputs.mjs','pinned.json'])copyFileSync(join(here,f),join(stage,f));
for(const [f,v] of [['native.mjs',runner],['drive.mjs',drive]])writeFileSync(join(stage,f),v,{flag:'wx'});
const result=spawnSync(process.execPath,[join(stage,'native.mjs'),lane,work,c03,rec,seed,out],{cwd:stage,env:baseEnv(),stdio:'inherit'});
assert.equal(result.status,0,'native lane '+lane);
const report=json(join(out,'receipt.json'));
assert.equal(report.source,pin.result.sha256);assert.equal(report.inputs.manifest,proof.manifest.sha256);
assert(report.bootstrap.guarded56&&report.bootstrap.forgeCount===7784&&report.path.worldSteps===report.ticks);
