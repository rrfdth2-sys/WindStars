// Adapt the pinned C03 single-world yard and interlock regression. Vite adds
// read-only test references at mount before the owner arms. All behavior
// remains in the real host. No mutation API or probe enters the Web bundle.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
const mode=process.argv[2],version=mode.split('-')[0], [c03,root,web,recovery,seed,work]=process.argv.slice(3).map(x=>resolve(x));
assert(work&&['53','54','clean','53-c03','54-c03'].includes(mode),
  'node native.mjs clean|53|54|53-c03|54-c03 C03_ROOT SOURCE CLEAN_WEB RECOVERY SEED NEW_WORKDIR');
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
  if(version==='54')flags.push('FORGE_54');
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
    "      fallback:s.fallback,guardReason:g.reason,checks:g.checks,epoch:g.epoch};",
    "    frames.push(r);console.error('P0',label,r.tick,r.actual,r.fallback);",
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
    "  report.state='PASS_NATIVE_YARD';"
  ].join('\n'));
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
else assert.equal(report.state,'PASS_NATIVE_YARD');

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
    const s=canvas.__p0SealedRead();assert(!s.fallback&&s.retirement===(version==='54'));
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
    if(version==='54')assert(rested<awake&&rested>=2,'no remote retirement');
    else assert.equal(rested,awake);
    snapshot(direction===1?'outbound-rest':'return-rest');
  }
  // A first trial at 480.35 m remained live in this R8 scene. Keep it
  // as a control and require proof of prior sleep for the actual cold read.
  const live=count();probe(480.35);
  data.liveRevisit={s:480.35,before:live,after:count()};
  const candidates=positions.slice(4);
  const s=version==='54'?candidates.find(t=>priorHits.get(t).every(c=>!c.isEnabled())):candidates[0];
  assert(Number.isFinite(s),'no tested pair actually went cold');
  const known=priorHits.get(s), enabled=()=>known.map(c=>c.isEnabled());
  const before=count(),was=enabled();probe(s);const after=count(),now=enabled();
  assert(known.every((c,i)=>c===priorHits.get(s)[i]&&c.isEnabled()));
  if(version==='54')assert(after>before&&was.every(v=>!v),'cold wheel pair was not reactivated');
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
