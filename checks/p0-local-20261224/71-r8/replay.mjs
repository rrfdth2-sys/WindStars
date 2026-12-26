// Replay the pinned 65 drivers. Assemble the complete production simulate(dt)
// and both collection loops from main.ts. Only the benchmark harness is edited.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
process.umask(0o077);
const [arm,lane,...args]=process.argv.slice(2);
assert(['A','B'].includes(arm)&&['grass','lower','fault','guard','jump','cross','brake','ride','shape'].includes(lane)&&args.length===6,
 'node replay.mjs A|B grass|lower|fault|guard|jump|cross|brake|ride|shape CHECKS57 NATIVE65 WORK REC SEED NEW_DIR');
const [c57,n65,work,rec,seed,out]=args.map(p=>resolve(p)),root=join(work,'coach'),web=join(work,'web-coach');
const H=x=>createHash('sha256').update(x).digest('hex');
function pin(f,h){const b=read(f);assert.equal(H(b),h,f);return b.toString()}
const inputs=join(c57,'inputs.mjs');
pin(inputs,'a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262');
const {source,webInventory,save,baseEnv,sub}=await import(pathToFileURL(inputs));
const hostHash='ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef';
const S='e7e760101cc69290c3f646a91bc1e2a87b6508b70a48a72b2c2396f2835f9e3d';
const W='d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406';
const tree=source(root),bundle=webInventory(web);
assert.equal(tree.sha256,arm==='A'?S:'47df79c25f425658053f3ead3c4a69aac9dbc2b1fa4a3073314c726875bf5f85');
assert.equal(bundle.manifest.sha256,arm==='A'?W:'d221ee78ed3483e9cba980346d959f4461156b84961cd6ee19b84c8335daceec');
const restored=['lower','brake','ride'].includes(lane),ref=join(n65,lane==='ride'?'65-ride':restored?'65-brake':'65-dash');
const host=pin(join(ref,'host.ts'),hostHash);
let code=pin(join(ref,'yard.mjs'),lane==='ride'?'1756e4474fba154234c51101ef43a777713e30b8c69c1950baa12bbf36e5bd27':restored?'4e2399dc7079b190efd794683452dfe415c180135c26979616c81a4886670391':
 'f1e44c58d69e83f19916cf6c062d9d88adb2e3949c27b4410591bb1217f49573');
const edit=(from,to)=>code=sub(code,from,to);
const section=(start,end)=>{const i=code.indexOf(start),j=code.indexOf(end,i+1);assert(i>=0&&j>i,start);return code.slice(i,j)};
mkdirSync(out);
const put=(k,v)=>write(join(out,k),v,{flag:'wx'});
if(restored)put('input.json',pin(join(ref,'input.json'),'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6'));
edit(S,tree.sha256);edit(W,bundle.manifest.sha256);
edit("  (await mod('art')).monuments(scene);","  const landmarks=(await mod('art')).monuments(scene);");
edit('  const { controls, checkPose } = connect({',`  const { controls, checkPose } = connect({
    scene,landmarks,school,zone,quality:2,book:copy.book,gateId:'windstars.base.moon.open',
    toast:noop,chime:noop,persist66:()=>save(),...pick66(await mod('art'),['group','mesh','gold','glow']),
    ...pick66(await mod('land'),['trail','PI','ground','sites']),
    ...pick66(await mod('core/save'),['record','legacyView']),
    pilgrimage:(await mod('exploration/pilgrimage')).pilgrimage,`);
edit('function connect(deps) {',`function pick66(obj,keys){return Object.fromEntries(keys.map(k=>[k,obj[k]]))}
function connect(deps) {`);
edit("segment(main, 'const commands: Record<string, string>', '    world.tick(p);') + '\\n}'",`
        'const route=pilgrimage(world,book.data,p); const {open,found}=legacyView(book.data);'+
        'let saveAge=0; const save=()=>{persist66(); saveAge=0};\\n'+
        segment(main,'  const points: (number[] | null)[]','  const ambientDrift')+
        segment(main,'const commands: Record<string, string>','  const shaftLayer=')`);
edit("  const { code } = transform(body, {",`  const complete=body.replace('const world = { inside: () => false }','const world = activeWorld');
  assert(complete.includes('world.tick(p);')&&complete.includes('school.tick(dt,p,quality);')&&complete.includes('stars.forEach'));
  report.fixed=sha(segment(main,'  function simulate(dt: number) {','  const shaftLayer='));
  const { code } = transform(complete, {`);
