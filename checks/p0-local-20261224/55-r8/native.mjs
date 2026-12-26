// Adapt the pinned C03 single-world yard and interlock regression. Vite adds
// read-only test references at mount before the owner arms. All behavior
// remains in the real host. No mutation API or probe enters the Web bundle.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
const mode=process.argv[2],version=mode.split('-')[0], [c03,root,web,recovery,seed,work]=process.argv.slice(3).map(x=>resolve(x));
assert(work&&['clean-slope','55-slope','clean-c03','53','54','55','53-c03','54-c03','55-c03','55-round-c03'].includes(mode),
  'node native.mjs clean-slope|55-slope|clean-c03|53|54|55|53-c03|54-c03|55-c03|55-round-c03 C03_ROOT SOURCE CLEAN_WEB RECOVERY SEED NEW_WORKDIR');
const read=(name,pin)=>{
  const src=readFileSync(join(c03,'tests/c03-world-motion',name),'utf8').replace(/\r\n/g,'\n');
  assert.equal(createHash('sha1').update('blob '+Buffer.byteLength(src)+'\0').update(src).digest('hex'),pin,name);
  return src;
};
let runner=read('yard.mjs','48436f42aa5ddc78ac0a0c7528b9b9da9d1e726a');
const host=read('host.ts','d2fb3e3d8ff2d493700f4fd387ae0efb9ffa16d9');
const sub=(a,b)=>{
  assert.equal(runner.split(a).length,2,a);
  runner=runner.replace(a,()=>b);
};
if(version!=='clean'){
  const flags=['SEALED_CELLS','FINE_SEALED','SOLVER_REGIONS','LOCAL_INDEX','LOCAL_RAYS',
    'DOCK_SWEEP','DOCK_LEAVES','FORGE_51','FORGE_52'];
  if(version!=='53')flags.push('FORGE_54');
  if(version==='55')flags.push('FORGE_55');
  sub("PRIVATE_FORGE_COLD_COHORT: '1',",flags.map(k=>"PRIVATE_P0_"+k+": '1',").join('\n  '));
  sub("      name: 'pinned-r8-world',",[
    "      name: 'pinned-r8-world',",
    "      transform(code,id){",
    "        if(!id.endsWith('/cartography/m02-forge-p054.local.ts'))return null;",
    "        const token='canvas.dataset.m02RecoveredForge=';",
    "        assert.equal(code.split(token).length,2);",
    "        return code.replace(token,'Object.defineProperty(canvas,\"__testForge\",{value:{line:s.line,steel:s.steel,solids:s.owned.map(h=>phys.world.getCollider(h)),pins:s.buffers.map(h=>phys.world.getCollider(h))}});'+token);",
    "      },"
  ].join('\n'));
  sub('const note = (s, details = {}) => {',
    'const version='+JSON.stringify(version)+';let snapshot=()=>{};\n'+exercise.toString()+
    '\nconst note = (s, details = {}) => {\n  snapshot(s);');
  // World.restore/Physics.canStand changes the avatar's streamed terrain.
  // Check identity of every non-streamed collider across this handover.
  sub("  const start = world.restore(initial);",[
    "  function catalog(){",
    "    const chunks=new Set([...phys.chunks.values()].flat()), other=new Set();",
    "    phys.world.forEachCollider(c=>{if(!chunks.has(c))other.add(c)});",
    "    const total=phys.world.colliders.len();assert.equal(total,chunks.size+other.size);",
    "    return {total,chunks,other};",
    "  }",
    "  const mounted=catalog();assert.equal(mounted.total,66100-52211+7784);",
    "  const start = world.restore(initial);"
  ].join('\n'));
  sub("  (await mod('cartography/m02-forge-cold-cohort.local')).armColdForge(phys, canvas);",[
    "  const loaded=catalog();",
    "  assert.equal(loaded.other.size,mounted.other.size);",
    "  assert([...mounted.other].every(c=>c.isValid()&&loaded.other.has(c)));",
    "  report.streaming={mounted:mounted.total,loaded:loaded.total,oldChunks:mounted.chunks.size,",
    "    newChunks:loaded.chunks.size,unchangedOther:loaded.other.size};",
    "  (await mod('world/sealed-cells')).armSealedCells(phys, canvas);",
    "  assert(!canvas.dataset.m02ForgeCold);",
    "  const refs=canvas.__testForge.solids;",
    "  const frames=report.ownership=[];",
    "  snapshot=label=>{",
    "    const s=canvas.__p0SealedRead(), g=canvas.__p0Guard53(), l=canvas.__p0LocalRead();",
    "    const actual=refs.filter(c=>c.isEnabled()).length;",
    "    assert.equal(actual,s.active);assert(s.buffers.length===2&&s.buffers.every(Boolean));",
    "    assert(g.vehicles===5&&g.lifts===2&&g.bodies===1+g.dynamics+g.kinematic);",
    "    const r={label,tick:report.ticks,steps:s.steps,actual,retired:s.retiredHandles,woken:s.wokenHandles,",
    "      queries:s.queries,controllers:s.controllers,fullIndexes:s.fullIndexes,deferred:l.deferred,",
    "      fallback:s.fallback,guardReason:g.reason,checks:g.checks,epoch:g.epoch,reusedWakeIndexes:s.reusedWakeIndexes,dock:canvas.__p0Dock55?.()};",
    "    frames.push(r);console.error('P0',label,r.tick,r.actual,r.fullIndexes,r.fallback,r.dock?.epoch);",
    "    if(s.fallback)assert.equal(actual,7784);",
    "  };",
    "  report.roster=canvas.__p0Guard53();"
  ].join('\n'));
  sub('      report.ticks++;',[
    '      report.ticks++;',
    "      if(!report.firstFallback&&canvas.__p0SealedRead().fallback){",
    "        snapshot('first-fallback');report.firstFallback=report.ownership.at(-1);",
    "      }"
  ].join('\n'));
  sub('  const fixedPassenger = status().passenger,',[
    "  snapshot('yard-ready');",
    "  const R=(await v.ssrLoadModule(es)).default;assert.equal(R.World,phys.world.constructor);",
    "  const {railFrame}=await mod('cartography/rail-volume');",
    "  await exercise({R,railFrame,canvas,phys,tick,report,status,snapshot,version});",
    '  const fixedPassenger = status().passenger,'
  ].join('\n'));
  sub("  click('deploy');","  assert(!report.firstFallback,'fallback during transit');\n  click('deploy');");
  sub("  report.state = 'PASS_NATIVE_YARD';",[
    "  assert(!report.firstFallback||report.firstFallback.actual===7784);",
    "  if(version==='55'){",
    "    const d=canvas.__p0Dock55();assert(!report.firstFallback&&d.epoch===2&&d.opens===1&&d.closes===1);",
    "    assert(!d.open&&!d.fixed&&d.parts===0&&d.count===1&&d.refusals===1);",
    "    assert(report.ownership.every(x=>x.actual<7784&&!x.fallback&&!x.guardReason));",
    "  }",
    "  report.state='PASS_NATIVE_YARD';"
  ].join('\n'));
}
if(mode==='55-round-c03'){
  sub("  const originS = status().s;","  const home=status().mine.berth;\n  const originS = status().s;");
  sub("  report.state='PASS_NATIVE_YARD';",secondTrip.toString()+
    "\n  secondTrip({w:phys.world,canvas,tick,click,status,button,cart,home,fixedPassenger,report,snapshot,old,localStorage});timing.take('round');\n  report.state='PASS_NATIVE_YARD';");
}
sub("const note = (s, details = {}) => {","let timing;\nconst note = (s, details = {}) => {");
sub("  note('mounted', {",meter.toString()+"\n  timing=meter(phys.world,report);\n  note('mounted', {");
sub("  console.error('milestone', s);","  timing.take(s);\n  console.error('milestone', s);");
sub("  tick(22);","  tick(22);\n  timing.take('ready');");
sub("      io.simulate(step);","      timing.begin();\n      io.simulate(step);");
sub("      report.ticks++;","      timing.end();\n      report.ticks++;");
if(version!=='clean')sub("  const fixedPassenger = status().passenger,", "  timing.take('remote');\n  const fixedPassenger = status().passenger,");
if(mode.endsWith('-slope')){
  const {climb}=await import('./slope.mjs');
  // Only the exact synthetic seed above is accepted. Derive a fresh
  // in-memory fixture before opening the save adapter. Leave its position
  // checks and the real restore / confirm path intact.
  sub("  const seed = read(seedFile, 'utf8').trim();",[
    "  const fixture=JSON.parse(read(seedFile,'utf8'));",
    "  const {layout,networkId}=await mod('cartography/layout');",
    "  const approach=new V(-106,-25.9879,-156.14079);",
    "  const descent=layout.features.find(f=>f.kind==='tunnel'&&f.id==='dry-descent');",
    "  const originXYZ=new V(...descent.points[0].slice(0,3));",
    "  fixture.position={region:networkId(descent.id),layer:depthRegion(approach),",
    "    xyz:approach.clone().sub(originXYZ).toArray(),yaw:0};",
    "  const seed=JSON.stringify(fixture);report.templateSeed=expected.seed;",
    "  report.inputs={...expected,seed:sha(seed)};"
  ].join('\n'));
  sub('  const start = world.restore(initial);',[
    '  const base=approach;',
    '  const start=world.restore(initial);',
    '  assert.equal(world.locate(base,0).region,initial.region);',
    '  assert(start&&start.distanceTo(base)<.08,"slope origin rejected");'
  ].join('\n'));
  sub('  if (field) {',climb.toString()+'\n  if(true){\n'+
    '    climb({game,phys,canvas,world,rail,tick,io,old,localStorage,copyPrefix,report,note,sha,mode:'+JSON.stringify(version)+'});\n'+
    "    report.state='PASS_R8_SLOPE';\n  } else if (field) {");
}
mkdirSync(work,{mode:0o700});
const control=mode.endsWith('-c03');
if(control){
  // A separate, already reviewed input fix. Patch only the temporary
  // source from which C03 extracts controls, never the tested R8 tree.
  const patch=read('../../checks/cloud-c03-world-motion-20261224/input-ownership.patch','7bee0a53616a2d83f978a025304ed5a3ad279fa5');
  mkdirSync(join(work,'src'),{mode:0o700});
  writeFileSync(join(work,'src/main.ts'),readFileSync(join(root,'src/main.ts')),{flag:'wx',mode:0o600});
  const env={...process.env,GIT_CEILING_DIRECTORIES:work};
  for(const k of ['GIT_DIR','GIT_WORK_TREE','GIT_INDEX_FILE'])delete env[k];
  for(const args of [['--check'],[],['--check','--reverse']]){
    const p=spawnSync('git',['-c','core.autocrlf=false','apply','--whitespace=error-all',...args,'-'],
      {cwd:work,input:patch,encoding:'utf8',env});
    assert.equal(p.status,0,p.stderr);
  }
  sub("const main = read(join(root, 'src/main.ts'), 'utf8');",
      "const main = read(new URL('src/main.ts',import.meta.url),'utf8');");
  sub("  click('retract');\n  tick(3);",leaveDeck.toString()+
    "\n  leaveDeck({phys,status,along,click,tick,report,round,walk,inward,stop,until,button});");
}
for(const [k,s] of [['yard.mjs',runner],['host.ts',host]])writeFileSync(join(work,k),s,{flag:'wx',mode:0o600});
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^(?:VITE_)?WS_/.test(k)));
const run=spawnSync(process.execPath,[join(work,'yard.mjs'),root,web,join(recovery,'field-habitat-v1/districts.json'),
  join(recovery,'flora.json'),seed],{env,stdio:['ignore','pipe','inherit'],encoding:'utf8'});
