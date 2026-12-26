// Pinned C03 Node harness with actual R8/55 boot dependencies and original main.ts controls.
// Launch one private process per case. No patches are applied to main.ts by this test.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join,resolve,dirname} from 'node:path';
import {here,save,text,json,sha,pinned,sub,source,webInventory,recovery,baseEnv,runtime,seedSHA} from './inputs.mjs';
process.umask(0o077);
const lane=process.argv[2],[work,c03,rec,seed,out]=process.argv.slice(3).map(p=>resolve(p));
assert(['survey','ride','brake','spawn','mine'].includes(lane)&&out&&process.argv.length===8,
 'node native.mjs survey|ride|brake|spawn|mine WORK C03 RECOVERY C03_SYNTHETIC_SEED NEW_DIR');
const root=join(work,'coach');
const web=join(work,'web-coach'),proof=json(web+'.json');
const info=json(join(work,'source.json')),meta=info.modes.coach;
assert.equal(source(root).sha256,meta.sha256);assert.equal(proof.source,meta.sha256);
assert.deepEqual(webInventory(web).manifest,proof.manifest);recovery(rec);
assert.equal(sha(text(seed)),seedSHA);
const template=join(c03,'tests/c03-world-motion');
let code=pinned(join(template,'yard.mjs'),'48436f42aa5ddc78ac0a0c7528b9b9da9d1e726a');
let host=pinned(join(template,'host.ts'),'d2fb3e3d8ff2d493700f4fd387ae0efb9ffa16d9');
const replace=(a,b)=>{code=sub(code,a,b)};
const block=(a,b,withText)=>{
  const i=code.indexOf(a),j=code.indexOf(b,i+1);
  assert(i!==-1&&j>i,a);code=code.slice(0,i)+withText+code.slice(j);
};
const survey=lane==='survey'||lane==='spawn';
// Vite 6.4.6 SSR transport is local to this private test server. The production
// game, simulation clock, assertions and installed dependencies are untouched.
if(lane!=='survey'||info.panel){
  replace("  const mod = (n) => v.ssrLoadModule('/src/' + n + '.ts');",[
    "  const mod = n=>{",
    "    const opening=v.ssrLoadModule('/src/'+n+'.ts');",
    "    const transport=v._ssrCompatModuleRunner?.options?.transport;",
    "    assert(transport&&typeof transport.send==='function');",
    "    transport.timeout=600000;report.ssrTimeoutMs=transport.timeout;return opening;",
    "  };"
  ].join('\n'));
  replace("  const scene = new T.Scene(),", "  console.error('world modules ready');\n  const scene = new T.Scene(),");
  replace("  rail = await openM02WorldRail({","  console.error('opening original R8 rail');\n  rail = await openM02WorldRail({");
}
const memory=survey?null:json(join(work,'survey','approach.json'));
if(memory){
  const report=json(join(work,'survey','receipt.json'));
  assert.equal(report.state,'PASS_SURVEY');assert.equal(report.source,meta.sha256);
  assert.equal(sha(JSON.stringify(memory)),report.fixture);
  assert.equal(memory.saveSchemaVersion,2);
  const expected=JSON.parse(text(seed));expected.position=memory.position;assert.deepEqual(memory,expected);
}
replace('72eaf861ab7037f0e7b4f7d47fc77b2d1f3f3343cebc7b6fa0c3bdb29be5e98d',proof.manifest.sha256);
replace('L1 R8 native, original rail owners and stationary yard; simulated DOM.', 'R8 P0-55 + M02-48, native three services, settlement and original controls; simulated DOM.');
replace('const report = {','const lane='+JSON.stringify(lane)+';\nconst report = {lane,source:'+JSON.stringify(meta.sha256)+',');
replace('  append() {}',[
  '  append(...nodes) {',
  '    for(const n of nodes){if(n?.dataset?.yard)this.children.set(\'[data-yard="\'+n.dataset.yard+\'"]\',n)}',
  '  }',
  '  remove(){if(elements.get(this.id)===this)elements.delete(this.id)}',
  '  querySelectorAll(){return []}',
].join('\n'));
replace('globalThis.self = globalThis;', 'globalThis.self = globalThis;\nglobalThis.matchMedia=()=>({matches:false});');
replace("  PRIVATE_FORGE_COLD_COHORT: '1',", '  ...'+JSON.stringify(runtime('coach'))+',');
replace('  const pin = {',String.raw`  if(address.origin===location.origin&&/^\/v01f\/(b|facades|g)\/[a-z0-9_-]+\.(json|glb|png)$/.test(address.pathname)){
    const item=inventory.find(file=>file.name===address.pathname.slice(1));assert(item);
    const bytes=read(join(web,item.name));assert.equal(sha(bytes),item.sha256);
    return new Response(bytes);
  }
  const pin = {`);