// Do not time every individual query in ABBA. Read the existing sealed counter
// at both boundaries. Reset pose and draw traffic before the next sample.
edit(section("     for(const k of ['castRay'","     time(phys.controller"),'');
edit('   end(sim){',`   begin(){m=reset();m.prior=canvas.__p0SealedRead().queries;},
   end(sim,cpu){
     m.cpu=cpu;m.reads=canvas.__p0SealedRead().queries-m.prior;delete m.prior;`);
edit(section('      const t62=performance.now();io.simulate(step);','report.ticks++;'),`      meter.begin();
      const cpu0=process.threadCpuUsage(),t0=performance.now();io.simulate(step);
      const wall=performance.now()-t0,cpu=process.threadCpuUsage(cpu0);
      meter.end(wall,(cpu.user+cpu.system)/1000);`);
edit('      observe();',`      observe();
      const row=report.samples.at(-1),state=status();
      row.layer=world.layer(game.p);row.yard=state?.status??'coach';
      row.pose=sha(JSON.stringify([game.p.toArray(),game.prev.toArray(),game.v.toArray(),game.yaw,
        game.anim,game.action,game.air,game.climb,game.fly,game.swim,game.health,phys.grounded,
        state,canvas.dataset.m02Coach,canvas.dataset.m02TideShaft,canvas.dataset.m02Unified])).slice(0,24);`);