const line=run.stdout?.split('\n').find(s=>s.startsWith('C03_REPORT '));
assert(line,'native runner failed '+String(run.signal));
const report=JSON.parse(line.slice('C03_REPORT '.length));
console.log(JSON.stringify({version,...(control&&{control:'C03 input-ownership, observed retraction and stick clearance'}),...report},null,2));
if(run.status!==0)process.exitCode=run.status??1;
else assert.equal(report.state,mode.endsWith('-slope')?'PASS_R8_SLOPE':'PASS_NATIVE_YARD');

// Injected only into the isolated C03 native harness, never into Web code.
async function exercise({R,railFrame,canvas,phys,tick,report,status,snapshot,version}){
  const bundle=canvas.__testForge, w=phys.world;
  assert.equal(bundle.solids.length,7784);
  assert.equal(new Set(bundle.solids).size,7784);
  const lane=bundle.line.routes.main, down={x:0,y:-1,z:0};
  const data=report.traversal={metres:lane.lengthM,rayPairs:0,pinHits:0,maxError:0,
    minNormalY:1,checks:0,legs:[],scope:'Remote wheel and pin probes. Avatar stays on deck.'};
  const refs=bundle.solids, priorHits=new Map();
  const count=()=>{
    const value=refs.filter(c=>c.isEnabled()).length;
    assert.equal(value,canvas.__p0SealedRead().active,'actual collider count');
    assert(phys.grounded&&status().grounded&&!status().routeGrant);data.checks++;
    assert(bundle.pins.every(c=>c.isValid()&&c.isEnabled()&&!c.isSensor()));
    const s=canvas.__p0SealedRead();assert(!s.fallback&&s.retirement===(version!=='53'));
    return value;
  };
  function probe(s){
    const f=railFrame(lane.at(s)), contacts=[];
    for(const sign of [-1,1]){
      const o=f.p.clone().addScaledVector(f.right,.53*sign);o.y+=.38;
      const hit=w.castRayAndGetNormal(new R.Ray(o,down),.29,true,undefined,undefined,undefined,undefined,
        c=>bundle.steel.has(c.handle)&&c.isEnabled());
      assert(hit?.collider.isEnabled()&&bundle.steel.has(hit.collider.handle),'missing wheel support near '+s);
      contacts.push(hit.collider);
      data.minNormalY=Math.min(data.minNormalY,hit.normal.y);
      data.maxError=Math.max(data.maxError,Math.abs(hit.timeOfImpact-.174));
      assert(data.minNormalY>.92&&data.maxError<.024,'unexpected support');
    }
    priorHits.set(s,contacts);data.rayPairs++;
  }
  const pin=idx=>{
    const c=bundle.pins[idx],p=c.translation();
    const hit=w.castRay(new R.Ray({x:p.x,y:p.y+5,z:p.z},down),10,true,undefined,undefined,undefined,undefined,
      other=>other===c&&other.isEnabled());
    assert.equal(hit?.collider,c);data.pinHits++;
  };
  data.start=count();
  const positions=[];
  for(let s=1.35;s<lane.lengthM-1;s+=6)positions.push(s);
  for(const direction of [1,-1]){
    const path=direction===1?positions:positions.slice().reverse();
    pin(direction===1?0:1);
    for(let i=0;i<path.length;i++){
      probe(path[i]);
      if(i%24===0){count();tick(1)}
    }
    pin(direction===1?1:0);
    const awake=count();
    tick(72,6);const protectedWindow=count();
    assert(protectedWindow>=awake,'released before grace');
    tick(64,6);const rested=count();
    data.legs.push({direction,awake,protectedWindow,rested});
    if(version!=='53')assert(rested<awake&&rested>=2,'no remote retirement');
    else assert.equal(rested,awake);
    snapshot(direction===1?'outbound-rest':'return-rest');
  }
  // A first trial at 480.35 m remained live in this R8 scene. Keep it
  // as a control and require proof of prior sleep for the actual cold read.
  const live=count();probe(480.35);
  data.liveRevisit={s:480.35,before:live,after:count()};
  const candidates=positions.slice(4);
  const s=version!=='53'?candidates.find(t=>priorHits.get(t).every(c=>!c.isEnabled())):candidates[0];
  assert(Number.isFinite(s),'no tested pair actually went cold');
  const known=priorHits.get(s), enabled=()=>known.map(c=>c.isEnabled());
  const before=count(),was=enabled();probe(s);const after=count(),now=enabled();
  assert(known.every((c,i)=>c===priorHits.get(s)[i]&&c.isEnabled()));
  if(version!=='53')assert(after>before&&was.every(v=>!v),'cold wheel pair was not reactivated');
  tick(124,6);
  data.revisit={s,before,after,rested:count(),was,now,rest:enabled()};
  assert.equal(data.revisit.rested,before);
  assert.deepEqual(enabled(),was);
  assert(refs.every(c=>c.isValid()&&!c.parent()&&!c.isSensor()));
  assert.equal(w.colliders.len(),report.streaming.loaded);
  assert.equal(w.colliders.len()-[...phys.chunks.values()].flat().length,report.streaming.unchangedOther);
  snapshot('revisit-rest');
}