replace('  const seed = read(seedFile, \'utf8\').trim();',
 '  const fixture=JSON.parse(read(seedFile,"utf8"));const seed='+ (survey?'JSON.stringify(fixture)':'JSON.stringify(JSON.parse(here("input.json")))')+';');
replace('  for (const [k, val] of [','  if(lane!=="survey"&&lane!=="spawn")for (const [k, val] of [');
replace("    ['windstars.u01-g-ridge-link-copy-v2.' + SLOT, seed],",[
 "    ['windstars.u01-g-ridge-link-copy-v2.' + SLOT, seed],",
 "    ['windstars.m02-coach47.windstars.u01-g-m02-unified-copy-v2.'+SLOT,JSON.stringify(fixture)],",
 "    ['windstars.u01-g-jade-mirror-copy-v2.'+SLOT,JSON.stringify(fixture)],"
].join('\n'));
replace('  assert(initial && initial.yaw === 0);',survey?'  assert(!initial);':'  assert(initial&&old.length===8);');
replace('  const canvas = new Element();', '  const canvas = new Element();canvas.parentElement=new Element();');
replace('    dryRail: () => true,','    coachLook:()=>io.read().yaw,\n    dryRail: () => true,');
replace('    if (q) copy.book.data.position = world.locate(q, io.read().yaw);',[
 '    if (q) copy.book.data.position = world.locate(q, io.read().yaw);',
 '    else if(q===undefined&&!rail?.busy()&&!game.air&&!game.swim&&!game.fly&&!game.climb)',
 '      copy.book.data.position=world.locate(game.p,io.read().yaw);',
].join('\n'));
replace('  io = controls(game, rail);',[
 '  const fronts=await v.ssrLoadModule("/studio/forge/rustic-fronts.ts");',
 '  fronts.registerCottageYardKit(scene,collection);',
 '  const village=await v.ssrLoadModule("/studio/forge/settlement-trial.ts");',
 '  await village.mountSettlement(scene,phys,world,true,{lod,player:game.p});',
 '  assert(village.settlementOf(world));report.settlement=true;',
 '  io = controls(game, rail);',
].join('\n'));
host=sub(host,'    yaw = 0,','    yaw = initialYaw,');
replace('    activeWorld: world,','    initialYaw:initial?.yaw??0,\n    activeWorld: world,');
replace('  const button = (key) => panel.querySelector(\'[data-yard="\' + key + \'"]\');',[
 '  const button=(key)=>{',
 '    const q=elements.get("m02-unified-yard-controls");',
 '    return (q===panel?q:q.querySelector(".coach-actions")).querySelector(\'[data-yard="\'+key+\'"]\');',
 '  };',
].join('\n'));
replace("    assert(!b.disabled && typeof b.onclick === 'function', 'disabled ' + key);",
 "    assert(!b.disabled && !b.hidden && typeof b.onclick === 'function', 'disabled ' + key);");