if(lane==='lower'){
 edit('initialYaw:initial?.yaw??0,','initialYaw:0,');
 edit('    const start=world.restore(initial);assert(start&&phys.canStand(start));',`    const at=new V(-106,-25.9879,-156.14079);Object.assign(initial,world.locate(at,0));
    const start=world.restore(initial);assert(start&&start.distanceTo(at)<.08&&phys.canStand(start));`);
 edit(section('  tick(24,4);','  report.dock62='),`  tick(30,6);assert(phys.grounded&&!game.air&&world.layer(game.p)==='L-2');
  const from=game.p.clone();tick(60,6);assert(horizontal(from,game.p)<.05);
  io.stick(0,-1);tick(90,6);released();tick(12,6);
  assert(phys.grounded&&!game.swim&&game.p.z>from.z+3&&game.p.y>from.y+1&&keysOK()===8);
  report.motion={walk:round(horizontal(from,game.p)),rise:round(game.p.y-from.y),
    legacy:keysOK(),restorable:world.restore(world.locate(game.p,0)).distanceTo(game.p)<.10};
  assert(report.motion.restorable);
`);
}else if(lane==='grass'){
 edit(section('  tick(24,4);','  report.dock62='),`  tick(30,6);mark('restored',verifyInitial());const spawn=game.p.clone();
  tick(78,6);assert(phys.grounded&&horizontal(spawn,game.p)<.05&&p0().active===106);
  tapKey('KeyQ');assert.equal(game.queue[0]?.code,'drive');tick(48,6);
  const dash=horizontal(spawn,game.p);assert(dash>2&&report.samples.some(x=>x.action==='lunge'));
  tick(66,6);assert(phys.grounded&&!game.air&&!game.fly);
  const from=game.p.clone();key('KeyW',true);tick(30,6);key('KeyW',false);
  const walked=horizontal(game.p,from);assert(walked>.4&&phys.grounded);
  tick(12,6);tapKey('KeyR');tick(6,6);assert(game.fly);
  const start=game.p.clone();key('Space',true);key('KeyW',true);tick(30,6);
  key('KeyW',false);key('Space',false);
  assert(game.fly&&!phys.grounded&&game.p.y-start.y>.6&&horizontal(game.p,start)>.6);
  report.motion={dash:round(dash),walk:round(walked),flight:round(horizontal(game.p,start)),
    rise:round(game.p.y-start.y),legacy:keysOK()};
`);
}else if(lane==='fault'){
 edit('const lane="dash";','const lane="fault";');
 // This is the public Collider setter. The outer sealed-cells guard fires
 // before the lower-level raw query-owner watcher. Keep its original reason.
 edit("assert.equal(at.fallback,'query56-player-edit');",
   "assert.equal(at.fallback,'shape-change:setRadius');assert.notEqual(capsule.radius(),radius);");
}
if(lane==='guard'||lane==='fault'){
 // Extra counters only in the separate diagnostic runs. No instrumented
 // transform is installed in measurement, motion or emergency-stop runs.
 edit("      name: 'pinned-r8-world',",`      name: 'pinned-r8-world',
      transform(code,id){
        const swap=(a,b)=>{assert.equal(code.split(a).length,2,a);code=code.replace(a,()=>b)};
        if(id.endsWith('/cartography/m02-transfer-desk.ts')){
          swap('   const points={west:hardware("west"),east:hardware("east")};',
            '   const meter66=globalThis.__meter66,t0=performance.now();const points={west:hardware("west"),east:hardware("east")};const t1=performance.now();');
          const start=code.includes('if(!closed)for')?'   if(!closed)for(const k of positions){':'   for(const k of positions){\\n     if(obstacle[k.zone])continue;';
          swap(start,'   const t2=performance.now();let n66=0;'+start);
          swap('     const f=railFrame({position:k.p,tangent:k.t}),','     n66++;const f=railFrame({position:k.p,tangent:k.t}),');
          swap('   let shaft:Snapshot','   if(meter66){const t3=performance.now();meter66.points+=t1-t0;meter66.body+=t2-t1;meter66.scan+=t3-t2;meter66.n+=n66;meter66.calls++;meter66.blocked+=Object.values(obstacle).filter(Boolean).length;}let shaft:Snapshot');
          return code;
        }
        if(id.endsWith('/cartography/m02-unified-yard.local.ts')){
          swap('   rig.prepareFixed(dt);','   const t66=performance.now();rig.prepareFixed(dt);if(globalThis.__meter66)globalThis.__meter66.prepare+=performance.now()-t66;');
          return code;
        }
      },`);
 edit('      meter.begin();',`      globalThis.__meter66={points:0,body:0,scan:0,n:0,calls:0,blocked:0,prepare:0};meter.begin();`);
 edit("      const row=report.samples.at(-1),state=status();",`      const row=report.samples.at(-1),state=status();
      Object.assign(row,globalThis.__meter66);globalThis.__meter66=null;`);
}
if(lane==='guard'){
 edit("          swap('   rig.prepareFixed(dt);',",`          swap('  const ui=document.createElement("section");','  globalThis.__yard66={desk,rig,drives};const ui=document.createElement("section");');
          swap('   rig.prepareFixed(dt);',`);
 edit(section('  tick(24,4);','  report.dock62='),`  tick(30,6);
  const {desk,rig,drives}=globalThis.__yard66;
  const diag=report.diagnostic={events:[],motion:[]};
  const R=(await v.ssrLoadModule(es)).default,physical=phys.world;
  const inspect=(label,fn)=>{
    const m=globalThis.__meter66={points:0,body:0,scan:0,n:0,calls:0,blocked:0,prepare:0};
    try{const value=fn();assert(m.calls===1&&m.n>0);
      diag.events.push({label,queries:m.n,blocked:m.blocked});return value;
    }finally{globalThis.__meter66=null}
  };
  const idle=()=>{const r=report.samples.at(-1);assert.equal(r.yard,'wait');assert.equal(r.calls,1);
    assert.equal(r.n,304);return [r.n,r.blocked]};
  diag.initial=idle();
  const clean=inspect('public-extra-arg',()=>desk.snapshot(rig.tick,true));
  assert(Object.values(clean.obstacle).every(x=>x===false));
  assert.equal(inspect('idle-reset',()=>desk.reset(rig.tick)),false);
  const id='east',arm66=rig.points[id],readFeedback=()=>rig.feedback(id);
  const ready=(x,side)=>x.valid&&!x.moving&&x.set===side&&x.pin===side&&x.runningHeadProved&&!x.occupied.length;
  assert(ready(readFeedback(),'through'));
  const digest=createHash('sha256');
  for(const target of ['store','through']){
    assert(rig.request(id,target));assert(!rig.request(id,target==='store'?'through':'store'));
    const at=report.ticks;let unlocked=false,moved=false,relocked=false,full=0;
    for(let i=0;i<80;i++){
      tick(1,6);const state=readFeedback(),sample=report.samples.at(-1);
      assert(state.valid&&!state.occupied.length&&!p0().fallback);
      assert.equal(canvas.__p0DockSweepRead().revoked,arm66.rows.length);
      if(!state.pin)unlocked=true;
      if(state.moving){assert(sample.n>0);full++;if(state.set===null)moved=true}
      digest.update(JSON.stringify([state,arm66.pin.translation(),arm66.rows.map(e=>[e.c.translation(),e.c.rotation()])]));
      if(ready(state,target)){relocked=true;break}
    }
    assert(unlocked&&moved&&relocked&&full>0);
    diag.motion.push({target,steps:report.ticks-at,unlocked,moved,relocked,full});
  }
  diag.mechanism=digest.digest('hex');diag.revoked=canvas.__p0DockSweepRead().revoked;
  tick(3,6);diag.afterLock=idle();
  // In this isolated, synthetic world only, add a real unowned static solid
  // in the common lane. Never change the train, player, query or dispatcher.
  const line=site.lanes.common.lane;
  const pos66=line.at(line.lengthM*.5).position;
  const solid=physical.createCollider(R.ColliderDesc.cuboid(.26,.2,.2)
    .setTranslation(pos66[0],pos66[1]+1.03,pos66[2]));
  physical.updateSceneQueries();
  try{
    const probe=inspect('public-intrusion',()=>desk.snapshot(rig.tick));
    assert(probe.obstacle.platform&&solid.isEnabled()&&!solid.isSensor());
    tick(1,6);diag.idleWithObstacle=report.samples.at(-1).blocked;
    assert(desk.startMineYard('mine-to-platform'));
    tick(1,6);const blocked=report.samples.at(-1);
    assert(blocked.calls===1&&blocked.n>0&&blocked.blocked>=1);
    assert.equal(desk.state().hold,'route-blocked-or-storage-full');
    assert.equal(blocked.yard,'brake-both');assert(!drives.mine.target()&&drives.mine.cart.view().v===0);
    diag.request={reason:desk.state().hold,sameTick:true,speed:drives.mine.cart.view().v,queries:blocked.n};
    tick(2,6);const held=report.samples.at(-1);assert(held.n>0&&held.yard==='brake-both');
    assert.equal(inspect('stale-reset',()=>desk.reset(rig.tick)),false);
  }finally{physical.removeCollider(solid,true);physical.updateSceneQueries()}
  assert(!inspect('public-clear',()=>desk.snapshot(rig.tick)).obstacle.platform);
  assert(!p0().fallback&&keysOK()===0);
`);
}
if(lane==='shape'){
 edit(section("  tick(24,4);",'  report.dock62='),`  {
  tick(30,6);
  const R=(await v.ssrLoadModule(es)).default;
  const at=canvas.__p0SealedRead(),plane=new R.HalfSpace(new V(0,1,0));
  assert(!at.fallback&&at.active<7784&&!plane.halfExtents&&plane.radius===undefined&&!plane.vertices);
  const hit=phys.world.intersectionWithShape(game.p,{x:0,y:0,z:0,w:1},plane);
  const now=canvas.__p0SealedRead();
  assert(now.queries===at.queries+1&&now.fallback==='query:intersectionWithShape'&&now.active===7784);
  assert(hit?.isValid());
  report.diagnostic={shape:'HalfSpace',prior:at.active,onReturn:now.active,nativeHit:!!hit,legacy:keysOK()};
  tick(3,6);assert.equal(p0().active,7784);
  }
`);
}
if(lane==='cross'){
 edit(section("  tick(24,4);",'  report.dock62='),`  {
  tick(30,6);
  const prop=phys.props.find(p=>p.kind===2&&p.old.distanceTo(game.p)<18);
  const target=prop.body,origin=new V().copy(target.translation());
  const grid=p=>Math.floor(p.x/6),initial=grid(origin);
  assert(target.isDynamic()&&target.isEnabled()&&!p0().fallback);
  target.applyImpulse(new V(8,3,0).multiplyScalar(target.mass()),true);
  let peak=0,crossed=0,steps=0;
  for(let i=0;i<84;i++){
    tick(1,6);const p=target.translation();
    peak=Math.max(peak,Math.abs(p.x-origin.x));
    if(grid(p)!==initial){crossed++;if(!steps)steps=report.ticks}
    assert(!p0().fallback&&target.isEnabled()&&target.isDynamic());
  }
  assert(crossed>0&&peak>1);
  const before=p0(),plans=canvas.__p0Guard53().plans;
  target.setLinvel(new V(23,0,0),true);
  tick(1,6);
  const after=p0(),g=canvas.__p0Guard53();
  assert(g.plans===plans+1&&g.fallbacks===1&&g.selected===7784&&g.halos.every(Boolean));
  assert.equal(after.fallback,'out-of-domain-or-motion');assert.equal(after.active,7784);
  target.setLinvel(new V(0,0,0),true);
  tick(3,6);assert.equal(p0().active,7784);
  report.diagnostic={type:'existing-dynamic',firstCrossing:steps,crossed,peakX:round(peak),
    prior:before.active,firstOver:after.active,selected:g.selected,halos:g.halos,legacy:keysOK()};
  }
`);
}
if(lane==='jump'){
 edit(section('  tick(24,4);','  report.dock62='),`  {
  tick(36,6);const at=game.p.clone(),n=report.ticks;
  assert(phys.grounded&&!game.fly&&!game.swim);
  tapKey('Space');tick(1,6);
  const first=report.samples.at(-1);assert(first.air||!first.ground||first.action==='jump');
  tick(95,6);assert(phys.grounded&&!game.air);
  const track=report.samples.slice(n),jumped=track.findIndex(x=>!x.ground);
  const landed=track.findIndex((x,i)=>i>jumped&&x.ground);
  const peak=Math.max(...track.map(x=>x.position[1]-at.y));
  assert(jumped>=0&&jumped<=1&&landed>jumped&&peak>.5);
  save();const target=world.restore(copy.book.data.position);
  assert(target&&target.distanceTo(game.p)<.10&&phys.canStand(target));
  report.diagnostic={firstInputStep:n+1,airborne:n+1+jumped,landed:n+1+landed,peak:round(peak),
    firstAction:first.action,restored:true,legacy:keysOK()};
  }
`);
}
const baselineDriver=H(code.replace(tree.sha256,S).replace(bundle.manifest.sha256,W)+host);
// Match the same start/end boundary on both arms. Worker delivery is
// included in the timed step, between six-step batches, never awaited.
const bridge=read(new URL('./bridge.mjs',import.meta.url),'utf8');
assert.equal(H(bridge),'17254e65533f8ee7f319607603f6f85c75cd6070415257708c409f03c4831a0e');
put('bridge.mjs',bridge);
edit("const req = createRequire(join(root, 'package.json'));",`import {install,poll,close as close71} from './bridge.mjs';
const req = createRequire(join(root, 'package.json'));`);
edit('const model = read(',`const worker71=inventory.find(f=>f.name.includes('grid71.worker-'));
if(worker71)assert.equal(worker71.sha256,'9972600c6992689e9f0850eeb0beaac3b50ad9859845150ac72b5ce4d962d3f8');
install(web,worker71?.name);
const model = read(`);
edit("  PRIVATE_FORGE_GUARD_PROFILE: '1',","  PRIVATE_FORGE_GUARD_PROFILE: '1', PRIVATE_P0_GRID71:worker71?'1':'0',");
edit('t0=performance.now();io.simulate(step);',`t0=performance.now();
      if(report.ticks%6===0)poll();
      const afterPoll=performance.now();io.simulate(step);`);