// Preserve the original first retraction attempt and observe its real shape
// tests. If physically blocked, only move with the ordinary stick and retry.
// Never edit contacts, coordinates, occupancy, interlock or command state.
function leaveDeck({phys,status,along,click,tick,report,round,walk,inward,stop,until,button}){
  const w=phys.world,actor=phys.capsule;
  const attempt=()=>{
    const before=status(), prior=w.intersectionWithShape, seen=[];
    const row={tick:report.ticks,edgeOffset:round(along()),hits:seen};
    assert(before.grounded&&phys.grounded&&before.dock.open&&before.dock.physicalPlate);
    w.intersectionWithShape=function(...args){
      const h=prior.apply(this,args);
      seen.push(h==null?'clear':h===actor?'avatar':'other');
      return h;
    };
    try{click('retract')}finally{w.intersectionWithShape=prior}
    tick(3);
    const after=status();
    row.closed=!after.dock.open;row.refused=after.dock.blockedRetraction-before.dock.blockedRetraction;
    row.solid=after.dock.physicalPlate;row.parkDisabled=button('park').disabled;
    assert(after.grounded&&phys.grounded&&!after.routeGrant&&!after.mine.moving);
    if(row.closed)assert(!row.solid&&!row.refused&&seen.length===2&&seen.every(s=>s==='clear'));
    else assert(row.solid&&row.parkDisabled&&row.refused===1&&seen.at(-1)==='avatar');
    return row;
  };
  report.retraction=[attempt()];
  if(!report.retraction[0].closed){
    walk(inward.clone().negate(),.41);
    until('step clear of physical plate',a=>a.grounded&&along()<-.90,150);
    stop();tick(21);
    report.retraction.push(attempt());
  }
  assert(report.retraction.at(-1).closed);
}