block('  const start = world.restore(initial);',"  note('world-restored'",[
 '  if(initial){',
 '    const start=world.restore(initial);assert(start&&phys.canStand(start));',
 '    game.warp(start.x,start.y,start.z,-initial.yaw);',
 '  }else assert(Math.hypot(game.p.x,game.p.z-115)<.01);',
 '  copy.confirm(true,[],world.locate(game.p,io.read().yaw));',
 '  game.warp=()=>assert.fail("unexpected rescue or transfer warp");',
 '  (await mod("world/sealed-cells")).armSealedCells(phys,canvas);',
 '  assert(!canvas.dataset.m02ForgeCold);',
 '  const begin=canvas.__p0SealedRead();assert(begin.retirement&&begin.total===7784);',
 '  const g=canvas.__p0Guard53();assert(g.vehicles===5&&g.lifts===2);',
 '  report.bootstrap={empty:!initial,restored:!!initial,position:game.p.toArray(),expected:initial?.xyz,',
 '    owners:owners.owners,authority:owners.authority,vehicles:g.vehicles,lifts:g.lifts,active:begin.active,',
 '    buffers:begin.buffers,closedPort:shaft.closedPort,forgeM:forge.metres,publicRoute:forge.routable};',
 '  assert(new Set(owners.owners).size===3&&owners.authority==="native-services-only");',
 '  let observe=()=>{};',
 '  const w=phys.world,stepWorld=w.step;let worldSteps=0;',
 '  w.step=function(...args){worldSteps++;return stepWorld.apply(this,args)};',
].join('\n')+'\n');
replace('      report.ticks++;',[
 '      report.ticks++;assert.equal(worldSteps,report.ticks,"single host physics step");',
 '      observe();',
].join('\n'));
block('  tick(22);','} catch (e) {',text(join(here,'drive.mjs'))+'\n');
assert(!existsSync(out));mkdirSync(out,{mode:0o700});
// The short layout replay starts in a separate context at an actual reached point.
if(lane==='brake'||lane==='mine'){
  replace('    const mineStart=status().mine;',[
    '    const mineStart=status().mine;',
    '    const reached=world.locate(game.p,io.read().yaw);',
    '    assert(phys.canStand(game.p)&&horizontal(world.restore(reached),game.p)<.01);',
    '    report.privateFixture={...fixture,position:reached};',
    '    report.fixture=sha(JSON.stringify(report.privateFixture));',
    '    report.approachSource=sha(JSON.stringify(JSON.parse(here("input.json"))));'
  ].join('\n'));
}
if(lane==='brake'){
  // The real emergency path revokes the current movement lease before the
  // next probe. Distinguish that exact negative probe from a custody error.
  replace("assert(q.same&&q.receiver&&!q.donor&&q.shaft===null&&!q.travel.lastFault,'custody or receiver');",[
   "assert(q.same&&q.receiver&&!q.donor&&q.shaft===null,'custody or receiver');",
   "    if(q.hold){",
   "      assert.equal(q.hold,'user-stop');assert.equal(q.phase,'hold');",
   "      assert.equal(q.travel.lastFault,'unlocked');",
   "      assert.equal(q.v,0);assert.equal(q.s,prior.s);assert(!q.door&&!q.legs);",
   "    }else assert.equal(q.travel.lastFault,null);"
  ].join('\n'));
  replace("mark('emergency',{at:before.tick,speed:before.v,after:after.v,rest:halted.v,still:30,unchanged:keysOK()});",
    "mark('emergency',{at:before.tick,speed:before.v,after:after.v,atNext:after.tick,grantRefused:after.travel.lastFault,advanceM:after.s-before.s,held:after.hold,door:after.door,rest:halted.v,still:30,unchanged:keysOK()});");
}
if(lane==='mine'){
  replace('mark(\'original-mine-unmodified\',{vehicle:mineStart.id,occupied:true});',
     "mark('original-mine-unmodified',{vehicle:mineStart.id,berthOccupied:true,passengerDisabled:button('passenger').disabled,seatBusy:rail.busy(),dock:canvas.__p0Dock55()});");
  replace("mark('original-mine-closed',{vehicle:mineStart.id});",
     "mark('original-mine-closed',{vehicle:mineStart.id,passengerDisabled:button('passenger').disabled,dock:canvas.__p0Dock55()});");
}
if(memory)save(join(out,'input.json'),memory);
for(const [f,data] of [['host.ts',host],['yard.mjs',code]])writeFileSync(join(out,f),data,{mode:0o600,flag:'wx'});
const args=[join(out,'yard.mjs'),root,web,join(rec,'field-habitat-v1/districts.json'),join(rec,'flora.json'),seed];
const result=spawnSync(process.execPath,args,{cwd:out,env:baseEnv(),stdio:['ignore','pipe',2],encoding:'utf8',maxBuffer:4*1024*1024});
const row=result.stdout?.split('\n').find(s=>s.startsWith('C03_REPORT '));
assert(row,'Native runner failed before report '+(result.signal??result.status));
const report=JSON.parse(row.slice(11));
if(report.privateFixture){save(join(out,'approach.json'),report.privateFixture);delete report.privateFixture}
save(join(out,'receipt.json'),report);
console.log(lane,report.state,report.ticks,report.error??'');
assert.equal(result.status,0,report.error);assert.equal(report.state,'PASS_'+lane.toUpperCase());