edit('      row.layer=world.layer(game.p);',`
      row.poll=afterPoll-t0;
      row.grid=canvas.__p0Worker71?.()??null;
      const moving=phys.props.map(({body:b})=>[b.handle,b.translation(),b.rotation(),b.linvel(),b.angvel(),b.isSleeping(),b.isCcdEnabled()]);
      assert(moving.length===18&&moving.every(p=>p[6]));
      row.props=sha(JSON.stringify(moving));
      row.save=sha(JSON.stringify([[...localStorage.data],localStorage.writes,copy.book.data]));
      row.clock=game.time;
      row.layer=world.layer(game.p);`);
edit('  await v.close();','  close71();await v.close();');
put('host.ts',host);put('yard.mjs',code);
const run=spawnSync(process.execPath,[join(out,'yard.mjs'),root,web,join(rec,'field-habitat-v1/districts.json'),join(rec,'flora.json'),seed],
 {cwd:out,env:baseEnv(),encoding:'utf8',maxBuffer:16*1024*1024,stdio:['ignore','pipe','inherit']});
const line=run.stdout?.split('\n').find(s=>s.startsWith('C03_REPORT '));
assert(line,run.error);const r=JSON.parse(line.slice(11)),s=r.samples;
save(join(out,'private.json'),r);
assert.equal(run.status,0,r.error);
assert.equal(r.test,H(code+host));assert.equal(r.main,tree.files['src/main.ts']);
assert.equal(r.source,tree.sha256);assert.equal(r.inputs.manifest,bundle.manifest.sha256);
assert.equal(r.state,'PASS_'+r.lane.toUpperCase());
if(lane==='grass'||lane==='lower'){
 const original=lane==='grass'?'383605f7684f655508401239c50083b27a5c79512ab12088aba2b2c85b82559d':
 'a77ebb5523435511db8bbf413d7398468b20b15ccf80a13f8af3c6fd7e9c4c33';
 assert.equal(baselineDriver,original);
}
assert(r.path.noRescueWarp&&r.path.worldSteps===r.ticks&&r.solver.steps===r.ticks&&s.length===r.ticks);
assert(s.every(x=>x.health===100&&x.solves===1&&x.outers===1&&x.sim>0&&x.cpu>0));
if(lane==='ride'){assert(r.firstFallback?.why==='dock55-owner'&&r.ticks===2444);}
else if(lane==='cross'||lane==='shape'){
 const n=lane==='shape'?3:4;
 assert(s.slice(-n).every(x=>x.active===7784&&x.fallback&&x.bypass>=1&&x.masked===0));
 assert(s.slice(0,-n).every(x=>!x.fallback&&x.bypass===0));
 assert.equal(r.solver.bypass,n);
}
else if(lane==='fault'){
 assert(r.firstFallback.why==='shape-change:setRadius'&&s.slice(-3).every(x=>x.active===7784&&x.n>0));
 r.diagnostic={before:s[23].n,after:s.slice(-3).map(x=>x.n),active:s.at(-1).active};
}
else assert(!r.firstFallback&&r.solver.bypass===0);
const trace=H(JSON.stringify(s.map(x=>[x.tick,x.pose,x.layer,x.active,x.scans,x.reused,x.masked,x.fallback,x.yard,x.health])));
if(lane==='grass'||lane==='lower')assert.equal(trace,lane==='grass'?
 '0efc8a8dd29a4e4b9d12cec1a141a05d1c6eeaaf667f0bc3d3a166c758eecaaa':
 'f21141c4015a728e4c44ddf2cdaac5c4a60a0315f29a427990cbd4dbd3f9c8ad');