// Prove stable identity and actual motion after closing, including a second
// call from storage. Use original UI commands only; never drive by pose.
function secondTrip({w,canvas,tick,click,status,button,cart,home,fixedPassenger,report,snapshot,old,localStorage}){
  const stay=status().mine.berth,body=status().dock.serial,roster=canvas.__testForge.solids;
  assert.notEqual(stay,home);
  const verify=(label,epoch,opened)=>{
    const a=status(),q=canvas.__p0SealedRead(),d=canvas.__p0Dock55();
    assert(!q.fallback&&q.active<7784&&q.buffers.every(Boolean));
    assert.equal(q.active,roster.filter(c=>c.isEnabled()).length);
    assert(!a.routeGrant&&!a.mine.moving&&a.v===0&&a.grounded&&!a.occupiedAvatar);
    assert(a.dock.open===opened&&a.dock.bodyFixed===opened&&a.dock.physicalPlate===opened);
    assert.equal(a.dock.serial,body);assert.equal(a.mine.id,cart);assert.deepEqual(a.passenger,fixedPassenger);
    assert.equal(d.epoch,epoch);assert.equal(d.rebinds,epoch);assert.equal(d.open,opened);assert.equal(d.refusals,1);
    assert.equal(w.colliders.len(),report.streaming.loaded+(opened?9:0));
    assert.equal(a.dock.blockedRetraction,1);
    for(const [k,v] of old)assert.equal(localStorage.getItem(k),v);
    snapshot(label);
  };
  const travel=(command,berth)=>{
    assert(!button(command).disabled);
    const start=report.ticks;
    let before=status().mine.xyz,metres=0,movingSteps=0,maxStep=0,peak=0;
    click(command);
    for(let i=0;i<1900;i++){
      tick(1,6);
      const a=status(),pos=a.mine.xyz,dist=Math.hypot(...pos.map((v,j)=>v-before[j]));
      assert(a.mine.id===cart&&a.dock.serial===body&&!a.dock.open&&!a.dock.bodyFixed&&!a.routeGrant&&a.grounded);
      assert(!canvas.__p0SealedRead().fallback&&a.receiver.closed&&a.receiver.bufferSolid);
      assert.deepEqual(a.passenger,fixedPassenger);assert(dist<.07);
      if(dist>1e-6)movingSteps++;
      metres+=dist;maxStep=Math.max(maxStep,dist);peak=Math.max(peak,Math.abs(a.v));before=pos;
      if(a.mine.berth===berth&&!a.mine.moving&&a.v===0&&
        (command==='call'?!button('deploy').disabled:a.status==='yard-complete'))break;
    }
    const finish=status();
    assert.equal(finish.mine.berth,berth);
    assert(!finish.mine.moving&&finish.v===0&&movingSteps>100&&peak>0&&metres>16);
    return {command,steps:report.ticks-start,movingSteps,metres:+metres.toFixed(6),maxStep:+maxStep.toFixed(6),
      peak:+peak.toFixed(6),atRest:true,unchangedOtherTrain:true};
  };
  verify('after-first-close',2,false);
  report.secondTrip=[travel('park',home)];verify('stored',2,false);
  report.secondTrip.push(travel('call',stay));verify('recalled',2,false);
  for(let j=0;j<2;j++){
    click('deploy');tick(115,6);verify('held-'+(j+2),3+2*j,true);
    assert(button('park').disabled&&status().dock.bench.benchSupported);
    click('retract');tick(115,6);verify('restored-'+(j+2),4+2*j,false);
    assert(!button('park').disabled);
  }
}

// Install before the candidate's adapters. Each sample is one original fixed
// tick through world/school, excluding pose assertions. RSS is for the whole
// Node host (including Vite, Three, WASM and GC), never an allocation claim.
function meter(w,report){
  const samples=[],events=report.measurements=[];
  let current;
  for(const [obj,key,field] of [[w.physicsPipeline,'step','solver'],[w.queryPipeline,'update','refresh']]){
    const prior=obj[key];
    obj[key]=function(...args){
      if(!current)return prior.apply(this,args);
      const start=performance.now();
      try{return prior.apply(this,args)}
      finally{current[field]+=performance.now()-start;current[field+'Calls']++}
    };
  }
  return {
    begin(){current={start:performance.now(),solver:0,solverCalls:0,refresh:0,refreshCalls:0}},
    end(){current.sim=performance.now()-current.start;samples.push(current);current=undefined},
    take(label){
      const {rss,heapUsed,external,arrayBuffers}=process.memoryUsage();
      const count=samples.length;
      const q=key=>{
        const sorted=samples.map(s=>s[key]).sort((a,b)=>a-b);
        return [.5,.95].map(f=>+sorted[Math.ceil(count*f)-1].toFixed(4));
      };
      const sum=key=>samples.reduce((n,s)=>n+s[key],0);
      assert.equal(sum('solverCalls'),count);
      events.push({label,tick:report.ticks,count,rss,heapUsed,external,arrayBuffers,
        ...(count&&{sim:q('sim'),solver:q('solver'),refresh:q('refresh'),rebuilds:sum('refreshCalls')})});
      samples.length=0;
    }
  };
}