const grid=s.at(-1).grid;
if(arm==='B'){
 assert(grid&&grid.starts>=1&&grid.errors===0&&grid.received>0,JSON.stringify(grid));
 if(['grass','lower'].includes(lane))assert(grid.hits>0&&!grid.disabled);
}else assert(s.every(x=>x.grid===null));
if(lane==='grass'||lane==='lower')assert(s.every((x,i)=>Math.abs(x.clock-(i+1)/60)<1e-8));
const result={arm,lane,baselineDriver,grid,ticks:r.ticks,fixed:r.fixed,trace,driver:r.test,source:r.source,web:r.inputs.manifest,
 quality:2,dt:1/60,physics:r.path.trace,rail:r.path.coachTrace,legacy:r.motion?.legacy??r.events.at(-1)?.unchanged,
 proof:!!r.bootstrap.guarded56,pins:r.bootstrap.buffers,solver:r.solver.steps,
 fallback:r.firstFallback??null,active:[Math.min(...s.map(x=>x.active)),Math.max(...s.map(x=>x.active))],
 noRescueWarp:r.path.noRescueWarp,motion:r.motion,diagnostic:r.diagnostic};
save(join(out,'result.json'),result);
assert.equal(source(root).sha256,r.source);
const median=k=>{const rows=s.length>30?s.slice(30,90):s;return rows.map(x=>x[k]).sort((a,b)=>a-b)[Math.ceil(rows.length/2)-1]};
console.log(arm,lane,r.ticks,trace.slice(0,12),...['sim','cpu','solve','inner','rail','reads','masked','poll'].map(k=>[k,median(k)]),r.motion,grid);
